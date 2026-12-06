import { describe, expect, it, vi } from "vitest"
import { CONSTRUCTION_COLOR } from "../constants/color"
import { Habitat } from "../entities/placeables/habitat"
import { RocketPad } from "../entities/placeables/rocketPad"
import { gridToWorld } from "../iso"
import { BAR_HEIGHT, BAR_LIFT, ProgressBars } from "./progressBars"

function building<T extends Habitat | RocketPad>(b: T, seconds: number): T {
  b.state = "planned"
  b.startBuilding()
  b.construct(seconds)
  return b
}

/** Rects drawn during one update, as [x, y, w, h]. */
function rects(
  bars: ProgressBars,
  list: Parameters<ProgressBars["update"]>[0],
) {
  const rect = vi.spyOn(bars.view, "rect")
  bars.update(list)
  const calls = rect.mock.calls.map((c) => c.slice(0, 4))
  rect.mockRestore()
  return calls
}

describe("ProgressBars", () => {
  it("draws nothing for plans or finished buildings", () => {
    const bars = new ProgressBars()
    const plan = new Habitat(0, 0)
    plan.state = "planned"
    expect(rects(bars, [plan, new Habitat(2, 2)])).toEqual([])
  })

  it("draws a bordered bar above a site, filled by its progress", () => {
    const bars = new ProgressBars()
    const fill = vi.spyOn(bars.view, "fill")
    const site = building(new Habitat(3, 4), 2.5) // half of 5s
    const c = gridToWorld(3.5, 4.5)
    const x = Math.round(c.x - 12)
    const y = Math.round(c.y - BAR_LIFT.habitat)
    expect(rects(bars, [site])).toEqual([
      [x - 1, y - 1, 26, BAR_HEIGHT + 2],
      [x, y, 24, BAR_HEIGHT],
      [x, y, 12, BAR_HEIGHT],
    ])
    expect(fill).toHaveBeenLastCalledWith(CONSTRUCTION_COLOR)
  })

  it("skips the fill at the very start, and widens with the footprint", () => {
    const bars = new ProgressBars()
    const pad = building(new RocketPad(0, 0), 0)
    const drawn = rects(bars, [pad])
    expect(drawn).toHaveLength(2)
    expect(drawn[1][2]).toBe(56)
    expect(drawn[1][1]).toBe(Math.round(gridToWorld(1.5, 1.5).y - 158))
  })

  it("clears the previous frame's bars", () => {
    const bars = new ProgressBars()
    const clear = vi.spyOn(bars.view, "clear")
    bars.update([])
    expect(clear).toHaveBeenCalledOnce()
  })
})
