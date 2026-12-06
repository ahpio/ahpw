---
title: Views and their containers move between the sidebars and the panel
created: 2026-12-04
refs:
  - git://f47eaef - the commit of this repository the facts were checked at
  - git://67d3109ed8d256d1e6360106481cd12977188958 - the commit of scena the facts were checked at, release 0.9.3, which ahpw takes
  - "[code://src/shell/register-shell.tsx#L94-L96](../../src/shell/register-shell.tsx#L94-L96) - `SECTION_SHELL`: only the Explorer section stacks its views under a title strip"
  - "[code://src/shell/register-shell.tsx#L123-L132](../../src/shell/register-shell.tsx#L123-L132) - `applySidebarShell`: the left sidebar's layout follows the active section"
  - "[code://src/shell/register-shell.tsx#L248-L329](../../src/shell/register-shell.tsx#L248-L329) - the activity items, each a mount on `activitybar` that names a section"
  - "[code://src/resources/folders/index.ts#L96-L112](../../src/resources/folders/index.ts#L96-L112) - two views join the Explorer section by a fixed `when`"
  - "[code://src/resources/sessions/index.ts#L319-L324](../../src/resources/sessions/index.ts#L319-L324) - the session list joins its section by a fixed `when`"
  - "[code://src/shell/commands.ts#L58-L70](../../src/shell/commands.ts#L58-L70) - `sidebar.activate`, which an activity item runs to show its section"
  - "[code://src/shell/commands.ts#L105-L112](../../src/shell/commands.ts#L105-L112) - `view.toggleActivityBar`, the one control of the activity bar today"
  - "[code://src/shell/surfaces.ts#L12-L13](../../src/shell/surfaces.ts#L12-L13) - the left sidebar takes no drop; the right sidebar is a `tab` layout"
  - "[code://src/shell/right-sidebar.ts#L181-L186](../../src/shell/right-sidebar.ts#L181-L186) - `mountRight`, a fixed tab of the right sidebar"
  - "[code://src/shell/panel/index.ts#L8-L9](../../src/shell/panel/index.ts#L8-L9) - the panel, `panel:bottom`, with the log and the terminals as tabs"
  - "[code://src/shell/dock/actions.ts#L10-L38](../../src/shell/dock/actions.ts#L10-L38) - `DOCK_ACTIONS`: `+` and the palette, which rest only in a dock"
  - https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/layout.ts#L102-L106 - `section`, one active section per surface, chosen by a `when` on each mount
  - https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/layout.ts#L141-L155 - `stack.container` and `stack.hidden`, scena's copy of the VS Code view container
  - https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/ui/layout/RailLayout.tsx#L14-L31 - the activity bar orders its items by mount order and `pos`, with no drag
  - https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/ui/layout/StackLayout.tsx#L113-L116 - a view header drags only to reorder inside its stack
  - https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/tab-drag.ts#L60-L76 - the tab drag and the open drag, the payloads a surface takes
  - https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/mount-surface.ts#L191 - `surfaces.move`, which moves a mount to another surface
  - file:///github/scena/.project/plans/layout/20261118-0318-panes-and-the-rail-have-menus/plan.md - the scena plan for the view and activity bar menus, `planned`
  - https://code.visualstudio.com/docs/configure/custom-layout - views move between the side bars and the panel; the Activity Bar Position, checked 2026-12-04
---

# Views and their containers move between the sidebars and the panel

Softov wants the left sidebar to work as VS Code's Primary Side Bar does.
A person reorders the activity items, merges one container into another, and moves a container or a view to the right sidebar or the panel.
The activity bar has four positions: default, top, bottom and hidden.
An activity item can rest in a dock, and `+` and the palette action can rest in the activity bar as shortcuts.
The right sidebar's tabs and the panel's tabs become containers too.
The left sidebar gets the context menu VS Code has.
Softov gave this from VS Code screenshots on 2026-12-03.

## Words

| Word | Meaning |
| --- | --- |
| view | One pane, such as the session list or the folders. |
| container | A group of views, stacked. ahpw calls it a section today. |
| activity item | The button that opens a container. Each place has its own activity items. |
| place | Where a container rests: the left sidebar, the right sidebar or the panel. |
| strip | The activity items of a place, drawn as a row at its top, as in VS Code's Secondary Side Bar. |
| shortcut | A button that runs a command and holds no views, such as `+` or the palette action. |

## What others do

VS Code, from its [custom layout](https://code.visualstudio.com/docs/configure/custom-layout) page and Softov's screenshots:

- A person drags a view or a container into the Primary Side Bar, the Secondary Side Bar or the Panel.
- A view dropped on an activity item, or on a container's body, joins that container as a stacked view. The dropped container's activity item leaves the bar.
- A container moved to the Secondary Side Bar shows as an icon in that side bar's strip, with no close button.
- View > Appearance > Activity Bar Position offers Default, Top, Bottom and Hidden. At Top or Bottom, the icons draw as a strip inside the side bar.
- "View: Toggle Primary Side Bar Position" moves the Primary Side Bar to the right and back.
- The right-click menu of a side bar ticks its views, and holds Activity Bar Position, "Move Primary Side Bar Right" and "Hide Primary Side Bar".
- A view never opens in the editor area.

## What ahpw has today

### Containers

- A container is a section: a string id in the left sidebar's layout state ([`section`](https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/layout.ts#L102-L106)).
- A view joins its section by a fixed `when` on its mount, such as the two Explorer views ([`folders/index.ts`](../../src/resources/folders/index.ts#L96-L112)) and the session list ([`sessions/index.ts`](../../src/resources/sessions/index.ts#L319-L324)).
- So the code fixes which container holds a view, and no person can change it.
- Only the Explorer section stacks its views under a title strip ([`SECTION_SHELL`](../../src/shell/register-shell.tsx#L94-L96)). The others draw one view as `single` ([`applySidebarShell`](../../src/shell/register-shell.tsx#L123-L132)).
- scena's [`stack.container`](https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/layout.ts#L141-L155) is the VS Code container pattern for one stack: a title, an icon, and hidden views.

### The activity bar

- Each activity item is a mount on `activitybar` that names a section ([`register-shell.tsx`](../../src/shell/register-shell.tsx#L248-L329)). A click runs [`sidebar.activate`](../../src/shell/commands.ts#L58-L70).
- The rail orders its items by mount order and splits them by `pos` ([`RailLayout`](https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/ui/layout/RailLayout.tsx#L14-L31)). It has no drag and no menu.
- The activity bar is shown or hidden by [`view.toggleActivityBar`](../../src/shell/commands.ts#L105-L112). It has no other position.
- `+` and the palette action rest only in a dock ([`DOCK_ACTIONS`](../../src/shell/dock/actions.ts#L10-L38)). An activity item cannot rest in a dock.

### The places

- The left sidebar takes no drop ([`surfaces.ts`](../../src/shell/surfaces.ts#L12-L13)).
- The right sidebar is a `tab` layout. Its tabs are the fixed views of [`mountRight`](../../src/shell/right-sidebar.ts#L181-L186) and the sessions opened there.
- The panel is `panel:bottom`, with the log and the terminals as tabs ([`panel/index.ts`](../../src/shell/panel/index.ts#L8-L9)).

### Drags

- A view header drags only to reorder inside its stack ([`StackLayout`](https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/ui/layout/StackLayout.tsx#L113-L116)). It sets a drag type of its own, which no other surface takes.
- A tab drags between surfaces, and a list row drags into one ([`tab-drag.ts`](https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/tab-drag.ts#L60-L76)). A drop calls [`surfaces.move`](https://github.com/softov/scena/blob/67d3109ed8d256d1e6360106481cd12977188958/packages/scena/src/sdk/mount-surface.ts#L191) or opens the key.

### Menus

- The left sidebar has no context menu.
- The scena plan [`layout/20261118-0318-panes-and-the-rail-have-menus`](file:///github/scena/.project/plans/layout/20261118-0318-panes-and-the-rail-have-menus/plan.md) adds view ticks and activity item ticks. It is `planned`, and no task has started.
- That plan and the ahpw plan [`shell/20261118-0318-the-sidebar-and-rail-menus-hold-layout`](../plans/shell/20261118-0318-the-sidebar-and-rail-menus-hold-layout/plan.md) record "No entry moves a sidebar or the activity bar". Softov chose "Leave them out" on 2026-11-18.

## Who writes

- No pull request of `ahpio/ahpw` is open at `f47eaef`.
- No branch changes `src/shell/`, `src/resources/folders/index.ts` or `src/resources/sessions/index.ts` against `main`.
- The brief [*Items are placed and moved between surfaces*](items-are-placed-and-moved-between-surfaces.md) says "The activity items do not change", and keeps them apart from item kinds. This change reverses both, so that brief changes with this one.
- The brief [*Docks rest in the activity bar and the title bar*](docks-rest-in-the-chrome.md) puts dock holders in the activity bar's top and bottom groups. This change lets `+` and the palette action rest in the activity bar as shortcuts, not as a dock. The docks brief's holders still serve the bots.
- The two menu plans lose their answer "No entry moves a sidebar or the activity bar". Each gets a new row before it is built.
- The rail drag, the view header drag and the strip are scena work. They go in a scena plan, which the ahpw plan `requires`.

## The change

### Containers are kept as data

- A container is registered once, with its id, an icon, a label, its default views and its default place. The sections of today become the first containers.
- Which views a container holds, and their order, are kept in the layout state. A `when` on a view no longer names its section.
- A container's activity item is drawn from its registration. A container with no views left has no activity item.

### The right sidebar and the panel hold containers

- Each fixed tab of the right sidebar becomes a container: Session Info, Changes, Files and the Browser.
- The right sidebar's tab strip becomes its activity items, drawn as a strip. Softov confirmed this on 2026-12-04.
- A container moved to the right sidebar joins that one strip.
- The panel follows the same model: the log and the terminals become containers, and its tab strip becomes its activity items.
- A session opened on the right sidebar is a container of its own, with an icon in the strip and a close button. Softov chose this on 2026-12-04.
- Each terminal is a container of its own, with an icon in the panel's strip and a close button. Softov chose this on 2026-12-04.

### Moves

- While a drag is over an activity item, its container opens, so the drop can land on that container's body. Softov asked for this on 2026-12-04, as VS Code does.
- A drop on a container's body lands between its views, where the pointer is.

- An activity item drags along the activity bar to reorder. The order is kept.
- An activity item dropped on another activity item, or on another container's body, merges its views into that container. Its own activity item leaves the bar.
- A view header dropped on another container's body moves that view there.
- An activity item or a container header dropped on the right sidebar or the panel moves the container there. It shows as an icon in that place's strip, with no close button.
- A view header dropped on the right sidebar or the panel makes a new container there, holding that view.
- A move is the move of the items brief: the view or container stays one thing.
- A drag and a "Move to" row in the menu make the same move.

### Main takes a view as a tab

- A view whose places name `main` goes there as a tab, from its header, its container's tab or its activity item. Softov asked for it on 2026-12-05, for the Browser.
- A container whose views all may go to `main` goes as one tab per view. A container goes there only through its views.
- A view's tab dropped from `main` on the right sidebar or the panel is a container of its own there again.
- Built in scena PR #38, `TabPanelLayout` and `viewsArriving` in `host-drops.ts`.

### The activity bar position

- A setting gives the activity bar one of four positions: default, top, bottom or hidden.
- Default is the rail of today.
- Top draws the activity items as a strip at the top of the left sidebar, as the right sidebar's strip. Bottom draws it at the bottom.
- Hidden is the state that `view.toggleActivityBar` sets today.
- A dock that rests in the activity bar follows it into the strip.

### Activity items and shortcuts share the bar and the docks

- An activity item can rest in a dock, as `+` and the palette action do. A click there opens its container.
- `+` and the palette action can rest in the activity bar as shortcuts. Softov chose this on 2026-12-04: "more like a shortcut".
- A click on a shortcut runs its command. `+` starts a new session, and the palette opens over the page.
- A shortcut holds no views, so it merges with nothing, and no place takes it as a container. It moves only between the activity bar and the docks.
- Built: the shortcuts in ahpw PR #176, and the activity items in the docks in ahpw PR #177, through scena's `rail.away` (scena PR #38).
- An activity item leaves the bar while it is in a dock. Softov chose this on 2026-12-05, against a copy that stays in the bar.

### The left sidebar's menu

A right-click on the left sidebar opens a menu with:

- a tick per view of the container, to show or hide it, as the scena menus plan builds;
- "Activity Bar Position", with the four positions;
- "Move left sidebar right", which swaps the two sidebars, as Softov chose on 2026-12-04;
- "Hide left sidebar".

### What is kept

- The containers, their views, their order, their places and the activity bar position are kept in this browser.
- They are kept in the one shape the items brief names, which ahpd can save later as a person's workspace.

## Open points

Follow-ups of ahpw PR #177, the activity items in the docks:

- A docked activity item goes back only to the activity bar. Over the right sidebar's bar it lands in a dock, while `+` and the palette land in that bar. Whether it should go there, as its container, as a shortcut, or not at all, is open.
- Only an item that opens a section rests in a dock. Manage, which opens a menu, stays in the bar. A dock button that opens the item's menu would let it go too.
- A docked item shows its counts on the button's corners. Their size and place on a dock edge were not checked on a phone.

- On an xsmall viewport the activity bar draws as a bar. Softov proposed one button that opens the activity items as a menu, on 2026-12-04. The small screen needs its own study first.
