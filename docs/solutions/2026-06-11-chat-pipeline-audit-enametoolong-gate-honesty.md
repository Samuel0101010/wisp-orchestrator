---
date: 2026-06-11
tags: [chat-directives, windows-spawn, release-gate, static-preview, runtime-verifier, subprocess]
files:
  - packages/orchestrator/src/subprocess.ts
  - apps/dashboard-server/src/routes/chat.ts
  - apps/dashboard-server/src/routes/chat-engine.ts
  - apps/dashboard-server/src/orchestrator/release-gate.ts
  - apps/dashboard-server/src/orchestrator/runtime-verifier.ts
  - apps/dashboard-server/src/orchestrator/runtime-report-loader.ts
  - apps/dashboard-server/src/orchestrator/static-preview-server.ts
  - apps/dashboard-server/src/routes/preview.ts
  - apps/dashboard-web/src/routes/Chat.tsx
  - apps/dashboard-web/src/components/ReleaseGateCard.tsx
related:
  - 2026-06-10-vision-gap-marathon-v2.3-v2.6.md
  - 2026-06-07-run-experience-v2.2.0.md
  - 2026-06-08-project-brief-flow-overhaul.md
  - 2026-06-11-agent-skills-brief-import-auth-selfheal.md
---

# Voll-Funktionsaudit: Chat-Pipeline tot (ENAMETOOLONG), Manager-Amnesie, Release-Gate strandet fertige Apps (PR #109)

## Problem

User-Auftrag „prüfe ALLES, das Plugin muss zu 100% funktionieren, auch die Projekterstellung über den Team-Chat". Der Live-Test fand die Chat-Projekterstellung auf diesem Rechner KOMPLETT tot: jede Manager-Nachricht → sofort `502` mit `errorReason: "spawn ENAMETOOLONG"` (~19ms, also vor jedem Modell-Call). Drei Folge-Befunde im selben Flow: der Manager legte das Projekt DOPPELT an, der Release-Gate hielt eine fertige App stumm zurück (Karte zeigte READY), und Chat-erzeugte „kein Build-Tool"-Projekte hatten keine Vorschau.

## Root cause

1. **ENAMETOOLONG**: `runClaude` übergibt `--system-prompt <text>` als argv. Windows CreateProcess kappt die Kommandozeile bei 32.767 Zeichen. `buildManagerSystemPrompt` hängt ALLE Skills der Registry an (auch User-/Plugin-Skills aus `~/.claude`) — auf einem Rechner mit 82 Skills wurden das ~50k Zeichen Anhang (~13k Tokens pro Turn!).
2. **Doppeltes Projekt**: Persistierte Assistant-Messages sind die GEREINIGTE Prosa (Direktiven-Blöcke gestrippt). Der Manager sah im Verlauf nie, dass seine Direktive LIEF — nur sein eigenes Versprechen. Modell-Schlussfolgerung: „nur angekündigt, nicht provisioniert" → `create_project` erneut emittiert.
3. **Gestrandete App**: Der Verifier schrieb `smoke: 1/1 passed`, aber `dod.criteria: []` (Attributions-Pflicht stand im Prompt, Modell ignorierte sie). Gate: `dodVerified 0 < 1` → blocked → Auto-Merge übersprungen. Die Karte zeigt aber den VERIFIER-Verdict (`pass`→READY) — die Gate-Entscheidung existierte nur als Log-Zeile, nirgends persistiert.
4. **Keine Vorschau**: `detectProjectType` ist bewusst konservativ (nur Framework-Deps) → bare `index.html` = `unknown` = 400 `no_dev_cmd`.

## Solution

1. System-Prompts >8k Zeichen → Temp-Datei + `--system-prompt-file` (CLI unterstützt das; `claude --help` zeigt `--system-prompt[-file]`). Skill-Anhang auf 6k Zeichen gekappt, Priorität seed→project→plugin→user, Rest als Zähl-Notiz.
2. History- und Compress-Transkripte tragen Receipts: `[directives already executed for this reply — do not re-issue them: create_project → ok (name=…, projectId=…)]` aus `chat_actions`.
3. Drei Ebenen: (a) leeres `dod.criteria` bei sauberem Pass ⇒ `manual-review` (ship + Flag — gleiche Philosophie wie der missing-report-Pfad aus v2.2.0, fertigen Code nie stranden); explizit unverifizierte Kriterien blocken weiter; (b) Verifier-Prompt: leere Attribution = CRITICAL reporting failure; (c) Migration 0021 persistiert `gate_verdict` + `gate_reasons`, ReleaseGateCard zeigt „Auto-Merge zurückgehalten — <Gründe>".
4. Zero-Dep-Static-Server (`static-preview-server.ts`, kompiliert nach dist) + neuer `argv`-Seam in `startPreview` (Pfade mit Leerzeichen — „Agent Harness", „Program Files" — überleben den devCmd-Whitespace-Split nicht; argv-Modus spawnt shell-los) + `--base`-Kontrakt wie vite (der Proxy forwarded den vollen `/preview/<id>/`-Pfad).

## Key snippets

```ts
// subprocess.ts — Windows argv cap
export const SYSTEM_PROMPT_INLINE_MAX = 8_000;
if (opts.systemPrompt && opts.systemPrompt.length > SYSTEM_PROMPT_INLINE_MAX) {
  systemPromptFile = join(tmpdir(), `wisp-sysprompt-${randomUUID()}.md`);
  await writeFile(systemPromptFile, opts.systemPrompt, 'utf8');
} // buildArgs: --system-prompt-file statt --system-prompt; rm im finally
```

```ts
// preview-server.ts — spaced paths can't ride the devCmd split
const parts = args.argv ?? devCmd.trim().split(/\s+/);
shell: args.argv ? false : process.platform === 'win32',
```

## Verification

Live am Scratch-Projekt „AuditChat" (echte Subscription-CLI): create_project via Chat → Repo + git init auf Platte; generate_plan async-Karte pending→ok; start_run → Run-Karte; Run 1 reproduzierte den Gate-Block (ehrlich), Run 2 nach Prompt-Härtung: `gateVerdict=ready`, DoD 1/1, Auto-Merge → `index.html` auf main; Vorschau zeigt „Hallo Welt" im iframe (Proxy 200). 8 Gates grün (683 Server- / 239 Web- / 165 Orchestrator-Tests), e2e 54/54, Migration auf echter DB verifiziert. PR #109, **released als v2.6.1** (zusammen mit dem Responsive-Sweep #108; Tag + GitHub Release live).

## Lessons

- **`--system-prompt` als argv ist eine Windows-Zeitbombe**: 32.767-Zeichen-CreateProcess-Limit; `spawn ENAMETOOLONG` in <20ms ist das Erkennungsmuster (echter CLI-Fehler bräuchte Sekunden). Datei-Variante existiert: `--system-prompt-file`.
- **Agenten mit Tool-Side-Effects brauchen Receipts im Verlauf**: ein Modell, das nur seine eigene Prosa sieht, kann „versprochen" nicht von „ausgeführt" unterscheiden und wiederholt Aktionen. Cleaned-Text-Persistenz + Receipt-Anreicherung bei Prompt-Komposition.
- **Verdict ≠ Gate-Entscheidung**: Verifier-PASS und Merge-Block können koexistieren; wenn nur ersteres persistiert wird, lügt die UI. Entscheidungen, die Nutzer-sichtbares Verhalten steuern (Merge ja/nein), gehören in die DB, nicht nur ins Log.
- **Schwache Modell-Compliance nie mit Hard-Block bestrafen**, wenn alle tatsächlich gelaufenen Checks grün sind: ship + manual-review-Flag (Projekt-Philosophie seit v2.2.0). Blocked nur bei ECHTER Negativ-Evidenz.
- **`Workers/Skills-Registry zieht `~/.claude` ein** — Prompt-Anhänge, die „alle X auflisten", brauchen IMMER ein Char-Budget; fremde Maschinen haben beliebig viele X.
- PS 5.1 `ConvertTo-Json | Out-File -Encoding utf8` schreibt BOM + anderes Format — für JSON-Dateien, die Node parst (drizzle `_journal.json`), node/Bash zum Schreiben nehmen.
