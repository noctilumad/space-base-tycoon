import { describe, expect, it } from "vitest"
import { CLEANERS, type CleanerId } from "../cleaners"
import { applyCleaner, planDeployment, sweepOrder } from "../deployment"
import type { Rotation } from "../deployment"
import type { Point } from "../../iso"
import { LEVEL_2 } from "./level-2"
import { parseLevel } from "./level-format"

type Step = { cleaner: CleanerId; anchor: Point; rotation: Rotation }

/** A shortest known way through the level. Its length is the level's par. */
const SOLUTION: Step[] = [
  // Toys first: one sits in the cereal, one in the gravel.
  { cleaner: "claw", anchor: { x: 4, y: 2 }, rotation: 0 },
  { cleaner: "claw", anchor: { x: 6, y: 4 }, rotation: 0 },
  { cleaner: "claw", anchor: { x: 7, y: 7 }, rotation: 0 },
  { cleaner: "gravLift", anchor: { x: 3, y: 6 }, rotation: 0 },
  // Cereal, the dust patch, and the dust tracks under the buggy.
  { cleaner: "vacuum", anchor: { x: 1, y: 1 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 3, y: 1 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 1, y: 4 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 3, y: 6 }, rotation: 0 },
  // The milk under the cereal (twice at the deep end), then the goo trail.
  { cleaner: "mop", anchor: { x: 1, y: 2 }, rotation: 0 },
  { cleaner: "mop", anchor: { x: 2, y: 2 }, rotation: 0 },
  { cleaner: "mop", anchor: { x: 3, y: 2 }, rotation: 0 },
  { cleaner: "mop", anchor: { x: 4, y: 2 }, rotation: 0 },
  { cleaner: "mop", anchor: { x: 4, y: 2 }, rotation: 0 },
  { cleaner: "mop", anchor: { x: 5, y: 4 }, rotation: 0 },
  // The gravel bed, row by row.
  { cleaner: "shopVac", anchor: { x: 7, y: 6 }, rotation: 1 },
  { cleaner: "shopVac", anchor: { x: 7, y: 6 }, rotation: 1 },
  { cleaner: "shopVac", anchor: { x: 7, y: 7 }, rotation: 1 },
  // Polish every 3×3 block that has floor in it.
  { cleaner: "polisher", anchor: { x: 1, y: 1 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 4, y: 1 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 1, y: 4 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 4, y: 4 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 7, y: 4 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 4, y: 7 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 7, y: 7 }, rotation: 0 },
]

describe("LEVEL_2", () => {
  it("parses into the Cafeteria Deck, with milk under the cereal and a buggy", () => {
    const floor = parseLevel(LEVEL_2)
    expect([floor.width, floor.height]).toEqual([9, 9])
    expect(floor.obstacles.map((o) => o.kind).sort()).toEqual([
      "buggy",
      "toy",
      "toy",
      "toy",
    ])
    expect(floor.progress()).toEqual({ done: 0, total: 59 })
    expect(floor.tileAt({ x: 4, y: 1 }).layers).toEqual([
      { kind: "cereal", passes: 1 },
      { kind: "milk", passes: 2 },
      { kind: "scuff", passes: 1 },
    ])
  })

  it("hides the mopping until the cereal is vacuumed", () => {
    const floor = parseLevel(LEVEL_2)
    const plan = planDeployment(floor, CLEANERS.mop, { x: 2, y: 1 }, 1)
    expect(plan.hint).toBe("Use the Dust Buster on the cereal first")
  })

  it("can be cleaned in par deployments", () => {
    const floor = parseLevel(LEVEL_2)
    for (const { cleaner, anchor, rotation } of SOLUTION) {
      const plan = planDeployment(floor, CLEANERS[cleaner], anchor, rotation)
      expect(plan.isUseful).toBe(true)
      for (const tile of sweepOrder(plan.tiles.map((t) => t.tile))) {
        applyCleaner(floor, CLEANERS[cleaner], tile)
      }
    }
    expect(floor.isClean()).toBe(true)
    expect(LEVEL_2.par).toBe(SOLUTION.length)
  })
})
