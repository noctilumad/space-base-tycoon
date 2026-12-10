/**
 * The best stars earned on each level, remembered across visits in
 * localStorage. Storage can be missing or refuse access (private browsing,
 * blocked site data); then the game simply doesn't remember.
 */
import type { StarCount } from "./session"

const KEY_PREFIX = "space-sweep:best-stars:"

export class BestStars {
  /** `getStorage` may throw; it's only called inside the guards below. */
  constructor(
    private readonly getStorage: () => Storage = () => window.localStorage,
  ) {}

  /** The best stars on `levelId`, or null when none are remembered. */
  get(levelId: string): StarCount | null {
    try {
      const saved = this.getStorage().getItem(KEY_PREFIX + levelId)
      return saved === "1" || saved === "2" || saved === "3"
        ? (Number(saved) as StarCount) // narrowed by the check above
        : null
    } catch {
      return null
    }
  }

  /** Remembers `stars` for `levelId` if it beats the best so far. */
  record(levelId: string, stars: StarCount): void {
    if ((this.get(levelId) ?? 0) >= stars) return
    try {
      this.getStorage().setItem(KEY_PREFIX + levelId, String(stars))
    } catch {
      // Storage is full or blocked: the best score just isn't remembered.
    }
  }
}
