import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { isBeside, useMountSurface } from './beside.js';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button, ChatView, Note, Pill, RowButton, Spinner, Text, ToEnd } from '../../ui/index.js';
import {
  chatReducer,
  sessionReducer,
  type ActiveTurn,
  type ChatInputRequest,
  type ChatState,
  type SessionState,
  type SessionSummary,
  type StateAction,
  type Turn,
} from '@microsoft/agent-host-protocol';
import { ahpPaths, chatPickPath, dismissRefusal, gonePath, hostBridge, refusalsPath, summaryPath } from '../../bridges/data.js';
import type { Gone } from '../../bridges/gone.js';
import type { Refusal } from '../../bridges/refusals.js';
import { composerAt, composerPath } from './composer-commands.js';
import { againOf, splitRefusals, type RefusedMessage } from './refused-message.js';
import { RefusedActions, RefusedMessageView } from './Refused.js';
import { backOf } from './chat-provider.js';
import { headedTurns, participantLook, participantOf, type Participant } from './participant-look.js';
import { ParticipantHead, useParticipantBook } from './Participants.js';
import { useChannel } from '../../bridges/channel.js';
import { unlistedSummary } from './unlisted.js';
import { AGENTS, agentsReducer, servesAgents, type AgentRow } from '../../bridges/agents.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import type { PeopleState } from '../../bridges/people.js';
import { agentOff } from './agent-off.js';
import { elapsed, newId } from '../../bridges/words.js';
import { Part, type Send } from './Parts.js';
import { RawView } from './RawView.js';
import { useAgentTools } from '../agent-tools/use-agent-tools.js';
import { sessionOfChannel } from '../log/wire.js';
import { subagentCalls, subagentsOf } from './header.js';
import { rawOf } from './raw.js';
import { EMPTY_FILTER, filtering, matchTurn, STEP_TYPES, useKeptFilter, type StepFilter, type TurnMatch } from './filter.js';
import { FilterBar } from '../../ui/data/FilterBar.js';
import './turn-kept.css';
import { SessionHeaderTools } from './SessionHeader.js';
import { answeredHere, InputRequest } from './Question.js';
import { Activity } from './Activity.js';
import { groupParts, stepWaits } from './activity-parts.js';
import { Composer } from './Composer.js';
import { OlderTurns } from './OlderTurns.js';
import { HeaderLine, SessionInfo } from './HeaderInfo.js';
import { ChatContext, SessionHostContext, WorkspaceContext } from './workspace.js';
import { activityLabel, activityOf, isArchived, isRead } from './status.js';
import { closesOnArchive } from './archived.js';
import { marksRead, type ReadMark } from './read-marks.js';
import { ARCHIVED_SESSION_OPEN } from './view-settings.js';
import { plural } from '../../i18n/locales.js';
import { factsOf, replyText, tokens, when, type TurnFacts } from './turn.js';
import { FileUrls } from '../files/media.js';
import { Gallery } from './Gallery.js';
import { picturesOf } from './pictures.js';
import { PicturesContext, type PicturesShared } from './Thumbnail.js';
import { EMOJIcon } from '../emojis.js';
import { SentAttachments } from './SentAttachments.js';
import { CopyButton } from '../../ui/control/CopyButton.js';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { BotChat } from '../bots/chat/BotChat.js';
import { besidePlace, sessionKey } from './focus.js';
import { botMarkOf } from '../bots/chat/mark.js';
import { askOf, opens, type Origins, type Source } from './origin.js';
import { useNow } from './clock.js';
import { sessionUsage } from '../../bridges/usage-meta.js';
import { useUsageDialog } from './Usage.js';
import './page.css';
import './composer.css';

/** How a turn ended, as the key of its words, when it did not end well. */
const ENDED: Record<string, string> = { cancelled: 'sessions/turn/stopped', error: 'sessions/turn/failed' };

/** The line under a turn: a copy of its reply, when, how long, the tokens, the model and the tools it called. */
function FactLine({ facts, state, live, text }: { facts: TurnFacts; state?: string; live: boolean; text: string }): ReactElement {
  const { t } = useI18n();
  const now = useNow(live);
  const took = live ? (facts.startedAt === undefined ? undefined : now - facts.startedAt) : facts.duration;
  const bits: string[] = [];
  if (facts.startedAt !== undefined) bits.push(when(facts.startedAt));
  if (took !== undefined) bits.push(live ? t('sessions/turn/soFar', { time: elapsed(took) }) : elapsed(took));
  if (facts.input !== undefined || facts.output !== undefined) bits.push(`\u{2191}${tokens(facts.input ?? 0)} \u{2193}${tokens(facts.output ?? 0)}`);
  if (facts.cacheRead !== undefined && facts.cacheRead > 0) bits.push(t('sessions/turn/cached', { tokens: tokens(facts.cacheRead) }));
  if (facts.model !== undefined) bits.push(facts.model);
  if (facts.tools > 0) bits.push(plural('sessions/turn/toolCalls', facts.tools));
  const ended = state === undefined ? undefined : ENDED[state];
  return (
    <div className="web-turn__facts">
      {live || text === '' ? null : <CopyButton text={text} label={t('sessions/turn/copyReply')} />}
      {bits.join(' \u{00B7} ')}
      {ended === undefined ? null : <span className="web-turn__ended" data-state={state}>{t(ended)}</span>}
    </div>
  );
}

const NONE: readonly ChatInputRequest[] = [];

/** A message the host started: one muted line, which opens the full text when it holds more. */
function Notice({ line, text }: { line: string; text: string }): ReactElement {
  const [open, setOpen] = useState(false);
  const more = text.trim() !== line;
  const body = <><span aria-hidden="true">{EMOJIcon.info}</span><span>{line}</span></>;
  return (
    <div className="web-turn__notice">
      {more ? (
        <RowButton fit faint small caret="end" expanded={open} onClick={() => setOpen(!open)}>
          {body}
        </RowButton>
      ) : <span className="web-turn__notice-line">{body}</span>}
      {open ? <div className="web-turn__notice-text">{text}</div> : null}
    </div>
  );
}

/** The words of a source's chip, and the hint of its click. */
/** The chip over a message from elsewhere sits at the message's end, just over it. */
const FROM_PLACE: CSSProperties = { alignSelf: 'flex-end', marginBottom: 'calc(-1 * var(--oo-spacing-xs))' };

const FROM_WORDS: Record<Source['scope'], { label: string; open: string }> = {
  chat: { label: 'sessions/turn/fromChat', open: 'sessions/turn/openSource' },
  session: { label: 'sessions/turn/fromSession', open: 'sessions/turn/openSource' },
  agent: { label: 'sessions/turn/fromAgent', open: 'sessions/turn/openParent' },
  automation: { label: 'sessions/turn/fromAutomation', open: 'sessions/turn/openAutomation' },
};

/** The chip over a message the person did not type, which names its sender and opens it when the host named where. */
function FromChip({ from, onSource }: { from: Source; onSource: (from: Source) => void }): ReactElement {
  const { t } = useI18n();
  const words = FROM_WORDS[from.scope];
  return (
    <Pill
      label={t(words.label)}
      lead={<span aria-hidden="true">{EMOJIcon.forward}</span>}
      style={FROM_PLACE}
      {...(opens(from) ? { title: t(words.open), onClick: () => onSource(from) } : {})}
    />
  );
}

/** A finished turn renders once: the reducer keeps its object while later turns stream. */
const TurnView = memo(function TurnView({ turn, live, send, session, origins, onSource, open = NONE, hideCalls = false, match, only = false, number, author, theirs = false }: {
  turn: Turn | ActiveTurn;
  /** In a conversation, who posted the turn, when it opens a run of their posts. */
  author?: Participant | undefined;
  /** Whether the turn is another person's message in a conversation, drawn on the left with everyone else's posts. */
  theirs?: boolean;
  live: boolean;
  send: Send;
  /** The URI of the session that holds the turn. */
  session: string | undefined;
  /** The origins of the turn's chat and session, which name an automation or a parent agent. */
  origins: Origins;
  /** Opens the chat or session that sent a message. */
  onSource: (from: Source) => void;
  /** Leaves out the runs of calls and thinking, except one in a running turn that waits on the person. */
  hideCalls?: boolean;
  /** Questions the session waits on that no part of this turn holds: what a page opened mid-question reads. */
  open?: readonly ChatInputRequest[];
  /** What the chat's filter keeps of the turn, while one is on. */
  match?: TurnMatch;
  /** Draws only what `match` keeps, under a line with the turn's number and time; else what it keeps is marked. */
  only?: boolean;
  /** The turn's place in the loaded chat, from 1, for that line. */
  number?: number;
}): ReactElement {
  const { t } = useI18n();
  const state = 'state' in turn ? String(turn.state) : undefined;
  const all = turn.responseParts;
  const parts = useMemo(() => (match !== undefined && only ? all.filter((_, at) => match.parts[at] === true) : all), [all, match, only]);
  const hits = useMemo(() => (match !== undefined && !only ? new Set(match.parts.flatMap((hit, at) => (hit ? [at] : []))) : undefined), [match, only]);
  const asked = match === undefined || !only || match.message;
  const askHit = match !== undefined && !only && match.message;
  const ask = askOf(turn.message, session, origins);
  const attachments = turn.message.attachments === undefined || turn.message.attachments.length === 0 ? null : <SentAttachments attachments={turn.message.attachments} turn={turn.id} />;
  // When a non-user participant (such as a bridged contact or bot) posts a turn with attachments,
  // its text is in `responseParts` on the left, so its attachments belong on the left beside it too.
  const answerAttachments = attachments !== null && turn.message.origin?.kind === 'agent' && turn.message.text === '';
  return (
    <article className="web-turn">
      {match === undefined || !only ? null : (
        <div className="web-turn__kept">
          {[t('sessions/filter/turn', { n: number ?? 0 }), ...(turn.startedAt === undefined ? [] : [when(turn.startedAt)]), t('sessions/filter/kept', { count: match.count, total: match.total })].join(' \u{00B7} ')}
        </div>
      )}
      {author === undefined ? null : <ParticipantHead who={author} />}
      {!asked || ask.kind === 'hidden' ? null : ask.kind === 'notice' ? (
        <div className={askHit ? 'web-hit' : undefined}>
          <Notice line={ask.line} text={turn.message.text} />
          {answerAttachments ? null : attachments}
        </div>
      ) : (
        <>
          {ask.from === undefined ? null : <FromChip from={ask.from} onSource={onSource} />}
          {turn.message.text === '' ? null : (
            <div className={['web-turn__ask', theirs ? 'web-turn__ask--theirs' : '', askHit ? 'web-hit' : ''].filter(Boolean).join(' ')}>
              {turn.message.text}
              <span className="web-turn__ask-copy"><CopyButton text={turn.message.text} icon="⧉" /></span>
            </div>
          )}
          {/* Under the bubble, not in it, as Softov asked on 2026-12-05. */}
          {answerAttachments ? null : attachments}
        </>
      )}
      <div className="web-turn__answer">
        {answerAttachments ? attachments : null}
        {groupParts(parts, live, factsOf(turn).duration).map((shown) => {
          if (shown.kind === 'activity') {
            return hideCalls && match === undefined && (shown.ended || !shown.steps.some(stepWaits))
              ? null
              : <Activity key={shown.id} group={shown} send={send} turnId={turn.id} opened={match !== undefined && only} {...(hits === undefined ? {} : { hits })} />;
          }
          const drawn = <Part key={shown.index} part={shown.part} send={send} live={live} turnId={turn.id} />;
          return hits?.has(shown.index) === true ? <div key={shown.index} className="web-hit">{drawn}</div> : drawn;
        })}
        {live ? open.map((request) => <InputRequest key={request.id} request={request} send={send} live response={undefined} />) : null}
        {live && all.length === 0 ? <Spinner label={t('sessions/turn/working')} /> : null}
      </div>
      {match !== undefined && only ? null : <FactLine facts={factsOf(turn)} {...(state === undefined ? {} : { state })} live={live} text={replyText(turn)} />}
    </article>
  );
});

/**
 * The questions this chat waits on that its running turn does not hold as a
 * part. A page opened mid-question finds them only in the session's
 * `inputNeeded`. One this window answered stays listed after the host drops
 * it, until the turn ends, so the answer sent stays on screen; one answered
 * elsewhere, as in a bot's chat, goes when the host drops it.
 */
function useOpenQuestions(host: string, needed: SessionState['inputNeeded'], chatUri: string | undefined, active: ActiveTurn | undefined): readonly ChatInputRequest[] {
  const kept = useRef<{ turn: string | undefined; requests: Map<string, ChatInputRequest> }>({ turn: undefined, requests: new Map() });
  if (kept.current.turn !== active?.id) kept.current = { turn: active?.id, requests: new Map() };
  if (active === undefined) return NONE;
  const waiting = new Set<string>();
  for (const entry of needed ?? []) {
    if (String(entry.kind) !== 'chatInput' || entry.chat !== chatUri || !('request' in entry)) continue;
    kept.current.requests.set(entry.id, entry.request);
    waiting.add(entry.id);
  }
  for (const id of [...kept.current.requests.keys()]) {
    if (!waiting.has(id) && !answeredHere(host, id)) kept.current.requests.delete(id);
  }
  const held = new Set(active.responseParts.flatMap((part) => ('request' in part ? [part.request.id] : [])));
  const out = [...kept.current.requests.values()].filter((request) => !held.has(request.id));
  return out.length === 0 ? NONE : out;
}

/**
 * One session: what it is, its chat, and a composer to talk to it. A pointer
 * down anywhere in it gives its tab the focus, wherever that tab is, so the
 * session panels follow the session a person works in. While its tab is on the
 * right sidebar, the page is drawn beside that session, and leaves the
 * session's unread mark alone; a drag of the tab changes it. The `beside` prop
 * holds until the tab's surface is found.
 */
export default function SessionPage({ host, resource, chat, beside: opened = false }: { host: string; resource?: string; chat?: string; beside?: boolean }): ReactElement {
  const scena = useScena();
  const key = resource === undefined ? undefined : sessionKey(host, resource, chat);
  const beside = isBeside(useMountSurface(key), opened);
  const focus = (): void => {
    if (key === undefined) return;
    scena.surfaces.focus(key);
  };
  return (
    <div className="web-session-page" onPointerDownCapture={focus}>
      <SessionView host={host} beside={beside} {...(resource === undefined ? {} : { resource })} {...(chat === undefined ? {} : { apart: chat })} />
    </div>
  );
}

function SessionView({ host, resource, apart, beside }: { host: string; resource?: string; apart?: string; beside: boolean }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  // This session's summary only: the host's list changes whenever any session does.
  const listed = useStore<SessionSummary>(resource === undefined ? undefined : summaryPath(host, resource));
  const session = useChannel<SessionState>(host, resource, sessionReducer);
  // A session the host does not list yet, as one made with no message, is read from its own state; the list has it from its first turn.
  const summary = listed ?? (resource === undefined || session.state === undefined ? undefined : unlistedSummary(resource, session.state));
  // The chat the page shows: the one picked in the header while the session still has it, else the default.
  // The pick is in the store, under the session, so opening a nested chat from the sessions list reaches a page that is open already.
  // A page opened for one chat of the session, as a subagent read beside its parent is, keeps its pick to itself, so the session's own page stays on the chat it was reading.
  const pickPath = apart !== undefined || resource === undefined ? undefined : chatPickPath(host, resource);
  const stored = useStore<string | null>(pickPath);
  const [own, setOwn] = useState<string | null>(apart ?? null);
  const picked = apart === undefined ? stored : own;
  const setPicked = useCallback((uri: string | undefined): void => {
    if (pickPath === undefined) setOwn(uri ?? null);
    else scena.store.set(pickPath, uri ?? null);
  }, [scena, pickPath]);
  const chosen = picked != null && (session.state?.chats ?? []).some((one) => one.resource === picked) ? picked : undefined;
  const chatUri = chosen ?? session.state?.defaultChat ?? summary?.defaultChat;
  // The Raw view; the page opens on the chat.
  const [raw, setRaw] = useState(false);
  const [callsHidden, setCallsHidden] = useState(false);
  const chat = useChannel<ChatState>(host, chatUri, chatReducer);
  // A page opened for one chat of the session still counts the session's own subagents, which live in the session's own chat, so every page of a session says the same number.
  const homeUri = session.state?.defaultChat ?? summary?.defaultChat;
  const home = useChannel<ChatState>(host, apart === undefined || homeUri === chatUri ? undefined : homeUri, chatReducer);
  // The chat's pictures, each read once while the page is open, and the gallery they open.
  const turnsNow = chat.state?.turns;
  const activeNow = chat.state?.activeTurn;
  const pictures = useMemo(() => picturesOf([...(turnsNow ?? []), ...(activeNow === undefined ? [] : [activeNow])]), [turnsNow, activeNow]);
  const urls = useMemo(() => new FileUrls(), [host]);
  useEffect(() => () => urls.release(), [urls]);
  const [gallery, setGallery] = useState<string | null>(null);
  const shared = useMemo<PicturesShared>(() => ({ host, urls, open: setGallery }), [host, urls]);
  // The agent's record says whether it takes a message; a reader the host does not serve the channel to sees only the host's refusal.
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const agentRows = useChannel<PeopleState<AgentRow>>(host, servesAgents(offers) ? AGENTS.channel : undefined, agentsReducer).state;
  const provider = summary?.provider;
  const rows = useMemo(() => (agentRows?.records ?? []).map((one) => one.record), [agentRows]);
  const off = provider === undefined ? undefined : agentOff(rows, provider);
  const end = useRef<HTMLDivElement>(null);
  // Following the newest turn, until a person scrolls up to read an older one.
  const following = useRef(true);
  // Whether the chat has more below what shows, which offers the button that goes to its end.
  const [below, setBelow] = useState(false);
  // The session's info, shown in place of the chat, and where the chat was scrolled when it opened.
  const [infoOpen, setInfoOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const chatScroll = useRef(0);
  const toggleInfo = useCallback((next: boolean): void => {
    const box = scroller.current;
    if (next) chatScroll.current = box?.scrollTop ?? 0;
    setInfoOpen(next);
    // After the swap is drawn: the info opens at its top, and the chat comes back where it was, or at its end when following.
    requestAnimationFrame(() => {
      if (box === null) return;
      if (next) box.scrollTop = 0;
      else if (following.current) end.current?.scrollIntoView({ block: 'end' });
      else box.scrollTop = chatScroll.current;
    });
  }, []);
  // The filter the chat and the Raw view share, `null` while closed, kept per session while the page is open.
  const [filter, setFilter] = useKeptFilter(resource === undefined ? undefined : sessionKey(host, resource, apart));
  const active = filtering(filter) ? filter : null;
  // Where the chat was read when a filter began to keep less, so clearing it comes back there.
  const readAt = useRef<{ top: number; following: boolean }>({ top: 0, following: true });
  const changeFilter = useCallback((next: StepFilter | null): void => {
    const box = scroller.current;
    const was = filtering(filter);
    const now = filtering(next);
    if (!was && now) readAt.current = { top: infoOpen ? chatScroll.current : box?.scrollTop ?? 0, following: following.current };
    setFilter(next);
    if (was && !now) {
      requestAnimationFrame(() => {
        following.current = readAt.current.following;
        if (following.current) end.current?.scrollIntoView({ block: 'end' });
        else if (box !== null) box.scrollTop = readAt.current.top;
      });
    }
  }, [filter, setFilter, infoOpen]);
  const toggleFilter = (): void => {
    if (filter !== null) {
      changeFilter(null);
      return;
    }
    if (infoOpen) toggleInfo(false);
    changeFilter(EMPTY_FILTER);
  };
  // A tool in the Summary: the chat, with that tool's calls only.
  const showTool = useCallback((name: string): void => {
    changeFilter({ ...EMPTY_FILTER, type: 'tool', text: name });
    setInfoOpen(false);
    requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'end' }));
  }, [changeFilter]);
  const spawned = useMemo(
    () => subagentCalls(chat.state?.turns ?? [], chat.state?.activeTurn, session.state?.chats ?? [], chatUri),
    [chat.state?.turns, chat.state?.activeTurn, session.state?.chats, chatUri],
  );
  const matches = useMemo(() => (active === null ? undefined : (chat.state?.turns ?? []).map((turn) => matchTurn(turn, active, spawned))), [active, chat.state?.turns, spawned]);
  const activeMatch = active === null || chat.state?.activeTurn === undefined ? undefined : matchTurn(chat.state.activeTurn, active, spawned);
  // The match a highlight is on, by its place among the marked ones, and how many are marked.
  const [current, setCurrent] = useState(0);
  const [marked, setMarked] = useState(0);
  useEffect(() => setCurrent(0), [active]);
  useEffect(() => {
    const hits = [...(scroller.current?.querySelectorAll('.web-hit') ?? [])];
    for (const hit of hits) hit.removeAttribute('data-current');
    if (hits.length !== marked) setMarked(hits.length);
    if (hits.length === 0) return;
    const at = ((current % hits.length) + hits.length) % hits.length;
    hits[at]!.setAttribute('data-current', 'true');
  });
  useEffect(() => {
    if (active?.highlight !== true) return;
    scroller.current?.querySelector('.web-hit[data-current]')?.scrollIntoView({ block: 'center' });
  }, [active, current, marked]);
  // What `/session.info` in the composer does.
  const flipInfo = useCallback((): void => toggleInfo(!infoOpen), [toggleInfo, infoOpen]);
  const send = useCallback<Send>((action) => {
    if (chatUri !== undefined) hostBridge(host).dispatch(chatUri, action);
  }, [chatUri]);
  // What the host refused of this page's actions on the chat and its session, in its own words.
  const chatRefusals = useStore<readonly Refusal[]>(chatUri === undefined ? undefined : refusalsPath(host, chatUri));
  const sessionRefusals = useStore<readonly Refusal[]>(resource === undefined ? undefined : refusalsPath(host, resource));
  const refused = useMemo(() => splitRefusals(chatRefusals, sessionRefusals), [chatRefusals, sessionRefusals]);
  const dismiss = useCallback((refusal: Refusal): void => dismissRefusal(host, refusal.channel, refusal.clientSeq), [host]);
  const editRefused = useCallback((shown: RefusedMessage): void => {
    if (chatUri === undefined) return;
    composerAt(composerPath(host, chatUri))?.edit?.(shown.message);
    dismiss(shown.refusal);
  }, [host, chatUri, dismiss]);
  const sendAgain = useCallback((shown: RefusedMessage): void => {
    dismiss(shown.refusal);
    hostBridge(host).dispatch(shown.refusal.channel, againOf(shown, activeNow !== undefined, newId, new Date()));
  }, [host, activeNow, dismiss]);
  // In a conversation, who posted each turn: a header over each run of one participant's posts.
  const book = useParticipantBook(host, turnsNow, activeNow, session.state?.config?.values);
  const lookOf = useMemo(() => {
    const looks = new Map<string, Participant>();
    return (id: string): Participant => {
      let look = looks.get(id);
      if (look === undefined) looks.set(id, look = participantLook(id, book));
      return look;
    };
  }, [book]);
  const posters = useMemo(() => (turnsNow ?? []).map((turn) => participantOf(turn.message)), [turnsNow]);
  const heads = useMemo(() => headedTurns(posters, book.me), [posters, book.me]);
  const activePoster = activeNow === undefined ? undefined : participantOf(activeNow.message);
  const activeHeads = activePoster !== undefined && activePoster !== book.me && activePoster !== posters.at(-1);
  /** The author props of a turn: its header when it opens a run, and whether it is another person's message. */
  const authorOf = (id: string | undefined, head: boolean): { author?: Participant; theirs?: boolean } => {
    if (id === undefined) return {};
    const look = lookOf(id);
    return { ...(head ? { author: look } : {}), ...(look.kind !== 'bot' && !look.mine ? { theirs: true } : {}) };
  };
  // Read when a chip is clicked, so the callback keeps one identity and a finished turn does not draw again.
  const chats = useRef(session.state?.chats);
  chats.current = session.state?.chats;
  const openSource = useCallback((from: Source): void => {
    if (from.scope === 'automation') {
      if (from.automation !== undefined) void scena.commands.execute('ahp.openAutomation', { host, resource: from.automation });
      return;
    }
    if (from.chat !== undefined && (chats.current ?? []).some((one) => one.resource === from.chat)) {
      setPicked(from.chat);
      return;
    }
    if (from.scope !== 'agent') void scena.commands.execute('ahp.openSession', { host, resource: from.session });
  }, [host, scena]);
  const chatOrigin = session.state?.chats.find((one) => one.resource === chatUri)?.origin;
  const sessionOrigin = summary?.origin;
  const origins = useMemo<Origins>(() => ({ chat: chatOrigin, session: sessionOrigin }), [chatOrigin, sessionOrigin]);
  const sessionMeta = session.state?._meta;
  const turnMeta = chat.state?.turns.at(-1)?.usage?._meta;
  const usage = useMemo(() => sessionUsage(sessionMeta, turnMeta), [sessionMeta, turnMeta]);
  const sessionName = summary === undefined || summary.title === '' ? t('sessions/untitled') : summary.title;
  // The Usage view, opened from the composer's readout or the header's menu, for this session only.
  const usageView = useUsageDialog(usage, sessionName);

  const turns = chat.state?.turns.length ?? 0;
  useAgentTools(host, resource, session.state, sessionName, {
    chat: chatUri,
    drawn: () => scroller.current?.checkVisibility({ visibilityProperty: true }) === true,
    show: setPicked,
  });
  const open = useOpenQuestions(host, session.state?.inputNeeded, chatUri, chat.state?.activeTurn);
  // Grows with every delta, so the view follows text as it streams, not only new parts.
  const streamed = (chat.state?.activeTurn?.responseParts ?? []).reduce((total, part) => total + 1 + ('content' in part && typeof part.content === 'string' ? part.content.length : 0), 0);
  // Another session or chat opens at its newest turn, wherever the last one was read.
  useEffect(() => {
    following.current = true;
    setBelow(false);
  }, [resource, chatUri]);
  useEffect(() => {
    if (following.current && !infoOpen && active?.highlight !== true) end.current?.scrollIntoView({ block: 'end' });
  }, [turns, streamed, infoOpen, active]);
  // Read by the watcher below, which outlives a render.
  const pinned = useRef(false);
  pinned.current = !infoOpen && active?.highlight !== true;
  // A tab drawn while hidden cannot scroll, and a turn can grow after it is drawn (code, images, a part that opens);
  // the box is drawn once the summary is read, and from then on, when it or anything in it changes size, a reader following the chat stays at its newest turn.
  useEffect(() => {
    const box = scroller.current;
    if (box === null || typeof ResizeObserver === 'undefined') return;
    const follow = (): void => {
      if (following.current && pinned.current) end.current?.scrollIntoView({ block: 'end' });
    };
    const sizes = new ResizeObserver(follow);
    sizes.observe(box);
    for (const child of box.children) sizes.observe(child);
    const added = new MutationObserver((changes) => {
      for (const change of changes) for (const node of change.addedNodes) if (node instanceof Element) sizes.observe(node);
    });
    added.observe(box, { childList: true });
    return () => {
      added.disconnect();
      sizes.disconnect();
    };
  }, [summary === undefined]);

  // Opening a session reads it, and so does a turn that ends while it is open; a Mark unread holds until then.
  const unread = !beside && summary !== undefined && !isRead(summary.status);
  const lastRead = useRef<ReadMark | undefined>(undefined);
  useEffect(() => {
    if (summary === undefined || resource === undefined) return;
    const activity = activityOf(summary.status);
    const now = { resource, working: activity === 'running' || activity === 'input' };
    const marks = marksRead(lastRead.current, now);
    lastRead.current = now;
    if (marks && unread) hostBridge(host).dispatch(resource, { type: 'session/isReadChanged', isRead: true } as StateAction);
  }, [unread, resource, summary?.status]);

  // A session deleted from this page closes every tab of it; one deleted elsewhere says so, and offers to close.
  const gone = useStore<Gone>(resource === undefined ? undefined : gonePath(host, resource));
  const closeTab = useCallback((): void => {
    if (resource !== undefined) scena.surfaces.close(sessionKey(host, resource, apart));
  }, [scena, host, resource, apart]);
  useEffect(() => {
    if (gone === 'here') closeTab();
  }, [gone, closeTab]);
  const deleted = gone === undefined ? null : (
    <Alert tone="warning" title={t('sessions/deleted/title')}>
      {t('sessions/deleted/body')}
      {' '}
      <Button variant="link" label={t('sessions/deleted/close')} onClick={closeTab} />
    </Alert>
  );

  // A session archived while it is open closes its tab, unless the person chose to keep it.
  const archived = summary !== undefined && isArchived(summary.status);
  const wasArchived = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (summary === undefined || resource === undefined) return;
    if (closesOnArchive(wasArchived.current, archived, ARCHIVED_SESSION_OPEN.read(scena.store))) scena.surfaces.close(sessionKey(host, resource, apart));
    wasArchived.current = archived;
  }, [archived, resource, summary === undefined]);

  if (summary === undefined) {
    // Gone only once the read has answered: a session still being read is loading.
    if (gone !== undefined) return deleted!;
    if (session.state === undefined && session.error === null) return <PageAlert tone="info" message={t('sessions/chat/loading')} />;
    return <PageAlert tone="warning" message={t('sessions/chat/gone')} />;
  }
  /**
   * A page opened for one chat never swaps what it shows: it was opened to be
   * read beside another, so a chat picked on it opens as its own page. The
   * session's own default chat is the session's own page, wherever that is.
   */
  const openApart = (uri: string | undefined): void => {
    if (resource === undefined) return;
    const home = uri === undefined || uri === (session.state?.defaultChat ?? summary?.defaultChat);
    const title = subagentsOf(chat.state?.turns ?? [], chat.state?.activeTurn, session.state?.chats ?? [], chat.state?.backgroundWork).find((one) => one.chat === uri)?.title;
    void scena.commands.execute('ahp.openSession', home ? { host, resource } : {
      host,
      resource,
      chat: uri,
      detach: true,
      place: besidePlace(scena, host, resource),
      ...(title === undefined || title === '' ? {} : { title }),
    });
  };
  const pickChat = (uri: string | undefined): void => (apart === undefined ? setPicked(uri) : openApart(uri));
  // A subagent's chat opens here when it is this session's; another session's, as a bot's back session, opens that session.
  const openSubagent = (uri: string): void => {
    if ((session.state?.chats ?? []).some((one) => one.resource === uri)) {
      pickChat(uri);
      return;
    }
    const other = sessionOfChannel(uri);
    if (other !== null) void scena.commands.execute('ahp.openSession', { host, resource: other });
  };
  // A session with a bot's mark is a talk with that bot, whatever its provider: its Front shows only what is said, and its Back every step.
  const front = chosen === undefined || chosen === session.state?.defaultChat;
  const mark = front ? botMarkOf(summary._meta) ?? botMarkOf(session.state?._meta) : botMarkOf(chat.state?._meta);
  const openUsage = usageView.openUsage;
  // The header's buttons and the Raw view, the same on a session and on a chat with a bot, whose bubbles draw no calls to hide.
  const tools = (
    <SessionHeaderTools
      host={host}
      summary={summary}
      session={session.state}
      chat={chat.state}
      chatUri={chatUri}
      onChat={pickChat}
      onSubagent={openSubagent}
      pageKey={sessionKey(host, summary.resource, apart)}
      {...(home.state === undefined ? {} : { home: home.state })}
      raw={raw}
      onRaw={setRaw}
      info={{ open: infoOpen, onToggle: () => toggleInfo(!infoOpen) }}
      {...(mark === undefined || raw ? { filter: { open: filter !== null, onToggle: toggleFilter } } : {})}
      {...(openUsage === undefined ? {} : { onUsage: openUsage })}
      {...(mark === undefined ? { calls: { hidden: callsHidden, onHidden: setCallsHidden } } : { bot: mark })}
    />
  );
  const kept = (matches ?? []).reduce((sum, one) => sum + one.count, activeMatch?.count ?? 0);
  const total = (matches ?? []).reduce((sum, one) => sum + one.total, activeMatch?.total ?? 0);
  let count = '';
  if (active === null) count = '';
  else if (!active.highlight) count = t('sessions/filter/kept', { count: kept, total });
  else if (marked === 0) count = t('sessions/filter/noMatch');
  else count = t('sessions/filter/place', { n: (((current % marked) + marked) % marked) + 1, count: marked });
  const filterBar: ReactNode = filter === null ? null : (
    <FilterBar
      value={filter}
      onChange={(next) => changeFilter(next)}
      types={STEP_TYPES.map((one) => ({ value: one, label: t(`sessions/filter/types/${one}`) }))}
      count={count}
      onPrevious={() => setCurrent((at) => at - 1)}
      onNext={() => setCurrent((at) => at + 1)}
      onClear={() => changeFilter(EMPTY_FILTER)}
    />
  );
  // Drawn inside the page's session host and folder, which both pages provide.
  const rawView = raw && chat.state !== undefined ? (
    <>
      {mark === undefined ? null : filterBar}
      <RawView turns={rawOf(chat.state.turns, chat.state.activeTurn)} filter={active} spawned={spawned} onOpenChat={openSubagent} />
    </>
  ) : null;
  // Over the composer: that the session was deleted, what the host refused of this page, and an agent that is off.
  const agentOffNotice = off === undefined || provider === undefined ? null : (
    <Alert tone={off === 'paused' ? 'warning' : 'info'}>
      {t(`sessions/agentOff/${off}`, { name: rows.find((one) => one.id === provider)?.name || provider })}
      {' '}
      <Button variant="link" onClick={() => void scena.commands.execute('ahp.openAgent', { host, provider })}>{t('sessions/agentOff/open')}</Button>
    </Alert>
  );
  const refusedActions = refused.others.length === 0 ? null : <RefusedActions refusals={refused.others} onDismiss={dismiss} />;
  const composerNotice: ReactNode = deleted === null && refusedActions === null && agentOffNotice === null ? null : (
    <>
      {deleted}
      {refusedActions}
      {agentOffNotice}
    </>
  );
  // A bot's chat says no agent is off, as before; only what was deleted or refused.
  const botNotice: ReactNode = deleted === null && refusedActions === null ? null : <>{deleted}{refusedActions}</>;
  // Where a refused message would have been: at the end of the transcript.
  const refusedView: ReactNode = refused.messages.length === 0 ? null : refused.messages.map((shown) => (
    <RefusedMessageView
      key={`${shown.refusal.channel}\u0000${String(shown.refusal.clientSeq)}`}
      shown={shown}
      onEdit={() => editRefused(shown)}
      onAgain={() => sendAgain(shown)}
      onDismiss={() => dismiss(shown.refusal)}
    />
  ));
  if (mark !== undefined) {
    // A bot's bubble draws a question or an approval as a transcript part, which reads the session's host and folder.
    return (
      <SessionHostContext.Provider value={host}>
        <ChatContext.Provider value={chatUri ?? null}>
          <WorkspaceContext.Provider value={summary.workingDirectories?.[0] ?? null}>
            <PicturesContext.Provider value={shared}>
              <BotChat host={host} mark={mark} summary={summary} session={session} chat={chat} chatUri={chatUri} send={send} tools={tools} rawView={rawView} refused={refusedView} notice={botNotice} blocked={gone !== undefined} />
            </PicturesContext.Provider>
            {gallery === null ? null : (
              <Gallery pictures={pictures} at={pictures.findIndex((one) => one.key === gallery)} host={host} urls={urls} onClose={() => setGallery(null)} />
            )}
          </WorkspaceContext.Provider>
        </ChatContext.Provider>
      </SessionHostContext.Provider>
    );
  }
  const activity = activityOf(summary.status);
  const lifecycle = String(session.state?.lifecycle ?? 'ready');
  const doing = chat.state?.activity ?? summary.activity;

  return (
    <ChatView
      scrollRef={scroller}
      onScroll={(event) => {
        // Scrolling the info says nothing of where the chat is read.
        if (infoOpen || active !== null) return;
        const box = event.currentTarget;
        following.current = box.scrollHeight - box.scrollTop - box.clientHeight < 48;
        setBelow(!following.current);
      }}
      head={(
        <>
          {/* Two lines at any width: the title, then the line that says what the session is doing; see session-head.css. */}
          <div className="web-session-head">
            <div className="web-session-head__grid">
              <div className="web-session-head__title" title={sessionName}>
                <Text variant="h2" text={sessionName} />
              </div>
              {tools}
              <div className="web-session-head__line">
                <HeaderLine
                  host={host}
                  summary={summary}
                  chat={chat.state}
                  model={chat.state?.turns.at(-1)?.message.model?.id}
                  lastUsage={chat.state?.turns.at(-1)?.usage}
                  usage={usage}
                  activity={activity}
                  doing={doing}
                  open={infoOpen}
                  onToggle={() => toggleInfo(!infoOpen)}
                />
              </div>
            </div>
          </div>
          {filterBar}
        </>
      )}
      below={(
        <>
          {below && !infoOpen && active === null ? (
            <ToEnd
              label={t('sessions/chat/toEnd')}
              onClick={() => {
                following.current = true;
                setBelow(false);
                end.current?.scrollIntoView({ block: 'end' });
              }}
            />
          ) : null}
          {usageView.dialog}
        </>
      )}
      composer={chat.state === undefined || chatUri === undefined ? null : (
        <Composer
          host={host}
          chatUri={chatUri}
          activeId={chat.state.activeTurn?.id}
          activeStart={chat.state.activeTurn?.startedAt}
          queued={chat.state.queuedMessages}
          steering={chat.state.steeringMessage}
          draft={chat.state.draft}
          lastModel={chat.state.turns.at(-1)?.message.model?.id}
          lastAgent={(chat.state.activeTurn ?? chat.state.turns.at(-1))?.message.agent?.uri}
          lastUsage={chat.state.turns.at(-1)?.usage}
          usage={usage}
          config={session.state?.config}
          chatProvider={chat.state.provider}
          chatConfig={chat.state.config}
          back={backOf(session.state?._meta ?? summary._meta, session.state?.defaultChat ?? summary.defaultChat, chatUri, chatOrigin ?? chat.state.origin)}
          customizations={session.state?.customizations}
          changesets={session.state?.changesets}
          backgroundWork={chat.state.backgroundWork}
          summary={summary}
          send={send}
          blocked={off !== undefined || gone !== undefined}
          {...(composerNotice === null ? {} : { notice: composerNotice })}
          {...(infoOpen ? { onEngage: () => toggleInfo(false) } : {})}
          onInfo={flipInfo}
        />
      )}
    >
      {lifecycle === 'creating' ? <Spinner label={t('sessions/chat/starting')} /> : null}
      {lifecycle === 'failed' ? <Alert tone="danger" title={t('sessions/chat/notStarted')} message={session.state?.creationError?.message ?? t('sessions/chat/noReason')} /> : null}
      {session.error === null ? null : <Alert tone="danger" title={t('sessions/chat/sessionUnreadable')} message={session.error} />}
      {chat.error === null ? null : <Alert tone="danger" title={t('sessions/chat/chatUnreadable')} message={chat.error} />}
      {chatUri !== undefined && chat.state === undefined && chat.error === null ? <Spinner label={t('sessions/chat/reading')} /> : null}
      {infoOpen ? <SessionInfo host={host} summary={summary} session={session.state} chat={chat.state} chatUri={chatUri} usage={usage} onTool={showTool} /> : (
        <>
          {chatUri === undefined || chat.state?.turnsNextCursor === undefined ? null : (
            <OlderTurns host={host} chatUri={chatUri} cursor={chat.state.turnsNextCursor} {...(active === null ? {} : { note: t('sessions/filter/older') })} />
          )}
          <SessionHostContext.Provider value={host}>
            <PicturesContext.Provider value={shared}>
            <ChatContext.Provider value={chatUri ?? null}>
              <WorkspaceContext.Provider value={summary.workingDirectories?.[0] ?? null}>
                {rawView ?? (
                  <>
                    {chat.state?.turns.map((turn, at) => {
                      const match = matches?.[at];
                      if (match !== undefined && !active!.highlight && match.count === 0) return null;
                      return <TurnView key={turn.id} turn={turn} live={false} send={send} session={resource} origins={origins} onSource={openSource} hideCalls={callsHidden} {...authorOf(posters[at], heads[at] === true)} {...(match === undefined ? {} : { match, only: !active!.highlight, number: at + 1 })} />;
                    })}
                    {chat.state?.activeTurn === undefined || (activeMatch !== undefined && !active!.highlight && activeMatch.count === 0) ? null : (
                      <TurnView turn={chat.state.activeTurn} live send={send} session={resource} origins={origins} onSource={openSource} open={open} hideCalls={callsHidden} {...authorOf(activePoster, activeHeads)} {...(activeMatch === undefined ? {} : { match: activeMatch, only: !active!.highlight, number: turns + 1 })} />
                    )}
                    {refusedView}
                    {active !== null && !active.highlight && kept === 0 ? <Note>{t('sessions/filter/none')}</Note> : null}
                  </>
                )}
              </WorkspaceContext.Provider>
            </ChatContext.Provider>
            </PicturesContext.Provider>
          </SessionHostContext.Provider>
          {gallery === null ? null : (
            <Gallery pictures={pictures} at={pictures.findIndex((one) => one.key === gallery)} host={host} urls={urls} onClose={() => setGallery(null)} />
          )}
          {chat.state !== undefined && turns === 0 && chat.state.activeTurn === undefined && refused.messages.length === 0 ? <Note>{t('sessions/chat/empty')}</Note> : null}
        </>
      )}
      <div ref={end} />
    </ChatView>
  );
}
