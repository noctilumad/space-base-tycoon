import { describe, expect, it, vi } from "vitest"
import { tileToWorld } from "../../iso"
import { FloorMap } from "../floor"
import {
  AFTER_WAVE_SECONDS,
  Celebration,
  WAVE_STEP_SECONDS,
} from "./celebration"
import { Effects } from "./effects"

describe("Celebration", () => {
  it("rolls a sparkle wave over the floor, one diagonal at a time", () => {
    const floor = new FloorMap(3, 2)
    floor.tileAt({ x: 2, y: 1 }).isFloor = false
    const effects = new Effects(Math.random)
    const sparkle = vi.spyOn(effects, "sparkle")
    const celebration = new Celebration(floor, effects)
    celebration.update(0)
    expect(sparkle.mock.calls).toEqual([[tileToWorld(0, 0)]])
    celebration.update(WAVE_STEP_SECONDS)
    expect(sparkle.mock.calls.slice(1)).toEqual([
      [tileToWorld(0, 1)],
      [tileToWorld(1, 0)],
    ])
    // The last diagonal has only (2, 1), which isn't floor.
    celebration.update(WAVE_STEP_SECONDS * 2)
    expect(sparkle).toHaveBeenCalledTimes(5)
    expect(celebration.isDone).toBe(false)
    celebration.update(AFTER_WAVE_SECONDS + 0.01)
    expect([celebration.isDone, sparkle.mock.calls.length]).toEqual([true, 5])
  })
})
