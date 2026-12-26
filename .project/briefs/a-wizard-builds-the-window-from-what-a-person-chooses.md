---
title: A wizard builds the window from what a person chooses
created: 2026-12-26
refs:
  - git://1d10e43bde0d78cf4f45c89dd641ae46f7cff29c - the commit of this repository the facts were checked at
  - npm://@softov/scena@^0.10.7 - the runtime ahpw asks for; its rail state holds `order`, `top`, `bottom`, `away` and `hidden`
  - "[code://src/App.tsx#L94-L108](../../src/App.tsx#L94-L108) - sign-in first, then the whole shell"
  - "[code://src/shell/surfaces.ts#L10-L14](../../src/shell/surfaces.ts#L10-L14) - the surfaces ahpw starts with"
  - "[code://src/shell/register-shell.tsx#L235-L332](../../src/shell/register-shell.tsx#L235-L332) - the twelve activity items, every one mounted on every load"
  - "[code://src/shell/arrange.ts#L60-L98](../../src/shell/arrange.ts#L60-L98) - the resets of the activity bar and of the interface"
  - "[code://src/shell/layout-menu.ts#L87-L153](../../src/shell/layout-menu.ts#L87-L153) - the Customize layout menu: zones, main layouts, modes, theme, language and the Arrange group"
  - "[code://src/shell/ui-settings/settings.ts#L94-L171](../../src/shell/ui-settings/settings.ts#L94-L171) - the six UI settings a browser keeps"
  - "[code://src/shell/ui-settings/profile.ts#L14-L45](../../src/shell/ui-settings/profile.ts#L14-L45) - an embedder's profile keeps the same settings"
  - "[code://src/lib/storage-keys.ts#L10-L13](../../src/lib/storage-keys.ts#L10-L13) - `hostKey`, which puts a key under the host it belongs to"
  - "[code://src/resources/sessions/tips.ts#L11-L26](../../src/resources/sessions/tips.ts#L11-L26) - the new session box's tips, the only thing ahpw counts about a first visit"
  - "[code://src/shell/CommandPalette.tsx#L23-L35](../../src/shell/CommandPalette.tsx#L23-L35) - the palette's group order, which says what ahpw holds"
  - https://github.com/microsoft/vscode/blob/f5b2b95fc58245ca7c5f0b3f99eca15ae33e18fe/src/vs/workbench/contrib/welcomeGettingStarted/common/gettingStartedContent.ts#L252-L287 - the featured Setup walkthrough and its steps
  - https://github.com/softov/ahpapp/blob/f381a72c904ad9a3b9630b87fdf4e15ab7e93984/src/components/Welcome.tsx - the screen that replaces the tab bar while nothing is saved
---

# A wizard builds the window from what a person chooses

Softov wants a wizard for ahpw.
His words of 2026-12-26: "something like no ui. and as user choose something we will customize based."
The window starts with nothing but the wizard.
Each answer turns on the part of the window that answer needs.
The aim is a first window that holds what the person came for, not every section ahpw has.
This brief enumerates the steps, so the work can start from a list Softov agrees with.

## What others do

- VS Code shows a featured *Setup* walkthrough on its Welcome page. Its steps are the theme, the sign-in and a tutorial. Each step runs a command and closes itself on an event, such as `onSettingChanged:workbench.colorTheme`. The window is whole while the walkthrough runs, so nothing is hidden and nothing is arranged for the person.
- ahpapp replaces the tab navigator with a `Welcome` screen while nothing is saved. It holds the logo, one rotating sentence, one action, then the site and the version. Softov's sketch for it was "I want to show just... the logo icon and a text with button. then site with version. No tabbar. nothing."
- So the closer reference is ahpapp's: the chrome stays away until there is something to put in it.

## What ahpw has today

- A person signs in first. `Limen` holds the page until the session exists, and the shell is registered after it.
- The shell then mounts everything. Twelve activity items stand in the bar on every load: sessions, inbox, folders, automations, agents, computers, bots, usage, policies, plugins, connectors and the Manage gear.
- Both sidebars open, the right one with the session's views as tabs, as `SURFACE_DEFAULTS` sets.
- The layout is kept in the browser under `ahpd-web.layout.v2`, by host. The tabs, the docks and the bot pucks have their own keys.
- The rail state already holds `order`, `top`, `bottom`, `away` and `hidden`, so an item can be moved or hidden with no change to code.
- Six UI settings exist: theme, theme mode, language, the main area's layout, where settings open, and the confirm style. An embedder's profile keeps the same list.
- *Customize layout* offers the zones, the main layouts, the five modes, theme, language and the Arrange group. The Arrange group can put the bar in docks, reset the bar, or reset the whole interface.
- There is no first-run state, no welcome and no setup command. The only thing ahpw counts about a first visit is how many times the new session box has opened, for its tips.
- So every part the wizard would set is already settable. What is missing is the asking, and the order it asks in.

## The steps

Steps 3 to 5 are skipped when they do not apply, such as a window with one host.
Every step applies as it is answered, so the window builds while the person answers.

| # | Step | What it asks | What the answer sets |
|---|---|---|---|
| 0 | Sign in | Today's sign-in page, unchanged | The session the shell needs |
| 1 | Words and colours | Language, theme, light or dark | `ui.language`, `ui.theme`, `ui.themeMode` |
| 2 | What you came for | One or more of: run sessions with agents, watch the inbox, keep automations and bots, care for the host, read usage and policies, work in folders and terminals | The sections of steps 7 and 8, and their order |
| 3 | Your hosts | Which hosts this window shows, when it serves more than one | The hosts the explorers list |
| 4 | Your agent | The agent and model a new session starts with | The composer's defaults for this host |
| 5 | Your folder | The folder a new session works in | The folder the explorer opens at |
| 6 | The shape of the window | A mode (default, focus, zen, wide, split) and a main area layout (tabs, groups, split, spatial, stack, single) | The zones' visibility and `ui.layout` |
| 7 | What stands in the bar | The sections to show, prefilled from step 2 | `rail.hidden` and `rail.order` of the activity bar |
| 8 | What stands beside a session | The views to keep: details, changes, tools, MCP servers, plugins, skills, files | The right sidebar's tabs |
| 9 | Word from the host | Alerts in the window, and push when the host offers it | The notification settings |
| 10 | How it reads | Labels in the bars, where a bar sits, where settings open | `ui.settingsPlace`, the bars' labels and position |
| 11 | Done | Nothing. It says what it set and where each is changed | The wizard is marked as run |

## What a choice in step 2 turns on

This table is the draft to argue with, not an answer.
A section nobody chose is hidden, never removed: the palette and *Customize layout* still reach it.

| Choice | Sections | Views beside a session |
|---|---|---|
| Run sessions with agents | Sessions, Folders | Details, Changes, Files |
| Watch the inbox | Inbox, Sessions | Details |
| Keep automations and bots | Automations, Bots, Sessions | Details |
| Care for the host | Agents, Computers, Plugins, Connectors, Users, Teams | None |
| Read usage and policies | Usage, Policies | None |
| Work in folders and terminals | Folders, Sessions, the bottom panel open | Files, Changes |

## Open points

- Where the wizard draws. It can sit over the shell as the palette does, or be a page in the main area. It can also stand in place of the shell, as ahpapp's Welcome does.
- When it runs: on the first sign-in of a browser, once per host, or once per person through the embedder's profile.
- Whether it runs again from a command, and whether *Reset the interface* ends at the wizard rather than at the full window.
- What a skip gives: today's full window, or the window of step 2's first choice.
- What it may write: the browser's keys only, or the embedder's profile and the host's settings as well.
- Whether an embedded window, such as the one in VS Code, skips the wizard.
- Whether the wizard may make anything on the host, such as a first session, or only arrange the window.
- How a person reaches a hidden section afterwards, and whether the wizard says so at step 11.
- Whether the steps are one page that scrolls or one question at a time.

## Who writes

- No pull request of `ahpio/ahpw` is open at `1d10e43`.
- The three worktrees of this repository sit on merged commits and change nothing in `src/shell/`.
- Nothing else is in flight against the shell, so this work starts on a clean tree.

## What Softov wants a person to configure

Softov's list of 2026-12-26, in his order.
It names the settings the wizard asks for, whatever the steps above end up as.

| What the wizard asks | The setting it writes | What it takes today |
|---|---|---|
| Pick a language | `ui.language` | every locale ahpw holds |
| Pick a theme | `ui.theme`, with `ui.themeMode` beside it | every registered theme; light, dark or the system's |
| Pick a layout for the main area | `ui.layout` | tabs, groups, split, spatial, stack, single |
| Configure notifications | the alerts and push commands, `ahpw.notify.corner`, `ahpw.notify.stickyHide`, `ui.confirmStyle` | on or off; a corner; seconds; native or the page's dialog |
| Configure sessions: compact or verbose | `ui.toolsExpanded` | `collapsed` is compact, `expanded` is verbose |
| Configure sessions: main area or sidebar | `ui.sessionOpens` | `main` or `right` |
| Enable the agent tools, all from one pick | every `ui.agentTools.<command>` | `off`, `ask`, `notify` or `run` |

- The agent tools are marked commands, ten of them today: `ahp.newSession`, `ahp.openSession`, `ahp.newTerminal`, `ahp.openTerminal`, `ahp.openFile`, `ahp.openDiff`, `ahp.openSettings`, `ahp.openInterfaceSettings`, `ahp.manage.layout` and `ahp.manage.theme`. One pick sets the same mode for all of them.
- A new mark joins that pick by itself, since the settings are built from the register.
- Steps 1, 6, 9 and 10 of the table above ask some of these. The two lists fold into one when the steps are agreed.
- The session settings are not a step above yet. They belong with step 10, or with step 2 when a person says they run sessions.

## Defaults to change

These change what ahpw starts with, for everyone, with or without the wizard.
The list is open. Softov adds to it.

| Setting | Today | Wanted |
|---|---|---|
| `ui.canvasAutoOpen` | `disabled` | `enabled` |




