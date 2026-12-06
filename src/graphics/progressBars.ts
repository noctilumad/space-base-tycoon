import { Graphics } from "pixi.js"
import {
  CONSTRUCTION_COLOR,
  PROGRESS_BACK_COLOR,
  PROGRESS_BORDER_COLOR,
} from "../constants/color"
import { Placeable } from "../entities/placeables/placeable"
import { BuildingType } from "./assets"
import { gridToWorld } from "../iso"

/** Bar height inside the border, in world pixels. */
export const BAR_HEIGHT = 3
const BORDER = 1

/** Bar width per footprint tile, plus a fixed margin. */
const WIDTH_PER_TILE = 16
const WIDTH_MARGIN = 8

/** World pixels from a building's footprint center up to just above its sprite. */
export const BAR_LIFT: Record<BuildingType, number> = {
  habitat: 62,
  radar: 94,
  rocketPad: 158,
  fuelTank: 46,
  refinery: 94,
}

/**
 * Pixel-art progress bars over buildings under construction. Draw `view`
 * above the objects layer and call `update` each frame.
 */
export class ProgressBars {
  readonly view = new Graphics()

  update(buildings: readonly Placeable[]): void {
    this.view.clear()
    for (const b of buildings) {
      if (b.state === "building") this.draw(b)
    }
  }

  private draw(building: Placeable): void {
    const width = building.size * WIDTH_PER_TILE + WIDTH_MARGIN
    const c = gridToWorld(building.center.x, building.center.y)
    const x = Math.round(c.x - width / 2)
    const y = Math.round(c.y - BAR_LIFT[building.type])
    const fill = Math.round(width * building.progress)
    this.view
      .rect(x - BORDER, y - BORDER, width + 2 * BORDER, BAR_HEIGHT + 2 * BORDER)
      .fill(PROGRESS_BORDER_COLOR)
      .rect(x, y, width, BAR_HEIGHT)
      .fill(PROGRESS_BACK_COLOR)
    if (fill > 0) {
      this.view.rect(x, y, fill, BAR_HEIGHT).fill(CONSTRUCTION_COLOR)
    }
  }
}
