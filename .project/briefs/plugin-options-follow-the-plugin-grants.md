---
title: A plugin's options follow the plugin grants
created: 2026-11-29
refs:
  - git://d990317 - the commit of ahpw the facts were checked at
  - git://github.com/ahpio/ahpd@7b2789f4f - ahpd main the grants were read at
  - "[code://src/resources/host/sections.ts#L58-L70](../../src/resources/host/sections.ts#L58-L70) - a section per `plugins.<name>` key in the settings"
  - "[code://src/resources/plugins/Options.tsx](../../src/resources/plugins/Options.tsx) - the options editor on a plugin's page"
  - "[code://src/bridges/plugins.ts#L144-L146](../../src/bridges/plugins.ts#L144-L146) - `setPluginOption`, which sends `x-ahpd/plugins/options`"
  - "[code://src/bridges/own-grants.ts](../../src/bridges/own-grants.ts) - `mayDo` and `ownGrantsOf`, the reader's grants from `x-ahpd/me`"
---

# A plugin's options follow the plugin grants

Softov wants a plugin's options in the settings to follow the plugin grants. A person who holds `plugin:list` sees the plugin's section. A person who holds `plugin:options` can also save it.

## What ahpw has today

- A person edits a plugin's options in two places: the plugin's page, and the plugin's section in the settings. See [`code://src/resources/host/sections.ts`](../../src/resources/host/sections.ts#L58-L70) and [`code://src/resources/plugins/Options.tsx`](../../src/resources/plugins/Options.tsx).
- The plugin page saves one option at a time with `x-ahpd/plugins/options`. See [`code://src/bridges/plugins.ts`](../../src/bridges/plugins.ts#L144-L146).
- The settings save the whole `plugins.<name>` key with `root/configChanged`.
- Neither place reads the person's grants. Each draws the editor and its Save button for every person.
- `plugins.<name>` holds `enabled` and `options`. The settings draw both.
- `mayDo(grants, grant)` in [`code://src/bridges/own-grants.ts`](../../src/bridges/own-grants.ts) tells whether the reader holds a grant. The people and policy pages use it already.

## What ahpd does

- In `packages/sdk/src/access/users.ts`, the `plugin` grant groups are `read: ['list']` and `write: ['enable', 'disable', 'options', 'apply', 'reload']`. So `plugin:read` is `plugin:list`, and the write that saves options is `plugin:options`.
- In `packages/sdk/src/host/gate.ts`, a `root/configChanged` needs `config:change`, also when it changes only a `plugins.<name>` key.
- Thus the two places check different grants today. A person with `plugin:options` and without `config:change` can save on the plugin page, but the host refuses the same save from the settings. A person with `config:change` and without `plugin:options` can save in the settings and not on the plugin page.

## Who writes

No open PR of ahpw touches `src/resources/host/` or `src/resources/plugins/` at d990317.

## The change

- The settings show the Plugins group only to a person who holds `plugin:list`.
- A plugin's options are editable only for a person who holds `plugin:options`. For other people they show read-only.
- The settings save a plugin's options with `x-ahpd/plugins/options`, as the plugin page does, and not with `root/configChanged`. Then one grant decides in both places.
- `enabled` stays in a plugin's section. It is editable only for a person who holds `plugin:enable` to turn the plugin on, or `plugin:disable` to turn it off. The settings save it as the Enable and Disable buttons on the plugin page do.
- The plugin page uses the same checks for its options editor and for Enable and Disable.
- The settings save the whole form at once. A save that holds host keys and plugin changes sends one request for each. When one request fails, the error says which part was not saved.

## Open points

None.
