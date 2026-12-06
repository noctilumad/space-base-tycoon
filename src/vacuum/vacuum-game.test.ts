import { describe, expect, it } from "vitest"
import { seededRandom } from "../utils/random"
import { ART_CONFIG } from "./art/art-config"
import { LEVEL_1 } from "./levels/level-1"
import { parseLevel } from "./levels/level-format"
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
    expect(world.children).toEqual([game.floorView.view])
    // Shading goes over the floor, under obstacles and robots.
    const layers = game.floorView.view.children.slice(-2)
    expect(layers).toEqual([game.preview.view, game.floorView.objects])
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

  it("deploys a useful plan over the whole area at once", () => {
    const game = newGame()
    game.pointAt({ x: 4, y: 1 }, true)
    clickDock(game, "Deploy")
    const floor = game.floor
    expect(floor.topLayer({ x: 4, y: 1 })).toEqual({ kind: "dust", passes: 2 })
    expect(floor.topLayer({ x: 5, y: 1 })?.kind).toBe("scuff")
    expect(game.plan?.tiles.map(({ passesLeft }) => passesLeft)).toEqual([
      2, 0, 1, 0,
    ])
  })

  it("leaves the floor alone when the robot can't help, with a hint", () => {
    const game = newGame()
    game.select("polisher")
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
})
