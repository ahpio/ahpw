---
title: The settings fields are grouped again
created: 2026-11-12
refs:
  - git://d990317 - the commit of ahpw the facts were checked at
  - git://github.com/ahpio/ahpd@7f6fe14c8 - the ahpd a test daemon sent the 88 host keys from
  - "[code://src/resources/host/sections.ts#L7-L56](../../src/resources/host/sections.ts#L7-L56) - the sections and their keys, by hand"
  - "[code://src/resources/host/sections.ts#L58-L78](../../src/resources/host/sections.ts#L58-L78) - the groups the sections view draws"
  - "[code://src/resources/host/Settings.tsx#L156-L162](../../src/resources/host/Settings.tsx#L156-L162) - the two tabs, Host and Interface"
  - "[plugin-options-follow-the-plugin-grants.md](plugin-options-follow-the-plugin-grants.md) - the grants a plugin's section follows"
  - ".scratch/mockups/settings-groups.html - the mockup Softov approved on 2026-11-29, with every key and its section"
---

# The settings fields are grouped again

Softov wants the settings fields grouped by subject, so a person finds a setting by what it does. The mockup that Softov approved shows each group, each section and each key.

## What ahpw has today

The settings page has two tabs: Host, from the schema the host sends, and Interface, the browser's own settings. See [`code://src/resources/host/Settings.tsx`](../../src/resources/host/Settings.tsx#L156-L162).

`sections.ts` names the sections and their keys by hand. A plugin's key gets a section of its own. A key that no section names goes to *Other*. See [`code://src/resources/host/sections.ts`](../../src/resources/host/sections.ts#L58-L78).

| Group | Sections |
|---|---|
| Host | general, changeWords, trust, limits |
| Daemon | listener, modelGateway, sessions, tools, mcp |
| Plugins | one per `plugins.<name>` key |
| VS Code | network, telemetry, approval, agents, vscodeMcp, vscodeSessions, pullRequests, features |
| Interface (its own tab) | appearance, language, layout, dialogs, session, bot, actions, canvas, agents, agentTools |

- The groups follow who declares a key: the host, the daemon, a plugin or a VS Code window.
- Agents, sessions and MCP each have a section in two groups.
- 27 of the 88 host keys have no section and go to *Other*, such as `permissions`, `defaultAgent`, `chatMoves.enabled`, `modelApi` and `turnSenders`.
- On the Interface tab, `ui.fileSaveMode`, `ui.textWrap` and `ui.fileComments` have no section.
- The listener section keeps `http`, the name `httpApi` had before ahpd 0.13, for an older host.
- ahpd acts on 12 of the keys a VS Code window pushes, such as the approval rules, `permissions`, `canvasesEnabled` and `artifactTools`. See `packages/sdk/src/vscoderootconfig.ts` in ahpd.
- AHP's `ConfigSchema` has no field for a group or a section. VS Code shows an agent host's settings as one JSON file, and groups its own settings editor by subject.

## Who writes

No open PR of ahpw touches `src/resources/host/` at d990317.

## The change

- The Host tab groups by subject: General, Sessions, Chats, Agents, Approvals, Tools, MCP, Pull requests, Automations, Network, Diagnostics and Plugins. The mockup gives the sections of each group and the section of each key.
- Every key that ahpd sends has a section. *Other* holds only a key that a newer host adds.
- The keys a VS Code window pushes go in the subject groups, next to the host's own keys.
- The section list stays in ahpw, in `sections.ts`.
- A plugin's section stays in the settings, and follows the plugin grants as [the plugin grants brief](plugin-options-follow-the-plugin-grants.md) says.
- The Interface tab stays a tab of its own, because its settings are kept in this browser only. Its groups take the subject names of the Host tab where one fits: General, Sessions and Tools. Files and Bots are new groups.
- `http` stays in the listener section for an older host.

## Open points

None.
