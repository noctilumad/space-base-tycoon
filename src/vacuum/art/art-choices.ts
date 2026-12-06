import { ART_CATALOG, ART_SLOTS, type ArtChoices } from "./art-catalog"

/**
 * The configured art choices with any `?art=slot:variant,slot:variant`
 * overrides from the URL query applied. Unknown slots and variants are
 * ignored, so a stale link still loads.
 */
export function resolveArtChoices(
  config: ArtChoices,
  search: string,
): ArtChoices {
  const choices = { ...config }
  const overrides = new URLSearchParams(search).get("art") ?? ""
  for (const override of overrides.split(",")) {
    const [name, variant = ""] = override.split(":")
    const slot = ART_SLOTS.find((known) => known === name)
    const variants: readonly string[] = slot ? ART_CATALOG[slot].variants : []
    if (slot && variants.includes(variant)) {
      Object.assign(choices, { [slot]: variant })
    }
  }
  return choices
}
