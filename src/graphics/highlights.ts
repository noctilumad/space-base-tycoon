import { Graphics, Sprite } from "pixi.js"
import { makeSprite } from "./assets"
import { BLOCKED_COLOR, GOAL_COLOR, HOVER_COLOR } from "../constants/color"
import type { Game } from "../game"
import { createPlaceable } from "../entities/placeables/buildings"
import { Placeable } from "../entities/placeables/placeable"
import { Robot } from "../entities/robot"
import {
  drawTileOutline,
  footprintOrigin,
  placeOnFootprint,
} from "./sceneBuilders"

/** Opacity of the placement preview shown under the cursor in build mode. */
const GHOST_ALPHA = 0.6

/** Opacity of outlines for orders waiting in a robot's queue. */
const QUEUED_ALPHA = 0.4

/** Horizontal radius, in world pixels, of the selected robot's ring. */
const SELECTION_RING_RADIUS = 14

/** Per-frame feedback: selection ring, goal and hover outlines, build ghost. */
export class Highlights {
  /** Tile highlights, drawn between the ground and objects. */
  readonly overlay = new Graphics()
  /** Ring under the selected robot, drawn between the ground and objects. */
  readonly selectionRing = new Graphics()
  /** Translucent preview of the selected building under the cursor. */
  ghost: Sprite | null = null

  constructor(private readonly game: Game) {}

  /** Redraw everything for the current game state. */
  update(): void {
    this.drawSelectionRing()
    this.overlay.clear()
    for (const robot of this.game.robots) this.drawOrders(robot)
    const placement = this.placement()
    if (placement) {
      this.drawFootprint(placement)
    } else {
      this.drawHover()
    }
    this.updateGhost(placement)
  }

  /** Where the selected building would go if the player clicked now. */
  private placement(): Placeable | null {
    const type = this.game.dashboard.build.selected
    const grid = this.game.input.hoverGrid
    if (!type || !grid) return null
    const { x, y } = footprintOrigin(type, grid)
    return createPlaceable(type, x, y)
  }

  /** Outline where a robot is headed, and fainter, what it does next. */
  private drawOrders(robot: Robot): void {
    if (robot.goal) drawTileOutline(this.overlay, robot.goal, GOAL_COLOR, 0.9)
    for (const order of robot.orders.slice(1)) {
      drawTileOutline(this.overlay, order.tile, GOAL_COLOR, QUEUED_ALPHA)
    }
  }

  private drawSelectionRing(): void {
    const robot = this.game.selRobot
    const { x, y } = robot.sprite.position
    this.selectionRing
      .clear()
      .ellipse(x, y, SELECTION_RING_RADIUS, SELECTION_RING_RADIUS / 2)
      .stroke({ color: robot.kind.color, width: 2 })
  }

  private drawFootprint(placement: Placeable): void {
    const ok = this.game.canBuild(placement.type, placement)
    const color = ok ? HOVER_COLOR : BLOCKED_COLOR
    for (const t of placement.footprint) {
      drawTileOutline(this.overlay, t, color, 0.8)
    }
  }

  private drawHover(): void {
    const tile = this.game.input.hoverTile
    if (!tile) return
    const building = this.game.map.getTile(tile.x, tile.y).building
    if (building && this.game.selRobot.tool === "destroy") {
      // Mark the whole structure that would come down.
      for (const t of building.footprint) {
        drawTileOutline(this.overlay, t, BLOCKED_COLOR, 0.8)
      }
      return
    }
    const walkable = this.game.map.isWalkable(tile.x, tile.y)
    drawTileOutline(
      this.overlay,
      tile,
      walkable ? HOVER_COLOR : BLOCKED_COLOR,
      0.8,
    )
  }

  private updateGhost(placement: Placeable | null): void {
    if (!placement) {
      this.ghost?.destroy()
      this.ghost = null
      return
    }
    const { type } = placement
    if (this.ghost?.label !== type) {
      this.ghost?.destroy()
      this.ghost = makeSprite(type)
      this.ghost.alpha = GHOST_ALPHA
      this.game.objects.addChild(this.ghost)
    }
    placeOnFootprint(this.ghost, placement)
    this.ghost.tint = this.game.canBuild(type, placement)
      ? 0xffffff
      : BLOCKED_COLOR
  }
}
