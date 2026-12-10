import { describe, expect, it } from "vitest"
import {
  CleanerBot,
  DROP_SECONDS,
  LEAVE_SECONDS,
  type BotPhase,
  type TileEvent,
} from "./bot"
import { CLEANERS } from "./cleaners"
import { FloorMap } from "./floor"

/** A 2×2 dusty floor with a Dust Buster deployed over all of it. */
function deployVacuum() {
  const floor = new FloorMap(2, 2)
  for (const row of floor.tiles) {
    for (const tile of row) tile.layers = [{ kind: "dust", passes: 1 }]
  }
  floor.tileAt({ x: 1, y: 1 }).layers = []
  const events: TileEvent[] = []
  const tiles = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ]
  const phases: BotPhase[] = []
  const bot = new CleanerBot(
    CLEANERS.vacuum,
    tiles,
    floor,
    (event) => events.push(event),
    (phase) => phases.push(phase),
  )
  return { bot, floor, events, phases }
}

describe("CleanerBot", () => {
  it("drops onto the first tile of its area", () => {
    const { bot, events } = deployVacuum()
    bot.update(DROP_SECONDS / 2)
    expect([bot.phase, bot.phaseTime]).toEqual(["dropping", DROP_SECONDS / 2])
    expect(bot.position).toEqual({ x: 0.5, y: 0.5 })
    expect(events).toEqual([])
  })

  it("works each tile as it reaches its center, along the sweep path", () => {
    const { bot, floor, events } = deployVacuum()
    bot.update(DROP_SECONDS + 0.01)
    expect(bot.phase).toBe("sweeping")
    expect(events).toEqual([{ tile: { x: 0, y: 0 }, result: "cleaned" }])
    expect(floor.topLayer({ x: 0, y: 0 })).toBeNull()
    // Halfway to the next tile at 4 tiles/s.
    bot.update(0.115)
    expect(bot.position.x).toBeCloseTo(1)
    expect(events).toHaveLength(1)
    bot.update(0.4)
    // Serpentine: the second row is driven right to left.
    expect(events.map(({ tile }) => tile)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ])
    expect(events[2].result).toBe("none")
  })

  it("beams up after the last tile and is done", () => {
    const { bot, events, phases } = deployVacuum()
    bot.update(DROP_SECONDS + 0.8)
    expect(bot.phase).toBe("leaving")
    expect(events).toHaveLength(4)
    bot.update(LEAVE_SECONDS)
    expect(bot.phase).toBe("done")
    bot.update(1)
    expect(bot.phase).toBe("done")
    expect(phases).toEqual(["sweeping", "leaving", "done"])
  })
})
