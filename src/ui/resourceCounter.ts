import { Container, Graphics, Text } from "pixi.js"
import {
  UI_BORDER_COLOR,
  UI_PANEL_COLOR,
  UI_TEXT_COLOR,
} from "../constants/color"
import {
  noResources,
  RESOURCE_LABELS,
  RESOURCE_TYPES,
  ResourceAmounts,
} from "../resources"

const PADDING = 8
const LINE_HEIGHT = 14
const WIDTH = 140
const BORDER = 2

const TEXT_STYLE = {
  fontFamily: "monospace",
  fontSize: 11,
  fontWeight: "bold",
  fill: UI_TEXT_COLOR,
} as const

/** A small panel listing how much of each resource has been gathered. */
export class ResourceCounter {
  readonly view = new Container()
  readonly width = WIDTH
  readonly height = PADDING * 2 + RESOURCE_TYPES.length * LINE_HEIGHT
  private readonly lines: Text[]

  constructor() {
    const panel = new Graphics()
      .rect(0, 0, this.width, this.height)
      .fill(UI_PANEL_COLOR)
      .rect(0, 0, this.width, this.height)
      .stroke({ color: UI_BORDER_COLOR, width: BORDER, alignment: 1 })
    this.view.addChild(panel)
    this.lines = RESOURCE_TYPES.map((_, i) => {
      const text = new Text({ text: "", style: TEXT_STYLE })
      text.position.set(PADDING, PADDING + i * LINE_HEIGHT)
      this.view.addChild(text)
      return text
    })
    this.update(noResources())
  }

  update(stock: ResourceAmounts): void {
    RESOURCE_TYPES.forEach((type, i) => {
      const text = `${RESOURCE_LABELS[type]} ${stock[type]}`
      if (this.lines[i].text !== text) this.lines[i].text = text
    })
  }

  moveTo(x: number, y: number): void {
    this.view.position.set(Math.round(x), Math.round(y))
  }

  /** Whether a screen point is over the panel (and so not the map). */
  contains(sx: number, sy: number): boolean {
    const x = sx - this.view.x
    const y = sy - this.view.y
    return x >= 0 && y >= 0 && x < this.width && y < this.height
  }
}
