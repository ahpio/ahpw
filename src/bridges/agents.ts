/**
 * The host's engines and the agents made from them.
 *
 * `x-ahpd-engines://` lists the engines the loaded plugins register, keyed by
 * the engine's name, and is read-only. `x-ahpd-agents://` lists the stored agent
 * records, keyed by the agent's id, which is also its `provider` in the root
 * list. `x-ahpd/agents/put`, `/remove` and `/check` make, take out and test one.
 *
 * A record of another owner is listed only to a reader holding `agent:all`. A
 * secret field, `writeOnly` in the engine's schema or one of its `keyVariables`,
 * is kept as a `{ $secret }` reference, and a put that sends it as `""` keeps
 * the one stored.
 *
 * The rows are written here rather than imported: `@ahpd/sdk` 0.13 has no agent
 * record types yet. The channels came after 0.13, so these move to the SDK's
 * once it carries them.
 */

import type { Capability } from './connectors.js';
import type { Icon } from './icons.js';
import type { HostAlert } from './plugins.js';
import type { PluginView } from './views.js';
import { hostBridge } from './data.js';
import type { ConnectorOwner } from './connectors.js';
import type { Offers } from './offers.js';
import { recordsReducer } from './people.js';
import { operationsReducer } from './operations-state.js';

export const ENGINES = {
  scheme: 'x-ahpd-engines',
  channel: 'x-ahpd-engines://',
} as const;

export const AGENTS = {
  scheme: 'x-ahpd-agents',
  channel: 'x-ahpd-agents://',
  put: 'x-ahpd/agents/put',
  remove: 'x-ahpd/agents/remove',
  check: 'x-ahpd/agents/check',
  enable: 'x-ahpd/agents/enable',
  pause: 'x-ahpd/agents/pause',
  disable: 'x-ahpd/agents/disable',
  signin: 'x-ahpd/agents/signin',
  signinFinish: 'x-ahpd/agents/signin-finish',
} as const;

/** What a record's `mode` is set to: served, holding what is open but starting nothing, or not opened. */
export type AgentMode = 'enable' | 'pause' | 'disable';

/** Whose agent it is: the host's, a team's or a person's, as a connector's owner. */
export type AgentOwner = ConnectorOwner;

/**
 * Where an agent is: `ready` is served by the host, `failed` could not be
 * opened by its engine, as when a key it reads is missing, `invalid` no longer
 * fits its engine's schema or its engine refused to open it, `unavailable` has
 * no plugin registering its engine, `paused` starts nothing new while it stays
 * open, and `disabled` is not opened, asked or served.
 */
export type AgentState = 'ready' | 'failed' | 'invalid' | 'unavailable' | 'paused' | 'disabled';

export const AGENT_STATES: readonly AgentState[] = ['failed', 'unavailable', 'invalid', 'paused', 'disabled', 'ready'];

/** One stored agent, as `x-ahpd-agents` lists it: its record and its state. */
export interface AgentRow {
  id: string;
  /** The name of the engine it is one of. */
  engine: string;
  owner: AgentOwner;
  name: string;
  description?: string;
  /** What is drawn for the agent; an `Icon` URL, not an emoji. */
  icon?: Icon;
  /** The icons the host draws the agent with: its own `icon`, else its template's, light and dark. */
  icons?: Icon[];
  model?: string;
  /** Its tags, from a host that keeps them; absent when it has none. */
  tags?: string[];
  /** The engine's own values, each secret as a `{ $secret }` reference. */
  config: Record<string, unknown>;
  state: AgentState;
  /** The problems the host found on it, kept in its memory only; absent when it has none. */
  alerts?: HostAlert[];
  /** What its engine's plugin draws for it, by surface; `main` is drawn on its page. */
  views?: Record<string, PluginView>;
  /** The ids of the operations it offers now, from a host that lists them. */
  operations?: string[];
  /** The call running on it, such as `{ id: 'install', status: 'running' }`, from a host that says so. */
  operation?: { id: string; status: string };
  /** Where its sign-in is, from a host that says so; absent before its first check. */
  signIn?: SignInState;
}

/**
 * Where an agent's sign-in is: `required` signs in with Log in, `verify` is
 * signed in to an account that waits on a verification, and `ready` works.
 */
export type SignInState = 'required' | 'verify' | 'ready';

/** What a new record starts from, as an engine offers it. */
export interface AgentTemplate {
  name: string;
  description?: string;
  icon?: Icon;
  /** The icons a client draws beside it, with each `src` resolved by the host. */
  icons?: Icon[];
  model?: string;
  config?: Record<string, unknown>;
}

/** One engine a plugin registers, as `x-ahpd-engines` lists it under its name. */
export interface EngineRow {
  name: string;
  title: string;
  description: string;
  /** The JSON Schema the form for a record of this engine is drawn from. */
  schema: Record<string, unknown>;
  /** The plugin that registered it. */
  plugin: string;
  /** What is drawn beside its title. */
  icons?: Icon[];
  /** What a new record of this engine starts from. */
  templates?: AgentTemplate[];
  /** The fields only the host's own record may set. */
  hostOnly?: string[];
  /** The `env` variables any owner may set, each a secret. */
  keyVariables?: string[];
  /** What a record of it does, as an adapter's capabilities say; a `view` one names a surface it shows a view on. */
  capabilities?: Capability[];
}

export const enginesReducer = recordsReducer<EngineRow>(ENGINES.scheme);
/** The agents channel: its records, and the operations a host that lists them offers. */
export const agentsReducer = operationsReducer<AgentRow>(AGENTS.scheme);

/** Whether a host serves agents to this reader: the channel is among its offers. */
export function servesAgents(offers: Offers): boolean {
  return offers.channels.includes(AGENTS.scheme);
}

/** Whether a host lists the engines it serves: the channel is among its offers. */
export function servesEngines(offers: Offers): boolean {
  return offers.channels.includes(ENGINES.scheme);
}

/** What a put sends: the whole record, every secret as its value or `""` to keep it. */
export interface AgentWanted {
  id: string;
  engine: string;
  owner: AgentOwner;
  name: string;
  description?: string;
  icon?: Icon;
  model?: string;
  /** The whole list, sent on a host that keeps tags: a put without it clears them. */
  tags?: string[];
  config: Record<string, unknown>;
}

const isRow = (value: unknown): value is AgentRow => {
  const held = value as Partial<AgentRow> | null;
  return typeof held === 'object' && held !== null && typeof held.id === 'string' && typeof held.owner === 'string';
};

/** Makes or changes one agent; the host checks it against its engine and serves it. Answers the row it now lists. */
export async function putAgent(host: string, wanted: AgentWanted): Promise<AgentRow> {
  const params = {
    id: wanted.id,
    engine: wanted.engine,
    owner: wanted.owner,
    name: wanted.name,
    ...(wanted.description === undefined || wanted.description === '' ? {} : { description: wanted.description }),
    ...(wanted.icon === undefined ? {} : { icon: wanted.icon }),
    ...(wanted.model === undefined || wanted.model === '' ? {} : { model: wanted.model }),
    ...(wanted.tags === undefined ? {} : { tags: wanted.tags }),
    config: wanted.config,
  };
  const answer = await hostBridge(host).request(AGENTS.put as never, params as never) as unknown;
  if (!isRow(answer)) throw new Error(`${AGENTS.put} answered no agent`);
  return answer;
}

/** Ends the sessions on one agent and takes its record, and its secrets, off the host. */
export async function removeAgent(host: string, id: string): Promise<void> {
  await hostBridge(host).request(AGENTS.remove as never, { id } as never);
}

/** Builds one agent's backend again and asks its probe. Answers the row with its alerts. */
export async function checkAgent(host: string, id: string): Promise<AgentRow> {
  const answer = await hostBridge(host).request(AGENTS.check as never, { id } as never) as unknown;
  if (!isRow(answer)) throw new Error(`${AGENTS.check} answered no agent`);
  return answer;
}

/** Enables, pauses or disables one agent; its sessions are kept. Answers the row it now lists. */
export async function setAgentMode(host: string, id: string, mode: AgentMode): Promise<AgentRow> {
  const method = AGENTS[mode];
  const answer = await hostBridge(host).request(method as never, { id } as never) as unknown;
  if (!isRow(answer)) throw new Error(`${method} answered no agent`);
  return answer;
}
