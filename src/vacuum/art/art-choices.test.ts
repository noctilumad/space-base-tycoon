import { describe, expect, it } from "vitest"
import { resolveArtChoices } from "./art-choices"
import { ART_CONFIG } from "./art-config"

describe("resolveArtChoices", () => {
  it("uses the config when the URL has no overrides", () => {
    expect(resolveArtChoices(ART_CONFIG, "?seed=4")).toEqual(ART_CONFIG)
  })

  it("applies ?art= overrides, ignoring unknown slots and variants", () => {
    const search =
      "?art=robot:dome,sparkle:moon,constructor:x,floor:terrazzo-avocado"
    expect(resolveArtChoices(ART_CONFIG, search)).toEqual({
      ...ART_CONFIG,
      floor: "terrazzo-avocado",
    })
    expect(ART_CONFIG.floor).toBe("checker-tangerine")
  })
})
