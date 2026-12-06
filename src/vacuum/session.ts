/**
 * One play-through of a level: counts the robots sent down and turns that
 * count into stars once the floor is spick and span.
 */
import type { FloorMap } from "./floor"
import type { LevelDefinition } from "./levels/level-format"

export type StarCount = 1 | 2 | 3

/** Stars for finishing in `deployments`: 3 at or under par, 2 up to 1.5 × par, 1 otherwise. */
export function starsFor(deployments: number, par: number): StarCount {
  if (deployments <= par) return 3
  return deployments <= 1.5 * par ? 2 : 1
}

export class Session {
  deployments = 0

  constructor(
    readonly level: LevelDefinition,
    readonly floor: FloorMap,
  ) {}

  recordDeployment(): void {
    this.deployments += 1
  }

  /** Stars for the deployments so far. */
  get stars(): StarCount {
    return starsFor(this.deployments, this.level.par)
  }

  /** Won once every tile is done and every robot is back up in orbit. */
  isWon(robotsOut: number): boolean {
    return robotsOut === 0 && this.floor.isClean()
  }
}
