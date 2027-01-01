# Changelog

All notable changes to `@ahpd/web` (ahpw) are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- **Trusted sites is a tab of the settings**: the sites whose links open without asking are listed on their own tab, beside Host and Interface, and no longer under the interface form.
- **Sound feedback, with sound themes**: **Sound theme** in the UI settings, under General, picks **Off** (the usual), **Soft**, **Crisp** or **Retro**, and **Sound volume** picks how loud. A press on a button or link clicks, a switch or checkbox toggles, and each notification sounds by its tone: confirm for a success, error for a failure, notify for the rest. **Sound scope** says how much of the app sounds: **Minimal** only notifications, **Normal** (the usual) adds presses and switches, **Intense** adds a quiet tick, unlike the click, when the pointer reaches a button, explorer row, tab, bar item or field, a softer one when a field takes the cursor, and a sound when a dropdown's value changes; typing stays silent. Choosing a theme plays a confirm at once. The sounds are synthesized in the browser, so no audio files are loaded, and nothing plays until a theme is chosen. The idea is in `.project/ideas/sound-feedback-with-ui-sound-themes.md`.
- **A new file is edited before it is saved**: a double click on the empty part of the main area's tab strip, or **New file** in the palette, opens **Untitled-1**, a tab with no file on the host yet, as in VS Code. It belongs to the focused session's host, else the window's. Its text is kept in this browser's storage, per host, so a reload brings it back; it is forgotten once the file is saved or closed with **Don't save**. The first save asks for a folder on the host, from the session's folder or the host's default folder, then a name, and writes the file with `createOnly`, so it never writes over one; the file's own tab then takes its place. A text too large for the browser to keep says so.
- **Save when a tab closes**: closing an edited file, or a new file with text, asks **Save**, **Don't save** or **Keep open**, where it asked **Keep open** or **Close**. **Save** writes the file and closes the tab once the host has it; a refused write keeps the tab open with its error. A shared file in manual save waits until the host has every edit. The question is ahpw's own dialog, which scena 0.10.10 lets an app draw in place of its own.
- **The palette has modes, as VS Code's**: Ctrl+P opens it on the files. Ctrl+Shift+P opens it on the commands, with `>` in the box, and `>` typed in the files shows the commands. The empty box lists the files opened lately, newest first, which this browser keeps for each host, 30 at most. A name searches the host's files and a picked file opens in a tab. The search covers the focused session's folder, else the folder of the row selected in the explorer; with neither, the palette asks for a path. A word asks the host's `completions` where a session is focused, as the session's own `@` does. Otherwise, or when the host answers nothing, ahpw walks the folder once with `resourceList` and filters the walk on each key. The walk stops at four levels and 400 entries, and leaves out `node_modules`, `.git` and similar folders. The recent files that match come first. A path such as `/home/me/notes.md` lists its folder with that file first, and a folder picked from the list is walked into. `main.ts:42` opens the file at line 42, and `:42` moves the active file to that line. `?` lists the modes. `@` and `%` say that ahpw does not search for them yet. The title bar's **Search** opens the modes, with **New session**, over the recent files. The file search loads with the first name typed, so the command list opens and filters as fast as before.
- **Approvals, in one list**: where the host offers `x-ahpd/approvals/list` to you, as ahpd does to a holder of `approval:answer`, the status bar's right end counts what waits for you, while anything waits, and opens the list in the left sidebar. The list is also an **Approvals** icon on the activity bar, which drags to a dock as the others do, an entry of the Manage menu right after Teams, and **Show approvals** in the palette. It is read when the host connects and when its offers change, as after a sign-in, and kept live from `x-ahpd/approvals/changed`, with no polling. Each item shows its tool and its connector's label, else its id; its session as a link, its plugin, or its automation; when it started to wait; and its input as the host sent it; and offers the host's options as buttons, answered with `x-ahpd/approvals/answer`. A question shows its chat's own form, with **Answer** and **Decline**, and is answered the same way. The setup wizard shows the Approvals icon with the inbox. An item already answered elsewhere leaves the list with a short note, and an empty list says **Nothing waits for you.**
- **Watch the host's approvals**: a person the host lets watch, a holder of `*:*`, finds **Watch approvals: notify my devices when the host or a plugin waits** in the palette, beside the push commands. It turns on ahpd's `x-ahpd/push/settings` `watch` switch, so their phones and browsers hear each approval the host or a plugin waits on; **Stop watching approvals the host or a plugin waits on** turns it off. It is the person's setting on the host, so it shows whether or not this tab pushes, and only where the host answers `mayWatch`.
- **A message in the inbox opens raw**: **Raw** in a message's menu shows what its platform exchanged for it, as ahpd's `x-ahpd/messaging/raw` answers: each payload, such as Meta's webhook entry or its answer to a send, as indented JSON with its own copy button, and **Copy all** when there are several. A payload the host kept cut to its size limit is marked **Cut** and shown as the text it kept. A message with none kept says **No raw payload**, and a message the host does not answer for says why.
- **A view draws a picture**: a plugin's or a record's view may hold an `Image`, as ahpd's view contract adds it for a connector's account picture. It is drawn at the size its `variant` names, round as an `avatar`, with its `label` as its text for a reader who cannot see it. Only an absolute http(s) URL, a PNG, JPEG, GIF or WebP `data:` URL, or a resource URI such as `instagram-picture://...` is drawn. A resource URI is read through the host the view came from, in one `resourceRead`, and drawn only when the host says it is a PNG, JPEG, GIF or WebP, never an SVG; while it reads, the picture's place is held. A `file:`, `javascript:`, `vbscript:` or `blob:` URI is never read; a missing URL says there is no picture, and one that cannot be drawn or does not load says so with the URL as it came.
- **The first window is set up by a wizard**: on a host you have not opened before, ahpw empties the window and asks seven questions - the language and theme, what you came for, how sessions read and open, what the agent's tools may do, what the host may tell you, and how the main area is laid out - then fills the window from the answers and opens a session on it. Each answer applies as you make it, what you did not pick is hidden rather than taken away, **Skip and show everything** leaves today's window, and **Set up ahpw** in the palette asks again. ([#230](https://github.com/ahpio/ahpw/pull/230))
- **A subagent opens beside its parent**: **Open beside the session** on a row of the Subagents view gives that subagent a page of its own, in the place the session's own page is not on, so the two are read side by side. The page is named after the subagent and keeps its own chat, and the session's page stays on the chat it was reading. Such a page never swaps what it shows: its back arrow opens the session's own page, and a subagent picked from its menu opens as a page of its own. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **A session's subagents are a view beside it**, as its tools, MCP servers, plugins and skills are: one row a subagent, with a dot in the colour of its state, what it is doing and what it changed, and a button that shows its chat. A row opens to the step it is on now, how long it has run, and its turns, working time and tokens, read from that chat while the row is open. The subagents button's menu opens with **Open agent activity**, which shows the view, and each row below it carries its state as a dot and as a word. A session's card counts its subagents and how many still run, read from what the window holds already, so resting on a row still asks the host nothing. ([#238](https://github.com/ahpio/ahpw/pull/238), [#240](https://github.com/ahpio/ahpw/pull/240))
- **A session's skills are a view beside it**, as its tools, MCP servers and plugins are: the agent page's own list, grouped by where each skill comes from, searched, and a click on one shows its Markdown. ([#227](https://github.com/ahpio/ahpw/pull/227))
- **The palette lists the open terminals with the command that starts one**, under one Terminals heading, where the open ones sat alone at the end of the list. ([#226](https://github.com/ahpio/ahpw/pull/226))
- **Every command in the palette, and a session's menu, shows an icon**: a page's own emoji for what shows it, `+` for what makes one, and the pencil, tick, box, link and bin a session's row menu acts by, in place of the bullet each drew. ([#225](https://github.com/ahpio/ahpw/pull/225))
- **The activity bar goes into docks, or back to how it started**: Customize layout has an Arrange group, which puts the bar's two ends in a dock each, puts either the bar or the whole interface — its layout, tabs, docks and bar — back as it was, and lists Theme and Language with the shortcuts they were given, `Ctrl+K T` and `Ctrl+K L`. The command palette lists your sessions and what runs on its own before the window's own commands. ([#224](https://github.com/ahpio/ahpw/pull/224))
- **A session's row tells the rest while the pointer rests on it**: a card beside the list with its title, what runs it and when it started and last changed, then its folder, its branch, what it changed and its pull requests, all from the summary the list already holds. ([#223](https://github.com/ahpio/ahpw/pull/223))
- **A session's other chats are listed under it**, as VS Code's sessions list draws them: a row one step in for each nested session, opening the session on that chat, with its own menu to rename, mark read, archive, copy its link or delete it. The `+` on a session's row, its `...` menu and `Ctrl+T` start one, on an agent that holds more than one chat. ([#223](https://github.com/ahpio/ahpw/pull/223))

### Changed

- **An MCP server is drawn by its display name**: a session's MCP view shows the display name a host gives a server in `_meta`, as VS Code does, else its name. ahpd names a connector by its id and gives its title and account as the display name.
- **A connector's views come before its capabilities**: its Overview draws each view its plugin sends, such as the webhook activity of WhatsApp and Instagram, in a Views section above Capabilities, under the title of the capability that declares it, where the main view was drawn inside that capability's row. A declared view the plugin has not sent says so, and a connector with no view has no Views section.
- **A session's agent opens from its facts**: the agent is its own icon and its name, and a click shows its page, where it was the provider id as plain text. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **The Session tab is gone from the right sidebar, and the changes with it**: a session's own facts are one click under its title, and they say everything that tab did, so the tab is one copy too many. What a session changed is on the header's button, which opens Changes, so the facts no longer repeat it. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **A second subagent opens opposite the first**: a chat opened beside the session goes to the place that holds the fewest of its chats already, so the first lands beside the session and the second across from it, where before they stacked in the sidebar. Every page of a session now counts the session's own subagents, so a subagent's page says the same `2/8` its session does, where it counted only what its own chat could see. A subagent whose chat belongs to another session says so on its line, which is why it opens there rather than beside. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **A subagent's row reads like the session's own head**: both draw the same line, the state as a dot that walks while it runs and a word in its colour, then how long it has run, what it is doing and what it changed, each from what the session already holds. The row has no caret and no dot of its own: its title folds what its chat says, which is the only part that is read. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **Anything at rest has the same quieter dot**: a session idle in a list and a subagent at rest on its line are both drawn in the subtle shade at nine tenths the size, so what is running, waiting, failed or unread is the one the eye lands on. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **A session's card names its workspace and its worktree**: where it showed one folder, it names the project's folder, and under it the worktree the session works in when that is another folder, as VS Code's own card does. ([#240](https://github.com/ahpio/ahpw/pull/240))
- **A session's terminals are the last of its facts**, after the clients, since they are the one fact a person acts on rather than reads; the terminals and the clients each lead with their own icon. ([#237](https://github.com/ahpio/ahpw/pull/237))
- **How full the context window is sits with the session's own facts**: the ring is on the line under the session's title, before the turns, where it stood in the composer beside Send as though it were a control. The session's info holds what fills the window and the plan usage in full, over the turns, where only the Usage panel had them. ([#236](https://github.com/ahpio/ahpw/pull/236))
- **The model list is by name, and says how to search itself**: `/model` in a session and in a new session lists the models in order rather than in the host's own, and on an agent that serves more than a dozen it says to type `=` and part of a name, such as `/model=opus`, which narrows the list as you type. ([#234](https://github.com/ahpio/ahpw/pull/234))
- **The inbox reads like a session's chat**: the button back to the last message is the session's own, at the end of the turns rather than in the middle of the page, a bot that wrote stands by its message as its own figure, and the scroll bar shows while the pointer is over what scrolls. Every page's bar does the same, where it was always drawn. ([#232](https://github.com/ahpio/ahpw/pull/232))
- **An agent's models table gives its room to the name and the id**: the limits and the policy take what they need, the two long columns take the rest, and either one's full text shows on hover where it still does not fit. Too narrow for a table, a model is one row of facts - the name over the id, with the limits at the end - where the columns were spread across the line with no heading over them. A connector's models read the same way. ([#232](https://github.com/ahpio/ahpw/pull/232), [#233](https://github.com/ahpio/ahpw/pull/233))
- **A canvas opens as soon as the agent adds it to the chat you are looking at**, where it waited for a click. **Open canvases automatically** in the interface settings turns it off. ([#231](https://github.com/ahpio/ahpw/pull/231))
- **A shared file's header saves from the mode it is in**: the save button is gone, the manual mode shows the disk while there are edits to send and saves on a click, live mode shows the circle while the host writes, and Edit is a blue outline rather than a blue block. ([#228](https://github.com/ahpio/ahpw/pull/228))
- **Session info counts what the session can use and opens the view that lists it**: the MCP servers card and each client's plugin list are gone, since the sidebar holds those with their switches; the clients' tools and plugins, the MCP servers, the skills and the changes are counts that open their view. ([#227](https://github.com/ahpio/ahpw/pull/227))
- **ahpw builds against the newest CodeMirror, React, Vite and cofold packages**, and on mermaid 13.0.0 rather than its alpha. Its tests run on vitest 5, whose jsdom carries the fix of a parse5 advisory, so the undici and parse5 overrides are gone. ([#222](https://github.com/ahpio/ahpw/pull/222))
- **The inbox chat uses ahpw's own menu, chips and buttons, in the theme's colours**: a message's actions open the shared context menu with the quick reactions on top, the inbox tabs and a list's filters are chips and pickers, and the chat's colours follow light and dark themes. ([#218](https://github.com/ahpio/ahpw/pull/218))
- **The composers' rows stand 4px apart, and the inbox composer's buttons are circles like the chat's**; folded, the chat composer shows the agent's icon. ([#220](https://github.com/ahpio/ahpw/pull/220))

### Fixed

- **A session's tab shows without waiting for the views beside it**: Tools, MCP, Subagents, Skills and Plugins now follow the focused session in a render React can pause, so a click on a session's tab draws the tab first and those views follow a frame later. In a production build the click's frame went from about 105 to 65 ms; in a dev build from 0.3 to 1 s down to about 0.2 s. A view beside the session shows the session it showed before for that frame, under that session's own title.
- **An action no longer re-renders every open session's header**: the host's sequence number, which changes on each action the host sends, is kept apart from the host's other facts, which are written only when they change. Each action re-rendered the header tools of every open session, about 48 components and 35 ms in a dev build with ten sessions open; now it re-renders nothing that is not the Host page.
- **Menus open and close without a wait**: on scena 0.10.8, opening a tab group's menu no longer re-renders every session in the group. A press in a tab that is already focused no longer re-renders the whole window. With many sessions open, the Group actions menu took about 250 ms to open and 600 ms to close, and now takes under 80 ms. The host's agents are also written only when they change, so a session's update no longer re-renders every composer and session row.
- **A connector's saved secret shows as saved**: the json and yaml views of its settings show the `$secret` reference the host lists, such as `token: { $secret: connector/<id>/token }`, where they showed `token: ""`. In the fields view a saved secret is an empty password that reads `•••••••• saved in vault` with a **Saved** tag, and an unset one is tagged **Not set**, under the field's own description. Typing replaces the secret, and an empty field or the reference left as it is keeps it. A reference to any other vault secret is refused before the save. Taking a saved secret's line out of the json or yaml, or **Reset setting** on it, removes the secret on save, as the host does with a field left out. An operation's form draws its secrets the same way, and leaves it to the host which other secrets a field may name. An agent's form shows each kept secret as its reference too, at any depth, in a map's entries and a list's items, where it showed some of them as `""`.
- **One border colour in every theme**: a surface's box takes `--oo-surface-border`, which VS Modern sets apart from `--oo-color-border`, so the box around the activity bar and the sidebar disagreed with every other line ahpw draws. The two now take one value, and in VS Modern dark both take the fainter of the two. ([#239](https://github.com/ahpio/ahpw/pull/239))
- **ahpw builds against `@softov/scena` 0.10.7**: a right click in a menu stays in it, where it opened the menu of the panel behind. ([#221](https://github.com/ahpio/ahpw/pull/221))
- **A button's and a pill's keyboard focus is drawn in the accent**, not the browser's black ring. ([#219](https://github.com/ahpio/ahpw/pull/219))
- **ahpw builds against `@softov/scena` 0.10.6**, whose tab groups remember which tab was active before: when the active tab is dragged to a new group, closed or moved, its group shows the tab you had before, not its first tab. ([#216](https://github.com/ahpio/ahpw/pull/216))

## [0.12.0] - 2026-12-23

The web UI for ahpd 0.18.0. It installs beside `@ahpd/sdk` 0.16, 0.17 and 0.18, and what needs ahpd 0.18 shows only on a host that offers it. Since 0.12.0-rc.1 it has an inbox for the conversations of `@ahpd/messaging`, explorers for the lists a plugin declares, and a bot chat that copies, scrolls and shows attachments as a session does. The release candidate below lists the rest.

### Changed

- **ahpw builds against `@ahpd/sdk` 0.18.0**, and its peer range takes 0.16, 0.17 and 0.18.
- **A header's actions fold into a menu**, an action's icon is inferred from its name, and a chat's width is capped. ([#210](https://github.com/ahpio/ahpw/pull/210))
- **A bot's reply no longer repeats its figure** beside each bubble, since the head shows it, and a compact chat keeps room under the last message. ([#212](https://github.com/ahpio/ahpw/pull/212))

### Added

- **The conversations inbox.** On a host with `@ahpd/messaging`, the conversations from WhatsApp and other platforms are in one inbox, with an unread badge. A reply goes straight through the messaging plugin, and media shows inline. ([#210](https://github.com/ahpio/ahpw/pull/210))
- **An inbox row shows who answers.** An idle bot conversation shows 👾 on the avatar's corner and an idle flow 🔀. The running icon shows only while the conversation's session is working. ([#213](https://github.com/ahpio/ahpw/pull/213))
- **Copy ID** in the inbox row's menu and in a conversation's `...` menu. ([#211](https://github.com/ahpio/ahpw/pull/211))
- **Explorers for a plugin's lists.** Each list a plugin declares gets its own explorer, in the place the list asks for. ([#210](https://github.com/ahpio/ahpw/pull/210))
- **Chat bubbles, an emoji picker, an audio player and recorder, and one gallery** shared by the inbox, the bot chat and sessions. ([#210](https://github.com/ahpio/ahpw/pull/210))
- **The bot chat copies, scrolls and shows attachments.** A copy button shows on a message and a reply, ↓ goes to the newest turn, and the files sent show under the message, with a message of attachments alone shown too. ([#212](https://github.com/ahpio/ahpw/pull/212))
- **A modal can be maximized**, and a changeset form takes the modal's width. ([#210](https://github.com/ahpio/ahpw/pull/210))
- **Copy a failure from its notice.** A failed notice has a copy icon beside the ×. It copies the title, the message and the details in one go, folded or not, to paste in a report. ([#209](https://github.com/ahpio/ahpw/pull/209))

### Fixed

- **The bot chat shows a back chat's pending approvals** and when the bot waits for input. ([#210](https://github.com/ahpio/ahpw/pull/210))
- **A turn's attachments from an agent or a contact sit on the left**, with the other side's messages. ([#210](https://github.com/ahpio/ahpw/pull/210))

## [0.12.0-rc.1] - 2026-12-19

A candidate for ahpd 0.18.0-rc.1, on npm's `next` tag. It installs beside `@ahpd/sdk` 0.16, 0.17 and 0.18, and the 0.18 release candidates. Since 0.11.0 the docks take Settings and an item dragged out of a bar, the session header is two lines, ahpw has its own theme values, and an open terminal no longer keeps a page from loading.

### Changed

- **ahpw builds against `@ahpd/sdk` 0.18.0-rc.1**, and its peer range takes 0.16, 0.17 and 0.18.
- **The session header is two lines at any width.** The first holds the title, cut with an ellipsis, then the buttons and the `...` menu. The second leads with the session's dot and state, then how long a running turn has run and what it is doing, or its turns, time, tokens and start. A click on it still opens the session's info. In a pane under 36rem only the changed files move to the second line, and the filter is in the menu. ([#203](https://github.com/ahpio/ahpw/pull/203))
- **Fields are a shade off the canvas in the default theme.** Inputs, text areas, selects and the composer are a shade darker than the canvas in light and a shade lighter in dark. The other themes keep their values. ahpw's own values for the default theme are in `src/style/themes/default.css`, which loads after scena's styles. ([#204](https://github.com/ahpio/ahpw/pull/204))
- **The host page's default folder opens in the Explorer.** Click it to show the folder in the Explorer, as a session's folder does. ([#201](https://github.com/ahpio/ahpw/pull/201))
- **A note inside a tool button takes the button's size**, so a diff's deletions match its additions. ([#203](https://github.com/ahpio/ahpw/pull/203))
- **The session's Usage dialog is easier to read.** Its rows open on a click anywhere on them, names line up with no empty icon slot, and the scrollbar sits at the dialog's edge. ([#203](https://github.com/ahpio/ahpw/pull/203))

### Added

- **Settings can rest in a dock.** An activity item that opens a menu, as Settings does, can be dragged into a dock, where a click opens its menu beside it. ([#204](https://github.com/ahpio/ahpw/pull/204))
- **An item dragged out of the activity bar docks on the left edge.** The strip past the bar belongs to the docks, ahead of the left sidebar under it. The item docks when the drag ends. ([#204](https://github.com/ahpio/ahpw/pull/204))
- **An item dragged from a bar onto a dock joins that dock where it is dropped.** An activity item or a shortcut marks the dock as the target, as a dock item's drag already did. ([#204](https://github.com/ahpio/ahpw/pull/204))
- **A dock's item dragged back to the bar can go into a group that has no items.** The empty group takes room at its end of the bar and shows where the item lands. ([#204](https://github.com/ahpio/ahpw/pull/204))
- **The Start from list on the New agent page draws each template's mark**, as the connector picker does, or the engine's mark where the template has none. ([#202](https://github.com/ahpio/ahpw/pull/202))

### Fixed

- **An open terminal no longer keeps the page from loading.** With terminal tabs open, a reloaded page stayed loading until they were closed, because each terminal re-read its theme colours on every load in the document and on every change to the page's style or class. A terminal now reads its colours at most once a frame, and gives xterm a theme only when a colour changed. ([#205](https://github.com/ahpio/ahpw/pull/205))
- **A terminal that keeps printing no longer slows down.** The UI keeps the last 200,000 characters of a terminal's output, as ahpd does for a late subscriber, and writes the screen by its place in the stream, so a trimmed front does not redraw it. ([#205](https://github.com/ahpio/ahpw/pull/205))
- **A dock under the pointer takes a dock item's drop before the activity bar.** A left dock sits over the bar's column, so grouping an item into it needed a precise aim. ([#204](https://github.com/ahpio/ahpw/pull/204))
- **No line under a stack's last section.** A view of one section, as Automations, had a line under the whole sidebar, just above the status bar. Lines between sections are unchanged. ([#206](https://github.com/ahpio/ahpw/pull/206))
- **The header's fade no longer covers its last line** when a long title makes the header taller. ([#203](https://github.com/ahpio/ahpw/pull/203))
- **The session's Usage dialog no longer takes a computer view's 480px cap and spacing.** ([#204](https://github.com/ahpio/ahpw/pull/204))
- **The terminal follows the theme.** Switching between light and dark, or to another theme, now recolours an open terminal. Before, it kept the colours it opened with. ([#201](https://github.com/ahpio/ahpw/pull/201))
- **A selection shows in the terminal in light mode.** The selection is now a see-through tint of the theme's accent colour, in light and dark. ([#201](https://github.com/ahpio/ahpw/pull/201))
- **A fenced block inside a list or a quote draws as a block in the Markdown editor.** A ```` ``` ```` block indented under a list item, or inside a `>` quote, showed as plain text in the live preview. It now draws as a code block, a diagram or a table, as it does at the left margin. ([#201](https://github.com/ahpio/ahpw/pull/201))

## [0.11.0] - 2026-12-16

The web UI for ahpd 0.17.0. It installs beside `@ahpd/sdk` 0.16 and 0.17, and what needs ahpd 0.17 shows only on a host that offers it. Since 0.10.0 it says when a newer ahpd is out and updates the host from its page, asks for a plugin's grants and takes them back, updates a plugin or changes its version, installs and signs in an agent from its page, moves views between the sidebars and the panel, and opens a chat's pictures in a gallery. The release candidates below list each change.

### Changed

- **ahpw builds against `@ahpd/sdk` 0.17.0**, and its peer range takes 0.16 and 0.17.

## [0.11.0-rc.3] - 2026-12-15

A candidate for ahpd 0.17.0-rc.3, on npm's `next` tag. It installs beside `@ahpd/sdk` 0.16 and 0.17, and the 0.17 release candidates.

### Changed

- **ahpw builds against `@ahpd/sdk` 0.17.0-rc.3.** The peer range is unchanged.

### Added

- **ahpw says when a newer ahpd is out.** When it connects, it tells you once per version, and the host page's Server section shows the latest version. The host's own connection gets **Update**, which checks whether the host can update itself, asks, installs the new version, moves the plugins and restarts the host; the palette has **Update ahpd**. Anyone else is shown `ahpd update` to run on the host. Needs ahpd 0.17.0-rc.3, which answers `x-ahpd/version`.

## [0.11.0-rc.2] - 2026-12-14

A candidate for ahpd 0.17.0-rc.2, on npm's `next` tag. It installs beside `@ahpd/sdk` 0.16 and 0.17, and the 0.17 release candidates.

### Changed

- **ahpw builds against `@ahpd/sdk` 0.17.0-rc.2.** The peer range is unchanged.

### Fixed

- **Copy works in a tab dragged out into its own window.** Copy path and every other copy went through the page's clipboard, which the browser refuses to a document without focus, so nothing was copied there. A copy now goes through the window that has focus. ([#195](https://github.com/ahpio/ahpw/pull/195))

## [0.11.0-rc.1] - 2026-12-13

A candidate for ahpd 0.17.0-rc.1, on npm's `next` tag. It installs beside `@ahpd/sdk` 0.16 and 0.17, and the 0.17 release candidates. What says it needs ahpd 0.17 shows only on a host that offers it.

### Added

- **A plugin waiting for a grant says so.** Its page shows "<Plugin> asks for: <grants>" under the head with Allow, and the list puts it under Waiting for a grant in place of Ready, without the load's long line. Allow shows only to a person holding `plugin:install`. Needs ahpd 0.17.
- **A plugin's grant has Remove.** Each grant under Granted to it has a remove button, which asks first and sends `x-ahpd/plugins/revoke`. A grant the plugin still asks for brings the notice back, and one a plugin with a port keeps until a restart is said. Needs ahpd 0.17.
- **An installed plugin offers Update and Change version**, in its head and its row's menu. Change version lists its list's versions newest first, each marked running, fitting the host or not, and deprecated, and installs one up or down. An Incompatible plugin has Update as its main button, a row with a newer fitting version says so, and a plugin named by a path says why it has neither. Needs ahpd 0.17.
- **An agent's page shows one sign-in action, by its state.** Log in while it needs a sign-in, Open verification page while its account waits on a verification, and none once it is ready. A signed-in agent's menu holds Sign in again. A host that sends no sign-in state shows Log in as before. Needs the ahpd change that adds `signIn` to an agent's row.
- **Open verification page opens the page.** It asks nothing first, opens the `https:` page the host answers in a new tab and keeps it nowhere, or says that the account is verified or that there is no page. A chat that stops on a verification shows the same button under its error. The page's log drops the query of every sign-in and verification link.
- **An agent signs out from its row's menu.** Sign out sits beside Sign in again while the agent's program supports logout and its sign-in is ready or waits on a verification. It needs `config:change`, asks the host's question first, and the agent's page shows Log in after it. Needs the ahpd change that offers `logout`.
- **An agent's page head has the row's menu.** A **⋯** at the end of the head opens Sign in again, Sign out and the operations that used to be head buttons, such as Pause and Check, once each. It holds only what the host offers and the person may run, and Remove stays in Settings.
- **An agent installs and signs in from its page.** Install and Log in are the first buttons of an agent that offers them, on its standby notice or in its head and first in its menu, and still ask the host's question; Remove stays in Settings. An install or a sign-in shows one notification per `root/progress` token, with its latest line and Open terminal. A sign-in shows Open sign-in page, which opens the provider's page in a new tab, and a password field for the code it shows, sent with `loginCode` and never kept. Needs ahpd 0.17.
- **The sidebars' sections are containers, and views move between the sidebars and the panel.** Activity items drag to reorder and merge, and a drag that rests on one opens its container. A view's header drags into another container, and a container or a view moves to the right sidebar or the panel, by a drag or "Move to", and stays there after a reload. The activity bar and the panes have menus to hide a view or an item, reset a view's location and move a container. ([#176](https://github.com/ahpio/ahpw/pull/176))
- **The right sidebar's views are containers.** Session Info, Changes, Files, Tools, MCP servers, Plugins and the Browser stack, merge and move as the left sidebar's containers, and a closable one shows a close. ([#176](https://github.com/ahpio/ahpw/pull/176))
- **Each sidebar's bar has a position.** Vertical, at the top or at the bottom, with labels on or off, in Settings, Layout, and in the bar's own menu. Both bars are drawn the same way. ([#176](https://github.com/ahpio/ahpw/pull/176))
- **`+` and the command palette rest in the sidebars' bars.** They move from their dock to the activity bar or the right sidebar's bar as shortcuts, and back to a dock where they are dropped. ([#176](https://github.com/ahpio/ahpw/pull/176))
- **A sent picture opens a gallery.** It is a thumbnail under its message, and a click opens every picture of the chat over the page, with zoom, arrows, keys and a strip. Every attachment has a menu: Open in a tab, Open as, Download, Copy image and Copy path. ([#176](https://github.com/ahpio/ahpw/pull/176))
- **An agent reads ahpw's layout** with the client tool `getLayout`, read-only as `listCommands`. ([#176](https://github.com/ahpio/ahpw/pull/176))
- **An activity item rests in a dock.** An item that opens a section, dragged out of the activity bar, is a dock button there that opens its section, with its icon and counts. It leaves the bar while it is docked, and goes back by a drag over the bar or its menu. ([#177](https://github.com/ahpio/ahpw/pull/177))
- **Notifications have settings.** A notification that waits for you, as a question or a lost connection, hides after 30 seconds, or never, and stays in the history. The corner where they show is a setting too, bottom right by default. ([#177](https://github.com/ahpio/ahpw/pull/177))
- **A skill in the `/` list attaches its file.** On a host that answers a skill as a link to its file, as ahpd 0.17 does, picking the skill writes its name in the box and attaches the file, as VS Code's window does, so the message carries it. A skill keeps its description and hint, and a command attaches nothing.

### Changed

- **The session views follow the session focused last in any surface.** Session, Files, Tools, MCP servers, Plugins and Changes follow a session focused in the right sidebar. They follow one focused in the main area the same way. A focused tab that is not a session leaves the last session in place.
- **ahpw builds against `@ahpd/sdk` 0.17.0-rc.1**, and its peer range takes 0.16, 0.17 and the 0.17 release candidates. 0.15 is no longer in it.
- **ahpw builds against `@softov/scena` 0.10.1.** ([#176](https://github.com/ahpio/ahpw/pull/176))
- **ahpw builds against `@softov/scena` 0.10.2.** ([#177](https://github.com/ahpio/ahpw/pull/177))
- **ahpw builds against `@softov/scena` 0.10.3**, whose stack headers have no background of their own and show a grab cursor. ([#178](https://github.com/ahpio/ahpw/pull/178))
- **ahpw builds against `@softov/scena` 0.10.4**, whose forms draw a field that is only a `oneOf` or `anyOf` as a union with its picker, even with an object first, where it said "No parameters defined." ([#180](https://github.com/ahpio/ahpw/pull/180))
- **ahpw builds against `@softov/scena` 0.10.5**, whose menus, context menus and popovers close on any press or focus outside them, on typing elsewhere, on Escape and when the window loses focus, where a click into a composer or a control that stopped the press left one open. ([#190](https://github.com/ahpio/ahpw/pull/190))
- **A click on a toast hides it**, but not a click on its buttons or one that ends a selection, so its text still copies. ([#177](https://github.com/ahpio/ahpw/pull/177))
- **A page's tab row scrolls sideways with the wheel**, as an agent's page's. ([#177](https://github.com/ahpio/ahpw/pull/177))
- **A session on screen raises no toast** when it starts waiting for you, in any group of main or the right sidebar, not only the focused one. ([#177](https://github.com/ahpio/ahpw/pull/177))
- **A sent message's attachments sit under its bubble**, and a tool button's text is extra small. ([#176](https://github.com/ahpio/ahpw/pull/176))

### Removed

- **The "Session Info and Changes" setting.** A drag or "Move to" places a view now, and the place is kept. ([#176](https://github.com/ahpio/ahpw/pull/176))

### Fixed

- **Usage opens over the page, for the session it belongs to.** A click on the context readout, or on Usage in a session's header menu, shows that session's context and plan in a modal titled with the session's name, in every layout. In the Spatial layout it opened inside a different card, because the modal was positioned against the layout's transformed canvas.
- **An agent's secret inside a list entry is kept**, such as a Claude record's `modelSources` key. Its text is drawn as a password, and saving the agent with the key left as it is keeps it, where the form sent its reference back and the host refused it or dropped the key from the vault. ([#180](https://github.com/ahpio/ahpw/pull/180))
- **A background shell with a long command can be stopped from `/session.shells` again.** A shell with no label is named by its command, and the picker's back row showed that name in full; the back row is now one line, cut with an ellipsis, in every picker. The shell's card is bounded too: the command scrolls in a few lines of its own and the output gives up height first, so the back row and the open and stop rows stay in the picker. ([#171](https://github.com/ahpio/ahpw/issues/171))
- **An archived session at work shows in the list.** An archived session that is running or waiting on you shows under its activity, counts on the Sessions icon and sorts as one that waits on you, as ahpapp shows it. Once its turn ends it is put away with the archived ones again. ([#175](https://github.com/ahpio/ahpw/pull/175))

## [0.10.0] - 2026-12-01

The web UI for ahpd 0.16.0. It installs beside `@ahpd/sdk` 0.15 and 0.16. Since 0.9.0 it adds tags on agents, connectors and usage, the host's profile, ahpw's commands as agent tools, https for `ahpw serve`, settings grouped by subject, and a question before a page outside ahpw opens. The release candidate below lists each change.

### Changed

- **ahpw builds against `@ahpd/sdk` 0.16.0.**

## [0.10.0-rc.1] - 2026-11-30

A candidate for ahpd 0.16.0-rc.4, on npm's `next` tag. It installs beside `@ahpd/sdk` 0.15 and 0.16, and the 0.16 release candidates.

### Added

- **Usage by tag.** On a host that keeps tags, the usage Group menu has By tag: a row for each tag, and None for usage with no tag. A record with two tags counts under both. A record's details show its tags under Where, and a host without tags has one row saying so.
- **Agents and connectors have tags.** On a host that keeps them, the agent form has a Tags list after Description, and the connector form one after Owner. A save sends the whole list, so changing another field keeps the tags.
- **A long chat stays at its newest turn.** A session opens at its end and stays there as turns grow, even ones drawn late or in a hidden tab. Scrolled up, a round button with a down arrow goes back to the end.
- **The host has a profile.** A connection as the host itself opens one from the Manage menu, with its grants, usage and limits, and the keys of a person it picks. A person's profile also marks the roles their sign-in added.
- **An agent can run ahpw's commands.** It lists them and runs the ones set to Ask, Notify or Run, in the Tools panel or the Interface settings. Ask shows Allow, Always allow and Deny on the call in the chat. Every command starts Off.
- **Agent tools on a page without https.** On plain http away from `localhost`, the Tools panel and the Interface settings show **Without https**, off by default. On, the windows agree among themselves which one runs an agent's calls, and the agent gets ahpw's commands. With two windows open on one session, a call can run in both.
- **`ahpw serve` and `pnpm dev` serve https.** `tlsCert` and `tlsKey` in `~/.config/ahpw/config.json`, or `--tls-cert` and `--tls-key`, name the certificate and its key. `domain` (`--domain`) is the name the page is reached by, and a page there may open the socket. A page on plain http away from `localhost` has no `navigator.locks`, so an agent got none of ahpw's commands there.
- **A page outside ahpw opens after a question.** A link or a command that leaves the page asks first and shows the whole URL, which copies on a click. No opens nothing, Copy copies the URL, Trust site opens it and every later page of that site at once, and Open opens it this once. Settings > Interface lists the trusted sites, each with Forget.

### Changed

- **The Clients, Computers, Connectors, Plugins, Policies, Teams and Tunnels entries show only to a person who may open them**. The lists and pages of users, roles, teams, projects, policies, bots, computers, tunnels and clients offer only the changes the person may make.
- **A tab's scrollbar shows while the pointer is over it**, on every tab that scrolls and on a chat with a bot, as on a session.
- **A new session opens where its New session page is.** Moved to the right sidebar, the page is replaced there by the session it starts. The page itself opens where Interface > Session says, as a session does; the dock's menu still offers both places.
- **Pages draw from one set of components.** Buttons, fields, notes, sections, lists and dialogs come from `src/ui`, copied from scena, and each view's CSS sits beside its component. `app.css` keeps only the page-wide styles.
- **A field's hint shows above its control**, as in scena, not below it.
- **A read-only text field shows a lock** at the end of its box.
- **On the bot form, Model has a hint where Agent has one, and a new bot's Name has one beside Owner**, so the fields in each row line up.
- **ahpw builds against `@ahpd/sdk` 0.16.0-rc.4**, and its peer range takes 0.15, 0.16 and the 0.16 release candidates. ahpw knows when a host keeps tags, and an agent's or a connector's put sends them when it has them.
- **ahpw builds on AHP 1.1.0**, one copy of `@microsoft/agent-host-protocol` shared with `@ahpd/sdk`.
- **A host that speaks AHP 1.1.0 is offered it first.** Every `initialize` offers `1.1.0`, `1.0.0`, `0.10.0` and `0.9.0`, in that order.
- **A long chat opens at its newest 20 turns.** The page names a view on every chat subscribe, with "load older" above them.
- **The connector, agent and computer settings title their sections as the other pages do**, with a line above and an icon before the title.
- **The browser, canvas, log and changes bars are scena toolbars**, with the toolbar's background and height.
- **The settings group by subject.** The Host tab has General, Sessions, Chats, Agents, Approvals, Tools, MCP, Pull requests, Automations, Network, Diagnostics and Plugins, and the keys a VS Code window pushes sit beside the host's own. Every key ahpd sends has a section, where 27 went to Other before. The Interface tab uses the same subjects, with Files and Bots added.
- **A plugin's options follow the plugin grants.** The settings show the Plugins group only to a person who may list plugins. A plugin's options and its Enabled are locked, with a line saying so, unless the person holds the grant of the method that saves them, and Save sends them through the plugin methods. The plugin page locks its options and hides Enable or Disable the same way.
- **ahpw builds against `@softov/scena` 0.9.3**, whose SchemaForm locks a field whose schema says `readOnly`, as the host's own read-only keys now are.
- **Removing a session's pull request, artifact or reference asks first.**
- **An explorer row says its errors, then its warnings**, two lines at most, with how many more. Hovering it lists every alert, as the activity icon's tooltip does. A plugin with warnings alone, such as Bot, said nothing under its name.

### Fixed

- **The shells pill opens its list over the composer**, as the PR and artifacts pills do, and `/session.shells` opens it too.
- A new bot offers only the hosts where the person may make one.
- **A tab shows one scrollbar.** The scrollbar of a tab behind it, such as a long Tools list, was drawn over the shown one.
- **Escape closes the floating settings** when nothing has the focus, as after switching a tab inside them. It closed them only while a control inside had the focus.
- **A list in a popup keeps a readable width**, such as the agent picker of an automation. It took the full width.
- **The danger zone of an automation, plugin or connector stands apart from the form above it**, and lines up with it.

## [0.9.0] - 2026-11-20

The web UI for ahpd 0.15.0. It needs `@ahpd/sdk` 0.15. Since 0.8.0 it adds tunnels and clients, plugins added and written from the page, a session's usage, summary, artifacts and pull requests, and the actions docked beside the bots. The three release candidates below list each change.

### Added

- **A host's client list names the page.** The page sends a name, a title and its version when it connects, as VS Code does. It is "ahpw" from `ahpw serve`, "ahpd web" from the ahpd plugin and "ahp-desk" in the desktop app. `--client-name` and `--client-title`, or `clientName` and `clientTitle` in the plugin's options, change them, and an embedder sets them with `client`.
- **Markdown draws Mermaid diagrams.** A ` ```mermaid ` fence in a chat, a markdown file or any other markdown is drawn in the scheme shown. Mermaid 13.0.0-alpha.3 loads with the first diagram. A diagram that does not parse shows its code and the error, and a fence indented into a list stays code.

### Changed

- **Every host action asks first.** An action with no question of its own asks by its label and the record's name, such as "Disable Claude?", with the host's description as the note. An action with the host's own question asks as before, in the danger tone, and an action with a form asks nothing before the form. Enable, Pause, Disable and Check on the agent and connector pages ran without asking.
- **A client id starts with `ahpw-`.** A browser that kept an id of another form gets a new one once, so it connects once as a new client.

### Fixed

- **A session with no turn yet opens.** Open chat on a bot made its chat with no message, and the page said the session no longer existed, since the host lists a session from its first turn. The page now reads such a session from its own state, and the first message continues it.
- **An open folder is read once.** React's StrictMode second mount and a kept Refresh count both read every open folder again.
- `@ahpd/web` declares its `@ahpd/sdk` peer as `>=0.15.0 <0.16.0-0`, the range of ahpd's first-party plugins. The old `>=0.9` matched no prerelease, and npm refused it beside `0.15.0-rc.4`.

## [0.9.0-rc.3] - 2026-11-13

A candidate for ahpd 0.15.0-rc.2, on npm's `next` tag. The artifacts and references pills need a host that records `agentHost/sessionArtifacts`, and Remove needs one that offers `vscode/removeSessionArtifact`.

### Added

- **New session and the command palette dock beside the bots.** They drag, group, float, lock and hide as a bot does. A pill holds two or more actions side by side, fits the title bar, and stacks on a side edge. Interface settings has an Actions section, and the palette shows a hidden action again.
- **A session shows its artifacts and references** in two composer pills. They open `/session.artifacts` and `/session.references` in the composer's picker, in VS Code's sections, to open, copy, copy a relative path, download or remove.
- **Every schema form offers yaml**: plugin Options, the operation dialog and both settings tabs. New computer has a head form and a Settings section.
- The yaml view suggests keys and values from the form's schema.
- New session opens in the right sidebar from its button's menu.

### Changed

- The title bar's mark is 24 px.
- The bot layer is the dock layer, and the bots' places carry over.

### Fixed

- A new session's page no longer says the subscription was cancelled. A follow, a refresh and a one-off read share one subscribe per channel, and an unsubscribe waits for it.
- A release on `next` is marked a pre-release on GitHub.

## [0.9.0-rc.2] - 2026-11-12

A candidate for ahpd 0.15.0-rc.2, on npm's `next` tag. Adding, writing and removing a plugin need a host that offers `x-ahpd/plugins/install`, `write` and `remove`.

### Added

- **A plugin is added or written from ahpw.** New plugin adds one from a source, or writes `index.ts` and `package.json` from a starter. The Options tab removes it, and can keep the package installed.
- **A session shows its context and plan usage** as a ring in the composer, and a Usage view with what fills the context and the plan's windows.
- **A session's header opens its info and summary**: its turns, working time and tokens, and cards for the newest turns, the tools, the MCP servers and the skills.
- **A session filters its chat** by text and type, and the Raw view with it.
- **A session acts from its menu**: Pin, Rename, Mark read or unread, Archive, Copy link and Delete.
- **A session's pull requests show in a pill**, coloured by state. A merged one offers to archive the session.
- **An agent or a connector turns off**: enable, pause or disable it from its page and its row's menu.
- **Agents and connectors list their alerts**, and a row with an error turns red.
- **An agent page shows its models and MCP servers**, with a Models tab and an MCP row that opens in place.
- **A record draws the operations it offers**, in the host's words and order.
- **A connector and an agent show their view**, from a plugin's A2UI view.
- **A key is limited to chosen operations**, picked on cards from what the person holds.
- A tool confirmation's other options open from a caret beside its main button.
- People, roles, teams and projects show their initials in a coloured circle.
- The policy form has a yaml view.
- The usage pool page reloads from its range row.

### Changed

- Trust reads the host's `workspaceTrust` first, and a yes joins the host's list.
- An env secret the host keeps shows as its `{ $secret }` reference, and an env name like a secret draws as a password.
- A new session is `ahp-session:/<uuid>`, as the protocol names one.
- The chat head and the composer fade into the canvas colour.
- ahpw imports scena's look, and styles sit beside their components.
- scena 0.5.18 to 0.6.2, and `@ahpd/sdk` `^0.15.0-rc.2` for development.
- Links point at `ahpio/ahpd` and `ahpio.github.io`.

### Fixed

- A one-off read no longer unsubscribes the root, so a new session shows and trusting a folder answers.
- Settings load after a reconnect, with one root subscribe instead of two.
- An env secret taken out of the agent form is dropped.
- The agent form's model picker has one empty choice.
- The agents page loads on Windows: no two source files differ only in case.

## [0.9.0-rc.1] - 2026-11-04

A candidate for ahpd 0.15.0-rc.1, on npm's `next` tag. Its tunnels and clients explorers need a host that serves those channels.

### Added

- **Tunnels and clients** in Manage, each with a sidebar explorer, a page for each row, and the host's operations.
  An operation with input opens its form in a dialog. A create opens the tunnel it made.
- **A message is drawn by its origin:** a host notice is one muted line, and a message from an automation or a parent agent names its sender.
- **Background shells** show by the composer, each with its output and a stop button. The subagents button reads the host's background work.
- **Send now** on a queued message, which sends it to the running turn.
- **A custom agent** is made and edited, and picked in the composer. Approvals sit beside the agent picker.
- **Customizations by kind**, and a plugin's page draws its view.
- **Session views** open from the session's "..." menu, and the sidebar follows the focused session. A Browser view sits in the right sidebar.
- **A chat's canvases** show in the chat.
- **A connector signs in from its form**, with its health and models. A device sign-in shows its code and waits.
- **The host restarts from ahpw**, and is told the language ahpw shows.
- **A browser gets a push** notification from the host.
- Explorers copy a name and its paths.
- A release also creates the tag's GitHub Release.

### Changed

- A working session rings its composer, and a host pill shows before the folder.
- Delete moves to a danger zone, and pages are narrower, at 64rem.
- The changes list is sorted and counts its files.
- The interface strings are friendlier, and the settings heading says Settings.
- scena 0.5.16 to 0.5.18.

### Fixed

- The plugin page's restart notice reads `ahpd.restartNeeded` from the root config, where the host puts it.
- A terminal without a pty starts each line of its output at the left margin.

## [0.8.0] - 2026-10-28

### Changed

- **ahpio's mark:** the four dots replace ahpw's mark in the title bar, the loader and the favicon; the page title is `ahpio`.
- **The accent is ahpio's blue**, from scena 0.5.15.

### Fixed

- An agent's page header is drawn with the same icons as its row in the list.
- An agent is drawn with the `icons` its agents row carries, light and dark, before its record's own `icon`. An ACP agent with no icon of its own shows its vendor's mark.

## [0.7.1] - 2026-10-26

### Changed

- **The title bar's brand** holds the activity bar's column, so the host switcher in an embedder's window starts where the sidebar does.
- **The host switcher** is rounded: its button, menu rows and options button no longer take the bar's square corners.
  The button is shorter, with smaller type and a smaller status dot, and shows its edge when hovered or open.
  The button, the rows and the options button show the pointer.

### Fixed

- A host's options in the host switcher open beside its row, with the host menu still open, instead of floating on their own.
- The options button's glyph is centred.

## [0.7.0] - 2026-10-26

### Added

- **The host's plugins**, a 🔣 explorer grouped by state or by category, each plugin opening a page with Overview and Options.
  Options enable, disable and set a plugin, and a note says when the host must restart.
  The page shows the plugin's icon, version, whether it is running, its repository, what it provides, and *Import again* and *Apply*.
- **A plugin's alerts** on its page, grouped by level: errors, warnings, info and notices, each with what it is about.
  A plugin with an error has a red dot in the list.
- **Connectors**, a 🔌 explorer by adapter, owner or state.
  One form picks the adapter with a search, slugs the id from the title, and lets the root name any user or team.
  A connector's page has Overview, Settings and Delete, and the URL a webhook receives at.
- **Agents from the host's engines**: one list with each agent's state, a page with Overview and Settings, and *Add agent* from an engine.
  Agent rows, pickers and pills show the engine's icon.
- **The signed-in person's profile**, from the Manage menu above *Sign out*, with Info and Keys.
  Keys makes a key with a label, an expiry and some of the person's grants, shows the secret once, and revokes keys.
- **A user's Keys** on their page, for a person who can write users.
- **Usage records** show their source, kind and tokens, and open to their details: origin, tokens or time, cost, and where they were spent.
- **Automation examples** to start from, and a number for turning an automation off after some runs.
- *Open bot* in a bot chat's menu.

### Changed

- **ahpd 0.14.** Plugins, connectors, engines and agents come from the host's channels.
- **scena 0.5.13** and **bood 0.2.1.**
- A user's roles are pills, each with ✕ to remove it and *Add a role* for the rest, saved with *Save*.
  Team and project member chips use the same pill.
- A usage pool's page is titled with its owner, which opens the user, team or project.
- Host opens from the Manage menu.
- A page's header band and its scroll span the surface, and its content is centred at one width.
- Sending from a bot opens its chat, and the bot goes away while that chat is shown.
- Errors from the host's channels and failure toasts use the host's own words.
- Plugin, connector, team, project and computer pages show their URI.

## [0.6.0] - 2026-10-20

### Added

- **Policies**, a ⚖ item while a host lists them: rows grouped by kind, by scope or in one list, each opening a page.
  The page draws its form from the host's `policy:` manifest, shows only the measures and match types the row's kind takes, and shows what each limit used and when it resets.
- **A person's limits at the top of Usage**, each with what its period used, a meter, and when it resets.
- **Settings in a window.**
  The host's settings open in a floating window, or in the main area, the right sidebar or the bottom panel, as the person chooses with *Open in*.
  A Sections view beside Fields and JSON shows the settings as a tree of groups and sections with a search.
  Hovering a setting shows its key, and a gear resets it, copies its key or its JSON, or shows it in the JSON.
- **An Interface tab** in the same window: the theme, light or dark, the language, the main area's layout, where the settings open, and how a question is asked.
  Each applies as it changes, and the command palette opens it with *Open interface settings*.
- **The embed contract's `profile`.**
  An embedder that gives one keeps the Interface settings, and the browser keeps a copy.
- **A role's permissions as controls**: a card per subject, its operations as chips that read granted, covered by a group, or not granted, with a read, write or all switch, and a text view beside it.
  The role's name shows its address, `role://<id>`.
- **A user's page in sections**: Roles, Teams and projects, and Sign-in, with the name's address, `user://<id>`.
  Teams and projects lists each membership by its team and which projects, marks the primary one, and adds one with *Add to a team*, then *Which projects*.
- **Members added from a team or a project**: a team adds a person to the team, every project of it or one project, and a project adds a person through a team.

### Changed

- **ahpd 0.13.** The settings place `httpApi` under Listener and `modelProxy` in a section of its own, keeping `http` and `proxy` for older hosts, and `eligibleForAutoApproval` under Auto approve.
  The policy types come from `@ahpd/sdk` 0.13.
- **scena 0.5.10.**
- A save error on a record page is an alert in the page, not a page-sized notice.
- A member chip on a team or project page reads as words, such as *every project* or the team's name.

### Fixed

- Emptying a policy's `pool`, `from` or `until` takes it out of the row, so an empty pool is never shared by every row that has one.
- The settings window no longer scrolls sideways.
- Choosing a section low in the settings tree scrolls the tree and the fields on their own, not the whole window.

## [0.5.0] - 2026-10-18

### Added

- **A window with every host.**
  An embedder that says `mode: 'multi'` gets one window over all its hosts: a connection per host, a host switcher, a host filter on the lists, and each panel naming its host.
  A host that is down says so in its rows and pages, and a new session asks which host it runs on.
- **The embed contract grows for it.**
  `mode`, `token(id)` for any host, `manageHosts({ edit })` to open a host's form, and `onFocusHost` to show a host the embedder asks for.
  An embedder that gives none of them is a one-host window, as before.
- **Users and roles, teams and projects**, listed, made, edited and deleted through ahpd's people channels and commands, read-only where the host takes no writes; a team's or project's page staffs it.
- **Usage**, pooled by day, week, month or a range, or summed by user, team or project, with a check for each key, so it sums by several at once.
  A pool's page shows its periods and records, each opening its session.
- **Computers**: a list, a page and a create form from the host's manifest.
- **Bots**, drawn with @cofold/bood 0.2.0: a list, a page and a form; bots float at the window's edges and can be dragged.
  A bot has a chat page with the session's header, a popover to talk from the dock, and a menu on right click or a long press.
  A bot's body is any of bood's bodies, a new bot takes its body's name, and a name bood does not know is drawn as a square.
  A bot follows the pointer, glances, tilts and moves on its own, and keeps looking where the pointer left the window.
- **A Raw view of a chat**, from the header's ⋯ menu: each step as one row, numbered and coloured by who it is, opened in place as formatted facts, raw JSON with copy, or a JSON tree.
  A turn's heading opens the same way, and filters keep the tool calls or the subagents.
- **Hide calls**, from the same menu: the chat leaves out its runs of tool calls and thinking, except one waiting on an approval.
- **The session header**: changed files, terminals, the subagents a chat's calls hand work to, the session's own chats, and a way back from a subagent's chat.
- **Trusted folders.**
  ahpw asks once per folder and host, tells the host the trusted folders on every connect, and answers its trust request, so an ACP agent such as Codex starts from ahpw.
  The host page lists them, with Forget.
- Sessions group by two keys, day and week among them, sort with an urgency flag, can be pinned, and show by read or running.
- Automations group, sort and filter by status.
- The new session picks folder and host in one pill; Ctrl+N and Alt+N open it.

### Changed

- A host's plugin offers are read from its initialize answer.
- A running session counts as changed.
- On a narrow screen, showing one sidebar puts the other away.
- The favicon is built from `src`, so its name follows its content and a tab picks up a new logo.

### Fixed

- A file gone or refused says so in words, not as the host's RPC error.
- A question answered elsewhere, as in a bot's chat, leaves the page.
- The form page keeps its padding when the left sidebar is hidden.

## [0.4.0] - 2026-10-15

### Added

- **ahpw speaks English, Latin American Spanish and Brazilian Portuguese.**
  Every page, menu and notice is translated through scena's i18n, and dates and counts follow the chosen language.
  The language is picked from the palette, and a command is still found by its English name.
- **A Manage menu on the activity bar.**
  The gear opens Language, Layout and Theme as lists in the palette, then Settings, and Sign out below a line.
- **Customize Layout**, from the palette or the title bar: which parts show, the main area's layout, and the layout modes, each with its shortcut.
- **The explorer stacks Open Editors over Folders.**
  Open Editors lists the open pages; a click shows one and its x closes it.
  It is as tall as its rows, up to half the sidebar, and a divider between the panes resizes them.
- **The composer's + opens Add context** as a menu at the button: the clipboard's image, the session's changed files, an upload, or a mention.
- A screenshot or a copied file pasted with Ctrl+V attaches; a click on an attachment previews it, in the composer and the transcript.
- A new session picks its agent, model and settings from the box's own list, as an open session does; /agent, /model and each setting's / name work there too.
- Settings and command forms write JSON in the code editor, with lint, and hold Save or Run while it does not parse.
- The right sidebar's menu brings back Session or Changes after its tab is closed.
- The explorer keeps its open folders across views and reloads.
- The new ahpw logo, and the favicon made from it.

### Changed

- **The page is served under `/plugins/web/`.**
  The plugin's id is `web`, because ahpd 0.12.0 takes only a slug as a plugin id. A link to `/plugins/ahpd-web/` stops answering.
- **A narrow window works as layers.**
  The left sidebar covers the page from the title bar to the activity bar, the right sidebar covers the left, and a tap beside them closes one at a time.
  An activity item pressed again closes its sidebar, at every width, and the layout is the same after a reload as after a resize.
- Sidebar sections take scena's header: a title and the section's buttons, each a command, such as New, Reload, Show archived and Group.
- Group opens its choices as a menu under the button.
- The title bar holds light or dark, the layout menu, and the three layout toggles; the theme picker and Sign out moved to Manage.
- The right sidebar shows Session and Changes as tabs.
- The palette is web-next's, with sub-lists; a list opened on its own shows only that list.
- Composer pills go short, then icon only, as the box narrows; the footer puts session settings left and the model and context size right.
- A file's page reads in a centred 980px column.
- Activity bar buttons have no fill in any theme; the open one shows by its accent edge, on the bottom in a narrow window.
- Built on scena 0.5.7 and against @ahpd/sdk 0.12.

### Fixed

- **A reload no longer leaves the explorer and the open files unreadable.**
  A read made before the connection is up now waits for it, instead of failing for good.
- A command run from the palette closes it.
- The favicon is served by the dev server.
- A notice on a file's page sits in the page's margins.
- An opened thought no longer repeats its words.

## [0.3.1] - 2026-10-13

### Added

- **A start page in an empty main.**
  With nothing open, the main area shows the mark and New session instead of an empty group, through scena 0.5.5's `surfaces.setEmpty`.
- **A running session's row shows its change counts**, above what it is doing, as ahpapp does.

### Fixed

- **Session change counts follow the host.**
  The AHP SDK's session cache drops `changes` from a summary change, so the counts stayed as first listed, and a relist was undone by the next host event.
  ahpw keeps what the cache drops and lays it over its rows.
- The Changes pane no longer shows "Empty" under its own note.

### Changed

- **Each host keeps its own pages when embedded.**
  An embedder serves every host from one origin, so the open tabs, the layout and the added folders are kept per host address.
  The embedding contract gains `hostUrl`, the page's host address, known before ahpw runs.
  The theme and the other personal choices stay shared; in a browser nothing changes.

### Removed

- The README no longer lists administration screens, which are off while ahpw speaks AHP only.

## [0.3.0] - 2026-10-12

### Added

- **Runs inside [ahp-desk](https://github.com/softov/ahp-desk).**
  ahpw owns its embedding contract, exported as `@ahpd/web/embed`.
  An embedder gives it the host, the token, the host list and the window controls through `globalThis.ahpwEmbedder`.
  In a browser and as the ahpd plugin, nothing changes.
- **Host switcher**, when embedded: every host with its status, then Manage hosts and Add host.
- **Close guards.**
  An unsent new session and an edited file ask before they close.
  This covers the tab's ×, the close commands, and Esc on a spatial card.
- **New session box.**
  The agent and the folder sit on top.
  The +, the model and the settings sit at the bottom of the composer.
  - `@` walks the host's folders and cites a file by its full path.
  - A drop from the explorer attaches the file. With Shift, it writes `@path` instead.
  - The folder box fits its path and opens a folder menu.
    The menu shows the parent with the folder selected among its siblings, the host's folder, and the folders the host's sessions use.
- **Add folder** walks to the folder, as VS Code does.
- **Code editor, media viewers, explorer menus and agent customizations.**
  Explorer files show an icon for their kind.
- The agent's `/` commands are offered in a new session.
  Skill names and descriptions can be copied.
- **`AHPW_SCENA`** runs ahpw on the source of a scena checkout, to try a scena change before it is released.

### Changed

- **scena 0.5.4.**
  Select menus are themed, pages can guard their close, and Esc in a picker keeps the typed text.
  The CSS that ahpw carried for these is removed.
- **The images in a markdown file** are read from the file's folder through the host.
  They no longer ask the page's own server.
- **The ahpd plugin answers `ahpw.json`,** so the page loads with no 404 in the console.
- Running sessions show a four-dot loader.
- Settings with no choices are hidden.
- The explorer's scrollbar shows only on hover.
- The tab strip has no scrollbar. The mouse wheel scrolls it.

### Fixed

- A Windows folder is read from its drive letter (`C:/work`), not as a URI scheme.
- Copy works without the clipboard API.
  The two copy icons are told apart without words.
- A composer chip stays readable on hover.

## [0.2.0] - 2026-10-09

### Added

- **Explorer of the host's folders.**
  A file dropped from it goes into the composer.
  A folder opens in the explorer, and a link opens at its line.
- **Changes view.**
  Changes show as a list or a tree, grouped by review, with file actions.
  The header has a scope toggle, totals, icon actions and a view menu.
  The scope is picked from a menu, and the view opens on the server's first scope.
- Commit and pull request ask before they run, and their links open.
- **Session details:** ids, a folder link, the session's terminals, and a new terminal.
  A new terminal is named for its folder.
- A notification when a session needs you or finishes.

### Changed

- **scena 0.5.1.**
  The hover workarounds are removed, and menu items have a tooltip.
- **Composer:** the folder and the agent above the box, round Send and Stop buttons, and no empty fixed pills.
- Tabs take their icon from the component and keep only the title.
- The main tabs come back after a reload.
- The sidebar stays on the section you chose.
- Links underline on hover, and commit and PR rows are coloured.

## [0.1.0] - 2026-10-09

The first release: a web UI for an [Agent Host Protocol](https://microsoft.github.io/agent-host-protocol/) server.

### Added

- **Two ways to run.**
  As an ahpd plugin, served at `/plugins/ahpd-web/`.
  Or on its own with `ahpw serve`, which serves the page and carries its socket to the server.
  The CLI reads `AHPD_URL`, `AHPD_HOST` and `AHPD_TOKEN`.
- **Sessions over AHP:** grouping, badges, an unread count, a question card, and runs of tool calls and thinking folded into one line.
- **Composer** as one bordered box, with + to add files, uploads and sessions.
  File paths, chips and the host's `/` commands are in the composer.
- **Automations, host settings and host information.**
- **Agents explorer.**
- **Files, diffs, changes, a command palette, shortcuts and a right sidebar.**
- **Bottom panel:** a log tab, host terminals as tabs, disconnect, and layout toggles.
- **File viewers and notifications.**
- AHP 0.10.0 is offered, for VS Code 1.141 hosts.
- The status bar names the host by its `serverInfo`.
- The logo, the AW icon, and monochrome emojis kept in one place.
- Page components load lazily, one chunk per page.
- CI, an npm release with provenance, and screenshots.

[Unreleased]: https://github.com/ahpio/ahpw/compare/v0.12.0...HEAD
[0.12.0]: https://github.com/ahpio/ahpw/compare/v0.12.0-rc.1...v0.12.0
[0.12.0-rc.1]: https://github.com/ahpio/ahpw/compare/v0.11.0...v0.12.0-rc.1
[0.11.0]: https://github.com/ahpio/ahpw/compare/v0.11.0-rc.3...v0.11.0
[0.11.0-rc.3]: https://github.com/ahpio/ahpw/compare/v0.11.0-rc.2...v0.11.0-rc.3
[0.11.0-rc.2]: https://github.com/ahpio/ahpw/compare/v0.11.0-rc.1...v0.11.0-rc.2
[0.11.0-rc.1]: https://github.com/ahpio/ahpw/compare/v0.10.0...v0.11.0-rc.1
[0.10.0]: https://github.com/ahpio/ahpw/compare/v0.10.0-rc.1...v0.10.0
[0.10.0-rc.1]: https://github.com/ahpio/ahpw/compare/v0.9.0...v0.10.0-rc.1
[0.9.0]: https://github.com/ahpio/ahpw/compare/v0.9.0-rc.3...v0.9.0
[0.9.0-rc.3]: https://github.com/ahpio/ahpw/compare/v0.9.0-rc.2...v0.9.0-rc.3
[0.9.0-rc.2]: https://github.com/ahpio/ahpw/compare/v0.9.0-rc.1...v0.9.0-rc.2
[0.9.0-rc.1]: https://github.com/ahpio/ahpw/compare/v0.8.0...v0.9.0-rc.1
[0.8.0]: https://github.com/ahpio/ahpw/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/ahpio/ahpw/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/ahpio/ahpw/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/ahpio/ahpw/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/ahpio/ahpw/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/ahpio/ahpw/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/ahpio/ahpw/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/ahpio/ahpw/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ahpio/ahpw/compare/afca330...v0.2.0
[0.1.0]: https://github.com/ahpio/ahpw/tree/afca330
