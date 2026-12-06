import { Assets, Texture } from "pixi.js"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ART_CONFIG } from "./art-config"
import { ART_ALIASES, artAlias, loadArt, makeArtSprite } from "./load-art"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("load art", () => {
  it("names one alias per slot state", () => {
    expect(artAlias("floor", "shiny")).toBe("vacuum/floor/shiny")
    expect(ART_ALIASES).toContain("vacuum/dust/3")
    expect(ART_ALIASES).toContain("vacuum/polisher/idle")
    expect(new Set(ART_ALIASES).size).toBe(ART_ALIASES.length)
  })

  it("registers each alias with the chosen variant as a 2× SVG", async () => {
    const add = vi.spyOn(Assets, "add").mockImplementation(() => {})
    const load = vi.spyOn(Assets, "load").mockResolvedValue({})

    await loadArt({ ...ART_CONFIG, floor: "terrazzo-avocado" })

    expect(add).toHaveBeenCalledTimes(ART_ALIASES.length)
    expect(add).toHaveBeenCalledWith({
      alias: "vacuum/floor/shiny",
      src: `${import.meta.env.BASE_URL}assets/vacuum/floor/terrazzo-avocado-shiny.svg`,
      data: { resolution: 2 },
    })
    expect(load).toHaveBeenCalledWith(ART_ALIASES)
  })

  it("anchors robots at the ground point under them", () => {
    expect(makeArtSprite("vacuum", "idle").anchor.y).toBeCloseTo(48 / 56)
  })

  it("makes sprites anchored at their ground point", () => {
    const sprite = makeArtSprite("sparkle", "1")
    expect(sprite.texture).toBe(Texture.from("vacuum/sparkle/1"))
    expect([sprite.anchor.x, sprite.anchor.y]).toEqual([0.5, 0.5])
    expect(sprite.label).toBe("vacuum/sparkle/1")
  })
})
