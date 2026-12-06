import { Assets, Sprite, Texture } from "pixi.js"
import {
  ART_CATALOG,
  ART_SLOTS,
  artUrl,
  type ArtChoices,
  type ArtSlot,
  type ArtState,
} from "./art-catalog"

/** Pixi asset alias for one state of a slot, whichever variant is chosen. */
export function artAlias<S extends ArtSlot>(slot: S, state: ArtState<S>) {
  return `vacuum/${slot}/${state}`
}

/** Every slot/state pair with its alias (states as plain strings). */
const SLOT_STATES = ART_SLOTS.flatMap((slot) => {
  const states: readonly string[] = ART_CATALOG[slot].states
  return states.map((state) => ({
    slot,
    state,
    alias: `vacuum/${slot}/${state}`,
  }))
})

/** Every alias `loadArt` registers. */
export const ART_ALIASES = SLOT_STATES.map(({ alias }) => alias)

/** Rasterize SVGs at 2× so they stay crisp when zoomed in. */
const SVG_RESOLUTION = 2

/** Register every slot/state alias with the chosen variant's file, then load them. */
export async function loadArt(choices: ArtChoices): Promise<void> {
  for (const { slot, state, alias } of SLOT_STATES) {
    Assets.add({
      alias,
      src: artUrl(slot, choices[slot], state),
      data: { resolution: SVG_RESOLUTION },
    })
  }
  await Assets.load(ART_ALIASES)
}

/** A sprite for a loaded slot state, anchored at its ground point. */
export function makeArtSprite<S extends ArtSlot>(
  slot: S,
  state: ArtState<S>,
): Sprite {
  const alias = artAlias(slot, state)
  const sprite = new Sprite(Texture.from(alias))
  const { anchor } = ART_CATALOG[slot]
  sprite.anchor.set(anchor.x, anchor.y)
  sprite.label = alias
  return sprite
}
