import { Container, Text } from "pixi.js"
import { UI_PANEL_COLOR, UI_TEXT_COLOR } from "../constants/color"
import { Refinery, REFINE_PERIOD } from "../entities/placeables/refinery"
import { gridToWorld } from "../iso"
import { TileMap } from "../map"
import {
  RESOURCE_SHORT_LABELS,
  RESOURCE_TYPES,
  ResourceAmounts,
} from "../resources"

const TEXT_STYLE = {
  fontFamily: "monospace",
  fontSize: 10,
  fontWeight: "bold",
  fill: UI_TEXT_COLOR,
  stroke: { color: UI_PANEL_COLOR, width: 3 },
  align: "center",
} as const

/** Opacity of a label while its refinery isn't running yet. */
const IDLE_ALPHA = 0.5

/**
 * What a refinery's label says it refines per cycle: a line for each
 * resource under it.
 */
export function refineryText(deposit: ResourceAmounts): string {
  const lines = RESOURCE_TYPES.filter((type) => deposit[type] > 0).map(
    (type) =>
      `${RESOURCE_SHORT_LABELS[type]} ${deposit[type]}/${REFINE_PERIOD}s`,
  )
  return lines.length > 0 ? lines.join("\n") : "NO DEPOSITS"
}

/**
 * A label under each refinery saying how much of each resource it
 * refines per cycle, faded until it's built. Call `update` each frame.
 */
export class RefineryLabels {
  readonly view = new Container()
  private readonly labels = new Map<Refinery, Text>()

  constructor(private readonly map: TileMap) {}

  update(): void {
    const refineries = this.map.buildings.filter((b) => b instanceof Refinery)
    for (const r of refineries) this.show(r)
    for (const [r, label] of this.labels) {
      if (refineries.includes(r)) continue
      label.destroy()
      this.labels.delete(r)
    }
  }

  private show(refinery: Refinery): void {
    let label = this.labels.get(refinery)
    if (!label) {
      label = new Text({ text: "", style: TEXT_STYLE })
      label.anchor.set(0.5, 0)
      // Just below the footprint's bottom corner.
      const { x, y, size } = refinery
      const corner = gridToWorld(x + size, y + size)
      label.position.set(Math.round(corner.x), Math.round(corner.y) + 2)
      this.view.addChild(label)
      this.labels.set(refinery, label)
    }
    label.text = refineryText(this.map.resourcesUnder(refinery))
    label.alpha = refinery.isComplete ? 1 : IDLE_ALPHA
  }
}
