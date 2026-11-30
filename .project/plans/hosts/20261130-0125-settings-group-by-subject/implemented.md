---
title: The settings group by subject - implemented
---

## What exists now

- `sections.ts` groups the Host tab by subject: General, Sessions, Chats, Agents, Approvals, Tools, MCP, Pull requests, Automations, Network, Diagnostics and Plugins.
- The Interface tab has General, Sessions, Files, Bots and Tools.
- Every one of the 90 keys ahpd ec8d1b2b0 sends has a section, and so does every Interface setting and agent tool.
- `Offers.methodGrants` holds the grant `ahpd.methods` names for each method. `mayCall` and `mayReadChannel` in `own-grants.ts` read it and the channel grants.
- `plugin-keys.ts` drops the `plugins.<id>` keys without the plugins list grant.
- It locks a plugin's `options` and `enabled` without the grant of the method that saves them.
- A save sends the host keys in one `root/configChanged`, each changed option with `x-ahpd/plugins/options`, and a change of `enabled` with `x-ahpd/plugins/enable` or `/disable`. A refused plugin part shows an alert with the host's words, and stays in the draft.
- The plugin page locks its options and hides Save without `plugin:options`, and `mayToggle` checks the grant of Enable or Disable.
- ahpw builds against `@softov/scena` 0.9.3.

## Verified

- `pnpm typecheck` and the suite pass, 1239 tests.
- On a test daemon at ahpd ec8d1b2b0, neither tab has an *Other* group.
- The trees match the mockup at 1280 and 760, light and dark.
- As a person with `plugin:list` only, the bot section and the plugin page are locked, each with its line.
- That person sees no Enable or Disable, and a change of Default Shell saves.
- As a person with `plugin:list` and `plugin:options` and without `config:change`: a new bot root saved from the settings reached the daemon's configuration.
- As a person without `plugin:list`: no plugin section shows.

## Departures from the plan

- Two keys ahpd added after the mockup, `silentClients` and `agentOffSessions`, have sections, as the plan's *Answers* says.
- The line for a locked plugin is the start of its description, not a line of its own under the heading.
- The plugin page's Reimport still shows on the offered method alone; the plan did not cover it.
