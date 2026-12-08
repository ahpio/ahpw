# Plugins

Plugins lists the plugins a host is configured with, whether each one loaded, and what each provides. You can turn a plugin on or off, import it again, and set its options. This is ahpd's plugin list; another host shows it only if it serves the same channel.

## Where it is

Plugins has the 🔣 icon in the activity bar. It shows while a host lists its plugins to you, which takes the `plugin:list` grant on ahpd. The sidebar lists the plugins; a plugin opens as a page in the main area.

From the [Command palette](../use/PALETTE.md): **Show plugins**.

<Shot id="plugins-list" alt="The plugins list in the sidebar, grouped by state" />

## The list

Each row shows the plugin's icon and title, then its id, version and categories, and what is wrong with it, if anything. A red dot marks a plugin that did not load or has errors. With several hosts, the row also names the host. Type in **Filter plugins** to narrow the list.

The buttons on the section header:

| Button | |
|---|---|
| **Reload** | Reads the list again. |
| **Apply configuration** | Matches each host's running plugins to its configuration file. Shown when the host offers it. |
| **Group** | **By state** or **By category**. |
| **Hosts** | Picks which hosts to show, when there are several. |

A plugin is **Error**, **Missing**, **Incompatible**, **Unconfigured**, **Ready** or **Disabled**. A Ready plugin that asks for a grant its entry does not give is **Waiting for a grant**. It is listed just before Ready, with a line that names what it asks for. Its categories are **Agent**, **Channel**, **Connector**, **Storage**, **Tool** and **Other**; grouped by category, a plugin shows under each category it names.

A row whose plugin list holds a newer version that loads on the host says so after its version, as "0.10.2 available".

Right-click a row for **Open**, **Enable** or **Disable**, **Reimport**, **Update** and **Change version**. Each shows when the host offers it and you hold its grant.

When the host holds a change it applies only at its next start, the list says "Restart the host to apply your last change."

## The page

The head shows the state, with **Update**, **Change version**, **Reimport** and **Enable** or **Disable**. A change that waits for a restart is shown at the top.

A plugin that asks for grants its entry does not give shows a notice under the head, with **Allow**. It reads such as "Webhook asks for: Sessions: create". Allow asks first, then writes those grants into its entry, and the notice goes.

### Versions

**Update** moves the plugin to the newest version that loads on the host, and **Change version** lists the versions its plugin list holds, newest first. Each version says whether it is running, fits the host and is deprecated. A version that does not fit names the `@ahpd/sdk` range it needs. Pick one to install it, up or down; the running one and one that does not fit cannot be picked. An **Incompatible** plugin, built for another sdk, has Update as its main button.

Both ask first, keep the plugin's options and grants, and say the versions it moved from and to. A plugin that holds a port or a URI scheme runs the new version once the host restarts, and the notice offers **Restart**.

A plugin its entry names by a path offers neither. The head says why: npm did not install it, so you change its files there. A plugin from a `github:` source, or one no plugin list holds, offers Update only.

### Permissions

The Features tab lists the grants the plugin asks for, marking the ones its entry does not give yet, and the grants its entry gives. Each given grant has a remove button beside it. It asks first, then takes the grant out of the entry. When the plugin asks for that grant, the question says it stops what it does with it. A grant the plugin asks for brings the notice back. A plugin that holds a port keeps it until the host restarts, and the notice offers **Restart**.

Allow, Remove, Update and Change version show only to a person who holds `plugin:install` on ahpd. The page has two tabs, **Overview** and **Options**.

<Shot id="plugins-page" alt="A plugin page on its Overview tab" />

### Overview

The plugin's description, and what is wrong with it if anything, come first. A plugin that shows its own state, such as the Dev Tunnel plugin with its tunnel address and relay, draws it next; a button there asks the plugin to act, and a refusal says why. The facts list its **Id**, **State**, **Version**, whether it is **Running**, and its **Module**, **Path** and **URL**, with the links its manifest gives. Its categories follow.

| Section | |
|---|---|
| **Alerts** | The plugin's errors, warnings, infos and notices. |
| **Provides** | What it provides: **Agents**, **Adapters**, **Channels**, **Commands**, **Resource schemes**, **Tools** and **Trigger types**. An agent opens its page in [Agents](AGENTS.md), an adapter opens [Connectors](CONNECTORS.md). A plugin that has not loaded, or whose manifest names nothing, says so. |
| **As configured** | Its entry in the host's configuration, as JSON. Folded at first. |

### Options

The plugin's options, as a form drawn from what the plugin takes. A secret option reads `<set>` and is sent only once you type a new value. **Save** sends the changed options one at a time, and the host checks each one; if it refuses one, the form keeps your edits and says why. **Reset** goes back to what the host holds.

The host applies saved options at its next start. A plugin that is off, or did not load, has no options here.
