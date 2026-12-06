import { Sprite, Text, Texture } from "pixi.js"
import { describe, expect, it, vi } from "vitest"
import {
  DESTROY_STRUCTURE,
  ROBOT_ARRIVE,
  TERRAFORM_SOUNDS,
} from "./constants/sounds"
import {
  BLOCKED_COLOR,
  CONSTRUCTION_COLOR,
  GOAL_COLOR,
  PLANNED_COLOR,
} from "./constants/color"
import { Game } from "./game"
import { gridToWorld, Point, tileToWorld } from "./iso"
import { BUILDABLE_TERRAIN, TileMap } from "./map"
import { Placeable } from "./entities/placeables/placeable"
import { Radar } from "./entities/placeables/radar"
import { REFINE_PERIOD } from "./entities/placeables/refinery"
import { ROBOT_KINDS } from "./entities/robot"
import { AudioSettings } from "./audioSettings"
import { SoundPlayer, sound as sharedSound } from "./sound"
import { dirtCloud, TERRAFORM_EFFECTS } from "./graphics/terraformEffects"
import { TERRAIN_EFFECTS } from "./graphics/tileEffects"
import { TERRAFORMABLE } from "./tools"
import {
  buildableTile,
  click,
  findBuilding,
  getScreenPos,
  newGame,
  strokeColors,
  VIEWPORT,
} from "./testing/gameFixtures"

function radarSpot(game: Game): Point {
  for (let y = 10; y < 22; y++) {
    for (let x = 10; x < 22; x++) {
      if (game.canBuild("radar", { x, y })) return { x, y }
    }
  }
  throw new Error("no radar spot")
}

describe("Game", () => {
  it("builds the world with the yellow robot centered on screen", () => {
    const game = newGame()
    const [
      ground,
      ore,
      effects,
      overlay,
      ring,
      tethers,
      objects,
      bars,
      labels,
      airEffects,
    ] = game.camera.world.children
    expect(ground.children).toHaveLength(32 * 32)
    expect(effects).toBe(game.tileEffects.view)
    expect(airEffects).toBe(game.tileEffects.airView)
    expect(overlay).toBe(game.highlights.overlay)
    expect(ring).toBe(game.highlights.selectionRing)
    expect(tethers).toBe(game.tethers.view)
    expect(objects).toBe(game.objects)
    expect(bars).toBe(game.progressBars.view)
    expect(ore).toBe(game.deposits)
    expect(labels).toBe(game.refineryLabels.view)
    expect(game.objects.sortableChildren).toBe(true)
    // 14 habitats + 2 robots.
    expect(game.objects.children).toHaveLength(16)
    expect(game.robots.map((r) => r.kind)).toEqual(ROBOT_KINDS)
    expect(game.robots.map((r) => r.pathStart)).toEqual([
      { x: 16, y: 16 },
      { x: 17, y: 16 },
    ])
    for (const r of game.robots) {
      expect(game.objects.children).toContain(r.sprite)
    }
    expect(game.selRobot).toBe(game.robots[0])
    expect(getScreenPos(game, 16, 16)).toEqual({ x: 400, y: 300 })
  })

  it("lays out the dashboard for the viewport and on resize", () => {
    const game = newGame()
    const bar = game.dashboard.tools
    expect(bar.view.y).toBe(VIEWPORT.height - bar.height - 16)
    game.resize(1000, 700)
    expect(bar.view.y).toBe(700 - bar.height - 16)
  })

  it("plays tile effects as time passes", () => {
    const game = newGame(() => 0.5)
    game.update(5)
    expect(game.tileEffects.active.length).toBeGreaterThan(0)
  })

  describe("prepared maps", () => {
    it("uses a given map and centers robots on it", () => {
      const map = new TileMap(7, 5)
      map.place("habitat", 0, 0)
      const game = new Game({ map, viewport: VIEWPORT })
      expect(game.map).toBe(map)
      // One habitat + 2 robots.
      expect(game.objects.children).toHaveLength(3)
      expect(game.robots.map((r) => r.tile)).toEqual([
        { x: 3, y: 2 },
        { x: 4, y: 2 },
      ])
      expect(getScreenPos(game, 3, 2)).toEqual({ x: 400, y: 300 })
    })

    it("places robots on given start tiles", () => {
      const game = new Game({
        map: new TileMap(6, 6),
        robotTiles: [
          { x: 1, y: 4 },
          { x: 5, y: 0 },
        ],
        viewport: VIEWPORT,
      })
      expect(game.robots.map((r) => r.tile)).toEqual([
        { x: 1, y: 4 },
        { x: 5, y: 0 },
      ])
    })

    it("moveRobot sends any robot along a path, if one exists", () => {
      const map = new TileMap(6, 6)
      map.place("habitat", 5, 5)
      const game = new Game({ map, viewport: VIEWPORT })
      const blue = game.robots[1]
      expect(game.moveRobot(blue, { x: 0, y: 0 })).toBe(true)
      expect(blue.goal).toEqual({ x: 0, y: 0 })
      expect(blue.isMoving).toBe(true)
      expect(game.moveRobot(blue, { x: 5, y: 5 })).toBe(false)
      expect(game.moveRobot(blue, { x: 9, y: 9 })).toBe(false)
      expect(blue.goal).toEqual({ x: 0, y: 0 })
    })
  })

  describe("building", () => {
    function findTerrain(game: Game, buildable: boolean): Point {
      const i = game.map.tiles.findIndex(
        (t) => !t.building && BUILDABLE_TERRAIN.has(t.terrain) === buildable,
      )
      return { x: i % game.map.width, y: Math.floor(i / game.map.width) }
    }

    /** Origin of a buildable 2×2 spot near the robot. */
    it("canBuild rejects buildings, bad terrain, and the robot's tiles", () => {
      const game = newGame()
      const open = buildableTile(game)
      expect(game.canBuild("habitat", open)).toBe(true)
      expect(game.canBuild("habitat", findBuilding(game))).toBe(false)
      expect(game.canBuild("habitat", findTerrain(game, false))).toBe(false)
      expect(game.canBuild("habitat", { x: -1, y: 0 })).toBe(false)
      expect(game.canBuild("habitat", { x: 16, y: 16 })).toBe(false)
      // Any footprint tile over the robot blocks a radar.
      expect(game.canBuild("radar", { x: 15, y: 15 })).toBe(false)

      // While moving, the tile the robot is heading into is reserved too.
      click(game, getScreenPos(game, open.x, open.y))
      game.update(0.01)
      expect(game.selRobot.pathStart).not.toEqual({ x: 16, y: 16 })
      expect(game.canBuild("habitat", game.selRobot.pathStart)).toBe(false)
    })

    it("won't build on the unselected robot either", () => {
      const game = newGame()
      expect(game.canBuild("habitat", game.robots[1].tile)).toBe(false)
    })

    it("build adds the building's sprite, once", () => {
      const game = newGame()
      const tile = buildableTile(game)
      const count = game.objects.children.length
      expect(game.build("habitat", tile)).toBe(true)
      expect(game.map.getTile(tile.x, tile.y).building?.type).toBe("habitat")
      expect(game.objects.children).toHaveLength(count + 1)

      // Can't build there again.
      expect(game.build("habitat", tile)).toBe(false)
      expect(game.objects.children).toHaveLength(count + 1)
    })

    it("re-plans the robot's route around a new building", () => {
      const game = newGame()
      const goal = { x: 22, y: 16 }
      click(game, getScreenPos(game, goal.x, goal.y))
      const setPath = vi.spyOn(game.selRobot, "setPath")
      const tile = buildableTile(game)
      expect(game.build("habitat", tile)).toBe(true)
      expect(setPath).toHaveBeenCalledOnce()
      game.update(10)
      expect(game.selRobot.pos).toEqual({ x: goal.x + 0.5, y: goal.y + 0.5 })
    })

    it("re-plans every robot's route around a new building", () => {
      const game = newGame()
      const [yellow, blue] = game.robots
      click(game, getScreenPos(game, 22, 16))
      game.input.keyDown("w")
      click(game, getScreenPos(game, 12, 16))
      const yellowPath = vi.spyOn(yellow, "setPath")
      const bluePath = vi.spyOn(blue, "setPath")
      game.build("habitat", { x: 20, y: 25 })
      expect(yellowPath).toHaveBeenCalledOnce()
      expect(bluePath).toHaveBeenCalledOnce()
    })

    it("stops the robot if its goal gets built on", () => {
      const game = newGame()
      const goal = buildableTile(game)
      click(game, getScreenPos(game, goal.x, goal.y))
      game.update(0.01)
      const next = game.selRobot.pathStart
      expect(game.build("habitat", goal)).toBe(true)
      expect(game.goalTile).toBeNull()
      game.update(10)
      expect(game.selRobot.pos).toEqual({ x: next.x + 0.5, y: next.y + 0.5 })
    })

    it("places a radar station across a 2×2 footprint", () => {
      const game = newGame()
      const origin = radarSpot(game)
      game.input.keyDown("b")
      game.input.keyDown("2")
      // Cursor on the corner shared by the footprint's four tiles.
      const corner = gridToWorld(origin.x + 1, origin.y + 1)
      const p = game.camera.worldToScreen(corner.x, corner.y)
      game.input.pointerMove(p.x + 0.5, p.y)
      click(game, { x: p.x + 0.5, y: p.y })
      const radar = game.map.getTile(origin.x, origin.y).building!
      expect(radar).toBeInstanceOf(Radar)
      expect(radar).toMatchObject({ ...origin, state: "planned" })
      for (const t of radar.footprint) {
        expect(game.map.getTile(t.x, t.y).building).toBe(radar)
      }
      // The robot heads over; overlapping it shows all four tiles blocked.
      expect(strokeColors(game, 0)).toEqual([
        GOAL_COLOR,
        ...Array(4).fill(BLOCKED_COLOR),
      ])
    })
  })

  describe("tools", () => {
    /** Nearest tile to the center that terraforming would change. */
    function roughTile(game: Game): Point {
      let best: Point | null = null
      let bestDist = Infinity
      game.map.tiles.forEach((t, i) => {
        if (t.building || !TERRAFORMABLE.has(t.terrain)) return
        const p = { x: i % 32, y: Math.floor(i / 32) }
        const d = Math.hypot(p.x - 16, p.y - 16)
        if (d < bestDist) [best, bestDist] = [p, d]
      })
      return best!
    }

    function groundSprite(game: Game, t: Point): Sprite {
      return game.ground.children[t.y * 32 + t.x] as Sprite
    }

    it("a robot terraforms the tile it stops on", () => {
      const game = newGame()
      const tile = roughTile(game)
      game.input.keyDown("t")
      click(game, getScreenPos(game, tile.x, tile.y))
      game.update(10)
      expect(game.selRobot.tile).toEqual(tile)
      expect(game.map.getTile(tile.x, tile.y).terrain).toBe("regolith")
      const sprite = groundSprite(game, tile)
      expect(sprite.label).toBe("regolith")
      expect(sprite.texture).toBe(Texture.from("regolith"))
      // With a puff of dust.
      expect(game.tileEffects.active.map((e) => e.tile)).toContainEqual(tile)
    })

    it("does nothing without a tool, or for a robot that never moved", () => {
      const game = newGame()
      const tile = roughTile(game)
      const terrain = game.map.getTile(tile.x, tile.y).terrain
      click(game, getScreenPos(game, tile.x, tile.y))
      game.update(10)
      expect(game.map.getTile(tile.x, tile.y).terrain).toBe(terrain)

      const useTool = vi.spyOn(game, "useTool")
      game.input.keyDown("t")
      game.update(1)
      expect(useTool).not.toHaveBeenCalled()
    })

    it("plays a different effect for each terrain it clears", () => {
      const game = newGame()
      const play = vi.spyOn(game.tileEffects, "play")
      for (const terrain of ["crater", "rocky", "ice"] as const) {
        game.map.getTile(3, 3).terrain = terrain
        game.terraform({ x: 3, y: 3 })
        expect(play).toHaveBeenLastCalledWith(
          { x: 3, y: 3 },
          TERRAFORM_EFFECTS[terrain],
        )
      }
    })

    it("terraform only changes rough terrain", () => {
      const game = newGame()
      const t = game.map.getTile(16, 16)
      expect(t.terrain).toBe("regolith")
      expect(game.useTool("terraform", { x: 16, y: 16 })).toBe(false)
    })

    it("terraform leaves tiles under a building alone", () => {
      const game = newGame()
      const tile = findBuilding(game)
      game.map.getTile(tile.x, tile.y).terrain = "rocky"
      expect(game.terraform(tile)).toBe(false)
      expect(game.map.getTile(tile.x, tile.y).terrain).toBe("rocky")
    })

    it("terraforming stops the tile's effects and recenters it", () => {
      const game = newGame(() => 0.5)
      const tile = roughTile(game)
      game.map.getTile(tile.x, tile.y).terrain = "ice"
      game.tileEffects.play(tile, TERRAIN_EFFECTS.ice!.create)
      const [shake] = game.tileEffects.active
      shake.animate(0) // shaken a pixel off-center
      const sprite = groundSprite(game, tile)
      expect(sprite.x).not.toBe(tileToWorld(tile.x, tile.y).x)

      expect(game.terraform(tile)).toBe(true)
      expect(game.tileEffects.active).not.toContain(shake)
      expect(sprite.x).toBe(tileToWorld(tile.x, tile.y).x)
      expect(sprite.y).toBe(tileToWorld(tile.x, tile.y).y)
    })
  })

  describe("orders", () => {
    /** Tick like the game loop for a while. */
    function run(game: Game, seconds: number): void {
      for (let t = 0; t < seconds; t += 0.05) game.update(0.05)
    }

    it("a move replaces a lone move", () => {
      const game = newGame()
      const robot = game.selRobot
      expect(game.moveRobot(robot, { x: 22, y: 16 })).toBe(true)
      expect(game.moveRobot(robot, { x: 12, y: 16 })).toBe(true)
      expect(robot.orders).toEqual([{ tile: { x: 12, y: 16 }, tool: null }])
      expect(game.goalTile).toEqual({ x: 12, y: 16 })
    })

    it("an unreachable move leaves the current one alone", () => {
      const game = newGame()
      const robot = game.selRobot
      game.moveRobot(robot, { x: 22, y: 16 })
      expect(game.moveRobot(robot, findBuilding(game))).toBe(false)
      expect(robot.orders).toEqual([{ tile: { x: 22, y: 16 }, tool: null }])
    })

    it("a move waits its turn behind work", () => {
      const game = newGame()
      const robot = game.selRobot
      const target = findBuilding(game)
      game.input.keyDown("x")
      game.moveRobot(robot, target)
      game.moveRobot(robot, { x: 20, y: 16 })
      expect(robot.orders.map((o) => o.tool)).toEqual(["destroy", null])
      run(game, 30)
      expect(game.map.getTile(target.x, target.y).building).toBeNull()
      expect(robot.tile).toEqual({ x: 20, y: 16 })
      expect(robot.orders).toEqual([])
    })

    it("moves queue up behind more than one order", () => {
      const game = newGame()
      const robot = game.selRobot
      game.input.keyDown("x")
      game.moveRobot(robot, findBuilding(game))
      game.moveRobot(robot, { x: 20, y: 16 })
      game.moveRobot(robot, { x: 12, y: 16 })
      expect(robot.orders.map((o) => o.tile)).toEqual([
        findBuilding(game),
        { x: 20, y: 16 },
        { x: 12, y: 16 },
      ])
    })

    it("builds each plan in turn", () => {
      const game = newGame()
      game.input.keyDown("b")
      const first = buildableTile(game)
      game.build("habitat", first)
      const second = buildableTile(game)
      game.build("habitat", second)
      const [a, b] = [first, second].map(
        (t) => game.map.getTile(t.x, t.y).building!,
      )
      expect(game.selRobot.orders).toHaveLength(2)
      run(game, 3)
      expect(a.state).not.toBe("planned")
      run(game, 10)
      expect(b.state).not.toBe("planned")
    })

    it("skips orders that no longer need doing or can't be reached", () => {
      const game = newGame()
      const robot = game.selRobot
      game.input.keyDown("b")
      const plan = buildableTile(game)
      game.build("habitat", plan)
      game.input.keyDown("x")
      const doomed = findBuilding(game)
      game.moveRobot(robot, doomed) // queued: destroy
      game.selRobot.tool = null
      game.moveRobot(robot, doomed) // queued: a move onto a building
      game.moveRobot(robot, { x: 20, y: 16 })
      game.destroy(doomed) // nothing left for the destroy order
      run(game, 30)
      expect(robot.tile).toEqual({ x: 20, y: 16 })
      expect(robot.orders).toEqual([])
    })

    it("moves on to the next order when building cuts the current one off", () => {
      const game = newGame()
      const robot = game.selRobot
      game.input.keyDown("x")
      const doomed = findBuilding(game)
      game.moveRobot(robot, doomed)
      game.moveRobot(robot, { x: 20, y: 16 })
      // Wall the target in, so the destroy order can't be reached.
      robot.tool = null
      const building = game.map.getTile(doomed.x, doomed.y).building!
      for (const d of game.map.doorsOf(building)) {
        game.map.place("habitat", d.x, d.y)
      }
      game.build("habitat", { x: 25, y: 25 })
      expect(robot.orders).toEqual([{ tile: { x: 20, y: 16 }, tool: null }])
      expect(game.goalTile).toEqual({ x: 20, y: 16 })
    })
  })

  describe("construction", () => {
    /** A game whose robot has the build tool and the habitat chosen. */
    function planning() {
      const game = newGame()
      game.input.keyDown("b")
      game.input.keyDown("1")
      return game
    }

    /** Tick like the game loop until the robot gets the site started. */
    function untilStarted(game: Game, plan: Placeable): void {
      for (let i = 0; i < 1000 && plan.state === "planned"; i++) {
        game.update(0.05)
      }
    }

    function spriteOf(game: Game, tile: Point): Sprite {
      const { x, y } = tileToWorld(tile.x, tile.y)
      return game.objects.children.find(
        (c) => c.label === "habitat" && c.x === x && c.y === y,
      ) as Sprite
    }

    it("a plan waits, greyed out, for a robot to start it", () => {
      const game = planning()
      const tile = buildableTile(game)
      game.selRobot.tool = null // nobody coming
      expect(game.build("habitat", tile)).toBe(true)
      const plan = game.map.getTile(tile.x, tile.y).building!
      game.update(30)
      expect(plan.state).toBe("planned")
      expect(spriteOf(game, tile).tint).toBe(PLANNED_COLOR)
    })

    it("the robot walks over, then the site builds for its duration", () => {
      const game = planning()
      const tile = buildableTile(game)
      click(game, getScreenPos(game, tile.x, tile.y))
      const plan = game.map.getTile(tile.x, tile.y).building!
      expect(game.map.doorsOf(plan)).toContainEqual(game.goalTile)
      game.update(0.01)
      expect(plan.state).toBe("planned")

      untilStarted(game, plan)
      expect(game.map.doorsOf(plan)).toContainEqual(game.selRobot.tile)
      expect(plan.state).toBe("building")
      expect(spriteOf(game, tile).tint).toBe(CONSTRUCTION_COLOR)

      const rect = vi.spyOn(game.progressBars.view, "rect")
      game.update(plan.duration / 2)
      expect(plan.progress).toBeGreaterThan(0.4)
      expect(rect).toHaveBeenCalled() // a bar over the site
      rect.mockClear()
      game.update(plan.duration)
      expect(plan.state).toBe("complete")
      expect(rect).not.toHaveBeenCalled() // gone once it's done
      expect(spriteOf(game, tile).tint).toBe(0xffffff)
    })

    it("a robot with the build tool can be sent back to a waiting plan", () => {
      const game = planning()
      const tile = buildableTile(game)
      game.selRobot.tool = null
      game.build("habitat", tile)
      game.selRobot.tool = "build"
      expect(game.moveRobot(game.selRobot, tile)).toBe(true)
      const plan = game.map.getTile(tile.x, tile.y).building!
      untilStarted(game, plan)
      expect(game.map.doorsOf(plan)).toContainEqual(game.selRobot.tile)
      expect(plan.state).toBe("building")
    })

    it("the build tool doesn't send robots to finished structures", () => {
      const game = planning()
      expect(game.moveRobot(game.selRobot, findBuilding(game))).toBe(false)
    })
  })

  describe("refining", () => {
    it("a finished refinery fills the counter with what's under it", () => {
      const game = newGame()
      const origin = radarSpot(game)
      game.build("refinery", origin)
      const refinery = game.map.getTile(origin.x, origin.y).building!
      for (const t of refinery.footprint) {
        game.map.getTile(t.x, t.y).resources = { ironOre: 2, waterIce: 1 }
      }
      game.update(0.01)
      const label = game.refineryLabels.view.children[0] as Text
      expect(label.text).toBe("ORE 8/5s\nICE 4/5s")
      refinery.state = "complete"
      game.update(REFINE_PERIOD)
      expect(game.economy.stock).toEqual({ ironOre: 8, waterIce: 4 })
      const [, ore, ice] = game.dashboard.resources.view.children as Text[]
      expect([ore.text, ice.text]).toEqual(["IRON ORE 8", "WATER ICE 4"])
    })
  })

  describe("destroy", () => {
    it("a robot walks up beside a structure and knocks it down", () => {
      const game = newGame()
      const target = findBuilding(game)
      const building = game.map.getTile(target.x, target.y).building!
      const sprites = game.objects.children.length
      const play = vi.spyOn(game.tileEffects, "play")
      game.input.keyDown("x")
      click(game, getScreenPos(game, target.x, target.y))
      expect(game.map.doorsOf(building)).toContainEqual(game.goalTile)
      game.update(30)
      expect(game.map.doorsOf(building)).toContainEqual(game.selRobot.tile)
      expect(game.map.getTile(target.x, target.y).building).toBeNull()
      expect(game.map.buildings).not.toContain(building)
      expect(game.objects.children).toHaveLength(sprites - 1)
      expect(play).toHaveBeenCalledWith(target, dirtCloud)
      expect(game.selRobot.orders).toEqual([])
    })

    it("only walks to a structure with the destroy tool", () => {
      const game = newGame()
      const target = findBuilding(game)
      game.input.keyDown("t")
      expect(game.moveRobot(game.selRobot, target)).toBe(false)
      expect(game.selRobot.isMoving).toBe(false)
    })

    it("does nothing where there is no structure", () => {
      const game = newGame()
      expect(game.useTool("destroy", { x: 16, y: 16 })).toBe(false)
    })

    it("the build tool only starts plans", () => {
      const game = newGame()
      const target = findBuilding(game)
      expect(game.useTool("build", target)).toBe(false)
      expect(game.useTool("build", { x: 16, y: 16 })).toBe(false)
    })

    it("takes a radar station's crew and ropes with it", () => {
      const game = newGame(() => 0.5)
      const origin = radarSpot(game)
      game.build("radar", origin)
      game.map.getTile(origin.x, origin.y).building!.state = "complete"
      game.update(0.01)
      expect(game.crew.spacemen).toHaveLength(1)
      expect(game.tethers.all).toHaveLength(1)
      expect(game.destroy(origin)).toBe(true)
      expect(game.crew.spacemen).toEqual([])
      expect(game.tethers.all).toEqual([])
      game.update(10)
      expect(game.crew.spacemen).toEqual([])
    })
  })

  describe("sound", () => {
    function withSound() {
      const sound = new SoundPlayer(undefined, new AudioSettings(null))
      const play = vi.spyOn(sound, "playSound")
      const game = new Game({
        mapSize: 32,
        seed: 1337,
        viewport: VIEWPORT,
        sound,
      })
      return { game, play }
    }

    it("uses the shared player by default", () => {
      expect(newGame().sound).toBe(sharedSound)
    })

    it("rumbles when a structure comes down", () => {
      const { game, play } = withSound()
      game.destroy(findBuilding(game))
      expect(play).toHaveBeenCalledExactlyOnceWith(DESTROY_STRUCTURE)
    })

    it("chimes when a robot arrives, not while it walks or idles", () => {
      const { game, play } = withSound()
      click(game, getScreenPos(game, 20, 16))
      game.update(0.1)
      expect(play).not.toHaveBeenCalled()
      game.update(10)
      expect(play).toHaveBeenCalledExactlyOnceWith(ROBOT_ARRIVE)
      game.update(1)
      expect(play).toHaveBeenCalledOnce()
    })

    it("plays each terrain's terraform sound", () => {
      const { game, play } = withSound()
      for (const terrain of ["crater", "rocky", "ice"] as const) {
        game.map.getTile(3, 3).terrain = terrain
        game.terraform({ x: 3, y: 3 })
        expect(play).toHaveBeenLastCalledWith(TERRAFORM_SOUNDS[terrain])
      }
    })
  })
})
