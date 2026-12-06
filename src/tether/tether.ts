import { Placeable } from "../entities/placeables/placeable"
import { Point } from "../iso"
import { distance, pathLength, pushOutOf, towards } from "./geometry"

/** Longest a link in the rope's chain can stretch, in tiles. */
export const LINK_LENGTH = 0.25
/**
 * How far past LINK_LENGTH a link must be pulled before it drags the next
 * point, like ground friction holding loose rope still.
 */
const FRICTION = 0.02
/** World pixels above the ground where the rope clips onto the spaceman. */
export const ATTACH_HEIGHT = 10
/** Tiles over which the rope rises from the ground to the attach height. */
const LIFT_SPAN = 0.4

/** Seconds per hand-over-hand pull while reeling in. */
export const PULL_PERIOD = 0.9
/** Tiles of rope taken in by each pull. */
export const PULL_LENGTH = 4.8
/** Fraction of each pull period spent pulling; the rest is a pause. */
const PULL_DUTY = 0.4

/** A point on the drawn rope: grid position plus height in world pixels. */
export interface RopePoint extends Point {
  lift: number
}

/** Where a rope leaving through `door` exits a building's footprint. */
export function exitPoint(building: Placeable, door: Point): Point {
  const clamp = (v: number, min: number) =>
    Math.min(Math.max(v, min), min + building.size)
  const doorCenter = { x: door.x + 0.5, y: door.y + 0.5 }
  return {
    x: clamp(doorCenter.x, building.x),
    y: clamp(doorCenter.y, building.y),
  }
}

/** Rope taken in after `seconds` of reeling: quick eased tugs, then pauses. */
export function reeledAfter(seconds: number): number {
  const pulls = Math.floor(seconds / PULL_PERIOD)
  const phase = Math.min(1, (seconds / PULL_PERIOD - pulls) / PULL_DUTY)
  const eased = 1 - (1 - phase) ** 3
  return (pulls + eased) * PULL_LENGTH
}

/**
 * A tether from a building to a spaceman: a chain of short links lying on
 * the ground. A link only moves when it's pulled tight, so slack stays
 * where it lies. The spaceman drags the rope by its end, and more is paid
 * out of the building only once the pull reaches it. Dragged points are
 * pushed out of buildings, so a pulled rope slides around corners. Once
 * the spaceman is inside, the building reels the rope in the same way.
 */
export class Tether {
  /** From the building's exit (fixed) to the free end. */
  private readonly points: Point[]
  /** Seconds spent reeling in, or null while still attached. */
  private reelTime: number | null = null

  constructor(
    readonly building: Placeable,
    start: Point,
    end: Point,
    /** Buildings the rope can't be dragged through; may grow later. */
    private readonly obstacles: readonly Placeable[],
  ) {
    this.points = [{ ...start }, { ...end }]
    this.payOut()
  }

  get attached(): boolean {
    return this.reelTime === null
  }

  /** The chain, building end first. */
  get chain(): readonly Point[] {
    return this.points
  }

  get length(): number {
    return pathLength(this.points)
  }

  /** Drag the free end to where the spaceman is now. */
  follow(end: Point): void {
    this.points[this.points.length - 1] = { ...end }
    for (let i = this.points.length - 2; i >= 1; i--) {
      this.points[i] = this.pulled(this.points[i], this.points[i + 1])
    }
    this.payOut()
  }

  /** The spaceman is inside; start pulling the rope in after them. */
  startReel(): void {
    this.reelTime = 0
  }

  /** Advance reeling in; returns whether all the rope is back inside. */
  reel(deltaSeconds: number): boolean {
    const before = this.reelTime ?? 0
    this.reelTime = before + deltaSeconds
    this.takeIn(reeledAfter(this.reelTime) - reeledAfter(before))
    return this.points.length === 1
  }

  /** The rope as drawn, from the building to its free end. */
  shape(): RopePoint[] {
    const shape: RopePoint[] = []
    let fromEnd = 0
    for (let i = this.points.length - 1; i >= 0; i--) {
      shape.unshift({ ...this.points[i], lift: this.liftAt(fromEnd) })
      if (i > 0) fromEnd += distance(this.points[i], this.points[i - 1])
    }
    return shape
  }

  /** `p` brought within a link of the point pulling it, if it's beyond. */
  private pulled(p: Point, by: Point): Point {
    if (distance(p, by) <= LINK_LENGTH + FRICTION) return p
    const moved = towards(by, p, LINK_LENGTH)
    return this.obstacles.reduce(pushOutOf, moved)
  }

  /** Once the pull reaches the building, let out more rope. */
  private payOut(): void {
    const start = this.points[0]
    while (distance(start, this.points[1]) > LINK_LENGTH + FRICTION) {
      this.points.splice(1, 0, towards(start, this.points[1], LINK_LENGTH))
    }
  }

  /**
   * Draw `amount` of rope into the building a link at a time: the first
   * point slides to the door, dragging the rest after it, and goes inside
   * once it gets there.
   */
  private takeIn(amount: number): void {
    let left = amount
    while (left > 0 && this.points.length > 1) {
      const [start, next] = this.points
      const d = distance(start, next)
      const step = Math.min(d, left)
      left -= step
      this.points[1] = towards(start, next, d - step)
      for (let i = 2; i < this.points.length; i++) {
        this.points[i] = this.pulled(this.points[i], this.points[i - 1])
      }
      if (step === d) this.points.splice(1, 1)
    }
  }

  /** Height near the spaceman's end; the rope lies flat once detached. */
  private liftAt(fromEnd: number): number {
    if (!this.attached) return 0
    return ATTACH_HEIGHT * Math.max(0, 1 - fromEnd / LIFT_SPAN)
  }
}
