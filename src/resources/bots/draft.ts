/** What the bot form holds, and what a write sends from it. */

import type { Me } from '@ahpd/sdk';
import { BOT_TOOLS, type BotBody, type BotRecord } from './catalogue.js';
import { BOT_BODIES, COLOR_HEX, bodyName, colorName, colorOf } from './look.js';

export interface BotDraft {
  name: string;
  /** One line, comma separated. */
  labels: string;
  description: string;
  instructions: string;
  body: string;
  /** A hex, as the swatches draw it. */
  color: string;
  /** Empty for the maker, the host's default. */
  owner: string;
  /** The agent: the bot's `preset`, else its `provider`; empty for the host's default agent. */
  agent: string;
  /** Whether `agent` is the bot's `preset`, which a change of agent clears. */
  preset: boolean;
  /** Empty for the agent's default model. */
  model: string;
  /** Empty for this host. */
  computer: string;
  /** Each connector the bot may use, in the order the form lists them. */
  connectors: BotConnector[];
  /** The template a new bot's `AGENTS.md` is made from; empty for the default. */
  template: string;
  /** A new bot's folder; empty for the host's default. */
  workspace: string;
  /** Empty for the plugin's option, then the agent's own. */
  permissionMode: string;
  /** Whether it is a manager, held to its own folder. */
  folderOnly: boolean;
  /** The opt-in tools it names, as the host sent them. */
  tools: string[];
  /** Whether it reads its group chats: true where the host sent none. */
  readsGroups: boolean;
  /** `owner` and `bot:<slug>` entries, as the host sent them. */
  reaches: string[];
  /** Its approval rules, one per line. */
  allow: string;
  /** The slug of the bot it works for; empty for none. */
  manager: string;
  /** Whether a turn its manager sent wakes the manager: true where the host sent none. */
  wakesManager: boolean;
  /** Seconds, as typed; empty for the plugin's option. */
  mentionDelay: string;
  /** A whole number, as typed; empty for the plugin's option. */
  wakeMessages: string;
}

/** One connector of a bot: the word the bot uses, and the `connectors://<adapter>/<id>` it stands for. */
export interface BotConnector {
  alias: string;
  target: string;
}

/** The form of a connector alias, as the host takes it. */
export const ALIAS_PATTERN = /^[a-z][a-z0-9-]{0,39}$/u;

/** Labels from one comma separated line: trimmed, blank and repeated ones left out. */
export function parseLabels(line: string): string[] {
  return [...new Set(line.split(',').map((one) => one.trim()).filter((one) => one !== ''))];
}

/**
 * A look for a new bot: a random body, and the colour the fewest bots on the
 * host have, so a new one stands out among them.
 */
export function freshLook(bots: readonly BotRecord[], random = Math.random): { body: string; color: string } {
  const used = new Map<string, number>(Object.values(COLOR_HEX).map((hex) => [hex, 0]));
  for (const bot of bots) {
    const hex = colorOf(bot.color);
    if (used.has(hex)) used.set(hex, used.get(hex)! + 1);
  }
  const least = Math.min(...used.values());
  const color = [...used].find(([, count]) => count === least)![0];
  return { body: BOT_BODIES[Math.floor(random() * BOT_BODIES.length)]!, color };
}

/** The form's start: the bot as it is, or a fresh one. */
export function draftOf(bot: BotRecord | undefined, bots: readonly BotRecord[]): BotDraft {
  if (bot !== undefined) {
    return {
      name: bot.name,
      labels: bot.labels.join(', '),
      description: bot.description ?? '',
      instructions: bot.instructions ?? '',
      body: bot.body,
      color: colorOf(bot.color),
      owner: bot.owner,
      agent: bot.preset ?? bot.provider ?? '',
      preset: bot.preset !== undefined,
      model: bot.model ?? '',
      computer: bot.computer ?? '',
      connectors: Object.entries(bot.connectors ?? {}).map(([alias, target]) => ({ alias, target })),
      template: bot.template ?? '',
      workspace: bot.workspace,
      permissionMode: bot.permissionMode ?? '',
      folderOnly: bot.folderOnly === true,
      tools: [...(bot.tools ?? [])],
      readsGroups: bot.readsGroups ?? true,
      reaches: [...(bot.reaches ?? [])],
      allow: (bot.allow ?? []).join('\n'),
      manager: bot.manager ?? '',
      wakesManager: bot.wakesManager ?? true,
      mentionDelay: bot.mentionDelay === undefined ? '' : String(bot.mentionDelay),
      wakeMessages: bot.wakeMessages === undefined ? '' : String(bot.wakeMessages),
    };
  }
  const look = freshLook(bots);
  return {
    name: bodyName(look.body), labels: '', description: '', instructions: '', owner: '',
    agent: '', preset: false, model: '', computer: '', connectors: [], template: '', workspace: '',
    permissionMode: '', folderOnly: false, tools: [], readsGroups: true, reaches: [], allow: '',
    manager: '', wakesManager: true, mentionDelay: '', wakeMessages: '', ...look,
  };
}

/** Approval rules from the form's lines: trimmed, blank and repeated ones left out. */
export const allowRules = (text: string): string[] => [...new Set(text.split('\n').map((one) => one.trim()).filter((one) => one !== ''))];

/**
 * Whether a count the form holds is one the host takes: blank, for the
 * plugin's option, or a number of at least 1; `whole` also refuses a fraction.
 */
export function countValid(text: string, whole: boolean): boolean {
  if (text.trim() === '') return true;
  const value = Number(text.trim());
  return Number.isFinite(value) && value >= 1 && (!whole || Number.isInteger(value));
}

/** Whether every count of the draft is one the host takes. */
export const countsValid = (draft: BotDraft): boolean => countValid(draft.mentionDelay, false) && countValid(draft.wakeMessages, true);

/** The tools a draft names, in the order the host keeps them, with any the form does not know after. */
const toolsInOrder = (tools: readonly string[]): string[] => [
  ...BOT_TOOLS.filter((one) => tools.includes(one)),
  ...tools.filter((one) => !(BOT_TOOLS as readonly string[]).includes(one)),
];

/**
 * Whether this connection may change a bot's `allow`, as the host decides it:
 * only the bot's owner may, which is the person, a member of the owning team or
 * project, or the host itself. A manager or an admin is refused that one field.
 * `owner` is empty for a new bot the maker owns. With no answer of who the
 * connection is, the host decides.
 */
export function mayChangeAllow(owner: string, me: Pick<Me, 'kind' | 'principal' | 'memberships'> | null | undefined): boolean {
  if (me === null || me === undefined || me.kind === 'root' || owner === '' || owner === me.principal) return true;
  const memberships = me.memberships ?? [];
  const covers = (wanted: string): boolean => {
    if (memberships.includes(wanted)) return true;
    const cut = wanted.indexOf(':');
    return cut > 0 && memberships.includes(`${wanted.slice(0, cut)}:*`);
  };
  if (owner.startsWith('team:')) return covers(owner.slice('team:'.length));
  if (owner.startsWith('project:')) return covers(owner.slice('project:'.length));
  return false;
}

/** Whether `slug` is above `bot` in the manager tree, `bot` itself included. */
function worksUnder(bots: readonly BotRecord[], bot: BotRecord, slug: string): boolean {
  const seen = new Set<string>();
  for (let at: BotRecord | undefined = bot; at !== undefined && !seen.has(at.id); at = bots.find((one) => one.id === at!.manager)) {
    if (at.id === slug) return true;
    seen.add(at.id);
  }
  return false;
}

/**
 * The bots a bot may work for: those of the same owner, not itself and not one
 * that works under it, at any depth. `slug` is undefined for a new bot, which
 * has nobody under it; `owner` undefined lists every owner's, for the host to judge.
 */
export const managerChoices = (bots: readonly BotRecord[], slug: string | undefined, owner: string | undefined): BotRecord[] =>
  bots.filter((one) => (owner === undefined || one.owner === owner) && (slug === undefined || !worksUnder(bots, one, slug)));

/** The draft after a change of agent: the model starts again from the new agent's default. */
export const withAgent = (draft: BotDraft, agent: string): BotDraft => (agent === draft.agent ? draft : { ...draft, agent, model: '' });

/** The connectors as the host keeps them: an alias to its connector, blank aliases left out. */
export const connectorMap = (connectors: readonly BotConnector[]): Record<string, string> =>
  Object.fromEntries(connectors.filter((one) => one.alias.trim() !== '' && one.target !== '').map((one) => [one.alias.trim(), one.target]));

/** A free alias for a connector, from its adapter name: `mail`, then `mail-2`. */
export function freeAlias(target: string, taken: readonly string[]): string {
  const adapter = /^connectors:\/\/([^/]+)\//u.exec(target)?.[1] ?? 'connector';
  const word = adapter.toLowerCase().replace(/[^a-z0-9-]+/gu, '-').replace(/^[^a-z]+/u, '').slice(0, 30) || 'connector';
  if (!taken.includes(word)) return word;
  for (let n = 2; ; n += 1) if (!taken.includes(`${word}-${String(n)}`)) return `${word}-${String(n)}`;
}

/** Whether every connector has an alias the host takes, and no alias is used twice. */
export function connectorsValid(connectors: readonly BotConnector[]): boolean {
  const aliases = connectors.map((one) => one.alias.trim());
  return aliases.every((one) => ALIAS_PATTERN.test(one)) && new Set(aliases).size === aliases.length;
}

/**
 * A bot's name after its body changes: an empty name, or the one the old body
 * offered, follows the body; a name somebody typed stays.
 */
export function renamedFor(name: string, from: string, to: string): string {
  const typed = name.trim();
  return typed === '' || typed === bodyName(from) ? bodyName(to) : name;
}

/**
 * What a write sends.
 *
 * A new bot sends each field it sets. The owner, the template and the folder
 * go only on a new bot, since a host keeps them. An edit sends the look and the
 * words as they are, and the agent, model, computer and connectors only where
 * they changed from `start`: a blank one clears it.
 * A changed agent is sent as `provider`, and clears a `preset` the bot had.
 * The rest - permission mode, manager, tools, reaches, allow, group chats -
 * go on a new bot where set, and on an edit only where they changed, so a
 * field the person did not touch goes back to the host as nothing at all.
 */
export function recordBody(draft: BotDraft, fresh: boolean, start?: BotDraft): BotBody {
  const description = draft.description.trim();
  const instructions = draft.instructions.trim();
  const connectors = connectorMap(draft.connectors);
  const changed = (key: 'agent' | 'model' | 'computer'): boolean => (fresh ? draft[key] !== '' : start !== undefined && draft[key] !== start[key]);
  const connectorsChanged = fresh
    ? Object.keys(connectors).length > 0
    : start !== undefined && JSON.stringify(connectors) !== JSON.stringify(connectorMap(start.connectors));
  return {
    name: draft.name.trim(),
    labels: parseLabels(draft.labels),
    body: draft.body.trim(),
    color: colorName(draft.color),
    ...(fresh ? (description === '' ? {} : { description }) : { description }),
    ...(fresh ? (instructions === '' ? {} : { instructions }) : { instructions }),
    ...(fresh && draft.owner !== '' ? { owner: draft.owner } : {}),
    ...(changed('agent') ? { provider: draft.agent, ...(start?.preset === true ? { preset: '' } : {}) } : {}),
    ...(changed('model') ? { model: draft.model } : {}),
    ...(changed('computer') ? { computer: draft.computer } : {}),
    ...(connectorsChanged ? { connectors } : {}),
    ...(fresh && draft.template.trim() !== '' ? { template: draft.template.trim() } : {}),
    ...(fresh && draft.workspace.trim() !== '' ? { workspace: draft.workspace.trim() } : {}),
    ...rest(draft, fresh, start),
  };
}

/** What the later fields send: each one set, on a new bot; each one changed, on an edit. */
function rest(draft: BotDraft, fresh: boolean, start: BotDraft | undefined): BotBody {
  const empty = draftOf(undefined, []);
  const base = fresh ? empty : start;
  if (base === undefined) return {};
  const same = (key: keyof BotDraft, value: (one: BotDraft) => unknown = (one) => one[key]): boolean =>
    JSON.stringify(value(draft)) === JSON.stringify(value(base));
  const count = (text: string): number | '' => (text.trim() === '' ? '' : Number(text.trim()));
  const body: BotBody = {};
  if (!same('permissionMode', (one) => one.permissionMode.trim())) body.permissionMode = draft.permissionMode.trim();
  if (!same('folderOnly')) body.folderOnly = draft.folderOnly;
  if (!same('tools', (one) => toolsInOrder(one.tools))) body.tools = toolsInOrder(draft.tools);
  if (!same('readsGroups')) body.readsGroups = draft.readsGroups;
  if (!same('reaches', (one) => [...new Set(one.reaches)])) body.reaches = [...new Set(draft.reaches)];
  if (!same('allow', (one) => allowRules(one.allow))) body.allow = allowRules(draft.allow);
  if (!same('manager')) body.manager = draft.manager;
  if (!same('wakesManager')) body.wakesManager = draft.wakesManager;
  if (!same('mentionDelay', (one) => count(one.mentionDelay))) body.mentionDelay = count(draft.mentionDelay);
  if (!same('wakeMessages', (one) => count(one.wakeMessages))) body.wakeMessages = count(draft.wakeMessages);
  return body;
}
