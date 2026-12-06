import { describe, expect, it, vi } from "vitest"
import { ART_CONFIG } from "./art/art-config"
import { Campaign } from "./campaign"
import type { LevelDefinition } from "./levels/level-format"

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
  })
}

function buttonNamed(name: string) {
  const buttons = [...document.querySelectorAll("button")]
  return buttons.find((button) => button.textContent === name)
}

const hudText = (campaign: Campaign) => campaign.hud.element.textContent

describe("Campaign", () => {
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
    campaign.game.select("polisher")
    campaign.game.pointAt({ x: 1, y: 1 }, false)
    campaign.game.deploy()
    campaign.update(1.2)
    expect(hudText(campaign)).toContain("Deployments: 1 (par 1)")
    expect(hudText(campaign)).not.toContain("Clean: 0/9")
  })

  it("starts the level over from the HUD's Restart button", () => {
    const campaign = newCampaign()
    campaign.game.select("polisher")
    campaign.game.pointAt({ x: 1, y: 1 }, false)
    campaign.game.deploy()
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
