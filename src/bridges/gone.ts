/**
 * Sessions the host deleted while this page had them.
 *
 * `root/sessionRemoved` is the host's word that a session is gone. Its channel
 * state is still in the store after that, and a page falls back to it for a
 * session the list does not hold, so without this the page goes on as if the
 * session were only unlisted, and goes on sending on it. Once a session is
 * gone nothing more is sent on its channels: the session's own and its chats'.
 *
 * A refusal saying `No agent for session: <uri>` is only a reason to ask: the
 * host says the same for a session whose agent is not there now, which is not
 * deleted. Only the host's list, read again without it, makes it gone.
 */

/** Who deleted a session: this page, which closes its tabs, or something else, which the tabs say. */
export type Gone = 'here' | 'elsewhere';

/** What a session is known as gone by now: this page's own delete is not overruled by the host's notice of it. */
export function goneBy(was: Gone | undefined, by: Gone): Gone {
  return was === 'here' ? 'here' : by;
}

/** A session's state as far as its chats go. */
type ChatsOf = { defaultChat?: unknown; chats?: readonly { resource?: unknown }[] } | undefined;

/** The channels of a session: its own, its default chat's and each chat it lists. */
export function channelsOfSession(session: string, state: ChatsOf): readonly string[] {
  const out = new Set<string>([session]);
  if (typeof state?.defaultChat === 'string') out.add(state.defaultChat);
  for (const chat of state?.chats ?? []) if (typeof chat.resource === 'string') out.add(chat.resource);
  return [...out];
}

const NO_AGENT = /^No agent for session: (\S+)\s*$/;

/** The session a refusal says has no agent, or null when it says something else. */
export function noAgentSession(reason: string): string | null {
  return NO_AGENT.exec(reason)?.[1] ?? null;
}
