import type { ReactElement, ReactNode } from 'react';
import { StatusDot, type StatusDotTone } from '../../ui/index.js';
import { ACTIVITY_TONE, activityLabel, type Activity } from './status.js';
import './header-info.css';

/** The dot of each state: the one that runs walks, so it is not read for colour alone. */
const DOT: Record<Activity, StatusDotTone> = { input: 'warning', running: 'default', error: 'danger', idle: 'default' };

/**
 * A line of facts about something at work: its state, as a dot and a word in
 * the colour the sessions list gives it, then each fact after it, divided by a
 * middle dot, the whole line cut with an ellipsis where it does not fit. The
 * line under a session's title and the line under a subagent's are the same
 * component, so one state reads the same wherever it is.
 */
export function StateLine({ activity, state, parts }: {
  activity: Activity;
  /** The state's own words, such as the state with how long it has run; its plain word otherwise. */
  state?: string;
  parts: readonly ReactNode[];
}): ReactElement {
  return (
    <span className="web-head-line">
      <StatusDot tone={DOT[activity]} working={activity === 'running'} title={activityLabel(activity)} {...(activity === 'idle' ? { className: 'oo-status-dot--rest' } : {})} />
      <span className="web-head-line__state" data-tone={ACTIVITY_TONE[activity]}>{state ?? activityLabel(activity)}</span>
      {parts.map((part, at) => <span key={at} className="web-head-line__part">{part}</span>)}
    </span>
  );
}
