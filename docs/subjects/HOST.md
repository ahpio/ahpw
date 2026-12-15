# Host

The host is the AHP server ahpw is connected to, such as ahpd. Its pages show the connection and what the host offers, and edit the host's settings.

## Where it is

There is no activity bar icon. Open the **Manage** gear at the foot of the activity bar:

- **Host** opens the host information page.
- **Settings** opens the settings.

The palette has **Host information**, **Host settings** and **Interface settings**.

## Host information

<Shot id="host-info" alt="The Host page with its connection and offers" />

The **Host** page shows the connection's status. While it is not connected, **Reconnect now** tries again at once. **Settings** opens the settings.

- **Connection**: the status, host, protocol, when it connected, the client, the server's sequence, how many channels it follows, and the last error.
- **Features**: the agents, the default folder, how many sessions are active, and the automations. **Agents** opens the [Agents](AGENTS.md) list. **Automations** shows how many the host has and when one last ran, and opens the [Automations](AUTOMATIONS.md) list. With none, it shows **New automation** when the host lets you create one.
- **Trusted folders**: the folders you trusted in this browser. Your trusted folders are shared with the host whenever you connect. **Forget** drops an answer, and forgetting a yes tells the host at once.
- **Terminals**: each terminal's title, and whether it is running or has exited.

### A newer ahpd

When a newer ahpd is out, ahpw says so once per version when it connects, and the **Server** section shows it, beside **Latest version**. ahpd checks npm every six hours, so the news can be up to six hours late.

- The host's own connection, such as ahpw served by the host, gets **Update**. It checks first: a host that cannot update itself, such as one in a container or a checkout, says why, and one with a turn running offers **Update anyway**. Then it asks, installs the new version, moves the host's plugins to it and restarts the host. ahpw connects again on its own. The palette has **Update ahpd** too.
- Anyone else is shown the command to run on the host, `ahpd update`. See [Upgrade](https://github.com/ahpio/ahpd/blob/main/docs/server/UPGRADE.md) in the ahpd docs.

A host older than ahpd 0.17 says nothing about its version, and ahpw shows nothing.

## Settings

<Shot id="host-settings" alt="The settings with the Host tab open" />

Settings has two tabs.

**Host** edits the settings the host publishes, in groups for the host, the daemon, each plugin and VS Code. The fields come from the host, and can be shown as fields, JSON or sections. **Save** sends what you changed, and **Reset** drops your edits. A host that publishes no settings says so.

**Interface** holds this browser's own settings, which apply as you change them. See [Interface](../use/INTERFACE.md).

### Where settings open

Settings open where you last put them, a **Floating window** at first. **Open in** moves them to a **Floating window**, an **Editor tab**, the **Right sidebar** or the **Bottom panel**. It is on the floating window's title bar, on the settings tab, and in the tab's context menu. Unsaved edits move with them.

The floating window drags by its title bar and resizes from its corner. **Maximize** and **Restore** are on its bar, and so is a double click. **Close** or Escape closes it. It remembers where it was.

When the window shows several hosts, each host has its own pages, titled with the host's name.
