import type { PickerAction } from '@softov/scena/types';
import { sourceOfSpec, type ListedPlugin, type ListedVersion, type PluginSpec } from '../../bridges/plugins.js';

/**
 * Whether an entry names its plugin by a path, which npm did not install, so
 * the host has no version to move it to. The same test ahpd's
 * `isPackageName` makes: no scheme, not absolute, no leading `.`; with `~`
 * and a drive letter, which a person writes for a path too.
 */
export function byPath(spec: PluginSpec): boolean {
  const source = sourceOfSpec(spec);
  return source.startsWith('.') || source.startsWith('/') || source.startsWith('~') || source.startsWith('file:') || /^[A-Za-z]:[\\/]/.test(source);
}

/** Whether a listed plugin installs at a version a person names: an npm source takes `<name>@<version>`, and a `github:` one does not. */
export const versionsInstall = (plugin: ListedPlugin): boolean => !plugin.source.startsWith('github:');

/**
 * The list entry an installed plugin's versions come from: the one its host
 * installed it from, else one that lists it while it came from no list.
 * Nothing when no list holds it.
 */
export function versionsEntry(plugins: readonly ListedPlugin[], id: string): ListedPlugin | undefined {
  const mine = plugins.filter((one) => one.installed?.id === id);
  return mine.find((one) => one.installed?.marketplace === one.marketplace) ?? mine.find((one) => one.installed?.marketplace === undefined);
}

/** The version an installed plugin runs, as its list entry or its row says it. */
export const runningVersion = (entry: ListedPlugin, row?: string): string | undefined => entry.installed?.version ?? row;

/**
 * The newest version the list holds above the running one that loads on this
 * host and is not deprecated, which Update moves to. The list is newest
 * first, so a version above the running one is newer. Nothing when the list
 * does not hold the running version, or no newer one fits.
 */
export function newerFitting(entry: ListedPlugin, running = runningVersion(entry)): string | undefined {
  const at = entry.versions.findIndex((one) => one.version === running);
  if (at <= 0) return undefined;
  return entry.versions.slice(0, at).find((one) => one.fits === true && one.deprecated === undefined)?.version;
}

/** The words a version list is made with. */
export interface VersionWords {
  running: string;
  fits: string;
  /** A version that does not load on this host, with the `@ahpd/sdk` range it needs when it names one. */
  notFits: (sdk: string | undefined) => string;
  deprecated: (why: string) => string;
}

/** What a version is marked with in the list: running, whether it fits, deprecated. */
export function versionMarks(version: ListedVersion, running: string | undefined, words: VersionWords): string[] {
  return [
    ...(version.version === running ? [words.running] : []),
    ...(version.fits === true ? [words.fits] : version.fits === false ? [words.notFits(version.sdk)] : []),
    ...(version.deprecated === undefined ? [] : [words.deprecated(version.deprecated)]),
  ];
}

/**
 * The versions a list holds, newest first, each marked running, fitting or
 * not, and deprecated. The running one and one that does not fit are shown
 * and cannot be picked: the first changes nothing, and the host refuses the
 * second.
 */
export function versionItems(entry: ListedPlugin, running: string | undefined, words: VersionWords, pick: (version: string) => void): PickerAction[] {
  return entry.versions.map((version) => {
    const marks = versionMarks(version, running, words);
    return {
      title: version.version,
      ...(marks.length === 0 ? {} : { description: marks.join(' \u{00B7} ') }),
      active: version.version === running,
      disabled: version.version === running || version.fits === false,
      onSelect: (picker) => { picker.closeMenu(); pick(version.version); },
    };
  });
}
