import { Placeable } from "./placeable"

/** A radar station that sends crew out to roam around it. */
export class Radar extends Placeable {
  static readonly type = "radar"
  static readonly size = 2
  static readonly duration = 10
}
