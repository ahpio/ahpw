---
title: Each sidebar's bar has a position and labels
domain: shell
status: built
priority: medium
created: 2026-12-05
revalidated: 2026-12-05
requires:
  - file:///github/scena/.project/plans/layout/20261205-0359-a-sidebar-bar-has-a-position/plan.md
changes: []
creates: []
refs:
  - "[code://src/shell/ui-settings/settings.ts](../../../../src/shell/ui-settings/settings.ts) - the UI settings"
  - "[code://src/resources/host/sections.ts](../../../../src/resources/host/sections.ts) - the Layout section of the settings"
---

## Goal

A person sets each sidebar's bar in Settings and from the bar's own menu.
This is the ahpw part of the brief [*Views and their containers move between the sidebars and the panel*](../../../briefs/views-move-between-the-sidebars-and-the-panel.md).

## Answers

| What | Source | Task |
| --- | --- | --- |
| `ui.leftBar`, `ui.leftBarLabels`, `ui.rightBar` and `ui.rightBarLabels` are UI settings in the Layout section | Softov, 2026-12-05: "that can be a config ui setting" | 01 |
| The left bar starts vertical with no labels; the right bar starts at the top with labels, as today | (defaulted: no change until a person chooses) | 01 |
| The activity bar's menu and the right sidebar's strip menu offer the other positions and "Show labels" or "Hide labels" | (defaulted: the bar's own menu, as VS Code's) | 01 |
| The strings are in English, Spanish and Portuguese | (defaulted: as every UI setting) | 01 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - The bars are settings](task-01-the-bars-are-settings.md) | done | - |

## Resume state

- **Done so far:** task 01, 2026-12-05, against the local scena. `AHPW_SCENA=/github/scena pnpm test` passes.
- **Next action:** none. Built and shipped in ahpw's PR 176, merged on 2026-12-05; [implemented.md](implemented.md) says what exists.
- **Open questions:** none.
- **Watch out for:** the left labels live on the activity bar's state, the right ones on the right sidebar's.

## Final verification checklist

- [x] `AHPW_SCENA=/github/scena pnpm test` passes.
- [ ] Settings, Layout: the four settings change the bars at once.
- [ ] The activity bar's menu moves it to the top.
