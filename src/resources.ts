import { perlinNoise } from "./utils/noise"

/** Raw materials found in the ground. */
export type ResourceType = "ironOre" | "waterIce"

export const RESOURCE_TYPES: readonly ResourceType[] = ["ironOre", "waterIce"]

/** Display names, in the UI's all-caps style. */
export const RESOURCE_LABELS: Record<ResourceType, string> = {
  ironOre: "IRON ORE",
  waterIce: "WATER ICE",
}

/** Short names, for tight spots like refinery labels. */
export const RESOURCE_SHORT_LABELS: Record<ResourceType, string> = {
  ironOre: "ORE",
  waterIce: "ICE",
}

/** An amount of each resource. */
export type ResourceAmounts = Record<ResourceType, number>

export function noResources(): ResourceAmounts {
  return { ironOre: 0, waterIce: 0 }
}

interface DepositDef {
  /** Size of deposits, in tiles. */
  scale: number
  /** Perlin values above this hold the resource (~15% of the map each). */
  threshold: number
  /** Perlin value at which a tile is as rich as it gets. */
  peak: number
  /** Most of the resource a single tile holds. */
  max: number
  /** Added to the map seed so each resource lies in its own pattern. */
  seedOffset: number
}

const DEPOSITS: Record<ResourceType, DepositDef> = {
  ironOre: { scale: 6, threshold: 0.65, peak: 0.8, max: 5, seedOffset: 11 },
  // Ice lies in smaller, scattered pockets.
  waterIce: { scale: 4, threshold: 0.65, peak: 0.8, max: 5, seedOffset: 17 },
}

/**
 * How much of a resource a tile starts with: 0 outside deposits, rising
 * from 1 at a deposit's edge to `max` at its richest.
 */
export function depositAt(
  type: ResourceType,
  tx: number,
  ty: number,
  seed: number,
): number {
  const def = DEPOSITS[type]
  const n = perlinNoise(tx, ty, def.scale, seed + def.seedOffset)
  if (n <= def.threshold) return 0
  const richness = Math.min(1, (n - def.threshold) / (def.peak - def.threshold))
  return Math.max(1, Math.round(richness * def.max))
}
