import type { LevelDefinition } from "./level-format"

/**
 * Level 1, "Landing Bay": teaches order. A dust drift hides part of a goo
 * spill (vacuum, then mop), toys sit on the floor and in the dust, a boulder
 * needs the Grav-Lift, and everything gets polished at the end.
 *
 * Legend (every floor tile also has a scuff layer at the bottom):
 *   #  no floor (the bay's rounded corners)
 *   .  bare, scuffed floor
 *   1  dust, 1 pass      2  dust, 2 passes      3  dust, 3 passes
 *   ~  goo, 1 pass
 *   g  dust (1 pass) over goo      G  dust (2 passes) over goo
 *   t  toy on bare floor           T  toy on dust (1 pass)
 *   o  boulder on bare floor
 */
export const LEVEL_1: LevelDefinition = {
  id: "level-1",
  name: "Landing Bay",
  par: 15,
  rows: [
    "#.121...#",
    ".tT331...",
    "...1Gg~..",
    ".o.....t.",
    ".........",
    "#.......#",
  ],
  legend: {
    "#": { isFloor: false },
    ".": {},
    "1": { layers: [{ kind: "dust", passes: 1 }] },
    "2": { layers: [{ kind: "dust", passes: 2 }] },
    "3": { layers: [{ kind: "dust", passes: 3 }] },
    "~": { layers: [{ kind: "goo", passes: 1 }] },
    g: {
      layers: [
        { kind: "dust", passes: 1 },
        { kind: "goo", passes: 1 },
      ],
    },
    G: {
      layers: [
        { kind: "dust", passes: 2 },
        { kind: "goo", passes: 1 },
      ],
    },
    t: { obstacle: "toy" },
    T: { obstacle: "toy", layers: [{ kind: "dust", passes: 1 }] },
    o: { obstacle: "boulder" },
  },
}
