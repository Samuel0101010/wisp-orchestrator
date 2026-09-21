---
date: 2026-06-07
tags: [fresh-install, git-pathspec, plugin-audit, orchestrator, docs]
files:
  - packages/orchestrator/src/auto-commit.ts
  - packages/orchestrator/src/__tests__/auto-commit.test.ts
  - docs/uninstall.md
  - docs/troubleshooting.md
  - docs/memory-mcp.md
  - docs/getting-started.md
  - README.md
related: []
---

# Fresh-install readiness audit → v2.1.1 (node_modules-in-commit + stale lifecycle docs)

## Problem

The promo Reel went live and traffic was incoming; the user asked whether the plugin
"really works 100%" for brand-new installers. Needed an evidence-based answer, not a
hopeful one — and to fix whatever a real audit surfaced.

## Root cause

Three independent MEDIUM issues (no blockers — install/boot/dashboard were solid):

1. **node_modules committed into run output (Windows).** `commitWorktreeChanges` ran a
   bare `git add -A` in each task worktree. A task that ran `pnpm install` had its entire
   dependency tree swept into the result branch the user inspects — a freshly scaffolded
   project has no `.gitignore` to stop it. (This was the dogfood "finding #3" carried open
   since v2.0.28.)
2. **Stale lifecycle docs.** `uninstall.md`, the README config table, and `memory-mcp.md`
   claimed the `WISP_DATA_DIR` default was `os.tmpdir()/wisp` and the DB was `data.db`.
   The real default (env.ts) is `%LOCALAPPDATA%\agent-harness` (Windows) /
   `~/.local/share/agent-harness`, DB `harness.db`. Following the old uninstall steps
   deleted the wrong directory and left the user's data in place. `troubleshooting.md`
   referenced a non-existent `wisp` CLI (`wisp start` / `wisp doctor`; package.json has no
   `bin`).
3. **Undocumented brief gate.** `plans.ts:261` returns 412 `brief_not_ready` for an
   unbriefed project and `getting-started.md` never mentioned the interview step (the UI
   does route new projects to the Brief tab, so it's a docs gap, not a break).

## Solution

- auto-commit: stage with a node_modules-excluding pathspec instead of bare `git add -A`.
- Corrected the data-dir default + DB filename + removed the non-existent CLI across the
  docs; documented the brief gate + the `X-Allow-Unbriefed: 1` override.
- Bumped all 8 version sources + README badge to 2.1.1, CHANGELOG entry, shipped via PR #95
  (squash `c226286`), tag + GitHub Release.

## Key snippets

The fix — note the `,glob` magic word is REQUIRED for `**` to match nested workspace
node_modules:

```ts
// packages/orchestrator/src/auto-commit.ts
const ADD_PATHSPEC = ['.', ':(exclude)node_modules', ':(exclude,glob)**/node_modules/**'];
await execa('git', [...GIT_OVERRIDES, 'add', '-A', '--', ...ADD_PATHSPEC], { cwd: worktreePath });
```

Empirical pathspec result (throwaway repo, top-level + nested `node_modules`):

```
:(exclude)node_modules  :(exclude)**/node_modules      -> nested node_modules STILL staged  ✗
:!node_modules          :!*/node_modules               -> nested node_modules STILL staged  ✗
:(exclude)node_modules  :(exclude,glob)**/node_modules/** -> both excluded                  ✓
```

Fresh-install boot smoke (empty data dir, separate port — never the dev DB):

```powershell
$env:WISP_SERVE_WEB="1"; $env:WISP_DATA_DIR="<fresh temp>"; $env:WISP_PORT="4501"
node "apps/dashboard-server/dist/server.js"
# banner: dbSizeMb:0, projectCount:0, "agents-seed installed:13", listening
```

## Verification

- Empirical git-pathspec test BEFORE trusting the fix (the obvious `**/node_modules`
  failed the nested case). New `auto-commit` test asserts top-level + nested node_modules
  excluded and real files kept — 3/3 green.
- All 8 local gates green (cold build); fresh-install boot re-verified hands-on: migrations
  built the schema on an empty DB, 13 agents seeded, Chrome-MCP loaded the dashboard +
  `/agents` with **0 console errors**.
- PR #95 CI verify + e2e green; main CI green post-merge; GitHub Release v2.1.1 published.

## Lessons

- **Test git pathspec behavior empirically — don't reason about it.** A bare
  `:(exclude)**/node_modules` does NOT match nested workspace `node_modules`; only the
  `:(exclude,glob)**/...` magic word makes `**` cross slashes.
- **A "fresh-install" verification means an empty data dir on a separate port** — booting
  against the existing dev DB hides the migrations-from-zero + seed path that every new
  user actually hits.
- **Hybrid orchestration:** delegate read-only audits to a background Workflow, but keep
  the env-sensitive build/gates inline on the machine that has pnpm — a subagent's shell
  may not.
- **"Is it really 100%?" is worth running against your own confidence.** The honest answer
  was "no blockers, but not bug-free" — and the audit turned a vague worry into three
  concrete, shippable fixes (recurring pattern, cf. the round-2 and Tauri-force audits).
