import { createPlaceable, PlaceableOf } from "./entities/placeables/buildings"
import { Placeable } from "./entities/placeables/placeable"
import { BuildingType, TerrainType } from "./graphics/assets"
import { Point } from "./iso"
import {
  depositAt,
  noResources,
  RESOURCE_TYPES,
  ResourceAmounts,
} from "./resources"
import { hash, perlinNoise } from "./utils/noise"

/** Terrain that can be built on; craters and ice can't hold foundations. */
export const BUILDABLE_TERRAIN: ReadonlySet<TerrainType> = new Set([
  "regolith",
  "rocky",
])

export interface Tile {
  terrain: TerrainType
  /** The building covering this tile, shared by its whole footprint. */
  building: Placeable | null
  /** Resources in the ground here, laid down when the map is made. */
  resources: ResourceAmounts
}

/** The 2D logical map. Knows nothing about rendering. */
export class TileMap {
  readonly tiles: Tile[]
  readonly buildings: Placeable[] = []

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.tiles = Array.from({ length: width * height }, () => ({
      terrain: "regolith" as TerrainType,
      building: null,
      resources: noResources(),
    }))
  }

  isInBounds(tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < this.width && ty < this.height
  }

  getTile(tx: number, ty: number): Tile {
    return this.tiles[ty * this.width + tx]
  }

  isWalkable(tx: number, ty: number): boolean {
    return this.isInBounds(tx, ty) && this.getTile(tx, ty).building === null
  }

  /** Whether every footprint tile is in bounds, empty and buildable. */
  canPlace(type: BuildingType, x: number, y: number): boolean {
    return createPlaceable(type, x, y).footprint.every(
      (t) =>
        this.isWalkable(t.x, t.y) &&
        BUILDABLE_TERRAIN.has(this.getTile(t.x, t.y).terrain),
    )
  }

  /** Total of each resource in the ground under a building's footprint. */
  resourcesUnder(building: Placeable): ResourceAmounts {
    const total = noResources()
    for (const t of building.footprint) {
      const here = this.getTile(t.x, t.y).resources
      for (const type of RESOURCE_TYPES) total[type] += here[type]
    }
    return total
  }

  /** Walkable tiles sharing an edge with a building's footprint. */
  doorsOf(building: Placeable): Point[] {
    return building.edges.filter((t) => this.isWalkable(t.x, t.y))
  }

  /** Place a building without checks; callers validate with canPlace. */
  place<T extends BuildingType>(type: T, x: number, y: number): PlaceableOf<T> {
    const building = createPlaceable(type, x, y)
    for (const t of building.footprint) {
      this.getTile(t.x, t.y).building = building
    }
    this.buildings.push(building)
    return building
  }

  /** Take a building off the map, freeing its footprint. */
  remove(building: Placeable): void {
    for (const t of building.footprint) {
      this.getTile(t.x, t.y).building = null
    }
    this.buildings.splice(this.buildings.indexOf(building), 1)
  }
}

// --- Generation -----------------------------------------------------------

/** Size of ice features, in tiles. */
const ICE_SCALE = 7
/** Perlin values below this become ice (~13% of the map on average). */
const ICE_THRESHOLD = 0.33

export function generateMap(
  width: number,
  height: number,
  seed: number,
  keepClear: Point,
): TileMap {
  const map = new TileMap(width, height)

  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const tile = map.getTile(tx, ty)
      const n = perlinNoise(tx, ty, ICE_SCALE, seed)
      const r = hash(tx, ty, seed + 1)
      if (n < ICE_THRESHOLD) tile.terrain = "ice"
      else if (r < 0.04) tile.terrain = "crater"
      else if (r < 0.12) tile.terrain = "rocky"
      else tile.terrain = "regolith"
      for (const type of RESOURCE_TYPES) {
        tile.resources[type] = depositAt(type, tx, ty, seed)
      }
    }
  }

  // Scatter some habitats, leaving the area around `keepClear` open.
  let placed = 0
  for (let i = 0; placed < 14 && i < 500; i++) {
    const tx = Math.floor(hash(i, 0, seed + 2) * width)
    const ty = Math.floor(hash(i, 1, seed + 2) * height)
    const tile = map.getTile(tx, ty)
    const nearStart =
      Math.abs(tx - keepClear.x) <= 1 && Math.abs(ty - keepClear.y) <= 1
    if (nearStart || tile.terrain !== "regolith" || tile.building) continue
    map.place("habitat", tx, ty)
    placed++
  }

  return map
}
