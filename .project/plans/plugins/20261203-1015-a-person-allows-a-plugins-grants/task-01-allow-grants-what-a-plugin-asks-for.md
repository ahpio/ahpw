---
title: Allow grants what a plugin asks for
status: done
depends: []
layer: "bridges, plugins"
refs:
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts) - `PLUGINS.grant`, `grantPlugin`, and `ungranted` on the row and the answers"
---

## Objective

The plugin page lists what the plugin asks for, marks what its entry lacks, and offers *Allow*.
An install and a reimport that lack a grant ask for it at once.

## Files

- `UPDATE: src/bridges/plugins.ts` - `PLUGINS.grant`, `PluginManifest.grants`, `PluginRow.ungranted`, `grantPlugin`, and `ungranted` on the install and reload answers.
- `UPDATE: src/resources/plugins/actions.ts` - `mayGrant` and `grantOne`, and the question after an install or a reimport.
- `UPDATE: src/resources/plugins/PermissionsList.tsx` - the *Asks for* list and *Allow*.
- `CREATE: src/resources/plugins/PermissionsList.css` - the mark on a grant the entry lacks.
- `UPDATE: src/resources/plugins/Overview.tsx` - `Features` passes the plugin's id.
- `UPDATE: src/resources/plugins/PluginPage.tsx` - the id to `Features`.
- `UPDATE: src/i18n/en.json` - `plugins/grant` and the page's two words, in es and pt too.
- `UPDATE: src/bridges/plugins.test.ts` - the answers and `grantPlugin`.
- `UPDATE: src/resources/plugins/actions.test.ts` - `grantOne`, and the question after an install and a reimport.

## Steps

1. Read `ungranted` on the row, the install answer and the reload answer.
2. Add `grantPlugin`, which sends `{ id }` and reads `{ id, granted, restart }`.
3. Ask with `confirm`, naming each grant, and grant on a yes.
4. Ask after an install or a reimport whose answer lacks a grant.
5. Draw *Asks for* with each lacking grant marked, and *Allow* for a reader who may grant.

## Validation

- `npx vitest run` passes: 202 files.
- `npx tsc -b` passes.

## Resume

- **Done 2026-12-03:** every step. Not checked in a browser, because the running ahpd is the main checkout's, which sends no `ungranted` yet.
