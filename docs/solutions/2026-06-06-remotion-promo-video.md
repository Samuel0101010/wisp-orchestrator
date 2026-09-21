---
date: 2026-06-06
tags: [remotion, video, windows, motion-design, screenshots]
files:
  - marketing/promo-video/src/Promo.tsx
  - marketing/promo-video/src/scenes.config.ts
  - marketing/promo-video/scripts/capture-dark-screens.mjs
  - marketing/promo-video/scripts/make-music.mjs
  - eslint.config.js
  - .prettierignore
related:
  - 2026-06-04-dashboard-ux-overhaul-and-e2e-a11y-cascade.md
  - 2026-05-31-wisp-live-ui-testing-gotchas.md
  - 2026-06-11-instagram-reel-remotion-vertical.md
---

# A Remotion promo video for WISP: Windows binaries, dark re-capture, and pro pacing

## Problem

Build a modern promo video that shows how the plugin works and what it can do —
"really good and modern." Three rounds of feedback drove it: the first cut was an
empty/dark template; the second filled the frame but **front-loaded every scene**
(all motion in the first ~1.5s, then a static hold); only the third "used the
time" like a real ad.

## Root cause / what actually mattered

- **Standalone project, but the repo gates scan everything.** The video is a
  self-contained Remotion app under `marketing/promo-video/` (its own
  `package.json`/`node_modules`, outside the `apps/* packages/* tests/*` pnpm
  workspace). But `lint` is `eslint .` and `format:check` is `prettier --check .`
  — both walk the **whole repo**. So a new top-level dir breaks the gates unless
  ignored: add `marketing/**` to `eslint.config.js` `ignores` and `marketing` to
  `.prettierignore`.
- **Remotion 4 on Windows needs per-OS native binaries that npm silently skips.**
  Rendering failed with `Cannot find module '@rspack/binding-win32-x64-msvc'`
  then `'@remotion/compositor-win32-x64-msvc'`. npm drops these optional platform
  packages. Fix: install them explicitly at the **matching version** — note the
  rspack binding tracks `@rspack/core`'s version (1.7.6), NOT Remotion's (4.0.x).
- **`npx remotion upgrade` is itself broken on Windows.** It dies with
  `spawn npm ENOENT` (can't find `npm` to shell out). But it first **prints the
  exact `npm i --save-exact ...` list** it wanted to run — just run that yourself.
- **Front-loaded animation is the amateur tell.** Spring-in-at-delay-X then freeze
  reads as a slideshow. The fix is choreography across the *whole* scene
  duration + continuous motion + momentum transitions (below).

## Solution

- **Dark screenshots without clobbering the README's light ones:** a dedicated
  `capture-dark-screens.mjs` (own `OUT_DIR`, theme seeded into the `wisp-ui`
  zustand-persist key before paint) run against the dashboard booted with
  `WISP_MOCK_CLI=1` — the mock skips the auth probe so the v2.1.0 **AuthBanner
  stays hidden** in every shot.
- **Pacing redesign (the thing that made it look professional):**
  - Spread reveals across each scene's full duration (e.g. 6 crew agents enter
    one-by-one over ~4s; the plan DAG builds node-by-node over ~6s; live tasks run
    Queued→Running→Passed across the whole scene and end on "Done ✓").
  - A scene-long camera push (`Stage`: slow scale + drift) so nothing freezes.
  - Momentum transitions between scenes via `@remotion/transitions`
    (`TransitionSeries` with `fade()`/`slide()`), over one continuous animated
    backdrop. Composition duration = `sum(scenes) - 6 * TRANSITION`.
- **License-free score:** `make-music.mjs` synthesises a warm pad vamp + soft
  pulse with an intensity envelope keyed to the edit (sparse intro → full under
  live/montage → settle on CTA). Generated, not recorded — fully swappable.

## Key snippets

```bash
# remotion upgrade dies on `spawn npm ENOENT` — run its printed list yourself:
npm i --save-exact @remotion/cli@X @remotion/compositor-win32-x64-msvc@X remotion@X ...
# rspack platform binary tracks @rspack/core's version, not Remotion's:
npm install @rspack/binding-win32-x64-msvc@$(node -p "require('@rspack/binding/package.json').version")
```

```js
// Review a video by rendering a dense still grid — bundle ONCE, then renderStill
// in a loop (each `remotion still` CLI call re-bundles ~30s; this doesn't).
const serveUrl = await bundle({ entryPoint: 'src/index.ts' });
const composition = await selectComposition({ serveUrl, id: 'promo-landscape' });
for (const frame of FRAMES) await renderStill({ composition, serveUrl, output, frame });
```

## Verification

Typecheck clean; every scene visually checked in both 16:9 and 9:16 via the still
grid; pacing confirmed at specific frames (crew @14s = 2 of 6 agents in; plan @21s
= half-built; live mid = mixed task statuses; crossfade blend visible at cuts).
Both MP4s render full (1590 frames). Remotion 4.0.472 → 4.0.473.

## Lessons

- **"Use the time."** A pro promo unfolds across each beat's full duration with
  continuous motion; an amateur one dumps everything in the first second and
  holds. Stagger delays across the scene, add a slow push, transition with
  momentum.
- **Review motion with a frame grid, not hand-picked stills.** Sampling every
  ~1.5s across the timeline surfaces the "everything's already on screen by
  second 1" problem that a few cherry-picked frames hide.
- **On Windows, pin Remotion's platform binaries** (rspack binding + compositor)
  at matching versions; trust the error path and `remotion upgrade`'s printed
  install list over the broken spawn.
- **A standalone sub-project still has to dodge repo-wide gates** (`eslint .` /
  `prettier --check .`): add explicit ignores.
- **Honesty about generated media:** the music is synthesised and unauditioned by
  the author — ship it conservative and one-line-swappable, and say so.
