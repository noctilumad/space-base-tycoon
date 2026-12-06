import type { Point } from "../iso"

/** Things sitting on the floor. They block every robot except the one that moves them. */
export type ObstacleKind = "toy" | "boulder" | "buggy"

/** One obstacle on the map. `tiles` lists every tile it covers. */
export type Obstacle = { id: number; kind: ObstacleKind; tiles: Point[] }

/** How many tiles each obstacle covers, measured right (x) and down (y) from its origin tile. */
export const OBSTACLE_SIZES: Record<
  ObstacleKind,
  { width: number; height: number }
> = {
  toy: { width: 1, height: 1 },
  boulder: { width: 1, height: 1 },
  buggy: { width: 2, height: 2 },
}

/** Every tile an obstacle of `kind` covers when its top-left tile is `origin`, row by row. */
export function obstacleFootprint(kind: ObstacleKind, origin: Point): Point[] {
  const { width, height } = OBSTACLE_SIZES[kind]
  const tiles: Point[] = []
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      tiles.push({ x: origin.x + dx, y: origin.y + dy })
    }
  }
  return tiles
}
