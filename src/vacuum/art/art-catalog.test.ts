import { describe, expect, it } from "vitest"
import { ART_CATALOG, ART_SLOTS } from "./art-catalog"
import { ART_CONFIG } from "./art-config"

describe("art catalog", () => {
  it("has exactly one SVG per state of every variant", () => {
    // Lazy glob: lists the files without loading them.
    const files = Object.keys(import.meta.glob("/public/assets/vacuum/**/*"))
    const expected = ART_SLOTS.flatMap((slot) => {
      const { states, variants } = ART_CATALOG[slot]
      return variants.flatMap((variant: string) =>
        states.map(
          (state: string) =>
            `/public/assets/vacuum/${slot}/${variant}-${state}.svg`,
        ),
      )
    })
    expect(files.sort()).toEqual(expected.sort())
  })

  it("is configured for every slot", () => {
    expect(Object.keys(ART_CONFIG)).toEqual(ART_SLOTS)
  })
})
