import { describe, expect, it } from "vitest"
import { LEVEL_1 } from "./level-1"
import { parseLevel } from "./level-format"

describe("LEVEL_1", () => {
  it("parses into the Landing Bay, with goo hidden under the dust", () => {
    const floor = parseLevel(LEVEL_1)
    expect([floor.width, floor.height]).toEqual([9, 6])
    expect(floor.obstacles.map((o) => o.kind).sort()).toEqual([
      "boulder",
      "toy",
      "toy",
      "toy",
    ])
    expect(floor.progress()).toEqual({ done: 0, total: 50 })
    expect(floor.tileAt({ x: 4, y: 2 }).layers.map((l) => l.kind)).toEqual([
      "dust",
      "goo",
      "scuff",
    ])
  })
})
