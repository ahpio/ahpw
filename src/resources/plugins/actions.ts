import { translate } from '@softov/scena';
import { hostBridge, ROOT } from '../../bridges/data.js';
import type { Offers } from '../../bridges/offers.js';
import { mayCall, mayDo, type OwnGrants } from '../../bridges/own-grants.js';
import { applyPlugins, callPluginMethod, disablePlugin, enablePlugin, grantPlugin, installPlugin, PLUGINS, reloadPlugin, removePlugin, revokePlugin, specEnabled, updatePlugin, type ListedPlugin, type PluginRow } from '../../bridges/plugins.js';
import { confirm, done, failed, warn } from '../../shell/notify/index.js';
import { RESTART_HOST, type RestartArgs } from '../host/restart.js';
import type { BindingPath } from '@softov/scena/types';
import { INSTALLING, installKey } from './state.js';
import { byPath, versionsInstall } from './versions.js';

/** Whether the host offers the command that turns this plugin the other way, and the reader holds its grant. */
export function mayToggle(offers: Offers, grants: OwnGrants, row: PluginRow): boolean {
  return mayCall(offers, grants, toggleMethod(row));
}

/** The command that turns this plugin the other way. */
export const toggleMethod = (row: PluginRow): string => (specEnabled(row.spec) ? PLUGINS.disable : PLUGINS.enable);

/** Whether the host offers to import a plugin's code again. */
export const mayReload = (offers: Offers): boolean => offers.methods.includes(PLUGINS.reload);

/** Whether the host offers to take a plugin out of its configuration. */
export const mayRemove = (offers: Offers): boolean => offers.methods.includes(PLUGINS.remove);

/** Whether a host answers the plugins its lists hold. */
export const mayList = (offers: Offers): boolean => offers.methods.includes(PLUGINS.available) && offers.methods.includes(PLUGINS.details);

/** The grant every command that changes what a plugin may do, or the code it runs, asks of a caller. */
export const PLUGIN_INSTALL = 'plugin:install';

/**
 * Whether the host offers `method`, the reader holds the grant the host names
 * for it, and the reader holds `plugin:install`, which ahpd asks for granting,
 * revoking, updating and installing a plugin.
 */
export const mayManage = (offers: Offers, grants: OwnGrants, method: string): boolean => mayCall(offers, grants, method) && mayDo(grants, PLUGIN_INSTALL);

/** Whether the host offers to grant a plugin what it asks for, and the reader holds `plugin:install`. */
export const mayGrant = (offers: Offers, grants: OwnGrants): boolean => mayManage(offers, grants, PLUGINS.grant);

/** Whether the host offers to take a grant back from a plugin's entry, and the reader holds `plugin:install`. */
export const mayRevoke = (offers: Offers, grants: OwnGrants): boolean => mayManage(offers, grants, PLUGINS.revoke);

/** Whether a host installs a plugin for this reader. */
export const mayInstall = (offers: Offers): boolean => offers.methods.includes(PLUGINS.install);

/**
 * Whether the host offers to move this plugin to the newest version that fits
 * it, for a reader holding `plugin:install`. A plugin its entry names by a
 * path has no version npm installed, and offers none.
 */
export const mayUpdate = (offers: Offers, grants: OwnGrants, row: PluginRow): boolean => !byPath(row.spec) && mayManage(offers, grants, PLUGINS.update);

/**
 * Whether the host offers to install this plugin at a version its list holds,
 * for a reader holding `plugin:install`. It needs the list entry, from
 * `available`: a plugin no list holds, one named by a path, and one from a
 * `github:` source offer none, since only an npm name takes `@<version>`.
 */
export function mayChangeVersion(offers: Offers, grants: OwnGrants, row: PluginRow, entry: ListedPlugin | undefined): boolean {
  return entry !== undefined && versionsInstall(entry) && !byPath(row.spec)
    && mayManage(offers, grants, PLUGINS.install) && mayCall(offers, grants, PLUGINS.available);
}

/** Whether a reader who could move a plugin's version sees why this one has none: its entry names it by a path. */
export const versionsByPath = (offers: Offers, grants: OwnGrants, row: PluginRow): boolean =>
  byPath(row.spec) && (mayManage(offers, grants, PLUGINS.update) || mayManage(offers, grants, PLUGINS.install));

/** Where the installs that run now are kept: the scena store, read with `INSTALLING`. */
export interface InstallMarks {
  get<T>(path: BindingPath): T | undefined;
  set(path: BindingPath, value: unknown): void;
}

/**
 * Install a listed plugin from its own list, at `version` when one is named,
 * then read the list again. While it runs, `INSTALLING` names it, so the
 * sidebar's row and the plugin's page both show it installing. Asks first.
 * Answers the id of the new row, or nothing when the person said no or the
 * host refused, which is said.
 */
export async function installListed(marks: InstallMarks, host: string, plugin: ListedPlugin, version?: string): Promise<string | undefined> {
  const title = plugin.name ?? plugin.id;
  if (!(await confirm({
    title: version === undefined ? translate('plugins/listed/installTitle', { title }) : translate('plugins/listed/installVersionTitle', { title, version }),
    body: translate('plugins/listed/installBody'),
    confirmLabel: version === undefined ? translate('plugins/listed/install') : translate('plugins/listed/installVersion', { version }),
  }))) return undefined;
  const key = installKey(host, plugin.marketplace, plugin.id);
  const held = (): string[] => marks.get<string[]>(INSTALLING) ?? [];
  marks.set(INSTALLING, [...held().filter((one) => one !== key), key]);
  try {
    const answer = await installPlugin(host, version === undefined ? plugin.source : `${plugin.source}@${version}`, plugin.marketplace);
    await rereadAfterChange(host);
    // An install writes no grants: what the plugin asks for is asked of the person now.
    if (answer.ungranted.length > 0) await grantOne(host, answer.id, title, answer.ungranted);
    return answer.id;
  } catch (error) {
    failed(translate('plugins/listed/installFailed', { title }), error);
    return undefined;
  } finally {
    marks.set(INSTALLING, held().filter((one) => one !== key));
  }
}

/**
 * Takes a plugin out of the configuration once the person says so; `keep`
 * leaves its package installed. Answers whether it went, so the page closes
 * its tab. A refusal is the host's, in its words.
 */
export async function removeOne(host: string, id: string, title: string, keep: boolean): Promise<boolean> {
  if (!(await confirm({
    title: translate('plugins/remove/confirmTitle', { title }),
    body: translate(keep ? 'plugins/remove/confirmKeep' : 'plugins/remove/confirmUninstall'),
    confirmLabel: translate('plugins/remove/button'),
    tone: 'danger',
  }))) return false;
  try {
    await removePlugin(host, id, keep);
    await rereadAfterChange(host);
    return true;
  } catch (error) {
    failed(translate('plugins/remove/failed', { title }), error);
    return false;
  }
}

/** What the host says a command does, as a button's tooltip. */
export const saidOf = (offers: Offers, method: string): string | undefined => offers.described[method];

/**
 * Turns a plugin the other way, then reads the list and the root again, so the
 * row, the page and the restart note show what the host holds now. Asks
 * first; a refusal is the host's, in its words.
 */
export async function togglePlugin(host: string, id: string, row: PluginRow): Promise<void> {
  const on = specEnabled(row.spec);
  const verb = on ? 'disable' : 'enable';
  if (!(await confirm({
    title: translate(`plugins/actions/${verb}Title`, { id }),
    body: translate(`plugins/actions/${verb}Body`),
    confirmLabel: translate(`plugins/actions/${verb}`),
    tone: on ? 'danger' : 'default',
  }))) return;
  try {
    await (on ? disablePlugin(host, id) : enablePlugin(host, id));
    await rereadAfterChange(host);
  } catch (error) {
    failed(translate(on ? 'plugins/actions/disableFailed' : 'plugins/actions/enableFailed', { id }), error);
  }
}

/** Imports a plugin's code again once a person has said yes, then reads the list and the root again. */
export async function reloadOne(host: string, id: string): Promise<void> {
  if (!(await confirm({
    title: translate('plugins/actions/reimportTitle', { id }),
    body: translate('plugins/actions/reimportBody'),
    confirmLabel: translate('plugins/actions/reimport'),
  }))) return;
  let ungranted: string[];
  try {
    ({ ungranted } = await reloadPlugin(host, id));
    await rereadAfterChange(host);
  } catch (error) {
    failed(translate('plugins/actions/reimportFailed', { id }), error);
    return;
  }
  // New code may ask for more than the entry holds.
  if (ungranted.length > 0) await grantOne(host, id, id, ungranted);
}

/**
 * Grants a plugin what its manifest asks for and its entry lacks, once the
 * person has read the list and said yes, then reads the list and the root
 * again. The host gives only grants the caller holds, and refuses the rest in
 * its own words. Answers whether it granted.
 */
export async function grantOne(host: string, id: string, title: string, ungranted: readonly string[]): Promise<boolean> {
  if (!(await confirm({
    title: translate('plugins/grant/confirmTitle', { title }),
    body: translate('plugins/grant/confirmBody', { grants: ungranted.join(', ') }),
    confirmLabel: translate('plugins/grant/allow'),
  }))) return false;
  try {
    await grantPlugin(host, id);
    await rereadAfterChange(host);
    return true;
  } catch (error) {
    failed(translate('plugins/grant/failed', { title }), error);
    return false;
  }
}

/**
 * Says that a change waits for the host's restart, naming what waits, with
 * Restart when the host offers it to this reader. The host holds a port or a
 * URI scheme for the plugin, so it cannot load the change while it runs.
 */
export function sayRestart(host: string, title: string, what: string, restartable: boolean): void {
  warn(title, {
    description: what,
    dismissAuto: false,
    ...(restartable ? { actions: [{ label: translate('host/restart/button'), command: RESTART_HOST, args: { host } satisfies RestartArgs }] } : {}),
  });
}

/**
 * Takes one grant back from a plugin's entry once the person has said yes,
 * then reads the list and the root again. `asked` says the manifest asks for
 * it, so the question says what the plugin stops doing, and the next row
 * brings the grant notice back. A plugin that holds a port keeps the grant
 * until the host restarts, which is said; a refusal is the host's, in its
 * words. Answers whether it was removed.
 */
export async function revokeOne(host: string, id: string, title: string, grant: string, asked: boolean, restartable = false): Promise<boolean> {
  if (!(await confirm({
    title: translate('plugins/revoke/confirmTitle', { grant, title }),
    body: translate(asked ? 'plugins/revoke/confirmAsked' : 'plugins/revoke/confirmBody', { grant, title }),
    confirmLabel: translate('plugins/revoke/button'),
    tone: 'danger',
  }))) return false;
  try {
    const answer = await revokePlugin(host, id, [grant]);
    await rereadAfterChange(host);
    if (answer.restart) sayRestart(host, translate('plugins/revoke/done', { grant, title }), translate('plugins/revoke/restart', { grant, title }), restartable);
    else done(translate('plugins/revoke/done', { grant, title }));
    return true;
  } catch (error) {
    failed(translate('plugins/revoke/failed', { grant, title }), error);
    return false;
  }
}

/**
 * Moves a plugin to the newest version that fits the host, once the person
 * has said yes, then reads the list and the root again. Says the versions it
 * moved from and to, that nothing moved, or that the new version waits for
 * the host's restart; a refusal is the host's, in its words.
 */
export async function updateOne(host: string, id: string, title: string, restartable = false): Promise<boolean> {
  if (!(await confirm({
    title: translate('plugins/versions/updateTitle', { title }),
    body: translate('plugins/versions/updateBody'),
    confirmLabel: translate('plugins/versions/update'),
  }))) return false;
  try {
    const answer = await updatePlugin(host, id);
    await rereadAfterChange(host);
    if (answer.from === undefined && answer.to === undefined) done(translate('plugins/versions/current', { title }));
    else sayMoved(host, title, answer.from, answer.to, answer.restart, restartable);
    return true;
  } catch (error) {
    failed(translate('plugins/versions/updateFailed', { title }), error);
    return false;
  }
}

/**
 * Installs a plugin at `version` from its list entry, up or down, once the
 * person has said yes, then reads the list and the root again. The host keeps
 * its entry, options and grants, and loads the new version. A version that
 * asks for a grant the entry lacks is asked of the person at once, as an
 * install does; a refusal is the host's, in its words.
 */
export async function changeVersion(host: string, id: string, title: string, entry: ListedPlugin, version: string, running: string | undefined, restartable = false): Promise<boolean> {
  if (!(await confirm({
    title: translate('plugins/versions/changeTitle', { title, version }),
    body: running === undefined ? translate('plugins/versions/changeBodyNew', { version }) : translate('plugins/versions/changeBody', { from: running, version }),
    confirmLabel: translate('plugins/versions/changeTo', { version }),
  }))) return false;
  try {
    const answer = await installPlugin(host, `${entry.source}@${version}`, entry.marketplace);
    await rereadAfterChange(host);
    sayMoved(host, title, running, version, answer.restart, restartable);
    if (answer.ungranted.length > 0) await grantOne(host, id, title, answer.ungranted);
    return true;
  } catch (error) {
    failed(translate('plugins/versions/changeFailed', { title, version }), error);
    return false;
  }
}

/** Says a plugin moved from one version to another, or that the new one waits for the host's restart. */
function sayMoved(host: string, title: string, from: string | undefined, to: string | undefined, restart: boolean, restartable: boolean): void {
  const moved = from === undefined
    ? translate('plugins/versions/movedTo', { title, to: to ?? '' })
    : translate('plugins/versions/moved', { title, from, to: to ?? '' });
  if (restart) sayRestart(host, moved, translate('plugins/versions/restart', { title }), restartable);
  else done(moved);
}

/** Calls the method a Button of a plugin's view names; the host sends the row again when the view changes. */
export async function callViewMethod(host: string, id: string, method: string, params: Record<string, unknown>): Promise<void> {
  try {
    await callPluginMethod(host, method, params);
  } catch (error) {
    failed(translate('plugins/actions/viewFailed', { id }), error);
  }
}

/** Matches each host's running plugins to its configuration file, then reads each one again. */
export async function applyAll(hosts: readonly string[]): Promise<void> {
  await Promise.all(hosts.map(async (host) => {
    try {
      await applyPlugins(host);
      await rereadAfterChange(host);
    } catch (error) {
      failed(translate('plugins/actions/applyFailed'), error);
    }
  }));
}

/**
 * Reads the list and the root again after a command changed the
 * configuration. ahpd pushes `x-ahpd/restartNeeded` to a client already
 * watching the root, but the protocol client drops a notification it does not
 * know, so the root's `ahpd.restartNeeded` is read back instead.
 */
export async function rereadAfterChange(host: string): Promise<void> {
  await Promise.all([hostBridge(host).refresh(PLUGINS.channel), hostBridge(host).refresh(ROOT)]);
}
