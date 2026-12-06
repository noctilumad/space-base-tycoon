import { describe, expect, it } from "vitest"
import { Habitat } from "../entities/placeables/habitat"
import { Placeable } from "../entities/placeables/placeable"
import { Radar } from "../entities/placeables/radar"
import { Point } from "../iso"
import { pathLength } from "./geometry"
import {
  ATTACH_HEIGHT,
  exitPoint,
  LINK_LENGTH,
  PULL_LENGTH,
  PULL_PERIOD,
  reeledAfter,
  Tether,
} from "./tether"

const radar = new Radar(5, 5)

/** A tether out of the radar's +x side, for a spaceman at its door. */
function tether(obstacles: Placeable[] = [radar]): Tether {
  return new Tether(radar, { x: 7, y: 6.5 }, { x: 7.5, y: 6.5 }, obstacles)
}

/** Walk the free end in small steps, as frames would. */
function walk(t: Tether, from: Point, to: Point, steps = 40): void {
  for (let i = 1; i <= steps; i++) {
    const s = i / steps
    t.follow({
      x: from.x + (to.x - from.x) * s,
      y: from.y + (to.y - from.y) * s,
    })
  }
}

const copy = (points: readonly Point[]) => points.map((p) => ({ ...p }))

describe("exitPoint", () => {
  it("is where a door's center meets the footprint's edge", () => {
    expect(exitPoint(radar, { x: 7, y: 6 })).toEqual({ x: 7, y: 6.5 })
    expect(exitPoint(radar, { x: 5, y: 4 })).toEqual({ x: 5.5, y: 5 })
    expect(exitPoint(radar, { x: 4, y: 6 })).toEqual({ x: 5, y: 6.5 })
  })
})

describe("reeledAfter", () => {
  it("pulls in quick tugs with pauses between", () => {
    expect(reeledAfter(0)).toBe(0)
    // Each pull is done well before its period ends...
    expect(reeledAfter(PULL_PERIOD * 0.4)).toBeCloseTo(PULL_LENGTH)
    expect(reeledAfter(PULL_PERIOD * 0.9)).toBeCloseTo(PULL_LENGTH)
    // ...and fast at first.
    expect(reeledAfter(PULL_PERIOD * 0.1)).toBeGreaterThan(PULL_LENGTH / 2)
    expect(reeledAfter(PULL_PERIOD * 2.5)).toBeCloseTo(PULL_LENGTH * 3)
  })
})

describe("Tether", () => {
  it("pays out rope in links as the spaceman walks away", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 10.5, y: 6.5 })
    expect(t.chain[0]).toEqual({ x: 7, y: 6.5 })
    expect(t.chain[t.chain.length - 1]).toEqual({ x: 10.5, y: 6.5 })
    expect(t.length).toBeCloseTo(3.5)
    for (let i = 1; i < t.chain.length; i++) {
      const link = pathLength([t.chain[i - 1], t.chain[i]])
      expect(link).toBeLessThanOrEqual(LINK_LENGTH + 1e-9)
    }
  })

  it("leaves slack where it lies while the spaceman walks back", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 11, y: 6.5 })
    walk(t, { x: 11, y: 6.5 }, { x: 11, y: 9 })
    const laid = copy(t.chain)
    // Back up the last leg: the rope folds behind them; only the end
    // they carry moves, and none is paid out.
    walk(t, { x: 11, y: 9 }, { x: 11, y: 7.5 })
    expect(t.chain.length).toBe(laid.length)
    expect(t.chain.slice(0, -8)).toEqual(laid.slice(0, -8))
  })

  it("folds in place when walking straight back along the rope", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 11, y: 6.5 })
    const laid = copy(t.chain)
    walk(t, { x: 11, y: 6.5 }, { x: 9, y: 6.5 })
    // The bend travels at half their speed; rope short of it is untouched.
    const still = laid.filter((p) => p.x <= 9.9)
    expect(t.chain.slice(0, still.length)).toEqual(still)
  })

  it("drags only the links it pulls tight", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 10.5, y: 6.5 })
    walk(t, { x: 10.5, y: 6.5 }, { x: 8.5, y: 6.5 })
    const laid = copy(t.chain)
    // A small step away pulls just the end, not the rope by the station.
    t.follow({ x: 8.5, y: 6.9 })
    expect(t.chain.slice(0, 4)).toEqual(laid.slice(0, 4))
    expect(t.chain.length).toBe(laid.length)
  })

  it("slides around a building it's pulled against", () => {
    const post = new Habitat(9, 6)
    const t = tether([radar, post])
    // Out past the habitat, then around behind it.
    walk(t, { x: 7.5, y: 6.5 }, { x: 8.5, y: 7.5 })
    walk(t, { x: 8.5, y: 7.5 }, { x: 10.5, y: 7.5 })
    walk(t, { x: 10.5, y: 7.5 }, { x: 10.5, y: 5.5 }, 80)
    const inside = t.chain.filter(
      (p) => p.x > 9 && p.x < 10 && p.y > 6 && p.y < 7,
    )
    expect(inside).toEqual([])
  })

  it("lifts the rope to the spaceman's backpack while attached", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 10, y: 6.5 })
    const shape = t.shape()
    expect(shape[0].lift).toBe(0)
    expect(shape[shape.length - 1]).toMatchObject({
      x: 10,
      y: 6.5,
      lift: ATTACH_HEIGHT,
    })
  })

  it("reels in pull by pull, dragging the rope after it", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 12, y: 6.5 })
    t.startReel()
    expect(t.attached).toBe(false)
    expect(t.shape().every((p) => p.lift === 0)).toBe(true)

    const before = t.length
    expect(t.reel(PULL_PERIOD)).toBe(false)
    expect(t.length).toBeCloseTo(before - PULL_LENGTH)
    // The rope came in toward the building; its start never moves.
    expect(t.chain[0]).toEqual({ x: 7, y: 6.5 })
    expect(t.chain[t.chain.length - 1].x).toBeCloseTo(12 - PULL_LENGTH)

    let done = false
    for (let i = 0; i < 20 && !done; i++) done = t.reel(PULL_PERIOD)
    expect(done).toBe(true)
    expect(t.chain).toEqual([{ x: 7, y: 6.5 }])
  })

  it("reeling leaves slack still until the pull reaches it", () => {
    const t = tether()
    walk(t, { x: 7.5, y: 6.5 }, { x: 11, y: 6.5 })
    walk(t, { x: 11, y: 6.5 }, { x: 9, y: 6.5 })
    const laid = copy(t.chain)
    t.startReel()
    t.reel(0.02)
    // The far end, lying loose, hasn't moved yet.
    expect(t.chain[t.chain.length - 1]).toEqual(laid[laid.length - 1])
  })

  it("reel works without startReel", () => {
    expect(tether().reel(10)).toBe(true)
  })
})
