import { describe, expect, it, vi } from "vitest"
import { WinDialog, type WinSummary } from "./win-dialog"

/** Opens a dialog on the page, focused, and returns it with its spied actions. */
function openDialog(summary: WinSummary) {
  const actions = { playAgain: vi.fn(), nextLevel: vi.fn() }
  const dialog = new WinDialog(summary, actions)
  document.body.replaceChildren(dialog.element)
  dialog.focus()
  const button = (name: string) =>
    [...document.querySelectorAll("button")].find((b) => b.textContent === name)
  return { element: dialog.element, actions, button }
}

describe("WinDialog", () => {
  it("shows the stars and the score, and leads on to the next level", () => {
    const summary = { deployments: 18, par: 15, hasNextLevel: true }
    const { element, actions, button } = openDialog({ ...summary, stars: 2 })
    expect(element.getAttribute("role")).toBe("dialog")
    const titleId = element.getAttribute("aria-labelledby") ?? ""
    expect(document.getElementById(titleId)?.textContent).toBe("Spick & Span!")
    const stars = element.querySelector('[role="img"]')
    expect(stars?.getAttribute("aria-label")).toBe("2 of 3 stars")
    expect(element.textContent).toContain("18 deployments (par 15)")
    expect(document.activeElement).toBe(button("Next level"))
    button("Next level")?.click()
    button("Play again")?.click()
    expect(actions.nextLevel).toHaveBeenCalledOnce()
    expect(actions.playAgain).toHaveBeenCalledOnce()
  })

  it("only offers to play again on the last level", () => {
    const summary = { deployments: 1, par: 1, hasNextLevel: false }
    const { element, button } = openDialog({ ...summary, stars: 3 })
    expect(button("Next level")).toBeUndefined()
    expect(element.textContent).toContain("1 deployment (par 1)")
    expect(element.textContent).toContain("More levels coming soon")
    expect(document.activeElement).toBe(button("Play again"))
  })
})
