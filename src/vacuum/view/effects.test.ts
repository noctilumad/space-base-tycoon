import { Sprite, Texture } from "pixi.js"
import { describe, expect, it } from "vitest"
import { seededRandom } from "../../utils/random"
import { Effects } from "./effects"

describe("Effects", () => {
  it("puffs dust that billows up, fades and is removed", () => {
    const effects = new Effects(seededRandom(3))
    effects.puff({ x: 100, y: 50 })
    const clouds = [...effects.view.children]
    expect(clouds).toHaveLength(6)
    effects.update(0.35)
    expect(clouds.every((cloud) => cloud.y < 50)).toBe(true)
    expect(clouds[0].alpha).toBeCloseTo(0.5)
    expect(clouds[0].scale.x).toBeGreaterThan(1)
    effects.update(0.35)
    expect(effects.view.children).toHaveLength(0)
    expect(clouds[0].destroyed).toBe(true)
  })

  it("throws goo droplets that fall back down", () => {
    const effects = new Effects(() => 0.5)
    effects.splash({ x: 0, y: 0 })
    const [drop] = effects.view.children
    effects.update(0.1)
    const risen = drop.y
    effects.update(0.3)
    expect(risen).toBeLessThan(0)
    expect(drop.y).toBeGreaterThan(risen)
  })

  it("floats a lifted obstacle up and away, then destroys it", () => {
    const effects = new Effects(Math.random)
    const toy = new Sprite({ texture: Texture.WHITE, x: 30, y: 40 })
    effects.lift(toy, false)
    const [lifted] = effects.view.children
    expect([lifted.x, lifted.y, lifted.children]).toEqual([30, 40, [toy]])
    effects.update(0.5)
    expect(lifted.y).toBeLessThan(40 - 60)
    expect(lifted.scale.x).toBeLessThan(1)
    expect(lifted.alpha).toBeCloseTo(0.5)
    effects.update(0.5)
    expect([effects.view.children, toy.destroyed]).toEqual([[], true])
  })

  it("lifts in a tractor beam for the Grav-Lift", () => {
    const effects = new Effects(Math.random)
    const boulder = new Sprite({ texture: Texture.WHITE, width: 64 })
    effects.lift(boulder, true)
    const [lifted] = effects.view.children
    const [beam] = lifted.children
    expect(lifted.children).toEqual([beam, boulder])
    expect(beam.getLocalBounds().width).toBe(64)
    expect(beam.getLocalBounds().height).toBeGreaterThan(200)
  })

  it("clears every effect still playing", () => {
    const effects = new Effects(Math.random)
    effects.puff({ x: 0, y: 0 })
    const [cloud] = effects.view.children
    effects.clear()
    effects.update(0.1)
    expect([effects.view.children, cloud.destroyed]).toEqual([[], true])
  })

  it("sparkles on a polished tile, swelling as it fades", () => {
    const effects = new Effects(Math.random)
    effects.sparkle({ x: 10, y: 20 })
    const [star] = effects.view.children
    expect([star.label, star.x, star.y]).toEqual(["vacuum/sparkle/1", 10, 20])
    effects.update(0.35)
    expect(star.scale.x).toBeCloseTo(1.35)
    expect(star.alpha).toBeCloseTo(0.5)
  })
})
