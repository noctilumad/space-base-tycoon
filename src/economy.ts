import { Refinery } from "./entities/placeables/refinery"
import { TileMap } from "./map"
import { noResources, RESOURCE_TYPES } from "./resources"

/** The colony's stockpile, filled by its refineries. */
export class Economy {
  readonly stock = noResources()

  constructor(private readonly map: TileMap) {}

  update(deltaSeconds: number): void {
    for (const b of this.map.buildings) {
      if (!(b instanceof Refinery)) continue
      const yielded = b.refine(deltaSeconds, this.map.resourcesUnder(b))
      for (const type of RESOURCE_TYPES) this.stock[type] += yielded[type]
    }
  }
}
