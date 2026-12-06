/**
 * The robot dock along the bottom of the screen: one button per robot, a
 * Rotate button for strip-shaped robots, a Deploy button for touch players
 * who pinned a preview, and a hint line. Plain DOM buttons, so they're
 * accessible and crisp on phones.
 */
import { artUrl, type ArtChoices } from "../art/art-catalog"
import { CLEANER_ORDER, CLEANERS, type CleanerId } from "../cleaners"

/** What the dock's buttons ask the game to do. */
export type DockActions = {
  select(id: CleanerId): void
  rotate(): void
  deploy(): void
}

/** What the dock shows. */
export type DockState = {
  selected: CleanerId
  hint: string | null
  /** True when a preview is pinned (touch) and deploying it would help. */
  canDeploy: boolean
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = "",
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function robotButton(id: CleanerId, art: ArtChoices, select: () => void) {
  const { name, area, hotkey } = CLEANERS[id]
  const button = element("button", "dock-robot")
  const icon = element("img", "dock-icon")
  icon.src = artUrl(id, art[id], "idle")
  icon.alt = ""
  button.append(
    icon,
    element("span", "dock-name", name),
    element("span", "dock-area", `${area.width}×${area.height}`),
    element("kbd", "dock-key", hotkey),
  )
  button.addEventListener("click", select)
  return button
}

export class Dock {
  readonly element = element("nav", "dock")
  private readonly robotButtons: Map<CleanerId, HTMLButtonElement>
  private readonly rotateButton = element("button", "dock-action", "Rotate")
  private readonly deployButton = element("button", "dock-action", "Deploy")
  private readonly hintLine = element("p", "dock-hint")

  constructor(art: ArtChoices, actions: DockActions) {
    this.element.setAttribute("aria-label", "Robots")
    this.hintLine.setAttribute("role", "status")
    this.robotButtons = new Map(
      CLEANER_ORDER.map((id) => [
        id,
        robotButton(id, art, () => actions.select(id)),
      ]),
    )
    this.rotateButton.addEventListener("click", () => actions.rotate())
    this.deployButton.addEventListener("click", () => actions.deploy())
    // Rotate and Deploy sit next to the hint, so they stay in view while
    // the robot row scrolls sideways on narrow screens.
    const bar = element("div", "dock-bar")
    bar.append(this.hintLine, this.rotateButton, this.deployButton)
    const row = element("div", "dock-row")
    row.append(...this.robotButtons.values())
    this.element.append(bar, row)
  }

  update({ selected, hint, canDeploy }: DockState): void {
    for (const [id, button] of this.robotButtons) {
      button.setAttribute("aria-pressed", String(id === selected))
    }
    const { width, height } = CLEANERS[selected].area
    this.rotateButton.hidden = width === height
    this.deployButton.hidden = !canDeploy
    this.hintLine.textContent = hint ?? ""
  }
}
