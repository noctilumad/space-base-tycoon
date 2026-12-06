import { describe, expect, it } from "vitest"
import { createPlaceable, PLACEABLES } from "./buildings"
import { Habitat } from "./habitat"
import { FuelTank } from "./fuelTank"
import { Radar } from "./radar"
import { RocketPad } from "./rocketPad"

describe("Placeable", () => {
  it("registers each class under its own type", () => {
    for (const [type, cls] of Object.entries(PLACEABLES)) {
      expect(cls.type).toBe(type)
      expect(createPlaceable(cls.type, 0, 0)).toBeInstanceOf(cls)
    }
  })

  it("reads type and size from its class", () => {
    expect(new Habitat(0, 0)).toMatchObject({ type: "habitat", size: 1 })
    expect(new Radar(0, 0)).toMatchObject({ type: "radar", size: 2 })
  })

  it("reads each type's footprint and build time", () => {
    expect(new Habitat(0, 0)).toMatchObject({ size: 1, duration: 5 })
    expect(new Radar(0, 0)).toMatchObject({ size: 2, duration: 10 })
    expect(new RocketPad(0, 0)).toMatchObject({ size: 3, duration: 20 })
    expect(new FuelTank(0, 0)).toMatchObject({ size: 1, duration: 4 })
  })

  it("starts a rocket pad empty", () => {
    expect(new RocketPad(0, 0).launchState).toBe("empty")
  })

  it("is complete unless planned or under construction", () => {
    const radar = new Radar(0, 0)
    expect(radar.state).toBe("complete")
    expect(radar.isComplete).toBe(true)
    // Only a plan can start construction.
    expect(radar.startBuilding()).toBe(false)
    radar.state = "planned"
    expect(radar.isComplete).toBe(false)
    expect(radar.startBuilding()).toBe(true)
    expect(radar.state).toBe("building")
    expect(radar.startBuilding()).toBe(false)
  })

  it("finishes construction after its duration", () => {
    const habitat = new Habitat(0, 0)
    habitat.state = "planned"
    habitat.construct(10) // not started yet
    expect(habitat.state).toBe("planned")
    habitat.startBuilding()
    habitat.construct(3)
    expect(habitat.state).toBe("building")
    habitat.construct(2)
    expect(habitat.state).toBe("complete")
    habitat.construct(1) // done; stays done
    expect(habitat.state).toBe("complete")
  })

  it("reports construction progress from 0 to 1", () => {
    const habitat = new Habitat(0, 0)
    expect(habitat.progress).toBe(1)
    habitat.state = "planned"
    expect(habitat.progress).toBe(0)
    habitat.startBuilding()
    habitat.construct(2)
    expect(habitat.progress).toBeCloseTo(0.4)
    habitat.construct(3)
    expect(habitat.progress).toBe(1)
    // Clamped even if the state were forced back mid-build.
    habitat.state = "building"
    habitat.construct(5)
    expect(habitat.progress).toBe(1)
  })

  it("covers a square footprint from its origin", () => {
    expect(new Habitat(3, 4).footprint).toEqual([{ x: 3, y: 4 }])
    expect(new Radar(3, 4).footprint).toEqual([
      { x: 3, y: 4 },
      { x: 4, y: 4 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
    ])
  })

  it("centers on the footprint", () => {
    expect(new Habitat(3, 4).center).toEqual({ x: 3.5, y: 4.5 })
    expect(new Radar(3, 4).center).toEqual({ x: 4, y: 5 })
  })

  it("lists every edge-adjacent tile", () => {
    expect(new Habitat(3, 4).edges).toEqual([
      { x: 3, y: 3 },
      { x: 4, y: 4 },
      { x: 3, y: 5 },
      { x: 2, y: 4 },
    ])
    expect(new Radar(3, 4).edges).toHaveLength(8)
  })
})
