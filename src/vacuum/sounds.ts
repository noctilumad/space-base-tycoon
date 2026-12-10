/* eslint-disable no-sparse-arrays -- gaps are ZzFX defaults, as its designer exports them */
/**
 * Space Sweep's ZzFX sounds, in the same format as the tycoon's
 * `src/constants/sounds.ts` (see there for the parameter order). Paste one
 * into https://killedbyapixel.github.io/ZzFX/ to hear and tweak it, then copy
 * the array back. They're kept short and much softer than the tycoon's,
 * because they play many times a level.
 */
import type { Sound } from "../constants/sounds"

/** A robot falling from orbit: a soft, falling whoosh of filtered noise. */
// prettier-ignore
export const DROP_WHOOSH: Sound = [.3,.05,500,.2,.1,.35,4,1,-1,,,,,,,,,.7,,,-1400]

/** A vacuum pass: a short, muffled pfft. */
// prettier-ignore
export const VACUUM_PFFT: Sound = [.2,.1,1200,.01,.02,.08,4,,-2,,,,,,,,,.5,,,-2500]

/** A mop pass: a low, wobbly squish. */
// prettier-ignore
export const MOP_SQUISH: Sound = [.3,.1,160,.01,.05,.12,0,1.5,-3,,,,,.8,20,,,.6,.03]

/** An obstacle carried off: a little clink that pops up in pitch. */
// prettier-ignore
export const OBSTACLE_POP: Sound = [.35,,700,,.02,.15,1,,,,500,.03]

/** A tile turning shiny: a high two-note chime with an echo. */
// prettier-ignore
export const SHINE_CHIME: Sound = [.4,,1500,.01,.04,.35,0,,,,700,.06,,,,,.1,.6]

/** A robot beaming back up: a rising, shimmering sweep. */
// prettier-ignore
export const BEAM_UP: Sound = [.35,,320,.08,.25,.3,1,,4,,,,.1,,,,,.6,,.3]

/** A deploy that wouldn't help: a gentle two-note "uh-uh". */
// prettier-ignore
export const NOPE: Sound = [.25,,260,,.06,.1,1,,,,-60,.07]

/** The floor is spick and span: a bright "ta-da" that hops up in pitch twice, with an echo. */
// prettier-ignore
export const SPICK_AND_SPAN: Sound = [.5,,523,.02,.25,.4,0,,,,262,.08,.16,,,,.1,.7]
