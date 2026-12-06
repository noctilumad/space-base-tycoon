import { UnitType } from "../graphics/assets"
import { ROBOT_BLUE_COLOR, ROBOT_YELLOW_COLOR } from "../constants/color"
import { Point } from "../iso"
import { ToolType } from "../tools"
import { Walker } from "./walker"

/** Movement speed in tiles per second. */
const SPEED = 3

export interface RobotKind {
  asset: UnitType
  label: string
  /** KeyboardEvent.key that selects this robot. */
  hotkey: string
  /** Selection ring color. */
  color: number
}

export const ROBOT_KINDS: RobotKind[] = [
  { asset: "robot", label: "YELLOW", hotkey: "q", color: ROBOT_YELLOW_COLOR },
  { asset: "robotBlue", label: "BLUE", hotkey: "w", color: ROBOT_BLUE_COLOR },
]

/** Something the player told a robot to do. */
export interface Order {
  /** Where to go: the tile itself, or beside the structure on it. */
  tile: Point
  /** Used on `tile` on arrival; null for a plain move. */
  tool: ToolType | null
}

/** A player-directed builder robot that carries out orders in turn. */
export class Robot extends Walker {
  /** Where the current order is taking this robot, until it arrives. */
  goal: Point | null = null
  /** The tool new orders use, as chosen in the tool bar. */
  tool: ToolType | null = null
  /** Orders still to carry out; the first is under way. */
  readonly orders: Order[] = []

  constructor(
    tx: number,
    ty: number,
    readonly kind: RobotKind = ROBOT_KINDS[0],
  ) {
    super(kind.asset, tx, ty, SPEED)
  }

  /**
   * Whether an order should start now rather than wait its turn: with
   * nothing to do, or when it's a move and so is the only order, which
   * it then replaces.
   */
  startsNow(order: Order): boolean {
    const [only, ...rest] = this.orders
    if (!only) return true
    return rest.length === 0 && only.tool === null && order.tool === null
  }
}
