import { Placeable } from "./placeable"

/** Living quarters for the colony. */
export class Habitat extends Placeable {
  static readonly type = "habitat"
  static readonly size = 1
  static readonly duration = 5
}
