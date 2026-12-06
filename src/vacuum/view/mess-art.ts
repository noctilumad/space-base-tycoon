/**
 * Which art the map draws for each kind of mess and obstacle. Level-2 art
 * plugs in by changing a row here; nothing else in the renderer names slots.
 */
import type { Sprite } from "pixi.js"
import { ART_CATALOG } from "../art/art-catalog"
import { makeArtSprite } from "../art/load-art"
import type { MessLayer, MessKind } from "../floor"
import type { Obstacle, ObstacleKind } from "../obstacles"

/** Art slots drawn as a flat decal on the floor, with one state per pass left ("1", "2", ...). */
type DecalSlot = "dust" | "goo"

/** A decal slot, optionally tinted so it can stand in for a kind that has no art yet. */
type MessArt = { slot: DecalSlot; tint?: number }

/** `null`: nothing is drawn (scuff is part of the floor tile itself). */
export const MESS_ART: Record<MessKind, MessArt | null> = {
  dust: { slot: "dust" },
  goo: { slot: "goo" },
  // Stand-ins until the level-2 art lands: tinted dust and goo.
  grit: { slot: "dust", tint: 0x8a6a4a },
  cereal: { slot: "dust", tint: 0xe9b23f },
  milk: { slot: "goo", tint: 0xf4e4c1 },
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
  const art = MESS_ART[layer.kind]
  if (!art) return null
  const states = ART_CATALOG[art.slot].states
  const lowerStates = states.filter((state) => Number(state) <= layer.passes)
  const state = lowerStates[lowerStates.length - 1] ?? states[0]
  const sprite = makeArtSprite(art.slot, state)
  if (art.tint !== undefined) sprite.tint = art.tint
  if (state !== String(layer.passes)) sprite.alpha = FALLBACK_ALPHA
  return sprite
}

const TOY_STATES = ["a", "b", "c"] as const

/** Obstacle sprite, or null for kinds without art yet. Toys cycle through their looks by id (1 = a). */
export function makeObstacleSprite(obstacle: Obstacle): Sprite | null {
  const makers: Record<ObstacleKind, (() => Sprite) | null> = {
    toy: () =>
      makeArtSprite("toy", TOY_STATES[(obstacle.id - 1) % TOY_STATES.length]),
    boulder: () => makeArtSprite("boulder", "1"),
    buggy: null,
  }
  return makers[obstacle.kind]?.() ?? null
}
