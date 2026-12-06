import { Container, Graphics, Sprite } from "pixi.js"
import { describe, expect, it, vi } from "vitest"
import { ICE_VARIANTS } from "./assets"
import {
  buildBuildings,
  buildGround,
  drawTileOutline,
  footprintOrigin,
  groundAsset,
} from "./sceneBuilders"
import { BuildingView } from "./buildingView"
import { gridToZIndex, tileCornersWorld, tileToWorld } from "../iso"
import { TileMap } from "../map"

describe("scene builders", () => {
  it("buildGround makes one positioned sprite per tile", () => {
    const map = new TileMap(3, 2)
    const ground = buildGround(map)
    expect(ground.children).toHaveLength(6)
    const last = ground.children[5]
    expect(last.position.x).toBe(tileToWorld(2, 1).x)
    expect(last.position.y).toBe(tileToWorld(2, 1).y)
  })

  it("gives each ice tile a fixed crack pattern from its position", () => {
    const map = new TileMap(16, 16)
    for (const t of map.tiles) t.terrain = "ice"
    const looks = map.tiles.map((_, i) => groundAsset(map, i % 16, i >> 4))
    expect(new Set(looks)).toEqual(new Set(ICE_VARIANTS))
    expect(groundAsset(map, 3, 5)).toBe(groundAsset(map, 3, 5))
    map.getTile(3, 5).terrain = "rocky"
    expect(groundAsset(map, 3, 5)).toBe("rocky")
    expect((buildGround(map).children[5 * 16 + 3] as Sprite).label).toBe(
      "rocky",
    )
  })

  it("buildBuildings adds depth-sorted sprites only where buildings are", () => {
    const map = new TileMap(3, 3)
    map.place("habitat", 2, 1)
    const into = new Container()
    const views = buildBuildings(map, into)
    expect(views).toHaveLength(1)
    expect(views[0]).toBeInstanceOf(BuildingView)
    expect(into.children).toEqual([views[0].view])
    const sprite = into.children[0]
    expect(sprite.position.x).toBe(tileToWorld(2, 1).x)
    expect(sprite.zIndex).toBe(gridToZIndex(2.5, 1.5))
  })

  it("footprintOrigin centers the footprint on the cursor", () => {
    expect(footprintOrigin("habitat", { x: 3.9, y: 4.1 })).toEqual({
      x: 3,
      y: 4,
    })
    // 2×2: the nearest tile corner becomes the footprint's center.
    expect(footprintOrigin("radar", { x: 3.9, y: 4.1 })).toEqual({
      x: 3,
      y: 3,
    })
    expect(footprintOrigin("radar", { x: 3.4, y: 4.6 })).toEqual({
      x: 2,
      y: 4,
    })
  })

  it("drawTileOutline traces the tile's diamond", () => {
    const g = new Graphics()
    const poly = vi.spyOn(g, "poly")
    const stroke = vi.spyOn(g, "stroke")
    drawTileOutline(g, { x: 3, y: 4 }, 0x123456, 0.5)
    expect(poly).toHaveBeenCalledWith(
      tileCornersWorld(3, 4).flatMap((p) => [p.x, p.y]),
    )
    expect(stroke).toHaveBeenCalledWith({
      color: 0x123456,
      alpha: 0.5,
      width: 1.5,
    })
  })
})
