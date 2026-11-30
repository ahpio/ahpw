import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactElement } from 'react';
import { translate } from '@softov/scena';
import { useI18n, useScena } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';
import type { SessionSummary } from '@microsoft/agent-host-protocol';
import { ahpPaths, type HostFacts } from '../../bridges/data.js';
import { everyHost } from '../../bridges/hosts.js';
import { clock, filterLog, LOG_LEVELS, LOG_SCOPES, lineText, logText, piecesOf, useLog, type LogEntry, type LogLevel, type LogScope } from './log.js';
import { EMOJIcon } from '../emojis.js';
import { copyText } from '../../ui/control/CopyButton.js';
import { openSite } from '../../shell/sites/index.js';
import { Button, Link, Note, Pill, TextField, Toolbar } from '../../ui/index.js';
import './log-page.css';

/** The bar's controls wrap onto a second line in a narrow pane. */
const WRAPS = { flexWrap: 'wrap' } as const;

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const FOLLOW_KEY = MAC ? 'log/follow/mac' : 'log/follow/other';

/** What a URI in a line opens, or null when the page knows nothing it names. */
function followOf(scena: Scena, uri: string): { tip: string; run: () => void } | null {
  const hosts = everyHost(scena.store);
  if (uri.startsWith('ahp-terminal:')) {
    const host = hosts.find((one) => scena.store.get<HostFacts | null>(ahpPaths(one).host)?.terminals.some((terminal) => terminal.resource === uri)) ?? hosts[0];
    return { tip: translate('log/follow/terminal'), run: () => void scena.commands.execute('ahp.openTerminal', { host, uri }) };
  }
  const host = hosts.find((one) => (scena.store.get<SessionSummary[]>(ahpPaths(one).sessions) ?? []).some((session) => session.resource === uri));
  if (host !== undefined) {
    return { tip: translate('log/follow/session'), run: () => void scena.commands.execute('ahp.openSession', { host, resource: uri }) };
  }
  if (uri.startsWith('file:')) return { tip: translate('log/follow/file'), run: () => void scena.commands.execute('ahp.openFile', { uri }) };
  if (/^https?:/i.test(uri)) return { tip: translate('log/follow/page'), run: () => void openSite(uri, 'noopener') };
  return null;
}

/** A line's detail as text: a frame pretty-printed, anything else as JSON. */
function detailText(detail: unknown): string {
  if (typeof detail === 'string') {
    try {
      return JSON.stringify(JSON.parse(detail), null, 2);
    } catch {
      return detail;
    }
  }
  return JSON.stringify(detail, null, 2) ?? String(detail);
}

const copy = (text: string): void => void copyText(text);

const Row = memo(function Row({ entry, open, onToggle }: { entry: LogEntry; open: boolean; onToggle: (id: string) => void }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const words = piecesOf(entry.text).map((piece, index) => {
    if (piece.kind === 'text') return <span key={index}>{piece.text}</span>;
    const follow = followOf(scena, piece.text);
    if (follow === null) return <span key={index}>{piece.text}</span>;
    const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.stopPropagation();
      follow.run();
    };
    return <Link key={index} title={t('log/follow/link', { tip: follow.tip, how: t(FOLLOW_KEY) })} onClick={onClick}>{piece.text}</Link>;
  });
  return (
    <div className="web-log__row" data-open={open || undefined} data-level={entry.level}>
      <div className="web-log__line" role="button" tabIndex={0} aria-expanded={open} onClick={() => onToggle(entry.id)} onKeyDown={(event) => { if (event.key === 'Enter') onToggle(entry.id); }}>
        <span className="web-log__caret">{open ? EMOJIcon.caretDown : EMOJIcon.caretRight}</span>
        <Note inline>{clock(entry.at)}</Note>
        <span className="web-log__level">{entry.level.toUpperCase()}</span>
        <span className="web-log__scope" data-scope={entry.scope}><span>{t(`log/scopes/${entry.scope}`)}</span></span>
        <span className="web-log__text">{words}</span>
        {open ? <Button variant="quiet" size="xs" title={t('log/copyLine')} onClick={(event) => { event.stopPropagation(); copy(lineText(entry)); }}>{EMOJIcon.copy}</Button> : null}
      </div>
      {open && entry.detail !== undefined ? <pre className="web-log__detail">{detailText(entry.detail)}</pre> : null}
    </div>
  );
});

/** The page's log, filtered by scope, level and words, one line per event; a line opens in place. */
export default function LogPage(): ReactElement {
  const { t } = useI18n();
  const all = useLog();
  const [scopes, setScopes] = useState<LogScope[]>([]);
  const [minLevel, setMinLevel] = useState<LogLevel>('info');
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());

  // Everything but the wire when no scope is picked: every frame is a line, and
  // it would bury the rest. Traffic is shown when it is asked for, whatever the level.
  const shown = useMemo(() => filterLog(all, {
    scopes: scopes.length === 0 ? LOG_SCOPES.filter((one) => one !== 'traffic') : scopes,
    minLevel: scopes.includes('traffic') ? 'debug' : minLevel,
    query,
  }), [all, scopes, minLevel, query]);

  const toggle = useCallback((id: string) => {
    setOpened((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const pick = (scope: LogScope): void =>
    setScopes((current) => (current.includes(scope) ? current.filter((one) => one !== scope) : [...current, scope]));
  const nextLevel = (): void => setMinLevel(LOG_LEVELS[(LOG_LEVELS.indexOf(minLevel) + 1) % LOG_LEVELS.length] ?? 'info');

  // Stay at the end while the reader is at the end.
  const list = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  useEffect(() => {
    const el = list.current;
    if (el === null) return;
    const onScroll = (): void => { atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24; };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);
  useLayoutEffect(() => {
    const el = list.current;
    if (el !== null && atEnd.current) el.scrollTop = el.scrollHeight;
  }, [shown]);

  return (
    <div className="web-log">
      <Toolbar gap="var(--oo-spacing-xs)" style={WRAPS}>
        <Pill label={t('log/all')} on={scopes.length === 0} onClick={() => setScopes([])} />
        {LOG_SCOPES.map((scope) => (
          <Pill key={scope} label={t(`log/scopes/${scope}`)} lead={<span className="web-log__dot" data-scope={scope} />} on={scopes.includes(scope)} onClick={() => pick(scope)} />
        ))}
        <span className="web-log__rule" />
        <Pill label={t('log/minLevel', { level: scopes.includes('traffic') ? 'debug' : minLevel })} title={t('log/levelTip')} disabled={scopes.includes('traffic')} onClick={nextLevel} />
        <TextField type="search" weight={1} placeholder={t('log/filter')} value={query} onChange={setQuery} />
        <Button variant="quiet" size="xs" title={t('log/copyShown')} onClick={() => copy(logText(shown))}>{EMOJIcon.copy}</Button>
      </Toolbar>
      <div className="web-log__list" ref={list}>
        {shown.length === 0 ? <Note>{t(all.length === 0 ? 'log/empty' : 'log/noMatch')}</Note> : null}
        {shown.map((entry) => <Row key={entry.id} entry={entry} open={opened.has(entry.id)} onToggle={toggle} />)}
      </div>
    </div>
  );
}
