import { combineDisposables } from '@softov/scena';
import type { Disposable, Scena } from '@softov/scena/types';
import { ahpPaths, channelPath, hostBridge } from './data.js';
import { onEachHost } from './hosts.js';
import type { Offers } from './offers.js';

/** The host's channels channel: one revision, which moves when what the host offers moves. */
export const CHANNELS = { scheme: 'x-ahpd-channels', channel: 'x-ahpd-channels://' } as const;

/** The channels channel's state. */
export interface ChannelsRevision {
  revision: number;
}

/** Each `x-ahpd-channels/changed` carries the new revision. */
export function channelsRevisionReducer(state: ChannelsRevision | undefined, action: { type: string; revision?: unknown }): ChannelsRevision | undefined {
  if (action.type !== `${CHANNELS.scheme}/changed`) return state;
  return typeof action.revision === 'number' ? { revision: action.revision } : state;
}

/**
 * Follow each host's channels channel and read the host's offers again when its
 * revision moves: a collection made or archived by another client, or an agent,
 * shows at once. A host that serves no such channel is read as before, when it
 * connects and after this page's own changes.
 */
export function registerChannelsWatch(scena: Scena): Disposable {
  return onEachHost(scena, (host) => {
    let stop: (() => void) | undefined;
    let seen: number | undefined;
    const check = (): void => {
      const serving = scena.store.get<Offers>(ahpPaths(host).offers)?.channels.includes(CHANNELS.scheme) === true;
      if (serving && stop === undefined) stop = hostBridge(host).follow(CHANNELS.channel, channelsRevisionReducer as never);
      if (!serving && stop !== undefined) {
        stop();
        stop = undefined;
        seen = undefined;
      }
    };
    const moved = (): void => {
      const revision = scena.store.get<ChannelsRevision>(channelPath(host, CHANNELS.channel))?.revision;
      if (revision === undefined) return;
      const first = seen === undefined;
      const changed = revision !== seen;
      seen = revision;
      // The first revision is only the one the page joined at; the offers were read when it connected.
      if (!first && changed) void hostBridge(host).refreshOffers().catch(() => undefined);
    };
    check();
    return combineDisposables(
      scena.store.subscribe(ahpPaths(host).offers, check),
      scena.store.subscribe(channelPath(host, CHANNELS.channel), moved),
      { dispose: () => { stop?.(); stop = undefined; } },
    );
  });
}
