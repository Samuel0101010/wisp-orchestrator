---
date: 2026-06-12
tags: [claude-code-plugin, marketplace, ssh, https, install, release]
files:
  - .claude-plugin/marketplace.json
  - README.md
  - docs/getting-started.md
  - docs/troubleshooting.md
related:
  - 2026-06-07-fresh-install-audit-v2.1.1.md
---

# Plugin-Install scheiterte auf Fremd-Maschine: `github`-Source klont per SSH → expliziter HTTPS-URL-Source (v2.7.1)

## Problem

Ein Freund konnte das Plugin nicht installieren. `claude plugin marketplace
add` lief durch (Plugin-Details sichtbar), aber `claude plugin install
wisp@wisp-local` starb mit:

```
No ED25519 host key is known for github.com and you have requested strict checking.
Host key verification failed.
fatal: Could not read from remote repository.
```

## Root cause

- `marketplace.json` deklarierte die Plugin-Quelle als
  `{ "source": "github", "repo": "owner/repo" }` — dieser Source-Typ löst auf
  manchen Maschinen zu einem **SSH-Klon** (`git@github.com:...`) auf.
- Claude Code **unterdrückt interaktive SSH-Prompts** (offiziell dokumentiert:
  Host-Fingerprint-Frage und Key-Passphrase werden nie gestellt). Ohne
  `github.com` in `known_hosts` wird aus der harmlosen Bestätigungsfrage ein
  harter Abbruch — selbst bei einem öffentlichen Repo, das gar keine Auth
  braucht.
- Marketplace-ADD und Plugin-INSTALL sind **verschiedene Codepfade**: Add kann
  funktionieren (Manifest-Fetch), während Install (echter git-Klon der Quelle
  aus `plugins[].source`) per SSH scheitert.
- Variante derselben Klasse wie die dokumentierte
  `Permission denied (publickey)`-Falle (v2.0.31) — nur eine Schicht früher
  (Host-Key statt Auth).

## Solution

Serverseitig statt clientseitig fixen — der alte Fix (insteadOf-Shim) verlangt
einen manuellen Schritt von JEDEM Installierenden:

- `marketplace.json`: `{ "source": "url", "url":
  "https://github.com/Samuel0101010/wisp-orchestrator.git" }` — der
  Source-Typ `url` ist offiziell (Docs: plugin-marketplaces, "Git
  repositories") und erzwingt den HTTPS-Klon auf jeder Maschine.
- README/getting-started: Quickstart added den Marketplace jetzt per
  expliziter HTTPS-URL (auch das `owner/repo`-Kürzel kann auf alten
  CC-Versionen SSH nehmen); insteadOf-Shim vom Prerequisite zum
  Troubleshooting-Fallback degradiert.
- troubleshooting.md deckt beide SSH-Fehlermodi ab; Fix für Bestandsnutzer:
  `marketplace remove wisp-local` → re-add per HTTPS-URL → install.
- Shipped als PR #112 + Release v2.7.1 (8 Versionsquellen + Badge + CHANGELOG).

## Verification

`claude plugin validate` clean (nur die 2 bekannten benignen
icon/screenshots-Warnings) · CI verify+e2e grün · Smoke-Test
remove→add→install gegen das publizierte Repo installiert 2.7.1 mit vollem
Inventar · registrierter Marketplace-Cache trägt nachweislich die
HTTPS-Quelle. Secret-Scan (User-Anliegen "keine Keys im Repo"): präzise
Muster (sk-ant-, ghp_/gho_/ghs_, github_pat_, AKIA/ASIA, xox*, PRIVATE KEY,
JWT) über Tree **und komplette History**: 0 Treffer; keine private E-Mail
(nur GitHub-noreply-Autoren), keine .env getrackt, keine persönlichen Pfade.

## Lessons

- **`{"source":"github"}` ist SSH-Risiko; `{"source":"url","url":"https://…"}`
  ist deterministisch.** Für öffentliche Plugins immer die explizite
  HTTPS-URL deklarieren.
- Claude Codes unterdrückte SSH-Prompts machen aus JEDER fehlenden
  known_hosts-Zeile einen harten Install-Abbruch — Fehlerbild
  `Host key verification failed` ≠ Auth-Problem.
- Bestandsnutzer behalten die alte Quelle im Marketplace-**Cache**: ein
  Manifest-Fix auf main reicht nicht, sie brauchen remove→re-add.
- **PS 5.1 `Get-Content -Raw` liest BOM-lose UTF-8-Dateien als ANSI** — ein
  Versionsbump-Loop mit `-replace`+`WriteAllText` hat Em-Dashes in 3
  package.json doppelt kodiert (CI-Mojibake-Gate rot). Versionsbumps in
  Dateien mit Multi-Byte-Zeichen nur über die UTF-8-sicheren Read/Edit-Tools.
- `.jfif`-Anhänge erst nach `.jpg` kopieren, sonst liest das Read-Tool sie
  als Binär-Text statt als Bild.
- Smoke-Test auf der eigenen Maschine beweist die HTTPS-Eigenschaft nicht
  (insteadOf-Shim aktiv) — der Beweis ist strukturell: die URL selbst +
  Cache-Inspektion (`~/.claude/plugins/marketplaces/<name>/.claude-plugin/`).
