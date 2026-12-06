/**
 * One play-through of a level: counts the robots sent down.
 */
import type { FloorMap } from "./floor"
import type { LevelDefinition } from "./levels/level-format"

export class Session {
  deployments = 0

  constructor(
    readonly level: LevelDefinition,
    readonly floor: FloorMap,
  ) {}

  recordDeployment(): void {
    this.deployments += 1
  }
}
