import { Placeable } from "./placeable"

/** Whether a rocket stands on the pad, fueled and ready to go. */
export type LaunchState = "empty" | "readyForLaunch"

/** A tall launch gantry where rockets are collected and launched. */
export class RocketPad extends Placeable {
  static readonly type = "rocketPad"
  static readonly size = 3
  static readonly duration = 20
  launchState: LaunchState = "empty"
}
