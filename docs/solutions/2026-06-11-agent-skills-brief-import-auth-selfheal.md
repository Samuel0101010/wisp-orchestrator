---
date: 2026-06-11
tags: [skills, orchestrator, chat-directives, project-brief, auth-probe, weak-models]
files:
  - packages/schemas/src/plan.ts
  - packages/schemas/src/role-skills.ts
  - packages/orchestrator/src/walker.ts
  - apps/dashboard-server/src/orchestrator/skills-section.ts
  - apps/dashboard-server/src/routes/chat-directives.ts
  - apps/dashboard-server/src/routes/chat-attachments.ts
  - apps/dashboard-server/src/routes/interview.ts
  - apps/dashboard-server/src/auth-status.ts
  - apps/dashboard-web/src/components/SkillMultiSelect.tsx
related:
  - 2026-06-11-chat-pipeline-audit-enametoolong-gate-honesty.md
  - 2026-06-08-project-brief-flow-overhaul.md
  - 2026-06-10-vision-gap-marathon-v2.3-v2.6.md
---

# Skills erreichen Ausführungs-Agenten + Chat-Anhang wird PRD + Auth-Probe-Self-Heal (PR #111)

## Problem

Drei Lücken aus dem "alles muss zu 100% funktionieren, auch mit schwächeren
Modellen"-Audit: (1) Das komplette Skill-System war chat-only — SkillRegistry
existierte auf RunRuntime, wurde aber nie an den Walker durchgereicht; Builder-/
QA-Agenten bekamen NIE Skill-Inhalte (Plan-Schema kannte kein skills-Feld,
Planner sah keine Skills). (2) Datei-Upload im Team-Chat funktionierte zwar
(Multipart, Manifest, Read-Zugriff), aber die angehängte Spec versickerte nach
create_project — sie wurde nie zum PRD; Agenten sahen nur das Ein-Zeilen-goal.
(3) Live entdeckt: Ein Auth-Probe-Timeout beim Server-Boot (Maschine durch
e2e-Build ausgelastet) blockierte Chat + Runs dauerhaft mit 503 bis zum Neustart.

## Root cause

(1) Architektur-Entscheid der Frühzeit: Skills waren als Chat-Direktiven-Feature
gebaut (invoke_skill als Subprozess), nicht als Prompt-Injektion. Für
Ausführungs-Agenten ist aber die INJEKTION der Hebel: destillierte
Arbeitsmethodik im System-Prompt macht haiku/sonnet zuverlässig. (2) Es gab
keine Direktive, die ein Thread-Attachment in den Brief-Pfad bringt; die
Brief-Import-Logik steckte unextrahiert in der Route. (3) Der Boot-Probe wurde
genau einmal gesetzt (setLastAuthProbe) und nie aktualisiert; vier Gates
(Chat-Send, probe-prompt, startRun, resumeRun) lasen den Cache für immer.

## Solution

(1) `AgentSpec.skills` (optional, max 8) + geteilter `defaultSkillsForRole`
in @wisp/schemas; Walker hängt die gerenderte `## Skills`-Sektion an den
SYSTEM-Prompt (WalkerDeps.renderSkillsSection, best-effort); Runtime rendert
aus der SkillRegistry (12k-Cap, unbekannte Namen übersprungen). 3 neue
Seed-Execution-Skills (builder-discipline, qa-verification, frontend-quality).
Defaults überall, wo Teams entstehen (DEFAULT_PLAN_TEAM, HARDEN_TEAM, chat
create_project, 10 Templates, Web-Starter-Team, AddBuiltInAgent). Die
Identity-Chokepoints (plan-generation Re-Stamp, normalizePlanIdentity)
re-stempeln Skills automatisch mit — der Planner kann sie nie verlieren.
(2) `import_brief`-Direktive: importBriefMarkdownForProject aus interview.ts
extrahiert; Manager schreibt Upload verbatim nach docs/PRD.md + finalisiert;
Attachment-Helper nach chat-attachments.ts (kein chat⇄directives-Zyklus).
(3) `refreshAuthProbeIfFailed()` in auth-status.ts: bei gecachtem Fehler
Re-Probe, gedrosselt 1×/Minute, geteiltes In-Flight-Promise; alle 4 Gates
umgestellt; /api/health heilt mit.

## Key snippets

```ts
// walker.ts — Injektion in den SYSTEM-Prompt, nicht den Task-Prompt
let effectiveSystemPrompt = effective.systemPrompt;
if (agent.skills?.length && this.deps.renderSkillsSection) {
  try {
    const s = this.deps.renderSkillsSection(agent.skills);
    if (s.trim()) effectiveSystemPrompt = `${effective.systemPrompt}\n\n${s}`;
  } catch { /* skills are advisory — never block a dispatch */ }
}
```

```powershell
# Live-Beweis: argv des laufenden claude-Subprozesses mid-run proben
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match '--system-prompt' } |
  ForEach-Object { $_.CommandLine.Contains('### Skill: builder-discipline') }
```

## Verification

8/8 Gates (Server 698, Web 241, Orchestrator 169, Schemas 71), e2e 54/54,
PR-#111-CI grün, Squash-Merge `bce8542`. Live-Dogfood FarbMerker: Spec als
Chat-Anhang → Marcus zitiert Erkennungswort (Read bewiesen) → create_project →
import_brief (PRD verbatim auf Platte, Brief 100%, committed) → Plan trägt
Skills pro Rolle → echter Run: argv-Probe zeigt `### Skill: builder-discipline`
+ `frontend-quality` (sonnet-Task) und `### Skill: qa-verification`
(haiku-Task) → Run success, gateVerdict=ready, Auto-Merge, fertige
index.html-App nach Spec inkl. Edge-Case-Evidence-Screenshots.

## Lessons

- Die Identity-Chokepoints (Re-Stamp aus dem stored Team) machen additive
  AgentSpec-Felder gratis planner-sicher — neue Felder dort anhängen, nie im
  Planner-Vertrauen.
- Skill-Injektion gehört in den SYSTEM-Prompt: Task-Prompt-Mirror
  (composedPrompt.ts) bleibt unberührt, kein Hand-Mirror-Drift.
- Ein Boot-only Probe-Cache ist eine Restart-Falle: jeder Gate-Read eines
  gecachten FEHLERS braucht einen gedrosselten Refresh-Pfad (Erfolg cachen ist
  ok, Misserfolg nicht).
- `gh pr merge` direkt nach grünem Watcher kann am Status-Check-Race scheitern
  — Retry genügt. PS 5.1: `git commit -m` mit eingebetteten `"` bricht →
  `git commit -F <file>`.
- Win32_Process CommandLine ist ein billiger Live-Beweis dafür, was ein
  gespawnter Agent WIRKLICH im Prompt hat (solange < SYSTEM_PROMPT_INLINE_MAX).
