import type { ArtChoices } from "./art-catalog"

/**
 * Which art variant the game uses for each slot.
 *
 * To swap: replace the name on a slot's line with another variant of that
 * slot. `art-gallery.html` shows every variant side by side, with the exact
 * line to paste. To try a variant without editing this file, add `?art=` to
 * the game URL, e.g. `?art=vacuum:dome,floor:terrazzo-avocado`.
 */
export const ART_CONFIG: ArtChoices = {
  floor: "checker-tangerine",
  dust: "drift",
  goo: "slime-green",
  sparkle: "star",
  toy: "classic",
  boulder: "moon-rock",
  vacuum: "canister",
  shopVac: "drum",
  mop: "bucket-bot",
  claw: "arcade-claw",
  gravLift: "saucer",
  polisher: "floor-buffer",
  cereal: "alien-loops",
  milk: "cream",
  grit: "gravel",
  buggy: "lunar-rover",
}
