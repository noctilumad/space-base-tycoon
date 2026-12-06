import { Container, FederatedPointerEvent } from "pixi.js"
import type { Game } from "./game"
import { footprintOrigin } from "./graphics/sceneBuilders"
import { Point } from "./iso"

/** Pointer movement (px) beyond which a press becomes a pan, not a click. */
export const DRAG_THRESHOLD = 5

interface Press {
  x: number
  y: number
  dragging: boolean
  /** Press started on the dashboard: never pans or hits the map. */
  onMenu: boolean
}

/** Turns pointer, key and wheel input into camera moves and game commands. */
export class InputController {
  hoverTile: Point | null = null
  /** Continuous grid position under the cursor, while over the map. */
  hoverGrid: Point | null = null
  private press: Press | null = null

  constructor(private readonly game: Game) {}

  pointerDown(sx: number, sy: number): void {
    const onMenu = this.game.dashboard.contains(sx, sy)
    this.press = { x: sx, y: sy, dragging: false, onMenu }
  }

  pointerMove(sx: number, sy: number): void {
    if (this.press && !this.press.onMenu) this.drag(this.press, sx, sy)
    const { camera, dashboard, map } = this.game
    const t = camera.screenToTile(sx, sy)
    const visible = map.isInBounds(t.x, t.y) && !dashboard.contains(sx, sy)
    this.hoverTile = visible ? t : null
    this.hoverGrid = visible ? camera.screenToGrid(sx, sy) : null
  }

  /**
   * Ends a press. A click on the dashboard selects a robot, tool or building; a
   * click on the map places the selected building, or otherwise sends the
   * selected robot there.
   */
  pointerUp(sx: number, sy: number): void {
    const press = this.press
    this.press = null
    if (!press || press.dragging) return
    const game = this.game
    if (press.onMenu) {
      this.withToolSync(() => game.dashboard.click(sx, sy))
      return
    }
    const selected = game.dashboard.build.selected
    if (selected) {
      const g = game.camera.screenToGrid(sx, sy)
      game.build(selected, footprintOrigin(selected, g))
      return
    }
    game.moveRobot(game.selRobot, game.camera.screenToTile(sx, sy))
  }

  cancelPress(): void {
    this.press = null
  }

  keyDown(key: string): void {
    if (key.toLowerCase() === "m") {
      this.game.sound.settings.toggleMute()
      return
    }
    this.withToolSync(() => this.game.dashboard.keyDown(key))
  }

  wheel(deltaY: number, sx: number, sy: number): void {
    this.game.camera.zoomAt(Math.exp(-deltaY * 0.001), sx, sy)
  }

  /**
   * Route Pixi stage pointer events and canvas wheel events to the game.
   * The first click or key press also unlocks audio, and audio pauses
   * while the page is hidden.
   */
  bind(stage: Container, canvas: HTMLElement): void {
    const sound = this.game.sound
    stage.eventMode = "static"
    stage.on("pointerdown", (e: FederatedPointerEvent) => {
      void sound.unlock()
      this.pointerDown(e.global.x, e.global.y)
    })
    stage.on("globalpointermove", (e: FederatedPointerEvent) =>
      this.pointerMove(e.global.x, e.global.y),
    )
    stage.on("pointerup", (e: FederatedPointerEvent) =>
      this.pointerUp(e.global.x, e.global.y),
    )
    stage.on("pointerupoutside", () => this.cancelPress())
    window.addEventListener("keydown", (e) => {
      void sound.unlock()
      // Leave keys typed into form controls (e.g. volume sliders) alone.
      if (e.target instanceof HTMLInputElement) return
      this.keyDown(e.key)
    })
    document.addEventListener("visibilitychange", () =>
      sound.setPaused(document.hidden),
    )
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault()
        this.wheel(e.deltaY, e.offsetX, e.offsetY)
      },
      { passive: false },
    )
  }

  /** Pan the camera once a press has moved far enough to count as a drag. */
  private drag(press: Press, sx: number, sy: number): void {
    const dx = sx - press.x
    const dy = sy - press.y
    if (!press.dragging && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return
    press.dragging = true
    this.game.camera.panBy(dx, dy)
    press.x = sx
    press.y = sy
  }

  /**
   * Run a dashboard interaction, then reconcile the tool bar with the
   * selected robot: switching robots shows the new robot's tool; otherwise
   * the bar's choice becomes the robot's tool.
   */
  private withToolSync(interact: () => void): void {
    const { dashboard } = this.game
    const before = this.game.selRobot
    interact()
    const after = this.game.selRobot
    if (after === before) {
      after.tool = dashboard.tools.selected
    } else {
      dashboard.selectTool(after.tool)
    }
  }
}
