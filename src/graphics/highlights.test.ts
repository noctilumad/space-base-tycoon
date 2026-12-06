import { describe, expect, it, vi } from "vitest"
import { BLOCKED_COLOR, GOAL_COLOR, HOVER_COLOR } from "../constants/color"
import { ROBOT_KINDS } from "../entities/robot"
import { Game } from "../game"
import { gridToWorld, tileToWorld } from "../iso"
import {
  buildableTile,
  click,
  findBuilding,
  getScreenPos,
  newGame,
  strokeColors,
} from "../testing/gameFixtures"

/** The selection ring's last stroke style and position. */
function ringStroke(game: Game) {
  const ring = game.highlights.selectionRing
  const stroke = vi.spyOn(ring, "stroke")
  const ellipse = vi.spyOn(ring, "ellipse")
  game.update(0)
  const style = stroke.mock.lastCall![0] as { color: number }
  const [x, y] = ellipse.mock.lastCall!
  stroke.mockRestore()
  ellipse.mockRestore()
  return { color: style.color, x, y }
}

describe("Highlights", () => {
  it("rings the selected robot in its color", () => {
    const game = newGame()
    const [yellow, blue] = game.robots
    expect(ringStroke(game)).toEqual({
      color: ROBOT_KINDS[0].color,
      x: yellow.sprite.x,
      y: yellow.sprite.y,
    })
    game.input.keyDown("w")
    expect(ringStroke(game)).toEqual({
      color: ROBOT_KINDS[1].color,
      x: blue.sprite.x,
      y: blue.sprite.y,
    })
  })

  it("draws hover and goal highlights each frame", () => {
    const game = newGame()
    expect(strokeColors(game, 0)).toEqual([])

    const open = getScreenPos(game, 20, 16)
    game.input.pointerMove(open.x, open.y)
    expect(strokeColors(game, 0)).toEqual([HOVER_COLOR])

    click(game, open)
    expect(strokeColors(game, 0.01)).toEqual([GOAL_COLOR, HOVER_COLOR])

    const built = findBuilding(game)
    const b = getScreenPos(game, built.x, built.y)
    game.input.pointerMove(b.x, b.y)
    expect(strokeColors(game, 0.01)).toEqual([GOAL_COLOR, BLOCKED_COLOR])
  })

  it("outlines a whole structure the destroy tool would knock down", () => {
    const game = newGame()
    game.build("radar", { x: 20, y: 18 })
    const p = getScreenPos(game, 20, 18)
    game.input.pointerMove(p.x, p.y)
    expect(strokeColors(game, 0)).toEqual([BLOCKED_COLOR])
    game.input.keyDown("x")
    expect(strokeColors(game, 0)).toEqual(Array(4).fill(BLOCKED_COLOR))
  })

  it("outlines every robot's goal", () => {
    const game = newGame()
    click(game, getScreenPos(game, 20, 16))
    game.input.keyDown("w")
    click(game, getScreenPos(game, 12, 16))
    expect(strokeColors(game, 0.01)).toEqual([GOAL_COLOR, GOAL_COLOR])
  })

  it("shows a ghost preview, tinted when the tile is blocked", () => {
    const game = newGame()
    const open = getScreenPos(game, buildableTile(game).x, 16)
    game.input.pointerMove(open.x, open.y)
    game.update(0)
    expect(game.highlights.ghost).toBeNull()

    game.input.keyDown("b")
    game.input.keyDown("1")
    expect(strokeColors(game, 0)).toEqual([HOVER_COLOR])
    const ghost = game.highlights.ghost!
    expect(game.objects.children).toContain(ghost)
    expect(ghost.alpha).toBe(0.6)
    expect(ghost.tint).toBe(0xffffff)

    const built = findBuilding(game)
    const b = getScreenPos(game, built.x, built.y)
    game.input.pointerMove(b.x, b.y)
    expect(strokeColors(game, 0)).toEqual([BLOCKED_COLOR])
    expect(game.highlights.ghost).toBe(ghost)
    expect(ghost.position.x).toBe(tileToWorld(built.x, built.y).x)
    expect(ghost.tint).toBe(BLOCKED_COLOR)

    game.input.keyDown("Escape")
    game.update(0)
    expect(game.highlights.ghost).toBeNull()
    expect(game.objects.children).not.toContain(ghost)
  })

  it("swaps the ghost when the selection changes", () => {
    const game = newGame()
    const p = getScreenPos(game, buildableTile(game).x, 16)
    game.input.pointerMove(p.x, p.y)
    game.input.keyDown("b")
    game.input.keyDown("1")
    game.update(0)
    const habitatGhost = game.highlights.ghost!
    game.input.keyDown("2")
    game.update(0)
    expect(game.highlights.ghost).not.toBe(habitatGhost)
    expect(habitatGhost.destroyed).toBe(true)
    expect(game.highlights.ghost!.label).toBe("radar")
  })

  it("outlines a radar's whole 2×2 footprint", () => {
    const game = newGame()
    let origin = { x: 0, y: 0 }
    while (!game.canBuild("radar", origin)) origin = { x: origin.x + 1, y: 0 }
    game.input.keyDown("b")
    game.input.keyDown("2")
    const corner = gridToWorld(origin.x + 1, origin.y + 1)
    const p = game.camera.worldToScreen(corner.x, corner.y)
    game.input.pointerMove(p.x + 0.5, p.y)
    expect(strokeColors(game, 0)).toEqual(Array(4).fill(HOVER_COLOR))
    expect(game.highlights.ghost!.position.x).toBeCloseTo(corner.x)
  })
})
