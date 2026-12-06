/**
 * Small one-shot particle effects in world space: a dust puff when a robot
 * vacuums, a splash when it mops, a sparkle when a tile turns shiny, and an
 * obstacle floating away when a robot lifts it. Each particle drifts, fades
 * out and is removed.
 */
import { Container, Graphics, type Sprite } from "pixi.js"
import type { Point } from "../../iso"
import { makeArtSprite } from "../art/load-art"

type Particle = {
  view: Container
  velocity: Point
  /** Downward pull in world px/s² (0 for floaty particles, negative for lifted ones). */
  gravity: number
  /** How long it lives, in seconds. */
  life: number
  age: number
  /** Scale gained per second. */
  growth: number
}

const DUST_GRAY = 0xc9d1d6
const GOO_GREEN = 0x9bd34a
const GOO_OUTLINE = 0x4f7a1f
const BEAM_COLOR = 0xbff3ec
/** How far a tractor beam reaches up from a lifted obstacle, in world px. */
const BEAM_HEIGHT = 240
/** Upward pull on a lifted obstacle, in world px/s² (negative: it speeds up as it rises). */
const LIFT_PULL = -360
/** Seconds a lifted obstacle takes to rise out of sight. */
const LIFT_SECONDS = 1

/** A Grav-Lift tractor beam around an obstacle `width` px wide: a glow at its base and a column of light up to orbit. */
function makeTractorBeam(width: number): Graphics {
  const half = width / 2
  return new Graphics()
    .ellipse(0, 0, half, half / 2)
    .fill({ color: BEAM_COLOR, alpha: 0.5 })
    .poly([-half, 0, half, 0, half / 3, -BEAM_HEIGHT, -half / 3, -BEAM_HEIGHT])
    .fill({ color: BEAM_COLOR, alpha: 0.35 })
}

export class Effects {
  /** Add this to the world, in front of the floor. */
  readonly view = new Container()
  private particles: Particle[] = []

  /** `random` returns values in [0, 1), like Math.random. */
  constructor(private readonly random: () => number) {}

  /** A few soft dust clouds billowing out and up from `at`. */
  puff(at: Point): void {
    for (let i = 0; i < 6; i++) {
      const dot = new Graphics().circle(0, 0, 6 + 4 * this.random())
      dot.fill({ color: DUST_GRAY, alpha: 0.85 })
      this.add(dot, this.near(at), this.spread(40), -20, 0.7, 1.5)
    }
  }

  /** Droplets thrown up from `at` that fall back down. */
  splash(at: Point): void {
    for (let i = 0; i < 8; i++) {
      const drop = new Graphics()
        .circle(0, 0, 3.5)
        .fill(GOO_GREEN)
        .stroke({ color: GOO_OUTLINE, width: 1 })
      this.add(drop, this.near(at), this.spread(90), 260, 0.6, 0)
    }
  }

  /** A sparkle star that swells and fades on a freshly polished tile. */
  sparkle(at: Point): void {
    this.add(makeArtSprite("sparkle", "1"), at, { x: 0, y: -10 }, 0, 0.7, 1)
  }

  /**
   * Floats a carried-away obstacle's sprite up toward the sky, shrinking and
   * fading, then destroys it. `hasBeam` wraps it in a tractor-beam glow (the
   * Grav-Lift). The sprite keeps its world position.
   */
  lift(sprite: Sprite, hasBeam: boolean): void {
    const lifted = new Container()
    if (hasBeam) lifted.addChild(makeTractorBeam(sprite.width))
    const at = { x: sprite.x, y: sprite.y }
    sprite.position.set(0, 0)
    lifted.addChild(sprite)
    this.add(lifted, at, { x: 0, y: -40 }, LIFT_PULL, LIFT_SECONDS, -0.3)
  }

  /** Stops and removes every effect still playing. */
  clear(): void {
    for (const { view } of this.particles) view.destroy({ children: true })
    this.particles = []
  }

  update(dtSeconds: number): void {
    for (const particle of this.particles) {
      const { view, velocity } = particle
      particle.age += dtSeconds
      velocity.y += particle.gravity * dtSeconds
      view.x += velocity.x * dtSeconds
      view.y += velocity.y * dtSeconds
      view.scale.set(view.scale.x + particle.growth * dtSeconds)
      view.alpha = Math.max(0, 1 - particle.age / particle.life)
      if (particle.age >= particle.life) view.destroy({ children: true })
    }
    this.particles = this.particles.filter(
      (particle) => !particle.view.destroyed,
    )
  }

  /** A random spot on the tile around `at`. */
  private near(at: Point): Point {
    return {
      x: at.x + (this.random() * 2 - 1) * 14,
      y: at.y + (this.random() * 2 - 1) * 6,
    }
  }

  /** A random velocity up to `speed` px/s sideways, always upward. */
  private spread(speed: number): Point {
    return {
      x: (this.random() * 2 - 1) * speed,
      y: -(0.5 + this.random()) * speed,
    }
  }

  private add(
    view: Container,
    at: Point,
    velocity: Point,
    gravity: number,
    life: number,
    growth: number,
  ): void {
    view.position.set(at.x, at.y)
    this.view.addChild(view)
    this.particles.push({ view, velocity, gravity, life, age: 0, growth })
  }
}
