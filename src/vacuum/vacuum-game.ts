/**
 * Space Sweep's game object: holds the level's floor and wires it to the
 * views. `main.ts` only creates the Pixi Application and adds `view` to it.
 */
import { Container, Graphics } from "pixi.js"
import { Camera } from "../camera"
import type { FloorMap } from "./floor"
import { fitCameraToFloor, type Size } from "./view/camera-fit"
import { FloorView } from "./view/floor-view"

/** The game's name, shown in the page title. Rename the game here. */
export const GAME_TITLE = "Space Sweep"

/** Deep space purple behind everything. */
export const BACKGROUND_COLOR = 0x1b1430

/** One star per this many square px of screen. */
const PX_PER_STAR = 4000

/** A faint starfield in screen space (it doesn't move with the camera). */
function makeStarfield(screen: Size, random: () => number): Graphics {
  const stars = new Graphics()
  const count = Math.round((screen.width * screen.height) / PX_PER_STAR)
  for (let i = 0; i < count; i++) {
    const [x, y] = [random() * screen.width, random() * screen.height]
    const alpha = 0.2 + random() * 0.4
    stars.circle(x, y, 0.5 + random()).fill({ color: 0xf4e4c1, alpha })
  }
  return stars
}

export class VacuumGame {
  /** Add this to the Pixi stage. */
  readonly view = new Container()
  readonly camera = new Camera()
  readonly floorView: FloorView
  private stars = new Graphics()

  constructor(
    readonly floor: FloorMap,
    screen: Size,
    /** Values in [0, 1), like Math.random. Seed it for repeatable stars. */
    private readonly random: () => number = Math.random,
  ) {
    this.floorView = new FloorView(floor)
    this.camera.world.addChild(this.floorView.view)
    this.view.addChild(this.stars, this.camera.world)
    this.resize(screen.width, screen.height)
  }

  /** Redraws the stars for the new screen size and fits the level to it again. */
  resize(width: number, height: number): void {
    const screen = { width, height }
    this.stars.destroy()
    this.stars = makeStarfield(screen, this.random)
    this.view.addChildAt(this.stars, 0)
    fitCameraToFloor(this.camera, this.floor, screen)
  }
}
