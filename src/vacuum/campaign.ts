/**
 * Plays the levels in order. It wraps one VacuumGame, reused from level to
 * level so its input, dock and ticker stay put, with the HUD and the
 * session's score.
 */
import type { ArtChoices } from "./art/art-catalog"
import { parseLevel, type LevelDefinition } from "./levels/level-format"
import { Session } from "./session"
import { Hud } from "./ui/hud"
import { GAME_TITLE, VacuumGame } from "./vacuum-game"
import type { Size } from "./view/camera-fit"

export type CampaignOptions = {
  levels: readonly LevelDefinition[]
  /** Index into `levels` of the level to start on. */
  startLevel: number
  screen: Size
  art: ArtChoices
  /** The element the HUD and the dock are added to. */
  page: HTMLElement
  /** Values in [0, 1), like Math.random. */
  random?: () => number
}

export class Campaign {
  readonly game: VacuumGame
  readonly hud = new Hud(() => this.restart())
  session: Session
  levelIndex: number
  private readonly levels: readonly LevelDefinition[]

  constructor(options: CampaignOptions) {
    const { levels, startLevel, page, art } = options
    this.levels = levels
    this.levelIndex = startLevel
    const floor = parseLevel(levels[startLevel])
    this.session = new Session(levels[startLevel], floor)
    this.game = new VacuumGame(floor, options.screen, art, options.random)
    this.game.onDeploy = () => this.session.recordDeployment()
    page.append(this.hud.element, this.game.dock.element)
    this.showLevelName()
  }

  get level(): LevelDefinition {
    return this.levels[this.levelIndex]
  }

  /** Starts level `index` from scratch. */
  startLevel(index: number): void {
    this.levelIndex = index
    const floor = parseLevel(this.level)
    this.session = new Session(this.level, floor)
    this.game.loadFloor(floor)
    this.showLevelName()
  }

  restart(): void {
    this.startLevel(this.levelIndex)
  }

  /** Moves the game on by `dtSeconds`. Call once per frame. */
  update(dtSeconds: number): void {
    this.game.update(dtSeconds)
    this.updateHud()
  }

  /** Fits the level between the HUD and the dock. */
  resize(width: number, height: number): void {
    this.game.hudHeight = this.hud.element.offsetHeight
    this.game.resize(width, height)
  }

  private showLevelName(): void {
    document.title = `${GAME_TITLE} · ${this.level.name}`
    this.updateHud()
  }

  private updateHud(): void {
    const { done, total } = this.game.floor.progress()
    this.hud.update({
      levelName: this.level.name,
      cleanTiles: done,
      totalTiles: total,
      deployments: this.session.deployments,
      par: this.level.par,
    })
  }
}
