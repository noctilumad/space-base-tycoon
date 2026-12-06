import type { LevelDefinition } from "./level-format"

/**
 * Level 2, "Cafeteria Deck": a bigger, oddly shaped room with longer chains
 * of work. Cereal spilled into milk (vacuum the cereal, then mop the milk),
 * one corner of the puddle is deep enough to need two mops, a toy sits in the
 * spill, a parked moon buggy hides dust tracks until the Grav-Lift moves it,
 * a gravel bed needs the Grit Gulper, and a goo trail needs the Moon Mop.
 *
 * Legend (every floor tile also has a scuff layer at the bottom):
 *   #  no floor (the room's cut-out corners)
 *   .  bare, scuffed floor
 *   1  dust, 1 pass
 *   ~  goo, 1 pass
 *   m  milk, 1 pass                  M  milk, 2 passes (the deep end of the puddle)
 *   c  cereal over milk (1 pass)     C  cereal over milk (2 passes)
 *   g  grit, 1 pass                  G  grit, 2 passes
 *   t  toy on bare floor
 *   T  toy on cereal over milk (2 passes)
 *   j  toy on grit (1 pass)
 *   b  moon buggy (a 2×2 block of "b") parked on dust (1 pass)
 */
export const LEVEL_2: LevelDefinition = {
  id: "level-2",
  name: "Cafeteria Deck",
  par: 24,
  rows: [
    "#.....###",
    ".cccC.###",
    ".cccT.###",
    ".mmmM~..#",
    ".11..~t..",
    "#11..~...",
    "###bb.GGG",
    "###bb.gjg",
    "###.....#",
  ],
  legend: {
    "#": { isFloor: false },
    ".": {},
    "1": { layers: [{ kind: "dust", passes: 1 }] },
    "~": { layers: [{ kind: "goo", passes: 1 }] },
    m: { layers: [{ kind: "milk", passes: 1 }] },
    M: { layers: [{ kind: "milk", passes: 2 }] },
    c: {
      layers: [
        { kind: "cereal", passes: 1 },
        { kind: "milk", passes: 1 },
      ],
    },
    C: {
      layers: [
        { kind: "cereal", passes: 1 },
        { kind: "milk", passes: 2 },
      ],
    },
    g: { layers: [{ kind: "grit", passes: 1 }] },
    G: { layers: [{ kind: "grit", passes: 2 }] },
    t: { obstacle: "toy" },
    T: {
      obstacle: "toy",
      layers: [
        { kind: "cereal", passes: 1 },
        { kind: "milk", passes: 2 },
      ],
    },
    j: { obstacle: "toy", layers: [{ kind: "grit", passes: 1 }] },
    b: { obstacle: "buggy", layers: [{ kind: "dust", passes: 1 }] },
  },
}
