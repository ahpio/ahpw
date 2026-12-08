import { translate } from '@softov/scena';
import type { Scena } from '@softov/scena/types';
import type { ListedPlugin } from '../../bridges/plugins.js';
import { openPalette } from '../../shell/CommandPalette.js';
import { changeVersion } from './actions.js';
import { runningVersion, versionItems, type VersionWords } from './versions.js';

/** The words a version list is drawn with, in the reader's language. */
const words = (): VersionWords => ({
  running: translate('plugins/versions/running'),
  fits: translate('plugins/versions/fits'),
  notFits: (sdk) => (sdk === undefined ? translate('plugins/versions/notFits') : translate('plugins/versions/notFitsRange', { sdk })),
  deprecated: (why) => translate('plugins/versions/deprecated', { why }),
});

/**
 * Change version: the versions an installed plugin's list holds, newest first
 * and each marked, in the palette, from the page's head and the row's menu.
 * A pick asks, then installs that version.
 */
export function openVersions(scena: Scena, host: string, id: string, title: string, entry: ListedPlugin, row: string | undefined, restartable: boolean): void {
  const running = runningVersion(entry, row);
  openPalette(scena, {
    title: translate('plugins/versions/listTitle', { title }),
    items: versionItems(entry, running, words(), (version) => { void changeVersion(host, id, title, entry, version, running, restartable); }),
  });
}
