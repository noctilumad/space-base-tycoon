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

  it("draws level 2's cereal, milk and grit with their own art, nothing for scuff", () => {
    const labels = (["cereal", "milk", "grit"] as const).map(
      (kind) => makeMessSprite({ kind, passes: 2 })?.label,
    )
    expect(labels).toEqual([
      "vacuum/cereal/1",
      "vacuum/milk/2",
      "vacuum/grit/2",
    ])
    expect(makeMessSprite({ kind: "scuff", passes: 1 })).toBeNull()
  })

  it("cycles toy looks by id, and draws the boulder and the buggy", () => {
    const label = (kind: ObstacleKind, id: number) =>
      makeObstacleSprite({ id, kind, tiles: [] }).label
    expect([1, 2, 3, 4].map((id) => label("toy", id))).toEqual([
      "vacuum/toy/a",
      "vacuum/toy/b",
      "vacuum/toy/c",
      "vacuum/toy/a",
    ])
    expect(label("boulder", 1)).toBe("vacuum/boulder/1")
    expect(label("buggy", 1)).toBe("vacuum/buggy/1")
  })
})
