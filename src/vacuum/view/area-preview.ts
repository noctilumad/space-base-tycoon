/**
 * Shades the area a robot would cover, tile by tile, before it's deployed:
 * teal where it cleans (with a pip per pass the top layer still needs),
 * blue where it carries an obstacle away, amber where it has nothing to do,
 * red where an obstacle it can't move is in the way.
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

export class AreaPreview {
  readonly view = new Graphics()

  /** Shades `plan`'s area, or clears the preview when `plan` is null. */
  show(plan: DeploymentPlan | null): void {
    this.view.clear()
    if (!plan) return
    for (const { tile, effect, passesLeft } of plan.tiles) {
      this.view
        .poly(tileCornersWorld(tile.x, tile.y))
        .fill({ color: EFFECT_COLORS[effect], alpha: FILL_ALPHA })
      this.drawPips(tileToWorld(tile.x, tile.y), passesLeft)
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
