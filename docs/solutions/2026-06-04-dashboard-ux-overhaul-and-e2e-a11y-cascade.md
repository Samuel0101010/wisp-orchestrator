---
date: 2026-06-04
tags: [accessibility, axe-core, wcag-contrast, e2e-playwright, design-tokens, react-flow]
files:
  - apps/dashboard-web/src/styles/wisp-theme.css
  - tests/e2e/a11y.spec.ts
  - apps/dashboard-web/src/routes/Chat.tsx
  - apps/dashboard-web/src/routes/PlanEditor.tsx
  - apps/dashboard-web/src/components/plan/PlanCanvas.tsx
  - apps/dashboard-web/src/routes/Goap.tsx
related:
  - 2026-05-31-dashboard-i18n-audit-fix-round.md
  - 2026-06-01-dashboard-confidence-audit-round2.md
  - 2026-05-31-wisp-live-ui-testing-gotchas.md
  - 2026-06-01-goap-planner-solver-and-ui-hardening.md
  - 2026-06-06-remotion-promo-video.md
  - 2026-06-10-dashboard-responsive-sweep-overlap-detector.md
---

# Dashboard UX/a11y overhaul + the 4-cycle axe e2e cascade the aurora removal unmasked

## Problem
A full surface-by-surface design/UX/accessibility pass across the whole dashboard (shared layer + 13 surfaces, PR #88). The painful part: after the **aurora background was removed** (a DESIGN.md requirement), the e2e `a11y.spec.ts` job (axe wcag2a+2aa, serious/critical, 8 pages × en/de) went red and stayed red for **four CI cycles** — each push fixed one violation and revealed the next, because axe only surfaces so many at a time and the test fails on the first non-empty `blocking[]`.

## Root cause
The warm aurora radial wash had been **incidentally lifting borderline elements over WCAG AA 4.5:1**. The muted text tokens are *semi-transparent* (`--wisp-ink-3/4` = warm-white at 0.64/0.46 alpha) and form placeholders are Tailwind's default (`currentColor` at 50%). Composited over the lighter aurora they cleared AA; composited over the flat dark base (`--wisp-bg-0` ≈ `#18130c`) they fell to ~4.26–4.43:1. Two more nested issues were masked behind the contrast fails: home KPI cards were scanned **mid-entry-animation** (a staggered `wisp-fade-up … backwards` opacity fade caught at transient low opacity, down to ~1.1:1), and an earlier a11y add put `aria-expanded` on the chat composer **textbox**, which `aria-allowed-attr` forbids.

## Solution
Four deterministic fixes, each verified before the next:
1. **Token contrast** — bump the dark muted alphas (`ink-3` 0.64→0.70, `ink-4` 0.46→0.56) so small captions clear AA on the flat base on their own.
2. **Mid-animation contrast** — the a11y spec now lets entry animations settle (`await getAnimations()`, filtered to finite, 1500 ms cap) before scanning; and the `prefers-reduced-motion` override now zeroes `animation-delay` (a `backwards`-filled stagger otherwise holds opacity:0 for the whole delay).
3. **Placeholder contrast** — explicit `::placeholder { color: var(--wisp-ink-4); opacity: 1 }` instead of the Tailwind default that sat exactly on the 4.5 edge (so it flaked: chat-de failed while chat-en passed at the *identical* value).
4. **`aria-allowed-attr`** — the @-mention composer adopts the WAI-ARIA **combobox** pattern (`role="combobox"` + `aria-autocomplete="list"` + `aria-expanded` toggled together) only while the popup is open; a plain textbox otherwise.

The overhaul itself also fixed real bugs: a **P1 plan-corruption** (Plan-Editor role `<select>` hardcoded 3 roles → silently overwrote any other role; now the option list is the de-duped union of canonical + plan + node roles), **mis-anchored plan edges** (the custom React-Flow node rendered zero `<Handle>`s → edges anchored to the node origin; add a target Top + source Bottom handle with no id), and removed **fabricated metrics** (GOAP `round(cost/4) min` ETA, Prompt-Bundles "tokens saved"/$). Each of the 13 surfaces shipped as one CI-green commit with a 3-lens adversarial review (correctness / a11y+i18n / contract-honesty) + Chrome-DevTools live verify.

## Key snippets
```css
/* wisp-theme.css — small captions must clear AA on the flat dark base */
--wisp-ink-3: rgba(246, 240, 230, 0.7);   /* was 0.64 */
--wisp-ink-4: rgba(246, 240, 230, 0.56);  /* was 0.46 */

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important; /* else `backwards` holds opacity:0 */
  }
}
::placeholder { color: var(--wisp-ink-4); opacity: 1; } /* not the 50% default */
```
```ts
// a11y.spec.ts — scan the settled page, not a transient animation frame
await page.locator('[data-testid="sidebar-mission-control"]').waitFor();
await page.evaluate(() => new Promise<void>((resolve) => {
  void Promise.allSettled(
    document.getAnimations()
      .filter((a) => (a.effect?.getTiming().iterations ?? 1) !== Infinity)
      .map((a) => a.finished),
  ).then(() => resolve());
  setTimeout(resolve, 1500); // cap — infinite pulse loops never finish
}));
```
```tsx
// Chat.tsx — aria-expanded is only valid on a combobox, not a plain textbox
const mentionOpen = mentionQuery !== null && mentionCandidates.length > 0;
<textarea
  role={mentionOpen ? 'combobox' : undefined}
  aria-autocomplete={mentionOpen ? 'list' : undefined}
  aria-expanded={mentionOpen ? true : undefined}
  aria-controls={mentionOpen ? 'chat-mention-listbox' : undefined}
/>
```

## Verification
- Local e2e a11y, run twice for stability: `pnpm --filter @wisp/e2e exec playwright test a11y` → **16/16 pass, 0 contrast + 0 aria-allowed-attr violations** both runs.
- In-browser axe-style probe of the muted tokens (composite-over-effective-bg): t-faint 5.75:1, t-eyebrow 8.38:1, placeholder 5.79:1.
- PR #88 **squash-merged to main (`2ef1bcb`)**; main CI `verify` + `e2e` both green (7m4s).

## Lessons
- **Removing/altering a background can break WCAG AA.** Semi-transparent text tokens composite against whatever is behind them; a wash that was decorative was also load-bearing for contrast. After any background change, re-check muted-text contrast.
- **axe masks nested violations** — a green local unit run (`pnpm test`/vitest) tells you nothing about the e2e axe job. **Run it locally before pushing**: `pnpm --filter @wisp/e2e exec playwright test a11y`. It rebuilds the production bundle and scans the real DOM; it caught four issues vitest never could, and would have saved four red CI cycles.
- **A borderline ~4.4:1 reads as a *flake*, not a hard fail** (it passed for one locale and failed for the other at the same value). Fix contrast with **margin** (~5+:1), never to the 4.5 edge.
- **axe scans transient animation frames.** Staggered opacity entry animations (`backwards` fill + delay) get caught mid-fade. Let animations settle before scanning, and make the reduced-motion override zero the `animation-delay`, not just the duration.
- **`gh run watch --exit-status` only reports the real CI status if it is the LAST command in the chain.** A trailing `| tail` / `; rm` / `; echo` makes the shell report that command's exit (0), masking a red run — I twice mistook a failed run for green this way.
- Trade-offs taken (documented in the PR): kept TeamBuilder's up/down reorder buttons (removing them regresses keyboard reorder + breaks tests) and ProjectDetail's two New-Run CTAs (they live on different inner tabs, never co-visible).
