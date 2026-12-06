# Space Sweep: the vacuum version of Space Base Tycoon

> The plan for the vacuum game ("Space Sweep", working title): design, settled decisions and the PR series. Sub-agents work from this file. Live progress (which PRs are open or merged) is tracked in the description of the PR that adds this file.

## Why this lives on the fork

The agent account's token can read `thelinguist/space-base-tycoon` but gets `403 Resource not accessible by personal access token` on push, issues, comments and PR creation there (fine-grained PATs only reach repos their owner owns). Issues are also turned off on the fork, and the token can't change repo settings. So the series runs as PRs on `noctilumad/space-base-tycoon`:

- `feat/example-game` here is an exact copy of upstream's branch (`27657ba`). Every PR stacks on the one before it, so each diff stays small.
- To land it upstream later, either (a) merge the stack here bottom-up and open one upstream PR `thelinguist:feat/example-game ← noctilumad:feat/example-game` from the compare page, or (b) give the agent a **classic** PAT with `public_repo` and it will replay the series upstream as separate PRs.

## Goal

A light, casual isometric puzzle: vacuum robots are sent down to a dusty planet, where the dust hides an abandoned **1970s space-station floor**. The player deploys different cleaning robots onto areas of the map, in the right order, until every tile is spick and span and polished to a shine.

Plays well with a mouse **and** on a phone. No fail state. Two levels, level 2 last.

## Core loop

1. Pick a robot from the dock (button, or hotkey `1`-`6`).
2. Hover (desktop) or tap (mobile) a tile. The robot's **area is shaded** on the map, tile by tile:
   - **teal** = this robot will clean something here, with pips for the passes still needed;
   - **blue** = it will remove an obstacle here;
   - **amber** = nothing for this robot to do (wrong order, already clean);
   - **red** = blocked by an obstacle it can't move.
3. Click (desktop), or tap the same tile again or press **Deploy** (mobile). The robot **drops in from orbit**, sweeps its area in a back-and-forth path, and beams back up. Each tile it rolls over loses one pass of its top mess layer, live, with a puff/squish effect.
4. Strip-shaped robots rotate with `R` or the rotate button.
5. When every tile is clean and polished, the floor **shines**: a sparkle sweep, the "Spick & Span!" banner, and 1-3 stars based on deployments vs. par.

## Settled decisions (don't revisit without the owner)

| Topic       | Decision                                                                                                                                                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where       | New entry `vacuum.html` → `src/vacuum/**`, assets in `public/assets/vacuum/**`. The tycoon (`index.html`) stays untouched. Build includes the new page.                                                                                                                                       |
| Reuse       | `src/iso.ts` (projection, `tileToWorld`, `tileCornersWorld`, `gridToZIndex`), `src/camera.ts`, `src/sound.ts` + zzfx, `src/utils/random.ts`. The tycoon's `TileMap`, `Walker`, `Game` and pathfinding are **not** reused: robots drop from orbit, so there's no pathfinding.                  |
| Mess model  | Each floor tile holds a **stack of mess layers, top first**: `{ kind, passes }`. A robot only works on the **top** layer, which is what makes order matter. Every floor tile gets an implicit bottom layer `scuff ×1` that only the Polisher removes. A tile is done when its stack is empty. |
| Obstacles   | Separate from layers. They cover 1+ tiles and block every robot except the one that moves them. Removing one reveals the mess under it. Lenient rule: a remover takes any obstacle that its area touches.                                                                                     |
| Wrong order | Gentle: the robot simply skips tiles it can't help (amber), and the dock shows a hint such as "Vacuum the dust before mopping". No penalties in v1.                                                                                                                                           |
| Score       | Count deployments; stars: ★★★ ≤ par, ★★ ≤ 1.5 × par, ★ otherwise. No timer, no fail.                                                                                                                                                                                                          |
| UI          | HUD and dock are **DOM** (real `<button>`s: accessible, crisp on phones, testable with jsdom). The map is Pixi.                                                                                                                                                                               |
| Art         | Hand-written flat SVGs (repo convention: no gradients or blur). **Every visual is a swappable slot** with 1+ variants (see "Choosing art").                                                                                                                                                   |
| Look        | 70s space station: tangerine `#e8772e`, harvest gold `#e9b23f`, avocado `#7a8b3a`, chocolate `#5a3a26`, cream `#f4e4c1`, teal `#2f8f8a`, chrome `#c9d1d6`, on a deep space purple `#1b1430`. Rounded, appliance-like robots with chrome trim.                                                 |
| Code rules  | Repo `CLAUDE.md`/`CONTRIBUTING.md`: Bun, 100% coverage gate, ESLint + Prettier (`semi: false`), tests next to code, injectable randomness, assets through `import.meta.env.BASE_URL`. American English. Readable over clever.                                                                 |
| PR size     | Danger: ≤ 500 counted lines per PR (lockfile excluded; SVGs count). Semantic titles prefixed `[vacuum n/N]`. Every PR has screenshots or a GIF.                                                                                                                                               |

## Robots (v1 roster)

| id         | Name         | Area                | Works on                     | Notes                                     |
| ---------- | ------------ | ------------------- | ---------------------------- | ----------------------------------------- |
| `vacuum`   | Dust Buster  | 2×2                 | `dust`, `cereal`             | the workhorse                             |
| `shopVac`  | Grit Gulper  | 1×3 strip (rotates) | `grit`, `dust`               | heavy suction for gravel                  |
| `mop`      | Moon Mop     | 1×3 strip (rotates) | `goo`, `milk`                |                                           |
| `claw`     | Toy Grabber  | 1×1                 | obstacle `toy`               | picks up alien toys                       |
| `gravLift` | Grav-Lift    | 2×2                 | obstacles `boulder`, `buggy` | the "special deployable" for heavy things |
| `polisher` | Space Buffer | 3×3                 | `scuff`                      | final shine                               |

Each robot also has `passesPerDeploy` (1 for all in v1), sweep speed, and `maxActive` (how many can be out at once). Everything lives in one data table (`src/vacuum/cleaners.ts`) so balancing is a one-line change.

## Mess and obstacles

| Mess layer | Cleaned by               | Typical passes | Look                                              |
| ---------- | ------------------------ | -------------- | ------------------------------------------------- |
| `dust`     | Dust Buster, Grit Gulper | 1-3            | moon dust drifts, lighter each pass               |
| `grit`     | Grit Gulper              | 1-2            | pebbles and regolith gravel (level 2)             |
| `goo`      | Moon Mop                 | 1-2            | green alien slime                                 |
| `cereal`   | Dust Buster              | 1              | alien cereal loops; **milk underneath** (level 2) |
| `milk`     | Moon Mop                 | 1-2            | puddle                                            |
| `scuff`    | Space Buffer             | 1              | dull floor; becomes the shiny tile                |

| Obstacle             | Size | Removed by          |
| -------------------- | ---- | ------------------- |
| `toy` (alien toys)   | 1×1  | Toy Grabber         |
| `boulder`            | 1×1  | Grav-Lift           |
| `buggy` (moon buggy) | 2×2  | Grav-Lift (level 2) |

**Showing pass counts:** each mess layer has art per remaining pass where it matters (e.g. `dust-3`, `dust-2`, `dust-1`). If a variant is missing, the renderer falls back to the nearest one with lower alpha. The area preview also shows pips for passes left on each tile.

## Levels

Levels are hand-authored text grids with a legend (readable, diffable). One character per tile; layered tiles are spelled out in a `stacks` table keyed by character.

- **Level 1, "Landing Bay"** (≈ 8×8, par ≈ 14): dust in 1-3 passes, a goo spill under dust (vacuum then mop), a few toys, one boulder, then polish everything. Teaches order.
- **Level 2, "Cafeteria Deck"** (≈ 10×10, last priority): cereal over milk, grit, a moon buggy, a non-rectangular room. Stretch: a **dust bunny** critter that wanders and re-dusts clean tiles until the Toy Grabber catches it.

## Choosing art (owner-facing)

- `src/vacuum/art/art-catalog.ts` lists every **slot** (`floorTile`, `floorShine`, `dust`, `goo`, `toy`, `boulder`, `vacuum`, `mop`, …) and its **variants**, each an SVG under `public/assets/vacuum/<slot>/<variant>.svg`.
- `src/vacuum/art/art-config.ts` is the one file you edit to choose: one line per slot, e.g. `vacuum: "canister"`. Merging a PR with new art never forces a choice; you can swap any time.
- Try before you commit: `vacuum.html?art=vacuum:dome,floorTile:terrazzo` overrides choices for one session, and **`art-gallery.html`** shows every variant of every slot side by side.
- PRs that add art include the gallery screenshot so you can compare variants in review.

## Controls

|              | Desktop              | Mobile                                 |
| ------------ | -------------------- | -------------------------------------- |
| choose robot | click dock / `1`-`6` | tap dock                               |
| preview area | hover                | tap a tile                             |
| deploy       | click                | tap the same tile again, or **Deploy** |
| rotate strip | `R`                  | rotate button                          |
| pan / zoom   | drag / wheel         | drag / pinch                           |

The camera fits the level to the screen on load and on resize. Dock buttons are ≥ 48 px, and the dock scrolls sideways on narrow screens.

## Architecture (contract for sub-agents)

```
src/vacuum/
  levels/level-format.ts   parseLevel(text, legend) -> FloorMap
  levels/level-1.ts, level-2.ts
  floor.ts                 FloorMap, FloorTile, MessLayer, MessKind; applyPass, isClean, progress
  obstacles.ts             Obstacle, ObstacleKind, footprints
  cleaners.ts              CLEANERS table, CleanerKind, CleanerId
  deployment.ts            planDeployment(floor, cleaner, anchor, rotation) -> TilePlan[]; sweepOrder
  bot.ts                   CleanerBot lifecycle: dropping -> sweeping -> leaving -> done, emits per-tile events
  session.ts               deployments, par, stars, win detection
  art/art-catalog.ts, art-config.ts, art-choices.ts (URL overrides), load-art.ts
  view/floor-view.ts, area-preview.ts, bot-view.ts, effects.ts, celebration.ts
  ui/dock.ts, hud.ts, win-dialog.ts      (DOM)
  input.ts                 hover/tap/confirm, rotate, pan, pinch
  sounds.ts                zzfx arrays
  vacuum-game.ts           wires model + views (testable); main.ts only bootstraps Pixi
```

Core types (names are the contract; fields can grow):

```ts
type MessKind = "dust" | "grit" | "goo" | "cereal" | "milk" | "scuff"
type MessLayer = { kind: MessKind; passes: number }
type ObstacleKind = "toy" | "boulder" | "buggy"
type Obstacle = { id: number; kind: ObstacleKind; tiles: Point[] }
type FloorTile = {
  isFloor: boolean
  layers: MessLayer[] /* top first */
  obstacle: Obstacle | null
}
type CleanerId = "vacuum" | "shopVac" | "mop" | "claw" | "gravLift" | "polisher"
type Rotation = 0 | 1 // 1 swaps width and height
type TileEffect = "clean" | "remove" | "idle" | "blocked"
type TilePlan = { tile: Point; effect: TileEffect; passesLeft: number }
```

## PR plan

Each PR stacks on the previous one (base = previous branch), stays under 500 counted lines with 100% coverage, and includes media.

- **0** `chore: bring main's Danger checks into feat/example-game and fix lint` (merge of `main`, Prettier fixes; the base was red), plus this plan as `docs/plans/space-sweep.md`
- **1** `feat(vacuum): floor model and level format` (MessLayer stacks, obstacles, parser, level 1 data)
- **2** `feat(vacuum): cleaner robots and deployment planning` (CLEANERS table, area + rotation, TilePlan effects, sweep order, applying passes)
- **3** `feat(vacuum): swappable art catalog and gallery` (catalog/config/URL overrides, `art-gallery.html`, floor + mess art)
- **4** `feat(vacuum): robot art` (2 variants for each robot)
- **5** `feat(vacuum): render the level` (`vacuum.html`, floor + mess view, camera fit)
- **6** `feat(vacuum): dock, area preview and deploying` (DOM dock, shading + pips, hover/tap/confirm, rotate, hints)
- **7** `feat(vacuum): robots drop in and sweep` (bot lifecycle, sweep animation, per-pass effects)
- **8** `feat(vacuum): obstacles` (toys, boulders, Toy Grabber and Grav-Lift)
- **9** `feat(vacuum): progress, stars and the shine` (HUD, session, win sparkle + dialog, next level)
- **10** `feat(vacuum): sounds and touch polish` (zzfx sounds, pinch zoom, responsive dock)
- **11** `feat(vacuum): level 2, Cafeteria Deck` (cereal/milk/grit/buggy art + level)
- **12** `feat(vacuum): dust bunny` (stretch)
- **13** `docs: how to play, add levels and swap art`

## Open questions for the owner (defaults in use until answered)

1. Name: "Space Sweep" for now. Rename by changing `GAME_TITLE`.
2. Separate page vs. replacing the tycoon at `index.html`: separate page for now.
3. Wrong-order penalty (e.g. mopping dust makes mud): off in v1, easy to add later as a level-2 twist.
4. Landing upstream: (a) or (b) from "Why this lives on the fork".
