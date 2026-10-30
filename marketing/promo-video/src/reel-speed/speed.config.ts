// "One run. 25 seconds." — the light-mode time-lapse reel: a real WISP run
// compressed, with a run clock racing over the whole video and freezing on the
// MERGED stamp. Six beats sized to the narration; total exactly 750 frames.
import { VO_SPEED_FRAMES } from './vo-meta';
import type { VoClip } from '../light/vo';

export const SPEED_TRANSITION = 8;

export const SPEED_BEATS = {
  hook: 126, // the time-lapse framing + big run clock
  dispatch: 120, // three agents grab tasks
  build: 118, // worktree lanes race, line counter ticks
  retry: 124, // a gate fails → auto-retry → green
  merged: 138, // MERGED stamp, the clock freezes
  cta: 164, // "imagine an hour" + GitHub search
} as const;

export const SPEED_ORDER = ['hook', 'dispatch', 'build', 'retry', 'merged', 'cta'] as const;

export const SPEED_FRAMES =
  SPEED_ORDER.reduce((sum, k) => sum + SPEED_BEATS[k], 0) -
  (SPEED_ORDER.length - 1) * SPEED_TRANSITION; // = 750 → exactly 25.0s @ 30fps

// Global scene starts: 0, 118, 230, 340, 456, 586.
const VO_FROM = [4, 126, 238, 348, 464, 594] as const;

export const SPEED_VO: VoClip[] = VO_FROM.map((from, i) => ({
  src: `audio/vo-speed/vo-${i + 1}.wav`,
  from,
  dur: VO_SPEED_FRAMES[i],
}));

// The compressed run: the clock counts 0:00 → 12:46 (a real ~13-minute run)
// non-linearly across the reel and freezes exactly on the MERGED stamp.
export const RUN_SECONDS = 766; // 12:46
export const CLOCK_FREEZE_FRAME = 476; // merged scene start (456) + stamp hit (20)
