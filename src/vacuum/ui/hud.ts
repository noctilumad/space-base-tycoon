/**
 * The HUD across the top of the screen: the level's name, how much of the
 * floor is clean, deployments against par, the best stars so far and a
 * Restart button. Plain DOM, like the dock.
 */
import type { StarCount } from "../session"
import { element } from "./dock"

/** What the HUD shows. */
export type HudState = {
  levelName: string
  /** Floor tiles that are done, out of `totalTiles`. */
  cleanTiles: number
  totalTiles: number
  deployments: number
  par: number
  /** Best stars ever earned on this level, or null before the first win. */
  bestStars: StarCount | null
}

/** Stars drawn as text, filled then empty (2 -> "★★☆"), and read out as "2 of 3 stars". */
export function makeStars(stars: StarCount): HTMLElement {
  const filled = "★".repeat(stars) + "☆".repeat(3 - stars)
  const image = element("span", "stars", filled)
  image.setAttribute("role", "img")
  image.setAttribute("aria-label", `${stars} of 3 stars`)
  return image
}

export class Hud {
  readonly element = element("header", "hud")
  private readonly title = element("h1", "hud-title")
  private readonly meter = element("div", "hud-meter")
  private readonly meterFill = element("div", "hud-meter-fill")
  private readonly cleanLabel = element("span", "hud-clean")
  private readonly deploymentsLabel = element("span", "hud-deployments")
  private readonly bestLabel = element("span", "hud-best")
  /** The last state shown, so frames where nothing changed don't touch the DOM. */
  private shown = ""

  constructor(restart: () => void) {
    this.meter.setAttribute("role", "meter")
    this.meter.setAttribute("aria-label", "Clean floor")
    this.meter.setAttribute("aria-valuemin", "0")
    this.meter.append(this.meterFill)
    const restartButton = element("button", "hud-restart", "Restart")
    restartButton.addEventListener("click", restart)
    const progress = element("div", "hud-progress")
    progress.append(this.cleanLabel, this.meter)
    this.element.append(
      this.title,
      progress,
      this.deploymentsLabel,
      this.bestLabel,
      restartButton,
    )
  }

  update(state: HudState): void {
    const key = JSON.stringify(state)
    if (key === this.shown) return
    this.shown = key
    const { cleanTiles, totalTiles, bestStars } = state
    this.title.textContent = state.levelName
    this.cleanLabel.textContent = `Clean: ${cleanTiles}/${totalTiles} tiles`
    this.meter.setAttribute("aria-valuemax", String(totalTiles))
    this.meter.setAttribute("aria-valuenow", String(cleanTiles))
    this.meterFill.style.width = `${(100 * cleanTiles) / totalTiles}%`
    this.deploymentsLabel.textContent = `Deployments: ${state.deployments} (par ${state.par})`
    const best = bestStars ? ["Best: ", makeStars(bestStars)] : []
    this.bestLabel.replaceChildren(...best)
  }
}
