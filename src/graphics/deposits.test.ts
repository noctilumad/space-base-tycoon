import { describe, expect, it } from "vitest"
import { tileCornersWorld } from "../iso"
import { TileMap } from "../map"
import { buildDeposits } from "./deposits"

describe("buildDeposits", () => {
  it("places a decal per unit of each resource, inside its tile", () => {
    const map = new TileMap(4, 4)
    map.getTile(2, 1).resources = { ironOre: 3, waterIce: 2 }
    const decals = buildDeposits(map).children
    expect(decals.map((d) => d.label).sort()).toEqual([
      "ironOre",
      "ironOre",
      "ironOre",
      "waterIce",
      "waterIce",
    ])
    const [top, right, bottom, left] = tileCornersWorld(2, 1)
    for (const { x, y } of decals) {
      expect(x).toBeGreaterThan(left.x)
      expect(x).toBeLessThan(right.x)
      expect(y).toBeGreaterThan(top.y)
      expect(y).toBeLessThan(bottom.y)
    }
  })

  it("scatters decals, mirroring some rocks", () => {
    const map = new TileMap(6, 6)
    for (const t of map.tiles) t.resources = { ironOre: 2, waterIce: 2 }
    const decals = buildDeposits(map).children
    const spots = new Set(decals.map((d) => `${d.x},${d.y}`))
    expect(spots.size).toBe(decals.length)
    const rocks = decals.filter((d) => d.label === "ironOre")
    expect(new Set(rocks.map((d) => d.scale.x))).toEqual(new Set([1, -1]))
  })

  it("turns ice cracks every which way, flat on the ground", () => {
    const map = new TileMap(6, 6)
    for (const t of map.tiles) t.resources = { ironOre: 0, waterIce: 2 }
    const cracks = buildDeposits(map).children
    for (const crack of cracks) {
      expect(crack.scale).toMatchObject({ x: 1, y: 0.5 })
    }
    const turns = cracks.map((c) => c.children[0].rotation)
    expect(new Set(turns).size).toBe(turns.length)
    expect(Math.min(...turns)).toBeLessThan(Math.PI / 2)
    expect(Math.max(...turns)).toBeGreaterThan(Math.PI * 1.5)
  })

  it("is empty where there are no deposits", () => {
    expect(buildDeposits(new TileMap(3, 3)).children).toEqual([])
  })
})
