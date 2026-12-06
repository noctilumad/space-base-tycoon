import {
  ART_CATALOG,
  ART_SLOTS,
  artUrl,
  type ArtChoices,
  type ArtSlot,
} from "./art-catalog"

/** Art is shown at 2× so details are easy to judge. */
const SCALE = 2
/** The 64×32 floor diamond at gallery scale. */
const TILE = { width: 64 * SCALE, height: 32 * SCALE }
/** Free space around each picture, in px. */
const MARGIN = 8

function element(tag: string, text = "", className = ""): HTMLElement {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = className
  return node
}

/** An image whose anchor point sits on the stage's ground point (CSS). */
function anchoredImage(
  src: string,
  alt: string,
  width: number,
  anchor = { x: 0.5, y: 0.5 },
) {
  const img = document.createElement("img")
  img.src = src
  img.alt = alt
  img.width = width
  img.style.transform = `translate(-${anchor.x * 100}%, -${anchor.y * 100}%)`
  return img
}

/**
 * One state of a variant at 2×. Everything but the floor stands on the
 * configured floor tile (scuffed, as in a fresh level) to show its size and
 * ground point.
 */
function statePicture(
  slot: ArtSlot,
  variant: string,
  state: string,
  floor: string,
) {
  const { anchor, size } = ART_CATALOG[slot]
  const width = size.width * SCALE
  const height = size.height * SCALE
  const above = Math.max(anchor.y * height, TILE.height / 2) + MARGIN
  const below = Math.max((1 - anchor.y) * height, TILE.height / 2) + MARGIN
  const stage = element("div", "", "stage")
  stage.style.width = `${Math.max(width, TILE.width) + 2 * MARGIN}px`
  stage.style.height = `${above + below}px`
  stage.style.setProperty("--ground", `${above}px`)
  if (slot !== "floor") {
    stage.append(
      anchoredImage(artUrl("floor", floor, "scuffed"), "", TILE.width),
    )
  }
  const alt = `${slot} ${variant}, ${state}`
  stage.append(anchoredImage(artUrl(slot, variant, state), alt, width, anchor))
  const figure = element("figure")
  figure.append(stage, element("figcaption", state))
  return figure
}

function variantCard(slot: ArtSlot, variant: string, config: ArtChoices) {
  const isInUse = config[slot] === variant
  const card = element("article", "", isInUse ? "variant in-use" : "variant")
  card.setAttribute("aria-label", `${slot} ${variant}`)
  const title = element("h3", variant)
  if (isInUse) title.append(" ", element("span", "In use", "badge"))
  const states: readonly string[] = ART_CATALOG[slot].states
  const pictures = element("div", "", "states")
  pictures.append(
    ...states.map((state) => statePicture(slot, variant, state, config.floor)),
  )
  card.append(title, pictures, element("code", `${slot}: "${variant}",`))
  return card
}

/**
 * Fill art-gallery.html: every variant of every slot with all its states,
 * marking the variants chosen in `config` and giving the config line to paste.
 */
export function renderGallery(root: HTMLElement, config: ArtChoices): void {
  root.append(
    element("h1", "Space Sweep art"),
    element(
      "p",
      "To use a variant, paste its line into src/vacuum/art/art-config.ts. " +
        "To try one first, add ?art=slot:variant to the game URL.",
    ),
  )
  for (const slot of ART_SLOTS) {
    const section = element("section")
    section.setAttribute("aria-label", slot)
    const variants: readonly string[] = ART_CATALOG[slot].variants
    section.append(
      element("h2", slot),
      ...variants.map((variant) => variantCard(slot, variant, config)),
    )
    root.append(section)
  }
}
