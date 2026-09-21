---
date: 2026-06-04
tags: [i18n, prettier, json, surgical-diff, react-i18next]
files:
  - apps/dashboard-web/src/i18n/locales/de/common.json
  - apps/dashboard-web/src/i18n/locales/en/common.json
related:
  - 2026-06-01-goap-planner-solver-and-ui-hardening.md
  - 2026-05-31-dashboard-i18n-audit-fix-round.md
  - 2026-06-01-dashboard-confidence-audit-round2.md
---

# Adding an i18n key with JSON.stringify reformats the whole locale file (Prettier objectWrap)

## Problem
Adding two keys to `de`/`en` `common.json` programmatically with
`fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n')` produced a **~80-line
diff per file** — every previously single-line entry like
`"riley": { "description": "…" }` got expanded to three lines — instead of the
~4 lines the two new keys should have touched. All 8 gates (including
`prettier --check`) stayed green, so it shipped (PR #89) before the noise was
noticed in the merge diff.

## Root cause
Prettier 3's default **`objectWrap: "preserve"`** decides per-object whether to
expand or collapse based on the **original** source: if there was a newline
right after the opening `{`, Prettier keeps it expanded; if the object sat on
one line, Prettier keeps it collapsed. The locale files were hand-maintained
with short objects collapsed onto one line. `JSON.stringify(obj, null, 2)` has
no such rule — it **always** expands every non-empty object. The output is
therefore Prettier-*valid* (so `format:check` passes) but does **not** match the
file's original collapsed formatting, so it rewrites every untouched
single-line entry. "Matches Prettier" had been conflated with "matches the
existing file"; only the former is true.

## Solution
To add/remove an i18n key with a **surgical** diff, don't re-serialize the whole
object. Insert the key as text at the right spot, preserving all existing
formatting. For a new top-level namespace, append before the final `}`:

```js
// surgical: touches only the inserted lines
const src = fs.readFileSync(p, 'utf8').replace(/\n}\s*$/, '');
const block =
  `,\n  "auth": {\n    "bannerTitle": ${JSON.stringify(title)},\n` +
  `    "bannerFallback": ${JSON.stringify(fallback)}\n  }\n}\n`;
fs.writeFileSync(p, src + block);
```

Or simplest for one or two keys: a targeted `Edit` on the closing brace of the
adjacent block. Either way, run `prettier --check` after — it passes *without*
having reformatted anything else. (Re-running `prettier --write` does **not**
undo an already-expanded object, because `objectWrap: "preserve"` now sees the
expanded form as the source of truth — so the damage is not auto-reversible once
committed.)

## Verification
- A targeted insert yields a diff of only the new lines; `pnpm format:check`
  green; DE/EN key parity unchanged.
- The shipped-as-is expansion (PR #89, commit `96d78c6`) is whitespace-only —
  semantically identical, parity intact, Prettier-clean — so it was left rather
  than churned back; the lesson is to avoid the full re-serialization next time.

## Lessons
- **`JSON.stringify(obj, null, 2)` is Prettier-valid but not formatting-stable.**
  Prettier's `objectWrap: "preserve"` keeps collapsed objects collapsed;
  JSON.stringify always expands. So programmatic re-serialization of a
  hand-maintained JSON file produces a noisy, non-surgical diff even though every
  gate stays green. This **corrects** the earlier note in
  [[2026-06-01-goap-planner-solver-and-ui-hardening]] that JSON.stringify
  "matches Prettier exactly" — it matches Prettier's *validity*, not the file's
  existing collapsed layout.
- **A green `format:check` does not imply a minimal diff.** Read the actual diff
  (`git show --stat`, line count) before committing a programmatic file edit; a
  4-key change that shows as 80 changed lines is a red flag.
- For add/remove of a handful of i18n keys, **a targeted text insert or `Edit`
  beats full re-serialization** — same parity guarantee, surgical diff. See the
  i18n key-scanner approach in [[2026-05-31-dashboard-i18n-audit-fix-round]].
