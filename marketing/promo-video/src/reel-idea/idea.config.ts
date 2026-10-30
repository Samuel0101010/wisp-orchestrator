// "Can't code? Doesn't matter." — the 25s light-mode reel for non-developers.
// Seven beats sized to the narration (vo-meta.ts), overlapping by
// IDEA_TRANSITION; the sum minus the overlaps is exactly 750 frames = 25.0s.
import { VO_IDEA_FRAMES } from './vo-meta';
import type { VoClip } from '../light/vo';

export const IDEA_TRANSITION = 8;

export const IDEA_BEATS = {
  hook: 126, // "Got an app idea — but can't code?"
  brief: 94, // the idea types itself into a chat composer
  crew: 102, // six agents pop in
  plan: 90, // the DAG draws itself
  build: 114, // kanban cards hop, tests tick green
  payoff: 114, // the finished app slides up
  cta: 158, // three install commands + the ask
} as const;

export const IDEA_ORDER = ['hook', 'brief', 'crew', 'plan', 'build', 'payoff', 'cta'] as const;

export const IDEA_FRAMES =
  IDEA_ORDER.reduce((sum, k) => sum + IDEA_BEATS[k], 0) -
  (IDEA_ORDER.length - 1) * IDEA_TRANSITION; // = 750 → exactly 25.0s @ 30fps

// Global scene starts: 0, 118, 204, 298, 380, 486, 592.
// One VO clip per beat, anchored just after each beat's transition lands.
const VO_FROM = [4, 126, 212, 306, 388, 494, 600] as const;

export const IDEA_VO: VoClip[] = VO_FROM.map((from, i) => ({
  src: `audio/vo-idea/vo-${i + 1}.wav`,
  from,
  dur: VO_IDEA_FRAMES[i],
}));
