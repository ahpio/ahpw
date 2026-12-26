---
title: The first window is set up by a wizard
domain: shell
status: implemented
priority: medium
created: 2026-12-26
revalidated: 2026-12-26
requires: []
changes: []
creates: []
refs:
  - git://1d10e43 - the commit of ahpw this plan was checked at
  - "[briefs/a-wizard-builds-the-window-from-what-a-person-chooses.md](../../../briefs/a-wizard-builds-the-window-from-what-a-person-chooses.md) - the brief this plan builds, with the steps and the settings Softov listed"
  - "[code://src/App.tsx#L94-L108](../../../../src/App.tsx#L94-L108) - sign-in first, then the shell, which the wizard follows"
  - "[code://src/shell/register-shell.tsx#L235-L332](../../../../src/shell/register-shell.tsx#L235-L332) - the twelve activity items the wizard hides and shows"
  - "[code://src/shell/arrange.ts#L60-L98](../../../../src/shell/arrange.ts#L60-L98) - the resets of the activity bar and of the interface, which the wizard reuses"
  - "[code://src/shell/ui-settings/settings.ts#L94-L213](../../../../src/shell/ui-settings/settings.ts#L94-L213) - `UI_SETTINGS`, `writeUi` and `readUi`, which every answer writes through"
  - "[code://src/resources/agent-tools/registry.ts#L112-L123](../../../../src/resources/agent-tools/registry.ts#L112-L123) - `toolSettings`, the marks one pick sets together"
  - "[code://src/resources/sessions/view-settings.ts#L46-L52](../../../../src/resources/sessions/view-settings.ts#L46-L52) - `TOOLS_EXPANDED` and `SESSION_OPENS`, the two session answers"
  - "[code://src/shell/notify/settings.ts#L14-L17](../../../../src/shell/notify/settings.ts#L14-L17) - the toast corner and how long a sticky stays"
  - "[code://src/ui/control/ChoiceCards.tsx](../../../../src/ui/control/ChoiceCards.tsx) - one card per answer, single or multiple, numbered with its key"
  - "[code://src/ui/control/Segments.tsx](../../../../src/ui/control/Segments.tsx) - a small set of choices as one bordered strip"
  - "[code://src/ui/control/Swatches.tsx](../../../../src/ui/control/Swatches.tsx) - a choice among things seen, for the theme"
  - "[code://src/resources/host/index.ts#L70-L80](../../../../src/resources/host/index.ts#L70-L80) - the pattern for a page opened in the main area"
  - "[code://src/lib/storage-keys.ts#L10-L13](../../../../src/lib/storage-keys.ts#L10-L13) - `hostKey`, which the setup mark is kept under"
  - npm://@softov/scena@^0.10.7 - the rail state holds `hidden`, `away`, `order`, `top` and `bottom`
---

## Goal

A person who opens ahpw for the first time meets an empty window and six questions.
Each answer turns on the part of the window that answer needs, in front of them.
At the end the window holds what they came for, and the sessions explorer opens with a new session.
Nothing is created on the host, and nothing is removed from the window: a section nobody picked is hidden.

## Reconnaissance

The files read and the patterns to reuse are the `refs` above, each with its note.

### Searches performed

- `rg "mountRight|activitybar" src/shell` - the twelve activity items and the six right sidebar views are mounted on every load.
- `rg "chatChoice|UiSetting" src` - every answer the wizard writes already has an owner that keeps it.
- `rg "ChoiceCards|Segments|Swatches" src` - the three pickers exist and are used by other pages.
- `Not found: a first-run state, a welcome page or a setup command - searched "welcome", "onboard", "setup", "firstRun" in src.`

### Runtime path

```
sign-in -> registerShell -> setup mark absent -> empty window + wizard page -> an answer -> writeUi or the rail -> the window changes
```

### Gaps

- No mark says the window was set up.
- No command runs the setup again.
- Nothing can empty the window and put it back, except the reset of the whole interface.

## Answers

| What | Source | Task |
| --- | --- | --- |
| The wizard is a page in the main area, and the window around it starts empty and fills as answers come | Softov, 2026-12-26, option B | 01 |
| It runs once per host, under `hostKey('ahpd-web.setup.v1')` | Softov, 2026-12-26 | 01 |
| An embedded window skips it, since the embedder owns the window | Softov, 2026-12-26 | 01 |
| `ahp.setup` runs it again from the palette, and empties the window again | (defaulted: the same path as the first run) | 01 |
| A skip applies today's full window and marks the setup done | Softov, 2026-12-26 | 02 |
| Six questions, in Softov's order, one per screen, with Back, Next and Skip | Softov, 2026-12-26 | 02 |
| Language, theme, theme mode, sessions, agent tools, notifications and the main area are the answers | Softov, 2026-12-26 | 03 |
| One pick sets every `ui.agentTools.<command>` to the same mode | Softov, 2026-12-26 | 03 |
| Push keeps the answer, and the browser is asked the first time something is sent | Softov, 2026-12-26 | 03 |
| "What you came for" takes several answers, and each names sections and views | brief, *What a choice in step 2 turns on* | 04 |
| A section nobody picked is hidden in the rail, never unmounted | (defaulted: the rail already holds a hidden list) | 04 |
| Only this window is written: the UI settings and the layout, nothing on the host | Softov, 2026-12-26 | 03 |
| After Done the sessions explorer opens with the New session page in the main area | Softov, 2026-12-26 | 05 |
| Reset the interface ends at the wizard, not at the full window | Softov, 2026-12-26 | 05 |

## Proposed architecture

- **Data flow** - a screen's answer calls the setting's own writer, `writeUi` or the rail. A choice made here and one made in the settings are the same choice.
- **Event flow** - the page is a mount on `main`, opened by `registerSetup` when the mark is absent and by `ahp.setup` at any time.
- **State flow** - the mark is one localStorage key under `hostKey`. Everything else is the layout and the settings that already exist.
- **Layer responsibilities** - `src/shell/setup/`: when it runs, the empty window, the page and its screens. The kit: the pickers. The resources: the settings each screen writes.
- **Source-of-truth files** - [`code://src/shell/setup/setup.ts`](../../../../src/shell/setup/setup.ts), [`code://src/shell/setup/Setup.tsx`](../../../../src/shell/setup/Setup.tsx)

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the setup state and the empty window](task-01-the-setup-state-and-the-empty-window.md) | done | - |
| [02 - the wizard page and its frame](task-02-the-wizard-page-and-its-frame.md) | done | 01 |
| [03 - the five screens that write settings](task-03-the-five-screens-that-write-settings.md) | done | 02 |
| [04 - what you came for fills the window](task-04-what-you-came-for-fills-the-window.md) | done | 02 |
| [05 - done, and the ways back to it](task-05-done-and-the-ways-back-to-it.md) | done | 03, 04 |

## Risks and tradeoffs

- An empty window is alarming if the wizard fails to draw. The mark is written only at the end, and any error path applies the full window first.
- A person may close the tab halfway. That is a skip, so the window is whole again on the next load.
- The brief's table of answers to sections is a draft. It is one constant in task 04, so it is changed in one place.
- The defaults the brief lists, such as `ui.canvasAutoOpen`, are not this plan. They change what everyone starts with, with or without the wizard.

## Resume state

- **Done so far:** every task, in one branch, on 2026-12-26. See [implemented.md](implemented.md).
- **Next action:** none. The work is in [#230](https://github.com/ahpio/ahpw/pull/230).
- **Open questions:**
  1. What a second host in the same window meets - proposed: the full six questions, since its sections and agents differ.
  2. Does the wizard offer the hosts, the default agent and the folder later - proposed: not in this plan, as the brief defers them.
- **Watch out for:** the window must never be left empty without the wizard on screen. Every path that leaves the wizard applies a window first.

## Final verification checklist

- [x] A first load on a clean browser shows the wizard and an empty window.
- [x] Each answer changes the window while the wizard is on screen.
- [x] A skip, and a closed tab, leave today's full window.
- [x] A second load goes straight to the window.
- [x] `ahp.setup` reaches the wizard again, in Softov's window.
- [ ] *Reset the interface* reaches it again. The code path is there and untried.
- [ ] An embedded window never shows it. The guard reads `embedder`, which no test covers.
- [x] `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- [x] `plans/index.md` updated.

The first four are covered by `setup.test.ts`, over the mark, the empty window and the full one.
