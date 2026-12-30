---
title: Plans index
---

# Plans index

One row per plan; a plan is a folder with `plan.md` and one file per task.
Status: `draft` · `planned` · `active` · `built` · `dropped` (a task: `todo` · `doing` · `done` · `blocked` · `dropped`).
Format and rules: the `do-spec` skill in `.agents/skills/do-spec/`.

## composer

What exists today: [00-composer.md](composer/00-composer.md).

| Plan | Status | Next |
| --- | --- | --- |
| [01 - The composer's controls: Add context at the +, tips, the options tray](composer/01-the-composers-controls/plan.md) | built | what waits is in its [deferred.md](composer/01-the-composers-controls/deferred.md) |
| [20261202-0142 - A skill completion is a link to its file](composer/20261202-0142-a-skill-completion-is-a-link-to-its-file/plan.md) | active | tasks 01 and 02 implemented 2026-12-02; waits for ahpd's PR #599 |

## hosts

What exists today: [00-hosts.md](hosts/00-hosts.md).

| Plan | Status | Next |
| --- | --- | --- |
| [01 - A host in every key](hosts/01-a-host-in-every-key/plan.md) | built | - |
| [02 - A window with every host](hosts/02-a-window-with-every-host/plan.md) | built | - |
| [03 - Hosts, filters and the folder pill](hosts/03-hosts-filters-and-the-folder-pill/plan.md) | built | - |
| [04 - Trusted folders](hosts/04-trusted-folders/plan.md) | built | what waits is in its [deferred.md](hosts/04-trusted-folders/deferred.md) |
| [05 - Settings in a window, with a sections view](hosts/05-settings-in-a-window-with-a-sections-view/plan.md) | built | what waits is in its [deferred.md](hosts/05-settings-in-a-window-with-a-sections-view/deferred.md) |
| [06 - UI settings](hosts/06-ui-settings/plan.md) | built | what waits is in its [deferred.md](hosts/06-ui-settings/deferred.md) |
| [The host restarts from ahpw](hosts/20261030-0650-the-host-restarts-from-ahpw/plan.md) | planned | build ahpd's daemon plan 20261030-0635 first |
| [The host is told the language](hosts/20261030-1037-the-host-is-told-the-language/plan.md) | planned | build ahpd's host plan 20261030-1037 first |

## organization

What exists today: [00-organization.md](organization/00-organization.md).

| Plan | Status | Next |
| --- | --- | --- |
| [01 - Users, teams and usage](organization/01-users-teams-and-usage/plan.md) | built | what waits is in its [deferred.md](organization/01-users-teams-and-usage/deferred.md) |
| [02 - Budget policies](organization/02-budget-policies/plan.md) | built | what waits is in its [deferred.md](organization/02-budget-policies/deferred.md) |
| [02 - Policies and their limits](organization/02-policies-and-their-limits/plan.md) | dropped | its Usage limits moved to [02 - Budget policies](organization/02-budget-policies/plan.md) |
| [03 - Role permissions as controls](organization/03-role-permissions/plan.md) | built | - |
| [04 - The user page in sections](organization/04-user-page-sections/plan.md) | built | - |
| [05 - The signed-in person's profile, and a user's roles as pills](organization/05-a-profile-and-roles-as-pills/plan.md) | built | - |

## plugins

What exists today: [00-plugins.md](plugins/00-plugins.md).

| Plan | Status | Next |
| --- | --- | --- |
| [01 - Computers and bots](plugins/01-computers-and-bots/plan.md) | built | - |
| [02 - Bot chat and bood life](plugins/02-bot-chat-and-bood-life/plan.md) | built | - |
| [03 - The host's plugins, in an explorer and a page](plugins/03-plugins-explorer-and-page/plan.md) | built | - |
| [04 - Connectors in an explorer, a form and a page](plugins/04-connectors/plan.md) | built | what waits is in its [deferred.md](plugins/04-connectors/deferred.md) |
| [05 - A plugin's and an adapter's own icon](plugins/05-plugin-and-adapter-icons/plan.md) | built | - |
| [06 - Live plugin commands](plugins/06-live-plugin-commands/plan.md) | built | - |
| [07 - A working connector shows as ready](plugins/07-a-working-connector-is-ready/plan.md) | active | task 01 implemented; live check against ahpd plugin 62 |
| [08 - Agents from records, with Add agent and a Settings tab](plugins/08-agents-from-records/plan.md) | active | tasks 01 to 04 implemented 2026-10-24; task 05 implemented 2026-10-25 and merged in #5; waits for Softov's review |
| [09 - A connector signs in from its form](plugins/09-a-connector-signs-in-from-its-form/plan.md) | active | checks by hand |

## shell

What exists today: [00-shell.md](shell/00-shell.md).

| Plan | Status | Next |
| --- | --- | --- |
| [20261028-0951 - A Browser view in the right sidebar](shell/20261028-0951-a-browser-view/plan.md) | built | what waits is in its [deferred.md](shell/20261028-0951-a-browser-view/deferred.md) |
| [20261031-0804 - A browser gets a push](shell/20261031-0804-a-browser-gets-a-push/plan.md) | built | - |
| [20261103-0700 - The explorers copy a name and paths](shell/20261103-0700-explorers-copy-a-name-and-paths/plan.md) | built | - |
| [20261115-0832 - People edit a file together](shell/20261115-0832-people-edit-a-file-together/plan.md) | built | - |
| [20261115-1038 - Comments in a file](shell/20261115-1038-comments-in-a-file/plan.md) | built | - |
| [20261115-1604 - The Markdown view is a live preview](shell/20261115-1604-the-markdown-view-is-a-live-preview/plan.md) | built | - |
| [20261115-1841 - Long lines wrap, and HTML images draw](shell/20261115-1841-long-lines-wrap-and-html-images-draw/plan.md) | built | - |
| [20261116-2200 - Bots and push devices are sent as commands](shell/20261116-2200-bots-and-push-send-commands/plan.md) | built | - |
| [20261118-0318 - The sidebar and activity bar menus hold the layout rows](shell/20261118-0318-the-sidebar-and-rail-menus-hold-layout/plan.md) | built | - |
| [20261121-1215 - Tabs are kept on every surface, and a window works](shell/20261121-1215-tabs-are-kept-on-every-surface/plan.md) | built | - |
| [20261130-0215 - Removing an entry or opening a site asks first](shell/20261130-0215-removing-or-opening-a-site-asks-first/plan.md) | built | - |
| [20261204-0956 - The sections become containers](shell/20261204-0956-sections-become-containers/plan.md) | built | - |
| [20261205-0125 - Containers move to the right sidebar and the panel](shell/20261205-0125-containers-move-to-the-right-and-the-panel/plan.md) | built | - |
| [20261205-0218 - Each view has its places](shell/20261205-0218-each-view-has-its-places/plan.md) | built | - |
| [20261205-0359 - Each sidebar's bar has a position and labels](shell/20261205-0359-each-sidebar-bar-has-a-position/plan.md) | built | what waits is in its [deferred.md](shell/20261205-0359-each-sidebar-bar-has-a-position/deferred.md) |
| [20261205-0913 - The right sidebar's views are containers](shell/20261205-0913-the-right-sidebar-views-are-containers/plan.md) | built | what waits is in its [deferred.md](shell/20261205-0913-the-right-sidebar-views-are-containers/deferred.md) |
| [20261205-1033 - The actions rest in the activity bar](shell/20261205-1033-the-actions-rest-in-the-activity-bar/plan.md) | built | what waits is in its [deferred.md](shell/20261205-1033-the-actions-rest-in-the-activity-bar/deferred.md) |
| [20261226-0253 - The first window is set up by a wizard](shell/20261226-0253-the-first-window-is-set-up-by-a-wizard/plan.md) | implemented | [what was built](shell/20261226-0253-the-first-window-is-set-up-by-a-wizard/implemented.md), in [#230](https://github.com/ahpio/ahpw/pull/230) |
| [20261230-0233 - At in the palette opens a file on the host](shell/20261230-0233-at-in-the-palette-opens-a-file/plan.md) | built | [what was built](shell/20261230-0233-at-in-the-palette-opens-a-file/implemented.md) |
| [20261230-0240 - A new file is edited before it is saved](shell/20261230-0240-a-new-file-is-edited-before-it-is-saved/plan.md) | active | task 01 waits on scena's [#60](https://github.com/softov/scena/pull/60) |
| [20261230-1400 - The palette has modes, as VS Code's](shell/20261230-1400-the-palette-has-modes-as-vs-codes/plan.md) | done | task 01; `%` waits, see its [deferred.md](shell/20261230-1400-the-palette-has-modes-as-vs-codes/deferred.md) |

## sessions

What exists today: [00-sessions.md](sessions/00-sessions.md).

| Plan | Status | Next |
| --- | --- | --- |
| [01 - Raw view and header buttons](sessions/01-raw-view-and-header/plan.md) | built | - |
| [20261121-0639 - A running call moves to the background](sessions/20261121-0639-a-running-call-moves-to-the-background/plan.md) | built | ahpd host plan, merged in #407 |
| [20261123-1358 - ahpw serves its commands as tools for the agent](sessions/20261123-1358-ahpw-serves-its-commands-as-tools/plan.md) | built | - |
| [20261123-1359 - An ahpw tool call asks in the chat before it runs](sessions/20261123-1359-a-tool-call-asks-in-the-chat/plan.md) | built | - |
| [20261226-0930 - A session's subagents are a view of their own](sessions/20261226-0930-a-sessions-subagents-are-a-view/plan.md) | built | every task implemented 2026-12-26 |
