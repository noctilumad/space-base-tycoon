import { noResources, RESOURCE_TYPES, ResourceAmounts } from "../../resources"
import { Placeable } from "./placeable"

/** Seconds per refining cycle. */
export const REFINE_PERIOD = 5

/**
 * Extracts and refines every resource in the ground under it: each cycle
 * yields as much of each as its footprint holds. Deposits don't run out.
 */
export class Refinery extends Placeable {
  static readonly type = "refinery"
  static readonly size = 2
  static readonly duration = 12
  /** Seconds into the current refining cycle. */
  private cycle = 0

  /**
   * Run for `deltaSeconds` over the given deposit, returning what the
   * cycles that finished refined. Idle until construction is done.
   */
  refine(deltaSeconds: number, deposit: ResourceAmounts): ResourceAmounts {
    const yielded = noResources()
    if (!this.isComplete) return yielded
    this.cycle += deltaSeconds
    const cycles = Math.floor(this.cycle / REFINE_PERIOD)
    this.cycle -= cycles * REFINE_PERIOD
    for (const type of RESOURCE_TYPES) yielded[type] = cycles * deposit[type]
    return yielded
  }
}
