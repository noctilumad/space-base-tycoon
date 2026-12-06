import { Container, Sprite, Texture } from "pixi.js"
import { BuildingType } from "./graphics/assets"
import { Camera } from "./camera"
import {
  DESTROY_STRUCTURE,
  ROBOT_ARRIVE,
  TERRAFORM_SOUNDS,
} from "./constants/sounds"
import { Crew } from "./crew"
import { Economy } from "./economy"
import { createPlaceable } from "./entities/placeables/buildings"
import { Placeable } from "./entities/placeables/placeable"
import { Radar } from "./entities/placeables/radar"
import { Point, tileToWorld } from "./iso"
import { generateMap, TileMap } from "./map"
import { findPath, findPathToAny } from "./pathfinding"
import { Order, Robot, ROBOT_KINDS } from "./entities/robot"
import { SoundPlayer, sound as sharedSound } from "./sound"
import { Highlights } from "./graphics/highlights"
import { buildDeposits } from "./graphics/deposits"
import { ProgressBars } from "./graphics/progressBars"
import { RefineryLabels } from "./graphics/refineryLabels"
import { InputController } from "./input"
import { Tethers } from "./tether/tethers"
import { BuildingView } from "./graphics/buildingView"
import { buildGround } from "./graphics/sceneBuilders"
import { dirtCloud, TERRAFORM_EFFECTS } from "./graphics/terraformEffects"
import { TileEffects } from "./graphics/tileEffects"
import { TerraformableTerrain, TERRAFORMABLE, ToolType } from "./tools"
import { Dashboard } from "./ui/dashboard"

/** Either generate a square map, or use one already prepared. */
export type MapSource = { mapSize: number; seed: number } | { map: TileMap }

export type GameOptions = MapSource & {
  /**
   * Start tile for each robot, in ROBOT_KINDS order. Defaults to side by
   * side at the map's center, which generated maps keep clear.
   */
  robotTiles?: Point[]
  /** Viewport size in screen pixels, used to center the camera. */
  viewport: { width: number; height: number }
  /** Source of randomness for crew behavior; injectable for tests. */
  random?: () => number
  /** Plays sound effects; defaults to the shared player. */
  sound?: SoundPlayer
}

/** The given map, or a generated one with its center kept clear for robots. */
function resolveMap(source: MapSource): TileMap {
  if ("map" in source) return source.map
  const { mapSize, seed } = source
  const center = Math.floor(mapSize / 2)
  return generateMap(mapSize, mapSize, seed, { x: center, y: center })
}

/** The scene and its rules, independent of the Pixi Application. */
export class Game {
  readonly map: TileMap
  readonly camera = new Camera()
  /** Player robots, in ROBOT_KINDS order. */
  readonly robots: Robot[]
  /** One sprite per tile, row-major as built by buildGround. */
  readonly ground: Container
  /** Resource deposits marked on the ground, so they can be found. */
  readonly deposits: Container
  /** Ambient terrain animations, drawn just above the ground. */
  readonly tileEffects: TileEffects
  /** Buildings and units, depth-sorted. */
  readonly objects = new Container()
  /** Screen-space HUD; add `dashboard.view` above the camera world. */
  readonly dashboard = new Dashboard()
  /** Crew out roaming around radar stations. */
  readonly crew: Crew
  /** Ropes from radar stations to roaming crew. */
  readonly tethers: Tethers
  readonly highlights = new Highlights(this)
  /** Bars over buildings under construction, drawn above the objects. */
  readonly progressBars = new ProgressBars()
  /** The resources the colony has gathered. */
  readonly economy: Economy
  /** How much ore each refinery works, under it. */
  readonly refineryLabels: RefineryLabels
  readonly input = new InputController(this)
  readonly sound: SoundPlayer
  /** Each building's view in `objects`, so it can be animated and removed. */
  private readonly buildingViews = new Map<Placeable, BuildingView>()

  constructor(options: GameOptions) {
    const { viewport, random = Math.random, sound = sharedSound } = options
    this.sound = sound
    this.map = resolveMap(options)
    const center = {
      x: Math.floor(this.map.width / 2),
      y: Math.floor(this.map.height / 2),
    }
    this.ground = buildGround(this.map)
    this.deposits = buildDeposits(this.map)
    this.economy = new Economy(this.map)
    this.refineryLabels = new RefineryLabels(this.map)
    this.tileEffects = new TileEffects(this.map, this.ground, random)
    this.crew = new Crew(this.map, this.objects, random, sound)
    this.tethers = new Tethers(this.map)

    this.objects.sortableChildren = true
    this.camera.world.addChild(
      this.ground,
      this.deposits,
      this.tileEffects.view,
      this.highlights.overlay,
      this.highlights.selectionRing,
      this.tethers.view,
      this.objects,
      this.progressBars.view,
      this.refineryLabels.view,
      this.tileEffects.airView,
    )
    for (const building of this.map.buildings) this.addBuildingView(building)

    this.robots = ROBOT_KINDS.map((kind, i) => {
      const tile = options.robotTiles?.[i] ?? { x: center.x + i, y: center.y }
      return new Robot(tile.x, tile.y, kind)
    })
    for (const r of this.robots) {
      this.objects.addChild(r.sprite)
    }

    const start = tileToWorld(center.x, center.y)
    this.camera.lookAt(
      start.x,
      start.y,
      viewport.width / 2,
      viewport.height / 2,
    )
    this.resize(viewport.width, viewport.height)
  }

  /** The robot the player is currently controlling. */
  get selRobot(): Robot {
    return this.robots[this.dashboard.selectedRobot]
  }

  /** Where the selected robot is headed, if anywhere. */
  get goalTile(): Point | null {
    return this.selRobot.goal
  }

  /** Re-layout screen-space UI after the viewport changes size. */
  resize(width: number, height: number): void {
    this.dashboard.layout(width, height)
  }

  /** Whether a building could be placed with its origin at a tile now. */
  canBuild(type: BuildingType, origin: Point): boolean {
    if (!this.map.canPlace(type, origin.x, origin.y)) return false
    // Don't build on top of anyone, or where they're about to step.
    const occupied = [...this.robots, ...this.crew.spacemen].flatMap((w) => [
      w.tile,
      w.pathStart,
    ])
    const { footprint } = createPlaceable(type, origin.x, origin.y)
    return !footprint.some((t) =>
      occupied.some((o) => o.x === t.x && o.y === t.y),
    )
  }

  /**
   * Plan a building if the footprint allows it, and send the selected
   * robot to start work if it has the build tool; returns whether it did.
   * A plan holds its footprint like a finished building.
   */
  build(type: BuildingType, origin: Point): boolean {
    if (!this.canBuild(type, origin)) return false
    const building = this.map.place(type, origin.x, origin.y)
    building.state = "planned"
    this.addBuildingView(building)
    // The new building may sit on a robot's route; re-plan around it.
    for (const robot of this.robots) this.replan(robot)
    this.crew.rerouteBlocked()
    this.moveRobot(this.selRobot, origin)
    return true
  }

  /**
   * Order a robot to a tile, using its tool there if that would do
   * anything; otherwise it's a plain move. Orders queue up behind each
   * other, except that a move replaces a lone move. Returns whether the
   * order was taken: one starting now must be reachable, while one that
   * waits is checked when its turn comes.
   */
  moveRobot(robot: Robot, tile: Point): boolean {
    if (!this.map.isInBounds(tile.x, tile.y)) return false
    const tool = this.worksAt(robot.tool, tile) ? robot.tool : null
    const order: Order = { tile, tool }
    if (!robot.startsNow(order)) {
      robot.orders.push(order)
      return true
    }
    if (!this.begin(robot, order)) return false
    robot.orders.splice(0, robot.orders.length, order)
    return true
  }

  /** Whether a tool would do anything at a tile right now. */
  private worksAt(tool: ToolType | null, tile: Point): boolean {
    const t = this.map.getTile(tile.x, tile.y)
    switch (tool) {
      case "build":
        return t.building?.state === "planned"
      case "terraform":
        return !t.building && TERRAFORMABLE.has(t.terrain)
      case "destroy":
        return t.building !== null
      default:
        return false
    }
  }

  /**
   * Route a robot for an order: to the tile, or beside the structure its
   * tool works on. Returns false, leaving the robot be, if the work no
   * longer needs doing or it can't get there.
   */
  private begin(robot: Robot, order: Order): boolean {
    const { tile, tool } = order
    if (tool && !this.worksAt(tool, tile)) return false
    const target = this.map.getTile(tile.x, tile.y).building
    const path =
      target && tool
        ? findPathToAny(this.map, robot.pathStart, this.map.doorsOf(target))
        : findPath(this.map, robot.pathStart, tile)
    if (!path) return false
    robot.setPath(path)
    robot.goal = path[path.length - 1]
    return true
  }

  /** Start the first order that can still be carried out, dropping the rest. */
  private startNext(robot: Robot): void {
    while (robot.orders.length > 0 && !this.begin(robot, robot.orders[0])) {
      robot.orders.shift()
    }
  }

  /**
   * Re-route a robot's current order after the map changed. If it can no
   * longer be done, move on to the next, or stop at the next tile.
   */
  private replan(robot: Robot): void {
    if (robot.orders.length === 0) return
    if (this.begin(robot, robot.orders[0])) return
    robot.orders.shift()
    this.startNext(robot)
    if (robot.orders.length > 0) return
    robot.setPath([robot.pathStart])
    robot.goal = null
  }

  /** Apply a tool to a tile; returns whether it changed anything. */
  useTool(tool: ToolType, tile: Point): boolean {
    switch (tool) {
      case "build":
        return (
          this.map.getTile(tile.x, tile.y).building?.startBuilding() ?? false
        )
      case "terraform":
        return this.terraform(tile)
      case "destroy":
        return this.destroy(tile)
    }
  }

  /**
   * Flatten ice, rocks or a crater into plain regolith, with an effect
   * for how it's done: nitrogen freezes ice, a laser melts rock, and
   * craters get filled in a cloud of dirt.
   */
  terraform(tile: Point): boolean {
    const t = this.map.getTile(tile.x, tile.y)
    if (t.building || !TERRAFORMABLE.has(t.terrain)) return false
    const was = t.terrain as TerraformableTerrain
    t.terrain = "regolith"
    this.tileEffects.forgetTile(tile)
    const sprite = this.ground.children[
      tile.y * this.map.width + tile.x
    ] as Sprite
    sprite.texture = Texture.from("regolith")
    sprite.label = "regolith"
    // A cancelled ice shake may have left it off-center.
    const w = tileToWorld(tile.x, tile.y)
    sprite.position.set(w.x, w.y)
    this.tileEffects.play(tile, TERRAFORM_EFFECTS[was])
    this.sound.playSound(TERRAFORM_SOUNDS[was])
    return true
  }

  /**
   * Knock down the structure covering a tile in a cloud of dust. A radar
   * station's crew go with it, ropes and all.
   */
  destroy(tile: Point): boolean {
    const building = this.map.getTile(tile.x, tile.y).building
    if (!building) return false
    this.map.remove(building)
    this.buildingViews.get(building)!.view.destroy({ children: true })
    this.buildingViews.delete(building)
    if (building instanceof Radar) {
      this.crew.disband(building)
      this.tethers.drop(building)
    }
    for (const t of building.footprint) this.tileEffects.play(t, dirtCloud)
    this.sound.playSound(DESTROY_STRUCTURE)
    return true
  }

  update(deltaSeconds: number): void {
    // First, so effects robots trigger below get a frame before aging.
    this.tileEffects.update(deltaSeconds)
    for (const robot of this.robots) this.updateRobot(robot, deltaSeconds)
    this.crew.update(deltaSeconds)
    this.tethers.update(this.crew.spacemen, deltaSeconds)
    this.updateConstruction(deltaSeconds)
    this.economy.update(deltaSeconds)
    this.dashboard.resources.update(this.economy.stock)
    this.refineryLabels.update()
    this.highlights.update()
  }

  /**
   * Move a robot; on arrival, chime, carry out its order, and start on
   * the next one.
   */
  private updateRobot(robot: Robot, deltaSeconds: number): void {
    const wasMoving = robot.isMoving
    robot.update(deltaSeconds)
    if (robot.isMoving) return
    robot.goal = null
    if (!wasMoving) return
    this.sound.playSound(ROBOT_ARRIVE)
    const order = robot.orders.shift()
    if (order?.tool) this.useTool(order.tool, order.tile)
    this.startNext(robot)
  }

  /** Advance building sites; show each structure's state and animate it. */
  private updateConstruction(deltaSeconds: number): void {
    for (const [building, view] of this.buildingViews) {
      building.construct(deltaSeconds)
      view.showConstruction()
      view.update(deltaSeconds)
    }
    this.progressBars.update(this.map.buildings)
  }

  private addBuildingView(building: Placeable): void {
    const view = new BuildingView(building)
    this.buildingViews.set(building, view)
    this.objects.addChild(view.view)
  }
}
