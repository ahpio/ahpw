import { useEffect, useMemo } from 'react';
import { useStore } from '@softov/scena/react';
import { channelPath, hostBridge } from '../../bridges/data.js';
import { pluginListReducer, type PluginListState } from '../lists/lists.js';
import { APPS_SCHEME, APPS_URI, descriptorOf, type AppDescriptor } from './apps.js';

/** The application `id` on a host, read from the apps channel, which the mount keeps followed; undefined while there is none. */
export function useApp(host: string, id: string): AppDescriptor | undefined {
  // A pane may draw before registration has followed the channel, so it follows too; pages share one subscription.
  useEffect(() => hostBridge(host).follow(APPS_URI, pluginListReducer(APPS_SCHEME)), [host]);
  const state = useStore<PluginListState>(channelPath(host, APPS_URI));
  return useMemo(() => {
    const row = state?.records.find((one) => one.id === id);
    return row === undefined ? undefined : descriptorOf(row) ?? undefined;
  }, [state, id]);
}
