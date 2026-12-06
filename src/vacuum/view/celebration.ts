/**
 * The win shine: a wave of sparkles rolls across the finished floor, one
 * diagonal row of tiles at a time from the back corner to the front, then a
 * short pause before the win dialog.
 */
import { tileToWorld } from "../../iso"
import type { FloorMap } from "../floor"
import type { Effects } from "./effects"

/** Seconds between one diagonal row of tiles sparkling and the next. */
export const WAVE_STEP_SECONDS = 0.07
/** Seconds to enjoy the shine after the last sparkle. */
export const AFTER_WAVE_SECONDS = 0.8

export class Celebration {
  /** True once the wave has rolled over every tile and the pause is over. */
  isDone = false
  private time = 0
  /** The next diagonal row (tiles with x + y equal to it) to sparkle. */
  private nextRow = 0
  private readonly rowCount: number

  constructor(
    private readonly floor: FloorMap,
    private readonly effects: Effects,
  ) {
    this.rowCount = floor.width + floor.height - 1
  }

  update(dtSeconds: number): void {
    this.time += dtSeconds
    while (
      this.nextRow < this.rowCount &&
      this.nextRow * WAVE_STEP_SECONDS <= this.time
    ) {
      this.sparkleRow(this.nextRow)
      this.nextRow += 1
    }
    const waveSeconds = (this.rowCount - 1) * WAVE_STEP_SECONDS
    this.isDone = this.time >= waveSeconds + AFTER_WAVE_SECONDS
  }

  private sparkleRow(row: number): void {
    for (let x = 0; x <= row; x++) {
      const tile = { x, y: row - x }
      if (!this.floor.isInBounds(tile)) continue
      if (this.floor.tileAt(tile).isFloor) {
        this.effects.sparkle(tileToWorld(tile.x, tile.y))
      }
    }
  }
}
