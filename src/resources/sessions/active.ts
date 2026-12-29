import { sessionReducer, type SessionState, type SessionSummary } from '@microsoft/agent-host-protocol';
import { startTransition, useEffect, useState } from 'react';
import { useScena, useStore } from '@softov/scena/react';
import { hostBridge, summaryPath } from '../../bridges/data.js';
import { useChannel } from '../../bridges/channel.js';
import { ACTIVE_SESSION, type ActiveSession } from './state.js';

/** The focused session as a view beside it reads it. */
export interface ActiveFacts {
  host: string;
  summary: SessionSummary | undefined;
  session: SessionState | undefined;
  /** The client id this window has on the session's host. */
  own: string | undefined;
}

/**
 * The focused session, taken in a transition. A tab click moves the focus and
 * the views beside it (Tools, MCP, Subagents, Skills, Plugins) draw the new
 * session's lists, hundreds of rows. As an urgent update that held the tab's
 * own frame for 125 to 220 ms; in a transition the tab shows first and the
 * views follow in a render React can pause.
 */
function useFocusedSession(): ActiveSession | undefined {
  const scena = useScena();
  const [active, setActive] = useState(() => scena.store.get<ActiveSession>(ACTIVE_SESSION));
  useEffect(() => {
    const follow = (): void => {
      const now = scena.store.get<ActiveSession>(ACTIVE_SESSION);
      startTransition(() => setActive(now));
    };
    follow();
    const sub = scena.store.subscribe(ACTIVE_SESSION, follow);
    return () => sub.dispose();
  }, [scena]);
  return active;
}

/** The focused session, followed while the view is open. */
export function useActiveSession(): ActiveFacts {
  const active = useFocusedSession();
  const host = active?.host ?? '';
  const resource = active?.resource;
  const summary = useStore<SessionSummary>(resource === undefined ? undefined : summaryPath(host, resource));
  const session = useChannel<SessionState>(host, summary === undefined ? undefined : resource, sessionReducer);
  return { host, summary, session: session.state, own: host === '' ? undefined : hostBridge(host).clientId() };
}
