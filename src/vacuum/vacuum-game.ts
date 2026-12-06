/**
 * Space Sweep's game object: holds the level's floor and the player's
 * choices (robot, rotation, the tile they point at) and wires them to the
 * views. `main.ts` only creates the Pixi Application and adds `view` and
 * `dock.element` to the page.
 */
import { Container, Graphics } from "pixi.js"
import { Camera } from "../camera"
import { tileToWorld, type Point } from "../iso"
import type { ArtChoices } from "./art/art-catalog"
import { CleanerBot, type TileEvent } from "./bot"
import { CLEANERS, type CleanerId, type CleanerKind } from "./cleaners"
import {
  planDeployment,
  type DeploymentPlan,
  type Rotation,
} from "./deployment"
import type { FloorMap } from "./floor"
import { Dock } from "./ui/dock"
import { AreaPreview } from "./view/area-preview"
import { BotView } from "./view/bot-view"
import { fitCameraToFloor, type Size } from "./view/camera-fit"
import { Effects } from "./view/effects"
import { FloorView } from "./view/floor-view"

/** The game's name, shown in the page title. Rename the game here. */
export const GAME_TITLE = "Space Sweep"

/** Deep space purple behind everything. */
export const BACKGROUND_COLOR = 0x1b1430

/** One star per this many square px of screen. */
const PX_PER_STAR = 4000

/** A faint starfield in screen space (it doesn't move with the camera). */
function makeStarfield(screen: Size, random: () => number): Graphics {
  const stars = new Graphics()
  const count = Math.round((screen.width * screen.height) / PX_PER_STAR)
  for (let i = 0; i < count; i++) {
    const [x, y] = [random() * screen.width, random() * screen.height]
    const alpha = 0.2 + random() * 0.4
    stars.circle(x, y, 0.5 + random()).fill({ color: 0xf4e4c1, alpha })
  }
  return stars
}

/** Shown while nothing is previewed. */
export const POINT_AT_FLOOR_HINT = "Point at the floor to see where it cleans"

export class VacuumGame {
  /** Add this to the Pixi stage. */
  readonly view = new Container()
  readonly camera = new Camera()
  readonly floorView: FloorView
  readonly preview = new AreaPreview()
  readonly dock: Dock
  readonly effects: Effects
  /** Robots out on the floor right now, with their views. */
  bots: { bot: CleanerBot; view: BotView }[] = []
  selected: CleanerId = "vacuum"
  rotation: Rotation = 0
  /** The tile the player points at (hover or tap), or null. */
  anchor: Point | null = null
  /** True when the preview was pinned by a tap, so it stays until tapped again. */
  isPinned = false
  /** What the selected robot would do at `anchor`. */
  plan: DeploymentPlan | null = null
  private stars = new Graphics()

  constructor(
    readonly floor: FloorMap,
    screen: Size,
    art: ArtChoices,
    /** Values in [0, 1), like Math.random. Seed it for repeatable stars. */
    private readonly random: () => number = Math.random,
  ) {
    this.floorView = new FloorView(floor)
    const objectsIndex = this.floorView.view.getChildIndex(
      this.floorView.objects,
    )
    // Shading goes over the floor and mess, under obstacles and robots;
    // no-entry signs go over them.
    this.floorView.view.addChildAt(this.preview.view, objectsIndex)
    this.floorView.view.addChild(this.preview.marks)
    this.effects = new Effects(random)
    this.camera.world.addChild(this.floorView.view, this.effects.view)
    this.view.addChild(this.stars, this.camera.world)
    this.dock = new Dock(art, {
      select: (id) => this.select(id),
      rotate: () => this.rotate(),
      deploy: () => this.deploy(),
    })
    this.resize(screen.width, screen.height)
    this.updatePreview()
  }

  select(id: CleanerId): void {
    this.selected = id
    this.updatePreview()
  }

  /** Turns strip-shaped robots a quarter turn. */
  rotate(): void {
    this.rotation = this.rotation === 0 ? 1 : 0
    this.updatePreview()
  }

  /** Previews the selected robot at `tile`; null or a tile off the map clears it. */
  pointAt(tile: Point | null, isPinned: boolean): void {
    const isOnMap = tile !== null && this.floor.isInBounds(tile)
    this.anchor = isOnMap ? tile : null
    this.isPinned = isOnMap && isPinned
    this.updatePreview()
  }

  /** Sends the selected robot down to the previewed area, when it would help and one is free. */
  deploy(): void {
    if (!this.plan?.isUseful || this.isAllOut(this.selected)) return
    const cleaner = CLEANERS[this.selected]
    const tiles = this.plan.tiles.map((plan) => plan.tile)
    const bot = new CleanerBot(cleaner, tiles, this.floor, (event) =>
      this.showTileWork(cleaner, event),
    )
    const view = new BotView(bot)
    this.floorView.objects.addChild(view.view)
    this.bots.push({ bot, view })
    this.updatePreview()
  }

  /** Moves robots and effects on by `dtSeconds`. Call once per frame. */
  update(dtSeconds: number): void {
    for (const { bot, view } of this.bots) {
      bot.update(dtSeconds)
      view.update(dtSeconds)
    }
    const finished = this.bots.filter(({ bot }) => bot.phase === "done")
    for (const { view } of finished) view.view.destroy()
    this.bots = this.bots.filter(({ bot }) => bot.phase !== "done")
    if (finished.length > 0) this.updatePreview()
    this.effects.update(dtSeconds)
  }

  /** Redraws the stars for the new screen size and fits the level to it again. */
  resize(width: number, height: number): void {
    const screen = { width, height }
    this.stars.destroy()
    this.stars = makeStarfield(screen, this.random)
    this.view.addChildAt(this.stars, 0)
    // Fit the level into the space above the dock.
    const dockHeight = this.dock.element.offsetHeight
    fitCameraToFloor(this.camera, this.floor, {
      width,
      height: height - dockHeight,
    })
  }

  /** Redraws a tile a robot just worked, with a puff, splash or sparkle, or lifts away what it removed. */
  private showTileWork(cleaner: CleanerKind, { tile, result }: TileEvent) {
    if (result === "none") return
    const carriedAway = this.floorView.refreshTile(tile)
    const center = tileToWorld(tile.x, tile.y)
    if (result === "removed") {
      const hasBeam = cleaner.id === "gravLift"
      for (const sprite of carriedAway) this.effects.lift(sprite, hasBeam)
    } else if (this.floor.isTileDone(tile)) this.effects.sparkle(center)
    else if (cleaner.id === "mop") this.effects.splash(center)
    else this.effects.puff(center)
    this.updatePreview()
  }

  /** True when every robot of this kind that may be out at once is out. */
  private isAllOut(id: CleanerId): boolean {
    const out = this.bots.filter(({ bot }) => bot.cleaner.id === id).length
    return out >= CLEANERS[id].maxActive
  }

  private updatePreview(): void {
    const cleaner = CLEANERS[this.selected]
    this.plan =
      this.anchor &&
      planDeployment(this.floor, cleaner, this.anchor, this.rotation)
    this.preview.show(this.plan)
    const canDeploy = this.plan?.isUseful === true && !this.isAllOut(cleaner.id)
    const busyHint = `Every ${cleaner.name} is out. Wait for one to beam back up`
    const hint = this.plan?.isUseful && !canDeploy ? busyHint : this.plan?.hint
    this.dock.update({
      selected: this.selected,
      hint: this.plan ? (hint ?? null) : POINT_AT_FLOOR_HINT,
      canDeploy: this.isPinned && canDeploy,
      robotsOut: this.bots.map(({ bot }) => bot.cleaner.id),
    })
  }
}
