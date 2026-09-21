---
date: 2026-06-07
tags: [dashboard, i18n, a11y, agent-browser, test-isolation, release, subagent-driven]
files:
  - apps/dashboard-web/src/i18n/index.ts
  - apps/dashboard-web/src/i18n/locales/de/common.json
  - apps/dashboard-web/src/i18n/locales/en/common.json
  - apps/dashboard-web/src/components/TemplatePicker.tsx
  - apps/dashboard-web/src/components/layout/Sidebar.tsx
  - apps/dashboard-web/src/components/LanguageToggle.tsx
  - apps/dashboard-web/src/components/NextStepsCard.tsx
  - apps/dashboard-web/src/routes/ProjectDetail.tsx
  - apps/dashboard-web/src/routes/Focusboard.tsx
  - apps/dashboard-web/src/routes/Chat.tsx
  - apps/dashboard-web/src/routes/Home.tsx
  - apps/dashboard-web/src/routes/TeamBuilder.tsx
  - apps/dashboard-server/src/__tests__/runs-iteration-link.test.ts
related:
  - 2026-06-07-run-flow-audit-followups.md
  - 2026-06-07-better-sqlite3-abi-selfheal.md
  - 2026-06-04-dashboard-ux-overhaul-and-e2e-a11y-cascade.md
  - 2026-06-10-dashboard-responsive-sweep-overlap-detector.md
---

# Dashboard UX-hardening (full agent-browser audit → v2.2.3)

## Problem
A full live audit of the v2.2.2 dashboard (every route/tab/button/feature, driven with `vercel-labs/agent-browser`) found no blockers but a batch of polish gaps: template descriptions hardcoded English in a German-default UI, `<html lang>` stuck at `en`, several a11y holes (nameless collapsed nav links, language dropdown not a menu, duplicate "Bearbeiten"/"Öffnen" button names, missing page headings), contradictory cross-tab state (Team-Chart "no team" while Team Builder showed one), and a project list cluttered with ~14 junk "iter"/"init" projects.

## Root cause
- i18n: built-in templates are server JSON served verbatim; the client never localized them. `index.html` hardcodes `lang="en"` and nothing synced it to i18next.
- a11y: collapsed sidebar relied on a Radix Tooltip for the label (a tooltip is not an accessible name); the 3 duplicate "Öffnen" came from `NextStepsCard` (one per incomplete step); the language dropdown was div+buttons without menu roles.
- Clutter: `runs-iteration-link.test.ts` imported `../db/index.js` **without** importing `./setup.js` first. The repo's test isolation is a side-effect module (`setup.ts`) that sets `WISP_DATA_DIR` to a temp dir before `env.ts`/`db` load. Missing it → the test wrote `iter`/`init` (goal `g`, repo `…/Temp/harness-iter-link-*`) into the real `harness.db`.

## Solution
Four phased, subagent-driven commits on `feat/dashboard-ux-hardening` (dev subagent → adversarial review subagent → agent-browser live-verify per phase), squash-merged as PR #101, released as v2.2.3.
1. i18n: `templates.<id>.{name,description}` in de/en with `t(key, {defaultValue: server})` fallback; DE nav labels; `document.documentElement.lang` synced on init + `languageChanged`.
2. a11y: `aria-label` on collapsed nav links + translated `nav` landmark; `aria-haspopup`/`aria-expanded`/`role=menu`/`menuitem` on LanguageToggle; distinct aria-labels for edit/open/next-step buttons; sr-only `<h1>` on Focusboard + Chat (all return paths); consistent collapse/expand labels.
3. consistency: Team-Chart reword + TeamBuilder "unsaved starter team" hint; explicit success-rate timeframe labels on Home.
4. hygiene: sidebar project search/filter; `import './setup.js';` as the first line of `runs-iteration-link.test.ts`; deleted the 14 junk projects via the API.

## Key snippets
```ts
// i18n/index.ts — keep <html lang> in sync (SSR-safe)
function syncHtmlLang() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = i18n.resolvedLanguage ?? i18n.language;
}
syncHtmlLang();
i18n.on('languageChanged', syncHtmlLang);
```
```ts
// runs-iteration-link.test.ts — MUST be the first import or it writes the real DB
import './setup.js';
import { db } from '../db/index.js';
```

## Verification
8 local gates green (typecheck, test 561 server + 186 web + packages, lint, format, tokens, encoding, inventory); e2e 54 passed/2 skipped (i18n-locale, tooltips button-name, axe a11y, smoke, wave3 — both en+de); CI verify+e2e green; every fix live-probed in a real browser (`lang=de`, German templates, collapsed-nav names, language menu roles, NextSteps distinct names, sidebar filter → "Tip"=TipJar, Team-Chart reword via keyboard tab activation, success-rate labels). The four review subagents caught 6 real residual bugs before commit.

## Lessons
- **agent-browser `@refs` go stale after React re-renders.** Use `find role/text … click`, click-by-text via `eval`, and the native-value-setter for controlled inputs. **Radix tabs don't switch via pointer-click through agent-browser** — focus the tab and press Enter (keyboard activation works).
- **Rebuilding the web bundle while the bundled server is running serves a BROKEN stale index** — the rebuild deletes the old hashed asset files the cached `index.html` references (blank app, `lang` stuck). Restart the server after every web rebuild, or verify against `pnpm dev` (Vite HMR).
- **PowerShell `Invoke-RestMethod` on a JSON array + `@().Count`/`Measure-Object` can report a bogus count** (showed "1" for a 22-item array while `.name` listed all 22). It caused a false data-loss scare — trust the items, not `.Count`. (DB was intact; backed up `harness.db`+`-wal`+`-shm` before touching anything, then confirmed via a `better-sqlite3` node script comparing db-only vs db+wal.)
- **Any server test importing `db/index` must `import './setup.js'` FIRST** (it's a side-effect isolation module, not registered as a global vitest `setupFiles`). Missing it silently pollutes the real `harness.db`.
- **Adversarial review subagents earn their cost**: don't accept "the bug doesn't exist" without grep evidence — the dismissed "3× Öffnen" really existed in `NextStepsCard`.
- An audit eval that only scans `<button>` misses `<input type=search>` — the Agents page already had search (audit false-positive).
