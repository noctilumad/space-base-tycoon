import { BuildingType } from "../../graphics/assets"
import { Point } from "../../iso"

/**
 * Where a structure is in its life: planned by the player, under
 * construction once a robot reaches it, then complete.
 */
export type ConstructionState = "planned" | "building" | "complete"

/** What a placeable class knows before any instance exists. */
export interface PlaceableClass<T extends Placeable = Placeable> {
  readonly type: BuildingType
  /** Side length, in tiles, of the square footprint. */
  readonly size: number
  /** Seconds of construction once a robot starts building it. */
  readonly duration: number
  new (x: number, y: number): T
}

/**
 * Something built on the map over a square footprint. (x, y) is the
 * footprint's minimum (top) tile. Subclasses declare static `type` and
 * `size`, so the footprint is known before one is placed (e.g. for the
 * build preview).
 */
export abstract class Placeable {
  /**
   * Structures from map generation and scenes start complete; the player's
   * start as plans.
   */
  state: ConstructionState = "complete"
  /** Seconds spent under construction so far. */
  private built = 0

  constructor(
    readonly x: number,
    readonly y: number,
  ) {}

  get type(): BuildingType {
    return this.kind.type
  }

  /** Side length, in tiles, of the square footprint. */
  get size(): number {
    return this.kind.size
  }

  /** Seconds of construction once a robot starts building it. */
  get duration(): number {
    return this.kind.duration
  }

  get isComplete(): boolean {
    return this.state === "complete"
  }

  /** How far along construction is, from 0 (a plan) to 1 (complete). */
  get progress(): number {
    if (this.state === "complete") return 1
    return Math.min(1, this.built / this.duration)
  }

  /** Begin construction if this is still a plan; returns whether it did. */
  startBuilding(): boolean {
    if (this.state !== "planned") return false
    this.state = "building"
    return true
  }

  /** Advance construction, completing it once `duration` has passed. */
  construct(deltaSeconds: number): void {
    if (this.state !== "building") return
    this.built += deltaSeconds
    if (this.built >= this.duration) this.state = "complete"
  }

  /** Every tile the footprint covers. */
  get footprint(): Point[] {
    const tiles: Point[] = []
    for (let dy = 0; dy < this.size; dy++) {
      for (let dx = 0; dx < this.size; dx++) {
        tiles.push({ x: this.x + dx, y: this.y + dy })
      }
    }
    return tiles
  }

  /** Grid position of the footprint's center, where the sprite stands. */
  get center(): Point {
    const half = this.size / 2
    return { x: this.x + half, y: this.y + half }
  }

  /** Tiles just outside the footprint that share an edge with it. */
  get edges(): Point[] {
    const { x, y, size } = this
    const tiles: Point[] = []
    for (let i = 0; i < size; i++) {
      tiles.push(
        { x: x + i, y: y - 1 },
        { x: x + size, y: y + i },
        { x: x + i, y: y + size },
        { x: x - 1, y: y + i },
      )
    }
    return tiles
  }

  private get kind(): PlaceableClass {
    return this.constructor as unknown as PlaceableClass
  }
}
