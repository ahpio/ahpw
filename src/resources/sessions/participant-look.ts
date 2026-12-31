import type { Message } from '@microsoft/agent-host-protocol';

/**
 * Who posted each turn of a conversation.
 *
 * A conversation session (a talk between bots, a group chat, a flow) keeps
 * every participant's post as a turn, its message's `_meta` naming the
 * participant under `ahpd.participant`: `bot:<slug>`, `user:<id>`, or another
 * kind the host has. A bot's post is an `agent` turn whose words are its
 * response; a person's is a user turn.
 */

/** The `_meta` key on a conversation message that names its participant, as ahpd writes it. */
export const PARTICIPANT_META = 'ahpd.participant';

/** The session config key a conversation lists its participants under, each `{ id, name? }`. */
export const PARTICIPANTS_KEY = 'participants';

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
const line = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined);

/** The participant a message names, or undefined for one that names none. */
export function participantOf(message: Pick<Message, '_meta'>): string | undefined {
  return line(record(message._meta)?.[PARTICIPANT_META]);
}

/** The names the session's `participants` config gives, by participant id. An entry that is only a string is its id, with no name. */
export function namesInConfig(value: unknown): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  if (!Array.isArray(value)) return out;
  for (const entry of value) {
    const one = record(entry);
    const id = line(one?.id);
    const name = line(one?.name);
    if (id !== undefined && name !== undefined && !out.has(id)) out.set(id, name);
  }
  return out;
}

/** A bot as the chat draws it: its name, colour and body. */
export interface BotLook {
  name: string;
  color?: string;
  body?: string;
}

/** What names a participant: the session's config, the bots this page knows, and who is reading. */
export interface ParticipantBook {
  /** Names from the session's `participants` config, by id. */
  named: ReadonlyMap<string, string>;
  /** Bots by slug. */
  bots: ReadonlyMap<string, BotLook>;
  /** The reader, as `user:<id>`, when the host said. */
  me?: string;
}

/** A participant as the chat draws it. */
export interface Participant {
  /** As the host sent it: `bot:exo`, `user:ana`. */
  id: string;
  name: string;
  kind: 'bot' | 'user' | 'other';
  /** The bot's look, for a bot this page knows. */
  bot?: BotLook;
  /** Whether it is the reader. */
  mine: boolean;
}

/** The slug of a `bot:<slug>` participant, or undefined for another kind. */
export function botSlugOf(id: string): string | undefined {
  return id.startsWith('bot:') && id.length > 'bot:'.length ? id.slice('bot:'.length) : undefined;
}

/**
 * A participant's name and look. Its name is the one the session's config
 * gives, else a bot's own name, else a person's id, which is their name on the
 * host. Any other participant is called by its id as the host sent it.
 */
export function participantLook(id: string, book: ParticipantBook): Participant {
  const slug = botSlugOf(id);
  const bot = slug === undefined ? undefined : book.bots.get(slug);
  const user = id.startsWith('user:') && id.length > 'user:'.length ? id.slice('user:'.length) : undefined;
  const name = book.named.get(id) ?? bot?.name ?? user ?? id;
  return {
    id,
    name,
    kind: slug !== undefined ? 'bot' : user !== undefined ? 'user' : 'other',
    ...(bot === undefined ? {} : { bot }),
    mine: book.me !== undefined && id === book.me,
  };
}

/**
 * Which turns open a run of one participant's posts and draw its header: the
 * first post of each run, the reader's own posts left out, as their bubble is
 * theirs. A turn that names no participant ends a run and draws none.
 */
export function headedTurns(participants: readonly (string | undefined)[], me: string | undefined): boolean[] {
  let previous: string | undefined;
  return participants.map((id) => {
    const heads = id !== undefined && id !== me && id !== previous;
    previous = id;
    return heads;
  });
}
