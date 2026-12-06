/**
 * One deployed robot's life: it drops from orbit onto the first tile of its
 * area, drives the sweep path tile by tile, then beams back up.
 *
 *   dropping -> sweeping -> leaving -> done
 *
 * Each time it reaches a tile's center it works that tile (`applyCleaner`,
 * on the floor as it is at that moment) and reports what happened.
 */
import { tileCenter, type Point } from "../iso"
import type { CleanerKind } from "./cleaners"
import { applyCleaner, sweepOrder } from "./deployment"
import type { FloorMap } from "./floor"

export type BotPhase = "dropping" | "sweeping" | "leaving" | "done"

/** What a robot did on one tile of its path. */
export type TileEvent = {
  tile: Point
  result: ReturnType<typeof applyCleaner>
}

/** How long the fall from orbit takes, in seconds. */
export const DROP_SECONDS = 0.8
/** How long beaming back up takes, in seconds. */
export const LEAVE_SECONDS = 0.6

export class CleanerBot {
  phase: BotPhase = "dropping"
  /** Continuous grid position (a tile's center is its corner + 0.5). */
  readonly position: Point
  /** Seconds spent in the current phase (counted while dropping and leaving). */
  phaseTime = 0
  private readonly path: Point[]
  /** Index in `path` of the next tile to work. */
  private nextTile = 0

  constructor(
    readonly cleaner: CleanerKind,
    tiles: Point[],
    private readonly floor: FloorMap,
    private readonly onTile: (event: TileEvent) => void,
    /** Called when the robot moves on to a new phase (not for the first, dropping). */
    private readonly onPhase: (phase: BotPhase) => void = () => {},
  ) {
    this.path = sweepOrder(tiles)
    this.position = tileCenter(this.path[0].x, this.path[0].y)
  }

  /** Advances the robot by `dtSeconds`, possibly through several tiles or phases. */
  update(dtSeconds: number): void {
    let timeLeft = dtSeconds
    while (timeLeft > 0 && this.phase !== "done") {
      timeLeft =
        this.phase === "sweeping" ? this.drive(timeLeft) : this.wait(timeLeft)
    }
  }

  /** Dropping and leaving just take time. Returns the time left over. */
  private wait(dtSeconds: number): number {
    const duration = this.phase === "dropping" ? DROP_SECONDS : LEAVE_SECONDS
    const remaining = duration - this.phaseTime
    if (dtSeconds < remaining) {
      this.phaseTime += dtSeconds
      return 0
    }
    this.startPhase(this.phase === "dropping" ? "sweeping" : "done")
    return dtSeconds - remaining
  }

  /** Drives toward the next tile center, working it on arrival. Returns the time left over. */
  private drive(dtSeconds: number): number {
    const tile = this.path[this.nextTile]
    const target = tileCenter(tile.x, tile.y)
    const dx = target.x - this.position.x
    const dy = target.y - this.position.y
    const distance = Math.hypot(dx, dy)
    const reach = this.cleaner.sweepSpeed * dtSeconds
    if (reach < distance) {
      this.position.x += (dx / distance) * reach
      this.position.y += (dy / distance) * reach
      return 0
    }
    Object.assign(this.position, target)
    this.nextTile += 1
    this.onTile({ tile, result: applyCleaner(this.floor, this.cleaner, tile) })
    if (this.nextTile === this.path.length) this.startPhase("leaving")
    return dtSeconds - distance / this.cleaner.sweepSpeed
  }

  private startPhase(phase: BotPhase): void {
    this.phase = phase
    this.phaseTime = 0
    this.onPhase(phase)
  }
}
