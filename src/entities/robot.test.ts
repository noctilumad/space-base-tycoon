import { describe, expect, it } from "vitest"
import { Robot } from "./robot"

const move = (x: number) => ({ tile: { x, y: 0 }, tool: null })
const destroy = (x: number) => ({ tile: { x, y: 0 }, tool: "destroy" as const })

describe("Robot", () => {
  it("starts any order at once when it has nothing to do", () => {
    const robot = new Robot(0, 0)
    expect(robot.startsNow(move(1))).toBe(true)
    expect(robot.startsNow(destroy(1))).toBe(true)
  })

  it("lets a move replace a lone move, and nothing else", () => {
    const robot = new Robot(0, 0)
    robot.orders.push(move(1))
    expect(robot.startsNow(move(2))).toBe(true)
    expect(robot.startsNow(destroy(2))).toBe(false)

    robot.orders.splice(0, 1, destroy(1))
    expect(robot.startsNow(move(2))).toBe(false)

    robot.orders.splice(0, 1, move(1), move(2))
    expect(robot.startsNow(move(3))).toBe(false)
  })
})
