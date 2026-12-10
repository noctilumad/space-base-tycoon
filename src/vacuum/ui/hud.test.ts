import { describe, expect, it, vi } from "vitest"
import { Hud, type HudState } from "./hud"

const STATE: HudState = {
  levelName: "Landing Bay",
  cleanTiles: 34,
  totalTiles: 50,
  deployments: 3,
  par: 15,
  bestStars: null,
}

describe("Hud", () => {
  it("shows the level, how much is clean and deployments against par", () => {
    const hud = new Hud(() => {})
    hud.update(STATE)
    const { element } = hud
    expect(element.querySelector("h1")?.textContent).toBe("Landing Bay")
    expect(element.textContent).toContain("Clean: 34/50 tiles")
    expect(element.textContent).toContain("Deployments: 3 (par 15)")
    expect(element.textContent).not.toContain("Best")
    const meter = element.querySelector('[role="meter"]')
    expect(meter?.getAttribute("aria-label")).toBe("Clean floor")
    expect(meter?.getAttribute("aria-valuenow")).toBe("34")
    expect(meter?.getAttribute("aria-valuemax")).toBe("50")
  })

  it("shows the best stars once there are some", () => {
    const hud = new Hud(() => {})
    hud.update({ ...STATE, bestStars: 2 })
    const stars = hud.element.querySelector('[role="img"]')
    expect(stars?.getAttribute("aria-label")).toBe("2 of 3 stars")
    expect(stars?.textContent).toBe("★★☆")
  })

  it("restarts from its Restart button", () => {
    const restart = vi.fn()
    const hud = new Hud(restart)
    const button = hud.element.querySelector("button")
    expect(button?.textContent).toBe("Restart")
    button?.click()
    expect(restart).toHaveBeenCalledOnce()
  })
})
