import { Container } from "pixi.js"
import { describe, expect, it, vi } from "vitest"
import { AudioSettings } from "./audioSettings"
import { Game } from "./game"
import { Point } from "./iso"
import { SoundPlayer } from "./sound"
import {
  buildableTile,
  click,
  findBuilding,
  getScreenPos,
  menuButton,
  newGame,
  VIEWPORT,
} from "./testing/gameFixtures"

function withSound() {
  const sound = new SoundPlayer(undefined, new AudioSettings(null))
  const game = new Game({ mapSize: 32, seed: 1337, viewport: VIEWPORT, sound })
  return { game, sound }
}

describe("InputController", () => {
  describe("pointer", () => {
    it("clicking an open tile sends the robot there", () => {
      const game = newGame()
      click(game, getScreenPos(game, 20, 16))
      expect(game.goalTile).toEqual({ x: 20, y: 16 })
      expect(game.selRobot.isMoving).toBe(true)

      game.update(10)
      expect(game.selRobot.pos).toEqual({ x: 20.5, y: 16.5 })
      expect(game.goalTile).toBeNull()
    })

    it("ignores clicks on buildings and outside the map", () => {
      const game = newGame()
      const built = findBuilding(game)
      click(game, getScreenPos(game, built.x, built.y))
      click(game, getScreenPos(game, -5, -5))
      expect(game.goalTile).toBeNull()
      expect(game.selRobot.isMoving).toBe(false)
    })

    it("clicking the map in build mode places the selected building", () => {
      const game = newGame()
      const tile = buildableTile(game)
      game.input.keyDown("b")
      game.input.keyDown("1")
      click(game, getScreenPos(game, tile.x, tile.y))
      const plan = game.map.getTile(tile.x, tile.y).building!
      expect(plan).toMatchObject({ type: "habitat", state: "planned" })
      // The robot heads over to build it.
      expect(game.map.doorsOf(plan)).toContainEqual(game.goalTile)
      // Stays in build mode for placing more.
      expect(game.dashboard.build.selected).toBe("habitat")
    })

    it("small pointer jitter still counts as a click", () => {
      const game = newGame()
      const p = getScreenPos(game, 18, 16)
      game.input.pointerDown(p.x, p.y)
      game.input.pointerMove(p.x + 2, p.y + 2)
      game.input.pointerUp(p.x + 2, p.y + 2)
      expect(game.goalTile).toEqual({ x: 18, y: 16 })
    })

    it("dragging pans the camera instead of clicking", () => {
      const game = newGame()
      const p = getScreenPos(game, 18, 16)
      game.input.pointerDown(p.x, p.y)
      game.input.pointerMove(p.x + 20, p.y + 10)
      game.input.pointerMove(p.x + 21, p.y + 10) // keeps panning below threshold
      game.input.pointerUp(p.x + 21, p.y + 10)
      expect(game.goalTile).toBeNull()
      expect(getScreenPos(game, 16, 16)).toEqual({ x: 421, y: 310 })
    })

    it("moving without a press only updates the hover tile", () => {
      const game = newGame()
      const p = getScreenPos(game, 3, 9)
      game.input.pointerMove(p.x, p.y)
      expect(game.input.hoverTile).toEqual({ x: 3, y: 9 })
      expect(getScreenPos(game, 16, 16)).toEqual({ x: 400, y: 300 })

      const off = getScreenPos(game, 40, 40)
      game.input.pointerMove(off.x, off.y)
      expect(game.input.hoverTile).toBeNull()
      expect(game.input.hoverGrid).toBeNull()
    })

    it("cancelPress abandons a press without moving the robot", () => {
      const game = newGame()
      const p = getScreenPos(game, 18, 16)
      game.input.pointerDown(p.x, p.y)
      game.input.cancelPress()
      game.input.pointerUp(p.x, p.y)
      expect(game.goalTile).toBeNull()
    })

    it("wheel zooms around the cursor", () => {
      const game = newGame()
      game.input.wheel(-500, 400, 300)
      expect(game.camera.zoom).toBeCloseTo(Math.exp(0.5))
      const center = getScreenPos(game, 16, 16)
      expect(center.x).toBeCloseTo(400)
      expect(center.y).toBeCloseTo(300)
    })
  })

  describe("dashboard", () => {
    /** Center of button `i` in a dashboard bar. */
    function barButton(view: { x: number; y: number }, i: number): Point {
      return { x: view.x + 8 + i * 64 + 28, y: view.y + 8 + 28 }
    }

    it("clicking a robot button switches which robot moves", () => {
      const game = newGame()
      const [yellow, blue] = game.robots
      click(game, barButton(game.dashboard.robots.view, 1))
      expect(game.selRobot).toBe(blue)

      click(game, getScreenPos(game, 20, 18))
      expect(blue.goal).toEqual({ x: 20, y: 18 })
      expect(game.goalTile).toEqual({ x: 20, y: 18 })
      expect(yellow.isMoving).toBe(false)
      expect(yellow.goal).toBeNull()
    })

    it("hotkeys select robots, and each keeps its own goal", () => {
      const game = newGame()
      const [yellow, blue] = game.robots
      click(game, getScreenPos(game, 20, 16))
      game.input.keyDown("w")
      click(game, getScreenPos(game, 12, 16))
      expect(yellow.goal).toEqual({ x: 20, y: 16 })
      expect(blue.goal).toEqual({ x: 12, y: 16 })

      game.update(10)
      expect(yellow.pos).toEqual({ x: 20.5, y: 16.5 })
      expect(blue.pos).toEqual({ x: 12.5, y: 16.5 })

      game.input.keyDown("q")
      expect(game.selRobot).toBe(yellow)
    })

    it("the tool bar sets the selected robot's tool", () => {
      const game = newGame()
      const [yellow, blue] = game.robots
      click(game, barButton(game.dashboard.tools.view, 1))
      expect(yellow.tool).toBe("terraform")
      expect(blue.tool).toBeNull()

      // Switching robots shows that robot's tool.
      game.input.keyDown("w")
      expect(game.dashboard.tools.selected).toBeNull()
      game.input.keyDown("q")
      expect(game.dashboard.tools.selected).toBe("terraform")

      game.input.keyDown("t")
      expect(yellow.tool).toBeNull()
    })

    it("each robot's build tool opens its own build menu", () => {
      const game = newGame()
      const { dashboard } = game
      game.input.keyDown("b")
      expect(game.selRobot.tool).toBe("build")
      expect(dashboard.buildMenuOpen).toBe(true)
      game.input.keyDown("1")
      // Switching to a robot without the build tool closes the menu.
      game.input.keyDown("w")
      expect(dashboard.buildMenuOpen).toBe(false)
      expect(dashboard.build.selected).toBeNull()
      game.input.keyDown("q")
      expect(dashboard.buildMenuOpen).toBe(true)
    })

    it("clicking the map without the build tool never builds", () => {
      const game = newGame()
      const tile = buildableTile(game)
      game.input.keyDown("1") // the hidden menu ignores its hotkeys
      click(game, getScreenPos(game, tile.x, tile.y))
      expect(game.map.getTile(tile.x, tile.y).building).toBeNull()
      expect(game.goalTile).toEqual(tile)
    })

    it("clicking a menu button selects it instead of moving the robot", () => {
      const game = newGame()
      game.input.keyDown("b")
      click(game, menuButton(game))
      expect(game.dashboard.build.selected).toBe("habitat")
      expect(game.selRobot.isMoving).toBe(false)
    })

    it("dragging from the menu neither pans nor clicks", () => {
      const game = newGame()
      game.input.keyDown("b")
      const b = menuButton(game)
      game.input.pointerDown(b.x, b.y)
      game.input.pointerMove(b.x - 100, b.y - 100)
      game.input.pointerUp(b.x - 100, b.y - 100)
      expect(getScreenPos(game, 16, 16)).toEqual({ x: 400, y: 300 })
      expect(game.dashboard.build.selected).toBeNull()
      expect(game.goalTile).toBeNull()
    })

    it("hovering the menu clears the hover tile", () => {
      const game = newGame()
      game.input.keyDown("b")
      const b = menuButton(game)
      // The map extends under the menu, so only the menu check hides it.
      const under = game.camera.screenToTile(b.x, b.y)
      expect(game.map.isInBounds(under.x, under.y)).toBe(true)
      game.input.pointerMove(b.x, b.y)
      expect(game.input.hoverTile).toBeNull()
    })

    it("M toggles mute", () => {
      const { game, sound } = withSound()
      game.input.keyDown("m")
      expect(sound.settings.muted).toBe(true)
      game.input.keyDown("M")
      expect(sound.settings.muted).toBe(false)
      // M isn't passed on to the dashboard.
      expect(game.dashboard.build.selected).toBeNull()
    })
  })

  describe("bind", () => {
    function bound() {
      const { game, sound } = withSound()
      const stage = new Container()
      const canvas = document.createElement("canvas")
      game.input.bind(stage, canvas)
      const emit = (type: string, p: Point = { x: 0, y: 0 }) =>
        stage.emit(type as "pointerdown", { global: p } as never)
      return { game, sound, stage, canvas, emit }
    }

    it("makes the stage interactive", () => {
      expect(bound().stage.eventMode).toBe("static")
    })

    it("routes pointer events to the game", () => {
      const { game, emit } = bound()
      const p = getScreenPos(game, 18, 16)
      emit("globalpointermove", p)
      expect(game.input.hoverTile).toEqual({ x: 18, y: 16 })
      emit("pointerdown", p)
      emit("pointerup", p)
      expect(game.goalTile).toEqual({ x: 18, y: 16 })
    })

    it("pointerupoutside cancels the press", () => {
      const { game, emit } = bound()
      const p = getScreenPos(game, 18, 16)
      emit("pointerdown", p)
      emit("pointerupoutside")
      emit("pointerup", p)
      expect(game.goalTile).toBeNull()
    })

    it("routes window key presses to the build menu", () => {
      const { game } = bound()
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "b" }))
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }))
      expect(game.dashboard.build.selected).toBe("habitat")
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
      expect(game.dashboard.build.selected).toBeNull()
    })

    it("routes canvas wheel events to zoom and blocks page scroll", () => {
      const { game, canvas } = bound()
      const wheel = vi.spyOn(game.input, "wheel")
      const event = new WheelEvent("wheel", { deltaY: 120, cancelable: true })
      canvas.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(wheel).toHaveBeenCalledWith(120, event.offsetX, event.offsetY)
    })

    it("ignores keys typed into form controls", () => {
      const { game } = bound()
      const slider = document.createElement("input")
      document.body.append(slider)
      slider.dispatchEvent(
        new KeyboardEvent("keydown", { key: "1", bubbles: true }),
      )
      expect(game.dashboard.build.selected).toBeNull()
      slider.remove()
    })

    it("pauses audio while the page is hidden", () => {
      const { sound } = bound()
      const setPaused = vi.spyOn(sound, "setPaused")
      document.dispatchEvent(new Event("visibilitychange"))
      expect(setPaused).toHaveBeenCalledWith(document.hidden)
    })

    it("unlocks audio on the first click or key press", () => {
      const { sound, emit } = bound()
      const unlock = vi.spyOn(sound, "unlock").mockResolvedValue()
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "x" }))
      expect(unlock).toHaveBeenCalledOnce()
      emit("pointerdown")
      expect(unlock).toHaveBeenCalledTimes(2)
    })
  })
})
