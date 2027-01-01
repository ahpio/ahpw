/**
 * Making a record in a plugin list: one choice for each operation on the
 * list as a whole that a host offers and the reader may run. The palette's
 * New command and an application's New button both run these.
 */

import type { Scena } from '@softov/scena/types';
import { openPalette } from '../../shell/CommandPalette.js';
import { ahpPaths, channelPath } from '../../bridges/data.js';
import { hostNameOf } from '../../bridges/hosts.js';
import type { Offers } from '../../bridges/offers.js';
import type { Operation } from '../../bridges/operations-state.js';
import { ownGrantsOf, runnableBy } from '../../bridges/own-grants.js';
import { listChoices, runOperation, type OperationPlace } from '../operations/run.js';
import { listScopeOperations, type PluginListState } from './lists.js';

/** One way to make a record: the operation and where it runs. */
export interface CreateChoice {
  place: OperationPlace;
  operation: Operation;
  hostName?: string;
}

/**
 * The create choices on each of `hosts`, for the list `scheme` whose state is followed at `channelUri`
 * (which may carry a query). The operation runs on the list as a whole, `${scheme}://`.
 */
export function createChoices(scena: Scena, scheme: string, channelUri: string, hosts: readonly string[], multi: boolean): CreateChoice[] {
  const base = `${scheme}://`;
  return hosts.flatMap((host) => {
    const list = scena.store.get<Offers>(ahpPaths(host).offers)?.listChannels?.[scheme];
    const state = scena.store.get<PluginListState>(channelPath(host, channelUri));
    return runnableBy(listScopeOperations(list, state), ownGrantsOf(scena, host)).map((operation) => ({
      place: { host, channel: base, opens: 'ahp.openListRecord' },
      operation,
      ...(multi ? { hostName: hostNameOf(scena.store, host) } : {}),
    }));
  });
}

/** Run the only choice, or open the palette to pick among several; nothing when there is none. */
export function startCreate(scena: Scena, title: string, choices: readonly CreateChoice[]): void {
  const [only] = choices;
  if (only === undefined) return;
  if (choices.length === 1) {
    void runOperation(scena, only.place, only.operation);
    return;
  }
  openPalette(scena, listChoices(scena, `Create ${title}`, choices));
}
