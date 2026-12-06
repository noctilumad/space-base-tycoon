import { describe, expect, it, vi } from "vitest"
import { tileToWorld } from "../iso"
import { seededRandom } from "../utils/random"
import { DROP_SECONDS } from "./bot"
import { ART_CONFIG } from "./art/art-config"
import { LEVEL_1 } from "./levels/level-1"
import { parseLevel } from "./levels/level-format"
import { cues } from "./sound-cues"
import { POINT_AT_FLOOR_HINT, VacuumGame } from "./vacuum-game"

function newGame() {
  const screen = { width: 1280, height: 800 }
  return new VacuumGame(parseLevel(LEVEL_1), screen, ART_CONFIG)
}

function clickDock(game: VacuumGame, text: string) {
  const buttons = [...game.dock.element.querySelectorAll("button")]
  buttons.find((button) => button.textContent?.includes(text))?.click()
}

describe("VacuumGame", () => {
  it("shows the level in front of the stars", () => {
    const screen = { width: 1280, height: 800 }
    const floor = parseLevel(LEVEL_1)
    const game = new VacuumGame(floor, screen, ART_CONFIG, seededRandom(1))
    const [stars, world] = game.view.children
    expect(stars.getLocalBounds().width).toBeGreaterThan(1000)
    expect(world).toBe(game.camera.world)
    expect(world.children).toEqual([game.floorView.view, game.effects.view])
    // Shading goes over the floor, under obstacles and robots; no-entry
    // signs go over them.
    const layers = game.floorView.view.children.slice(-3)
    expect(layers).toEqual([
      game.preview.view,
      game.floorView.objects,
      game.preview.marks,
    ])
  })

  it("refits the level and redraws the stars on resize", () => {
    const game = newGame()
    const desktopZoom = game.camera.zoom
    game.resize(390, 844)
    const [stars] = game.view.children
    expect(game.view.children).toHaveLength(2)
    expect(game.camera.zoom).toBeLessThan(desktopZoom)
    expect(stars.getLocalBounds().width).toBeLessThan(400)
  })

  it("fits the level below the HUD", () => {
    const game = newGame()
    const fullHeightY = game.camera.world.y
    game.hudHeight = 60
    game.resize(1280, 800)
    // Fitting into 60 px less height, then moving down by 60 px, centers
    // the level 30 px lower.
    expect(game.camera.world.y).toBeCloseTo(fullHeightY + 30)
  })

  it("starts over on a new floor, clearing robots, effects and the preview", () => {
    const game = newGame()
    const onDeploy = vi.fn()
    game.onDeploy = onDeploy
    game.pointAt({ x: 4, y: 1 }, true)
    game.deploy()
    expect(onDeploy).toHaveBeenCalledOnce()
    game.update(DROP_SECONDS + 0.01)
    const oldFloorView = game.floorView
    const floor = parseLevel(LEVEL_1)
    game.loadFloor(floor)
    expect([game.floor, game.bots, game.plan]).toEqual([floor, [], null])
    expect(game.effects.view.children).toEqual([])
    expect(oldFloorView.view.destroyed).toBe(true)
    expect(game.camera.world.children).toEqual([
      game.floorView.view,
      game.effects.view,
    ])
  })

  it("plans the selected robot where the player points", () => {
    const game = newGame()
    clickDock(game, "Grit Gulper")
    clickDock(game, "Rotate")
    game.pointAt({ x: 4, y: 1 }, true)
    expect(game.plan?.tiles.map(({ tile }) => tile)).toEqual([
      { x: 3, y: 1 },
      { x: 4, y: 1 },
      { x: 5, y: 1 },
    ])
    expect(game.isPinned).toBe(true)
    game.rotate()
    expect([game.rotation, game.plan?.origin]).toEqual([0, { x: 4, y: 0 }])

    game.pointAt({ x: 20, y: 1 }, true)
    expect([game.anchor, game.plan, game.isPinned]).toEqual([null, null, false])
  })

  it("sends a robot down that sweeps the area, then beams back up", () => {
    const game = newGame()
    game.pointAt({ x: 4, y: 1 }, true)
    clickDock(game, "Deploy")
    const [{ bot, view }] = game.bots
    expect(view.view.parent).toBe(game.floorView.objects)
    expect(game.dock.element.textContent).toContain("1/2 out")
    const floor = game.floor
    game.update(DROP_SECONDS)
    game.update(0.01)
    expect(floor.topLayer({ x: 4, y: 1 })).toEqual({ kind: "dust", passes: 2 })
    expect(floor.topLayer({ x: 5, y: 1 })?.kind).toBe("dust")
    expect(game.effects.view.children).toHaveLength(6) // a dust puff
    game.update(10)
    expect([bot.phase, game.bots, view.view.destroyed]).toEqual([
      "done",
      [],
      true,
    ])
    expect(game.dock.element.textContent).not.toContain("out")
    expect(floor.topLayer({ x: 5, y: 1 })?.kind).toBe("scuff")
    expect(game.plan?.tiles.map(({ passesLeft }) => passesLeft)).toEqual([
      2, 0, 1, 0,
    ])
  })

  it("leaves the floor alone when the robot can't help, with a hint", () => {
    const game = newGame()
    game.select("gravLift")
    game.pointAt({ x: 4, y: 1 }, false)
    game.deploy()
    expect(game.floor.topLayer({ x: 4, y: 1 })?.kind).toBe("dust")
    expect(game.dock.element.textContent).toContain(
      "Use the Dust Buster on the dust first",
    )
    game.pointAt(null, false)
    game.deploy()
    expect(game.plan).toBeNull()
    expect(game.dock.element.textContent).toContain(POINT_AT_FLOOR_HINT)
  })

  it("sends no more robots of a kind than may be out at once", () => {
    const game = newGame()
    game.select("polisher")
    game.pointAt({ x: 6, y: 4 }, true)
    game.deploy()
    game.deploy()
    expect(game.bots).toHaveLength(1)
    expect(game.dock.element.textContent).toContain(
      "Every Space Buffer is out. Wait for one to beam back up",
    )
    expect(game.dock.element.textContent).toContain("1/1 out")
  })

  it("lifts toys away, and boulders in a tractor beam", () => {
    const game = newGame()
    const lift = vi.spyOn(game.effects, "lift")
    const [toy] = game.floorView.objects.children
    game.select("claw")
    game.pointAt({ x: 1, y: 1 }, false)
    game.deploy()
    game.select("gravLift")
    game.pointAt({ x: 1, y: 3 }, false)
    game.deploy()
    game.update(DROP_SECONDS + 0.01)
    expect(lift).toHaveBeenCalledWith(toy, false)
    expect(game.effects.view.children).toHaveLength(2)
    expect(lift.mock.calls[1]).toEqual([
      expect.objectContaining({ label: "vacuum/boulder/1" }),
      true,
    ])
  })

  it("splashes where it mops and sparkles where a tile turns shiny", () => {
    const game = newGame()
    const splash = vi.spyOn(game.effects, "splash")
    const sparkle = vi.spyOn(game.effects, "sparkle")
    game.select("mop")
    game.rotate()
    game.pointAt({ x: 6, y: 2 }, false)
    game.deploy()
    game.select("polisher")
    game.pointAt({ x: 6, y: 4 }, false)
    game.deploy()
    game.update(DROP_SECONDS + 0.01)
    expect(sparkle).toHaveBeenCalledWith(tileToWorld(5, 3))
    game.update(1)
    expect(splash).toHaveBeenCalledWith(tileToWorld(6, 2))
  })
})

describe("VacuumGame sounds", () => {
  it("cues the drop, each worked tile, the beam-up and a deploy that can't help", () => {
    const play = vi.spyOn(cues, "play").mockImplementation(() => {})
    const game = newGame()
    game.select("gravLift")
    game.pointAt({ x: 4, y: 1 }, false)
    game.deploy()
    game.select("claw")
    game.pointAt({ x: 1, y: 1 }, false)
    game.deploy()
    game.update(DROP_SECONDS + 0.01)
    game.update(10)
    expect(play.mock.calls.flat()).toEqual(["nope", "drop", "remove", "beamUp"])
    play.mockRestore()
  })
})
