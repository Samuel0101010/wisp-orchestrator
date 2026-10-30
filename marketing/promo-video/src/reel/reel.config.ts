// The 25-second Instagram-reel timeline (9:16). Hard-cut energy: seven beats,
// each sized in frames @ 30fps, overlapping by REEL_TRANSITION (TransitionSeries).
// Retention arc: hook (open loop) → crew → plan → live run → payoff → brand → CTA.
export const REEL_TRANSITION = 8;

export const REEL_BEATS = {
  hook: 78, // "I typed one sentence." + the brief typing itself
  crew: 112, // six agents pop in with roles
  plan: 100, // the DAG draws itself
  run: 168, // kanban cards hop, counters race — the centrepiece
  shipped: 116, // MERGED ✓ stamp + the real finished app
  brand: 76, // wordmark
  cta: 148, // GitHub search bar types "wisp-orchestrator"
} as const;

export const REEL_ORDER = ['hook', 'crew', 'plan', 'run', 'shipped', 'brand', 'cta'] as const;

export const REEL_FRAMES =
  REEL_ORDER.reduce((sum, k) => sum + REEL_BEATS[k], 0) -
  (REEL_ORDER.length - 1) * REEL_TRANSITION; // = 750 → exactly 25.0s @ 30fps

// Instagram UI overlays the bottom ~280px (caption/actions) and top ~180px.
// Keep critical text inside this vertical band.
export const SAFE_TOP = 200;
export const SAFE_BOTTOM = 300;
