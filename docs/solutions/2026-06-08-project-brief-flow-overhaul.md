---
date: 2026-06-08
tags: [project-brief, plan-generation, orchestrator, agent-prompt, i18n, markdown-import, subagent-driven, release]
files:
  - apps/dashboard-web/src/components/BriefCard.tsx
  - apps/dashboard-web/src/routes/TeamBuilder.tsx
  - apps/dashboard-web/src/components/layout/Sidebar.tsx
  - apps/dashboard-web/src/routes/Home.tsx
  - apps/dashboard-web/src/data/composedPrompt.ts
  - apps/dashboard-web/src/components/ComposedPromptPreviewDialog.tsx
  - apps/dashboard-server/src/routes/plans.ts
  - apps/dashboard-server/src/routes/interview.ts
  - apps/dashboard-server/src/orchestrator/brief-context.ts
  - apps/dashboard-server/src/orchestrator/replan.ts
  - apps/dashboard-server/src/orchestrator/runtime.ts
  - packages/orchestrator/src/walker.ts
related:
  - 2026-06-07-dashboard-ux-hardening.md
  - 2026-06-07-run-flow-audit-followups.md
  - 2026-06-07-onboarding-overhaul-v2.1.2.md
  - 2026-06-11-chat-pipeline-audit-enametoolong-gate-honesty.md
  - 2026-06-11-agent-skills-brief-import-auth-selfheal.md
---

# Project-brief flow overhaul (onboarding → planner → agents → markdown import) — v2.2.4

## Problem
A non-technical end user asked four things about the project brief: does it work as it should; is it obvious that it must be done and what it's for; can a user paste an existing markdown plan; and how are the goal + brief actually used for plan generation and agent task-assignment. A 4-agent code audit found the brief was half-wired.

## Root cause (verified by tracing the code)
- The rendered `docs/PRD.md` (built at interview-finalize) was **write-only** — plan generation read only six structured brief fields (`plans.ts`), never the PRD. `grep prdPath` showed only the write side.
- `plan.goal` was the **planner LLM's paraphrase**: after generation only `team.roles` was re-stamped from the stored team, never the goal — and `walker.composeTaskPrompt` feeds `plan.goal` as the first line of every agent prompt → drift.
- The brief **never reached executing agents** — `packages/orchestrator/src/walker.ts` had zero brief references; agents got only goal + node prompt + handoffs.
- The planner runs in an **empty `mkdtemp` dir** (`planner-runner.ts`), so `agents/planner.md`'s "Read architecture.md" instruction is dead — the prompt text is the only channel.
- The UI called the brief **"optional" three times** while the server hard-gated plan generation with `412 brief_not_ready`.
- No markdown import existed; the only workaround was pasting into the chat.

## Solution
Branch `feat/brief-flow-overhaul`, 5 phased CI-green commits, squash-merged as PR #102, released v2.2.4.
- **Phase 0** — both new-project dialogs (Home **and** Sidebar) auto-filled the goal with the template example and refilled it whenever cleared (a `goal.trim()===''` `useEffect`); replaced with a localized placeholder.
- **A (onboarding)** — removed "optional" framing, added a plain-language explainer + a Sarah welcome greeting with example-question chips (prefill, not send), and disabled Generate-Plan with a hint until the brief is ready. Kept "use goal as brief" as the 1-click path.
- **B (brief→planner)** — read the full `docs/PRD.md` into the planner context (capped 12k, defensive, absolute-path-guarded) and pin `plan.goal = project.goal` verbatim; same on the QA-replan path.
- **C (brief→agents)** — thread a compact (≤1500 char) `## Project context` block from `runtime.makeWalkerDeps` → `WalkerDeps.briefContext` → `composeTaskPrompt`, emitted in every dispatched agent prompt; updated the `composedPrompt.ts` preview mirror to match.
- **D (markdown import)** — `POST /interview/import` writes pasted/uploaded markdown verbatim to `docs/PRD.md` and finalises the brief; a BriefCard dialog with a live react-markdown preview (no `rehype-raw`). Re-import allowed.
- Shared pure helpers (`buildBriefContextSections`, `readPrdForPlanner`, `buildBriefSummaryForAgents`) live in `apps/dashboard-server/src/orchestrator/brief-context.ts` to avoid an orchestrator→route import.

## Key snippets
```ts
// plans.ts — pin the goal so it can't drift to agents (next to the team re-stamp)
finalPlan = { ...finalPlan, goal: project.goal };
```
```ts
// brief-context.ts — agent summary is the 6 fields, capped; PRD is too big per-prompt
export function buildBriefSummaryForAgents(brief): string | null { /* '## Project context' + fields, ≤1500ch */ }
```

## Verification
8 local gates green (server 573 + web 197 + package tests); e2e 54 passed / 2 skipped (an `/insights` de timeout flake under parallel load — confirmed green on isolated re-run, 16/16); CI verify+e2e green on the PR and on main. Live browser (agent-browser) verified: placeholder + no-refill in both dialogs; required framing + explainer + Sarah greeting + chip-prefill (de+en); markdown import → GFM preview → submit → `docs/PRD.md` written byte-for-byte. Dark + light screenshots of the new BriefCard inspected. Released v2.2.4 (tag + GitHub Release live); local dashboard rebuilt + restarted, chip reads v2.2.4.

## Lessons
- **There are TWO new-project dialogs** (Home/Mission-Control and Sidebar) — they must stay in sync. The Sidebar one was missed in the first placeholder fix and reproduced the exact "goal refills when cleared" bug the user reported.
- **`composedPrompt.ts composeTaskPropmtPreview` is a hand-maintained mirror** of `walker.composeTaskPrompt` (its header says so). Any change to the agent-prompt shape must update the preview too, or the dashboard's "what the agent receives" view silently diverges.
- **`packages/orchestrator` must not import `apps/.../routes`** — that inverts layering and risks a cycle. Put shared pure helpers in an orchestrator-side module.
- **`verify-ui.ps1` (playwright-CLI screenshot) is unreliable for this app**: it captures before React renders (blank content) and ignores the app theme (a zustand store, not `prefers-color-scheme`). Use agent-browser `screenshot` after waiting for the element + toggle the theme via the in-app button for real dark/light shots.
- **react-markdown without `rehype-raw` is XSS-safe** for rendering user-pasted markdown (HTML is escaped) — confirmed this is the existing pattern (Chat.tsx) before reusing it for the import preview.
- The adversarial review subagents earned their keep again: 6 real residual bugs caught before each commit (missing isError branch, goal-pin missing in replan, the layering inversion, the preview-mirror divergence, an off-by-marker cap, a missing 404 test).
