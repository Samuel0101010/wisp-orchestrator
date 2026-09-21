---
date: 2026-06-12
tags: [remotion, video, instagram-reel, light-mode, voiceover, piper-tts, motion-design]
files:
  - marketing/promo-video/src/light/theme.ts
  - marketing/promo-video/src/light/primitives.tsx
  - marketing/promo-video/src/reel-idea/idea.config.ts
  - marketing/promo-video/src/reel-speed/speed.config.ts
  - marketing/promo-video/src/reel-speed/RunClock.tsx
  - marketing/promo-video/scripts/make-reels-voice.mjs
  - marketing/promo-video/scripts/make-light-reels-music.mjs
related:
  - 2026-06-11-instagram-reel-remotion-vertical.md
  - 2026-06-06-remotion-promo-video.md
---

# Zwei Light-Mode-Reels mit Voiceover: VO-first-Sizing und ein persistenter Overlay-Timer

## Problem

Zwei weitere 25s-Instagram-Reels (9:16) für WISP — diesmal Light Mode statt
Dark, mit professioneller Stimme, beide auf "Leute wollen das BENUTZEN"
optimiert. Das dunkle Reel (2026-06-11) lieferte Struktur-Bausteine, aber
weder helle Primitives noch eine Reel-taugliche VO-Pipeline.

## Root cause / was wirklich zählte

- **VO-first, nicht Visual-first**: Bei einem fixen 750-Frame-Budget müssen
  die Beat-Dauern aus den realen Clip-Längen kommen. Reihenfolge: VO-Zeilen
  schreiben → Piper rendern → Frame-Längen messen (`vo-meta.ts`
  auto-generiert) → Beats = VO + Padding so verteilen, dass
  `sum(beats) − n×TRANSITION = 750`. Erst danach Szenen bauen.
- **Die Voice-Pipeline existierte schon**: `.tts/` (gitignored) enthält
  piper.exe + `en_US-ryan-high` aus der Promo-Video-Session. Gleiche Stimme =
  Markenkonsistenz; `--length_scale 0.95` gibt Reel-Energie. Kein neues
  Tool nötig.
- **Light Mode ist keine Farbinversion**: eigene `LIGHT`-Palette
  (Creme-Papier `#FAF3E3`, warme Tinte `#2E2113`, Akzent-TEXT-Varianten wie
  `coralText #C2603C` extra abgedunkelt für Kontrast auf hell) + warme
  Schatten (`rgba(96,66,38,…)` statt Schwarz) + heller Backdrop mit
  Weiß-Wash oben statt Vignette-Dunkelheit. Neon-Glows (`boxShadow: 0 0
  24px <color>`) funktionieren auf hell NICHT — ersatzlos streichen.

## Solution

- `src/light/{theme,primitives}.tsx` (LightBackdrop/Vignette/ProgressBar) +
  `src/light/vo.ts` (`makeMusicVolume` — Musik-Duck unter jedem VO-Fenster).
- Reel "idea" (Non-Dev-Angle): Can't code? → Klartext-Brief tippt →
  Crew → DAG → Kanban → echte App (Crop aus `preview-box-light.png` via
  Scale+Translate in einem overflow-hidden-Rahmen) → 3 Install-Befehle als
  dunkle Terminal-Karte (dunkles Terminal auf Creme = Kontrast-Anker).
- Reel "speed" (Time-lapse-Angle): "One real run, compressed into 25
  seconds" — **RunClock als persistenter Overlay AUSSERHALB der
  TransitionSeries**: rast nichtlinear 0:00→12:46 (`t^1.6`-Easing), dockt
  vom Hook-Hero zur Top-Pille und friert exakt auf dem MERGED-Stempel
  (Frame 476) grün ein. Szenen slide-n darunter durch; der Timer bleibt.
- Drama-Beat mit Ehrlichkeit: ein Gate FAILT on camera → auto-retry →
  grün. Konflikt+Auflösung mitten im Reel hält Retention und zeigt das
  Retry-Feature.
- Musik: ein Script, zwei Configs (116 BPM freundlich / 132 BPM treibend
  mit Clock-Tick-Perkussion als Themenelement), Anker auf Payoff-Frames,
  Riser+Impact+Drop-out wie im dunklen Reel.

## Key snippets

```ts
// Screenshot-Crop ohne Bildbearbeitung: Fenster (CROP) aus dem PNG isolieren
const SCALE = FRAME_W / CROP.w;
<div style={{ width: FRAME_W, height: CROP.h * SCALE, overflow: 'hidden', position: 'relative' }}>
  <Img src={staticFile('…')} style={{ position: 'absolute', width: IMG_W * SCALE,
    left: -CROP.x * SCALE, top: -CROP.y * SCALE }} />
</div>
```

```ts
// Commit-Dots exakt auf der Balkenkante: out-cubic-Ramp invertieren
const tNorm = 1 - Math.pow(1 - cAt, 1 / 3);
const hitFrame = rampStart + tNorm * (rampEnd - rampStart);
```

## Verification

`tsc --noEmit` sauber; 25-Frame-Grid je Reel + 11 Verify-Stills nach den
Fixes; finale MP4s per `npx remotion ffprobe` (25.05s / 1080×1920 / 30fps /
AAC) + extrahierte Frames aus den fertigen Dateien. Musik-Peaks 0.50/0.53.

## Lessons

- **VO-Längen vor Beat-Design messen** — Piper-Sekunden sind nicht
  schätzbar (idea-CTA-Zeile: 4.32s; geplant ~4.5s — Glück, nicht Können).
- **Persistente Overlays gehören NEBEN die TransitionSeries**, nicht in
  Szenen: der RunClock überlebt so alle Slides und kann global auf
  Composition-Frames animieren (dock/freeze an globalen Ankern).
- **SVG-Elemente ohne Entrance-Animation sind sofort sichtbar** — bei
  scene-relativen Anim-Ankern (`STAMP_AT + 58`) jedes statische Element
  (Ring, `<text>`) explizit per opacity an die Draw-Ramps koppeln.
- **inOut-Easing auf Fortschrittsbalken liest sich als "hängt"** in kurzen
  Szenen — out-cubic startet sichtbar und verkauft Geschwindigkeit.
- Ein Counter, der die erste Szenenhälfte auf 0 steht (`ramp ab 0.45*dur`),
  wirkt kaputt — Ramps für sichtbare Zahlen früh starten (0.2*dur).
- Terminal-Befehlszeilen: JetBrains Mono ≈ 0.6em/Zeichen — 61-Zeichen-Zeile
  braucht ≤22px in einer 980px-Karte. Vorrechnen statt nachreparieren.
