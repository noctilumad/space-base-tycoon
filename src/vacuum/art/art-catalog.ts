/**
 * Every swappable visual in Space Sweep. A **slot** is one thing the game
 * draws (the floor, a dust drift, a robot); its **states** are the looks the
 * game switches between (floor `scuffed` -> `shiny`, dust `3` -> `1` passes
 * left); its **variants** are alternative art styles, one of which is chosen
 * in `art-config.ts`. Files: `public/assets/vacuum/<slot>/<variant>-<state>.svg`.
 */
type SlotDef = {
  states: readonly string[]
  variants: readonly string[]
  /**
   * The point in the image that sits on the object's ground position, as a
   * fraction of the canvas: tile center for flat art, the spot under the
   * object for things that stand up.
   */
  anchor: { x: number; y: number }
  /** SVG canvas size in px (drawn at 1× zoom). */
  size: { width: number; height: number }
}

/** Flat art covering exactly one 64×32 isometric diamond, anchored at its center. */
const FLAT_TILE = {
  anchor: { x: 0.5, y: 0.5 },
  size: { width: 64, height: 32 },
} as const

export const ART_CATALOG = {
  floor: {
    states: ["scuffed", "shiny"],
    variants: ["checker-tangerine", "terrazzo-avocado"],
    ...FLAT_TILE,
  },
  sparkle: { states: ["1"], variants: ["star"], ...FLAT_TILE },
} as const satisfies Record<string, SlotDef>

export type ArtSlot = keyof typeof ART_CATALOG
export type ArtVariant<S extends ArtSlot> =
  (typeof ART_CATALOG)[S]["variants"][number]
export type ArtState<S extends ArtSlot> =
  (typeof ART_CATALOG)[S]["states"][number]

/** One chosen variant per slot. */
export type ArtChoices = { [S in ArtSlot]: ArtVariant<S> }

// Object.keys loses the key type; the keys are exactly the catalog's slots.
export const ART_SLOTS = Object.keys(ART_CATALOG) as ArtSlot[]

/** URL of one art file, through Vite's base URL like `src/graphics/assets.ts`. */
export function artUrl(slot: ArtSlot, variant: string, state: string): string {
  return `${import.meta.env.BASE_URL}assets/vacuum/${slot}/${variant}-${state}.svg`
}
