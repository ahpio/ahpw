/**
 * Starting a nested session: another chat inside a session the host already
 * holds. The protocol calls it `createChat`; the sessions list, like VS Code's,
 * calls it a nested session, since it is drawn under the session it is in.
 */

import type { AgentInfo } from '@microsoft/agent-host-protocol';
import type { Scena } from '@softov/scena/types';
import { translate } from '@softov/scena';
import { hostBridge } from '../../bridges/data.js';
import { newId } from '../../bridges/words.js';
import { failed } from '../../shell/notify/index.js';

/**
 * Whether a nested session can be started in a session its agent runs: the
 * agent advertises `multipleChats`. Without it a client must not call
 * `createChat` at all, so the menu leaves the row out rather than offering
 * something the host would refuse.
 */
export function canNest(agents: readonly AgentInfo[] | undefined, provider: string): boolean {
  return (agents ?? []).find((one) => one.provider === provider)?.capabilities?.multipleChats !== undefined;
}

/**
 * Start a chat in `session` and show the session's page on it. The chat's URI
 * is the client's to choose, as `createChat` asks.
 */
export async function newNestedSession(scena: Scena, host: string, session: string): Promise<void> {
  const chat = `ahp-chat:/${newId()}`;
  try {
    await hostBridge(host).request('createChat', { channel: session, chat });
  } catch (error: unknown) {
    failed(translate('sessions/explorer/newNestedFailed'), error);
    return;
  }
  await scena.commands.execute('ahp.openSession', { host, resource: session, chat });
}
