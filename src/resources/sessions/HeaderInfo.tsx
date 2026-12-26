import { useMemo, type ReactElement } from 'react';
import type { AgentInfo, ChatState, SessionState, SessionSummary, UsageInfo } from '@microsoft/agent-host-protocol';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { DetailList, RowButton, StatusDot, type StatusDotTone } from '../../ui/index.js';
import { ahpPaths, type HostFacts } from '../../bridges/data.js';
import { elapsed } from '../../bridges/words.js';
import { plural } from '../../i18n/locales.js';
import type { UsageMeta } from '../../bridges/usage-meta.js';
import { ContextRing } from './ContextRing.js';
import { sessionFacts } from './facts.js';
import { contextReadout } from './footer.js';
import { figuresOf } from './figures.js';
import { Summary } from './Summary.js';
import { tokens, when } from './turn.js';
import { useNow } from './clock.js';
import { ACTIVITY_TONE, activityLabel, type Activity } from './status.js';
import './header-info.css';

const DOT: Record<Activity, StatusDotTone> = { input: 'warning', running: 'default', error: 'danger', idle: 'default' };

/**
 * The line under a session's title. It leads with the session's state, its
 * dot and its word, in the colours the Sessions list gives it; a
 * turn running adds how long it has run. Then how full the context window is,
 * and, while the session runs or waits on somebody, what it is doing, when it
 * says; otherwise its turns, working time, tokens and when it started. A click
 * shows the session's info in place of its chat, and a second click brings the
 * chat back, which is where the usage is read in full.
 */
export function HeaderLine({ host, summary, chat, model, lastUsage, usage, activity, doing, open, onToggle }: { host: string; summary: SessionSummary; chat: ChatState | undefined; model: string | undefined; lastUsage: UsageInfo | undefined; usage: UsageMeta | undefined; activity: Activity; doing: string | undefined; open: boolean; onToggle: () => void }): ReactElement {
  const { t } = useI18n();
  const agents = useStore<AgentInfo[]>(ahpPaths(host).agents) ?? [];
  const agent = agents.find((one) => one.provider === summary.provider);
  const readout = contextReadout(agent?.models.find((one) => one.id === model), lastUsage, usage?.context);
  const turns = chat?.turns;
  const active = chat?.activeTurn;
  const figures = useMemo(() => figuresOf(turns ?? [], active), [turns, active]);
  const more = chat?.turnsNextCursor !== undefined;
  const now = useNow(active !== undefined);
  const started = active === undefined ? NaN : Date.parse(active.startedAt);
  const state = Number.isNaN(started) ? activityLabel(activity) : `${activityLabel(activity)} ${elapsed(now - started)}`;
  const busy = activity === 'running' || activity === 'input';
  const parts = busy && doing !== undefined && doing !== '' ? [doing] : [
    `${plural('sessions/info/turnCount', figures.turns)}${more ? '+' : ''}`,
    elapsed(figures.working),
    t('sessions/info/tokenCount', { count: tokens(figures.input + figures.output + figures.cached) }),
    when(summary.createdAt),
  ];
  return (
    <RowButton fit muted small center caret={false} expanded={open} title={t(open ? 'sessions/info/hide' : 'sessions/info/show')} onClick={onToggle}>
      <StatusDot tone={DOT[activity]} working={activity === 'running'} />
      <span className="web-head-line">
        <span className="web-head-line__state" data-tone={ACTIVITY_TONE[activity]}>{state}</span>
        {readout?.fraction === undefined ? null : (
          <span className="web-head-line__part"><ContextRing fraction={readout.fraction} text={readout.text} /></span>
        )}
        {parts.map((part, at) => <span key={at} className="web-head-line__part">{part}</span>)}
      </span>
    </RowButton>
  );
}

/** A session's info, drawn in place of its chat: its facts, then its Summary, whose usage is read in full and whose tools each open the chat filtered to their calls. */
export function SessionInfo({ host, summary, session, chat, chatUri, usage, onTool }: { host: string; summary: SessionSummary; session: SessionState | undefined; chat: ChatState | undefined; chatUri: string | undefined; usage: UsageMeta | undefined; onTool: (name: string) => void }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const hostFacts = useStore<HostFacts | null>(ahpPaths(host).host);
  const turns = chat?.turns;
  const active = chat?.activeTurn;
  const figures = useMemo(() => figuresOf(turns ?? [], active), [turns, active]);
  const more = chat?.turnsNextCursor !== undefined;
  return (
    <div className="web-head-info__panel">
      <DetailList items={sessionFacts(scena, t, { host, summary, session, chat, chatUri, hostFacts, title: false, figures: false })} columns={2} />
      <Summary figures={figures} summary={summary} more={more} usage={usage} onTool={onTool} />
    </div>
  );
}
