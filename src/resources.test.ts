import { describe, expect, it } from "vitest"
import {
  depositAt,
  noResources,
  RESOURCE_LABELS,
  RESOURCE_SHORT_LABELS,
  RESOURCE_TYPES,
  ResourceType,
} from "./resources"

function sample(type: ResourceType, seed: number): number[] {
  const amounts = []
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) amounts.push(depositAt(type, x, y, seed))
  }
  return amounts
}

describe("resources", () => {
  it("starts with none of anything", () => {
    expect(noResources()).toEqual({ ironOre: 0, waterIce: 0 })
    expect(RESOURCE_TYPES).toEqual(["ironOre", "waterIce"])
    expect(RESOURCE_LABELS).toEqual({
      ironOre: "IRON ORE",
      waterIce: "WATER ICE",
    })
    expect(RESOURCE_SHORT_LABELS).toEqual({ ironOre: "ORE", waterIce: "ICE" })
  })

  it.each(RESOURCE_TYPES)("lays %s in deposits of 1–5 per tile", (type) => {
    const amounts = sample(type, 1337)
    expect(new Set(amounts)).toEqual(new Set([0, 1, 2, 3, 4, 5]))
    const share = amounts.filter((a) => a > 0).length / amounts.length
    expect(share).toBeGreaterThan(0.05)
    expect(share).toBeLessThan(0.3)
    expect(sample(type, 1337)).toEqual(amounts)
  })

  it("lays each resource in its own pattern", () => {
    expect(sample("waterIce", 1337)).not.toEqual(sample("ironOre", 1337))
  })
})
