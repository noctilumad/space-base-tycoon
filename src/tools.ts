import { TerrainType } from "./graphics/assets"

/**
 * What the selected robot is set to do. Terraform and destroy work on the
 * tile a robot arrives at; build opens the build menu.
 */
export type ToolType = "build" | "terraform" | "destroy"

export type TerraformableTerrain = Exclude<TerrainType, "regolith">

/** Terrain the terraform tool flattens into regolith. */
export const TERRAFORMABLE: ReadonlySet<TerrainType> =
  new Set<TerraformableTerrain>(["ice", "rocky", "crater"])
