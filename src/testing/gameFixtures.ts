import { vi } from "vitest"
import { Game } from "../game"
import { Point, tileToWorld } from "../iso"

/** Shared helpers for tests that drive a whole Game. */

export const VIEWPORT = { width: 800, height: 600 }

export function newGame(random?: () => number): Game {
  return new Game({ mapSize: 32, seed: 1337, viewport: VIEWPORT, random })
}

/** Deterministic stand-in for Math.random cycling through values. */
export function cycle(...values: number[]): () => number {
  let i = 0
  return () => values[i++ % values.length]
}

export function getScreenPos(game: Game, tx: number, ty: number): Point {
  const w = tileToWorld(tx, ty)
  return game.camera.worldToScreen(w.x, w.y)
}

export function click(game: Game, p: Point): void {
  game.input.pointerDown(p.x, p.y)
  game.input.pointerUp(p.x, p.y)
}

export function findBuilding(game: Game): Point {
  const i = game.map.tiles.findIndex((t) => t.building !== null)
  return { x: i % game.map.width, y: Math.floor(i / game.map.width) }
}

/** First tile in row 16 east of the robot that can be built on. */
export function buildableTile(game: Game): Point {
  for (let x = 18; x < game.map.width; x++) {
    if (game.canBuild("habitat", { x, y: 16 })) return { x, y: 16 }
  }
  throw new Error("no buildable tile")
}

/** Center of the first build button. */
export function menuButton(game: Game): Point {
  const { x, y } = game.dashboard.build.view
  return { x: x + 8 + 28, y: y + 8 + 28 }
}

/** Colors passed to overlay.stroke() during one update. */
export function strokeColors(game: Game, dt: number): number[] {
  const stroke = vi.spyOn(game.highlights.overlay, "stroke")
  game.update(dt)
  const colors = stroke.mock.calls.map(
    ([style]) => (style as { color: number }).color,
  )
  stroke.mockRestore()
  return colors
}
