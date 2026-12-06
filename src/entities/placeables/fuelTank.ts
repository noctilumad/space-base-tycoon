import { Placeable } from "./placeable"

/** A small storage tank holding rocket fuel. */
export class FuelTank extends Placeable {
  static readonly type = "fuelTank"
  static readonly size = 1
  static readonly duration = 4
}
