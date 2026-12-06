import { describe, expect, it } from "vitest"
import { FloorMap } from "./floor"
import { OBSTACLE_SIZES, obstacleFootprint } from "./obstacles"

function floorWithDustOverGoo(): FloorMap {
  const floor = new FloorMap(3, 2)
  floor.tileAt({ x: 0, y: 0 }).layers = [
    { kind: "dust", passes: 2 },
    { kind: "goo", passes: 1 },
  ]
  return floor
}

describe("obstacleFootprint", () => {
  it("covers the obstacle's size from its top-left tile", () => {
    expect(OBSTACLE_SIZES.toy).toEqual({ width: 1, height: 1 })
    expect(obstacleFootprint("buggy", { x: 3, y: 1 })).toEqual([
      { x: 3, y: 1 },
      { x: 4, y: 1 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
    ])
  })
})

describe("FloorMap", () => {
  it("starts as bare floor", () => {
    const floor = new FloorMap(3, 2)
    expect(floor.tileAt({ x: 2, y: 1 })).toEqual({
      isFloor: true,
      layers: [],
      obstacle: null,
    })
    expect(floor.isClean()).toBe(true)
  })

  it("knows which tiles are on the map", () => {
    const floor = new FloorMap(3, 2)
    expect(floor.isInBounds({ x: 0, y: 0 })).toBe(true)
    expect(floor.isInBounds({ x: 3, y: 0 })).toBe(false)
    expect(floor.isInBounds({ x: 0, y: 2 })).toBe(false)
    expect(floor.isInBounds({ x: -1, y: 0 })).toBe(false)
    expect(floor.isInBounds({ x: 0, y: -1 })).toBe(false)
    expect(() => floor.tileAt({ x: 5, y: 0 })).toThrow(
      "Tile (5, 0) is off the map",
    )
  })

  it("only cleans the top layer, one pass at a time", () => {
    const floor = floorWithDustOverGoo()
    const tile = { x: 0, y: 0 }

    expect(floor.applyPass(tile, ["goo"])).toBe(false)
    expect(floor.applyPass(tile, ["dust"])).toBe(true)
    expect(floor.topLayer(tile)).toEqual({ kind: "dust", passes: 1 })
    expect(floor.applyPass(tile, ["dust"])).toBe(true)
    expect(floor.topLayer(tile)).toEqual({ kind: "goo", passes: 1 })
    expect(floor.applyPass(tile, ["goo", "milk"])).toBe(true)
    expect(floor.topLayer(tile)).toBeNull()
    expect(floor.applyPass(tile, ["dust"])).toBe(false)
  })

  it("can't clean under an obstacle until it is removed", () => {
    const floor = floorWithDustOverGoo()
    const toy = floor.placeObstacle("toy", { x: 0, y: 0 })

    expect(floor.applyPass({ x: 0, y: 0 }, ["dust"])).toBe(false)
    floor.removeObstacle(toy)
    expect(floor.applyPass({ x: 0, y: 0 }, ["dust"])).toBe(true)
  })

  it("places and removes obstacles over their whole footprint", () => {
    const floor = new FloorMap(3, 2)
    const toy = floor.placeObstacle("toy", { x: 0, y: 0 })
    const buggy = floor.placeObstacle("buggy", { x: 1, y: 0 })

    expect(buggy).toMatchObject({ id: 2, kind: "buggy" })
    expect(floor.tileAt({ x: 2, y: 1 }).obstacle).toBe(buggy)
    expect(floor.obstacles).toEqual([toy, buggy])

    floor.removeObstacle(buggy)
    expect(floor.tileAt({ x: 2, y: 1 }).obstacle).toBeNull()
    expect(floor.obstacles).toEqual([toy])
  })

  it("refuses obstacles that overlap or hang off the map", () => {
    const floor = new FloorMap(3, 2)
    floor.placeObstacle("boulder", { x: 1, y: 1 })
    expect(() => floor.placeObstacle("buggy", { x: 0, y: 0 })).toThrow(
      "buggy at (0, 0) overlaps another",
    )
    expect(() => floor.placeObstacle("buggy", { x: 2, y: 0 })).toThrow(
      "off the map",
    )
    expect(floor.obstacles).toHaveLength(1)
  })

  it("counts progress over floor tiles only", () => {
    const floor = floorWithDustOverGoo()
    floor.tileAt({ x: 2, y: 1 }).isFloor = false
    floor.tileAt({ x: 2, y: 1 }).layers = [{ kind: "dust", passes: 1 }]
    floor.placeObstacle("toy", { x: 1, y: 0 })

    expect(floor.isTileDone({ x: 2, y: 1 })).toBe(true)
    expect(floor.isTileDone({ x: 0, y: 0 })).toBe(false)
    expect(floor.isTileDone({ x: 1, y: 0 })).toBe(false)
    expect(floor.isTileDone({ x: 0, y: 1 })).toBe(true)
    expect(floor.progress()).toEqual({ done: 3, total: 5 })
    expect(floor.isClean()).toBe(false)
  })
})
