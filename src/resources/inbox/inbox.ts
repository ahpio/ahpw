/**
 * Flat data model, reducers, and helpers for the Conversations Inbox (`x-ahpd-conversations://`
 * and live thread channel `x-ahpd-messages://<convId>`).
 */

import type { BindingPath } from '@softov/scena/types';
import type { Dot } from '../../shell/explorer/ExplorerList.js';
import type { SupportedMediaKind } from '../../ui/chat/ConversationComposer.js';
import type { BubbleMedia } from '../../ui/chat/MessageBubble.js';
import { pluginListReducer, type PluginListRow, type PluginListState } from '../lists/lists.js';
import { EMOJIcon } from '../emojis.js';

type Bag = Record<string, unknown>;

export const INBOX_SCHEME = 'x-ahpd-conversations';
export const INBOX_URI = `${INBOX_SCHEME}://`;
export const MESSAGES_SCHEME = 'x-ahpd-messages';
export const INBOX_SECTION = 'ahp:inbox';

export const INBOX_SERVED = '$/ahp/inbox/served' as BindingPath;
export const INBOX_UNREAD = '$/ahp/inbox/unread' as BindingPath;
export const ACTIVE_CONVERSATION = '$/ahp/inbox/active' as BindingPath;

export type ConversationMode = 'waiting' | 'person' | 'flow' | 'bot' | 'closed';

export interface InboxConversation {
  id: string;
  conversationUri?: string;
  sessionUri?: string;
  platform: string;
  connectorId: string;
  externalChatId: string;
  isGroup: boolean;
  title: string;
  contact?: string;
  contactId?: string;
  contactPhone?: string;
  mode: ConversationMode;
  responder?: string;
  assignee?: string;
  waitingTeam?: string;
  unreadCount: number;
  lastMessageText?: string;
  lastMessageAt?: string;
  windowUntil?: string;
  windowOpen: boolean;
  expiredAction?: string;
  capabilities: {
    reply: boolean;
    reactions: boolean;
    templates: boolean;
    media: SupportedMediaKind[];
  };
  updatedAt: string;
}

export interface InboxMessage {
  id: string;
  conversationId: string;
  turnId?: string;
  externalId: string;
  direction: 'inbound' | 'outbound';
  sender: string;
  senderName?: string;
  replyTo?: string;
  text: string;
  messageType: string;
  media?: BubbleMedia;
  status: string;
  error?: string;
  reactions: { emoji: string; by: string[] }[];
  favorites: string[];
  pinned: boolean;
  actions: string[];
  timestamp: string;
}

export interface MessageActionDecl {
  id: string;
  label: string;
  icon?: string;
  placement: 'quick' | 'menu';
  clientAction?: 'quoteReply';
  input?: Bag;
  confirmation?: string;
  toggle?: { field: 'favorites' | 'pinned'; containsSelf?: boolean };
}

export interface ThreadState {
  conversation: InboxConversation | null;
  messages: InboxMessage[];
  messageActions: MessageActionDecl[];
}

export type InboxState = PluginListState;
export const inboxReducer = pluginListReducer(INBOX_SCHEME);

const str = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined);

export function parseConversation(id: string, rec: Bag): InboxConversation {
  const rawMode = rec.mode;
  const mode: ConversationMode = rawMode === 'waiting' || rawMode === 'person' || rawMode === 'flow' || rawMode === 'bot' || rawMode === 'closed'
    ? rawMode
    : 'waiting';
  const win = typeof rec.window === 'object' && rec.window !== null ? rec.window as Bag : undefined;
  const caps = typeof rec.capabilities === 'object' && rec.capabilities !== null ? rec.capabilities as Bag : undefined;
  const windowUntil = str(rec.windowUntil) ?? str(win?.expiresAt);
  const windowOpen = typeof win?.open === 'boolean'
    ? win.open
    : typeof rec.windowOpen === 'boolean'
      ? rec.windowOpen
      : windowUntil === undefined || Date.parse(windowUntil) > Date.now();
  const sessionUri = str(rec.sessionUri);
  const conversationUri = str(rec.conversationUri);
  return {
    id,
    ...(conversationUri === undefined ? {} : { conversationUri }),
    ...(sessionUri === undefined ? {} : { sessionUri }),
    platform: str(rec.platform) ?? 'messaging',
    connectorId: str(rec.connectorId) ?? '',
    externalChatId: str(rec.externalChatId) ?? '',
    isGroup: rec.isGroup === true,
    title: str(rec.title) ?? id,
    ...(str(rec.contact) === undefined ? {} : { contact: str(rec.contact)! }),
    ...(str(rec.contactId) === undefined ? {} : { contactId: str(rec.contactId)! }),
    ...(str(rec.contactPhone) === undefined ? {} : { contactPhone: str(rec.contactPhone)! }),
    mode,
    ...(str(rec.responder) === undefined ? {} : { responder: str(rec.responder)! }),
    ...(str(rec.assignee) === undefined ? {} : { assignee: str(rec.assignee)! }),
    ...(str(rec.waitingTeam) === undefined ? {} : { waitingTeam: str(rec.waitingTeam)! }),
    unreadCount: typeof rec.unreadCount === 'number' ? rec.unreadCount : 0,
    ...(str(rec.lastMessageText) === undefined ? {} : { lastMessageText: str(rec.lastMessageText)! }),
    ...(str(rec.lastMessageAt) === undefined ? {} : { lastMessageAt: str(rec.lastMessageAt)! }),
    ...(windowUntil === undefined ? {} : { windowUntil }),
    windowOpen,
    ...(str(win?.expiredAction) === undefined ? {} : { expiredAction: str(win?.expiredAction)! }),
    capabilities: {
      reply: caps?.reply !== false,
      reactions: caps?.reactions === true,
      templates: caps?.templates === true,
      media: Array.isArray(caps?.media)
        ? caps.media.filter((one): one is SupportedMediaKind => one === 'image' || one === 'audio' || one === 'video' || one === 'document')
        : [],
    },
    updatedAt: str(rec.updatedAt) ?? '',
  };
}

export function conversationOfRow(row: PluginListRow): InboxConversation {
  return parseConversation(row.id, row.record);
}

/** Reducer for `x-ahpd-messages://<convId>`. */
export function threadReducer(state: ThreadState, action: Bag): ThreadState {
  const type = typeof action.type === 'string' ? action.type : '';
  const messages = Array.isArray(state?.messages) ? state.messages : [];
  const messageActions = Array.isArray(state?.messageActions) ? state.messageActions : [];
  if (type === `${MESSAGES_SCHEME}/conversationUpdated`) {
    const raw = typeof action.conversation === 'object' && action.conversation !== null ? action.conversation as Bag : null;
    if (raw === null) return state;
    const id = str(raw.id) ?? state.conversation?.id ?? '';
    return { ...state, conversation: parseConversation(id, raw), messages, messageActions };
  }
  if (type === `${MESSAGES_SCHEME}/conversationRemoved`) {
    return { conversation: null, messages: [], messageActions };
  }
  if (type === `${MESSAGES_SCHEME}/messageUpdated`) {
    const raw = typeof action.message === 'object' && action.message !== null ? action.message as unknown as InboxMessage : null;
    if (raw === null || typeof raw.id !== 'string') return state;
    const idx = messages.findIndex((one) => one.id === raw.id);
    const next = idx >= 0
      ? messages.map((one, i) => (i === idx ? raw : one))
      : [...messages, raw].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    return { ...state, messages: next, messageActions };
  }
  return state;
}

/**
 * A conversation's dot. `running` is whether its AHP session is working now:
 * a bot or flow conversation walks only then, and is otherwise drawn with
 * its owner's figure (`modeBadge`), since owning it is not the same as busy.
 */
export function modeDot(mode: ConversationMode, unread: number, running = false): Dot {
  if (mode === 'waiting') return 'attention';
  if (unread > 0) return 'fresh';
  if (mode === 'person') return 'ok';
  if (mode === 'flow' || mode === 'bot') return running ? 'working' : 'quiet';
  return 'off';
}

/** The glyph drawn in place of the dot: a bot's or flow's figure while it owns the conversation and is not working. */
export function modeBadge(mode: ConversationMode, unread: number, running = false): string | undefined {
  if (unread > 0 || running) return undefined;
  if (mode === 'bot') return EMOJIcon.bots;
  if (mode === 'flow') return EMOJIcon.flows;
  return undefined;
}

export function modeTone(mode: ConversationMode): 'default' | 'success' | 'warning' | 'danger' | 'info' {
  if (mode === 'waiting') return 'warning';
  if (mode === 'person') return 'success';
  if (mode === 'flow' || mode === 'bot') return 'info';
  return 'default';
}

export function modeLabel(mode: ConversationMode): string {
  if (mode === 'waiting') return 'Waiting';
  if (mode === 'person') return 'Assigned';
  if (mode === 'flow') return 'Flow';
  if (mode === 'bot') return 'Bot';
  return 'Closed';
}

export function platformLabel(platform: string): string {
  if (platform === 'whatsapp') return 'WhatsApp';
  if (platform === 'instagram') return 'Instagram';
  if (platform === 'telegram') return 'Telegram';
  if (platform === 'webchat') return 'Webchat';
  return platform;
}

export function windowRemainingText(conv: InboxConversation): string | undefined {
  if (conv.windowUntil === undefined) return undefined;
  const diffMs = Date.parse(conv.windowUntil) - Date.now();
  if (Number.isNaN(diffMs)) return undefined;
  if (diffMs <= 0) return '24h window expired';
  const hours = Math.floor(diffMs / 3_600_000);
  const mins = Math.floor((diffMs % 3_600_000) / 60_000);
  return hours > 0 ? `${String(hours)}h ${String(mins)}m left` : `${String(mins)}m left`;
}

/** One payload a message's platform exchanged for it, as `x-ahpd/messaging/raw` answers it. */
export interface RawEntry {
  /** When the host kept it (ISO). */
  at: string;
  /** `incoming`: the platform sent it, such as a webhook. `outgoing`: the platform's answer to a send. */
  direction: string;
  /** `message`, `echo`, `status`, `reaction` or `send`, as the host named it. */
  event: string;
  /** The payload as the platform sent it, when it was kept whole. */
  payload?: unknown;
  /** The payload's JSON, cut to the host's cap, when it was not. */
  text?: string;
  /** Whether the host kept the payload cut. */
  cut: boolean;
  /** The payload's size in bytes, before any cut. */
  bytes?: number;
}

/** The entries of an `x-ahpd/messaging/raw` answer, each as the host sent it; anything that is not an entry is left out. */
export function rawEntriesOf(answer: unknown): RawEntry[] {
  const entries = typeof answer === 'object' && answer !== null ? (answer as Bag).entries : undefined;
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((one): one is Bag => typeof one === 'object' && one !== null)
    .map((one) => ({
      at: typeof one.at === 'string' ? one.at : '',
      direction: typeof one.direction === 'string' ? one.direction : '',
      event: typeof one.event === 'string' ? one.event : '',
      ...('payload' in one ? { payload: one.payload } : {}),
      ...(typeof one.text === 'string' ? { text: one.text } : {}),
      cut: one.cut === true,
      ...(typeof one.bytes === 'number' ? { bytes: one.bytes } : {}),
    }));
}

/** What the view shows and copies of one entry: the payload as indented JSON, or the cut text as the host kept it. */
export function rawTextOf(entry: RawEntry): string {
  if (entry.text !== undefined) return entry.text;
  try {
    return JSON.stringify(entry.payload, null, 2) ?? String(entry.payload);
  } catch {
    return String(entry.payload);
  }
}
