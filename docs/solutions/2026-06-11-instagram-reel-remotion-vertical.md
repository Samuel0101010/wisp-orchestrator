---
date: 2026-06-11
tags: [remotion, video, instagram-reel, motion-design, audio-synthesis]
files:
  - marketing/promo-video/src/reel/Reel.tsx
  - marketing/promo-video/src/reel/reel.config.ts
  - marketing/promo-video/src/reel/scenes/ReelHook.tsx
  - marketing/promo-video/src/reel/scenes/ReelRun.tsx
  - marketing/promo-video/scripts/make-reel-music.mjs
  - marketing/promo-video/src/Root.tsx
related:
  - 2026-06-06-remotion-promo-video.md
  - 2026-06-12-light-mode-reels-with-voiceover.md
---

# 25s-Instagram-Reel (9:16) als zweite Composition im bestehenden Remotion-Projekt

## Problem

Ein virales 25-Sekunden-Reel (1080×1920) für Instagram, das WISP zeigt und die
Zuschauer bis zum Ende hält + zur GitHub-Suche treibt. Das bestehende
Promo-Video ist eine 98s-Produkt-Tour — falsches Format, falsche Pacing-Logik.

## Root cause / was wirklich zählte

- **Kein neues Projekt nötig**: `marketing/promo-video/` (Remotion 4.0.473 inkl.
  der Windows-Binary-Pins aus der 2026-06-06-Session) trägt beliebig viele
  Compositions. Neue `reel-ig`-Composition in `Root.tsx` registriert — Theme,
  Fonts, KineticText, Backdrop, Avatare, Screenshots alle wiederverwendet.
- **Retention-Bogen statt Feature-Tour**: 7 Beats à 2.5–5.6s mit offener
  Schleife — Hook ("I typed one sentence." + Brief tippt sich), Crew (6 Agenten
  poppen), Plan (DAG zeichnet sich), Live-Run (Kanban-Karten hüpfen, Counter
  rasen), Payoff (MERGED-Stempel + echte App = Auflösung des Hooks), Brand, CTA
  (GitHub-Suchleiste tippt exakt `wisp-orchestrator`).
- **9:16 füllt sich nicht von selbst**: Der erste Frame-Grid-Pass zeigte bei 3
  von 7 Szenen ein leeres unteres Drittel. Hochformat braucht bewusst
  überdimensionierte Karten/Diagramme (Avatare 144px, DAG 950px hoch,
  Kanban 790px) — Querformat-Layouts mittig skaliert wirken verloren.

## Solution

- `src/reel/` mit eigener `reel.config.ts` (Beat-Dauern in Frames, Summe −
  6×TRANSITION = exakt 750 Frames = 25.0s @30fps) + 7 Szenen + `Reel.tsx`
  (TransitionSeries, slide-from-bottom = natives Reel-Gefühl, fade nur um den
  Payoff).
- Beat-getriebene, lizenzfreie Musik: `scripts/make-reel-music.mjs` — 124 BPM,
  Four-on-the-floor, Sidechain-Duck, Riser + Impact exakt auf dem
  MERGED-Stempel (Frame 442 → 14.73s, Anker-Konstanten aus reel.config
  gespiegelt), kurzer Beat-Dropout danach.
- Render: bestehende remotion.config (PNG-Frames + CRF 16) → `npm run
  render:reel` → `out/wisp-reel-ig.mp4` (9.4 MB, H.264 + AAC).

## Key snippets

```js
// Event-basiertes Audio-Rendering: jedes Hit schreibt nur sein eigenes Fenster
// in den Buffer — per-Sample-Loops über alle ~400 Events wären in Node zu langsam.
function addEvent(buf, t0, durS, fn) {
  const s0 = Math.max(0, Math.floor(t0 * SR));
  const s1 = Math.min(N, Math.floor((t0 + durS) * SR));
  for (let n = s0; n < s1; n++) buf[n] += fn(n / SR - t0);
}
// Musik-Anker = Frame-Starts der Szenen: const T_STAMP = 442 / 30;
```

```bash
# Verifikation am MP4 selbst (Remotion bündelt ffmpeg/ffprobe):
npx remotion ffprobe out/wisp-reel-ig.mp4          # 25.05s, 1080x1920, 30fps
npx remotion ffmpeg -ss 14.85 -i out/wisp-reel-ig.mp4 -frames:v 1 out/verify.png
```

## Verification

`tsc --noEmit` sauber; 31-Frame-Grid über die ganze Timeline visuell geprüft
(2 Iterationen: Bottom-Empty-Fix + Headline-Umbrüche); finales MP4 per ffprobe
(25.05s / 1080×1920 / 30fps / AAC stereo) + 3 extrahierten Frames aus der
fertigen Datei bestätigt. Musik: Peak 0.59, kein Clipping.

## Lessons

- **Eine zweite Composition schlägt ein zweites Projekt** — die teuren
  Windows-Lektionen (Binary-Pins, eslint/prettier-Ignores) gelten weiter.
- **Frame-Grid zuerst auf Füllgrad prüfen, nicht nur auf Motion**: das
  Leere-Drittel-Problem sieht man in keinem Einzel-Still.
- **Instagram-Safe-Areas**: unten ~280px (Caption/Actions), oben ~180px —
  kritischen Text in die Mitte; der ProgressBar am unteren Rand ist Deko.
- **Deterministisches Rauschen** (LCG statt Math.random) macht den Audio-Render
  reproduzierbar.
- Musik ist synthetisiert und ungeprüft vom Autor — beim Upload ggf. gegen
  IG-Trend-Audio tauschen (Datei-Swap: `public/audio/reel-theme.wav`).
