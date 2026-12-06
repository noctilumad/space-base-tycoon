/**
 * Turns pointer, wheel and key input into game actions.
 *
 * Mouse: hovering previews the selected robot's area, clicking deploys it.
 * Touch: the first tap pins a preview, tapping the same tile again deploys
 * (the dock also shows a Deploy button). Dragging pans the map on both and
 * never deploys. Two fingers pinch to zoom and pan together; the mouse wheel
 * zooms at the cursor. Keys: 1-6 pick a robot, R rotates, Escape clears,
 * M mutes.
 */
import type { Point } from "../iso"
import { sound as defaultSound, type SoundPlayer } from "../sound"
import { CLEANER_ORDER, CLEANERS } from "./cleaners"
import type { VacuumGame } from "./vacuum-game"

/** Pointer movement (px) beyond which a press becomes a pan, not a click. */
export const DRAG_THRESHOLD = 8
/** Pinch and wheel can zoom out to this share of the zoom that fits the level. */
export const MIN_ZOOM_SHARE = 0.75
/** Pinch and wheel can zoom in to this. */
export const MAX_ZOOM = 3
/** Zoom change per px of wheel scroll (as an exponent, so in and out feel even). */
const WHEEL_ZOOM_RATE = 0.001

/** What the input reads from a DOM PointerEvent; `pointerType` is "mouse", "touch" or "pen". */
export type PointerInput = Pick<
  PointerEvent,
  "pointerId" | "clientX" | "clientY" | "pointerType"
>

export class VacuumInput {
  /**
   * Screen position of each pointer that's down, by pointerId. A lone
   * pointer keeps its press position until it moves far enough to pan.
   */
  private readonly pointers = new Map<number, Point>()
  /** True once the pointers that are down panned or pinched: lifting them won't tap. */
  private isGesture = false

  constructor(
    private readonly game: VacuumGame,
    private readonly sound: SoundPlayer = defaultSound,
  ) {}

  pointerDown({ pointerId, clientX, clientY }: PointerInput): void {
    this.pointers.set(pointerId, { x: clientX, y: clientY })
    // A second finger makes this a pinch, never a tap.
    if (this.pointers.size > 1) this.isGesture = true
  }

  pointerMove(event: PointerInput): void {
    const { clientX: sx, clientY: sy, pointerType } = event
    const pointer = this.pointers.get(event.pointerId)
    if (pointer && this.pointers.size > 1) this.pinch(pointer, sx, sy)
    else if (pointer) this.pan(pointer, sx, sy)
    if (pointerType === "mouse" && !this.isGesture) {
      this.game.pointAt(this.tileAt(sx, sy), false)
    }
  }

  pointerUp({ pointerId, clientX, clientY, pointerType }: PointerInput): void {
    if (!this.release(pointerId)) return
    const tile = this.tileAt(clientX, clientY)
    const { anchor, isPinned } = this.game
    const isSecondTap = isPinned && anchor?.x === tile.x && anchor.y === tile.y
    if (pointerType === "mouse" || isSecondTap) {
      this.game.pointAt(tile, false)
      this.game.deploy()
    } else {
      this.game.pointAt(tile, true)
    }
  }

  /** Forgets a pointer the browser took over, without tapping. */
  pointerCancel({ pointerId }: PointerInput): void {
    this.release(pointerId)
  }

  /** Zooms at the cursor; `deltaY` is the WheelEvent's (positive scrolls down, zooming out). */
  wheel(deltaY: number, sx: number, sy: number): void {
    this.zoomBy(Math.exp(-deltaY * WHEEL_ZOOM_RATE), sx, sy)
  }

  keyDown(key: string): void {
    const id = CLEANER_ORDER.find((each) => CLEANERS[each].hotkey === key)
    if (id) this.game.select(id)
    else if (key.toLowerCase() === "r") this.game.rotate()
    else if (key.toLowerCase() === "m") this.sound.settings.toggleMute()
    else if (key === "Escape") this.game.pointAt(null, false)
  }

  /**
   * Listens to pointer and wheel events on the map's canvas and keys on the
   * window. The first tap, click or key press anywhere also unlocks audio
   * (phones only allow that from a finished tap, so it listens to pointerup),
   * and audio pauses while the page is hidden.
   */
  bind(canvas: HTMLElement): void {
    canvas.addEventListener("pointerdown", (event) => {
      canvas.setPointerCapture(event.pointerId)
      this.pointerDown(event)
    })
    canvas.addEventListener("pointermove", (event) => this.pointerMove(event))
    canvas.addEventListener("pointerup", (event) => this.pointerUp(event))
    canvas.addEventListener("pointercancel", (event) =>
      this.pointerCancel(event),
    )
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault()
        this.wheel(event.deltaY, event.clientX, event.clientY)
      },
      { passive: false },
    )
    window.addEventListener("pointerup", () => void this.sound.unlock())
    window.addEventListener("keydown", (event) => {
      void this.sound.unlock()
      this.keyDown(event.key)
    })
    document.addEventListener("visibilitychange", () =>
      this.sound.setPaused(document.hidden),
    )
  }

  /** Drops a pointer; true when lifting it is a tap (it never panned or pinched). */
  private release(id: number): boolean {
    const isTap = this.pointers.delete(id) && !this.isGesture
    if (this.pointers.size === 0) this.isGesture = false
    return isTap
  }

  /** Pans with a lone pointer once it has moved past DRAG_THRESHOLD. */
  private pan(pointer: Point, sx: number, sy: number): void {
    const dx = sx - pointer.x
    const dy = sy - pointer.y
    if (!this.isGesture && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return
    this.isGesture = true
    this.game.camera.panBy(dx, dy)
    Object.assign(pointer, { x: sx, y: sy })
  }

  /**
   * Moves one of two (or more) fingers to (sx, sy): the map follows the
   * midpoint of the first two fingers and zooms by how much they spread.
   */
  private pinch(pointer: Point, sx: number, sy: number): void {
    const [first, second] = this.pointers.values()
    const before = fingerSpan(first, second)
    Object.assign(pointer, { x: sx, y: sy })
    const after = fingerSpan(first, second)
    this.game.camera.panBy(after.x - before.x, after.y - before.y)
    this.zoomBy(after.distance / before.distance, after.x, after.y)
  }

  /** Zooms by `factor` around screen point (sx, sy), within the zoom limits. */
  private zoomBy(factor: number, sx: number, sy: number): void {
    const { camera, fitZoom } = this.game
    const minZoom = fitZoom * MIN_ZOOM_SHARE
    const zoom = Math.min(MAX_ZOOM, Math.max(minZoom, camera.zoom * factor))
    camera.zoomAt(zoom / camera.zoom, sx, sy)
  }

  private tileAt(sx: number, sy: number): Point {
    return this.game.camera.screenToTile(sx, sy)
  }
}

/**
 * The midpoint between two fingers (x, y) and how far apart they are, at
 * least 1 px so a zoom factor never divides by zero.
 */
function fingerSpan(a: Point, b: Point) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
  }
}
