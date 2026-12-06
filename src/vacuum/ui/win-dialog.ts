/**
 * The dialog shown when a level is spick and span: the stars earned,
 * deployments against par, and buttons to play again or go on to the next
 * level. On the last level there's no next one yet, so it says so.
 */
import type { StarCount } from "../session"
import { element } from "./dock"
import { makeStars } from "./hud"

export type WinSummary = {
  stars: StarCount
  deployments: number
  par: number
  /** False on the last level. */
  hasNextLevel: boolean
}

export type WinDialogActions = {
  playAgain(): void
  nextLevel(): void
}

export class WinDialog {
  readonly element = element("section", "win-dialog")
  /** Next level, or Play again on the last level. */
  private readonly mainButton: HTMLButtonElement

  constructor(summary: WinSummary, actions: WinDialogActions) {
    this.element.setAttribute("role", "dialog")
    this.element.setAttribute("aria-modal", "true")
    this.element.setAttribute("aria-labelledby", "win-title")
    const title = element("h2", "win-title", "Spick & Span!")
    title.id = "win-title"
    const { deployments, par } = summary
    const noun = deployments === 1 ? "deployment" : "deployments"
    const score = element(
      "p",
      "win-score",
      `${deployments} ${noun} (par ${par})`,
    )
    const playAgain = element("button", "win-button", "Play again")
    playAgain.addEventListener("click", () => actions.playAgain())
    this.element.append(title, makeStars(summary.stars), score, playAgain)
    this.mainButton = playAgain
    if (summary.hasNextLevel) {
      const nextLevel = element("button", "win-button", "Next level")
      nextLevel.addEventListener("click", () => actions.nextLevel())
      this.element.append(nextLevel)
      this.mainButton = nextLevel
    } else {
      score.after(element("p", "win-soon", "More levels coming soon"))
    }
  }

  /** Moves keyboard focus to the main button. Call once the dialog is on the page. */
  focus(): void {
    this.mainButton.focus()
  }
}
