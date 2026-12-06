import { describe, expect, it } from "vitest"
import { LEVEL_1 } from "./level-1"
import { LEVEL_2 } from "./level-2"
import { LEVELS } from "./level-list"

describe("LEVELS", () => {
  it("plays the Landing Bay first and the Cafeteria Deck last", () => {
    expect(LEVELS).toEqual([LEVEL_1, LEVEL_2])
  })
})
