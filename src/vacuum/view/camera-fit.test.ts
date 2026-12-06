import { describe, expect, it } from "vitest"
import { Camera } from "../../camera"
import { gridToWorld } from "../../iso"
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
  it.each([
    { name: "desktop", width: 1280, height: 800 },
    { name: "phone", width: 390, height: 844 },
  ])("fits and centers a 9×6 level on a $name screen", (screen) => {
    const camera = new Camera()
    fitCameraToFloor(camera, { width: 9, height: 6 }, screen)
    const [top, right, bottom, left] = cornersOnScreen(camera, 9, 6)
    expect(left.x).toBeGreaterThanOrEqual(0)
    expect(right.x).toBeLessThanOrEqual(screen.width)
    expect(top.y).toBeGreaterThan(0)
    expect(bottom.y).toBeLessThanOrEqual(screen.height)
    expect((left.x + right.x) / 2).toBeCloseTo(screen.width / 2)
    expect(right.x - left.x).toBeGreaterThan(screen.width * 0.6)
  })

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
