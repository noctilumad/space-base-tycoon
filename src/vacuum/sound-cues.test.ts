import { describe, expect, it, vi } from "vitest"
import { AudioSettings } from "../audioSettings"
import { SoundPlayer } from "../sound"
import { CuePlayer, tileWorkCue } from "./sound-cues"
import { NOPE, VACUUM_PFFT } from "./sounds"

function setup() {
  const player = new SoundPlayer(undefined, new AudioSettings(null))
  const playSound = vi.spyOn(player, "playSound")
  let time = 1_000
  const cues = new CuePlayer(player, () => time)
  const wait = (ms: number) => (time += ms)
  return { cues, playSound, wait }
}

describe("CuePlayer", () => {
  it("plays each cue's sound", () => {
    const { cues, playSound } = setup()
    cues.play("vacuum")
    cues.play("nope")
    expect(playSound.mock.calls).toEqual([[VACUUM_PFFT], [NOPE]])
  })

  it("spaces out repeats of a cue so a fast sweep isn't noisy", () => {
    const { cues, playSound, wait } = setup()
    cues.play("vacuum")
    wait(250)
    cues.play("vacuum")
    expect(playSound).toHaveBeenCalledTimes(1)
    wait(100)
    cues.play("vacuum")
    expect(playSound).toHaveBeenCalledTimes(2)
  })
})

describe("tileWorkCue", () => {
  it("pops for an obstacle, chimes for a shiny tile, else vacuums or squishes", () => {
    expect(tileWorkCue("claw", "removed", false)).toBe("remove")
    expect(tileWorkCue("polisher", "cleaned", true)).toBe("shine")
    expect(tileWorkCue("mop", "cleaned", false)).toBe("squish")
    expect(tileWorkCue("vacuum", "cleaned", false)).toBe("vacuum")
  })
})
