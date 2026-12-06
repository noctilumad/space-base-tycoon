/**
 * The cleaning robots. Everything that balances the game lives in this one
 * table, so tuning a robot is a one-line change.
 */
import type { MessKind } from "./floor"
import type { ObstacleKind } from "./obstacles"

export type CleanerId =
  "vacuum" | "shopVac" | "mop" | "claw" | "gravLift" | "polisher"

export type CleanerKind = {
  id: CleanerId
  name: string
  /** Keyboard key that picks this robot in the dock. */
  hotkey: string
  /** Tiles covered by one deployment before rotation (width along x, height along y). */
  area: { width: number; height: number }
  /** Mess kinds it takes one pass off, when they're the top layer. */
  cleans: readonly MessKind[]
  /** Obstacle kinds it carries away. */
  removes: readonly ObstacleKind[]
  /** How fast it drives its sweep path, in tiles per second. */
  sweepSpeed: number
  /** How many of this robot can be deployed at the same time. */
  maxActive: number
}

export const CLEANERS: Record<CleanerId, CleanerKind> = {
  vacuum: {
    id: "vacuum",
    name: "Dust Buster",
    hotkey: "1",
    area: { width: 2, height: 2 },
    cleans: ["dust", "cereal"],
    removes: [],
    sweepSpeed: 4,
    maxActive: 2,
  },
  shopVac: {
    id: "shopVac",
    name: "Grit Gulper",
    hotkey: "2",
    area: { width: 1, height: 3 },
    cleans: ["grit", "dust"],
    removes: [],
    sweepSpeed: 3,
    maxActive: 1,
  },
  mop: {
    id: "mop",
    name: "Moon Mop",
    hotkey: "3",
    area: { width: 1, height: 3 },
    cleans: ["goo", "milk"],
    removes: [],
    sweepSpeed: 3,
    maxActive: 2,
  },
  claw: {
    id: "claw",
    name: "Toy Grabber",
    hotkey: "4",
    area: { width: 1, height: 1 },
    cleans: [],
    removes: ["toy"],
    sweepSpeed: 2,
    maxActive: 1,
  },
  gravLift: {
    id: "gravLift",
    name: "Grav-Lift",
    hotkey: "5",
    area: { width: 2, height: 2 },
    cleans: [],
    removes: ["boulder", "buggy"],
    sweepSpeed: 2,
    maxActive: 1,
  },
  polisher: {
    id: "polisher",
    name: "Space Buffer",
    hotkey: "6",
    area: { width: 3, height: 3 },
    cleans: ["scuff"],
    removes: [],
    sweepSpeed: 5,
    maxActive: 1,
  },
}

/** Robots in dock order, matching their hotkeys. */
export const CLEANER_ORDER: CleanerId[] = [
  "vacuum",
  "shopVac",
  "mop",
  "claw",
  "gravLift",
  "polisher",
]
