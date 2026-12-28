# Interface

The interface settings choose the theme, the language, the main area's layout, where settings open and how questions are asked. The browser keeps them; the host keeps its own settings apart.

## Setting up

The first time you open ahpw on a host, it asks a few questions in an empty window and builds the window from your answers.

| Step | |
| --- | --- |
| **Words and colours** | The language, the theme, and light or dark |
| **What did you come for?** | Sessions, the inbox, automations, the host, usage, or folders and terminals. Pick as many as you like. The inbox shows the approvals too |
| **Sessions** | How a chat reads, and whether a session opens in the main area or the sidebar |
| **The agent's tools** | One answer for every command the agent may run in this window |
| **Word from the host** | Whether you want alerts outside the window, push to this device, and which corner a notification appears in |
| **The main area** | How pages sit beside each other |
| **Your window is ready** | What was set, and where each of it is changed |

Each answer applies as you make it, so the window fills as you go. What you did not pick is hidden in the activity bar, not taken away: the [command palette](PALETTE.md) and **Customize layout** still reach it.

**Skip and show everything** leaves the window as ahpw ships it and does not ask again. **Set up ahpw** in the palette asks again at any time, and **Reset the interface** in the layout menu forgets that this host was ever set up.

The wizard asks once per host, in this browser. A window embedded in another app never asks, since that app holds the layout.

## Manage menu

The **Manage** gear at the bottom of the activity bar opens a menu.

| Item | |
| --- | --- |
| **Language** | Opens the language list in the [command palette](PALETTE.md) |
| **Layout** | Opens the layout menu. See [Window](WINDOW.md) |
| **Theme** | Opens the theme list |
| **Host** | Opens the host information. See [Host](../subjects/HOST.md) |
| **Approvals** | Shows the approvals in the left sidebar; only while the host lets you answer them. See [Approvals](#approvals) |
| **Settings** | Opens the settings |

Under a line, the menu shows your id on each host you signed in to as a person, with the host's name when there are several. Click it to open your [profile](../subjects/PROFILE.md). **Sign out** comes last; an app that embeds ahpw leaves it out.

<Shot id="interface-manage" alt="The Manage menu open from the activity bar" />

## Approvals

The approvals are what waits for you on the host: a session's tool confirmations and questions, a scheduled tool call whose rules ask its owner, and a plugin's call that a rule asks about, such as a flow's. They show only when the host offers you its list (`x-ahpd/approvals/list`), which ahpd does to a holder of `approval:answer`, listing to each person only the items they may answer; with no such host, there is no footer item, no activity bar icon and no menu entry. They are read when the host connects or you sign in, and change as the host says, with no polling.

| Where | |
| --- | --- |
| Status bar, right | How many approvals wait for you, shown only while one waits. It stays at the right. Click it to show the list |
| Activity bar | **Approvals**, with the same count as its badge. Drag it to a dock as any activity bar icon |
| **Manage** menu | **Approvals**, right after Teams |
| Command palette | **Show approvals** |

Each item in the list shows its tool and the connector it uses, by its account or title, else by its id; where it comes from, as a link that opens its session or its automation, or its plugin's name; when it started to wait, and until when for a call outside a session; and its input as the host sent it. Its buttons are the options the host gives, such as **Allow**, **Always Allow** and **Deny**. Answering a session's item here is the same as answering in its chat. A question shows the same form its chat shows, with **Answer** and **Decline**, and is answered here as in its chat. An item answered elsewhere first leaves the list with a short note. With nothing left, the list says **Nothing waits for you.**

## Theme

The light or dark button in the title bar switches between the two looks. **Change theme…** in the palette, or **Theme** in the Manage menu, lists the themes.

## Settings

The settings have two tabs, **Host** and **Interface**. **Interface settings** in the palette opens the second. Interface settings apply as you change them.

<Shot id="interface-settings" alt="The Interface tab of the settings" />

| Setting | |
| --- | --- |
| **Theme** | The colours of the page |
| **Light or dark** | **System**, **Light** or **Dark**. System follows the operating system |
| **Language** | The language of the page; the host keeps its own. It starts from the browser's languages |
| **Main area** | How the main area shows its tabs: **Tabs** (the default), **Tab groups**, **Split**, **Spatial**, **Stack** or **Single** |
| **Settings open in** | **Floating window** (the default), **Editor tab**, **Right sidebar** or **Bottom panel** |
| **Confirmations** | **In the app** (the default) or **In a browser dialog** |
| **Canvas** | Where a canvas opens: **Main area** (the default), **Right sidebar**, or **Ask** |
| **Open canvases automatically** | Opens a canvas as soon as the agent adds it to the chat on screen; on by default |

A choice made from a menu or the palette is the same setting as the one in this form.

A settings tab has an **Open in** button that moves the settings to another place, and **Settings open in** follows it.

When ahpw runs inside an app that embeds it with a profile, the interface settings are kept in that profile.

## Notifications

Notifications show at the bottom right, the newest nearest the corner.

| What | |
| --- | --- |
| Up to four | The rest fold into a line that counts them |
| Repeats | A notice raised again shows how many times |
| **Dismiss** | The × closes it |
| **Copy the error** | On a failure, the icon beside the × copies its title, message and details in one go, details folded or not |
| **Show details** | Shows the details, when it has some; **Hide details** folds them |
| Hover or focus | Holds the notice open |

Most notices close on their own after a while. A notice that waits on you, such as a session that needs you, stays until you act on it or dismiss it. **Dismiss all notifications** in the palette closes every one.

### In the background

The page can also send browser notifications while its tab is in the background. Run **Notify me when this tab is in the background** from the palette and allow it in the browser.

If you asked for alerts in the setup wizard, ahpw keeps the answer and offers the browser's question the first time something worth an alert arrives, rather than asking before there is anything to show.

It notifies only when a session needs you, when an action finishes and when the connection is lost, and only while the tab is hidden or the window has been out of focus for a minute. Click a notification to bring the window back.

If the browser blocked them, it does not ask again: turn them on in the site settings beside the address bar.

### With the tab closed

The host can also send a notification when no ahpw tab is open. Run **Notify me when this tab is closed** from the palette and allow it in the browser. It needs a host that offers push, and a page served over HTTPS or from `localhost`. Click the notification to open the session in ahpw.

By default it notifies about every session of yours. To hear only about the sessions started in this browser, run **Notify me only about sessions started on this device**. To go back, run **Notify me about all my sessions**. To turn it off, run **Stop notifications when this tab is closed**.

A person who holds every grant on the host may also watch the approvals that the host or a plugin waits on, which reach nobody's own devices. Run **Watch approvals: notify my devices when the host or a plugin waits**. It is your setting on the host, so it notifies every device of yours, and the palette shows it only when the host says you may watch. To turn it off, run **Stop watching approvals the host or a plugin waits on**.

When ahpw runs inside ahp-desk, the desk shows the notifications itself, and these commands are not in the palette.

### Confirmations

When ahpw asks you to confirm, such as before a delete, it asks in the app or in a browser dialog. **Confirmations** picks which. **Ask for confirmation in the app** and **Ask for confirmation in the browser** in the palette switch between the two.
