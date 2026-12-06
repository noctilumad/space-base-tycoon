import { Graphics } from "pixi.js"
import { Placeable } from "../entities/placeables/placeable"
import { Spaceman } from "../entities/spaceman"
import { gridToWorld, Point } from "../iso"
import { TileMap } from "../map"
import { exitPoint, RopePoint, Tether } from "./tether"

const ROPE_COLOR = 0xe8dcc0
const ROPE_WIDTH = 1.5
/** Soft shadow under the rope, so it reads as lying on the ground. */
const SHADOW_COLOR = 0x000000
const SHADOW_ALPHA = 0.35
const SHADOW_OFFSET = 1

/**
 * Tethers from radar stations to the spacemen out roaming. When a
 * spaceman goes back inside, their tether is reeled in before it goes.
 * Self-contained: give it the crew each frame and draw `view` beneath the
 * objects layer.
 */
export class Tethers {
  readonly view = new Graphics()
  private readonly attached = new Map<Spaceman, Tether>()
  private reeling: Tether[] = []

  constructor(private readonly map: TileMap) {}

  /** Every tether on screen, attached ones first. */
  get all(): Tether[] {
    return [...this.attached.values(), ...this.reeling]
  }

  update(spacemen: readonly Spaceman[], deltaSeconds: number): void {
    for (const s of spacemen) this.track(s)
    this.releaseGone(spacemen)
    this.reeling = this.reeling.filter((t) => !t.reel(deltaSeconds))
    this.draw()
  }

  /** A building is gone: drop its ropes outright rather than reeling them in. */
  drop(building: Placeable): void {
    for (const [spaceman, tether] of this.attached) {
      if (tether.building === building) this.attached.delete(spaceman)
    }
    this.reeling = this.reeling.filter((t) => t.building !== building)
    this.draw()
  }

  /** Tie a new spaceman to their station, or follow one already tied. */
  private track(spaceman: Spaceman): void {
    const tether = this.attached.get(spaceman)
    if (tether) {
      tether.follow(spaceman.pos)
      return
    }
    const start = exitPoint(spaceman.station, spaceman.tile)
    this.attached.set(
      spaceman,
      new Tether(spaceman.station, start, spaceman.pos, this.map.buildings),
    )
  }

  /** Spacemen no longer out have gone inside: reel their rope in. */
  private releaseGone(spacemen: readonly Spaceman[]): void {
    const out = new Set(spacemen)
    for (const [spaceman, tether] of this.attached) {
      if (out.has(spaceman)) continue
      this.attached.delete(spaceman)
      tether.startReel()
      this.reeling.push(tether)
    }
  }

  private draw(): void {
    this.view.clear()
    for (const tether of this.all) {
      const points = tether.shape().map(toWorld)
      trace(this.view, points, SHADOW_OFFSET).stroke({
        color: SHADOW_COLOR,
        alpha: SHADOW_ALPHA,
        width: ROPE_WIDTH,
      })
      trace(this.view, points, 0).stroke({
        color: ROPE_COLOR,
        width: ROPE_WIDTH,
      })
    }
  }
}

function toWorld(p: RopePoint): Point {
  const w = gridToWorld(p.x, p.y)
  return { x: w.x, y: w.y - p.lift }
}

/** Trace a smooth curve through the rope's points, shifted down by dy. */
function trace(g: Graphics, points: Point[], dy: number): Graphics {
  const [first, ...rest] = points
  g.moveTo(first.x, first.y + dy)
  // Curve through each point's neighbors' midpoints, so links don't kink.
  for (let i = 0; i < rest.length - 1; i++) {
    const p = rest[i]
    const next = rest[i + 1]
    g.quadraticCurveTo(
      p.x,
      p.y + dy,
      (p.x + next.x) / 2,
      (p.y + next.y) / 2 + dy,
    )
  }
  const last = points[points.length - 1]
  return g.lineTo(last.x, last.y + dy)
}
