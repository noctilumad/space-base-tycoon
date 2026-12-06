import { Container } from "pixi.js"
import { BuildingType } from "../graphics/assets"
import { ROBOT_KINDS, RobotKind } from "../entities/robot"
import { ToolType } from "../tools"
import { BarItem, ButtonBar } from "./buttonBar"
import { ResourceCounter } from "./resourceCounter"

export const BUILD_ITEMS: BarItem<BuildingType>[] = [
  { id: "habitat", icon: "habitat", label: "HABITAT", hotkey: "1" },
  { id: "radar", icon: "radar", label: "RADAR", hotkey: "2" },
  { id: "rocketPad", icon: "rocketPad", label: "PAD", hotkey: "3" },
  { id: "fuelTank", icon: "fuelTank", label: "FUEL", hotkey: "4" },
  { id: "refinery", icon: "refinery", label: "REFINE", hotkey: "5" },
]

export const TOOL_ITEMS: BarItem<ToolType>[] = [
  { id: "build", icon: "build", label: "BUILD", hotkey: "b" },
  { id: "terraform", icon: "terraform", label: "TERRA", hotkey: "t" },
  { id: "destroy", icon: "destroy", label: "DESTROY", hotkey: "x" },
]

/** Space between panels. */
const GAP = 16
/** Distance between the panels and the bottom of the screen. */
const MARGIN = 16

/**
 * The bottom-of-screen HUD: a robot selector (always one selected, by
 * index into the robot kinds), the selected robot's tool (optional), and
 * the build menu, shown only while the build tool is selected.
 */
export class Dashboard {
  readonly view = new Container()
  readonly robots: ButtonBar<number>
  readonly tools = new ButtonBar(TOOL_ITEMS, { toggle: true })
  readonly build = new ButtonBar(BUILD_ITEMS, { toggle: true })
  /** Resources gathered so far, in the top-left corner. */
  readonly resources = new ResourceCounter()
  /** Last laid-out screen size, to re-center when the build menu toggles. */
  private screen = { width: 0, height: 0 }

  constructor(robotKinds: RobotKind[] = ROBOT_KINDS) {
    this.robots = new ButtonBar(
      robotKinds.map((k, i) => ({
        id: i,
        icon: k.asset,
        label: k.label,
        hotkey: k.hotkey,
      })),
      { toggle: false },
    )
    this.view.addChild(
      this.robots.view,
      this.tools.view,
      this.build.view,
      this.resources.view,
    )
    this.syncBuildMenu()
  }

  /** Index of the robot the player is controlling. */
  get selectedRobot(): number {
    // A non-toggle bar never deselects.
    return this.robots.selected!
  }

  /** Whether the build menu is showing: only with the build tool. */
  get buildMenuOpen(): boolean {
    return this.tools.selected === "build"
  }

  /** The panels on screen, left to right. */
  private get bars(): ButtonBar<unknown>[] {
    const bars: ButtonBar<unknown>[] = [this.robots, this.tools]
    if (this.buildMenuOpen) bars.push(this.build)
    return bars
  }

  /** Select a tool (or none), showing or hiding the build menu to match. */
  selectTool(tool: ToolType | null): void {
    this.tools.select(tool)
    this.syncBuildMenu()
  }

  /** Center the panels side by side along the bottom of the screen. */
  layout(screenWidth: number, screenHeight: number): void {
    this.screen = { width: screenWidth, height: screenHeight }
    this.resources.moveTo(MARGIN, MARGIN)
    const bars = this.bars
    const width =
      bars.reduce((sum, b) => sum + b.width, 0) + GAP * (bars.length - 1)
    let x = Math.round((screenWidth - width) / 2)
    const y = screenHeight - this.robots.height - MARGIN
    for (const bar of bars) {
      bar.moveTo(x, y)
      x += bar.width + GAP
    }
  }

  /** Whether a screen point is over any panel (and so not the map). */
  contains(sx: number, sy: number): boolean {
    return (
      this.resources.contains(sx, sy) ||
      this.bars.some((b) => b.contains(sx, sy))
    )
  }

  click(sx: number, sy: number): void {
    for (const bar of this.bars) bar.click(sx, sy)
    this.syncBuildMenu()
  }

  /** Escape clears the build selection first, then the tool. */
  keyDown(key: string): void {
    for (const bar of [...this.bars].reverse()) {
      if (bar.keyDown(key)) break
    }
    this.syncBuildMenu()
  }

  /**
   * Show the build menu only with the build tool, dropping any building
   * choice when it closes, and re-center the panels.
   */
  private syncBuildMenu(): void {
    this.build.view.visible = this.buildMenuOpen
    if (!this.buildMenuOpen) this.build.select(null)
    this.layout(this.screen.width, this.screen.height)
  }
}
