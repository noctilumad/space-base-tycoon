## Getting set up

You'll need [Bun](https://bun.sh) 1.0 or newer.

```sh
bun install
bun dev        # game at http://localhost:8080
```

The scene sandbox lives at http://localhost:8080/sandbox.html. It plays small,
self-contained setups so you can look at one feature on its own (see
[Sandbox scenes](#sandbox-scenes)).

## Before you open a pull request

CI runs these on every PR, and all of them have to pass:

```sh
bun run lint           # ESLint
bun run format:check   # Prettier (run `bun run format` to fix)
bun run coverage       # Vitest, with a 100% coverage gate
bun run build          # lint + typecheck + production build
```

Running them locally first saves a round trip.

## Code style

- **TypeScript everywhere.** Keep types accurate; avoid `any`.
- **Formatting is Prettier's job.** The config is just `semi: false`. Don't
  hand-format; run `bun run format`.
- **Match the code around you.** Modules are small and named for what they do
  (`pathfinding.ts`, `camera.ts`, `ui/dashboard.ts`). Put shared values in
  `src/constants/` and generic helpers in `src/utils/`.
- **Comment the why, not the what.** Short doc comments on exported types and
  functions are welcome, especially for anything non-obvious like anchors,
  coordinate systems or timing.
- **Asset URLs go through Vite's base URL.** The build is served from a subpath
  on GitHub Pages, so never hard-code `/assets/...`. Use the `asset()` helper
  in `src/assets.ts`, which builds paths from `import.meta.env.BASE_URL`.

## Tests

Coverage is held at **100%** for lines, branches, functions and statements, so
every change to logic needs tests.

- Tests sit next to the code they cover: `foo.ts` → `foo.test.ts`.
- They run in jsdom, which has no canvas. `vitest.setup.ts` stubs
  `getContext` and gives every asset a stand-in texture, so you can build Pixi
  objects in tests without loading real images.
- Randomness should be injectable. Pass a seeded `random` function (see
  `src/utils/random.ts`) instead of calling `Math.random()` directly, so tests
  and sandbox scenes are deterministic.
- Only the entry points (`src/main.ts`, `src/sandbox/main.ts`) are excluded
  from coverage. Keep them thin: bootstrap the app there and put the logic in a
  module you can test.

Use `bun run test:watch` while you work and `bun run coverage` to see what's
uncovered.

## Art and assets

The game uses a **pixel-art** style. Assets live in `public/assets/`:

| Folder     | Contents                    | Notes                                                |
| ---------- | --------------------------- | ---------------------------------------------------- |
| `tiles/`   | Terrain and buildings       | Flat terrain is exactly one 64×32 isometric diamond. |
| `sprites/` | Units (robots, spacemen)    | Anchored at the feet.                                |
| `ui/`      | Toolbar and interface icons |                                                      |

Assets are mostly small, hand-written SVGs with a limited, flat palette. Keep
new art consistent with what's there: crisp shapes, no gradients or blur, and
colors that fit the existing Martian palette.

When you add an asset, register it in `src/assets.ts` with the correct
**anchor**, the point in the image that sits on the object's ground position
(tile center for terrain, footprint center for buildings, feet for units).

## Sound

Sound effects are generated with [ZzFX](https://killedbyapixel.github.io/ZzFX/)
rather than shipped as audio files. Design a sound in the ZzFX tool, then add
its parameter array to `src/constants/sounds.ts`. Keep the array in the
designer's compact format with a `// prettier-ignore` comment above it, so you
can paste it back into ZzFX to tweak it later.

## Sandbox scenes

When you add or change a visual feature, consider adding a sandbox scene so
reviewers can see it in action.

1. Create a file in `src/sandbox/scenes/` that exports a `Scene` (see
   `src/sandbox/scene.ts` for the interface and the `makeMap` helper).
2. Add it to the `SCENES` list in `src/sandbox/scenes/index.ts`.
3. Open `sandbox.html?scene=<your-id>`. The `seed` query param replays the
   same run, which is handy for sharing a link in a PR.

## Commits and pull requests

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org).
Release notes are generated from them (see `cliff.toml`), so they matter:

```
feat: add solar panel building
fix: spacemen no longer path through craters
refactor: split camera input from camera state
test: cover radar crew return trip
docs: explain tile anchors
```

For pull requests:

- Branch off `main` and keep each PR to one change.
- Describe what changed and why. For visual changes, include a screenshot,
  GIF or sandbox link.
- Make sure CI is green before asking for review.
- Don't commit generated or local files (`dist/`, `coverage/`, `.DS_Store`,
  editor settings).

## Releases

Maintainers cut releases from the GitHub Actions **Release** workflow. You
don't need to tag anything yourself. See the
[README](README.md#instructions-for-releasing) for details.
