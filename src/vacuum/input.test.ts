import { describe, expect, it, vi } from "vitest"
import { AudioSettings } from "../audioSettings"
import { tileToWorld } from "../iso"
import { SoundPlayer } from "../sound"
import { ART_CONFIG } from "./art/art-config"
import {
  DRAG_THRESHOLD,
  MAX_ZOOM,
  MIN_ZOOM_SHARE,
  VacuumInput,
  type PointerInput,
} from "./input"
import { LEVEL_1 } from "./levels/level-1"
import { parseLevel } from "./levels/level-format"
import { VacuumGame } from "./vacuum-game"

/** A pointer event's fields for pointer `pointerId` at screen (clientX, clientY). */
function pointer(
  pointerId: number,
  clientX: number,
  clientY: number,
  pointerType = "touch",
): PointerInput {
  return { pointerId, clientX, clientY, pointerType }
}

function setup() {
  const game = new VacuumGame(
    parseLevel(LEVEL_1),
    { width: 1280, height: 800 },
    ART_CONFIG,
  )
  const sound = new SoundPlayer(
    () => Promise.reject(new Error("no audio in tests")),
    new AudioSettings(null),
  )
  const input = new VacuumInput(game, sound)
  /** Screen position of a tile's center. */
  const at = (x: number, y: number) => {
    const world = tileToWorld(x, y)
    return game.camera.worldToScreen(world.x, world.y)
  }
  const tap = (x: number, y: number, pointerType: string) => {
    const p = at(x, y)
    input.pointerDown(pointer(1, p.x, p.y))
    input.pointerUp(pointer(1, p.x, p.y, pointerType))
  }
  return { game, input, sound, at, tap }
}

describe("VacuumInput", () => {
  it("previews on mouse hover and deploys on click", () => {
    const { game, input, at, tap } = setup()
    input.pointerMove(pointer(1, at(4, 1).x, at(4, 1).y, "mouse"))
    expect(game.anchor).toEqual({ x: 4, y: 1 })
    tap(4, 1, "mouse")
    game.update(10)
    expect(game.floor.topLayer({ x: 4, y: 1 })?.passes).toBe(2)
  })

  it("pins a preview on the first tap and deploys on a second tap there", () => {
    const { game, input, at, tap } = setup()
    input.pointerMove(pointer(1, at(4, 1).x, at(4, 1).y))
    expect(game.anchor).toBeNull()
    tap(4, 1, "touch")
    tap(5, 1, "touch")
    expect([game.anchor, game.isPinned]).toEqual([{ x: 5, y: 1 }, true])
    expect(game.floor.topLayer({ x: 5, y: 1 })?.kind).toBe("dust")
    tap(5, 1, "touch")
    game.update(10)
    expect(game.floor.topLayer({ x: 5, y: 1 })?.kind).toBe("scuff")
  })

  it("pans on drag without deploying", () => {
    const { game, input, at } = setup()
    const start = at(4, 1)
    const before = game.camera.world.x
    input.pointerDown(pointer(1, start.x, start.y))
    input.pointerMove(pointer(1, start.x + DRAG_THRESHOLD, start.y, "mouse"))
    expect(game.camera.world.x).toBe(before)
    input.pointerMove(
      pointer(1, start.x + DRAG_THRESHOLD + 1, start.y, "mouse"),
    )
    input.pointerMove(pointer(1, start.x + 40, start.y, "mouse"))
    input.pointerUp(pointer(1, start.x + 40, start.y, "mouse"))
    input.pointerUp(pointer(1, start.x + 40, start.y, "mouse"))
    game.update(10)
    expect(game.camera.world.x).toBe(before + 40)
    expect(game.floor.topLayer({ x: 4, y: 1 })?.passes).toBe(3)
  })

  it("pinches to zoom around the fingers, without moving the pinned preview", () => {
    const { game, input, at, tap } = setup()
    tap(4, 1, "touch")
    const center = at(4, 1)
    const zoom = game.camera.zoom
    input.pointerDown(pointer(1, center.x - 50, center.y))
    input.pointerDown(pointer(2, center.x + 50, center.y))
    input.pointerMove(pointer(2, center.x + 75, center.y))
    // The fingers spread from 100 to 125 px apart, so the map zooms in
    // 1.25× and the tile between them stays between them.
    expect(game.camera.zoom).toBeCloseTo(zoom * 1.25)
    const between = game.camera.screenToWorld(center.x + 12.5, center.y)
    expect(between.x).toBeCloseTo(tileToWorld(4, 1).x)
    expect(between.y).toBeCloseTo(tileToWorld(4, 1).y)
    input.pointerUp(pointer(1, center.x - 50, center.y))
    input.pointerMove(pointer(2, center.x + 160, center.y))
    input.pointerUp(pointer(2, center.x + 160, center.y))
    expect([game.anchor, game.isPinned]).toEqual([{ x: 4, y: 1 }, true])
    expect(game.bots).toEqual([])
  })

  it("keeps pinch and wheel zoom between a bit below the fitted zoom and 3×", () => {
    const { game, input } = setup()
    input.wheel(-5_000, 640, 400)
    expect(game.camera.zoom).toBe(MAX_ZOOM)
    input.wheel(5_000, 640, 400)
    expect(game.camera.zoom).toBeCloseTo(game.fitZoom * MIN_ZOOM_SHARE)
    input.pointerDown(pointer(1, 600, 400))
    input.pointerDown(pointer(2, 600, 400))
    input.pointerDown(pointer(3, 700, 400))
    input.pointerMove(pointer(3, 720, 400))
    input.pointerMove(pointer(2, 600, 400))
    expect(game.camera.zoom).toBeCloseTo(game.fitZoom * MIN_ZOOM_SHARE)
  })

  it("picks robots with 1-6, rotates with R, mutes with M and clears with Escape", () => {
    const { game, input, sound, tap } = setup()
    input.keyDown("3")
    input.keyDown("R")
    tap(4, 2, "touch")
    expect(game.selected).toBe("mop")
    expect(game.rotation).toBe(1)
    input.keyDown("m")
    expect(sound.settings.muted).toBe(true)
    input.keyDown("Escape")
    input.keyDown("x")
    expect(game.anchor).toBeNull()
  })

  it("listens to the canvas and the window, and unlocks audio", () => {
    const { game, input, sound, at } = setup()
    const unlock = vi.spyOn(sound, "unlock")
    const setPaused = vi.spyOn(sound, "setPaused")
    const canvas = document.createElement("canvas")
    canvas.setPointerCapture = vi.fn()
    input.bind(canvas)
    const p = at(4, 1)
    const dispatch = (type: string, pointerId = 1, dx = 0) =>
      canvas.dispatchEvent(
        Object.assign(
          new MouseEvent(type, { clientX: p.x + dx, clientY: p.y }),
          { pointerType: "touch", pointerId },
        ),
      )
    dispatch("pointerdown")
    dispatch("pointermove")
    dispatch("pointerup")
    expect(game.isPinned).toBe(true)
    window.dispatchEvent(new MouseEvent("pointerup"))
    expect(unlock).toHaveBeenCalled()
    dispatch("pointerdown")
    dispatch("pointercancel")
    dispatch("pointerup")
    expect(game.isPinned).toBe(true)

    const zoom = game.camera.zoom
    dispatch("pointerdown", 1, -20)
    dispatch("pointerdown", 2, 20)
    dispatch("pointermove", 2, 30)
    expect(game.camera.zoom).toBeCloseTo(zoom * 1.25)
    canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 100 }))
    expect(game.camera.zoom).toBeLessThan(zoom * 1.25)

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "6" }))
    expect(game.selected).toBe("polisher")
    document.dispatchEvent(new Event("visibilitychange"))
    expect(setPaused).toHaveBeenCalledWith(false)
  })
})
