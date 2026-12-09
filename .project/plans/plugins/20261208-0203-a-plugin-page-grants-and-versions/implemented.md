---
title: A plugin's page allows, removes its grants and changes its version - implemented
date: 2026-12-09
refs:
  - git://c634fc8 - the merge of PR 183, which ships it
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts) - `revokePlugin`, `updatePlugin` and `ListedVersion.fits`"
  - "[code://src/resources/plugins/actions.ts](../../../../src/resources/plugins/actions.ts) - the `plugin:install` gate, and the grant, update and version actions"
  - "[code://src/resources/plugins/permissions.ts](../../../../src/resources/plugins/permissions.ts) - the grant words, the notice and the hidden load line"
  - "[code://src/resources/plugins/versions.ts](../../../../src/resources/plugins/versions.ts) - the path test, the list entry, the newer version and the version items"
  - "[code://src/resources/plugins/GrantNotice.tsx](../../../../src/resources/plugins/GrantNotice.tsx) - the notice with Allow under the page's head"
  - "[code://src/resources/plugins/PluginPage.tsx](../../../../src/resources/plugins/PluginPage.tsx) - Update and Change version, the waiting badge and the path line"
  - "[code://src/resources/plugins/PermissionsList.tsx](../../../../src/resources/plugins/PermissionsList.tsx) - Remove beside each granted operation"
  - "[code://src/resources/plugins/rows.ts](../../../../src/resources/plugins/rows.ts) - the waiting group and dot, and the newer mark"
  - "[code://src/resources/plugins/Explorer.tsx](../../../../src/resources/plugins/Explorer.tsx) - Update and Change version in the row menu, and the newer mark"
  - "[code://src/resources/plugins/open-versions.ts](../../../../src/resources/plugins/open-versions.ts) - the version list in the palette"
---

A person sees on a plugin's page and in the plugins list that the plugin waits for a grant. They allow it from a notice under the page's head. Each given grant has Remove beside its operation, and an installed plugin changes version from the head or the row's menu. Every action asks first, says a restart or a refusal in words, and shows only to a person holding `plugin:install`.

## What was built

- [`code://src/bridges/plugins.ts`](../../../../src/bridges/plugins.ts) - `revokePlugin` sends `{ id, grants: [one] }`, `updatePlugin` sends `{ id }`, and `ListedVersion` carries `fits`.
- [`code://src/resources/plugins/actions.ts`](../../../../src/resources/plugins/actions.ts) - `mayManage` gates on the method and `plugin:install`. `mayGrant`, `mayRevoke`, `mayUpdate` and `mayChangeVersion` use it. `revokeOne`, `updateOne`, `changeVersion` and `sayRestart` ask, send and say the answer.
- [`code://src/resources/plugins/permissions.ts`](../../../../src/resources/plugins/permissions.ts) - `grantsInWords`, `grantNotice`, `waitsForGrant` and `withoutGrantLine`.
- [`code://src/resources/plugins/GrantNotice.tsx`](../../../../src/resources/plugins/GrantNotice.tsx) - the warning notice with Allow, drawn under the page's head.
- [`code://src/resources/plugins/PluginPage.tsx`](../../../../src/resources/plugins/PluginPage.tsx) - the waiting badge, Update as the main action for an Incompatible plugin, Change version, and the path line.
- [`code://src/resources/plugins/PermissionsList.tsx`](../../../../src/resources/plugins/PermissionsList.tsx) - Remove beside each granted operation, for a reader `mayRevoke` admits.
- [`code://src/resources/plugins/rows.ts`](../../../../src/resources/plugins/rows.ts) - the "Waiting for a grant" group before Ready, the attention dot, and the newer-version mark.
- [`code://src/resources/plugins/Explorer.tsx`](../../../../src/resources/plugins/Explorer.tsx) - Update and Change version in the row menu's `versions` group, and the newer mark.
- [`code://src/resources/plugins/versions.ts`](../../../../src/resources/plugins/versions.ts) and [`code://src/resources/plugins/open-versions.ts`](../../../../src/resources/plugins/open-versions.ts) - `byPath`, `versionsEntry`, `newerFitting`, `versionItems` and the palette list.
- The i18n strings are in English, Spanish and Portuguese. `docs/subjects/PLUGINS.md` and `CHANGELOG.md` say what the plan adds.

## Verified

- `actions.test.ts`, `permissions.test.ts`, `rows.test.ts`, `versions.test.ts` and `plugins.test.ts` hold the cases for the gate, the words, the wire, the restart, the refusal and the newer mark.
- `pnpm typecheck`, `pnpm test` (217 files, 1398 tests) and `pnpm build` pass.
- PR #183 merged with its `check` CI passing on 2026-12-08.
- Accepted as built by Softov on 2026-12-09.

## Departures from the plan

- `grantNotice` moved out of `GrantNotice.tsx` into `permissions.ts`, so a test reads the notice before and after a revoke; ahpw has no component tests.
- `openVersions` is in `open-versions.ts`, not `actions.ts`, so the actions' tests do not load the palette.
- `PluginSpec` takes `source` beside `name`, and `sourceOfSpec` reads either.
- The row's grant words take the whole list entry, because they need the host's catalog.
- The page's Update keeps the plain label, because the host may pick another version than the list's newest through the registry.

## Left for later

- None.
