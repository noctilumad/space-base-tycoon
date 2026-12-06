/**
 * Shades the area a robot would cover, tile by tile, before it's deployed:
 * teal where it cleans (with a pip per pass the top layer still needs),
 * blue where it carries an obstacle away, amber where it has nothing to do,
 * red where an obstacle it can't move is in the way. Blocked tiles also get a
 * no-entry sign, drawn in `marks` above the obstacle so it isn't hidden.
 */
import { Graphics } from "pixi.js"
import { gridToWorld, tileCornersWorld, tileToWorld } from "../../iso"
import type { DeploymentPlan, TileEffect } from "../deployment"

export const EFFECT_COLORS: Record<TileEffect, number> = {
  clean: 0x2fb8a8,
  remove: 0x4a8fe0,
  idle: 0xe9b23f,
  blocked: 0xe04a3a,
}
const FILL_ALPHA = 0.55
const CREAM = 0xf4e4c1
const CHOCOLATE = 0x5a3a26
/** Space between pip centers, in world px. */
const PIP_SPACING = 8
/** How far above a blocked tile's center its no-entry sign floats, in world px (over the obstacle). */
const NO_ENTRY_RISE = 14
const NO_ENTRY_RADIUS = 7

export class AreaPreview {
  /** The shading. Goes over the floor, under obstacles and robots. */
  readonly view = new Graphics()
  /** No-entry signs on blocked tiles. Goes over obstacles. */
  readonly marks = new Graphics()

  /** Shades `plan`'s area, or clears the preview when `plan` is null. */
  show(plan: DeploymentPlan | null): void {
    this.view.clear()
    this.marks.clear()
    if (!plan) return
    for (const { tile, effect, passesLeft } of plan.tiles) {
      const center = tileToWorld(tile.x, tile.y)
      this.view
        .poly(tileCornersWorld(tile.x, tile.y))
        .fill({ color: EFFECT_COLORS[effect], alpha: FILL_ALPHA })
      this.drawPips(center, passesLeft)
      if (effect === "blocked") this.drawNoEntry(center)
    }
    // Tiles are listed row by row, so the last one is the far corner.
    const { origin } = plan
    const last = plan.tiles[plan.tiles.length - 1].tile
    const outline = [
      gridToWorld(origin.x, origin.y),
      gridToWorld(last.x + 1, origin.y),
      gridToWorld(last.x + 1, last.y + 1),
      gridToWorld(origin.x, last.y + 1),
    ]
    this.view.poly(outline).stroke({ color: CREAM, width: 2 })
  }

  /** A red disc with a cream bar across it, floating over a tile's center. */
  private drawNoEntry(center: { x: number; y: number }): void {
    const y = center.y - NO_ENTRY_RISE
    const halfBar = NO_ENTRY_RADIUS - 2.5
    this.marks
      .circle(center.x, y, NO_ENTRY_RADIUS)
      .fill(EFFECT_COLORS.blocked)
      .stroke({ color: CREAM, width: 1.5 })
      .rect(center.x - halfBar, y - 1.5, 2 * halfBar, 3)
      .fill(CREAM)
  }

  /** A row of `count` pips centered on a tile. */
  private drawPips(center: { x: number; y: number }, count: number): void {
    for (let i = 0; i < count; i++) {
      const x = center.x + (i - (count - 1) / 2) * PIP_SPACING
      this.view
        .circle(x, center.y, 3)
        .fill(CREAM)
        .stroke({ color: CHOCOLATE, width: 1 })
    }
  }
}
