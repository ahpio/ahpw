import type { ChatConfigState, SessionConfigState, StateAction } from '@microsoft/agent-host-protocol';
import { botMarkOf, type BotMark } from '../bots/chat/mark.js';
import type { Option } from './composer-commands.js';

/**
 * A chat whose agent is not its session's.
 *
 * A session may hold chats on other agent providers: a bot's Back is a chat of
 * the Front's `bot-chat` session that runs the bot's own agent. The host then
 * names the chat's `provider`, and gives the chat its own config `schema`, the
 * properties of that agent a chat may set, with its own values. A client uses
 * those in place of the session's, and sets them with `chat/configChanged`.
 * https://github.com/microsoft/agent-host-protocol/blob/v1.1.0/types/channels-chat/state.ts#L430-L462
 */

/** The provider a chat runs on: its own where the host names one, else its session's. */
export const chatProviderOf = (chatProvider: string | undefined, sessionProvider: string): string =>
  chatProvider !== undefined && chatProvider !== '' ? chatProvider : sessionProvider;

/** The settings a composer offers, and the channel a change of them goes to. */
export interface ChatSettings {
  options: Option[];
  /** `chat` for a chat with its own schema, set by `chat/configChanged` on the chat; else `session`. */
  target: 'chat' | 'session';
}

/**
 * The settings a person may change from a chat's composer: the chat's own
 * schema's `chatMutable` properties where it has one, else the session's
 * `sessionMutable` ones, as before. A read-only one is not offered.
 */
export function chatSettings(session: SessionConfigState | undefined, chat: ChatConfigState | undefined): ChatSettings {
  const own = chat?.schema;
  if (own !== undefined) {
    return {
      target: 'chat',
      options: Object.entries(own.properties ?? {})
        .filter(([, schema]) => schema.chatMutable === true && schema.readOnly !== true)
        .map(([key, schema]) => ({ key, schema, value: chat?.values[key] })),
    };
  }
  return {
    target: 'session',
    options: Object.entries(session?.schema.properties ?? {})
      .filter(([, schema]) => schema.sessionMutable === true && schema.readOnly !== true)
      .map(([key, schema]) => ({ key, schema, value: session?.values[key] })),
  };
}

/** The action that sets one setting, on the chat or on its session. */
export function settingAction(target: ChatSettings['target'], key: string, value: unknown): StateAction {
  return (target === 'chat'
    ? { type: 'chat/configChanged', config: { [key]: value } }
    : { type: 'session/configChanged', config: { [key]: value } }) as StateAction;
}

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : undefined;

/**
 * The bot whose Back a chat is: a chat of a bot's session, other than its
 * Front, whose `tool` origin names the Front, as the bot plugin finds its Back.
 * Undefined for any other chat.
 */
export function backOf(sessionMeta: unknown, front: string | undefined, chat: string | undefined, chatOrigin: unknown): BotMark | undefined {
  if (front === undefined || chat === undefined || chat === front) return undefined;
  const origin = record(chatOrigin);
  if (String(origin?.kind) !== 'tool' || origin?.chat !== front) return undefined;
  return botMarkOf(sessionMeta);
}
