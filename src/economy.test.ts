import { describe, expect, it } from "vitest"
import { Economy } from "./economy"
import { REFINE_PERIOD } from "./entities/placeables/refinery"
import { TileMap } from "./map"

describe("Economy", () => {
  it("stocks what each finished refinery works", () => {
    const map = new TileMap(6, 6)
    map.getTile(0, 0).resources.ironOre = 3
    map.getTile(1, 1).resources.ironOre = 2
    map.getTile(1, 0).resources.waterIce = 4
    map.getTile(4, 4).resources.ironOre = 5
    map.place("refinery", 0, 0) // over 5 ore and 4 ice
    map.place("refinery", 4, 4).state = "building" // not running yet
    map.place("habitat", 3, 0) // not a refinery
    const economy = new Economy(map)
    expect(economy.stock).toEqual({ ironOre: 0, waterIce: 0 })
    economy.update(REFINE_PERIOD)
    expect(economy.stock).toEqual({ ironOre: 5, waterIce: 4 })
    economy.update(REFINE_PERIOD)
    expect(economy.stock).toEqual({ ironOre: 10, waterIce: 8 })
  })
})
