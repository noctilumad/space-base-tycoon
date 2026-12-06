/**
 * Which art the map draws for each kind of mess and obstacle. Nothing else in
 * the renderer names slots.
 */
import type { Sprite } from "pixi.js"
import { ART_CATALOG } from "../art/art-catalog"
import { makeArtSprite } from "../art/load-art"
import type { MessLayer, MessKind } from "../floor"
import type { Obstacle } from "../obstacles"

/** Art slots drawn as a flat decal on the floor, with one state per pass left ("1", "2", ...). */
type DecalSlot = "dust" | "goo" | "grit" | "cereal" | "milk"

/** The decal slot for each mess kind. `null`: nothing is drawn (scuff is part of the floor tile itself). */
export const MESS_ART: Record<MessKind, DecalSlot | null> = {
  dust: "dust",
  goo: "goo",
  grit: "grit",
  cereal: "cereal",
  milk: "milk",
  scuff: null,
}

/** How faint a decal is when its exact pass count has no art and a lower state stands in. */
export const FALLBACK_ALPHA = 0.7

/**
 * The decal for a mess layer, or null when the kind draws nothing. Uses the
 * state named after the passes left; when that state doesn't exist, the
 * nearest lower one, drawn fainter.
 */
export function makeMessSprite(layer: MessLayer): Sprite | null {
  const slot = MESS_ART[layer.kind]
  if (!slot) return null
  const states = ART_CATALOG[slot].states
  const lowerStates = states.filter((state) => Number(state) <= layer.passes)
  const state = lowerStates[lowerStates.length - 1] ?? states[0]
  const sprite = makeArtSprite(slot, state)
  if (state !== String(layer.passes)) sprite.alpha = FALLBACK_ALPHA
  return sprite
}

const TOY_STATES = ["a", "b", "c"] as const

/**
 * The sprite for an obstacle. Toys cycle through their looks by id (1 = a).
 * The buggy's art spans its whole 2×2 footprint; FloorView stands it on the
 * footprint's center.
 */
export function makeObstacleSprite(obstacle: Obstacle): Sprite {
  if (obstacle.kind === "toy") {
    const look = TOY_STATES[(obstacle.id - 1) % TOY_STATES.length]
    return makeArtSprite("toy", look)
  }
  return makeArtSprite(obstacle.kind, "1")
}
