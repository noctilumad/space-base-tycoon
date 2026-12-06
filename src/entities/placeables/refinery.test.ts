import { describe, expect, it } from "vitest"
import { Refinery, REFINE_PERIOD } from "./refinery"

const deposit = { ironOre: 7, waterIce: 2 }

describe("Refinery", () => {
  it("is a 2×2 structure taking 12s to build", () => {
    expect(new Refinery(0, 0)).toMatchObject({
      type: "refinery",
      size: 2,
      duration: 12,
    })
  })

  it("yields each resource under it once per cycle", () => {
    const r = new Refinery(0, 0)
    expect(r.refine(REFINE_PERIOD - 1, deposit)).toEqual({
      ironOre: 0,
      waterIce: 0,
    })
    expect(r.refine(1, deposit)).toEqual(deposit)
    // A long frame finishes two cycles, carrying the rest over.
    expect(r.refine(REFINE_PERIOD * 2 + 0.5, deposit)).toEqual({
      ironOre: 14,
      waterIce: 4,
    })
    expect(r.refine(REFINE_PERIOD - 0.5, deposit)).toEqual(deposit)
  })

  it("does nothing until it's built", () => {
    const r = new Refinery(0, 0)
    r.state = "building"
    expect(r.refine(REFINE_PERIOD * 3, deposit)).toEqual({
      ironOre: 0,
      waterIce: 0,
    })
    r.state = "complete"
    expect(r.refine(REFINE_PERIOD, deposit)).toEqual(deposit)
  })
})
