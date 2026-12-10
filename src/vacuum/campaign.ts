/**
 * Plays the levels in order. It wraps one VacuumGame, reused from level to
 * level so its input, dock and ticker stay put, with the HUD, the session's
 * score, the win shine and the win dialog:
 *
 *   playing -> celebrating (sparkle wave) -> won (dialog) -> next level or play again
 */
import type { ArtChoices } from "./art/art-catalog"
import { BestStars } from "./best-stars"
import { parseLevel, type LevelDefinition } from "./levels/level-format"
import { Session, type StarCount } from "./session"
import { cues } from "./sound-cues"
import { Hud } from "./ui/hud"
import { WinDialog } from "./ui/win-dialog"
import { GAME_TITLE, VacuumGame } from "./vacuum-game"
import type { Size } from "./view/camera-fit"
import { Celebration } from "./view/celebration"

export type CampaignOptions = {
  levels: readonly LevelDefinition[]
  /** Index into `levels` of the level to start on. */
  startLevel: number
  screen: Size
  art: ArtChoices
  /** The element the HUD, the dock and the win dialog are added to. */
  page: HTMLElement
  bestStars: BestStars
  /** Values in [0, 1), like Math.random. */
  random?: () => number
}

export class Campaign {
  readonly game: VacuumGame
  readonly hud = new Hud(() => this.restart())
  session: Session
  levelIndex: number
  /** Set while the sparkle wave rolls. */
  private celebration: Celebration | null = null
  /** Set while the win dialog is open. */
  private dialog: WinDialog | null = null
  /** The current level's best stars, read once per level rather than every frame. */
  private best: StarCount | null = null
  private readonly levels: readonly LevelDefinition[]
  private readonly page: HTMLElement
  private readonly bestStars: BestStars

  constructor(options: CampaignOptions) {
    const { levels, startLevel, page, art } = options
    this.levels = levels
    this.page = page
    this.bestStars = options.bestStars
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

  /** Starts level `index` from scratch, closing the win dialog if it's open. */
  startLevel(index: number): void {
    this.levelIndex = index
    const floor = parseLevel(this.level)
    this.session = new Session(this.level, floor)
    this.celebration = null
    this.dialog?.element.remove()
    this.dialog = null
    this.game.loadFloor(floor)
    this.showLevelName()
  }

  restart(): void {
    this.startLevel(this.levelIndex)
  }

  /** Moves the game on by `dtSeconds` and checks for the win. Call once per frame. */
  update(dtSeconds: number): void {
    this.game.update(dtSeconds)
    this.updateHud()
    const isPlaying = !this.celebration && !this.dialog
    if (isPlaying && this.session.isWon(this.game.bots.length)) {
      // Clear the last robot's area preview so the shine shows the whole floor.
      this.game.pointAt(null, false)
      cues.play("win")
      this.celebration = new Celebration(this.game.floor, this.game.effects)
    }
    this.celebration?.update(dtSeconds)
    if (this.celebration?.isDone) this.showWin()
  }

  /** Fits the level between the HUD and the dock. */
  resize(width: number, height: number): void {
    this.game.hudHeight = this.hud.element.offsetHeight
    this.game.resize(width, height)
  }

  private showLevelName(): void {
    this.best = this.bestStars.get(this.level.id)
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
      bestStars: this.best,
    })
  }

  private showWin(): void {
    const { stars, deployments } = this.session
    this.celebration = null
    this.bestStars.record(this.level.id, stars)
    this.best = this.bestStars.get(this.level.id)
    this.updateHud()
    const nextIndex = this.levelIndex + 1
    this.dialog = new WinDialog(
      {
        stars,
        deployments,
        par: this.level.par,
        hasNextLevel: nextIndex < this.levels.length,
      },
      {
        playAgain: () => this.restart(),
        nextLevel: () => this.startLevel(nextIndex),
      },
    )
    this.page.append(this.dialog.element)
    this.dialog.focus()
  }
}
