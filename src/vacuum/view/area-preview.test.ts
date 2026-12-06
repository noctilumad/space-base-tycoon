import { describe, expect, it } from "vitest"
import { CLEANERS } from "../cleaners"
import { planDeployment } from "../deployment"
import { LEVEL_1 } from "../levels/level-1"
import { parseLevel } from "../levels/level-format"
import { AreaPreview } from "./area-preview"

describe("AreaPreview", () => {
  it("shades a plan's tiles and clears again", () => {
    const floor = parseLevel(LEVEL_1)
    const preview = new AreaPreview()
    const plan = planDeployment(floor, CLEANERS.vacuum, { x: 4, y: 1 }, 0)
    preview.show(plan)
    const bounds = preview.view.getLocalBounds()
    // A 2×2 area is 128 px wide and 64 tall, plus a few px of outline.
    expect(bounds.width).toBeGreaterThan(128)
    expect(bounds.width).toBeLessThan(136)
    expect(bounds.height).toBeGreaterThan(64)
    expect(bounds.height).toBeLessThan(72)

    preview.show(null)
    expect(preview.view.getLocalBounds().width).toBe(0)
  })
})
