import type { Camera } from "../../camera"
import { gridToWorld } from "../../iso"

/** Screen space kept free around the level, in px. */
const MARGIN = 16
/** World px above the top tile kept in view, so obstacles and robots there aren't cut off. */
const HEADROOM = 40
/** Don't blow small levels up past this (art is rasterized at 2×). */
const MAX_FIT_ZOOM = 2

/** Width and height in px. */
export type Size = { width: number; height: number }

/**
 * Zooms and centers the camera so a level of `floor.width` × `floor.height`
 * tiles fills the screen. The level's diamond spans from grid (0, height) on
 * the left to (width, 0) on the right, and from (0, 0) at the top to
 * (width, height) at the bottom.
 */
export function fitCameraToFloor(
  camera: Camera,
  floor: Size,
  screen: Size,
): void {
  const left = gridToWorld(0, floor.height).x
  const right = gridToWorld(floor.width, 0).x
  const top = gridToWorld(0, 0).y - HEADROOM
  const bottom = gridToWorld(floor.width, floor.height).y
  const zoom = Math.min(
    (screen.width - 2 * MARGIN) / (right - left),
    (screen.height - 2 * MARGIN) / (bottom - top),
    MAX_FIT_ZOOM,
  )
  camera.world.scale.set(zoom)
  camera.lookAt(
    (left + right) / 2,
    (top + bottom) / 2,
    screen.width / 2,
    screen.height / 2,
  )
}
