/**
 * Draws a FloorMap: a floor tile per floor tile, the top mess layer as a
 * decal on it, and obstacles standing on top. The map changes as robots
 * work; call `refreshTile` (or `refresh`) afterwards to redraw.
 *
 * Draw order, back to front: the flat tiles (floor plus mess decal), then
 * `objects` (obstacles now, robots later), depth-sorted by grid position.
 */
import { Container, Sprite } from "pixi.js"
import { gridToZIndex, tileToWorld, type Point } from "../../iso"
import { makeArtSprite } from "../art/load-art"
import type { FloorMap } from "../floor"
import type { Obstacle } from "../obstacles"
import { makeMessSprite, makeObstacleSprite } from "./mess-art"

export class FloorView {
  /** Add this to the camera's world container. */
  readonly view = new Container()
  /** Things that stand on the floor, depth-sorted. Robots join this layer. */
  readonly objects = new Container({ sortableChildren: true })
  /** One container per tile, indexed `[y][x]`, holding its floor sprite and mess decal. */
  private readonly tiles: Container[][]
  private readonly obstacleSprites = new Map<Obstacle, Sprite>()

  constructor(private readonly floor: FloorMap) {
    this.tiles = floor.tiles.map((row, y) =>
      row.map((_, x) => {
        const center = tileToWorld(x, y)
        return new Container({ x: center.x, y: center.y })
      }),
    )
    this.view.addChild(...this.tiles.flat(), this.objects)
    this.refresh()
  }

  /** Redraws the whole map. */
  refresh(): void {
    for (let y = 0; y < this.floor.height; y++) {
      for (let x = 0; x < this.floor.width; x++) this.drawTile({ x, y })
    }
    for (const sprite of this.syncObstacles()) sprite.destroy()
  }

  /**
   * Redraws one tile after its mess changed. Returns the sprites of obstacles
   * that were carried away since the last redraw, taken off the map but not
   * destroyed, so the caller can animate them away (and destroy them after).
   */
  refreshTile(p: Point): Sprite[] {
    this.drawTile(p)
    return this.syncObstacles()
  }

  private drawTile(p: Point): void {
    const tileView = this.tiles[p.y][p.x]
    for (const old of tileView.removeChildren()) old.destroy()
    if (!this.floor.tileAt(p).isFloor) return
    const isDone = this.floor.isTileDone(p)
    tileView.addChild(makeArtSprite("floor", isDone ? "shiny" : "scuffed"))
    const top = this.floor.topLayer(p)
    const messSprite = top && makeMessSprite(top)
    if (messSprite) tileView.addChild(messSprite)
  }

  /** Adds sprites for new obstacles; takes the ones of removed obstacles off the map and returns them. */
  private syncObstacles(): Sprite[] {
    const removed: Sprite[] = []
    for (const [obstacle, sprite] of this.obstacleSprites) {
      if (this.floor.obstacles.includes(obstacle)) continue
      sprite.removeFromParent()
      removed.push(sprite)
      this.obstacleSprites.delete(obstacle)
    }
    for (const obstacle of this.floor.obstacles) {
      if (this.obstacleSprites.has(obstacle)) continue
      const sprite = makeObstacleSprite(obstacle)
      this.placeObstacle(sprite, obstacle.tiles)
      this.obstacleSprites.set(obstacle, sprite)
    }
    return removed
  }

  /**
   * Stands an obstacle at the center of its footprint (for the 2×2 buggy, the
   * corner its four tiles share), in front of every tile it covers.
   */
  private placeObstacle(sprite: Sprite, tiles: Point[]): void {
    // Footprints are rectangles listed row by row: the first tile is the
    // back corner, the last one the front corner.
    const frontTile = tiles[tiles.length - 1]
    const back = tileToWorld(tiles[0].x, tiles[0].y)
    const front = tileToWorld(frontTile.x, frontTile.y)
    sprite.position.set((back.x + front.x) / 2, (back.y + front.y) / 2)
    sprite.zIndex = gridToZIndex(frontTile.x, frontTile.y)
    this.objects.addChild(sprite)
  }
}
