import { Placeable } from "../entities/placeables/placeable"
import { Point } from "../iso"

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function pathLength(path: readonly Point[]): number {
  let total = 0
  for (let i = 1; i < path.length; i++) total += distance(path[i - 1], path[i])
  return total
}

/** The point `length` from `from` in the direction of `toward`. */
export function towards(from: Point, toward: Point, length: number): Point {
  const d = distance(from, toward)
  if (d === 0) return { ...from }
  const t = length / d
  return {
    x: from.x + (toward.x - from.x) * t,
    y: from.y + (toward.y - from.y) * t,
  }
}

/** `p` moved to the nearest edge of a footprint, if strictly inside it. */
export function pushOutOf(p: Point, building: Placeable): Point {
  const { x, y, size } = building
  const gaps = [p.x - x, x + size - p.x, p.y - y, y + size - p.y]
  if (gaps.some((g) => g <= 0)) return p
  switch (gaps.indexOf(Math.min(...gaps))) {
    case 0:
      return { x, y: p.y }
    case 1:
      return { x: x + size, y: p.y }
    case 2:
      return { x: p.x, y }
    default:
      return { x: p.x, y: y + size }
  }
}
