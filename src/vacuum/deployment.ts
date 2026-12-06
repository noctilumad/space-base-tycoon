/**
 * Planning a deployment: which tiles a robot's area covers when the player
 * points at a tile, what it will do on each of them, and the path it drives.
 *
 * The area preview shades each tile by its `TileEffect`:
 *   clean   = it takes a pass off the top layer (shown with pips for `passesLeft`)
 *   remove  = it carries away an obstacle here
 *   idle    = nothing for this robot to do (wrong order, or already done)
 *   blocked = an obstacle it can't move is in the way
 */
import type { Point } from "../iso"
import { CLEANER_ORDER, CLEANERS, type CleanerKind } from "./cleaners"
import type { FloorMap, MessKind } from "./floor"
import type { ObstacleKind } from "./obstacles"

/** 0 keeps the robot's area as listed in `CLEANERS`; 1 swaps width and height. */
export type Rotation = 0 | 1

export type TileEffect = "clean" | "remove" | "idle" | "blocked"

/** `passesLeft` is the pass count of the top layer this robot would work on, 0 otherwise. */
export type TilePlan = { tile: Point; effect: TileEffect; passesLeft: number }

export type DeploymentPlan = {
  /** Top-left tile of the area. */
  origin: Point
  /** Every tile in the area, row by row. */
  tiles: TilePlan[]
  /** True when the robot would clean or remove something. */
  isUseful: boolean
  /** When it isn't useful: a friendly tip on what to do instead. */
  hint: string | null
}

/** How the hint names each kind of mess or obstacle. */
const HINT_NOUNS: Record<MessKind | ObstacleKind, string> = {
  dust: "dust",
  grit: "grit",
  goo: "goo",
  cereal: "cereal",
  milk: "milk",
  scuff: "scuffed floor",
  toy: "toys",
  boulder: "boulder",
  buggy: "moon buggy",
}

function rotatedArea(cleaner: CleanerKind, rotation: Rotation) {
  const { width, height } = cleaner.area
  return rotation === 1 ? { width: height, height: width } : { width, height }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Top-left tile of the area when the player points at `anchor`. The anchor
 * sits at the area's center (for even sizes, the center rounds toward the
 * top-left), then the area is pushed back inside the map if it would hang off.
 */
export function areaOrigin(
  cleaner: CleanerKind,
  anchor: Point,
  rotation: Rotation,
  floor: FloorMap,
): Point {
  const { width, height } = rotatedArea(cleaner, rotation)
  const x = anchor.x - Math.floor((width - 1) / 2)
  const y = anchor.y - Math.floor((height - 1) / 2)
  return {
    x: clamp(x, 0, floor.width - width),
    y: clamp(y, 0, floor.height - height),
  }
}

function planTile(floor: FloorMap, cleaner: CleanerKind, tile: Point) {
  const { obstacle, layers } = floor.tileAt(tile)
  const plan = (effect: TileEffect, passesLeft = 0): TilePlan => ({
    tile,
    effect,
    passesLeft,
  })
  if (floor.isTileDone(tile)) return plan("idle")
  if (obstacle) {
    return plan(cleaner.removes.includes(obstacle.kind) ? "remove" : "blocked")
  }
  const top = layers[0]
  return cleaner.cleans.includes(top.kind)
    ? plan("clean", top.passes)
    : plan("idle")
}

/** Names the robot for the first unfinished tile in the area. */
function hintFor(floor: FloorMap, tiles: TilePlan[]): string {
  const unfinished = tiles.find((plan) => !floor.isTileDone(plan.tile))
  if (!unfinished) return "Already spick and span here"
  const { obstacle, layers } = floor.tileAt(unfinished.tile)
  const handles = (cleaner: CleanerKind) =>
    obstacle
      ? cleaner.removes.includes(obstacle.kind)
      : cleaner.cleans.includes(layers[0].kind)
  // Every mess and obstacle kind has a robot, so this always finds one.
  const robot = CLEANER_ORDER.map((id) => CLEANERS[id]).filter(handles)[0]
  const noun = HINT_NOUNS[obstacle ? obstacle.kind : layers[0].kind]
  return `Use the ${robot.name} on the ${noun} first`
}

/** What `cleaner` would do if deployed with the player pointing at `anchor`. */
export function planDeployment(
  floor: FloorMap,
  cleaner: CleanerKind,
  anchor: Point,
  rotation: Rotation,
): DeploymentPlan {
  const origin = areaOrigin(cleaner, anchor, rotation, floor)
  const { width, height } = rotatedArea(cleaner, rotation)
  const tiles: TilePlan[] = []
  for (let y = origin.y; y < origin.y + height; y++) {
    for (let x = origin.x; x < origin.x + width; x++) {
      tiles.push(planTile(floor, cleaner, { x, y }))
    }
  }
  const isUseful = tiles.some(
    (plan) => plan.effect === "clean" || plan.effect === "remove",
  )
  return {
    origin,
    tiles,
    isUseful,
    hint: isUseful ? null : hintFor(floor, tiles),
  }
}

/** The robot's driving path: row by row down the area, alternating left-to-right and right-to-left. */
export function sweepOrder(tiles: Point[]): Point[] {
  const rows = [...new Set(tiles.map((tile) => tile.y))].sort((a, b) => a - b)
  return rows.flatMap((y, index) => {
    const row = tiles.filter((tile) => tile.y === y).sort((a, b) => a.x - b.x)
    return index % 2 === 0 ? row : row.reverse()
  })
}

/**
 * What a robot does as it rolls over `tile`, using the floor as it is right
 * now (other robots may have changed it since the plan was made): carry off a
 * whole obstacle it handles, or take one pass off a top layer it cleans.
 */
export function applyCleaner(
  floor: FloorMap,
  cleaner: CleanerKind,
  tile: Point,
): "removed" | "cleaned" | "none" {
  const { obstacle } = floor.tileAt(tile)
  if (obstacle && cleaner.removes.includes(obstacle.kind)) {
    floor.removeObstacle(obstacle)
    return "removed"
  }
  return floor.applyPass(tile, cleaner.cleans) ? "cleaned" : "none"
}
