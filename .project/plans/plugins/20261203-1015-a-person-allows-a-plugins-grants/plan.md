---
title: A person allows a plugin's grants
domain: plugins
status: built
priority: high
created: 2026-12-03
revalidated: 2026-12-03
requires: []
refs:
  - git://4d00906 - the commit of ahpw this plan was checked at, with the plugin page's *Permissions* section
  - file:///github/ahpd/.project/plans/plugin/20261203-0822-a-client-grants-a-plugin/plan.md - the ahpd plan that serves `ungranted` and `x-ahpd/plugins/grant`, on ahpd's branch plugin/20261203-0822-a-client-grants-a-plugin
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts) - the plugins bridge: the row, the install and reload answers"
  - "[code://src/resources/plugins/actions.ts](../../../../src/resources/plugins/actions.ts) - `installListed` and `reloadOne`, which ask first, as `grantOne` does"
  - "[code://src/resources/plugins/PermissionsList.tsx](../../../../src/resources/plugins/PermissionsList.tsx) - the *Permissions* section the *Asks for* list joins"
  - "[code://src/shell/notify/confirm.ts](../../../../src/shell/notify/confirm.ts) - `confirm`, the one question every page uses"
---

## Goal

A person sees which grants a plugin asks for and which its entry lacks, and clicks *Allow* to grant them.
An install and a reimport ask at once when the plugin lacks a grant.
Nobody edits the host's configuration file.

## Answers

| What | Source | Task |
| --- | --- | --- |
| Install and reimport answer the grants the entry lacks, and the client asks; *Allow* calls `x-ahpd/plugins/grant` | Softov, 2026-12-03: "Answer, then Allow" | 01 |
| One *Allow* for every grant the plugin asks for | Softov, 2026-11-14, in ahpd's brief | 01 |
| The question names each grant, as the host writes it | (defaulted: an action outside a page reads no catalog) | 01 |
| *Allow* shows only to a reader whose grants reach `x-ahpd/plugins/grant` | (defaulted: as the page's other commands do, with `mayCall`) | 01 |
| A grant the entry lacks is marked in the warning colour, and underlined so it reads without colour | (defaulted) | 01 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - Allow grants what a plugin asks for](task-01-allow-grants-what-a-plugin-asks-for.md) | done | - |

## Resume state

- **Done so far:** task 01, on 2026-12-03. [implemented.md](implemented.md) says what exists.
- **Next action:** none.
- **Watch out for:** a host before ahpd's grants plan sends no `ungranted`, so *Asks for* and *Allow* do not show there.
