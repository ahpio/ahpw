import { translate } from '@softov/scena';
import type { Scena } from '@softov/scena/types';
import type { SessionSummary } from '@microsoft/agent-host-protocol';
import { ahpPaths, hostBridge, summaryPath } from '../../bridges/data.js';
import { folderLabel } from '../../bridges/words.js';
import { failed } from '../../shell/notify/index.js';
import { markStale } from '../folders/actions.js';
import { askName } from '../folders/ask.js';
import { folderUriOf, nameProblem } from '../folders/menu.js';
import { askFolder } from '../folders/pick.js';
import { childUri } from '../folders/roots.js';
import { focused } from './untitled.js';

/** The path the folder picker starts at: the focused session's folder on this host, else the host's default folder. */
function startOf(scena: Scena, host: string): { start: string; home: string | null } {
  const home = scena.store.get<string | null>(ahpPaths(host).defaultDirectory) ?? null;
  const homePath = home === null ? null : folderLabel(home).replace(/\/+$/, '');
  const session = focused(scena);
  const folder = session?.host === host
    ? scena.store.get<SessionSummary | undefined>(summaryPath(host, session.resource))?.workingDirectories?.[0]
    : undefined;
  const from = folder === undefined ? homePath : folderLabel(folder).replace(/\/+$/, '');
  return { start: from === null ? '/' : `${from}/`, home: homePath };
}

/**
 * The first save: asks a folder on the host, then a name, and writes the text
 * there with `createOnly`, so it never writes over a file. Answers the new
 * file's URI, or null when the person turned a question down or the host
 * refused the write, which a toast says.
 */
export async function saveUntitled(scena: Scena, host: string, text: string): Promise<string | null> {
  const path = await askFolder({ host, title: translate('files/untitled/where'), confirmLabel: translate('files/untitled/here'), ...startOf(scena, host) });
  const folder = path === null ? null : folderUriOf(path);
  if (folder === null) return null;
  const name = await askName({ title: translate('files/untitled/askName'), confirmLabel: translate('files/save'), check: nameProblem });
  if (name === null) return null;
  const uri = childUri(folder, name);
  try {
    await hostBridge(host).writeResource(uri, text, 'utf-8', true);
  } catch (error) {
    failed(translate('files/untitled/notSaved', { name }), error);
    return null;
  }
  markStale(scena, host, folder);
  return uri;
}
