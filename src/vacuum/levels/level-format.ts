/**
 * Levels are hand-written text grids: one character per tile, explained by a
 * legend. For example, with `legend["2"] = { layers: [{ kind: "dust", passes: 2 }] }`
 * every "2" in `rows` is a floor tile under a dust drift that takes two passes.
 */
import { FloorMap, type MessLayer } from "../floor"
import { obstacleFootprint, type ObstacleKind } from "../obstacles"

/** What one legend character stands for. */
export type TileRecipe = {
  /** Defaults to true. Tiles that aren't floor ignore `layers` and `obstacle`. */
  isFloor?: boolean
  /** Mess on this tile, top layer first. The bottom scuff layer is added for you. */
  layers?: MessLayer[]
  /**
   * An obstacle sitting on top of `layers`. Bigger obstacles are drawn as a
   * block of the same character; the block's top-left tile is the origin.
   */
  obstacle?: ObstacleKind
}

export type LevelDefinition = {
  id: string
  name: string
  /** Deployments needed for three stars. */
  par: number
  /** One string per row (y), one character per tile (x). */
  rows: string[]
  legend: Record<string, TileRecipe>
}

/** Every floor tile ends with this layer: the dull floor that only the Polisher shines up. */
const SCUFF: MessLayer = { kind: "scuff", passes: 1 }

/** Builds the floor for a level. Throws on ragged rows, unknown characters and broken obstacle blocks. */
export function parseLevel(def: LevelDefinition): FloorMap {
  const width = def.rows[0]?.length ?? 0
  const floor = new FloorMap(width, def.rows.length)
  const charAt = (x: number, y: number) => def.rows[y]?.[x]

  def.rows.forEach((row, y) => {
    if (row.length !== width) {
      throw new Error(
        `${def.id}: row ${y} has ${row.length} tiles, but row 0 has ${width}`,
      )
    }
    for (let x = 0; x < width; x++) {
      const recipe = def.legend[row[x]]
      if (!recipe) {
        throw new Error(
          `${def.id}: unknown tile "${row[x]}" at row ${y}, column ${x}`,
        )
      }
      const tile = floor.tileAt({ x, y })
      tile.isFloor = recipe.isFloor ?? true
      if (tile.isFloor) {
        const layers = recipe.layers ?? []
        tile.layers = [...layers, SCUFF].map((layer) => ({ ...layer }))
      }
    }
  })

  // Obstacles go in once every tile exists, scanning row by row so the first
  // character of a block is its top-left origin.
  def.rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      const kind = def.legend[row[x]].obstacle
      const isCovered = floor.tileAt({ x, y }).obstacle !== null
      if (!kind || !floor.tileAt({ x, y }).isFloor || isCovered) continue
      for (const p of obstacleFootprint(kind, { x, y })) {
        if (charAt(p.x, p.y) !== row[x]) {
          throw new Error(
            `${def.id}: the ${kind} at row ${y}, column ${x} also needs row ${p.y}, column ${p.x} to be "${row[x]}"`,
          )
        }
      }
      floor.placeObstacle(kind, { x, y })
    }
  })
  return floor
}
