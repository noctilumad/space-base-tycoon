import { describe, expect, it } from "vitest"
import { Text } from "pixi.js"
import { ResourceCounter } from "./resourceCounter"

function lines(c: ResourceCounter): string[] {
  return c.view.children.slice(1).map((t) => (t as Text).text)
}

describe("ResourceCounter", () => {
  it("lists each resource gathered, starting at zero", () => {
    const c = new ResourceCounter()
    expect(lines(c)).toEqual(["IRON ORE 0", "WATER ICE 0"])
    c.update({ ironOre: 42, waterIce: 7 })
    expect(lines(c)).toEqual(["IRON ORE 42", "WATER ICE 7"])
  })

  it("hit-tests its panel", () => {
    const c = new ResourceCounter()
    c.moveTo(16.4, 16)
    expect(c.view.position).toMatchObject({ x: 16, y: 16 })
    expect(c.contains(20, 20)).toBe(true)
    expect(c.contains(16 + c.width, 20)).toBe(false)
    expect(c.contains(20, 16 + c.height)).toBe(false)
    expect(c.contains(10, 20)).toBe(false)
  })
})
