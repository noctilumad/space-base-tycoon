import { describe, expect, it, vi } from "vitest"
import { AudioSettings } from "./audioSettings"
import { ARMY_MAN_MARCH } from "./constants/sounds"
import { MARCH_BEAT, MAX_SPACEMEN_PER_STATION } from "./crew"
import { Radar } from "./entities/placeables/radar"
import { Spaceman } from "./entities/spaceman"
import { Game } from "./game"
import { SoundPlayer } from "./sound"
import { cycle, newGame, VIEWPORT } from "./testing/gameFixtures"

/** A game with a finished radar station near the center. */
function withRadar(random = cycle(0.5)) {
  const game = newGame(random)
  for (let y = 10; y < 22; y++) {
    for (let x = 18; x < 22; x++) {
      if (game.build("radar", { x, y })) {
        const radar = game.map.getTile(x, y).building!
        radar.state = "complete"
        return { game, radar }
      }
    }
  }
  throw new Error("no radar spot")
}

function withSound(random?: () => number) {
  const sound = new SoundPlayer(undefined, new AudioSettings(null))
  const play = vi.spyOn(sound, "playSound")
  const game = new Game({
    mapSize: 32,
    seed: 1337,
    viewport: VIEWPORT,
    sound,
    random,
  })
  const stomps = () =>
    play.mock.calls.filter(([s]) => s === ARMY_MAN_MARCH).length
  return { game, play, stomps }
}

describe("Crew", () => {
  it("spawns spacemen at a door, up to a cap per station", () => {
    const { game, radar } = withRadar()
    const { spacemen } = game.crew
    game.update(0.01)
    expect(spacemen).toHaveLength(1)
    const first = spacemen[0]
    expect(first.station).toBe(radar)
    expect(game.objects.children).toContain(first.sprite)
    const doors = game.map.doorsOf(radar)
    expect(doors).toContainEqual({
      x: Math.floor(first.pos.x),
      y: Math.floor(first.pos.y),
    })

    // Waits SPAWN_MIN + 0.5 × SPAWN_RANGE = 4.1s between spawns.
    game.update(4)
    expect(spacemen).toHaveLength(1)
    game.update(0.2)
    expect(spacemen).toHaveLength(2)
    for (let i = 0; i < 4; i++) game.update(4.1)
    expect(spacemen).toHaveLength(MAX_SPACEMEN_PER_STATION)
  })

  it("disbands a station's crew, leaving other stations' alone", () => {
    const { game, radar } = withRadar()
    const other = new Radar(0, 0)
    game.update(0.01)
    const [mine] = game.crew.spacemen
    const theirs = new Spaceman(other, { x: 2, y: 0 }, () => 0.5)
    game.crew.spacemen.push(theirs)
    const destroy = vi.spyOn(mine.sprite, "destroy")
    game.crew.disband(radar as Radar)
    expect(game.crew.spacemen).toEqual([theirs])
    expect(destroy).toHaveBeenCalledOnce()
  })

  it("removes spacemen once they're back home", () => {
    const { game } = withRadar()
    game.update(0.01)
    const spaceman = game.crew.spacemen[0]
    spaceman.state = "home"
    game.update(0.01)
    expect(game.crew.spacemen).not.toContain(spaceman)
    expect(spaceman.sprite.destroyed).toBe(true)
  })

  it("doesn't spawn from a station still being planned or built", () => {
    const { game, radar } = withRadar()
    radar.state = "planned"
    game.update(0.01)
    radar.state = "building"
    game.update(0.01)
    expect(game.crew.spacemen).toHaveLength(0)
  })

  it("doesn't spawn from a station with no open doors", () => {
    const game = newGame(cycle(0.5))
    const radar = game.map.place("radar", 0, 0)
    for (const d of game.map.doorsOf(radar)) game.map.place("habitat", d.x, d.y)
    game.update(0.01)
    expect(game.crew.spacemen).toHaveLength(0)
  })

  it("won't be built on, and re-routes those a building cuts off", () => {
    // Varied values so the wander target lands away from the station.
    const { game } = withRadar(cycle(0.5, 0.95, 0.95))
    game.update(0.01)
    const spaceman = game.crew.spacemen[0]
    expect(game.canBuild("habitat", spaceman.tile)).toBe(false)

    // Let them pick a route, then build on a tile further along it.
    game.update(0.01)
    const route = spaceman.remainingPath
    // Building off the route leaves it alone.
    const far = Array.from({ length: 32 }, (_, x) => ({ x, y: 0 })).find((t) =>
      game.canBuild("habitat", t),
    )!
    game.build("habitat", far)
    expect(spaceman.remainingPath).toBe(route)
    const ahead = route.slice(1).find((t) => game.canBuild("habitat", t))!
    expect(ahead).toBeDefined()
    game.build("habitat", ahead)
    expect(spaceman.remainingPath).toEqual([spaceman.pathStart])
  })

  it("marches while astronauts walk, on one shared beat", () => {
    // Varied so wander targets land off the station.
    const { game, stomps } = withSound(cycle(0.5, 0.95, 0.95))
    const radar = game.map.place("radar", 2, 2)
    game.update(0.01) // first astronaut out
    game.update(0.01) // and walking
    expect(game.crew.spacemen[0].isMoving).toBe(true)
    expect(stomps()).toBe(1) // straight away

    game.update(MARCH_BEAT * 0.9)
    expect(stomps()).toBe(1)
    game.update(MARCH_BEAT * 0.2)
    expect(stomps()).toBe(2)

    // A second walker doesn't double the beat.
    game.crew.spacemen.push(new Spaceman(radar, { x: 4, y: 3 }, () => 0.9))
    game.update(MARCH_BEAT)
    expect(stomps()).toBe(3)

    // One long frame plays one stomp, not a backlog.
    game.update(MARCH_BEAT * 3)
    expect(stomps()).toBe(4)
  })

  it("stops marching when nobody walks, and restarts on the next step", () => {
    const { game, play } = withSound()
    // Not placed on the map, so it won't send out crew of its own.
    const radar = new Radar(2, 2)
    const walker = new Spaceman(radar, { x: 4, y: 3 }, () => 0.5)
    // Only follow the paths we give it; no wandering of its own.
    vi.spyOn(walker, "think").mockImplementation((_, dt) => walker.update(dt))
    game.crew.spacemen.push(walker)
    walker.setPath([
      { x: 4, y: 3 },
      { x: 5, y: 3 },
    ])
    game.update(0.01)
    expect(play).toHaveBeenLastCalledWith(ARMY_MAN_MARCH)
    walker.setPath([])
    play.mockClear()
    game.update(MARCH_BEAT * 2)
    expect(play).not.toHaveBeenCalledWith(ARMY_MAN_MARCH)

    walker.setPath([{ x: 5, y: 3 }])
    game.update(0.01)
    expect(play).toHaveBeenCalledWith(ARMY_MAN_MARCH)
  })
})
