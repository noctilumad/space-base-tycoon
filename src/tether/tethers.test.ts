import { describe, expect, it, vi } from "vitest"
import { Spaceman } from "../entities/spaceman"
import { TileMap } from "../map"
import { Tethers } from "./tethers"

function setup() {
  const map = new TileMap(12, 12)
  const radar = map.place("radar", 5, 5)
  const spaceman = new Spaceman(radar, { x: 7, y: 6 }, () => 0.5)
  return { map, radar, spaceman, tethers: new Tethers(map) }
}

describe("Tethers", () => {
  it("ties each new spaceman to the side of their station", () => {
    const { spaceman, tethers } = setup()
    tethers.update([spaceman], 0.1)
    expect(tethers.all).toHaveLength(1)
    const [tether] = tethers.all
    expect(tether.chain[0]).toEqual({ x: 7, y: 6.5 })
    expect(tether.attached).toBe(true)
  })

  it("follows the spaceman as they move", () => {
    const { spaceman, tethers } = setup()
    tethers.update([spaceman], 0.1)
    spaceman.setPath([{ x: 8, y: 6 }])
    spaceman.update(1)
    tethers.update([spaceman], 0.1)
    const { chain } = tethers.all[0]
    expect(chain[chain.length - 1]).toEqual(spaceman.pos)
  })

  it("reels a rope in once its spaceman is gone, then drops it", () => {
    const { spaceman, tethers } = setup()
    tethers.update([spaceman], 0.1)
    const [tether] = tethers.all
    tethers.update([], 0)
    expect(tethers.all).toEqual([tether])
    expect(tether.attached).toBe(false)
    tethers.update([], 10)
    expect(tethers.all).toEqual([])
  })

  it("drops a building's ropes, attached or reeling, at once", () => {
    const { map, radar, spaceman, tethers } = setup()
    const other = map.place("radar", 1, 1)
    const reeled = new Spaceman(radar, { x: 5, y: 7 }, () => 0.5)
    const kept = new Spaceman(other, { x: 3, y: 1 }, () => 0.5)
    tethers.update([spaceman, reeled, kept], 0.1)
    tethers.update([spaceman, kept], 0) // reeled's rope starts reeling in
    tethers.drop(radar)
    expect(tethers.all.map((t) => t.building)).toEqual([other])
    // A spaceman of the dropped station would be tied on afresh.
    tethers.update([kept], 0.1)
    expect(tethers.all).toHaveLength(1)
  })

  it("draws a shadow and the rope for each tether", () => {
    const { spaceman, tethers } = setup()
    const stroke = vi.spyOn(tethers.view, "stroke")
    tethers.update([spaceman], 0.1)
    expect(stroke).toHaveBeenCalledTimes(2)
    stroke.mockClear()
    tethers.update([], 10)
    expect(stroke).not.toHaveBeenCalled()
  })
})
