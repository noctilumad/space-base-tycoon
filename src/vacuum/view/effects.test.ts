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
