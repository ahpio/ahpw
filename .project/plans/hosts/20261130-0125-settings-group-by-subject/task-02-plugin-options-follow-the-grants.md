---
title: Plugin options follow the grants
status: done
depends: [task-01-the-settings-group-by-subject.md]
layer: "bridges, resources/host, resources/plugins"
refs:
  - "[code://src/bridges/offers.ts#L99-L105](../../../../src/bridges/offers.ts#L99-L105) - `channelGrantsOf`, the pattern for `methodGrantsOf`"
  - "[code://src/bridges/own-grants.ts#L10](../../../../src/bridges/own-grants.ts#L10) - `mayDo`, which the plugin checks use"
  - "[code://src/resources/host/Settings.tsx#L37-L109](../../../../src/resources/host/Settings.tsx#L37-L109) - the host tab and its save"
  - "[code://src/resources/plugins/Options.tsx](../../../../src/resources/plugins/Options.tsx) - the plugin page's options"
  - "[code://src/resources/plugins/actions.ts#L10-L15](../../../../src/resources/plugins/actions.ts#L10-L15) - `mayToggle`"
---

## Objective

A plugin's section in the settings shows only to a person who may list plugins.
Its options and `enabled` are locked unless the person holds the grant of the method that saves them.
Save sends them through the plugin methods.
The plugin page uses the same checks.

## Files

- `UPDATE: package.json` - `@softov/scena` to 0.9.3, the first release with `readOnly` in SchemaForm.
- `UPDATE: pnpm-lock.yaml` - the new scena.
- `UPDATE: pnpm-workspace.yaml` - admit scena 0.9.3 in `minimumReleaseAgeExclude`, if it is younger than the minimum age.
- `UPDATE: src/bridges/offers.ts` - add `methodGrants` to `Offers`, read by `methodGrantsOf` from `ahpd.methods`.
- `UPDATE: src/bridges/offers.test.ts` - test `methodGrants`.
- `UPDATE: src/bridges/own-grants.ts` - add `mayCall(offers, grants, method)` and `mayReadChannel(offers, grants, scheme)`.
- `CREATE: src/resources/host/plugin-keys.ts` - lock or drop the `plugins.<id>` keys of a schema, and split a save into host keys and plugin changes.
- `CREATE: src/resources/host/plugin-keys.test.ts` - tests of the lock and the split.
- `UPDATE: src/resources/host/Settings.tsx` - use the locked schema, and save in parts with one error per failed part.
- `UPDATE: src/resources/plugins/Options.tsx` - lock the form and hide Save without `plugin:options`.
- `UPDATE: src/resources/plugins/actions.ts:10-12` - `mayToggle` also checks the grant of the method.
- `UPDATE: src/resources/plugins/PluginPage.tsx:120-137` - pass the reader's grants to `mayToggle`.
- `UPDATE: src/i18n/en.json` - the line for a locked plugin, and the error for a part not saved.
- `UPDATE: src/i18n/es.json` - the same keys in Spanish.
- `UPDATE: src/i18n/pt.json` - the same keys in Portuguese.
- `UPDATE: CHANGELOG.md` - one Changed line.

## Steps

1. Move ahpw to `@softov/scena` 0.9.3, and run `pnpm install`.
2. Add `methodGrantsOf` beside `channelGrantsOf`, and set `methodGrants` in `offersOf` when the host names one.
3. Add `mayCall`, true when the host offers the method and the reader holds its grant, if the host names one.
4. Add `mayReadChannel`: the reader holds the channel's grant when the host names one.
5. In `plugin-keys.ts`, write `pluginSchema(schema, offers, grants)`.
6. Make `pluginSchema` drop every `plugins.<id>` key when `mayReadChannel` fails for the plugins channel.
7. Make `pluginSchema` set `readOnly` on `options` without `mayCall` for `PLUGINS.options`.
8. Make `pluginSchema` set `readOnly` on `enabled` without `mayCall` for the method that turns it the other way.
9. In `plugin-keys.ts`, write `splitSave(changed, held, values)` into host keys, option changes per plugin, and `enabled` changes.
10. Make `splitSave` leave out a `null` for a `plugins.<id>` key.
11. In `HostSettings`, draw the form from `pluginSchema`, and drop the hidden plugin keys from the values.
12. In `HostSettings`, save the host keys with `root/configChanged`, each option with `setPluginOption`, and `enabled` with `enablePlugin` or `disablePlugin`.
13. Show one `Alert` for each failed part, with the plugin id and the host's words.
14. In `Options`, pass `readOnly` to `SchemaForm` and hide Save and Reset without `mayCall` for `PLUGINS.options`.
15. Make `mayToggle` take the reader's grants, and pass them from `PluginPage`.
16. Write the i18n strings and the CHANGELOG line.

## Validation

- `src/bridges/offers.test.ts` - `methodGrants` holds the grant of each method that names one.
- `src/resources/host/plugin-keys.test.ts`:
  - Without the plugins list grant, the schema has no `plugins.<id>` key.
  - With the list grant only, `options` and `enabled` are `readOnly`.
  - With `plugin:options` only, `options` is editable and `enabled` is `readOnly`.
  - A `null` grant list leaves every plugin key editable.
  - `splitSave` sends host keys apart from option and `enabled` changes, and leaves out a removed plugin key.
- `src/resources/plugins/actions.test.ts` - `mayToggle` is false without the method's grant.
- Run `pnpm typecheck` and `pnpm test`. Expect both to pass.
- On a test daemon with users, check by hand as a person with `plugin:list` only, with `plugin:options`, and without `plugin:list`.

## Resume

Done on 2026-11-30. `pnpm typecheck` and the suite pass, 1239 tests.
A test daemon at ahpd ec8d1b2b0 with three users showed each case of *Validation* by hand.
That daemon sent two keys the mockup did not have, `silentClients` and `agentOffSessions`; the plan's *Answers* places them.
A locked plugin says so in its description, under its title, because the sections view draws no line of its own there.

