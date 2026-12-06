/**
 * Draws a CleanerBot: falling from orbit with its shadow growing under it
 * and a little bounce on landing, bobbing and wobbling while it sweeps, and
 * rising away in a beam of light when it leaves.
 */
import { Container, Graphics, Sprite } from "pixi.js"
import { gridToWorld } from "../../iso"
import { makeArtSprite } from "../art/load-art"
import { DROP_SECONDS, LEAVE_SECONDS, type CleanerBot } from "../bot"

/**
 * Robots are drawn at this share of their art's size (48×56), so they sit
 * on a 64×32 tile without towering over it. Their shadow, bounce and beam
 * scale with them.
 */
export const BOT_SCALE = 0.8
/** How far above its tile (world px) a robot starts its fall and ends its beam-up. */
export const DROP_HEIGHT = 260
/** Height of the landing bounce, in world px. */
const BOUNCE_HEIGHT = 10
/** Share of the drop spent falling; the rest is the bounce. */
const FALL_SHARE = 0.75
const BEAM_COLOR = 0xbff3ec

/** Height above the ground at `progress` (0 to 1) through the drop: a gravity fall, then one bounce. */
export function dropHeight(progress: number): number {
  if (progress < FALL_SHARE) {
    const fall = progress / FALL_SHARE
    return DROP_HEIGHT * (1 - fall * fall)
  }
  const bounce = (progress - FALL_SHARE) / (1 - FALL_SHARE)
  return BOUNCE_HEIGHT * Math.sin(Math.PI * bounce)
}

export class BotView {
  /** Sits at the robot's ground point. Add it to FloorView.objects. */
  readonly view = new Container()
  private readonly sprite: Sprite
  private readonly shadow = new Graphics()
    .ellipse(0, 0, 16, 7)
    .fill({ color: 0x000000, alpha: 0.3 })
  /** A tractor beam, wide at the floor and narrowing toward orbit. */
  private readonly beam = new Graphics()
    .poly([-22, 0, 22, 0, 8, -DROP_HEIGHT, -8, -DROP_HEIGHT])
    .fill({ color: BEAM_COLOR, alpha: 0.45 })
  /** Seconds since deployment, for the sweeping bob. */
  private time = 0

  constructor(private readonly bot: CleanerBot) {
    this.sprite = makeArtSprite(bot.cleaner.id, "idle")
    this.view.addChild(this.beam, this.shadow, this.sprite)
    this.view.scale.set(BOT_SCALE)
    this.update(0)
  }

  update(dtSeconds: number): void {
    this.time += dtSeconds
    const { phase, phaseTime, position } = this.bot
    const ground = gridToWorld(position.x, position.y)
    // Mirror the art when it drives left on screen, so it faces its way.
    if (phase === "sweeping" && ground.x !== this.view.x) {
      this.sprite.scale.x = ground.x < this.view.x ? -1 : 1
    }
    this.view.position.set(ground.x, ground.y)
    // Obstacles use their tile's x + y; a tile center adds 1, so robots
    // draw in front of anything on the tile they're on.
    this.view.zIndex = position.x + position.y
    this.view.visible = phase !== "done"
    this.beam.visible = phase === "leaving"
    if (phase === "dropping") {
      const progress = phaseTime / DROP_SECONDS
      this.sprite.y = -dropHeight(progress)
      this.shadow.scale.set(0.3 + 0.7 * Math.min(progress / FALL_SHARE, 1))
    } else if (phase === "sweeping") {
      this.sprite.y = -1.5 * Math.abs(Math.sin(this.time * 12))
      this.sprite.rotation = 0.06 * Math.sin(this.time * 8)
      this.shadow.scale.set(1)
    } else {
      const progress = phaseTime / LEAVE_SECONDS
      this.sprite.y = -DROP_HEIGHT * progress * progress
      this.sprite.rotation = 0
      this.sprite.alpha = 1 - progress
      this.beam.alpha = 1 - progress
      this.shadow.scale.set(1 - progress)
    }
  }
}
