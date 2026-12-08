---
title: Update and Change version
status: done
depends: [task-01-a-waiting-grant-shows-on-page-and-list.md]
layer: "bridges, resources plugins, i18n"
refs:
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts) - `installPlugin`, `availablePlugins` and `ListedVersion`"
  - "[code://src/resources/plugins/ListedPluginPage.tsx](../../../../src/resources/plugins/ListedPluginPage.tsx) - the version picker of a plugin not installed"
  - "[code://src/resources/plugins/PluginPage.tsx](../../../../src/resources/plugins/PluginPage.tsx) - the head and the list entry"
  - "[code://src/resources/plugins/Explorer.tsx](../../../../src/resources/plugins/Explorer.tsx) - the row menu and the lists"
  - "[code://src/shell/CommandPalette.tsx#L33](../../../../src/shell/CommandPalette.tsx#L33) - `openPalette`"
---

## Objective

An installed plugin's head and row menu offer Update and Change version to a reader holding `plugin:install`. Update moves it to the newest version that fits; Change version installs a version its list holds, up or down. An Incompatible plugin offers Update as its main action, and a row with a newer fitting version is marked.

## Files

- `UPDATE: src/bridges/plugins.ts` - `PLUGINS.update`, `updatePlugin`, and `fits` on `ListedVersion`.
- `UPDATE: src/bridges/plugins.test.ts` - the wire of `updatePlugin`.
- `CREATE: src/resources/plugins/versions.ts` - `byPath`, `versionsEntry`, `newerFitting` and `versionItems`.
- `CREATE: src/resources/plugins/versions.test.ts` - their cases.
- `UPDATE: src/resources/plugins/actions.ts` - `mayUpdate`, `mayChangeVersion`, `versionsByPath`, `updateOne` and `changeVersion`.
- `CREATE: src/resources/plugins/open-versions.ts` - `openVersions`, the version list in the palette.
- `UPDATE: src/resources/plugins/ListedPluginPage.tsx` - `versionsInstall` moved to `versions.ts`.
- `UPDATE: src/resources/plugins/actions.test.ts` - ask, send, from and to, restart, refusal and gate.
- `UPDATE: src/resources/plugins/PluginPage.tsx` - Update and Change version in the head, or the line on a path plugin.
- `UPDATE: src/resources/plugins/rows.ts` - the newer mark on the first line.
- `UPDATE: src/resources/plugins/rows.test.ts` - the mark.
- `UPDATE: src/resources/plugins/Explorer.tsx` - Update and Change version in the row menu, and the newer mark.
- `UPDATE: src/i18n/en.json` - the version words.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Add `PLUGINS.update` and `updatePlugin(host, id)`, answering `{ id, from, to, restart }`.
2. Add `fits` to `ListedVersion`, and correct its note on `deprecated`.
3. Write `byPath(spec)`, true for a source that names a path.
4. Write `versionsEntry(plugins, id)`, the entry from the plugin's own list, else from a list that has it installed from none.
5. Write `newerFitting(entry)`, the first version before the running one with `fits: true` and no `deprecated`.
6. Write `versionItems`, the versions newest first, each marked running, fitting or not, and deprecated.
7. Write `updateOne`, which asks, sends, reads again, and says `from` and `to` or that nothing moved.
8. Write `changeVersion`, which asks, installs `<source>@<version>` with the list, reads again and says it.
9. Write `openVersions`, which reads `available` and opens the items in the palette.
10. Write `mayUpdate` and `mayChangeVersion` over `mayManage`, refusing a path source.
11. Refuse Change version for a `github:` source and a plugin no list has.
12. Draw Update and Change version in the head, Update as primary for an Incompatible plugin.
13. Draw the path line when the reader would otherwise see the actions.
14. Add both to the row menu, and the newer mark to the row.
15. Add the words in en, es and pt.
16. Write the tests.

## Validation

- `plugins.test.ts`: `updatePlugin` sends `{ id }` and reads `from`, `to` and `restart`.
- `versions.test.ts`: a path, the entry, the newer version and the items' marks.
- `actions.test.ts`: a no sends nothing, and Update and Change version send their wire.
- `actions.test.ts`: `restart` warns, and a refusal is the host's words.
- `actions.test.ts`: the gate needs `plugin:install` and a source that is not a path.
- `rows.test.ts`: the newer mark.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

- **Done 2026-12-08:** `updatePlugin` sends `{ id }`, and `ListedVersion` carries `fits`. `updateOne` and `changeVersion` ask, send, read again, and say the move, the restart or the host's refusal. `changeVersion` asks for a grant the new version lacks, as an install does.
- **Done 2026-12-08:** the head offers Update, primary for an Incompatible plugin, and Change version. The row menu offers both in a `versions` group. A row whose list holds a newer fitting version says "<version> available" on its first line.
- **Departure:** `openVersions` is in `open-versions.ts`, not `actions.ts`, so the actions' tests do not load the palette.
- **Departure:** `PluginSpec` takes `source`, which ahpd writes, beside `name`; `sourceOfSpec` reads either.
- **Found:** the page's Update keeps the plain label: the host may pick another version than the list's newest, through the registry.
