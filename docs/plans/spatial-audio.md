# Spatial audio plan

Goal: sounds emitted by units on tiles the camera sees play normally; scrolling
away makes them faint, then silent.

## Hook point

`zzfx()` has no position input, but `ZZFX.playSamples(samples, volumeScale, rate, pan)`
(`node_modules/zzfx/ZzFX.js:72`) takes a per-sound volume and stereo pan. Spatial
audio = computing those two numbers from where the emitter is on screen.

## Approach: measure distance on screen, not on the map

1. Emitter tile → world (`iso.ts`) → screen (`camera.worldToScreen()`).
2. Distance from screen centre in viewport units: x offset / half-width, y offset /
   half-height. Everything on screen is within radius 1; the oval fits a wide screen.
3. Distance → volume: full inside the viewport, smoothstep fade just past the edge,
   silent beyond.
4. Horizontal offset → pan, capped around ±0.7 (never one ear only).

Why screen space:

- Zoom works automatically — zooming out pulls distant units on screen.
- Isometric projection is already handled.
- Sounds just off the edge stay faintly audible, hinting at nearby activity.

```ts
// src/spatial.ts — pure, easy to test
export const FULL_RADIUS = 1.0 // viewport plays at full volume
export const SILENT_RADIUS = 1.6 // silent past this
const MAX_PAN = 0.7

export interface Spatial {
  gain: number
  pan: number
}

export function spatialize(
  sx: number,
  sy: number,
  viewW: number,
  viewH: number,
  zoom: number,
): Spatial {
  const nx = (sx - viewW / 2) / (viewW / 2)
  const ny = (sy - viewH / 2) / (viewH / 2)
  const d = Math.hypot(nx, ny)
  const t = clamp01((SILENT_RADIUS - d) / (SILENT_RADIUS - FULL_RADIUS))
  const falloff = t * t * (3 - 2 * t) // smoothstep
  return { gain: falloff * zoomGain(zoom), pan: clamp(nx, -MAX_PAN, MAX_PAN) }
}

/** Zoomed out feels "further away": 0.5 → 0.6, 1+ → 1. */
const zoomGain = (zoom: number) => Math.min(1, 0.2 + 0.8 * zoom)
```

`SoundPlayer` method alongside `playSound`:

```ts
playSoundAt(sound: Sound, at: Spatial): void {
  if (!this.zzfx || this.muted || this.settings.muted) return
  if (at.gain < 0.01) return // skip entirely: no sample build, no CPU
  const samples = this.samplesFor(sound) // cache buildSamples per Sound
  this.zzfx.ZZFX.playSamples([samples], at.gain, 1, at.pan)
}
```

`Game` does tile → screen with its camera and calls
`sound.playSoundAt(ROBOT_ARRIVE, spatialize(...))`, keeping `SoundPlayer`
camera-agnostic. Add `playSamples` / `buildSamples` to `src/types/zzfx.d.ts`.

## Details

- **Cache samples.** `zzfx()` rebuilds the waveform every call; memoize
  `buildSamples(...)` per `Sound`.
- **Limit concurrent copies.** Cap N copies of a sound per short window, or scale
  each by ~`1/√count`, so 20 robots aren't 20× as loud.
- **Looping sounds** (drills, machinery, army march) need gain/pan updated as the
  camera moves. Keep their gain/panner nodes and update on camera move with
  `setTargetAtTime` to avoid clicks. One-shots compute once at start.
- **Optional distance muffling.** A lowpass that closes with distance reads as
  "far away" better than volume alone. Requires building source → filter → gain →
  pan ourselves (same Web Audio pattern as `ambience.ts`) since `playSamples`
  connects straight to the destination.
- **Keep some sounds non-spatial.** Wind ambience and UI clicks stay as-is; only
  in-world sounds are positioned.

## Testing

`spatialize` is pure maths — cover it fully. Positioned playback reuses the fake
zzfx module `sound.test.ts` already injects.

## First targets

`ROBOT_ARRIVE`, `ARMY_MAN_MARCH`, `TERRAFORM_SOUNDS`.
