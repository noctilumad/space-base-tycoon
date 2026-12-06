import { describe, expect, it } from "vitest"
import { parseLevel, type LevelDefinition } from "./level-format"

function level(rows: string[]): LevelDefinition {
  return {
    id: "test",
    name: "Test",
    par: 1,
    rows,
    legend: {
      "#": { isFloor: false, obstacle: "toy" },
      ".": {},
      d: { layers: [{ kind: "dust", passes: 2 }] },
      t: { obstacle: "toy", layers: [{ kind: "goo", passes: 1 }] },
      B: { obstacle: "buggy" },
    },
  }
}

describe("parseLevel", () => {
  it("builds tiles with a scuff layer under every floor tile", () => {
    const floor = parseLevel(level(["#.", "dd"]))

    expect([floor.width, floor.height]).toEqual([2, 2])
    expect(floor.tileAt({ x: 0, y: 0 })).toEqual({
      isFloor: false,
      layers: [],
      obstacle: null,
    })
    expect(floor.tileAt({ x: 1, y: 0 }).layers).toEqual([
      { kind: "scuff", passes: 1 },
    ])
    expect(floor.tileAt({ x: 0, y: 1 }).layers).toEqual([
      { kind: "dust", passes: 2 },
      { kind: "scuff", passes: 1 },
    ])
    expect(floor.progress()).toEqual({ done: 0, total: 3 })
  })

  it("gives every tile its own layers", () => {
    const floor = parseLevel(level(["dd"]))
    floor.applyPass({ x: 0, y: 0 }, ["dust"])
    expect(floor.topLayer({ x: 1, y: 0 })).toEqual({ kind: "dust", passes: 2 })
  })

  it("puts obstacles on top of their tile's mess", () => {
    const floor = parseLevel(level(["t."]))
    const tile = floor.tileAt({ x: 0, y: 0 })
    expect(tile.obstacle).toMatchObject({
      kind: "toy",
      tiles: [{ x: 0, y: 0 }],
    })
    expect(tile.layers[0]).toEqual({ kind: "goo", passes: 1 })
  })

  it("reads a block of the same character as one big obstacle", () => {
    const floor = parseLevel(level(["BB.", "BBt"]))
    expect(floor.obstacles.map((o) => o.kind)).toEqual(["buggy", "toy"])
    expect(floor.tileAt({ x: 1, y: 1 }).obstacle).toBe(floor.obstacles[0])
  })

  it("reads an empty level as an empty map", () => {
    expect(parseLevel(level([])).progress()).toEqual({ done: 0, total: 0 })
  })

  it("explains what's wrong with a broken level", () => {
    expect(() => parseLevel(level(["..", "."]))).toThrow(
      "test: row 1 has 1 tiles, but row 0 has 2",
    )
    expect(() => parseLevel(level(["..", ".?"]))).toThrow(
      'test: unknown tile "?" at row 1, column 1',
    )
    expect(() => parseLevel(level(["BB", "B."]))).toThrow(
      'test: the buggy at row 0, column 0 also needs row 1, column 1 to be "B"',
    )
    expect(() => parseLevel(level([".B", ".B"]))).toThrow("row 0, column 2")
    expect(() => parseLevel(level([".BB", "BBB", "BB."]))).toThrow(
      "overlaps another",
    )
  })
})
