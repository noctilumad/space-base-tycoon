import { beforeEach, describe, expect, it } from "vitest"
import { BestStars } from "./best-stars"

describe("BestStars", () => {
  beforeEach(() => localStorage.clear())

  it("remembers the best stars per level across visits", () => {
    const best = new BestStars()
    expect(best.get("level-1")).toBeNull()
    best.record("level-1", 2)
    best.record("level-1", 1)
    expect(new BestStars().get("level-1")).toBe(2)
    best.record("level-1", 3)
    expect([best.get("level-1"), best.get("level-2")]).toEqual([3, null])
  })

  it("ignores saved values that aren't star counts", () => {
    localStorage.setItem("space-sweep:best-stars:level-1", "lots")
    expect(new BestStars().get("level-1")).toBeNull()
  })

  it("remembers nothing when storage is blocked or full", () => {
    const blocked = new BestStars(() => {
      throw new Error("SecurityError")
    })
    blocked.record("level-1", 3)
    expect(blocked.get("level-1")).toBeNull()

    const full = new BestStars(() => ({
      ...localStorage,
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError")
      },
    }))
    expect(() => full.record("level-1", 3)).not.toThrow()
  })
})
