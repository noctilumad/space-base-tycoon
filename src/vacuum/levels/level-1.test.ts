import { describe, expect, it } from "vitest"
import { CLEANERS, type CleanerId } from "../cleaners"
import { applyCleaner, planDeployment, sweepOrder } from "../deployment"
import type { Rotation } from "../deployment"
import type { Point } from "../../iso"
import { LEVEL_1 } from "./level-1"
import { parseLevel } from "./level-format"

type Step = { cleaner: CleanerId; anchor: Point; rotation: Rotation }

/** A shortest known way through the level. Its length is the level's par. */
const SOLUTION: Step[] = [
  { cleaner: "claw", anchor: { x: 1, y: 1 }, rotation: 0 },
  { cleaner: "claw", anchor: { x: 2, y: 1 }, rotation: 0 },
  { cleaner: "claw", anchor: { x: 7, y: 3 }, rotation: 0 },
  { cleaner: "gravLift", anchor: { x: 1, y: 3 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 2, y: 0 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 3, y: 0 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 3, y: 1 }, rotation: 0 },
  { cleaner: "vacuum", anchor: { x: 4, y: 1 }, rotation: 0 },
  { cleaner: "mop", anchor: { x: 5, y: 2 }, rotation: 1 },
  { cleaner: "polisher", anchor: { x: 1, y: 1 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 4, y: 1 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 7, y: 1 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 1, y: 4 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 4, y: 4 }, rotation: 0 },
  { cleaner: "polisher", anchor: { x: 7, y: 4 }, rotation: 0 },
]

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

  it("can be cleaned in par deployments", () => {
    const floor = parseLevel(LEVEL_1)
    for (const { cleaner, anchor, rotation } of SOLUTION) {
      const plan = planDeployment(floor, CLEANERS[cleaner], anchor, rotation)
      expect(plan.isUseful).toBe(true)
      for (const tile of sweepOrder(plan.tiles.map((t) => t.tile))) {
        applyCleaner(floor, CLEANERS[cleaner], tile)
      }
    }
    expect(floor.isClean()).toBe(true)
    expect(LEVEL_1.par).toBe(SOLUTION.length)
  })
})
