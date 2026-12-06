import { describe, expect, it } from "vitest"
import { CLEANER_ORDER, CLEANERS } from "./cleaners"
import {
  applyCleaner,
  areaOrigin,
  planDeployment,
  sweepOrder,
} from "./deployment"
import { FloorMap } from "./floor"
import { parseLevel } from "./levels/level-format"

/**
 *   d . t     d = dust (2 passes), . = bare scuffed floor, t = toy
 *   # o ~     # = no floor, o = boulder, ~ = goo
 *   . . .
 */
function smallFloor() {
  return parseLevel({
    id: "test",
    name: "Test",
    par: 1,
    rows: ["d.t", "#o~", "..."],
    legend: {
      "#": { isFloor: false },
      ".": {},
      d: { layers: [{ kind: "dust", passes: 2 }] },
      "~": { layers: [{ kind: "goo", passes: 1 }] },
      t: { obstacle: "toy" },
      o: { obstacle: "boulder" },
    },
  })
}

describe("CLEANERS", () => {
  it("lists the dock in hotkey order", () => {
    const hotkeys = CLEANER_ORDER.map((id) => CLEANERS[id].hotkey)
    expect(hotkeys).toEqual(["1", "2", "3", "4", "5", "6"])
  })
})

describe("areaOrigin", () => {
  const floor = smallFloor()

  it("centers the area on the anchor, rounding toward the top-left", () => {
    const { polisher, vacuum, mop } = CLEANERS
    expect(areaOrigin(polisher, { x: 1, y: 1 }, 0, floor)).toEqual({
      x: 0,
      y: 0,
    })
    expect(areaOrigin(vacuum, { x: 1, y: 1 }, 0, floor)).toEqual({ x: 1, y: 1 })
    expect(areaOrigin(mop, { x: 1, y: 1 }, 0, floor)).toEqual({ x: 1, y: 0 })
    expect(areaOrigin(mop, { x: 1, y: 1 }, 1, floor)).toEqual({ x: 0, y: 1 })
  })

  it("keeps the whole area on the map", () => {
    const { polisher, vacuum } = CLEANERS
    expect(areaOrigin(polisher, { x: 2, y: 2 }, 0, floor)).toEqual({
      x: 0,
      y: 0,
    })
    expect(areaOrigin(vacuum, { x: 2, y: 2 }, 0, floor)).toEqual({ x: 1, y: 1 })
    expect(areaOrigin(vacuum, { x: -3, y: 0 }, 0, floor)).toEqual({
      x: 0,
      y: 0,
    })
  })
})

describe("planDeployment", () => {
  it("plans what the robot does on every tile of its area", () => {
    const plan = planDeployment(
      smallFloor(),
      CLEANERS.vacuum,
      { x: 0, y: 0 },
      0,
    )
    expect(plan).toEqual({
      origin: { x: 0, y: 0 },
      tiles: [
        { tile: { x: 0, y: 0 }, effect: "clean", passesLeft: 2 },
        { tile: { x: 1, y: 0 }, effect: "idle", passesLeft: 0 },
        { tile: { x: 0, y: 1 }, effect: "idle", passesLeft: 0 },
        { tile: { x: 1, y: 1 }, effect: "blocked", passesLeft: 0 },
      ],
      isUseful: true,
      hint: null,
    })
  })

  it("marks obstacles the robot can carry away", () => {
    const plan = planDeployment(
      smallFloor(),
      CLEANERS.gravLift,
      { x: 1, y: 0 },
      0,
    )
    expect(plan.tiles.map((t) => t.effect)).toEqual([
      "idle",
      "blocked",
      "remove",
      "idle",
    ])
    expect(plan.isUseful).toBe(true)
  })

  it("names the right robot when this one can't help", () => {
    const floor = smallFloor()
    const hint = (id: keyof typeof CLEANERS, x: number, y: number) =>
      planDeployment(floor, CLEANERS[id], { x, y }, 1).hint
    expect(hint("mop", 1, 0)).toBe("Use the Dust Buster on the dust first")
    expect(hint("claw", 1, 1)).toBe("Use the Grav-Lift on the boulder first")
    expect(hint("claw", 2, 1)).toBe("Use the Moon Mop on the goo first")
    expect(hint("claw", 0, 1)).toBe("Already spick and span here")
  })
})

describe("sweepOrder", () => {
  it("drives back and forth, row by row", () => {
    const tiles = [
      { x: 1, y: 1 },
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
      { x: 0, y: 2 },
      { x: 1, y: 2 },
    ]
    expect(sweepOrder(tiles)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: 0, y: 2 },
      { x: 1, y: 2 },
    ])
  })
})

describe("applyCleaner", () => {
  it("cleans one pass, or carries off a whole obstacle", () => {
    const floor = smallFloor()
    expect(applyCleaner(floor, CLEANERS.vacuum, { x: 0, y: 0 })).toBe("cleaned")
    expect(floor.topLayer({ x: 0, y: 0 })).toEqual({ kind: "dust", passes: 1 })
    expect(applyCleaner(floor, CLEANERS.claw, { x: 2, y: 0 })).toBe("removed")
    expect(applyCleaner(floor, CLEANERS.claw, { x: 2, y: 0 })).toBe("none")
    expect(applyCleaner(floor, CLEANERS.vacuum, { x: 1, y: 1 })).toBe("none")
  })

  it("lifts a buggy from any tile it covers", () => {
    const floor = new FloorMap(2, 2)
    floor.placeObstacle("buggy", { x: 0, y: 0 })
    expect(applyCleaner(floor, CLEANERS.gravLift, { x: 1, y: 1 })).toBe(
      "removed",
    )
    expect(floor.obstacles).toEqual([])
  })
})
