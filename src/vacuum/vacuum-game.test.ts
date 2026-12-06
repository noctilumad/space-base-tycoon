import { describe, expect, it } from "vitest"
import { seededRandom } from "../utils/random"
import { LEVEL_1 } from "./levels/level-1"
import { parseLevel } from "./levels/level-format"
import { VacuumGame } from "./vacuum-game"

describe("VacuumGame", () => {
  it("shows the level in front of the stars", () => {
    const screen = { width: 1280, height: 800 }
    const game = new VacuumGame(parseLevel(LEVEL_1), screen, seededRandom(1))
    const [stars, world] = game.view.children
    expect(stars.getLocalBounds().width).toBeGreaterThan(1000)
    expect(world).toBe(game.camera.world)
    expect(world.children).toEqual([game.floorView.view])
  })

  it("refits the level and redraws the stars on resize", () => {
    const game = new VacuumGame(parseLevel(LEVEL_1), {
      width: 1280,
      height: 800,
    })
    const desktopZoom = game.camera.zoom
    game.resize(390, 844)
    const [stars] = game.view.children
    expect(game.view.children).toHaveLength(2)
    expect(game.camera.zoom).toBeLessThan(desktopZoom)
    expect(stars.getLocalBounds().width).toBeLessThan(400)
  })
})
