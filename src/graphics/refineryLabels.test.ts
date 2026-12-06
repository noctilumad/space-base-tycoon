import { describe, expect, it } from "vitest"
import { Text } from "pixi.js"
import { gridToWorld } from "../iso"
import { TileMap } from "../map"
import { RefineryLabels, refineryText } from "./refineryLabels"

function setup() {
  const map = new TileMap(8, 8)
  map.getTile(2, 2).resources.ironOre = 4
  map.getTile(3, 3).resources.ironOre = 1
  map.place("habitat", 6, 6)
  const refinery = map.place("refinery", 2, 2)
  return { map, refinery, labels: new RefineryLabels(map) }
}

describe("RefineryLabels", () => {
  it("reports each resource refined per cycle, on its own line", () => {
    expect(refineryText({ ironOre: 5, waterIce: 3 })).toBe("ORE 5/5s\nICE 3/5s")
    expect(refineryText({ ironOre: 0, waterIce: 3 })).toBe("ICE 3/5s")
    expect(refineryText({ ironOre: 0, waterIce: 0 })).toBe("NO DEPOSITS")
  })

  it("labels each refinery under its footprint", () => {
    const { labels } = setup()
    labels.update()
    expect(labels.view.children).toHaveLength(1)
    const label = labels.view.children[0] as Text
    expect(label.text).toBe("ORE 5/5s")
    expect(label.alpha).toBe(1)
    const corner = gridToWorld(4, 4)
    expect(label.position).toMatchObject({ x: corner.x, y: corner.y + 2 })
  })

  it("fades the label until the refinery is built", () => {
    const { labels, refinery } = setup()
    refinery.state = "building"
    labels.update()
    const label = labels.view.children[0] as Text
    expect(label.alpha).toBe(0.5)
    refinery.state = "complete"
    labels.update()
    expect(labels.view.children).toEqual([label]) // reused
    expect(label.alpha).toBe(1)
  })

  it("drops the label when the refinery goes", () => {
    const { map, labels, refinery } = setup()
    labels.update()
    const label = labels.view.children[0] as Text
    map.remove(refinery)
    labels.update()
    expect(labels.view.children).toEqual([])
    expect(label.destroyed).toBe(true)
  })
})
