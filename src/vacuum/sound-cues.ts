/**
 * Sound cues for what happens on the floor. They play through the tycoon's
 * shared SoundPlayer, so they follow its mute and volume settings and stay
 * silent until the first tap or key press unlocks audio.
 */
import type { Sound } from "../constants/sounds"
import { sound, type SoundPlayer } from "../sound"
import type { CleanerId } from "./cleaners"
import {
  BEAM_UP,
  DROP_WHOOSH,
  MOP_SQUISH,
  NOPE,
  OBSTACLE_POP,
  SHINE_CHIME,
  SPICK_AND_SPAN,
  VACUUM_PFFT,
} from "./sounds"

export type Cue =
  "drop" | "vacuum" | "squish" | "remove" | "shine" | "beamUp" | "nope" | "win"

/**
 * Each cue's sound, and the shortest time in ms between two plays of it.
 * Robots work several tiles a second, often several at once, so the
 * per-tile cues are spaced out to keep a busy floor from rattling.
 */
const CUES: Record<Cue, { sound: Sound; minGapMs: number }> = {
  drop: { sound: DROP_WHOOSH, minGapMs: 100 },
  vacuum: { sound: VACUUM_PFFT, minGapMs: 350 },
  squish: { sound: MOP_SQUISH, minGapMs: 350 },
  remove: { sound: OBSTACLE_POP, minGapMs: 100 },
  shine: { sound: SHINE_CHIME, minGapMs: 150 },
  beamUp: { sound: BEAM_UP, minGapMs: 100 },
  nope: { sound: NOPE, minGapMs: 100 },
  win: { sound: SPICK_AND_SPAN, minGapMs: 100 },
}

/** The cue for a tile a robot just worked. */
export function tileWorkCue(
  cleaner: CleanerId,
  result: "cleaned" | "removed",
  isTileDone: boolean,
): Cue {
  if (result === "removed") return "remove"
  if (isTileDone) return "shine"
  return cleaner === "mop" ? "squish" : "vacuum"
}

export class CuePlayer {
  private readonly lastPlayedAt = new Map<Cue, number>()

  constructor(
    private readonly player: SoundPlayer = sound,
    /** Current time in ms, like performance.now. */
    private readonly now: () => number = () => performance.now(),
  ) {}

  /** Plays `cue`, unless it already played within its minimum gap. */
  play(cue: Cue): void {
    const time = this.now()
    const lastTime = this.lastPlayedAt.get(cue) ?? -Infinity
    if (time - lastTime < CUES[cue].minGapMs) return
    this.lastPlayedAt.set(cue, time)
    this.player.playSound(CUES[cue].sound)
  }
}

/** Space Sweep's cue player. */
export const cues = new CuePlayer()
