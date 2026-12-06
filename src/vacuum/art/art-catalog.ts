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

/** Toys and rocks: the 64×32 diamond plus 16px of headroom, anchored at the tile center. */
const ON_TILE = {
  anchor: { x: 0.5, y: 32 / 48 },
  size: { width: 64, height: 48 },
} as const

/**
 * The moon buggy covers a 2×2 block of tiles: its canvas is the 128×64
 * diamond of that block plus 32px of headroom. The renderer places it at the
 * **center of the obstacle's footprint** (the corner the four tiles share),
 * not at its origin tile.
 */
const ON_TWO_BY_TWO = {
  anchor: { x: 0.5, y: 64 / 96 },
  size: { width: 128, height: 96 },
} as const

/** Robots, anchored at the ground point under them. */
const ROBOT = {
  states: ["idle"],
  anchor: { x: 0.5, y: 48 / 56 },
  size: { width: 48, height: 56 },
} as const

export const ART_CATALOG = {
  floor: {
    states: ["scuffed", "shiny"],
    variants: ["checker-tangerine", "terrazzo-avocado"],
    ...FLAT_TILE,
  },
  dust: {
    states: ["1", "2", "3"],
    variants: ["drift", "clumps"],
    ...FLAT_TILE,
  },
  goo: {
    states: ["1", "2"],
    variants: ["slime-green", "jelly-purple"],
    ...FLAT_TILE,
  },
  sparkle: { states: ["1"], variants: ["star"], ...FLAT_TILE },
  /** Three different toys: a ray gun, a three-eyed duck, stacking rings. */
  toy: { states: ["a", "b", "c"], variants: ["classic"], ...ON_TILE },
  boulder: { states: ["1"], variants: ["moon-rock", "red-rock"], ...ON_TILE },
  vacuum: { variants: ["canister", "dome"], ...ROBOT },
  shopVac: { variants: ["drum", "treads"], ...ROBOT },
  mop: { variants: ["bucket-bot", "spin-mop"], ...ROBOT },
  claw: { variants: ["arcade-claw", "arm-rover"], ...ROBOT },
  gravLift: { variants: ["saucer", "crane"], ...ROBOT },
  polisher: { variants: ["floor-buffer", "disc-bot"], ...ROBOT },
  cereal: {
    states: ["1"],
    variants: ["alien-loops", "star-puffs"],
    ...FLAT_TILE,
  },
  /** Milk puddles: `1` is a small puddle (1 pass left), `2` a big one. */
  milk: { states: ["1", "2"], variants: ["cream", "moon-blue"], ...FLAT_TILE },
  grit: {
    states: ["1", "2"],
    variants: ["gravel", "crystal-shards"],
    ...FLAT_TILE,
  },
  buggy: {
    states: ["1"],
    variants: ["lunar-rover", "dune-buggy"],
    ...ON_TWO_BY_TWO,
  },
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
