import { hostKey } from '../../lib/storage-keys.js';

/** A file opened in a tab, and its host. */
export interface RecentFile {
  host: string;
  uri: string;
}

/** How many recent files are kept. */
export const MAX_RECENT = 30;

/** The browser key of the recent files, beside the tabs it keeps. */
const key = (): string => hostKey('ahpw.recentFiles');

/** The files opened lately, newest first; none when nothing is kept or the storage cannot be read. */
export function recentFiles(): RecentFile[] {
  try {
    const raw = globalThis.localStorage?.getItem(key());
    const parsed: unknown = raw === null || raw === undefined ? [] : JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((one): one is RecentFile => typeof one?.host === 'string' && typeof one?.uri === 'string')
      : [];
  } catch {
    return [];
  }
}

/** Puts a file first in the recent files; a file opened again moves up rather than showing twice. */
export function recordRecentFile(file: RecentFile): void {
  const kept = [file, ...recentFiles().filter((one) => one.host !== file.host || one.uri !== file.uri)].slice(0, MAX_RECENT);
  try {
    globalThis.localStorage?.setItem(key(), JSON.stringify(kept));
  } catch {
    // Storage refused: the list lasts as it was.
  }
}
