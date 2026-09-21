---
date: 2026-06-10
tags: [dashboard, responsive, tailwind-breakpoints, chrome-devtools-mcp, overlap-detector]
files:
  - apps/dashboard-web/src/routes/Focusboard.tsx
  - apps/dashboard-web/src/routes/Chat.tsx
  - apps/dashboard-web/src/routes/Home.tsx
  - apps/dashboard-web/src/routes/TeamBuilder.tsx
  - apps/dashboard-web/src/routes/PlanEditor.tsx
  - apps/dashboard-web/src/routes/ProjectDetail.tsx
  - apps/dashboard-web/src/routes/RunView.tsx
  - apps/dashboard-web/src/routes/Goap.tsx
  - apps/dashboard-web/src/components/layout/TopBar.tsx
  - apps/dashboard-web/src/components/PreviewFrame.tsx
  - apps/dashboard-web/src/components/TeamRoleCard.tsx
  - apps/dashboard-web/src/components/AutopilotToggle.tsx
related:
  - 2026-06-07-dashboard-ux-hardening.md
  - 2026-06-04-dashboard-ux-overhaul-and-e2e-a11y-cascade.md
---

# Dashboard-weiter Responsive-Sweep: Panes überlappten bei schmalen Fenstern (PR #108)

## Problem

User-Report: Im Focusboard überschneiden sich Elemente bei kleinerem Browser-Tab. Der Sweep über alle Routen fand dieselbe Bug-Klasse überall: Bei 1024px Viewport quetschten fixe Seitenspalten die Mittel-Panes auf ~100–230px (Focusboard-Vorschau blutete ungeclippt UNTER die Chat-Spalte), die TopBar-Suche brach mehrzeilig über den Inhalt, die Projekt-Tab-Leiste machte „Vorschau"/„Einstellungen" unerreichbar, der PlanEditor-Canvas verschwand komplett.

## Root cause

Drei wiederkehrende Muster:

1. **Viewport-Breakpoints ignorieren die App-Sidebar (~250px).** `lg:`-gated Drei-Spalten-Layouts (Focusboard `lg:flex`, Chat `lg:grid-cols-[260px_1fr_280px]`) feuern bei 1024px Viewport, obwohl der Content nur ~776px hat → fixe Spalten (360+300) lassen der Mitte ~100px.
2. **Kein Clipping auf Panes**: `overflow` blieb visible → Inhalt mit Mindestbreite blutet unter Nachbar-Panes statt zu scrollen (sieht aus wie Überlappung, weil das Nachbar-Panel transluzent darüber liegt).
3. **Nicht-wrappende Flex-Header mit `shrink-0`-Aktionsclustern**: Titel wird auf Wortbreite gequetscht oder Buttons laufen über die Viewport-Kante (Home-Hero, Goap, RunView, PlanEditor-Toolbar, TeamRoleCard, AutopilotToggle, TopBar-Suche ohne `min-w-0`/`truncate`).

## Solution

Pro Muster ein Standard-Fix: Seitenspalten ein Breakpoint später (`lg`→`xl`) bzw. Stack unter `md`; `overflow-y-auto` auf die quetschbare Pane (clippt per CSS-Spec auch horizontal → Bleed unmöglich); `flex-wrap` + `min-w-0`/`truncate` auf Header-Zeilen; TabsList `max-w-full overflow-x-auto justify-start`; Tabellen-artige Grids in `overflow-x-auto`-Wrapper mit `min-w-[…]`.

## Key snippets

Programmatischer Overlap-Detektor (Chrome DevTools MCP `evaluate_script`, SPA-Navigation über alle Routen ohne Reload):

```js
// pro Route: pushState + PopStateEvent, dann messen
window.history.pushState({}, '', route);
window.dispatchEvent(new PopStateEvent('popstate'));
await sleep(1100);
for (const el of document.querySelectorAll('main *')) {
  if (el.closest('.overflow-x-auto')) continue; // scrollbare Tabellen = benign
  const r = el.getBoundingClientRect();
  if (r.right > vw + 1) edge++; // über die Viewport-Kante
  const cs = getComputedStyle(el);
  if (cs.overflowX === 'visible' && el.scrollWidth > el.clientWidth + 2) bleed++; // ungeclippter Bleed
}
```

Der Pane-Fix (Focusboard, sinngemäß auch Chat/PlanEditor):

```tsx
<div className="flex min-h-0 flex-1 flex-col md:flex-row">
  <section className="... md:w-[300px] lg:w-[360px] 2xl:w-[440px]">
  <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
  <aside className="hidden w-[300px] shrink-0 ... xl:flex">  {/* lg → xl */}
```

## Verification

Detektor-Sweep über 18 Seiten (alle Routen + 6 Projekt-Tabs) bei 640/1024/1366px: vorher 137 Edge-Elemente auf Home@640, Vorschau-Bleed 195px-in-108px-Pane@1024 — nachher überall **0 Edge, 0 Bleed, 0 Seiten-Scroll**; TabsList live bis zum letzten Tab gescrollt; dark+light-Screenshots geprüft; 8 Gates grün, e2e 54/54, CI grün auf PR #108 + main (`0660ba7`).

## Lessons

- **Viewport-Breakpoints lügen, wenn eine fixe Sidebar Breite frisst**: `lg:` heißt 1024px *Viewport*, nicht 1024px *Content*. Side-Rails in Drei-Spalten-Layouts gehören einen Breakpoint höher als die Intuition sagt (oder Container-Queries — im Repo bisher ungenutzt).
- **`overflow-y-auto` clippt auch horizontal**: Ist eine Achse non-visible, wird die andere per CSS-Spec zu auto — eine Eigenschaft genügt, um Pane-Bleed strukturell unmöglich zu machen.
- **`getBoundingClientRect` ignoriert Clipping** — der Edge-Detektor liefert False-Positives für Inhalte in `overflow-x-auto`-Wrappern (Workers/Insights-Tabellen). Erst Wrapper prüfen, dann fixen.
- **`justify-center` + `overflow-x-auto` macht den linken Rand unerreichbar** (Flexbox-Klassiker) — beim Scrollbar-Machen der Radix TabsList `justify-start` mitgeben.
- **`flex-wrap` auf dem Parent reicht nicht, wenn das Kind `flex-1 min-w-0` hat**: Es schrumpft statt zu wrappen (→ Mid-Word-Breaks im TeamRoleCard-Titel). Eine `min-w-[8rem]` auf dem Titel erzwingt den Wrap des Aktionsclusters.
- **Bundled-Mode: nach jedem Web-Rebuild Server neu starten** (alter Index referenziert gelöschte Asset-Hashes) — galt auch für jede Verify-Iteration dieses Sweeps.
- Benign belassen: 11px-Bleeds innerhalb von Karten-Padding, react-flow-Interna, `wisp-dot pulse`.
