import { describe, expect, it } from "vitest"
import { FloorMap } from "./floor"
import { LEVEL_1 } from "./levels/level-1"
import { Session } from "./session"

describe("Session", () => {
  it("counts deployments", () => {
    const session = new Session(LEVEL_1, new FloorMap(1, 1))
    session.recordDeployment()
    session.recordDeployment()
    expect(session.deployments).toBe(2)
  })
})
