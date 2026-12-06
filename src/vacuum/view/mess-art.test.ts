import { describe, expect, it } from "vitest"
import type { ObstacleKind } from "../obstacles"
import { FALLBACK_ALPHA, makeMessSprite, makeObstacleSprite } from "./mess-art"

describe("mess art", () => {
  it("draws the state named after the passes left", () => {
    const sprite = makeMessSprite({ kind: "dust", passes: 2 })
    expect([sprite?.label, sprite?.alpha]).toEqual(["vacuum/dust/2", 1])
  })

  it("falls back to the nearest lower state, drawn fainter", () => {
    const sprite = makeMessSprite({ kind: "goo", passes: 3 })
    expect([sprite?.label, sprite?.alpha]).toEqual([
      "vacuum/goo/2",
      FALLBACK_ALPHA,
    ])
    const noLower = makeMessSprite({ kind: "dust", passes: 0 })
    expect(noLower?.label).toBe("vacuum/dust/1")
  })

  it("stands in tinted art for mess without its own art, none for scuff", () => {
    const milk = makeMessSprite({ kind: "milk", passes: 1 })
    expect([milk?.label, milk?.tint]).toEqual(["vacuum/goo/1", 0xf4e4c1])
    expect(makeMessSprite({ kind: "scuff", passes: 1 })).toBeNull()
  })

  it("cycles toy looks by id, and draws nothing for obstacles without art", () => {
    const label = (kind: ObstacleKind, id: number) =>
      makeObstacleSprite({ id, kind, tiles: [] })?.label
    expect([1, 2, 3, 4].map((id) => label("toy", id))).toEqual([
      "vacuum/toy/a",
      "vacuum/toy/b",
      "vacuum/toy/c",
      "vacuum/toy/a",
    ])
    expect(label("boulder", 1)).toBe("vacuum/boulder/1")
    expect(label("buggy", 1)).toBeUndefined()
  })
})
