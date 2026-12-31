import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { PlusIcon } from '../../ui/display/PlusIcon.js';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Button, MessageBox, MessageText, Pill, RowButton, useChatPicker } from '../../ui/index.js';
import type { HostCtx, PickerAction } from '@softov/scena/types';
import type {
  AgentInfo,
  BackgroundWork,
  Changeset,
  ChatConfigState,
  Customization,
  JsonPrimitive,
  Message,
  MessageAttachment,
  PendingMessage,
  SessionConfigState,
  SessionSummary,
  StateAction,
  UsageInfo,
} from '@microsoft/agent-host-protocol';
import { ahpPaths, hostBridge } from '../../bridges/data.js';
import { folderLabel, newId } from '../../bridges/words.js';
import type { Send } from './Parts.js';
import { pendingOf } from './pending.js';
import { pillCloses } from './pills.js';
import { isArchived, ringOf } from './status.js';
import { AgentPicker } from './AgentPicker.js';
import { customAgents } from './custom-agents.js';
import {
  attachComposer,
  COMPOSER_SLOT,
  CUSTOM_AGENT_COMMAND,
  ARTIFACTS_COMMAND,
  PULL_REQUESTS_COMMAND,
  SHELLS_COMMAND,
  REFERENCES_COMMAND,
  composerPath,
  optionCommandId,
  pickable,
  registerOptionCommands,
  showsPill,
  type ChangedFile,
  typeTrigger,
  type ComposerApi,
  type Option,
} from './composer-commands.js';
import { useChangeset } from '../changes/changeset.js';
import { isApprovals, modelLabels, rowLabels, settingLabels } from './pill-labels.js';
import { modelConfig, modelOptions, picksOfDraft, type ModelPicks } from './model-options.js';
import { contextReadout, footerSide } from './footer.js';
import type { UsageMeta } from '../../bridges/usage-meta.js';
import { firstScope, scopesOf } from '../changes/words.js';
import { EMOJIcon } from '../emojis.js';
import { attachmentPath, fromFiles, resourceAttachment, sameAttachment, withRanges, withToken } from './attachments.js';
import { AddButton, Attached } from './Attached.js';
import { useComposerDrop } from './composer-drop.js';
import { confirm, failed, warn } from '../../shell/notify/index.js';
import { COMPOSER_FOCUS, hostCommands, registerHostCommands, type HostCommand } from './host-commands.js';
import { useAgentIconSrc } from '../agents/icons.js';
import { shellsOf } from './shell-list.js';
import { ShellsPill } from './Shells.js';
import { allMerged, closeMerged, pullRequestsOf, readMergedClosed } from './pull-requests.js';
import { MergedBanner, PullRequestPill } from './PullRequests.js';
import { ArtifactsPill } from './ArtifactsPill.js';
import { artifactPills } from './artifact-list.js';
import { refKey } from '../../bridges/hosts.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { readChoice, writeChoice } from '../../shell/explorer/choice.js';
import { plural } from '../../i18n/locales.js';
import { chatProviderOf, chatSettings, settingAction } from './chat-provider.js';
import type { BotMark } from '../bots/chat/mark.js';
import { Bood } from '../bots/Bood.js';
import './composer.css';

/** Tells one composer from another in the store's focus path. */
let composers = 0;

/** Where the box stops growing and starts scrolling, in pixels. */
const COMPOSER_MAX = 260;
/** The prefixes the picker answers to. Module level: an inline array re-renders forever. */
const PREFIXES = ['/', '@'];
/** How long typing rests before the draft is saved on the host. */
const DRAFT_DELAY = 800;

/** Grow the box to its text, up to the ceiling. The height is cleared first, or it only ever grows. */
export function fitToText(area: HTMLTextAreaElement | null): void {
  if (area === null) return;
  area.style.height = 'auto';
  area.style.height = `${Math.min(area.scrollHeight, COMPOSER_MAX)}px`;
}

/** A user message, with the model and its options, the custom agent and attachments when there are any. */
export function messageOf(text: string, model: string | undefined, attachments: MessageAttachment[], agent?: string, config?: Record<string, JsonPrimitive>): Message {
  return {
    text,
    origin: { kind: 'user' },
    ...(model === undefined ? {} : { model: config === undefined ? { id: model } : { id: model, config } }),
    ...(agent === undefined ? {} : { agent: { uri: agent } }),
    ...(attachments.length === 0 ? {} : { attachments: withRanges(text, attachments) }),
  } as Message;
}

/** Where the browser keeps whether the composer is folded. */
const FOLDED_KEY = 'ahpw.composerFolded';

/**
 * The composer of one chat: the box, its `/` and `@` picker, the settings row,
 * and send, queue, steer and stop. Folded, it is one line: the `+`, the
 * draft's first line or the agent and model, what waits, and send or stop.
 */
export const Composer = memo(function Composer({ host, chatUri, activeId, activeStart, queued: held, steering: steeringProp, draft, lastModel, lastAgent, lastUsage, usage, config, chatProvider, chatConfig, back, changesets, customizations, backgroundWork, summary, send, placeholder, steers = false, blocked = false, notice, onEngage, onInfo }: {
  /** The session's host. */
  host: string;
  chatUri: string;
  activeId: string | undefined;
  activeStart: string | undefined;
  queued: PendingMessage[] | undefined;
  steering: PendingMessage | undefined;
  draft: Message | undefined;
  lastModel: string | undefined;
  /** The custom agent of the chat's latest turn, which the Agent pill shows until another is chosen, as VS Code does. */
  lastAgent?: string | undefined;
  /** The last turn's usage, for the context readout beside the model. */
  lastUsage: UsageInfo | undefined;
  /** What the session says of its usage, which the readout reads first. */
  usage?: UsageMeta;
  config: SessionConfigState | undefined;
  /** The chat's own agent provider, where the host names one apart from the session's. */
  chatProvider?: string | undefined;
  /** The chat's own config: its schema, where its provider is not its session's, and its values. */
  chatConfig?: ChatConfigState | undefined;
  /** The bot whose Back this chat is, which a pill names: a change here sets this chat, not the bot. */
  back?: BotMark | undefined;
  /** The session's changesets: Add context lists the files of the first, the one the Changes pane opens on. */
  changesets: readonly Changeset[] | undefined;
  /** The session's customizations, whose custom agents the Agent picker lists. */
  customizations?: readonly Customization[] | undefined;
  /** The chat's background work, whose shells the composer lists. */
  backgroundWork?: readonly BackgroundWork[] | undefined;
  summary: SessionSummary;
  send: Send;
  /** The box's prompt, in place of the agent's; a chat with a bot names the bot. */
  placeholder?: string;
  /** Whether a message sent while a turn runs always steers it, as a bot's chat does, rather than waiting its turn. */
  steers?: boolean;
  /** Whether the session's agent takes no message now, as a paused or disabled one: send, steer and queue are off. */
  blocked?: boolean;
  /** Drawn over the box, folded or not, as why it takes no message. */
  notice?: ReactNode;
  /** Called when the person turns to the composer: its text takes focus, or it unfolds. */
  onEngage?: () => void;
  /** Shows the session's info in place of its chat, or the chat again: what `/session.info` does. */
  onInfo?: () => void;
}): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const agents = useStore<AgentInfo[]>(ahpPaths(host).agents) ?? [];
  // The chat's own provider where it has one, as a bot's Back runs the bot's agent in the Front's session.
  const provider = chatProviderOf(chatProvider, summary.provider);
  const foreign = provider !== summary.provider;
  const agent = agents.find((one) => one.provider === provider);
  const agentImage = useAgentIconSrc(useMemo(() => [host], [host]))(host, provider);
  const path = useMemo(() => composerPath(host, chatUri), [host, chatUri]);
  const [focus] = useState(() => `composer-${++composers}`);
  const folder = summary.workingDirectories?.[0];

  const [text, setText] = useState(() => draft?.text ?? '');
  const [caret, setCaret] = useState<number | null>(null);
  const [model, setModel] = useState<string | undefined>(() => draft?.model?.id ?? lastModel);
  const [customAgent, setCustomAgent] = useState<string | undefined>(() => draft?.agent?.uri ?? lastAgent);
  // The person's picks for each model's own options, kept per model so a glance at another model loses nothing.
  const [modelPicks, setModelPicks] = useState<ModelPicks>(() => picksOfDraft(draft?.model));
  // A chat on another provider than its session's lists that provider's own agents: the session's are its provider's.
  const agentsOfSession = useMemo(() => customAgents(foreign ? agent?.customizations : customizations), [foreign, agent, customizations]);
  const [attachments, setAttachments] = useState<MessageAttachment[]>(() => draft?.attachments ?? []);
  const area = useRef<HTMLTextAreaElement>(null);

  const active = activeId === undefined ? undefined : { id: activeId, startedAt: activeStart ?? '' };
  const { queued, steering } = pendingOf(held, steeringProp);
  const shells = useMemo(() => shellsOf(backgroundWork), [backgroundWork]);
  const pullRequests = useMemo(() => pullRequestsOf(summary._meta), [summary._meta]);
  const { artifacts, references } = useMemo(() => artifactPills(summary._meta), [summary._meta]);
  const removesArtifacts = (useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS).removesArtifacts === true;
  const sessionKey = refKey(host, summary.resource);
  // Bumped when the merged banner is closed, so the kept list is read again.
  const [closedMerged, setClosedMerged] = useState(0);
  const mergedOpen = useMemo(
    () => allMerged(pullRequests) && !isArchived(summary.status) && !readMergedClosed().includes(sessionKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pullRequests, summary.status, sessionKey, closedMerged],
  );
  // Asked first: one click on a picker row is easy to make by mistake, and nothing shows afterwards that an entry left.
  const removeArtifact = (artifactId: string, name?: string): void => {
    void confirm({
      title: t('sessions/artifacts/removeTitle', { name: name ?? artifactId }),
      body: t('sessions/artifacts/removeBody'),
      confirmLabel: t('sessions/artifacts/removeConfirm'),
      tone: 'danger',
    }).then((yes) => {
      if (!yes) return;
      hostBridge(host).request('vscode/removeSessionArtifact' as never, { session: summary.resource, artifactId } as never)
        .catch((error: unknown) => failed(name === undefined ? t('sessions/pullRequests/removeFailed') : t('sessions/artifacts/removeFailed', { name }), error));
    });
  };
  // Folded or not, kept per browser; it opens unfolded.
  const [folded, setFolded] = useState(() => readChoice(FOLDED_KEY, ['open', 'folded'], 'open') === 'folded');
  // The folded line's `+` unfolds the composer with its Add context menu open.
  const [addOnUnfold, setAddOnUnfold] = useState(false);

  useEffect(() => fitToText(area.current), [text]);

  // Whether the person changed the draft since it was last cleared, so a mount alone does not save it.
  const typed = useRef(false);

  const focusCaret = useCallback((position: number) => {
    setCaret(position);
    requestAnimationFrame(() => {
      const element = area.current;
      if (element === null) return;
      element.focus();
      element.setSelectionRange(position, position);
    });
  }, []);

  const attach = useCallback((picked: MessageAttachment): void => {
    typed.current = true;
    setAttachments((held) => (held.some((one) => sameAttachment(one, picked)) ? held : [...held, picked]));
  }, []);

  // Files from this computer go inside the message.
  const files = useRef<HTMLInputElement>(null);
  const upload = useCallback(async (list: FileList | null): Promise<void> => {
    const got = await fromFiles(Array.from(list ?? []));
    for (const one of got.attached) attach(one);
    if (got.refused.length > 0) warn(t('sessions/upload/notAttached'), { description: t('sessions/upload/refused', { names: got.refused.join(', ') }) });
  }, [attach, t]);

  // A drop: a host file attaches, or with Shift goes in as `@path` text; this computer's files attach as content.
  const insert = useCallback((words: string): void => {
    const at = caretRef.current ?? textRef.current.length;
    const before = textRef.current.slice(0, at);
    const lead = before === '' || /\s$/.test(before) ? '' : ' ';
    typed.current = true;
    setText(`${before}${lead}${words}${textRef.current.slice(at)}`);
    focusCaret(before.length + lead.length + words.length);
  }, [focusCaret]);
  const drop = useComposerDrop({ host, own: summary.resource, attach, insert, upload: (list) => void upload(list) });

  // `@` asks the host what the text so far can refer to.
  const textRef = useRef(text);
  textRef.current = text;
  const caretRef = useRef(caret);
  // The command whose list a pill opened, until the person types.
  const fromPill = useRef<string | undefined>(undefined);
  caretRef.current = caret;
  const mentions = useCallback(async (): Promise<PickerAction[]> => {
    const said = textRef.current;
    try {
      const found = await hostBridge(host).request('completions', { kind: 'userMessage', channel: chatUri, text: said, offset: caretRef.current ?? said.length } as never);
      return (found as { items: { insertText: string; attachment: MessageAttachment }[] }).items.map((item) => {
        const where = attachmentPath(item.attachment, folder);
        return {
          title: item.insertText.replace(/^@/, ''),
          ...(where === undefined ? {} : { description: where }),
          onSelect: (ctx: HostCtx) => {
            ctx.replaceActiveToken(`${item.insertText} `);
            attach(withToken(item.attachment, item.insertText));
          },
        };
      });
    } catch {
      // A host that cannot answer leaves the path to be typed by hand.
      return [];
    }
  }, [chatUri, folder, attach]);

  // The host's own `/` commands for this chat, asked once.
  const [commands, setCommands] = useState<HostCommand[]>([]);
  useEffect(() => {
    let alive = true;
    void hostBridge(host).request('completions', { kind: 'userMessage', channel: chatUri, text: '/', offset: 1 } as never)
      .then((found) => { if (alive) setCommands(hostCommands(found)); })
      .catch(() => { if (alive) setCommands([]); });
    return () => { alive = false; };
  }, [chatUri]);
  useEffect(() => {
    const registration = registerHostCommands(scena, focus, commands, COMPOSER_SLOT, attach);
    return () => registration.dispose();
  }, [scena, focus, commands, attach]);

  // While the + menu is open, the @ or / list under the box waits, so the two never overlap.
  const [adding, setAdding] = useState(false);
  const picker = useChatPicker({
    input: text,
    setInput: setText,
    caretIndex: caret,
    panelDataContext: path,
    slashSlot: COMPOSER_SLOT,
    prefixes: PREFIXES,
    mentionProvider: mentions,
    onCaretChange: focusCaret,
  });

  // The settings the host lets change mid-session, read fresh whenever a command asks: the chat's own where it has its own schema.
  const settings = useMemo(() => chatSettings(config, chatConfig), [config, chatConfig]);
  const sessionOptions: Option[] = settings.options;
  // The chosen model's own options, as effort, after the session's; a key the session already draws is not drawn twice.
  const modelSchema = model === undefined ? undefined : agent?.models.find((one) => one.id === model)?.configSchema;
  const picks = model === undefined ? undefined : modelPicks[model];
  const options: Option[] = useMemo(() => [
    ...sessionOptions,
    ...modelOptions(modelSchema, picks, new Set(sessionOptions.filter(showsPill).map((one) => one.key))),
  ], [sessionOptions, modelSchema, picks]);
  const modelSelection = useMemo(() => modelConfig(options, picks), [options, picks]);

  // The draft goes to the host once typing rests, so a reload or another client finds it.
  useEffect(() => {
    if (!typed.current) return;
    const timer = window.setTimeout(() => {
      const next = text.trim() === '' && attachments.length === 0 ? undefined : messageOf(text, model, attachments, customAgent, modelSelection);
      hostBridge(host).dispatch(chatUri, { type: 'chat/draftChanged', draft: next } as StateAction);
    }, DRAFT_DELAY);
    return () => window.clearTimeout(timer);
  }, [text, model, attachments, customAgent, modelSelection, chatUri]);

  const stop = useCallback((): void => {
    if (activeId === undefined) return;
    const started = Date.parse(activeStart ?? '');
    send({ type: 'chat/turnCancelled', turnId: activeId, duration: Number.isNaN(started) ? 0 : Math.max(0, Date.now() - started) } as StateAction);
  }, [activeId, activeStart, send]);

  const models = useMemo(() => (agent?.models ?? []).map((one) => ({ id: one.id, name: one.name })), [agent]);

  const changes = useChangeset(host, useMemo(() => firstScope(scopesOf(changesets))?.uri, [changesets]));
  // A deleted file has nothing left to read.
  const changed: ChangedFile[] = useMemo(() => changes.files
    .filter((one) => one.status !== 'deleted')
    .map((one) => ({ title: one.name, description: one.dir, attachment: resourceAttachment(one.file, false) })), [changes.files]);
  const api = useRef<ComposerApi | null>(null);
  api.current = {
    models: () => models,
    model: () => model,
    setModel: (id) => {
      typed.current = true;
      setModel(id);
    },
    customAgents: () => agentsOfSession,
    customAgent: () => customAgent,
    setCustomAgent: (uri) => {
      typed.current = true;
      setCustomAgent(uri);
    },
    provider: () => provider,
    options: () => options,
    setOption: (key, value) => {
      // A model's own option rides on the next message; nothing is dispatched until a turn carries it.
      if (model !== undefined && options.some((one) => one.model === true && one.key === key)) {
        const id = model;
        typed.current = true;
        setModelPicks((held) => ({ ...held, [id]: { ...held[id], [key]: value as JsonPrimitive } }));
        return;
      }
      hostBridge(host).dispatch(settings.target === 'chat' ? chatUri : summary.resource, settingAction(settings.target, key, value));
    },
    running: () => active !== undefined,
    stop,
    session: () => summary.resource,
    host: () => host,
    attach,
    type: (prefix) => {
      const next = typeTrigger(textRef.current, caretRef.current ?? textRef.current.length, prefix);
      typed.current = true;
      setText(next.text);
      focusCaret(next.caret);
    },
    upload: () => files.current?.click(),
    changed: () => changed,
    ...(onInfo === undefined ? {} : { toggleInfo: onInfo }),
    chat: () => chatUri,
    edit: (message) => {
      typed.current = true;
      setText(message.text);
      setAttachments(message.attachments ?? []);
      if (message.model?.id !== undefined) setModel(message.model.id);
      if (message.agent?.uri !== undefined) setCustomAgent(message.agent.uri);
      if (message.model !== undefined) setModelPicks(picksOfDraft(message.model));
      if (folded) fold(false);
      focusCaret(message.text.length);
    },
    shells: () => shells,
    pullRequests: () => pullRequests,
    artifacts: () => artifacts,
    references: () => references,
    ...(folder === undefined ? {} : { folder: () => folder }),
    removesArtifacts: () => removesArtifacts,
    removeArtifact,
  };
  useEffect(() => attachComposer(path, {
    models: () => api.current?.models() ?? [],
    model: () => api.current?.model(),
    setModel: (id) => api.current?.setModel(id),
    customAgents: () => api.current?.customAgents() ?? [],
    customAgent: () => api.current?.customAgent(),
    setCustomAgent: (uri) => api.current?.setCustomAgent(uri),
    provider: () => api.current?.provider() ?? provider,
    options: () => api.current?.options() ?? [],
    setOption: (key, value) => api.current?.setOption(key, value),
    running: () => api.current?.running() ?? false,
    stop: () => api.current?.stop(),
    session: () => api.current?.session() ?? '',
    host: () => api.current?.host() ?? host,
    attach: (attachment) => api.current?.attach(attachment),
    type: (prefix) => api.current?.type(prefix),
    upload: () => api.current?.upload(),
    changed: () => api.current?.changed() ?? [],
    ...(onInfo === undefined ? {} : { toggleInfo: () => api.current?.toggleInfo?.() }),
    chat: () => api.current?.chat?.() ?? chatUri,
    edit: (message) => api.current?.edit?.(message),
    shells: () => api.current?.shells?.() ?? [],
    pullRequests: () => api.current?.pullRequests?.() ?? [],
    artifacts: () => api.current?.artifacts?.() ?? [],
    references: () => api.current?.references?.() ?? [],
    folder: () => api.current?.folder?.(),
    removesArtifacts: () => api.current?.removesArtifacts?.() ?? false,
    removeArtifact: (artifactId, name) => api.current?.removeArtifact?.(artifactId, name),
  // Only whether the page has an info matters here; the call itself is read through `api`.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [path, onInfo === undefined]);

  // Keyed on which settings exist, not their values, so a value changing does not tear down an open list.
  const shape = options.map((one) => one.key).join('\n');
  useEffect(() => {
    const registration = registerOptionCommands(scena, options);
    return () => registration.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scena, shape]);

  function openCommand(id: string): void {
    // A second click on the pill closes its list, as Esc does.
    if (pillCloses(fromPill.current, id, picker.menuVisible)) {
      fromPill.current = undefined;
      picker.closeMenu();
      return;
    }
    fromPill.current = id;
    const position = picker.openCommand(id);
    focusCaret(position ?? area.current?.value.length ?? text.length);
  }

  function clear(): void {
    setText('');
    setAttachments([]);
    typed.current = false;
    hostBridge(host).dispatch(chatUri, { type: 'chat/draftChanged', draft: undefined } as unknown as StateAction);
  }

  function submit(kind: 'send' | 'steer'): void {
    const said = text.trim();
    if (said === '' || blocked) return;
    const message = messageOf(said, model, attachments, customAgent, modelSelection);
    if (active === undefined) {
      send({ type: 'chat/turnStarted', turnId: newId(), startedAt: new Date().toISOString(), message } as StateAction);
    } else if (kind === 'steer' || steers) {
      send({ type: 'chat/pendingMessageSet', kind: 'steering', id: newId(), message } as StateAction);
    } else {
      send({ type: 'chat/pendingMessageSet', kind: 'queued', id: newId(), message } as StateAction);
    }
    clear();
  }

  const modelName = models.find((one) => one.id === model)?.name ?? model;
  const fold = (next: boolean, add = false): void => {
    setFolded(next);
    writeChoice(FOLDED_KEY, next ? 'folded' : 'open');
    if (next) return;
    onEngage?.();
    if (add) setAddOnUnfold(true);
    else focusCaret(text.length);
  };
  // Send while nothing runs, or while a bot's chat steers with what is typed; else stop.
  const round = active === undefined || (steers && text.trim() !== '') ? (
    <Button variant="filled" shape="round" size="md" ariaLabel={t('sessions/composer/send')} title={t('sessions/composer/sendHint')} disabled={blocked || text.trim() === ''} onClick={() => submit('send')}>{EMOJIcon.send}</Button>
  ) : (
    <Button variant="filled" shape="round" size="md" ariaLabel={t('sessions/commands/stop')} title={t('sessions/composer/stopHint')} onClick={stop}>{EMOJIcon.stop}</Button>
  );
  // The merged banner, over the composer box and over the folded line alike.
  const mergedBanner = mergedOpen ? (
    <MergedBanner
      pullRequests={pullRequests}
      onArchive={() => hostBridge(host).dispatch(summary.resource, { type: 'session/isArchivedChanged', isArchived: true } as StateAction)}
      onClose={() => { closeMerged(sessionKey); setClosedMerged((was) => was + 1); }}
    />
  ) : null;

  if (folded) {
    const said = text.trim().split('\n')[0] ?? '';
    const agentName = agent?.displayName ?? provider;
    const waiting = queued.length + (steering === undefined ? 0 : 1);
    return (
      <div className="web-composer">
        {mergedBanner}
        {notice}
        <MessageBox folded ring={ringOf(summary.status)}>
          <Button variant="tool" shape="round" size="xs" ariaLabel={t('sessions/context/title')} title={t('sessions/context/title')} onClick={() => fold(false, true)}>
            <PlusIcon />
          </Button>
          <RowButton muted={said === ''} center title={t('sessions/composer/unfold')} onClick={() => fold(false)}>
            {agentImage === undefined
              ? <span className="web-composer__agent-icon" aria-hidden="true">{EMOJIcon.agents}</span>
              : <img className="web-composer__agent-icon" src={agentImage} alt="" />}
            {said === '' ? `${agentName} \u{00B7} ${modelName ?? t('sessions/values/default')}` : said}
          </RowButton>
          {waiting === 0 ? null : <Pill label={plural('sessions/composer/waiting', waiting)} />}
          {round}
        </MessageBox>
      </div>
    );
  }
  const readout = contextReadout(agent?.models.find((one) => one.id === model), lastUsage, usage?.context);
  const pills = options.filter(showsPill);
  // In the box: Approvals on the left, the model's side on the right. Every other session setting, as Sandbox, on the row under it.
  const below = pills.filter((option) => footerSide(option) === 'left' && !isApprovals(option));
  const settingPill = (option: Option): ReactElement => (
    <Pill
      key={option.key}
      {...settingLabels(option)}
      title={option.schema.description ?? option.schema.title}
      {...(option.schema.type === 'boolean' ? { on: (option.value ?? option.schema.default) === true } : {})}
      {...(pickable(option.schema) ? { menu: true, onClick: () => openCommand(optionCommandId(option.key)) } : {})}
    />
  );

  return (
    <div className="web-composer">
      {picker.pickerNode === null || adding ? null : <div className="web-composer__picker">{picker.pickerNode}</div>}

      {steering === undefined && queued.length === 0 ? null : (
        <ul className="web-composer__queue">
          {steering === undefined ? null : (
            <li>
              <Pill label={t('sessions/composer/steering')} on />
              <span className="web-composer__queued">{steering.message.text}</span>
              <Button label={t('sessions/composer/remove')} size="sm" onClick={() => send({ type: 'chat/pendingMessageRemoved', kind: 'steering', id: steering.id } as StateAction)} />
            </li>
          )}
          {queued.map((one, index) => (
            <li key={one.id}>
              <Pill label={t('sessions/composer/next', { number: index + 1 })} />
              <span className="web-composer__queued">{one.message.text}</span>
              {/* The same id and message as steering: the host moves the entry out of the queue. */}
              {active === undefined ? null : <Button label={t('sessions/composer/sendNow')} size="sm" onClick={() => send({ type: 'chat/pendingMessageSet', kind: 'steering', id: one.id, message: one.message } as StateAction)} />}
              <Button label={t('sessions/composer/remove')} size="sm" onClick={() => send({ type: 'chat/pendingMessageRemoved', kind: 'queued', id: one.id } as StateAction)} />
            </li>
          ))}
        </ul>
      )}

      <div className="web-composer__where">
        {folder === undefined ? null : (
          <Pill
            label={`${EMOJIcon.folder} ${folderLabel(folder)}`}
            title={t('sessions/composer/folderHint')}
            onClick={() => void scena.commands.execute('ahp.revealFolder', { host, uri: folder })}
          />
        )}
        <Pill
          label={agentImage === undefined ? `${EMOJIcon.agents} ${agent?.displayName ?? provider}` : agent?.displayName ?? provider}
          image={agentImage}
          title={agent?.description === undefined || agent.description === '' ? t('sessions/composer/agentHint') : `${agent.description}\n${t('sessions/composer/agentOpen')}`}
          onClick={() => void scena.commands.execute('ahp.openAgent', { host, provider })}
        />
        {back === undefined ? null : (
          <Pill
            label={back.name}
            lead={<Bood body={back.body} color={back.color} width={16} still />}
            title={t('sessions/composer/backHint', { name: back.name })}
            onClick={() => void scena.commands.execute('ahp.openBot', { host, slug: back.bot, name: back.name })}
          />
        )}
        {shells.length === 0 ? null : <ShellsPill count={shells.length} onOpen={() => openCommand(SHELLS_COMMAND)} />}
        {pullRequests.length === 0 ? null : <PullRequestPill pullRequests={pullRequests} onOpen={() => openCommand(PULL_REQUESTS_COMMAND)} />}
        {artifacts.length === 0 ? null : <ArtifactsPill kind="artifacts" count={artifacts.length} onOpen={() => openCommand(ARTIFACTS_COMMAND)} />}
        {references.length === 0 ? null : <ArtifactsPill kind="references" count={references.length} onOpen={() => openCommand(REFERENCES_COMMAND)} />}
        <Button variant="quiet" size="xs" ariaLabel={t('sessions/composer/fold')} title={t('sessions/composer/fold')} onClick={() => fold(true)}>{EMOJIcon.caretDown}</Button>
      </div>

      {mergedBanner}
      {notice}

      <MessageBox

        drop={drop.dropping ?? undefined}

        ring={ringOf(summary.status)}

        zone={drop.props}
        top={(
          <>
            <Attached
              attachments={attachments}
              folder={folder}
              onRemove={(index) => { typed.current = true; setAttachments((held) => held.filter((_, at) => at !== index)); }}
            />
          </>
        )}
        lead={(
          <>
            <AddButton host={host} path={path} onOpenChange={setAdding} openNow={addOnUnfold} onOpened={() => setAddOnUnfold(false)} />
            <input ref={files} type="file" multiple hidden onChange={(event) => { void upload(event.currentTarget.files); event.currentTarget.value = ''; }} />
          </>
        )}
        left={(
          <>
            <AgentPicker agents={agentsOfSession} chosen={customAgent} open={() => openCommand(CUSTOM_AGENT_COMMAND)} />
            {pills.filter((option) => footerSide(option) === 'left' && isApprovals(option)).map(settingPill)}
          </>
        )}
        right={(
          <>
            {models.length === 0 ? null : (
              <Pill {...modelLabels(modelName ?? t('sessions/values/default'))} title={t('sessions/composer/modelHint')} menu onClick={() => openCommand('ahp.composer.model')} />
            )}
            {pills.filter((option) => footerSide(option) === 'right').map(settingPill)}
            {/* The model's window, before anything fills it. How full it is is the ring's, under the session's title. */}
            {readout === null || readout.fraction !== undefined ? null : <span className="web-composer__context" title={readout.title}>{readout.text}</span>}
          </>
        )}
        end={(
          <>
            {steers || active === undefined || text.trim() === '' ? null : <Button label={t('sessions/composer/steer')} size="sm" title={t('sessions/composer/steerHint')} disabled={blocked} onClick={() => submit('steer')} />}
            {steers || active === undefined || text.trim() === '' ? null : <Button label={t('sessions/composer/queue')} variant="primary" size="sm" title={t('sessions/composer/queueHint')} disabled={blocked} onClick={() => submit('send')} />}
            {round}
          </>
        )}
      >
        <MessageText
          ref={area}
          rows={1}
          value={text}
          aria-label={t('sessions/composer/message')}
          placeholder={placeholder ?? (active === undefined ? t('sessions/composer/placeholder') : t('sessions/composer/placeholderRunning'))}
          onChange={(event) => {
            fromPill.current = undefined;
            typed.current = true;
            setText(event.currentTarget.value);
            setCaret(event.currentTarget.selectionStart);
          }}
          onFocus={() => {
            scena.store.set(COMPOSER_FOCUS, focus);
            onEngage?.();
          }}
          onKeyUp={(event) => setCaret(event.currentTarget.selectionStart)}
          onClick={(event) => setCaret(event.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            // Esc on a list a pill opened takes back the command the pill typed.
            if (event.key === 'Escape' && fromPill.current !== undefined && picker.menuVisible) {
              event.preventDefault();
              fromPill.current = undefined;
              picker.closeMenu();
              return;
            }
            if (picker.handleMenuKeyDown(event)) return;
            if (event.key === 'Escape' && active !== undefined) {
              event.preventDefault();
              stop();
              return;
            }
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit(event.altKey ? 'steer' : 'send');
            }
          }}
        />
      </MessageBox>

      {below.length === 0 ? null : (
        <div className="web-composer__values">
          {below.map((option) => {
            const labels = rowLabels(option);
            return (
              <Pill
                key={option.key}
                label={labels.label}
                lead={<span className="web-composer__value-icon" aria-hidden="true">{labels.icon}</span>}
                title={option.schema.description ?? option.schema.title}
                {...(option.schema.type === 'boolean' ? { on: (option.value ?? option.schema.default) === true } : {})}
                {...(pickable(option.schema) ? { menu: true, onClick: () => openCommand(optionCommandId(option.key)) } : {})}
              />
            );
          })}
        </div>
      )}
    </div>
  );
});
