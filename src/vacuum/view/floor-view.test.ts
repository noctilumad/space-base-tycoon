import type { Container } from "pixi.js"
import { describe, expect, it } from "vitest"
import { gridToZIndex, tileToWorld } from "../../iso"
import { FloorMap } from "../floor"
import { LEVEL_1 } from "../levels/level-1"
import { parseLevel } from "../levels/level-format"
import { FloorView } from "./floor-view"

/** Labels of every sprite drawn, e.g. "vacuum/dust/2", counted. */
function labelCounts(root: Container): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const layer of root.children) {
    for (const child of layer.children) {
      counts[child.label] = (counts[child.label] ?? 0) + 1
    }
  }
  return counts
}

describe("FloorView", () => {
  it("draws level 1: floor tiles, top-layer mess and obstacles", () => {
    const { view } = new FloorView(parseLevel(LEVEL_1))
    expect(labelCounts(view)).toEqual({
      "vacuum/floor/scuffed": 50,
      "vacuum/dust/1": 6,
      "vacuum/dust/2": 2,
      "vacuum/dust/3": 2,
      "vacuum/goo/1": 1,
      "vacuum/toy/a": 2,
      "vacuum/toy/b": 1,
      "vacuum/boulder/1": 1,
    })
  })

  it("redraws a tile after a robot pass", () => {
    const floor = parseLevel(LEVEL_1)
    const floorView = new FloorView(floor)
    const drift = { x: 3, y: 0 }
    floor.applyPass(drift, ["dust"])
    floorView.refreshTile(drift)
    expect(labelCounts(floorView.view)).toMatchObject({
      "vacuum/dust/1": 7,
      "vacuum/dust/2": 1,
    })

    floor.applyPass(drift, ["dust"])
    floor.applyPass(drift, ["scuff"])
    floorView.refreshTile(drift)
    expect(labelCounts(floorView.view)).toMatchObject({
      "vacuum/floor/scuffed": 49,
      "vacuum/floor/shiny": 1,
      "vacuum/dust/1": 6,
    })
  })

  it("hands over the sprite of an obstacle that was carried away", () => {
    const floor = parseLevel(LEVEL_1)
    const floorView = new FloorView(floor)
    const boulder = floor.obstacles.find(({ kind }) => kind === "boulder")
    if (boulder) floor.removeObstacle(boulder)
    const [carriedAway] = floorView.refreshTile({ x: 1, y: 3 })
    expect(floorView.objects.children).toHaveLength(3)
    expect([carriedAway.label, carriedAway.parent]).toEqual([
      "vacuum/boulder/1",
      null,
    ])
    expect(floorView.refreshTile({ x: 1, y: 3 })).toEqual([])
  })

  it("destroys carried-away obstacles when redrawing the whole map", () => {
    const floor = parseLevel(LEVEL_1)
    const floorView = new FloorView(floor)
    const [toy] = floorView.objects.children
    floor.removeObstacle(floor.obstacles[0])
    floorView.refresh()
    expect(toy.destroyed).toBe(true)
  })

  it("stands obstacles in front of the tiles they cover", () => {
    const floor = new FloorMap(3, 3)
    floor.placeObstacle("toy", { x: 2, y: 1 })
    floor.placeObstacle("buggy", { x: 0, y: 1 })
    const { objects } = new FloorView(floor)
    const [toy, buggy] = objects.children
    expect(toy.position).toMatchObject(tileToWorld(2, 1))
    expect(toy.zIndex).toBe(gridToZIndex(2, 1))
    // The buggy stands on the corner its four tiles share.
    expect(buggy.label).toBe("vacuum/buggy/1")
    expect(buggy.position).toMatchObject(tileToWorld(0.5, 1.5))
    expect(buggy.zIndex).toBe(gridToZIndex(1, 2))
  })
})
