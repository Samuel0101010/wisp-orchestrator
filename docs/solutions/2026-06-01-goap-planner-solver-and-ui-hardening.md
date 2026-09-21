---
date: 2026-06-01
tags: [goap, dijkstra, fastify, chrome-devtools-mcp, i18n]
files:
  - packages/orchestrator/src/goap.ts
  - apps/dashboard-server/src/routes/goap.ts
  - apps/dashboard-web/src/routes/Goap.tsx
  - apps/dashboard-web/src/i18n/locales/de/common.json
  - apps/dashboard-web/src/i18n/locales/en/common.json
related:
  - 2026-05-31-wisp-live-ui-testing-gotchas.md
  - 2026-06-01-dashboard-confidence-audit-round2.md
  - 2026-05-31-dashboard-i18n-audit-fix-round.md
  - 2026-06-04-dashboard-ux-overhaul-and-e2e-a11y-cascade.md
  - 2026-06-04-locale-json-stringify-prettier-objectwrap.md
---

# GOAP Planner: an uncapped A* that froze the server + an inadmissible heuristic that returned wrong plans

## Problem
The `/goap` tab's planner (`planGoap`) ran a synchronous A* with **no expansion
cap**, re-sorted the entire open list every iteration, and cloned the full path
array on every push. An unreachable goal or ~13 independent boolean actions
enumerated a 2^n state space inside the Fastify request handler (~47s at n=13)
and **pinned the single Node event loop** — every other dashboard request and
WS stream stalled. Separately, with a `cost: 0` or multi-effect action the
planner returned a **non-cheapest** plan, contradicting the tab's "shortest
sequence" promise.

## Root cause
1. **DoS / hang:** no node/iteration/time bound anywhere in the chain — not in
   `planGoap`, not on the Fastify server (no `requestTimeout`), not on the web
   client (`apiFetch` had no `AbortController`). Node is single-threaded, so a
   long synchronous search blocks the whole event loop, not just `/api/goap/plan`.
2. **Wrong plans:** the heuristic counted unsatisfied goal predicates (+1 each).
   That is **inadmissible** whenever a single action satisfies multiple goal
   predicates *or* has cost 0 — it overestimates the true remaining cost. A*
   returns the goal node at *pop* time, so an inadmissible heuristic can pop a
   suboptimal goal before a cheaper path is expanded. Multi-effect actions are
   intrinsic to GOAP, so the heuristic cannot be made admissible cheaply.

## Solution
Rewrote `planGoap` as **uniform-cost search (Dijkstra, h = 0)** — admissible by
construction for all non-negative costs, so it is provably optimal for cost-0
and multi-effect actions alike. Backed by a **binary min-heap** (O(log n) pop
vs the old O(n log n) per-iteration sort), **best-g dedup at insertion**,
**parent back-pointers** (no per-push path clone), and a hard **`maxExpansions`
cap** (default 50_000) that throws a typed `GoapBudgetExceededError`. The route
maps that error to **HTTP 422 `{error:'search_exhausted'}`**; the UI shows a
"search space too large" message instead of the misleading "no plan exists".
Plus a swarm of frontend robustness/a11y fixes (see Lessons).

## Key snippets
Dijkstra core — goal test at pop, dedup at insertion, hard cap:
```ts
// packages/orchestrator/src/goap.ts
export class GoapBudgetExceededError extends Error { /* readonly expansions */ }
const DEFAULT_MAX_EXPANSIONS = 50_000;

// ... binary min-heap of node indices keyed on g; bestG: Map<stateKey, number>
let expansions = 0;
while (heap.length > 0) {
  const cur = nodes[pop()]!;
  const best = bestG.get(key(cur.state));
  if (best != null && cur.g > best) continue;        // lazy deletion
  if (goalMet(cur.state, input.goal)) return reconstructViaParents(cur); // optimal at pop (h=0)
  if (++expansions > maxExpansions) throw new GoapBudgetExceededError(maxExpansions);
  for (const a of input.actions) {
    if (!preMet(cur.state, a.preconditions)) continue;
    const g = cur.g + a.cost, nk = key(applyEffects(cur.state, a.effects));
    const prev = bestG.get(nk);
    if (prev != null && prev <= g) continue;          // dedup at insertion
    bestG.set(nk, g); /* push child node with parent back-pointer */
  }
}
```
Route maps the typed error (no behavioral change to the happy path):
```ts
// apps/dashboard-server/src/routes/goap.ts
try { /* planGoap(...) */ } catch (err) {
  if (err instanceof GoapBudgetExceededError) { reply.code(422); return { error: 'search_exhausted' }; }
  throw err;
}
// + actions: z.array(actionSchema).max(200)  // defense-in-depth
```
**Testing gotcha** — driving a React-controlled `<textarea>` from Chrome
DevTools MCP. The `fill` tool (and a bare `.value =`) sets the DOM value but
desyncs React's internal value-tracker, so `onChange` never fires and state
never updates. Use the native prototype setter + an `input` event, and if the
tracker is already poisoned, fire an intermediate distinct value first:
```js
const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
const fire = v => { setter.call(ta, v); ta.dispatchEvent(new Event('input', { bubbles: true })); };
fire('[]');            // distinct intermediate value so React registers a *change*
fire(targetJsonValue); // now onChange fires and React state updates
```
Also: a `<text>` with a `<title>` child has doubled `.textContent` (title +
visible) — assert on the visible text node, not `textContent`.

## Verification
- All 8 gates green; new regression tests: solver (cost-0 optimality,
  multi-effect optimality, budget-cap throw, reachable many-flag), route
  (422 `search_exhausted`, oversized-array 400), unit tests for every new
  helper. Suites: server 526 · web 171 · orchestrator 123 · schemas 53.
- Live via Chrome DevTools on a throwaway v2.0.31 build (separate port + temp
  data dir, to avoid the running server's SQLite lock): `H1→422 in 3.6s`
  (no hang), `M1` cost-0 → optimal `[p1,p2] cost 1`, canvas reflects only
  enabled actions, no "NaN", long-name truncation (−16px vs +115px before),
  `"1 Schritt"` singular aria-label, friendly 422 message, **zero console
  warnings**.
- `gh run watch` green on PR #85 (incl. e2e) and on `main` after squash-merge
  (`55f7a2f`).

## Lessons
- **An unbounded graph search inside a request handler is an availability bug,
  not just a perf nit** — on single-threaded Node it freezes the *whole* server.
  Always cap expansions/iterations and surface a distinct sentinel (typed error
  → 422) so the UI can say "too large" instead of a misleading "no result".
- **A* optimality lives or dies on heuristic admissibility.** Counting
  unsatisfied predicates is inadmissible for multi-effect or cost-0 actions.
  When a cheap admissible heuristic doesn't exist, drop to uniform-cost
  (`h = 0`, Dijkstra) — guaranteed optimal for non-negative costs, and with a
  heap + dedup + cap it's still fast and bounded.
- **Chrome DevTools MCP `fill` does not drive React-controlled inputs** — the
  value-tracker desync means `onChange` never fires. Native setter + `input`
  event, with a distinct intermediate value if the tracker was already set. See
  [[2026-05-31-wisp-live-ui-testing-gotchas]] for the sibling React-Query/runtime
  gotchas.
- **Verify a server fix on a throwaway instance, not the running one** — a
  second `better-sqlite3` process on the same `WISP_DATA_DIR` collides on the
  file lock; use a separate `WISP_PORT` + temp `WISP_DATA_DIR`. (Rebuild the web
  bundle first — bundled `dist/` is gitignored and goes stale.)
- Re-serializing a locale JSON with `JSON.stringify(obj, null, 2) + '\n'` is
  Prettier-*valid* but **expands every collapsed single-line object** (Prettier's
  default `objectWrap: "preserve"` would have kept them collapsed), so it
  produces a noisy, non-surgical diff. For a surgical key add/remove, insert the
  key as text instead — see
  [[2026-06-04-locale-json-stringify-prettier-objectwrap]] and the i18n
  key-scanner in [[2026-05-31-dashboard-i18n-audit-fix-round]].
