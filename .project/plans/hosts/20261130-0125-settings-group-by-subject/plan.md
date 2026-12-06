---
title: The settings group by subject
domain: hosts
status: built
priority: medium
created: 2026-11-30
revalidated: 2026-11-30
requires:
  - file:///github/scena/.project/plans/forms/20261130-0124-a-read-only-field-is-locked/plan.md
changes: []
creates: []
refs:
  - git://d62b280 - main when the plan was made, and the last commit that holds the briefs `settings-redo.md` and `plugin-options-follow-the-plugin-grants.md`
  - git://github.com/ahpio/ahpd@7b2789f4f - ahpd main the host keys and the plugin grants were read at
  - "[code://src/resources/host/sections.ts](../../../../src/resources/host/sections.ts) - the sections and their keys, by hand, and the groups the sections view draws"
  - "[code://src/resources/host/sections.test.ts](../../../../src/resources/host/sections.test.ts) - the tests of the groups"
  - "[code://src/resources/host/Settings.tsx#L37-L109](../../../../src/resources/host/Settings.tsx#L37-L109) - `HostSettings`, which saves every changed key with one `root/configChanged`"
  - "[code://src/resources/host/config.ts](../../../../src/resources/host/config.ts) - `changedKeys`, the keys a save sends"
  - "[code://src/resources/plugins/Options.tsx](../../../../src/resources/plugins/Options.tsx) - the plugin page's options, saved one key at a time with `setPluginOption`"
  - "[code://src/resources/plugins/PluginPage.tsx#L120-L137](../../../../src/resources/plugins/PluginPage.tsx#L120-L137) - Enable and Disable on the plugin page"
  - "[code://src/resources/plugins/actions.ts#L10-L15](../../../../src/resources/plugins/actions.ts#L10-L15) - `mayToggle`, which reads only the offered methods"
  - "[code://src/bridges/offers.ts#L99-L105](../../../../src/bridges/offers.ts#L99-L105) - `channelGrantsOf`, the pattern for the grant of each method"
  - "[code://src/bridges/own-grants.ts#L10](../../../../src/bridges/own-grants.ts#L10) - `mayDo` and `useOwnGrants`, the reader's grants"
  - "[code://src/bridges/plugins.ts#L135-L146](../../../../src/bridges/plugins.ts#L135-L146) - `enablePlugin`, `disablePlugin` and `setPluginOption`"
---

## Goal

The settings group their fields by subject, so a person finds a setting by what it does.
Every key the host sends has a section, and the Interface tab uses the same subject names.
A plugin's options follow the plugin grants.
A person who may list plugins sees them, and only a person who may change them can save them.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- A test daemon at ahpd 7f6fe14c8 sent 88 host keys and one key per plugin. `git diff 7f6fe14c8 7b2789f4f` adds no key.
- `rg "'([A-Za-z.]+)'" src/resources/host/sections.ts` against those keys - 27 host keys have no section, such as `permissions`, `defaultAgent` and `modelApi`.
- Interface keys from `uiFields` - `ui.fileSaveMode`, `ui.textWrap` and `ui.fileComments` have no section.
- `rg -n "readOnly" node_modules/@softov/scena/dist/ui/forms` - SchemaForm 0.9.2 does not read `readOnly`. The scena plan in `requires` adds it.
- ahpd `packages/sdk/src/access/users.ts` - the `plugin` groups are `read: ['list']` and `write: ['enable', 'disable', 'options', 'apply', 'reload']`.
- ahpd `packages/sdk/src/host/gate.ts:392-400` - `root/configChanged` needs `config:change`, also for a `plugins.<id>` key.
- ahpd `packages/sdk/src/host/root.ts:694-706` - `ahpd.methods` names the grant of each method.
- ahpd `packages/server/src/commands/config.ts:111` - a plugin's root key is `plugins.<plugin id>`.

### Runtime path

```
root config schema -> settingsGroups -> sections view -> the person sees subject groups
offers + x-ahpd/me -> plugin grants -> the plugin section locked or hidden -> Save: root/configChanged + x-ahpd/plugins/options + enable or disable
```

### Gaps

- `Offers` keeps no grant per method.
- The settings save a plugin's key with `root/configChanged`, which checks `config:change` and not the plugin grants.
- Neither the settings nor the plugin page reads the plugin grants.

## Answers

| What | Source | Task |
| --- | --- | --- |
| Groups follow the subject, not the side that declares a key | Softov, 2026-11-29: "By subject (Recommended)" | 01 |
| The section list stays in ahpw, in `sections.ts` | Softov, 2026-11-29: "ahpw, in sections.ts" | 01 |
| The keys a VS Code window pushes go into the subject groups | Softov, 2026-11-29: "Into the subject groups (Recommended)" | 01 |
| Interface stays its own tab, with the same subject names where one fits | Softov, 2026-11-29: "Its own tab, same subjects (Recommended)" | 01 |
| The groups, sections and keys are the ones the mockup shows | Softov approved `.scratch/mockups/settings-groups.html` on 2026-11-29 | 01 |
| `http` stays in the Listener section for an older host | (defaulted: an older host still sends it) | 01 |
| A plugin's options stay in the settings and on the plugin page | Softov, 2026-11-29: "In both places" | 02 |
| The Plugins group shows only with the plugins list grant; options save only with `plugin:options` | Softov, 2026-11-29: "keep if user has plugin:read, and only save if has plugin:write" | 02 |
| `enabled` follows `plugin:enable` and `plugin:disable` | Softov, 2026-11-29: "Follow enable and disable (Recommended)" | 02 |
| The plugin page uses the same checks | Softov, 2026-11-29: "Yes, both places (Recommended)" | 02 |
| The locked fields come from scena's SchemaForm reading `readOnly` | Softov, 2026-11-29: "SchemaForm honours readOnly (Recommended)" | 02 |
| ahpw reads each grant from the host: `channelGrants` for the list and a new `methodGrants` for each method | (defaulted: clients draw only what the host sends) | 02 |
| A host that names no grant for a method gates it only by the offered methods, as today | (defaulted: an older host) | 02 |
| A save sends each part on its own; when one part fails, the error names that part | (defaulted, in the brief) | 02 |
| `silentClients` goes in Network > Limits, and `agentOffSessions` in Agents > Agents | (defaulted: two keys ahpd main added after the mockup, each beside the keys of its subject) | 02 |
| A plugin key the json view removes is not sent; the plugin page's Remove takes a plugin out | (defaulted: a removal from settings would send `null` for the whole plugin) | 02 |

## Proposed architecture

- **Data flow** - `sections.ts` maps keys to subject sections. `offersOf` reads `methodGrants` from `ahpd.methods`. `pluginGrants` in `own-grants.ts` turns offers and grants into what the reader may do.
- **Event flow** - Save splits the changed keys. Host keys go in one `root/configChanged`. Each changed plugin option goes in `setPluginOption`, and a changed `enabled` goes in `enablePlugin` or `disablePlugin`.
- **State flow** - none new. The draft stays in `drafts`, as today.
- **Layer responsibilities** - `bridges`: offers and grants. `resources/host`: the groups and the save. `resources/plugins`: the page's checks.
- **Source-of-truth files** - [`code://src/resources/host/sections.ts`](../../../../src/resources/host/sections.ts), [`code://src/bridges/own-grants.ts`](../../../../src/bridges/own-grants.ts)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the settings group by subject](task-01-the-settings-group-by-subject.md) | done | - |
| [02 - plugin options follow the grants](task-02-plugin-options-follow-the-grants.md) | done | 01, and scena 0.9.3 |

## Risks and tradeoffs

- A host key that ahpd adds later lands in *Other* until `sections.ts` names it. A test lists the 88 keys, so a new key in a captured schema shows up there.
- Section ids change, so a sections view that remembers its last section opens on the first one once.
- After scena 0.9.3, the host's own read-only keys, such as `workspaceTrust`, are locked too.

## Resume state

- **Done so far:** tasks 01 and 02 on 2026-11-30, shipped in ahpw PR #164; Softov closed the plan on 2026-12-06. [implemented.md](implemented.md) says what was built.
- **Next action:** none.
- **Open questions:** none.
- **Watch out for:** `plugins.<id>` uses the plugin id, the same id `x-ahpd/plugins/options` takes; a `null` grant list means every grant.

## Final verification checklist

- [x] Every screen matches `.scratch/mockups/settings-groups.html`, at 1280 and 760, light and dark.
- [x] Every key a test daemon sends has a section, on both tabs.
- [x] A person with `plugin:list` only sees the plugin sections locked, on the settings and on the plugin page.
- [x] That person still saves the host keys they may change.
- [x] A person without `plugin:list` sees no Plugins group.
- [x] A person with `plugin:options` saves an option from the settings, and the host takes it without `config:change`.
- [x] `pnpm typecheck` and the ahpw suite pass.
