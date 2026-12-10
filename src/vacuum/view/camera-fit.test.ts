import { describe, expect, it } from "vitest"
import { Camera } from "../../camera"
import { gridToWorld, TILE_WIDTH } from "../../iso"
import { fitCameraToFloor } from "./camera-fit"

/** Screen positions of the level's four outer corners: top, right, bottom, left. */
function cornersOnScreen(camera: Camera, width: number, height: number) {
  return [
    gridToWorld(0, 0),
    gridToWorld(width, 0),
    gridToWorld(width, height),
    gridToWorld(0, height),
  ].map((corner) => camera.worldToScreen(corner.x, corner.y))
}

describe("fitCameraToFloor", () => {
  it("fits and centers a 9×6 level on a desktop screen", () => {
    const camera = new Camera()
    const screen = { width: 1280, height: 600 }
    fitCameraToFloor(camera, { width: 9, height: 6 }, screen)
    const [top, right, bottom, left] = cornersOnScreen(camera, 9, 6)
    expect(left.x).toBeGreaterThanOrEqual(0)
    expect(right.x).toBeLessThanOrEqual(screen.width)
    expect(top.y).toBeGreaterThan(0)
    expect(bottom.y).toBeLessThanOrEqual(screen.height)
    expect((left.x + right.x) / 2).toBeCloseTo(screen.width / 2)
    expect(bottom.y - top.y).toBeGreaterThan(screen.height * 0.75)
  })

  it.each([
    { width: 9, height: 6 },
    { width: 9, height: 9 },
  ])(
    "lets a $width×$height level hang a little off a portrait phone for bigger tiles",
    (level) => {
      const camera = new Camera()
      const screen = { width: 390, height: 700 }
      const zoom = fitCameraToFloor(camera, level, screen)
      const [top, right, bottom, left] = cornersOnScreen(
        camera,
        level.width,
        level.height,
      )
      expect(zoom).toBe(camera.zoom)
      expect(TILE_WIDTH * zoom).toBeGreaterThanOrEqual(48)
      expect(right.x - left.x).toBeGreaterThan(screen.width)
      expect(left.x).toBeGreaterThan(-screen.width * 0.15)
      expect((left.x + right.x) / 2).toBeCloseTo(screen.width / 2)
      expect(top.y).toBeGreaterThan(0)
      expect(bottom.y).toBeLessThanOrEqual(screen.height)
    },
  )

  it("doesn't blow a small level up past 2×", () => {
    const camera = new Camera()
    fitCameraToFloor(
      camera,
      { width: 2, height: 2 },
      { width: 1280, height: 800 },
    )
    expect(camera.zoom).toBe(2)
  })
})
