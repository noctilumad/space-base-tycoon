import { Graphics, Sprite } from "pixi.js"
import { describe, expect, it } from "vitest"
import { CONSTRUCTION_COLOR, PLANNED_COLOR } from "../constants/color"
import { FuelTank } from "../entities/placeables/fuelTank"
import { Habitat } from "../entities/placeables/habitat"
import { Radar } from "../entities/placeables/radar"
import { RocketPad } from "../entities/placeables/rocketPad"
import { gridToWorld, gridToZIndex, tileToWorld } from "../iso"
import { BLINK_PERIOD, BuildingView, lightOffsets } from "./buildingView"

/** The glow and core of each light in a view, after the base sprite. */
function lights(v: BuildingView) {
  return v.view.children.slice(1).map((light) => {
    const [glow, core] = light.children as Graphics[]
    return { light, glow, core }
  })
}

describe("BuildingView", () => {
  it("stands a building's sprite on its tile", () => {
    const v = new BuildingView(new Habitat(4, 1))
    const [sprite] = v.view.children
    expect(sprite).toBeInstanceOf(Sprite)
    expect(sprite.label).toBe("habitat")
    expect(v.view.label).toBe("habitat")
    expect(v.view.position.x).toBe(tileToWorld(4, 1).x)
    expect(v.view.position.y).toBe(tileToWorld(4, 1).y)
    expect(v.view.zIndex).toBe(gridToZIndex(4.5, 1.5))
  })

  it("stands a radar on its 2×2 footprint center", () => {
    const v = new BuildingView(new Radar(4, 1))
    expect(v.view.position.x).toBe(gridToWorld(5, 2).x)
    expect(v.view.position.y).toBe(gridToWorld(5, 2).y)
    expect(v.view.zIndex).toBe(gridToZIndex(5, 2))
  })

  it("puts a light on each antenna bulb in the art", () => {
    expect(lightOffsets("habitat")).toEqual([{ x: 20, y: -51 }])
    expect(lightOffsets("radar")).toEqual([{ x: -18, y: -21 }])
    expect(lightOffsets("rocketPad")).toEqual([
      { x: -40, y: -101 },
      { x: 38, y: -150 },
    ])
    expect(lightOffsets("fuelTank")).toEqual([])

    const pad = new BuildingView(new RocketPad(0, 0))
    expect(lights(pad).map(({ light }) => light.position)).toMatchObject(
      lightOffsets("rocketPad"),
    )
    expect(new BuildingView(new FuelTank(0, 0)).view.children).toHaveLength(1)
  })

  it("overlays grey on plans and yellow on sites, lit only once complete", () => {
    const habitat = new Habitat(0, 0)
    habitat.state = "planned"
    const v = new BuildingView(habitat)
    const [{ light }] = lights(v)
    expect(v.view.tint).toBe(PLANNED_COLOR)
    expect(v.view.alpha).toBe(0.6)
    expect(light.visible).toBe(false)

    habitat.state = "building"
    v.showConstruction()
    expect(v.view.tint).toBe(CONSTRUCTION_COLOR)
    expect(v.view.alpha).toBe(1)
    expect(light.visible).toBe(false)

    habitat.state = "complete"
    v.showConstruction()
    expect(v.view.tint).toBe(0xffffff)
    expect(light.visible).toBe(true)
  })

  it("blinks: a flash that fades, repeating every period", () => {
    const v = new BuildingView(new Habitat(0, 0))
    const [{ glow, core }] = lights(v)
    // Step to the start of a cycle, whatever this building's phase.
    const phase = () => glow.alpha
    let best = phase()
    let bestCore = core.alpha
    for (let t = 0; t < BLINK_PERIOD; t += 0.01) {
      v.update(0.01)
      if (phase() > best) [best, bestCore] = [phase(), core.alpha]
    }
    expect(best).toBeGreaterThan(0.4)
    expect(bestCore).toBeGreaterThan(0.9)

    const samples: number[] = []
    for (let i = 0; i < 12; i++) {
      v.update(BLINK_PERIOD / 12)
      samples.push(glow.alpha)
    }
    // Periodic: a full cycle later it's back where it was.
    v.update(BLINK_PERIOD)
    expect(glow.alpha).toBeCloseTo(samples[samples.length - 1])
    expect(Math.min(...samples)).toBeLessThan(0.05)
  })

  it("phase-offsets neighbors so their lights don't blink in sync", () => {
    const a = lights(new BuildingView(new Habitat(0, 0)))[0]
    const b = lights(new BuildingView(new Habitat(5, 3)))[0]
    expect(a.glow.alpha).not.toBe(b.glow.alpha)
  })
})
