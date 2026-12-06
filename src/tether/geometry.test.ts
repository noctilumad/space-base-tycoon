import { describe, expect, it } from "vitest"
import { Habitat } from "../entities/placeables/habitat"
import { distance, pathLength, pushOutOf, towards } from "./geometry"

const O = { x: 0, y: 0 }

describe("tether geometry", () => {
  it("measures paths", () => {
    expect(distance(O, { x: 3, y: 4 })).toBe(5)
    expect(pathLength([O, { x: 3, y: 0 }, { x: 3, y: 2 }])).toBe(5)
    expect(pathLength([O])).toBe(0)
  })

  it("towards steps a distance in a direction", () => {
    expect(towards(O, { x: 4, y: 0 }, 1)).toEqual({ x: 1, y: 0 })
    expect(towards(O, { x: 0, y: 2 }, 3)).toEqual({ x: 0, y: 3 })
    expect(towards(O, O, 1)).toEqual(O)
  })

  it("pushOutOf moves a point inside a footprint to its nearest edge", () => {
    const h = new Habitat(2, 2)
    expect(pushOutOf({ x: 2.1, y: 2.5 }, h)).toEqual({ x: 2, y: 2.5 })
    expect(pushOutOf({ x: 2.9, y: 2.5 }, h)).toEqual({ x: 3, y: 2.5 })
    expect(pushOutOf({ x: 2.5, y: 2.2 }, h)).toEqual({ x: 2.5, y: 2 })
    expect(pushOutOf({ x: 2.5, y: 2.8 }, h)).toEqual({ x: 2.5, y: 3 })
    // On an edge or outside, it stays put.
    const edge = { x: 2, y: 2.5 }
    expect(pushOutOf(edge, h)).toBe(edge)
    expect(pushOutOf({ x: 5, y: 5 }, h)).toEqual({ x: 5, y: 5 })
  })
})
