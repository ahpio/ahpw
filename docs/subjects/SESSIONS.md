# Sessions

A session is one agent working in one folder on the host. You start it with a message, follow its answer as it works, and send it more.

## Where it is

The **Sessions** icon at the top of the activity bar opens the session list in the left sidebar. A session opens as a tab in the main area, and its own facts are a click away, on the line under its title.

<Shot id="sessions-list" alt="The session list in the left sidebar" />

## The list

Each row shows a dot for the state, the title, when it last changed, the agent and the folder, and how many lines and files it changed. A running session shows what it is doing on a line of its own. An unread session has a bold title.

| Dot | |
| --- | --- |
| Needs you | It waits on an answer from you |
| Running | It is working |
| Failed | Its last turn ended with an error |
| Idle | It is done for now |
| Unread | It finished since you last opened it |
| Archived | It is archived |

Pinned sessions sit at the top under **Pinned**, the rest under **Other sessions**.

Rest the pointer on a row for its card: the title, what runs it and when it started and last changed, then its workspace, the worktree it works in when that is not the workspace itself, its branch, what it changed, its subagents and its pull requests.

The buttons on the list header:

| Button | |
| --- | --- |
| **New session** | Opens a new session tab |
| **Reload** | Reads the list again |
| **Show sessions** | **All**, **Unread**, **Read** or **Running** |
| **Show archived** | Shows archived sessions too; **Hide archived** hides them again |
| **Group sessions** | Groups by **Folder**, **Status**, **Agent**, **Day** or **Week**, or **No groups**, with a second grouping under **Then by** |
| **Sort sessions** | Sorts by **Last changed**, **Created** or **Name**, newest or oldest first, with **Waiting on you first** |

The browser keeps the grouping and the sort. Type in **Filter sessions** to narrow the list. With every host shown, rows also name their host, and you can group by **Host**.

Right-click a row for its menu:

| Action | |
| --- | --- |
| **Open** | Opens the session |
| **Pin** | Keeps it at the top; **Unpin** undoes it |
| **Rename** | Asks for a new title |
| **Mark as read** | Or **Mark as unread** |
| **Archive** | Hides it from the list; **Unarchive** brings it back |
| **Copy link** | Copies a link to the session |
| **Delete** | Deletes the session and its history, after you confirm |

## A new session

**New session** opens a tab with a box that reads "What should it do?". Open it from the list header, the start page, the palette, `/new` in a chat, or Ctrl+N or Alt+N.

<Shot id="sessions-new" alt="A new session tab with the folder and agent pills and the message box" />

Above the box, two pills pick where and who:

| Pill | |
| --- | --- |
| Folder | Pick a recent folder, or **Open folder…** to browse the host's folders |
| **Agent** | Pick the agent; `/agent` in the box does the same |

Under the box, pills show the host's settings for the agent, and the model. **Hide options** hides the pills; **Show options** shows them again.

Press Enter or **Start** to start the session with the message. Shift+Enter breaks the line. With an empty box the button reads **Create** and makes the session without a message. If the folder is new to the host, ahpw asks you to trust it first. Leaving the tab with a message not sent asks first.

## A session

The session page shows the title, a badge for the state, and the turns one under another. Opening a session marks it read. The page follows the newest turn unless you scroll up. **Load older turns** reads earlier ones.

Each turn shows your message, any files you added, the answer, and a line of facts: **Copy the reply**, the time, how long it took, tokens in and out, the model, and the tool calls. A turn that was stopped or ended with an error says so.

The header has tools for the session:

| Tool | |
| --- | --- |
| Changes | How many files changed, and the lines added and removed; opens [Changes](CHANGES.md) in the right sidebar |
| Terminals | How many terminals it has; opens the one it has, or the session's facts, where they are listed |
| Subagents | How many it started, and how many still run; its menu opens the view or one subagent's chat. See [Subagents](#subagents) |
| Canvases | A menu of the chat's canvases; see [Canvases](#canvases) |
| Chats | Switches between the session's chats, when it has more than one |
| **Display** | Picks the view (formatted, raw or JSON), which steps to show, and **Hide calls** |

### Canvases

An agent can make a canvas, a web page that an extension on the host serves. The canvases button counts the chat's canvases, and its menu lists each with its title and status. Pick one to open it as a tab in the main area, or to show it again. **Canvas** in the [interface settings](../use/INTERFACE.md#settings) opens it on the right instead, or asks each time.

With **Open canvases automatically** on, a canvas opens as soon as the agent adds it to the chat you are looking at. A canvas you close stays closed until you pick it again. When its extension stops, the canvas stays in the menu and its tab says it is not available, then loads again when the extension is back. The tab closes when the canvas leaves the chat.

The extension serves the page on the host's own machine, at `127.0.0.1`, so only a browser on that machine can load it. Chrome may ask to let the page reach devices on your local network first.

### Subagents

An agent can hand work to a subagent, which works in a chat of its own. The subagents button counts them and says how many still run. Its menu opens with **Open agent activity**, which shows the **Subagents** view in the right sidebar; under that, one row a subagent, each with a dot in the colour of its state.

The view lists the same subagents. Each row is the subagent's name over a line that reads like the line under a session's title: its state, how long it has run, what it is doing and what it changed. Everything on that line comes from what the session already holds, so a list of ten subagents costs nothing. Click a name for the rest - the step it is on now, its turns, its working time and its tokens - which is read from that subagent's chat while the row is open.

Two buttons end a row. **Show this subagent** shows its chat on the session's page, in place of the chat you were reading; a subagent whose chat belongs to another session opens that session instead. **Open beside the session** gives it a page of its own, in the main area when the session is in the sidebar and in the sidebar when it is in the main area, so the two are read side by side. That page is named after the subagent, keeps its own chat, and leaves the session's page on the chat it was reading.

A page opened beside the session never swaps what it shows, so the two stay side by side: the back arrow on it opens the session's own page, and a subagent picked from its menu opens as a page of its own. Each chat opens where the fewest of the session's chats are already, so the first lands beside the session and the second across from it; beyond two they are tabs, which **Open to the right** on a tab's own menu splits.

A subagent whose chat belongs to another session, as one restarted from a session that ended does, says **in another session** on its line. It opens as that session rather than beside this one.

A session's row in the list counts its subagents too, on the card that shows while the pointer rests on it. The card reads what the window holds already and asks the host nothing, so it counts the subagents of a session whose page is open; a session nothing has opened says only what its summary carries.

Tool calls that wait on you show **Approve** and **Deny**, or **Accept result** and **Reject**. A question from the agent shows its choices, with **Back**, **Next**, **Answer** and **Decline**.

## The composer

Type in the box at the bottom and press Enter to send. Shift+Enter breaks the line.

While the session is running:

| Key | |
| --- | --- |
| Enter | **Queue**: sends the message after this turn |
| Alt+Enter | **Steer**: sends it into the turn that is running |
| Escape | Stops the turn |

Queued messages show above the box, each with **Remove**.

<Shot id="sessions-composer" alt="The composer with a queued message, while the session runs" />

In the box:

| Type | |
| --- | --- |
| `/` | Lists commands: `/model`, `/attach`, `/stop`, `/new`, one per setting you can change, and the host's own commands |
| `@` | Lists the host's files to refer to |

`/model` lists the agent's models by name, the agent's own default first. On an agent that serves many, type `=` and part of a name or id to narrow the list, such as `/model=opus`.

The **+** button is **Add context**:

| Item | |
| --- | --- |
| **Files and folders** | A file on the host's machine |
| **Upload** | A file from this computer, up to 5 MB each |
| **Image from clipboard** | Needs a page on https or localhost |
| **Sessions** | Another session's chat |
| **Commands** | The `/` list |

The menu also lists the files this session changed. You can drop a file from the explorer or from your computer onto the box, or paste one. Hold Shift while you drop a host file to also write its `@` path.

The box keeps your draft on the host. Under it, the model pill and the setting pills show what the next turn uses, with the model's context window until a turn fills it.

How full the window is belongs to the session, not to the box: the ring on the line under the session's title shows it, and its tooltip is the count, as `24k / 600k`. Click that line to open the session's info, where what fills the window and the plan usage are read in full, over the turns. **Usage** in the header's menu shows the same two over the page, titled with the session's name.

## Details

Click the line under a session's title for its facts, in place of the turns; click it again for the turns. It shows the agent, with its own icon and a click that opens its page, then the model, the session and chat ids, the folder, the project, and when it started and last changed. Then what it can use, its clients, its terminals, and its figures: turns, working time, tokens and steps, with the context window and the plan usage in full. Click the folder to show it in the explorer, and **New terminal** to start one in it. What it changed is on the header's own button, which opens [Changes](CHANGES.md).

## Notifications

ahpw tells you when a session needs you, failed or finished, unless you are watching it. Each notice has **Open**. A session that needs you keeps its notice until you answer. See [Interface](../use/INTERFACE.md) for notices in the background.
