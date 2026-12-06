import { Container, Graphics } from "pixi.js"
import { AssetName, BuildingType, ICE_VARIANTS, makeSprite } from "./assets"
import { BuildingView } from "./buildingView"
import { Point, tileCornersWorld, tileToWorld } from "../iso"
import { PLACEABLES } from "../entities/placeables/buildings"
import { TileMap } from "../map"
import { hash } from "../utils/noise"

/**
 * Footprint origin for a building of `type` centered as closely as
 * possible on a continuous grid position (the cursor). For 1×1 buildings
 * this is simply the tile under the cursor.
 */
export function footprintOrigin(type: BuildingType, grid: Point): Point {
  const half = PLACEABLES[type].size / 2
  return { x: Math.round(grid.x - half), y: Math.round(grid.y - half) }
}

/** Seed for picking each ice tile's starting crack pattern. */
const ICE_VARIANT_SEED = 7

/** The sprite for a tile's terrain; ice gets a per-tile crack pattern. */
export function groundAsset(map: TileMap, tx: number, ty: number): AssetName {
  const terrain = map.getTile(tx, ty).terrain
  if (terrain !== "ice") return terrain
  const i = Math.floor(hash(tx, ty, ICE_VARIANT_SEED) * ICE_VARIANTS.length)
  return ICE_VARIANTS[i]
}

/** One sprite per tile, in row-major order (index = ty × width + tx). */
export function buildGround(map: TileMap): Container {
  const ground = new Container()
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const sprite = makeSprite(groundAsset(map, tx, ty))
      const w = tileToWorld(tx, ty)
      sprite.position.set(w.x, w.y)
      ground.addChild(sprite)
    }
  }
  return ground
}

/** A view for each building on the map, added to `into`. */
export function buildBuildings(map: TileMap, into: Container): BuildingView[] {
  return map.buildings.map((building) => {
    const view = new BuildingView(building)
    into.addChild(view.view)
    return view
  })
}

export { placeOnFootprint } from "./buildingView"

export function drawTileOutline(
  g: Graphics,
  tile: Point,
  color: number,
  alpha = 1.0,
): void {
  const pts = tileCornersWorld(tile.x, tile.y).flatMap((p) => [p.x, p.y])
  g.poly(pts)
    .fill({ color, alpha: alpha * 0.3 })
    .stroke({ color, alpha, width: 1.5 })
}
