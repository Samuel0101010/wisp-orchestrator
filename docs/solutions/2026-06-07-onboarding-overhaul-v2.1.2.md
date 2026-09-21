---
date: 2026-06-07
tags: [onboarding, templates, team-builder, brief-interview, repo-path, e2e-playwright]
files:
  - apps/dashboard-server/src/templates/index.ts
  - packages/schemas/src/plan.ts
  - apps/dashboard-server/src/orchestrator/interviewer-engine.ts
  - apps/dashboard-server/src/routes/plans.ts
  - apps/dashboard-server/src/routes/projects.ts
  - apps/dashboard-web/src/components/NextStepsCard.tsx
  - apps/dashboard-web/src/components/RepoPathHint.tsx
  - apps/dashboard-web/src/components/BriefCard.tsx
  - tests/e2e/smoke.spec.ts
related: []
---

# Onboarding overhaul → v2.1.2 (create → first-run made clear for non-technical users)

## Problem

A non-technical first-time installer hit several friction points setting up the first project: too few / poorly-explained team templates and no easy way to choose how many agents; the team appeared to be "recreated" at plan-gen; a non-git repo folder failed (and the repo path couldn't be changed without recreating the project); the brief interviewer hadn't read the goal so reaching 100% felt arbitrary; and the path from create → first run was unguided (you land in the advanced Team Builder, the brief gate is invisible, errors name API endpoints).

## Root cause

Investigated with a read-only agent-team workflow (5 parallel explorers, evidence-cited). Key findings: the picked team **was** persisted and used (REFUTED "recreated") — the impression came from auto-injected system roles (wire-up/runtime-verifier/lead) + the plan team being the planner's *echo*, not a server copy. The interviewer genuinely never received `project.goal`. Repo path was editable in the PATCH API but read-only in the UI; `init-repo` refused a missing directory. Only 4 backend-leaning templates; cards showed a role count but not names. No guided flow; post-create nav went to `/teams`.

## Solution (5 CI-green phases, one PR #96 → v2.1.2)

1. **Templates + team size:** 6 new plain-language templates (web/full-stack/mobile/desktop-Tauri/docs/CLI) authored by a 6-agent workflow; role-name chips + `roleSummaries` on cards; single `MAX_TEAM_ROLES` constant (was `8` duplicated 3×), user cap 8→12.
2. **Brief:** inject `project.goal` into the interviewer prompt + a Goal section in the PRD; always-enabled "Use goal as brief" skip.
3. **Repo path:** editable card on ProjectDetail; `POST /api/projects/repo-status` live check in the dialog (`RepoPathHint`); `init-repo` gains `createDir` to mkdir a missing folder.
4. **Flow + team guarantee:** land on the Brief tab after create; actionable 412 (jumps to brief); re-stamp `plan.team` from the stored team by role name; guided self-dismissing `NextStepsCard`.
5. **Release:** bump 8 version sources + README badge + CHANGELOG.

## Key snippets

Team-guarantee re-stamp (plans.ts, after generatePlan, before the system-role injectors):

```ts
finalPlan = {
  ...finalPlan,
  team: { roles: finalPlan.team.roles.map((r) => team.roles.find((sr) => sr.role === r.role) ?? r) },
};
```

Goal injection (interviewer-engine.ts):

```ts
const systemPrompt = args.goal?.trim()
  ? `${args.systemPrompt}\n\n## Project goal (already stated by the user)\n${args.goal.trim()}\n\nUse this goal as starting context — do NOT re-ask what it answers.`
  : args.systemPrompt;
```

## Verification

- All 8 local gates green on every phase; new tests cover the team-size cap (cap-agnostic via `MAX_TEAM_ROLES`), goal injection + PRD goal section, `repo-status` + `createDir`, and the team re-stamp.
- **Live browser walkthrough** on a fresh empty DB: 10 templates with role chips, repo-status hint ("folder doesn't exist yet — WISP will create + initialise it"), create → land on Brief tab + NextStepsCard, "Use goal as brief" → brief finalised + checklist step 1 → done, zero console errors.

## Lessons

- **Run the e2e Playwright job LOCALLY before pushing** — it is NOT in the default 8-gate chain. The land-on-brief nav change (`/teams` → `/projects/:id`) broke 3 create-flow specs (smoke + wave3) that only the e2e job catches; `pnpm test:e2e` reproduced it (and showed my fix green). Recurring lesson.
- **Distrust a "team recreated"-style perception — trace it.** The selection wasn't ignored; the confusion was injected system roles + an unenforced echo. The fix was a guarantee (re-stamp) + honesty, not a rewrite.
- **Hybrid orchestration paid off:** a read-only investigation workflow (5 agents) and a template-authoring workflow (6 agents writing independent JSON files) did the fan-out; the interdependent server+web wiring was done inline.
- **One magic number in three files is a latent bug** — the `8` cap; consolidating into `MAX_TEAM_ROLES` was both the feature and the cleanup.
- A local-only e2e flake (i18n `/insights` heading, de) that CI showed green on the same code is a flake, not a regression — don't chase it, but note it.
