import type { ReactElement } from 'react';
import { useI18n, useStore } from '@softov/scena/react';
import type { ChatState, SessionState, SessionSummary } from '@microsoft/agent-host-protocol';
import { DetailList, Icon, Link, Note } from '../../ui/index.js';
import { folderLabel } from '../../bridges/words.js';
import { dateFormat, plural } from '../../i18n/locales.js';
import { EMOJIcon } from '../emojis.js';
import { channelPath, chatPickPath } from '../../bridges/data.js';
import { subagentsOf } from './header.js';
import { PullRequestIcon } from './pull-request-icons.js';
import { kindOf as kind, pullRequestName, pullRequestsOf } from './pull-requests.js';
import '../files/diff-page.css';
import './card.css';

const sameDay = dateFormat({ hour: '2-digit', minute: '2-digit' });
const otherDay = dateFormat({ month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** A moment as the card says it: the time alone today, the date with it before. */
function when(iso: string | undefined, now = new Date()): string | undefined {
  if (iso === undefined) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return (date.toDateString() === now.toDateString() ? sameDay : otherDay).format(date);
}

/** The branch the host said the session works on, from the metadata its pull requests are read from. */
function branchOf(meta: Record<string, unknown> | undefined): string | undefined {
  const git: unknown = meta?.['git'];
  const name = typeof git === 'object' && git !== null ? (git as Record<string, unknown>)['branchName'] : undefined;
  return typeof name === 'string' && name !== '' ? name : undefined;
}

/** A folder URI without the trailing slash a host may or may not send. */
const plain = (uri: string): string => (uri.endsWith('/') ? uri.slice(0, -1) : uri);

/**
 * Where a session works: the project it belongs to, and the folder it works
 * in when that is another one, as a worktree of the project is. A session
 * whose host names no project has its folder alone, which is what it is.
 */
export function placesOf(summary: Pick<SessionSummary, 'project' | 'workingDirectories'>): { workspace?: string; worktree?: string } {
  const folder = summary.workingDirectories?.[0];
  const project = summary.project?.uri;
  if (project === undefined || folder === undefined) return folder === undefined ? (project === undefined ? {} : { workspace: project }) : { workspace: folder };
  return plain(project) === plain(folder) ? { workspace: project } : { workspace: project, worktree: folder };
}

/**
 * The session's subagents, counted from what this window already holds: the
 * session's own channels while its page is open, else the catalogue its
 * summary carries. Both are in the store, so resting on a row asks the host
 * nothing, which is what a card is for. A session nothing has opened says
 * nothing: a host sends its summary without the chats a tool spawned.
 */
function useSubagents(at: string | undefined, summary: SessionSummary): { total: number; running: number } {
  const session = useStore<SessionState>(at === undefined ? undefined : channelPath(at, summary.resource));
  const picked = useStore<string | null>(at === undefined ? undefined : chatPickPath(at, summary.resource));
  const chats = session?.chats ?? summary.chats ?? [];
  const chosen = picked != null && chats.some((one) => one.resource === picked) ? picked : undefined;
  const uri = chosen ?? session?.defaultChat ?? summary.defaultChat;
  const chat = useStore<ChatState>(at === undefined || uri === undefined ? undefined : channelPath(at, uri));
  const found = subagentsOf(chat?.turns ?? [], chat?.activeTurn, chats, chat?.backgroundWork);
  return { total: found.length, running: found.filter((one) => one.running).length };
}

/**
 * What a session's row shows while the pointer rests on it, as VS Code's
 * sessions list does: its title, what runs it and where, then its folder, its
 * branch, what it changed, its subagents and its pull requests. Everything is
 * read from what this window holds already, so resting on a row asks the host
 * nothing.
 * https://github.com/microsoft/vscode/blob/f5b2b95f/src/vs/workbench/contrib/chat/browser/chatSessions/chatSessionsView.ts
 */
export function SessionCard({ summary, agent, agentIcon, host, at, title }: {
  summary: SessionSummary;
  /** The host the session is on, which names its channels in the store. */
  at?: string;
  /** The agent's display name, which the row has resolved already. */
  agent: string;
  /** The agent's own icon, where it has one; the agents glyph otherwise. */
  agentIcon?: string;
  /** The host's name, shown only where several hosts are listed. */
  host?: string;
  /** The row's own title, nested chat and all, so the card names what was hovered. */
  title: string;
}): ReactElement {
  const { t } = useI18n();
  const places = placesOf(summary);
  const branch = branchOf(summary._meta);
  const changes = summary.changes;
  const pullRequests = pullRequestsOf(summary._meta);
  const subagents = useSubagents(at, summary);
  const started = when(summary.createdAt);
  const changed = when(summary.modifiedAt);
  const facts = [
    ...(places.workspace === undefined ? [] : [{
      label: <><Icon name={EMOJIcon.folder} size={12} /> {t(places.worktree === undefined ? 'sessions/details/folder' : 'sessions/card/workspace')}</>,
      value: folderLabel(places.workspace),
    }]),
    ...(places.worktree === undefined ? [] : [{
      label: <><Icon name={EMOJIcon.tree} size={12} /> {t('sessions/card/worktree')}</>,
      value: folderLabel(places.worktree),
    }]),
    ...(branch === undefined ? [] : [{
      label: <><Icon name={EMOJIcon.pullRequest} size={12} /> {t('sessions/card/branch')}</>,
      value: branch,
    }]),
    ...(changes === undefined || (changes.additions ?? 0) + (changes.deletions ?? 0) === 0 ? [] : [{
      label: <><Icon name={EMOJIcon.diff} size={12} /> {t('sessions/details/changes')}</>,
      value: (
        <>
          {changes.files === undefined ? null : `${plural('sessions/explorer/files', changes.files)} \u{00B7} `}
          <span className="web-diff--add">{`+${changes.additions ?? 0}`}</span>
          {' '}
          <Note inline tone="danger">{`-${changes.deletions ?? 0}`}</Note>
        </>
      ),
    }]),
    ...(subagents.total === 0 ? [] : [{
      label: <><Icon name={EMOJIcon.subagent} size={12} /> {t('sessions/tooling/subagents')}</>,
      value: subagents.running === 0 ? String(subagents.total) : t('sessions/card/subagentsRunning', { running: subagents.running, total: subagents.total }),
    }]),
  ];
  return (
    <div className="web-session-card">
      <div className="web-session-card__head">
        <div className="web-session-card__title">{title === '' ? t('sessions/untitled') : title}</div>
        <div className="web-session-card__who">
          {agentIcon === undefined
            ? <Icon name={EMOJIcon.agents} size={12} />
            : <img className="web-session-card__agent-icon" src={agentIcon} alt="" />}
          <span>{[agent, host].filter((one) => one !== undefined && one !== '').join(' \u{00B7} ')}</span>
          {started === undefined && changed === undefined ? null : (
            <span className="web-session-card__when">
              {started === undefined ? null : <span title={t('sessions/details/started')}>{started}</span>}
              {started === undefined || changed === undefined ? null : ', '}
              {changed === undefined ? null : <span title={t('sessions/details/changed')}>{changed}</span>}
            </span>
          )}
        </div>
      </div>
      {facts.length === 0 ? null : <DetailList inline items={facts} />}
      {pullRequests.length === 0 ? null : (
        <ul className="web-session-card__prs">
          {pullRequests.map((one) => (
            <li key={one.url}>
              {kind(one) === undefined ? <Icon name={EMOJIcon.pullRequest} size={12} /> : <PullRequestIcon kind={kind(one)!} size={12} />}
              <Link href={one.url} label={`${one.repository} ${pullRequestName(one)}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
