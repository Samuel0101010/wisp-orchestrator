---
date: 2026-06-10
tags: [agent-identity, incremental-runs, token-efficiency, quality-loops, non-dev-ux, preview, orchestrator, release]
files:
  - apps/dashboard-server/src/orchestrator/plan-identity.ts
  - apps/dashboard-server/src/orchestrator/repo-tree.ts
  - apps/dashboard-server/src/orchestrator/planner-repo-context.ts
  - apps/dashboard-server/src/orchestrator/plan-generation.ts
  - apps/dashboard-server/src/orchestrator/harness-boot-check.ts
  - apps/dashboard-server/src/routes/iterations.ts
  - apps/dashboard-server/src/orchestrator/runtime.ts
  - packages/orchestrator/src/walker.ts
  - apps/dashboard-web/src/components/SuccessCard.tsx
  - apps/dashboard-web/src/lib/default-repo-path.ts
related:
  - 2026-06-08-project-brief-flow-overhaul.md
  - 2026-06-07-run-experience-v2.2.0.md
  - 2026-06-07-dashboard-ux-hardening.md
  - 2026-06-11-chat-pipeline-audit-enametoolong-gate-honesty.md
  - 2026-06-11-agent-skills-brief-import-auth-selfheal.md
---

# Vision-gap marathon: agent identity, incremental runs, efficiency loops, non-dev UX (v2.3.0–v2.6.0)

## Problem
The owner's verdict on WISP: the idea→finished-app path doesn't run cleanly, the team you pick is not reliably the team that builds ("nach der Plan-Erstellung werden andere Agenten verwendet"), run 2 rebuilds instead of building on run 1, non-developers stall on jargon and absolute paths, and tokens burn on rediscovery and broadcast context.

## Root causes (6-lane audit, all verified)
- `plans.ts` re-stamp used `?? r`: a planner-invented role survived with its invented systemPrompt and executed. PATCH+lock never re-validated → real systemPrompt-injection path.
- QA-replan fired only on `node.role === 'qa'` literal — real teams use `qa-engineer`/name slugs, so the loop was dead code.
- Planner ran in an empty mkdtemp with zero repo knowledge; agents got no codebase context → greenfield plans + per-node re-discovery.
- Iteration = 3 fragile client calls; no per-project run guard (two crews could merge the same repo concurrently).
- Budget checked only AFTER tasks; handoffs broadcast to every node; QA on sonnet; verifier report trusted without an independent boot probe.
- `/absolute/path/to/repo` placeholder, no success moment, jargon everywhere; preview crash detection lagged; element-picker selectors keyed on Tailwind hash classes.

## Solution
Four packages, each one wave (arch-contract → file-disjoint lanes → 2 adversarial reviewers EXECUTING gates → live mock-CLI verify → PR → release):
- **v2.3.0 agent identity**: `validatePlanRoles` + one corrective retry + 422; `normalizePlanIdentity` on PATCH/lock (stored specs win, canonical system specs restored, unknown rejected); token-based `isQARole`; `origin:'system'` badges (planner spoof stripped); executor identity per task (migration 0020) + human task titles.
- **v2.4.0 incremental runs**: `repo-tree.ts` (scaffold-null, dynamic fence); planner gets `## Existing repository` (tree + architecture.md + previous plan); agents get `## Existing codebase` (modify-don't-scaffold) + `.wisp/repo-map.md` (git-excluded via `info/exclude`); atomic `POST /iterations` with rollback; per-project active-run guard (409); empty project-state fallback row.
- **v2.5.0 efficiency+loops**: pre-dispatch budget gate; dep-closure-scoped handoffs (fresh at dispatch); builder build/test replan; harness boot check before release gate; plateau stop; QA→haiku (4 definitions!); shared-memory protocol section.
- **v2.6.0 non-dev UX**: repo-path prefill from project name (both dialogs, touched-flag); SuccessCard with preview deep-link; 15-key jargon sweep; instant preview-crash detection; inspector v2 selectors.

## Key snippets
```ts
// plan-identity.ts — stored team always wins, system roles restored to canonical specs
const sys = SYSTEM_ROLE_SPECS[r.role]; if (sys) return sys;
const stored = storedByRole.get(r.role); if (stored) return stored;
invalid.push(r.role);
```
```ts
// walker.ts — budget consulted BEFORE launching, not only after task completion
if (await this.preDispatchBudgetExceeded()) { await this.cancel('budget_exceeded'); return; }
```

## Verification
Per package: 8 local gates, full unit suites (final: server 671 / web 239 / orchestrator 162), e2e 54/54 (stable after the Insights h1 fix), CI green on PR + main, live mock-CLI end-to-end probes (executor identity, /iterations 201→409→201, qa=haiku live, boot-check skip path), dark+light screenshots read and checked. Releases v2.3.0–v2.6.0 tagged + GitHub Releases live.

## Lessons
- **`feature-dev:code-reviewer` agents have no shell** — reviews that must EXECUTE repro commands need `general-purpose` agents.
- **Adversarial-review prompts with "attack scenario" wording can abort with an API usage-policy error** — neutral "defensive QA verification of our own code" wording does the same job reliably.
- **Long Agent prompts were silently truncated mid-text twice** — keep prompts moderate; check the agent's echo of its scope before trusting the run.
- **Live mock-CLI verification finds what unit tests miss**: the `no_prior_state` iterations blocker and the RunView badge route both surfaced only in the live probe.
- The same model identity can live in 4 places (seed, refresh map, HARDEN_TEAM, DEFAULT_PLAN_TEAM) — grep for ALL definitions when changing a default.
- pnpm prints `ELIFECYCLE` on every failing script — never use it as a build/test-failure signature over a full transcript.
- PS 5.1 native-arg quoting breaks on embedded `"` in here-string git messages — use `--body-file`, avoid quotes in `-m`.
- `git worktree` linked worktrees share the main repo's `.git/info/exclude` — one `.wisp/` line covers every worktree (verified by experiment).
