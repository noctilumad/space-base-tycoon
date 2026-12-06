/**
 * Turns pointer and key input into game actions.
 *
 * Mouse: hovering previews the selected robot's area, clicking deploys it.
 * Touch: the first tap pins a preview, tapping the same tile again deploys
 * (the dock also shows a Deploy button). Dragging pans the map on both and
 * never deploys. Keys: 1-6 pick a robot, R rotates, Escape clears.
 */
import type { Point } from "../iso"
import { CLEANER_ORDER, CLEANERS } from "./cleaners"
import type { VacuumGame } from "./vacuum-game"

/** Pointer movement (px) beyond which a press becomes a pan, not a click. */
export const DRAG_THRESHOLD = 8

/** A pointer that's down: where it last was, and whether it's panning. */
type Press = { x: number; y: number; isDragging: boolean }

export class VacuumInput {
  private press: Press | null = null

  constructor(private readonly game: VacuumGame) {}

  pointerDown(sx: number, sy: number): void {
    this.press = { x: sx, y: sy, isDragging: false }
  }

  /** `pointerType` is the DOM PointerEvent's: "mouse", "touch" or "pen". */
  pointerMove(sx: number, sy: number, pointerType: string): void {
    const press = this.press
    if (press) {
      const dx = sx - press.x
      const dy = sy - press.y
      if (press.isDragging || Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        press.isDragging = true
        this.game.camera.panBy(dx, dy)
        Object.assign(press, { x: sx, y: sy })
      }
    }
    if (pointerType === "mouse" && !this.press?.isDragging) {
      this.game.pointAt(this.tileAt(sx, sy), false)
    }
  }

  pointerUp(sx: number, sy: number, pointerType: string): void {
    const press = this.press
    this.press = null
    if (!press || press.isDragging) return
    const tile = this.tileAt(sx, sy)
    const { anchor, isPinned } = this.game
    const isSecondTap = isPinned && anchor?.x === tile.x && anchor.y === tile.y
    if (pointerType === "mouse" || isSecondTap) {
      this.game.pointAt(tile, false)
      this.game.deploy()
    } else {
      this.game.pointAt(tile, true)
    }
  }

  keyDown(key: string): void {
    const id = CLEANER_ORDER.find((each) => CLEANERS[each].hotkey === key)
    if (id) this.game.select(id)
    else if (key.toLowerCase() === "r") this.game.rotate()
    else if (key === "Escape") this.game.pointAt(null, false)
  }

  /** Listens to pointer events on the map's canvas and keys on the window. */
  bind(canvas: HTMLElement): void {
    canvas.addEventListener("pointerdown", (event) => {
      canvas.setPointerCapture(event.pointerId)
      this.pointerDown(event.clientX, event.clientY)
    })
    canvas.addEventListener("pointermove", (event) =>
      this.pointerMove(event.clientX, event.clientY, event.pointerType),
    )
    canvas.addEventListener("pointerup", (event) =>
      this.pointerUp(event.clientX, event.clientY, event.pointerType),
    )
    canvas.addEventListener("pointercancel", () => (this.press = null))
    window.addEventListener("keydown", (event) => this.keyDown(event.key))
  }

  private tileAt(sx: number, sy: number): Point {
    return this.game.camera.screenToTile(sx, sy)
  }
}
