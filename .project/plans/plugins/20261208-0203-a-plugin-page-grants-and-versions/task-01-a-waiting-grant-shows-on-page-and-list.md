---
title: A waiting grant shows on the page and in the list
status: done
depends: []
layer: "resources plugins, i18n"
refs:
  - "[code://src/resources/plugins/actions.ts](../../../../src/resources/plugins/actions.ts) - `mayGrant` and `grantOne`"
  - "[code://src/resources/plugins/PluginPage.tsx](../../../../src/resources/plugins/PluginPage.tsx) - the head, where the notice goes"
  - "[code://src/resources/plugins/PermissionsList.tsx](../../../../src/resources/plugins/PermissionsList.tsx) - today's Allow"
  - "[code://src/resources/plugins/rows.ts](../../../../src/resources/plugins/rows.ts) - `pluginRows`"
  - "[code://src/resources/agents/Page.tsx#L140-L146](../../../../src/resources/agents/Page.tsx#L140-L146) - the standby notice"
---

## Objective

A plugin with `ungranted` shows "<Plugin> asks for: <grants in words>" with Allow under its page's head. The list puts its row under "Waiting for a grant". Allow and every later action show only to a reader holding `plugin:install`.

## Files

- `UPDATE: src/resources/plugins/actions.ts` - `mayManage`, the `plugin:install` gate, and `mayGrant` over it.
- `UPDATE: src/resources/plugins/permissions.ts` - `grantsInWords`, `waitsForGrant` and `withoutGrantLine`.
- `CREATE: src/resources/plugins/GrantNotice.tsx` - the notice with Allow.
- `UPDATE: src/resources/plugins/PluginPage.tsx` - the notice under the head, and the waiting badge.
- `UPDATE: src/resources/plugins/PermissionsList.tsx` - Allow moves to the notice.
- `UPDATE: src/resources/plugins/Overview.tsx` - the alerts leave out the grant line while the notice shows.
- `UPDATE: src/resources/plugins/rows.ts` - the waiting group, dot and line.
- `UPDATE: src/resources/plugins/Explorer.tsx` - the waiting words.
- `UPDATE: src/resources/plugins/actions.test.ts` - the gate.
- `UPDATE: src/resources/plugins/permissions.test.ts` - the words and the hidden line.
- `UPDATE: src/resources/plugins/rows.test.ts` - the waiting row.
- `UPDATE: src/i18n/en.json` - the notice and the waiting words.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Write `mayManage(offers, grants, method)` as `mayCall` and `mayDo(grants, 'plugin:install')`.
2. Make `mayGrant` call `mayManage` with `PLUGINS.grant`.
3. Write `grantsInWords` over `grantsBySubject`, joining each title with its operations.
4. Write `waitsForGrant(row)`, true for a `ready` row with `ungranted`.
5. Write `withoutGrantLine(alerts, row)`, which drops the grant line while `ungranted` is present.
6. Write `GrantNotice`, a warning `Alert` with the words and Allow, as the agent's standby notice.
7. Draw `GrantNotice` under the page's head, and the waiting badge in place of Ready.
8. Remove Allow from `PermissionsList`, and keep the missing marks.
9. Filter the Overview alerts and the row lines through `withoutGrantLine`.
10. Give a waiting row its own group before Ready, the `attention` dot and a line naming the grants.
11. Add the words in en, es and pt.
12. Write the tests.

## Validation

- `actions.test.ts`: `mayGrant` needs the method offered and `plugin:install` held.
- `permissions.test.ts`: the words, the waiting test and the hidden line.
- `rows.test.ts`: a waiting row is in its group, with its dot and line, and without the long line.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

- **Done 2026-12-08:** `mayManage` gates on the method and `plugin:install`, and `mayGrant` uses it. `GrantNotice` draws the words and Allow under the head. The badge and the row say "Waiting for a grant", and the row has its own group before Ready.
- **Done 2026-12-08:** `withoutGrantLine` hides ahpd's grant line on the page and the row while `ungranted` is present. The row names the grants on a line of its own, in every state.
- **Found:** the row's `asks` words take the whole entry, because the grant words need the host's catalog.
