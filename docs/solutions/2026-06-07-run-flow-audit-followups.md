---
date: 2026-06-07
tags: [run-flow, repo-init, preview, iteration, brief, adversarial-review]
files:
  - apps/dashboard-server/src/orchestrator/repo-init.ts
  - apps/dashboard-server/src/routes/interview.ts
  - apps/dashboard-server/src/routes/projects.ts
  - apps/dashboard-server/src/routes/runs.ts
  - apps/dashboard-server/src/orchestrator/runtime.ts
  - apps/dashboard-web/src/components/BriefCard.tsx
related:
  - 2026-06-07-run-experience-v2.2.0.md
---

# Run-flow audit follow-ups (PR #98, squash bd3bc71) — 4 findings from the live ZitatDesTages dogfood

## Problem
A full live dogfood (create → team with a built-in **and** a custom agent → run →
preview → iterate → second run) ran clean, but surfaced 4 rough edges:
1. Finalizing the brief showed "PRD konnte nicht geschrieben werden — repo_path_missing";
   the new-project hint promised the folder would be created "now" but it wasn't.
2. The running preview died ("process-died") right after an iteration completed.
3. The iteration run had `parentRunId` empty / `chainIteration` 0 — not linked to the run it built on.
4. A brief finalized via "Ziel als Brief verwenden" showed `Finalisiert` + `0%`.

## Root cause
1. The repo folder was only created at **run-start** (`POST /api/projects/:id/init-repo`,
   triggered by the run preflight). Brief-finalize wrote `docs/PRD.md` before any run, so
   the target dir didn't exist yet → PRD dropped.
2. The post-run hook's `syncWorkingTreeToMain()` does `git reset --hard main` in the project
   working tree, which is the preview dev-server's cwd → the vite process dies under a moving
   filesystem.
3. The user-iteration path never threaded parent linkage onto the run row (only the plan knew,
   via `kind='iteration'` + `parentStateId`). The self-healing chain *did* thread it, so the
   pattern existed but wasn't reused.
4. `finalize` set `brief_ready=1` but never raised `completeness_score`, so a goal-as-brief
   skip left it at 0 while the badge said finalized.

## Solution
1. Extracted the git-init into a shared `ensureProjectRepoInitialized()` (new
   `orchestrator/repo-init.ts`); the init-repo route now uses it (codes/shapes unchanged) and
   **brief-finalize calls it before writing + committing `docs/PRD.md`**. Hint text clarified.
2. In `handlePostRunSuccess`, **stop a running preview before `syncWorkingTreeToMain`** (deferred
   import of `previewProcesses`) and append "restart the preview" to the success note.
3. `POST /api/runs` now resolves the prior run from `plan.parentStateId → project_states.runId`
   and sets **`parentRunId` only**.
4. `finalize` sets `completeness_score = 100`; `BriefCard` shows 100% whenever `isReady`
   (also fixes pre-existing rows).

## Key snippets
```ts
// runs.ts — link the back-pointer, but NEVER touch chainIteration (self-healing owns it)
if (startArgs.parentRunId == null && planRow?.kind === 'iteration' && planRow.parentStateId) {
  const st = await db.select({ runId: projectStates.runId }).from(projectStates)
    .where(eq(projectStates.id, planRow.parentStateId)).get();
  if (st?.runId) {
    const prior = await db.select({ id: runs.id }).from(runs).where(eq(runs.id, st.runId)).get();
    if (prior) startArgs.parentRunId = prior.id; // chainIteration stays default 0
  }
}
```

## Verification
- 8 local gates green; server 561 + web 186 unit tests; e2e 54 passed.
- New regression test `runs-iteration-link.test.ts` seeds a prior run with `chainIteration=3`
  and asserts the user iteration's `chainIteration` stays unset.

## Lessons
- **`runs.chain_iteration` is NOT a generic chain depth — it is the self-healing cap counter,
  documented as "0 for user-launched runs".** The first cut of fix #3 set it to `prior+1`; a
  5-agent adversarial review caught that this would (a) starve self-healing of its budget
  (`chainIteration >= maxChainIterations` → never chains) and (b) mislabel user iterations as
  "Hardening iteration" (the UI badge gates on `chainIteration > 0`). Link parent runs with
  `parentRunId` only; leave `chainIteration` to the self-healing chain.
- A long-lived dev-server (preview) and a `git reset --hard` on the same working tree don't mix
  — stop the process before the reset, don't just let it crash.
- "Create it for you" hints must be true at the moment the user reads them; if creation is
  deferred, either move creation earlier (done here) or reword the hint.
- The adversarial-review workflow earned its keep again: it found a real self-introduced bug in
  the lowest-priority fix that all 8 gates + e2e had passed clean.
