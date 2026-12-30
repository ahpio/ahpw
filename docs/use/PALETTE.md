# Command palette

The palette opens a file on the host, or runs a command, as VS Code's does. The first character in the box picks what it lists. Type to narrow the list, then pick a row.

<Shot id="palette-commands" alt="The command palette with its list of commands" />

## Open it

| Key | |
| --- | --- |
| Ctrl+P | Opens the palette on the files, with the files you opened lately |
| Ctrl+Shift+P | Opens the palette on the commands, with `>` in the box |
| Escape | Goes back from a sub-list, else closes the palette |

A click on **Search** in the title bar opens the palette on its modes. They are **Go to file**, **Show and run commands**, **Search for text**, **New session** and **More**, over the files you opened lately. A click outside the palette closes it.

## What the box starts with

| You type | The palette lists |
| --- | --- |
| A name | The host's files, as [Files](#files) says |
| `>` | The commands and the host's terminals |
| `:42` | **Go to line 42** of the file in the active tab |
| `@` | No symbols: ahpw has no symbol search yet |
| `%` | No text search: ahpw does not search the text of files yet |
| `?` | Each of these, to pick one |

Remove the `>` to go back to the files. Some commands open a sub-list, such as **Change language…** and **Change theme…**. The search in a sub-list ignores accents, so "portugues" finds "Português".

## Terminals

With `>`, the palette lists the host's terminals under **Terminals**, each by its title, with who holds it on the second line. Pick one to open it in the bottom panel. See [Terminals and log](../subjects/TERMINALS.md).

## Files

With an empty box, the palette lists the files you opened lately, newest first, or nothing before you open one. This browser keeps 30 of them for each host. Type to search the host's files. Pick a file to open it in a tab.

| You type | The palette lists |
| --- | --- |
| `main` | The files and folders whose name or path holds "main", the recent ones first |
| `main.ts:42` | The same, and the file you pick opens at line 42 |
| `src/` | The entries of `src` in the folder it searches |
| `/home/me/notes.md` | That file first, so Enter opens it |

Pick a folder to walk into it: its path goes into the box and the list shows what it holds.

The folder it searches is the focused session's folder. With no session, it is the folder of the row selected in the [explorer](../subjects/FOLDERS.md), or the folder that holds the selected file. With neither, the palette asks for a path such as `/home/me/`.

A word with no `/` asks the host's own file search when a session is focused, as `@` in the session's box does. A host with no file search, or no session, gets a walk of the folder: four levels and 400 entries at most, leaving out `node_modules`, `.git` and other folders of packages and caches. The walk is made once while the palette is open, and each key filters it.

The file opens on the host of the folder it searched. A path typed with no session and no selected row opens on the window's host.

## Commands

Commands that belong to a feature the host does not serve are left out of the list.

### View

| Command | Key |
| --- | --- |
| **Toggle left sidebar** | Ctrl+B |
| **Toggle right sidebar** | Ctrl+Alt+B |
| **Toggle activity bar** | |
| **Toggle status bar** | |
| **Toggle title bar** | |
| **Toggle panel** | Ctrl+J, Ctrl+` |
| **Show log** | |
| **Clear log** | While the log tab shows |
| **Change language…** | |
| **Change theme…** | |
| **Customize layout** | |
| **Customize layout: Default** | Ctrl+K D |
| **Customize layout: Focus** | Ctrl+K F |
| **Customize layout: Zen** | Ctrl+K Z |
| **Customize layout: Wide** | Ctrl+K W |
| **Customize layout: Split view** | Ctrl+K S |

See [Window](WINDOW.md) for what each layout mode shows.

### Notifications

| Command | |
| --- | --- |
| **Notify me when this tab is in the background** | Asks the browser to allow background notifications |
| **Notify me when this tab is closed** | Asks the host to notify this browser with no tab open |
| **Stop notifications when this tab is closed** | Removes this browser from the host |
| **Notify me only about sessions started on this device** or **Notify me about all my sessions** | Switches which sessions notify this browser; the title names the other choice |
| **Watch approvals: notify my devices when the host or a plugin waits** or **Stop watching approvals the host or a plugin waits on** | Switches whether your devices hear the approvals the host and its plugins wait on; shown only to a person the host lets watch |
| **Ask for confirmation in the app** or **Ask for confirmation in the browser** | Switches where questions are asked; the title names the other choice |
| **Dismiss all notifications** | |

See [Interface](INTERFACE.md).

### Host and interface

| Command | |
| --- | --- |
| **Host information** | See [Host](../subjects/HOST.md) |
| **Host settings** | |
| **Interface settings** | See [Interface](INTERFACE.md) |

### Sessions, terminals and files

| Command | Key |
| --- | --- |
| **Show sessions** | |
| **New session** | Ctrl+N, Alt+N |
| **New terminal** | |
| **Show the explorer** | |
| **New file** | |

The browser keeps Ctrl+N for a new window, so Alt+N is there too. With every host shown, **New terminal** first asks which host. **New file** opens a tab that is not on the host until its first save, as [Files](../subjects/FILES.md#a-new-file) says.

### Host features

| Command | |
| --- | --- |
| **Show agents**, **New agent** | [Agents](../subjects/AGENTS.md) |
| **Show approvals** | [Approvals](INTERFACE.md#approvals), only while the host lets you answer them |
| **Show automations**, **New automation** | [Automations](../subjects/AUTOMATIONS.md) |
| **Show bots**, **New bot** | [Bots](../subjects/BOTS.md) |
| **Show computers**, **New computer** | [Computers](../subjects/COMPUTERS.md) |
| **Show connectors**, **New connector** | [Connectors](../subjects/CONNECTORS.md) |
| **Show plugins** | [Plugins](../subjects/PLUGINS.md) |
| **Show policies**, **New policy** | [Policies](../subjects/POLICIES.md) |
| **Show users**, **New user**, **New role** | [Users and roles](../subjects/USERS.md) |
| **Open your profile** | [Profile and keys](../subjects/PROFILE.md), when you signed in as a person |
| **Show teams**, **New team**, **New project** | [Teams and projects](../subjects/TEAMS.md) |
| **Show usage** | [Usage](../subjects/USAGE.md) |
