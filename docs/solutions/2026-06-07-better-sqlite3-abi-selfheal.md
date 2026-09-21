---
date: 2026-06-07
tags: [better-sqlite3, native-module, node-abi, esm, launcher, self-heal]
files:
  - scripts/launch-dashboard.ps1
  - scripts/launch-dashboard.sh
  - apps/dashboard-server/src/db/preflight.ts
  - apps/dashboard-server/src/server.ts
  - apps/dashboard-server/package.json
  - packages/memory-mcp/package.json
related:
  - 2026-05-29-better-sqlite3-node24-prebuilt-gap.md
---

# v2.2.2 — better-sqlite3 ABI mismatch crashes the dashboard (install-Node ≠ run-Node)

## Problem
A non-developer's dashboard crashed on startup with `NODE_MODULE_VERSION`. The
Claude Code session installed `better-sqlite3` 12.10.0 with a prebuilt **node-24**
binary, but the dashboard server is launched under the user's **system Node** (a
different ABI) → the native `.node` refuses to load → server dies before boot.

## Root cause
1. **The prebuilt binary is fetched for the Node that runs the INSTALL, not the
   one that runs the server.** `prebuild-install` downloads one ABI-specific
   binary at install time. When the Claude Code CLI's bundled Node (24) installs
   it but the system Node launches the server, the ABIs differ. A version pin
   alone does NOT fix this — the mismatch is about *which Node built it*, not
   which version.
2. **The leaf specifier was `^12.0.0`.** An `npm` install (which ignores pnpm
   `overrides`) resolved 12.10.0 — and 12.10.0 drops the Node-20 *prebuilt
   binary* (its `engines` still lists 20, but no v115 prebuild ships), so a
   Node-20 user would source-compile.
3. **A clear-error guard in `db/index.ts` was DEAD CODE under ESM.** The server
   is `"type":"module"`. A static `import { drizzle } from
   'drizzle-orm/better-sqlite3'` (and `@wisp/memory-mcp` via `app.js`)
   transitively loads the native binary during module-graph evaluation —
   **before** the importing module's body runs. So a try/catch *inside*
   db/index.ts never executes; the raw crash surfaces first.

## Solution
1. **Launcher self-heal (the real fix).** Both launchers probe
   `require('better-sqlite3')` under the launching Node *before* spawn; on a
   mismatch they run `pnpm install --frozen-lockfile` (reconcile to the pinned
   12.9.0) then `pnpm rebuild better-sqlite3` (force a rebuild against THIS Node
   → fetch the ABI-matching prebuild), then re-probe. pnpm resolution factored
   into one reusable helper.
2. **Native-module preflight as the FIRST import in server.ts**
   (`db/preflight.ts`): loads better-sqlite3 behind a try/catch before anything
   transitively imports it; on ABI mismatch prints the rebuild command + exits.
   A successful load caches the binding for the downstream static imports.
3. **Pin `better-sqlite3` to exact `12.9.0`** in both consumer package.json
   (covers Node 20–25 prebuilds), not just the pnpm override, so `npm` installs
   can't drift.
4. `pnpm doctor` loads the module and reports an ABI mismatch.

## Key snippets
```bash
# launcher self-heal (bash) — probe under the launching Node, rebuild on mismatch
probe_sqlite() { (cd "$plugin_root/apps/dashboard-server" && node -e "require('better-sqlite3')") >/dev/null 2>&1; }
if ! probe_sqlite; then
  ensure_pnpm && ( cd "$plugin_root" && $pnpm_cmd install --frozen-lockfile && $pnpm_cmd rebuild better-sqlite3 ) >"$rebuild_log" 2>&1 || true
  probe_sqlite || { echo "still broken; install Node 24 LTS or pnpm rebuild better-sqlite3" >&2; exit 1; }
fi
```

## Verification
- 8 gates + server 561 / web 186 / e2e 54 green; both launchers `bash -n` /
  PS-AST parse-checked; real `node dist/server.js` boot smoke test (preflight +
  DB + `/api/health` = 2.2.2).

## Lessons
- **Under ESM, a guard around a native module must run BEFORE any static import
  that transitively loads it.** Transitive imports are evaluated depth-first
  before the importing module's body, so a try/catch in the same file is dead
  code. Put the guard in a side-effect module imported FIRST. (Adversarial
  review caught this; all 8 gates + e2e had passed with the dead guard.)
- **`pnpm rebuild <pkg>` re-runs the install lifecycle under the current Node**
  (fetches the ABI-matching prebuild) — `pnpm install` alone may relink a
  stale store binary. To also fix version drift, run install (reconcile) THEN
  rebuild.
- **A native-dep version pin must be on the leaf specifier, not only a pnpm
  override** — npm-based installs ignore overrides.
- **`set -e` + `[ test ] && echo`**: if the test is false the `&&` list exits
  non-zero and aborts the script. Use an explicit `if` for optional messages.
