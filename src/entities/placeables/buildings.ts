import { BuildingType } from "../../graphics/assets"
import { FuelTank } from "./fuelTank"
import { Habitat } from "./habitat"
import { PlaceableClass } from "./placeable"
import { Radar } from "./radar"
import { Refinery } from "./refinery"
import { RocketPad } from "./rocketPad"

/**
 * Every placeable class by its type. Kept apart from placeable.ts, since
 * the subclasses import that module.
 */
export const PLACEABLES = {
  habitat: Habitat,
  radar: Radar,
  rocketPad: RocketPad,
  fuelTank: FuelTank,
  refinery: Refinery,
} satisfies Record<BuildingType, PlaceableClass>

/** The class instance for a type, e.g. PlaceableOf<"radar"> is Radar. */
export type PlaceableOf<T extends BuildingType> = InstanceType<
  (typeof PLACEABLES)[T]
>

/** A new, not yet placed building of `type` with its origin at (x, y). */
export function createPlaceable<T extends BuildingType>(
  type: T,
  x: number,
  y: number,
): PlaceableOf<T> {
  return new PLACEABLES[type](x, y) as PlaceableOf<T>
}
