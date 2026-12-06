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
  /** The kind of every robot out on the floor (one entry per robot). */
  robotsOut: CleanerId[]
}

/** A new element with a class and, optionally, text. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = "",
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

/** One robot's dock button, and the label on it that counts robots out. */
type RobotButton = {
  id: CleanerId
  button: HTMLButtonElement
  outLabel: HTMLElement
}

function robotButton(
  id: CleanerId,
  art: ArtChoices,
  select: () => void,
): RobotButton {
  const { name, area, hotkey } = CLEANERS[id]
  const button = element("button", "dock-robot")
  const outLabel = element("span", "dock-out")
  const icon = element("img", "dock-icon")
  icon.src = artUrl(id, art[id], "idle")
  icon.alt = ""
  button.append(
    icon,
    element("span", "dock-name", name),
    element("span", "dock-area", `${area.width}×${area.height}`),
    element("kbd", "dock-key", hotkey),
    outLabel,
  )
  button.addEventListener("click", select)
  return { id, button, outLabel }
}

export class Dock {
  readonly element = element("nav", "dock")
  private readonly robotButtons: RobotButton[]
  private readonly rotateButton = element("button", "dock-action", "Rotate")
  private readonly deployButton = element("button", "dock-action", "Deploy")
  private readonly hintLine = element("p", "dock-hint")

  constructor(art: ArtChoices, actions: DockActions) {
    this.element.setAttribute("aria-label", "Robots")
    this.hintLine.setAttribute("role", "status")
    this.robotButtons = CLEANER_ORDER.map((id) =>
      robotButton(id, art, () => actions.select(id)),
    )
    this.rotateButton.addEventListener("click", () => actions.rotate())
    this.deployButton.addEventListener("click", () => actions.deploy())
    // Rotate and Deploy sit next to the hint, so they stay in view while
    // the robot row scrolls sideways on narrow screens.
    const bar = element("div", "dock-bar")
    bar.append(this.hintLine, this.rotateButton, this.deployButton)
    const row = element("div", "dock-row")
    row.append(...this.robotButtons.map(({ button }) => button))
    this.element.append(bar, row)
  }

  update({ selected, hint, canDeploy, robotsOut }: DockState): void {
    for (const { id, button, outLabel } of this.robotButtons) {
      button.setAttribute("aria-pressed", String(id === selected))
      const out = robotsOut.filter((each) => each === id).length
      const { maxActive } = CLEANERS[id]
      outLabel.textContent = out > 0 ? `${out}/${maxActive} out` : ""
      // A robot with every unit out can't be picked until one comes back.
      button.disabled = out >= maxActive && id !== selected
    }
    const { width, height } = CLEANERS[selected].area
    this.rotateButton.hidden = width === height
    this.deployButton.hidden = !canDeploy
    this.hintLine.textContent = hint ?? ""
  }
}
