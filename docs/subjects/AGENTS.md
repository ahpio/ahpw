# Agents

An agent is what runs a session: a provider the host serves, such as a coding agent. This page lists the host's agents, shows what each can do, and lets you add and set up agents when the host supports it.

## Where it is

Agents has the 🤖 icon at the bottom of the activity bar. It is always there. The sidebar lists the agents; an agent opens as a page in the main area.

From the [Command palette](../use/PALETTE.md): **Show agents**, and **New agent** when the host lets you add agents.

<Shot id="agents-list" alt="The agents list in the sidebar" />

## The list

The list joins two things the host says: the agents it serves now, and the agent records it keeps (on ahpd). So an agent can be:

| Status | |
|---|---|
| **configured** | It has a record and the host serves it. |
| **standalone** | The host serves it, with no record behind it. |
| **standby** | It has a record the host does not serve: its engine is not loaded, or its settings do not fit the engine. |

Each row shows the agent's icon and name, then a line with its status, owner, why it is on standby, how many models and sessions it has, and **needs sign-in** when it does. The description comes last. With several hosts, the row also names the host.

Type in **Filter agents** to narrow the list. A host with no agents shows "This host doesn't offer any agents."

Right-click a row for **Open** and **New session**. **New session** shows only for an agent the host serves, and starts a session with it in [Sessions](SESSIONS.md).

## The page

The head shows the status, **Needs sign-in** when the agent asks for it, and a **New session** button. A standby agent shows why it is not served. **Install** and **Log in** show in the head, or on that notice when the page shows one, as [Install and sign in](#install-and-sign-in) says. A host that sends the agent's sign-in state ends the head with a **⋯** menu, as [One sign-in action at a time](#one-sign-in-action-at-a-time) says.

An agent with a record has two tabs, **Overview** and **Settings**. An agent with no record shows only the overview.

<Shot id="agents-page" alt="An agent page on its Overview tab" />

### Overview

The facts name the provider, engine, owner and plugin, the state (**Ready**, **Invalid** or **Unavailable**, with the last health check), the models, the sessions, and what it can do, such as "Multiple chats per session, with forks" or "One chat in one folder per session".

| Section | |
|---|---|
| **Models** | Each model's name, id and limits. A model can be marked "Turned off by a policy" or "Not set up". An agent that lists no models picks its own. |
| **Customizations** | The plugins, folders and MCP servers the agent loads, as a tree. Click one to see it, with **Copy the name**, **Copy the description** and **Open file**; a Markdown file is shown in place. |
| **Sign-in** | The resources it asks you to sign in to, with their scopes, and whether each is required or optional. |

### Settings

The top line says when the agent was last checked, or "Not checked yet". **Check** asks the host to check it now.

Below is the agent's form, drawn from what its engine takes. **Save** sends it, **Reset** goes back to what the host holds. A secret the host keeps is tagged **Saved**, and the json and yaml views show it as the name the vault keeps it under, never its value. Type a new value to replace it, and leave it empty to keep it. **Remove** deletes the record after you confirm: the host stops serving the agent and forgets its secrets, and you cannot undo it.

## Install and sign in

On ahpd 0.17 or later, an agent can install its program and sign in from its page, on a computer or a phone. Both need `config:change` on the host, and show only to a person who holds it.

| Button | When it shows | What it does |
|---|---|---|
| **Install** | The agent's program is not installed on the host, and the agent ships an install line. The notice says "This agent's program isn't installed on this host". | Runs the vendor's install line on the host, then checks the agent again. |
| **Log in** | The agent's program is found, and its row names a sign-in, such as Antigravity. | Runs the program's sign-in on the host, as the daemon's user, so every session of the agent that uses no login connector is signed in. |

Each button asks the host's question first, and is off while it runs. They are the first rows of the agent's menu in the list, and the page's **⋯** menu leaves them to its buttons. **Remove** stays in **Settings**.

### One sign-in action at a time

A host that says where an agent's sign-in is shows one sign-in action on the agent's page, beside its state:

| Sign-in | The page shows |
|---|---|
| Needs a sign-in, or not checked yet | **Log in** |
| Signed in, but the account waits on a verification | **Open verification page** |
| Ready | No sign-in action |

Once the agent is signed in, **Sign in again** is in the agent's menu, in its last group. The menu is the page head's **⋯**, and the list row's right-click. It runs the same sign-in as **Log in**. A host that does not say where the sign-in is shows **Log in** and **Open verification page** in the head as before, with no **⋯** menu.

**Sign out** sits beside **Sign in again** in both menus while the agent's program supports logout and the agent is signed in, ready or waiting on a verification. It needs `config:change`, asks the host's question first, and the agent's page shows **Log in** after it.

The page's **⋯** menu holds the operations the head used to draw as buttons, such as **Pause**, **Disable** and **Check**, so each is drawn once. **Remove** stays in **Settings**.

**Open verification page** asks the host for the page where the account is verified, with no question first, and opens it in a new tab of your browser. ahpw opens only an `https:` page and keeps it nowhere; the page's log shows its address without the query. If the account is already verified, a notification says so. If the host names no page, a notification says there is none to open.

A chat whose turn stops because the account waits on a verification ends with the host's message and **Open verification page**, which opens the same page the same way.

When a sign-in ends well, the page shows the agent's models, state and alerts as the host reads them again, with no reload.

While an install or a sign-in runs, a notification says what it is doing, with the last line the program wrote. **Open terminal** opens the terminal it runs in, which only you can see. When it ends, the notification says how, and goes by itself a moment later. A failed install folds what it wrote under **Show details**.

While the agent signs in, its page shows a box under the head:

1. **Open sign-in page** opens the provider's page in a new tab of your browser. ahpw asks first the first time it opens that site, as for any link.
2. Sign in on that page. It shows a code, or lands on a page whose address holds it.
3. Paste the code, or the whole address, in **Code or address**, and press **Send code**.

The field is a password field. ahpw sends the code to the host once and empties the field, and never keeps or logs it. If the host refuses the code, the box says why. If the sign-in fails, the box keeps **Open terminal**, so you can read what the program wrote.

## Add an agent

**New agent** (the + on the section header) opens a form. It shows only while the host serves engines, which ahpd does.

| Field | |
|---|---|
| **Engine** | What runs the agent. Type in **Search engines** to find one. |
| **Start from** | One of the engine's templates, or **Blank**. |
| **Name** | Its name. |
| **Id** | Lowercase letters, digits and dashes. It follows the name until you type one. It cannot change later. |
| **Owner** | **Me**, **The host**, or a team or user you may name. |
| **Description** | Shown under the name in the list. |
| **Model** | Leave empty and the agent picks its own. |

Below come the engine's own settings. **Create** makes the agent and opens its page.

If the host lists no engines, the form says "This host doesn't list any engines." If you may not add one, it says "You don't have permission to add agents on this host."
