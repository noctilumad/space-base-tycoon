import { describe, expect, it } from "vitest"
import { ART_CONFIG } from "./art-config"
import { renderGallery } from "./gallery"

function renderCard(label: string) {
  const root = document.createElement("main")
  renderGallery(root, { ...ART_CONFIG, floor: "terrazzo-avocado" })
  const card = root.querySelector(`[aria-label="${label}"]`)
  const images = [...(card?.querySelectorAll("img") ?? [])]
  return { root, text: card?.textContent ?? "", images }
}

describe("art gallery", () => {
  it("has a section per slot", () => {
    const { root } = renderCard("")
    const sections = [...root.querySelectorAll("section")]
    expect(sections.map((s) => s.getAttribute("aria-label"))).toEqual(
      Object.keys(ART_CONFIG),
    )
  })

  it("shows every state of each variant with the line to paste", () => {
    const { text, images } = renderCard("floor checker-tangerine")
    expect(images.map((img) => img.alt)).toEqual([
      "floor checker-tangerine, scuffed",
      "floor checker-tangerine, shiny",
    ])
    expect(text).toContain('floor: "checker-tangerine",')
    expect(text).not.toContain("In use")
  })

  it("marks the chosen variant", () => {
    expect(renderCard("floor terrazzo-avocado").text).toContain("In use")
  })

  it("stands flat art on the chosen floor tile", () => {
    const { images } = renderCard("sparkle star")
    expect(images.map((img) => img.alt)).toEqual(["", "sparkle star, 1"])
    expect(images[0]?.getAttribute("src")).toBe(
      `${import.meta.env.BASE_URL}assets/vacuum/floor/terrazzo-avocado-scuffed.svg`,
    )
  })
})
