import { describe, expect, it, vi } from "vitest"
import { tileToWorld } from "../iso"
import { ART_CONFIG } from "./art/art-config"
import { DRAG_THRESHOLD, VacuumInput } from "./input"
import { LEVEL_1 } from "./levels/level-1"
import { parseLevel } from "./levels/level-format"
import { VacuumGame } from "./vacuum-game"

function setup() {
  const game = new VacuumGame(
    parseLevel(LEVEL_1),
    { width: 1280, height: 800 },
    ART_CONFIG,
  )
  const input = new VacuumInput(game)
  /** Screen position of a tile's center. */
  const at = (x: number, y: number) => {
    const world = tileToWorld(x, y)
    return game.camera.worldToScreen(world.x, world.y)
  }
  const tap = (x: number, y: number, pointerType: string) => {
    const p = at(x, y)
    input.pointerDown(p.x, p.y)
    input.pointerUp(p.x, p.y, pointerType)
  }
  return { game, input, at, tap }
}

describe("VacuumInput", () => {
  it("previews on mouse hover and deploys on click", () => {
    const { game, input, at, tap } = setup()
    input.pointerMove(at(4, 1).x, at(4, 1).y, "mouse")
    expect(game.anchor).toEqual({ x: 4, y: 1 })
    tap(4, 1, "mouse")
    game.update(10)
    expect(game.floor.topLayer({ x: 4, y: 1 })?.passes).toBe(2)
  })

  it("pins a preview on the first tap and deploys on a second tap there", () => {
    const { game, input, at, tap } = setup()
    input.pointerMove(at(4, 1).x, at(4, 1).y, "touch")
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
    input.pointerDown(start.x, start.y)
    input.pointerMove(start.x + DRAG_THRESHOLD + 1, start.y, "mouse")
    input.pointerMove(start.x + 40, start.y, "mouse")
    input.pointerUp(start.x + 40, start.y, "mouse")
    input.pointerUp(start.x + 40, start.y, "mouse")
    game.update(10)
    expect(game.camera.world.x).toBe(before + 40)
    expect(game.floor.topLayer({ x: 4, y: 1 })?.passes).toBe(3)
  })

  it("picks robots with 1-6, rotates with R and clears with Escape", () => {
    const { game, input, tap } = setup()
    input.keyDown("3")
    input.keyDown("R")
    tap(4, 2, "touch")
    expect(game.selected).toBe("mop")
    expect(game.rotation).toBe(1)
    input.keyDown("Escape")
    input.keyDown("x")
    expect(game.anchor).toBeNull()
  })

  it("listens to the canvas and the window", () => {
    const { game, input, at } = setup()
    const canvas = document.createElement("canvas")
    canvas.setPointerCapture = vi.fn()
    input.bind(canvas)
    const p = at(4, 1)
    const pointer = (type: string) =>
      canvas.dispatchEvent(
        Object.assign(new MouseEvent(type, { clientX: p.x, clientY: p.y }), {
          pointerType: "touch",
          pointerId: 1,
        }),
      )
    pointer("pointerdown")
    pointer("pointermove")
    pointer("pointerup")
    expect(game.isPinned).toBe(true)
    pointer("pointerdown")
    pointer("pointercancel")
    pointer("pointerup")
    expect(game.isPinned).toBe(true)
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "6" }))
    expect(game.selected).toBe("polisher")
  })
})
