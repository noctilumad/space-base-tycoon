import { describe, expect, it } from "vitest"
import { FloorMap } from "./floor"
import { LEVEL_1 } from "./levels/level-1"
import { Session, starsFor } from "./session"

describe("starsFor", () => {
  it("gives 3 stars at or under par, 2 up to 1.5 × par, then 1", () => {
    expect([10, 11, 15, 16].map((count) => starsFor(count, 10))).toEqual([
      3, 2, 2, 1,
    ])
    const session = new Session(LEVEL_1, new FloorMap(1, 1))
    expect(session.stars).toBe(3)
  })
})

describe("Session", () => {
  it("counts deployments", () => {
    const session = new Session(LEVEL_1, new FloorMap(1, 1))
    session.recordDeployment()
    session.recordDeployment()
    expect(session.deployments).toBe(2)
  })

  it("is won once the floor is clean and every robot is back up", () => {
    const floor = new FloorMap(1, 1)
    const session = new Session(LEVEL_1, floor)
    expect(session.isWon(1)).toBe(false)
    expect(session.isWon(0)).toBe(true)
    floor.tileAt({ x: 0, y: 0 }).layers.push({ kind: "scuff", passes: 1 })
    expect(session.isWon(0)).toBe(false)
  })
})
