import { Container } from "pixi.js"
import { gridToWorld, Point, TILE_HEIGHT, TILE_WIDTH } from "../iso"
import { TileMap } from "../map"
import { RESOURCE_TYPES, ResourceType } from "../resources"
import { hash } from "../utils/noise"
import { makeSprite } from "./assets"

/** Seed for where decals sit in their tile and which way they face. */
const DECAL_SEED = 23

/**
 * Resource deposits marked on the ground so the player can see where to
 * put a refinery: a decal per unit of each resource in a tile (rocks for
 * iron ore, ice-filled cracks for water ice), scattered, with cracks
 * running in random directions. Deposits never change, so this is built once.
 */
export function buildDeposits(map: TileMap): Container {
  const layer = new Container()
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const { resources } = map.getTile(tx, ty)
      RESOURCE_TYPES.forEach((type, r) => {
        for (let i = 0; i < resources[type]; i++) {
          layer.addChild(makeDecal(type, tx, ty, i * RESOURCE_TYPES.length + r))
        }
      })
    }
  }
  return layer
}

/** Decals drawn top-down that lie flat, so can face any way on the ground. */
const FLAT_DECALS: ReadonlySet<ResourceType> = new Set(["waterIce"])

/**
 * The `i`th decal on a tile, at a fixed random spot. Flat ones turn to a
 * random direction; others, standing up off the ground, may be mirrored.
 */
function makeDecal(
  type: ResourceType,
  tx: number,
  ty: number,
  i: number,
): Container {
  const r = hash(tx * 31 + i, ty * 31 + i, DECAL_SEED + 1)
  const decal = FLAT_DECALS.has(type) ? lyingFlat(type, r) : makeSprite(type)
  if (!FLAT_DECALS.has(type) && r < 0.5) decal.scale.x = -1
  const at = spotInTile(tx, ty, i)
  decal.position.set(at.x, at.y)
  return decal
}

/**
 * A top-down decal turned by `turn` of a full circle on the ground, then
 * flattened to half height like everything else in the 2:1 view.
 */
function lyingFlat(type: ResourceType, turn: number): Container {
  const ground = new Container()
  ground.label = type
  ground.scale.y = TILE_HEIGHT / TILE_WIDTH
  const sprite = makeSprite(type)
  sprite.rotation = turn * Math.PI * 2
  ground.addChild(sprite)
  return ground
}

/** A fixed random spot well inside a tile's diamond. */
function spotInTile(tx: number, ty: number, i: number): Point {
  // Inset from the edges so decals stay inside their own tile.
  const gx = tx + 0.25 + 0.5 * hash(tx * 31 + i, ty, DECAL_SEED)
  const gy = ty + 0.25 + 0.5 * hash(tx, ty * 31 + i, DECAL_SEED)
  return gridToWorld(gx, gy)
}
