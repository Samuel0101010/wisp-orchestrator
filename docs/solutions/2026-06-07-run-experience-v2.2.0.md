---
date: 2026-06-07
tags: [orchestrator, resume, max-turns, preview, team-builder, release-gate, auto-merge, adversarial-review]
files:
  - apps/dashboard-server/src/orchestrator/runtime.ts
  - apps/dashboard-server/src/orchestrator/resume-state.ts
  - apps/dashboard-server/src/orchestrator/release-gate.ts
  - apps/dashboard-server/src/orchestrator/auto-merge.ts
  - apps/dashboard-server/src/orchestrator/detect-project-type.ts
  - packages/orchestrator/src/subprocess.ts
  - apps/dashboard-web/src/routes/RunView.tsx
  - apps/dashboard-web/src/routes/TeamBuilder.tsx
  - apps/dashboard-web/src/components/AddBuiltInAgentDialog.tsx
related:
  - 2026-06-11-chat-pipeline-audit-enametoolong-gate-honesty.md
---

# Run experience → v2.2.0 (continue / recover / see your app)

## Problem

A non-technical first installer's first real run surfaced six pains: (1) a run that failed near the end looked like "start again" would rebuild everything; (2) "max-turn exhausted" left the app unfinished; (3) the kanban showed FEHLGESCHLAGEN while the agent was actually recovering; (4) the webapp preview wouldn't start (and desktop/mobile weren't supported); (5) per-agent token/time counters only appeared after each agent finished; (6) built-in chat agents couldn't be picked as a project team.

## Root cause (read-only 7-agent workflow, evidence-cited)

Three of the six were ONE shared bug: `resumeRun` seeded a `failed` task into `failedTaskIds`, `Walker.start` marked it permanently failed, and `findReady` only dispatches `pending` — so the max-turns retry worker resumed a run that re-ran nothing, the failed card never cleared, and a failed run couldn't be continued at all (the resume gate rejected `status=failed`). The rest: the subprocess parser dropped the per-turn `message.usage` on streaming `assistant` frames (only the terminal `result` frame carried tokens); detect-project-type only knew web frameworks at repo root (Tauri ran `tauri dev` → no HTTP port → timeout; Expo unrecognised); the Team Builder had no UI bridge to the existing `agentId` soft-link; and the release gate hard-blocked auto-merge when the verifier didn't emit its JSON report (off-by-default auto-merge was a red herring — it actually defaults TRUE), stranding finished code on a branch with the working tree never updated.

## Solution (9 phased CI-green commits → PR #97 → v2.2.0)

1. **Resume core** — `resumeRun` re-attempts failed tasks (resumable via `--resume` when a sessionId exists, else fresh; pure `buildResumeWalkerState`), accepts `status=failed` (atomic failed→paused claim), escalates `node.maxTurns` per retry; RunView shows a primary **Fortsetzen** button on failed runs.
2. **Retrying UI** — `columnFor(task, retryScheduled)` routes a retry-queued failed task to the active lane with an amber "wird wiederholt · next HH:MM" card.
3. **Live tokens** — subprocess `iterate()` emits a per-frame **max-snapshot** `task.usage` off `assistant` frames (NOT a sum — see lesson).
4. **Preview** — detect Expo (`expo start --web`, 8081) + Tauri (web dev server, never `tauri dev`); `friendlyStartError` maps server error codes to plain-language guidance.
5. **Agent picker** — `AddBuiltInAgentDialog` + `buildRoleFromAgent` drop a seeded agent onto a team (copy model/tools/persona + agentId; exclude manager/lead/requirements-interviewer).
6. **Safe defaults** — `WISP_AUTO_RESUME_RATE_LIMIT` default-true; default team seeded at plan-gen; ProjectDetail "New run" auto-inits a non-git repo + retries; release-gate no-report → `manual-review` (auto-merge proceeds) + working-tree fast-forward on a clean tree (checked BEFORE the merge); harden-run prefix `harness/`→`wisp/`.

## Key snippets

Live token max-snapshot (subprocess.ts) — summing was the bug:

```ts
// each assistant frame's input_tokens already includes the full re-sent
// context; summing multiplies it and Math.max in the consumer locks it in.
liveTokensIn = Math.max(liveTokensIn, turnUsage.tokensIn);
liveTokensOut = Math.max(liveTokensOut, turnUsage.tokensOut);
```

Working-tree sync safety — check BEFORE the merge advances main:

```ts
const syncable = await checkWorkingTreeSyncable({ repoPath: ctx.repoPath }); // clean + on main
const merge = await autoMergeResultIntoMain(...);                            // update-ref (worktree untouched)
if (merge.ok && merge.mode !== 'noop' && syncable.syncable) await syncWorkingTreeToMain(...); // git reset --hard main
```

## Verification

- 8 local gates green every phase; e2e 54 passed; live browser-verified (agent picker adds Diego with correct persona + excludes orchestration roles; Fortsetzen button on a failed run; 0 unexpected console errors).
- A 10-agent adversarial review (per-finding skeptic verify) gated the release and caught **3 of its own bugs** before merge: live-token over-count, the Tauri dev-command fallback still returning `tauri dev` for Nuxt/Remix/Angular/CRA, and the manual-review verdict persisted as a red `error` badge.

## Lessons

- **One symptom, three bugs, one root cause.** "new run rebuilds", "max-turns leaves it unfinished", and "failed card sticks" were all the resumeRun-seeds-failed-as-terminal bug. Trace the perception before fixing the surface.
- **Streaming usage frames carry per-CALL input that re-counts the context** — never SUM `input_tokens` across turns. With a Math.max consumer, a summed live value gets permanently locked in above the authoritative result frame (and can trip the token budget early). Emit a per-frame max-snapshot that converges to, and never exceeds, the result frame.
- **A "ship instead of block" verdict change must follow the value through persistence + UI.** Flipping the gate to `manual-review` shipped the code but the loader still mapped non-`ready` → `error`, so the merged app showed a red verifier failure. The pure-function test passed; only a persistence-round-trip test would have caught it.
- **Check working-tree cleanliness BEFORE an update-ref merge** — afterwards the not-yet-applied merge delta makes a clean tree look dirty.
- **The adversarial-review-with-skeptic-verify workflow earns its keep**: 10 agents, 3 real bugs in my own just-written code, 0 false positives survived the verify stage. Run it before every release, not after.
- `autoMergeOnSuccess` actually defaults **true** (db.ts) — an investigation finding can be stale; verify defaults in the schema, don't trust the report.
