---
title: A plugin's page allows, removes its grants and changes its version
domain: plugins
status: active
priority: high
created: 2026-12-08
revalidated: 2026-12-08
requires:
  - plans/plugins/20261203-1015-a-person-allows-a-plugins-grants/plan.md
refs:
  - git://210f30d - the commit of ahpw this plan was read at
  - git://9f71c9a23 - the commit of ahpd's branch plugin/a-grant-can-be-taken-back whose wire this plan reads
  - file:///github/ahpd/.project/plans/plugin/20261208-0031-a-grant-can-be-taken-back/deferred.md - what ahpw draws and sends, row by row (ahpd #711)
  - file:///github/ahpd/.project/plans/plugin/20261203-0822-a-client-grants-a-plugin/plan.md - the earlier plan that serves `ungranted` and `x-ahpd/plugins/grant`
  - file:///github/ahpd/packages/server/src/pluginschannel.ts - `revokeMethod`, `updateMethod`, `availableMethod` and the served install, with their answers
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts) - the plugins bridge: the row, `grantPlugin`, `installPlugin`, `availablePlugins` and `ListedVersion`"
  - "[code://src/bridges/own-grants.ts](../../../../src/bridges/own-grants.ts) - `mayCall` and `mayDo`, the grants check the page's buttons pass"
  - "[code://src/resources/plugins/actions.ts](../../../../src/resources/plugins/actions.ts) - `grantOne`, `installListed` and `rereadAfterChange`: ask first, send, read again, say a refusal"
  - "[code://src/resources/plugins/PluginPage.tsx](../../../../src/resources/plugins/PluginPage.tsx) - the page's head, its restart note and its list entry"
  - "[code://src/resources/plugins/PermissionsList.tsx](../../../../src/resources/plugins/PermissionsList.tsx) - *Asks for*, *Granted to it* and today's *Allow*"
  - "[code://src/resources/plugins/permissions.ts](../../../../src/resources/plugins/permissions.ts) - `grantsBySubject`, the host's words for a grant"
  - "[code://src/resources/plugins/rows.ts](../../../../src/resources/plugins/rows.ts) - `pluginRows`, the list's rows"
  - "[code://src/resources/plugins/Explorer.tsx](../../../../src/resources/plugins/Explorer.tsx) - the list, its row menu, and the lists it already reads"
  - "[code://src/resources/plugins/ListedPluginPage.tsx](../../../../src/resources/plugins/ListedPluginPage.tsx) - the version picker of a plugin not installed"
  - "[code://src/resources/agents/Page.tsx#L140-L146](../../../../src/resources/agents/Page.tsx#L140-L146) - the standby notice with Install, the shape the grant notice copies"
  - "[code://src/shell/CommandPalette.tsx#L33](../../../../src/shell/CommandPalette.tsx#L33) - `openPalette`, which opens a list of choices from a page or a menu"
  - "[code://src/shell/notify/say.ts](../../../../src/shell/notify/say.ts) - `done`, `warn` and `failed`"
  - "[code://src/resources/host/restart.ts](../../../../src/resources/host/restart.ts) - `RESTART_HOST`, the command a notification's Restart runs"
---

## Goal

A person sees on a plugin's page and in the plugins list that the plugin waits for a grant. The person allows it from a notice under the page's head. Under *Granted to it* each grant has Remove, which takes that grant back. An installed plugin offers Update, to the newest version that fits the host, and Change version, to any version its list holds, up or down. Each action asks first, says a restart or a refusal in words, and shows only to a person who holds `plugin:install`.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note. The facts were checked at ahpw `210f30d` and ahpd `9f71c9a23`.

### Searches performed

- `rg "ungranted" src` - read by the bridge, `PermissionsList` and `actions.ts`; the list and the page's head do not read it.
- `rg "plugin:install" src --glob '*.ts*'` - nothing checks the grant itself; `mayGrant` reads the method's grant through `mayCall`.
- `rg "revoke|plugins/update" src` - nothing; neither method is sent.
- `rg "fits" src/bridges/plugins.ts` - `ListedVersion` has no `fits`.
- `rg "openPalette\(" src` - a list of choices opens through the palette from a command, a menu or a button.
- `rg "does not grant" /github/ahpd/packages/server/src/plugins.ts` - the load's line for a missing grant; it has no `ref`, so only its words tell it apart.

### Runtime path

```
row.ungranted -> grant notice (Allow) -> grantOne -> x-ahpd/plugins/grant -> reread -> notice gone
Granted to it Remove -> revokeOne -> x-ahpd/plugins/revoke { id, grants: [one] } -> reread -> notice back when the manifest asks for it
head Update -> updateOne -> x-ahpd/plugins/update { id } -> from/to in words
head Change version -> available versions (palette) -> changeVersion -> x-ahpd/plugins/install { source: <source>@<version> }
```

### Gaps

- The list says Ready for a plugin that waits for a grant, and only the load's long line says otherwise.
- *Allow* sits under the Features tab.
- No bridge call for `revoke` or `update`, and no `fits` on a listed version.
- No action checks `plugin:install`.

## Answers

| What | Source | Task |
| --- | --- | --- |
| A plugin with `ungranted` shows a notice under its page's head, "<Plugin> asks for: <grants in words>", with Allow, the existing grant action that asks first, as the agent page shows Install | Softov, 2026-12-08: "Notice + Allow on the page" | 01 |
| The plugins list marks a row with `ungranted` as waiting for a grant, not only with the load's long line | Softov, 2026-12-08: "Notice + Allow on the page" | 01 |
| Under *Granted to it*, each grant has Remove, which asks first and sends `x-ahpd/plugins/revoke` `{ id, grants: [one] }`; `restart: true` and a refusal are said in words; a removed grant the manifest still asks for brings the notice back | Softov, 2026-12-08: "Remove per grant" | 02 |
| An installed plugin's head and its row menu offer Update (`x-ahpd/plugins/update` `{ id }`) and Change version (the list's versions from `available`, newest first, each marked fits or not and deprecated, the running one marked; installs `<source>@<version>`, also to go back down) | Softov, 2026-12-08: "Update + Change version" | 03 |
| An Incompatible plugin offers Update as its main action | Softov, 2026-12-08: "Update + Change version" | 03 |
| A row whose list has a newer version that fits is marked | Softov, 2026-12-08: "Update + Change version" | 03 |
| Update and Change version ask first, and say `restart: true` and `from`/`to` in words | Softov, 2026-12-08: "Update + Change version" | 03 |
| A plugin configured by a path offers neither, with a line saying why; a `github:` source or a plugin no list has offers no Change version | Softov, 2026-12-08: "Update + Change version" | 03 |
| Every action shows only to a person holding `plugin:install`, with ahpw's grant helpers | Softov, 2026-12-08 | 01, 02, 03 |
| i18n strings in en, es and pt | Softov, 2026-12-08 | 01, 02, 03 |
| An action shows when the host offers its method, `mayCall` admits the reader, and `mayDo` finds `plugin:install`; `mayGrant` takes the same check | (defaulted: the host names the method's grant, and `plugin:install` is the grant the answers name) | 01 |
| The grants in words are the host's title for each subject with its operations, as `grantsBySubject` gives them: "Sessions: create; Chats: send" | (defaulted: the words *Permissions* already shows) | 01 |
| Allow shows once, on the notice; the Features tab keeps the *Not granted yet* marks without a second Allow | (defaulted: two Allow buttons read as two different things, as the agent plan found for Install) | 01 |
| The page's state badge and the row's dot say "Waiting for a grant" in the warning tone while a `ready` row has `ungranted`; a row in another state keeps its state | (defaulted: the state the host sends is still shown where it is a problem) | 01 |
| By state, a `ready` row with `ungranted` is listed under its own group, "Waiting for a grant", just before Ready | (defaulted: the group heading said Ready, which is what Softov read) | 01 |
| While the notice shows, the page and the row hide the load's alert whose words hold "which its entry does not grant"; any other words show as before | (defaulted: ahpd's deferred row says ahpw may hide it, and the line has no `ref`) | 01 |
| Remove is an icon button beside each granted operation, named "Remove <grant>"; its question says the plugin stops what it does with it when the manifest asks for it | (defaulted: the deferred row on `manifest.grants`) | 02 |
| `restart: true` is a warning notification that names what waits for the restart, with Restart when the host offers it | (defaulted: the page's restart note says only that something waits) | 02, 03 |
| Change version opens a list in the palette, from the head and from the row menu | (defaulted: one list for both places, as the layout and theme lists open) | 03 |
| The running version and a version marked not fitting are in the list but cannot be picked; the mark says the `sdk` range | (defaulted: the host refuses a version that does not fit, and the running one changes nothing) | 03 |
| The versions come from the list entry whose `installed.id` is the row's id, from the plugin's own list, else from a list that has it installed from none | (defaulted: the deferred row "the entry whose `installed.id` is the row's `id`") | 03 |
| The pick sends the list's `marketplace` with the source, as an install from the list does | (defaulted: `installListed` sends it, so the version is read from the same list) | 03 |
| A newer version is one the list holds before the running one, with `fits: true` and no `deprecated`; a running version the list does not hold marks nothing | (defaulted: the list is newest first, and ahpw has no semver reader) | 03 |
| A path source starts with `.`, `/`, `~`, a drive letter or `file:`, as ahpd's `isPackageName` reads it | (defaulted: ahpd's own test) | 03 |
| The plugins docs and the changelog say what this plan adds | (defaulted: as each plugins plan does) | 04 |

## Proposed architecture

- **Data flow** - the row gives `ungranted`, `manifest.grants` and `spec.grants`. `available` gives each listed version with `fits`. The actions send `grant`, `revoke`, `update` and `install`, then read the channel and the root again.
- **Event flow** - each button runs one action in `actions.ts`, which asks with `confirm`, sends, reads again and says the answer with `done`, `warn` or `failed`. The row's next `ungranted` shows or hides the notice.
- **State flow** - nothing new is stored. The page reads the list entry it already reads, and the list reads the lists it already reads.
- **Layer responsibilities** - each layer does one part:
  - bridges: `revokePlugin`, `updatePlugin` and `fits`.
  - resources plugins: the gate, the actions, the notice, the grant rows, the version list and the marks.
  - i18n: the words.
- **Source-of-truth files** - [`code://src/resources/plugins/actions.ts`](../../../../src/resources/plugins/actions.ts) and [`code://src/resources/plugins/versions.ts`](../../../../src/resources/plugins/versions.ts), which task 03 creates.

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - A waiting grant shows on the page and list](task-01-a-waiting-grant-shows-on-page-and-list.md) | done | - |
| [02 - Each granted grant has Remove](task-02-each-granted-grant-has-remove.md) | done | 01 |
| [03 - Update and Change version](task-03-update-and-change-version.md) | done | 01 |
| [04 - The docs say it](task-04-the-docs-say-it.md) | done | 01, 02, 03 |

## Risks and tradeoffs

- The load's line is told apart by its words. A new wording in ahpd shows it again beside the notice - nothing breaks, the line is said twice.
- A host before ahpd #711 offers no `revoke` or `update`, so Remove and Update do not show there.
- A host before ahpd #711 sends no `fits` - Change version marks no version as fitting or not.

## Resume state

- **Done so far:** tasks 01 to 04, 2026-12-08.
- **Next action:** Softov's check by hand on an ahpd with #711; then `implemented.md` and `status: built` by whoever closes the plan.
- **Open questions:** none.
- **Watch out for:** `mayGrant` changes for every caller; Remove sends the grant as the entry writes it, not as `grantParts` splits it.

## Final verification checklist

- [x] `pnpm typecheck` passes.
- [x] `pnpm test` passes.
- [x] `pnpm build` passes.
- [x] Each action's wire, the grant gate and the returning notice have a test.
- [x] `scripts/lint-prose.mjs` passes on this plan's folder, or each finding is kept on purpose.
- [ ] The notice, Remove, Update and Change version checked by hand on an ahpd with #711.
