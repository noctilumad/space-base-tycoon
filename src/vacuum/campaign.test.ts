import { beforeEach, describe, expect, it, vi } from "vitest"
import { ART_CONFIG } from "./art/art-config"
import { BestStars } from "./best-stars"
import { Campaign } from "./campaign"
import type { LevelDefinition } from "./levels/level-format"
import { cues } from "./sound-cues"

/** A 3×3 room of scuffed floor: one Space Buffer in the middle cleans it all. */
function tinyLevel(id: string, name: string): LevelDefinition {
  return { id, name, par: 1, rows: ["...", "...", "..."], legend: { ".": {} } }
}

const LEVELS = [
  tinyLevel("first", "First Room"),
  tinyLevel("last", "Last Room"),
]

function newCampaign(startLevel = 0) {
  document.body.replaceChildren()
  return new Campaign({
    levels: LEVELS,
    startLevel,
    screen: { width: 1280, height: 800 },
    art: ART_CONFIG,
    page: document.body,
    bestStars: new BestStars(),
  })
}

function buttonNamed(name: string) {
  const buttons = [...document.querySelectorAll("button")]
  return buttons.find((button) => button.textContent === name)
}

function deployPolisher(campaign: Campaign) {
  campaign.game.select("polisher")
  campaign.game.pointAt({ x: 1, y: 1 }, false)
  campaign.game.deploy()
}

/** Polishes the tiny room and plays frames until the win dialog opens. Returns the sparkles drawn before it opened. */
function polishAndWin(campaign: Campaign): number {
  const sparkle = vi.spyOn(campaign.game.effects, "sparkle")
  deployPolisher(campaign)
  let sparklesBeforeDialog = 0
  for (let frame = 0; frame < 200 && !dialog(); frame++) {
    campaign.update(0.05)
    sparklesBeforeDialog = sparkle.mock.calls.length
  }
  return sparklesBeforeDialog
}

const dialog = () => document.querySelector('[role="dialog"]')
const hudText = (campaign: Campaign) => campaign.hud.element.textContent

describe("Campaign", () => {
  beforeEach(() => localStorage.clear())

  it("puts the HUD and the dock on the page and shows the level", () => {
    const campaign = newCampaign()
    expect([...document.body.children]).toEqual([
      campaign.hud.element,
      campaign.game.dock.element,
    ])
    expect(document.title).toBe("Space Sweep · First Room")
    expect(hudText(campaign)).toContain("First Room")
    expect(hudText(campaign)).toContain("Clean: 0/9 tiles")
    expect(hudText(campaign)).toContain("Deployments: 0 (par 1)")
  })

  it("counts deployments and clean tiles as robots work", () => {
    const campaign = newCampaign()
    deployPolisher(campaign)
    campaign.update(1.2)
    expect(hudText(campaign)).toContain("Deployments: 1 (par 1)")
    expect(hudText(campaign)).not.toContain("Clean: 0/9")
  })

  it("rolls the shine over the floor, then shows the win dialog", () => {
    const campaign = newCampaign()
    const play = vi.spyOn(cues, "play").mockImplementation(() => {})
    // 9 as the robot polishes each tile, 9 more in the wave.
    expect(polishAndWin(campaign)).toBe(18)
    expect(play).toHaveBeenLastCalledWith("win")
    play.mockRestore()
    expect(campaign.game.anchor).toBeNull()
    expect(dialog()?.textContent).toContain("Spick & Span!")
    expect(document.activeElement).toBe(buttonNamed("Next level"))
    const best = campaign.hud.element.querySelector('[role="img"]')
    expect(best?.getAttribute("aria-label")).toBe("3 of 3 stars")
  })

  it("goes on to the next level from the dialog", () => {
    const campaign = newCampaign()
    const firstFloor = campaign.game.floor
    polishAndWin(campaign)
    buttonNamed("Next level")?.click()
    expect(dialog()).toBeNull()
    expect(campaign.game.floor).not.toBe(firstFloor)
    expect(document.title).toBe("Space Sweep · Last Room")
    expect(hudText(campaign)).toContain("Deployments: 0 (par 1)")
    expect(hudText(campaign)).not.toContain("Best")
  })

  it("only plays again after the last level, and keeps the best stars", () => {
    const campaign = newCampaign(1)
    polishAndWin(campaign)
    expect(buttonNamed("Next level")).toBeUndefined()
    buttonNamed("Play again")?.click()
    expect(dialog()).toBeNull()
    expect(hudText(campaign)).toContain("Clean: 0/9 tiles")
    expect(hudText(campaign)).toContain("Best:")
  })

  it("starts the level over from the HUD's Restart button", () => {
    const campaign = newCampaign()
    deployPolisher(campaign)
    buttonNamed("Restart")?.click()
    expect(campaign.game.bots).toEqual([])
    expect(hudText(campaign)).toContain("Deployments: 0 (par 1)")
  })

  it("fits the level below the HUD on resize", () => {
    const campaign = newCampaign()
    const resize = vi.spyOn(campaign.game, "resize")
    campaign.resize(390, 844)
    expect(resize).toHaveBeenCalledWith(390, 844)
    expect(campaign.game.hudHeight).toBe(campaign.hud.element.offsetHeight)
  })
})
