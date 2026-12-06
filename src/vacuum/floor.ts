/**
 * The floor of a Space Sweep level: a grid of tiles, each holding a stack of
 * mess layers and maybe an obstacle.
 *
 * Mess stacks are stored **top layer first**. Robots only ever work on the top
 * layer: a mop can't reach goo while dust still covers it, so the dust has to
 * be vacuumed first. That rule is what makes the order of deployments matter.
 * Every floor tile ends with a `scuff` layer that only the Polisher removes,
 * and a tile is done once its stack is empty and nothing sits on it.
 *
 * Tiles use the same grid coordinates as `src/iso.ts`: x to the right, y down.
 */
import type { Point } from "../iso"
import {
  obstacleFootprint,
  type Obstacle,
  type ObstacleKind,
} from "./obstacles"

export type MessKind = "dust" | "grit" | "goo" | "cereal" | "milk" | "scuff"

/** One layer of mess. `passes` is how many robot passes it takes to remove it. */
export type MessLayer = { kind: MessKind; passes: number }

export type FloorTile = {
  /** False for gaps in the room's shape (walls, holes). Those never need cleaning. */
  isFloor: boolean
  /** Mess stack, top layer first. */
  layers: MessLayer[]
  obstacle: Obstacle | null
}

export class FloorMap {
  /** Indexed `tiles[y][x]`. Starts as bare floor with no mess. */
  readonly tiles: FloorTile[][]
  readonly obstacles: Obstacle[] = []
  private nextObstacleId = 1

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.tiles = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => ({
        isFloor: true,
        layers: [],
        obstacle: null,
      })),
    )
  }

  isInBounds(p: Point): boolean {
    return p.x >= 0 && p.y >= 0 && p.x < this.width && p.y < this.height
  }

  /** The tile at `p`. Throws when `p` is off the map. */
  tileAt(p: Point): FloorTile {
    if (!this.isInBounds(p)) {
      throw new Error(`Tile (${p.x}, ${p.y}) is off the map`)
    }
    return this.tiles[p.y][p.x]
  }

  /** The layer a robot would work on at `p`, or null when the stack is empty. */
  topLayer(p: Point): MessLayer | null {
    return this.tileAt(p).layers[0] ?? null
  }

  /**
   * One robot pass over `p`: takes one pass off the top layer if the robot
   * `cleans` that kind and no obstacle is in the way. The layer is gone once
   * it reaches 0 passes, uncovering the one below. Returns whether anything
   * was cleaned.
   */
  applyPass(p: Point, cleans: readonly MessKind[]): boolean {
    const tile = this.tileAt(p)
    const top = tile.layers[0]
    if (tile.obstacle || !top || !cleans.includes(top.kind)) return false
    top.passes -= 1
    if (top.passes === 0) tile.layers.shift()
    return true
  }

  /** Puts an obstacle with its top-left tile at `origin`. Throws if the spot is taken or off the map. */
  placeObstacle(kind: ObstacleKind, origin: Point): Obstacle {
    const tiles = obstacleFootprint(kind, origin)
    const covered = tiles.map((p) => this.tileAt(p))
    if (covered.some((tile) => tile.obstacle)) {
      throw new Error(`${kind} at (${origin.x}, ${origin.y}) overlaps another`)
    }
    const obstacle: Obstacle = { id: this.nextObstacleId++, kind, tiles }
    for (const tile of covered) tile.obstacle = obstacle
    this.obstacles.push(obstacle)
    return obstacle
  }

  /** Takes an obstacle off the map, uncovering the mess under it. */
  removeObstacle(obstacle: Obstacle): void {
    for (const p of obstacle.tiles) this.tileAt(p).obstacle = null
    this.obstacles.splice(this.obstacles.indexOf(obstacle), 1)
  }

  /** True when nothing is left to do at `p`. Tiles that aren't floor are always done. */
  isTileDone(p: Point): boolean {
    const tile = this.tileAt(p)
    return !tile.isFloor || (tile.layers.length === 0 && !tile.obstacle)
  }

  /** How many floor tiles are done, out of all floor tiles. */
  progress(): { done: number; total: number } {
    const floorTiles = this.tiles.flatMap((row, y) =>
      row.flatMap((tile, x) => (tile.isFloor ? [{ x, y }] : [])),
    )
    const done = floorTiles.filter((p) => this.isTileDone(p)).length
    return { done, total: floorTiles.length }
  }

  /** True when every floor tile is spick and span. */
  isClean(): boolean {
    const { done, total } = this.progress()
    return done === total
  }
}
