import { Container, Graphics } from "pixi.js"
import { CONSTRUCTION_COLOR, PLANNED_COLOR } from "../constants/color"
import { ConstructionState, Placeable } from "../entities/placeables/placeable"
import { gridToWorld, gridToZIndex, Point } from "../iso"
import { hash } from "../utils/noise"
import { BuildingType, makeSprite } from "./assets"

/** Color overlay per construction state: faded grey plans, yellow sites. */
const CONSTRUCTION_LOOK: Record<
  ConstructionState,
  { tint: number; alpha: number }
> = {
  planned: { tint: PLANNED_COLOR, alpha: 0.6 },
  building: { tint: CONSTRUCTION_COLOR, alpha: 1 },
  complete: { tint: 0xffffff, alpha: 1 },
}

/** Where a building's art puts its anchor and antenna bulbs, in SVG pixels. */
interface LightLayout {
  /** The sprite anchor (footprint center) in SVG pixels. */
  anchor: Point
  /** Bulb centers in SVG pixels. */
  bulbs: Point[]
}

/**
 * Antenna and beacon bulbs in each building's SVG. Partial: buildings
 * without one simply have no lights.
 */
const LIGHT_LAYOUTS: Partial<Record<BuildingType, LightLayout>> = {
  habitat: { anchor: { x: 32, y: 56 }, bulbs: [{ x: 52, y: 5 }] },
  radar: { anchor: { x: 64, y: 88 }, bulbs: [{ x: 46, y: 67 }] },
  rocketPad: {
    anchor: { x: 96, y: 152 },
    bulbs: [
      { x: 56, y: 51 },
      { x: 134, y: 1.5 },
    ],
  },
  refinery: { anchor: { x: 64, y: 88 }, bulbs: [{ x: 100, y: 10 }] },
}

/** Bulb positions relative to a building's anchor, in world pixels. */
export function lightOffsets(type: BuildingType): Point[] {
  const layout = LIGHT_LAYOUTS[type]
  if (!layout) return []
  return layout.bulbs.map((b) => ({
    x: Math.round(b.x - layout.anchor.x),
    y: Math.round(b.y - layout.anchor.y),
  }))
}

/** Seconds per blink. */
export const BLINK_PERIOD = 1.2
const LIGHT_COLOR = 0xff4d4d
const CORE_SIZE = 2
const GLOW_SIZE = 6
const GLOW_ALPHA = 0.45
/** How bright the core stays at the dim end of a blink. */
const CORE_MIN = 0.25
/** Seed for each building's blink phase, so neighbors don't sync. */
const PHASE_SEED = 11

/** A blinking red bulb: a whole-pixel core with a soft square glow. */
class Light {
  readonly view = new Container()
  private readonly glow = new Graphics()
  private readonly core = new Graphics()

  constructor(at: Point) {
    this.glow
      .rect(-GLOW_SIZE / 2, -GLOW_SIZE / 2, GLOW_SIZE, GLOW_SIZE)
      .fill(LIGHT_COLOR)
    this.core
      .rect(-CORE_SIZE / 2, -CORE_SIZE / 2, CORE_SIZE, CORE_SIZE)
      .fill(LIGHT_COLOR)
    this.view.position.set(at.x, at.y)
    this.view.addChild(this.glow, this.core)
  }

  /** Show brightness from 0 (dim) to 1 (fully lit). */
  shine(brightness: number): void {
    this.glow.alpha = brightness * GLOW_ALPHA
    this.core.alpha = CORE_MIN + (1 - CORE_MIN) * brightness
  }
}

/**
 * Everything drawn for one building: its sprite plus animated parts like
 * antenna lights, standing on the footprint and depth-sorted by its
 * center. Call `showConstruction` when its state may have changed and
 * `update` each frame.
 */
export class BuildingView {
  readonly view = new Container()
  private readonly lights: Light[]
  /** Seconds into the blink cycle. */
  private time: number

  constructor(readonly building: Placeable) {
    this.view.label = building.type
    this.view.addChild(makeSprite(building.type))
    this.lights = lightOffsets(building.type).map((at) => new Light(at))
    for (const light of this.lights) this.view.addChild(light.view)
    this.time = hash(building.x, building.y, PHASE_SEED) * BLINK_PERIOD
    placeOnFootprint(this.view, building)
    this.showConstruction()
    this.update(0)
  }

  /** Tint and fade to show the construction state; lights only once done. */
  showConstruction(): void {
    const { tint, alpha } = CONSTRUCTION_LOOK[this.building.state]
    this.view.tint = tint
    this.view.alpha = alpha
    for (const light of this.lights) {
      light.view.visible = this.building.isComplete
    }
  }

  /** Blink the lights: a quick flash, then a fade back to dim. */
  update(deltaSeconds: number): void {
    this.time = (this.time + deltaSeconds) % BLINK_PERIOD
    const brightness = (1 - this.time / BLINK_PERIOD) ** 2
    for (const light of this.lights) light.shine(brightness)
  }
}

/** Stand a view on a building's footprint center, depth-sorted by it. */
export function placeOnFootprint(view: Container, building: Placeable): void {
  const c = building.center
  const w = gridToWorld(c.x, c.y)
  view.position.set(w.x, w.y)
  view.zIndex = gridToZIndex(c.x, c.y)
}
