/**
 * What waits for a person on each host: ahpd's one list of tool confirmations,
 * questions and sessionless calls that a person may answer.
 *
 * It shows only where the host offers `x-ahpd/approvals/list` to this
 * connection, which it does to a holder of `approval:answer`. Each such host is
 * listed once when it connects and again when its offers change, as after a
 * sign-in, and the list is kept live from `x-ahpd/approvals/changed`, which the
 * host sends only for items this connection may answer. Nothing polls.
 */

import { AhpErrorCodes } from '@microsoft/agent-host-protocol';
import type { BindingPath, Disposable, Scena } from '@softov/scena/types';
import { combineDisposables } from '@softov/scena';
import { ahpPaths, hostBridge, type Connection } from '../../bridges/data.js';
import { onEachHost } from '../../bridges/hosts.js';
import { onNotice } from '../../bridges/notices.js';
import type { Offers } from '../../bridges/offers.js';
import { trackHosts } from '../../bridges/served.js';

/** The commands and the notification, as ahpd names them. */
export const APPROVALS_LIST = 'x-ahpd/approvals/list';
export const APPROVALS_ANSWER = 'x-ahpd/approvals/answer';
export const APPROVALS_CHANGED = 'x-ahpd/approvals/changed';

/** The left sidebar section the list shows in. */
export const APPROVALS_SECTION = 'ahp:approvals';

/** Whether any host offers this connection the list; the footer item, the view and the menu entry show while one does. */
export const APPROVALS_SERVED = '$/ahp/approvals/served' as BindingPath;

/** How many items wait, on every host, as a number. */
export const APPROVALS_COUNT = '$/ahp/approvals/count' as BindingPath;

/** Whether anything waits on any host; the footer item shows only while it does. */
export const APPROVALS_WAITING = '$/ahp/approvals/waiting' as BindingPath;

/** Each host's items and whether they were read, as `ApprovalsState`. */
export const APPROVALS_STATE = '$/ahp/approvals/state' as BindingPath;

/** Where an item comes from. */
export type ApprovalSource = 'session' | 'plugin' | 'scheduled';

/** One choice an item offers. */
export interface ApprovalOption {
  id: string;
  label: string;
  kind: 'approve' | 'deny';
}

/** One waiting item, as the host sends it. Only `id`, `kind`, `source` and `since` are sure. */
export interface ApprovalItem {
  id: string;
  kind: 'tool' | 'question';
  source: ApprovalSource;
  owner?: string;
  session?: string;
  chat?: string;
  plugin?: string;
  automation?: string;
  run?: string;
  tool?: string;
  title?: string;
  connector?: string;
  connectorLabel?: string;
  input?: string;
  options?: ApprovalOption[];
  request?: Record<string, unknown>;
  since: string;
  until?: string;
}

/** One host's list: its items, oldest first, and whether it was read. */
export interface HostApprovals {
  items: ApprovalItem[];
  /** True until the first list answers. */
  reading: boolean;
  /** Why the list could not be read, or null. */
  error: string | null;
}

/** Every host's list that offers it, by host. */
export interface ApprovalsState {
  hosts: Record<string, HostApprovals>;
}

type Bag = Record<string, unknown>;

function bag(value: unknown): Bag | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Bag : null;
}

const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

/** An option as sent, or nothing for one without an id or a kind. */
function optionOf(value: unknown): ApprovalOption | undefined {
  const held = bag(value);
  const id = text(held?.id);
  if (held === null || id === undefined || (held.kind !== 'approve' && held.kind !== 'deny')) return undefined;
  return { id, label: text(held.label) ?? id, kind: held.kind };
}

/** An item as the host sent it, every field it gave kept as given, or nothing for one without its id, kind, source and time. */
export function itemOf(value: unknown): ApprovalItem | undefined {
  const held = bag(value);
  if (held === null) return undefined;
  const id = text(held.id);
  const since = text(held.since);
  const { kind, source } = held;
  if (id === undefined || id === '' || since === undefined) return undefined;
  if (kind !== 'tool' && kind !== 'question') return undefined;
  if (source !== 'session' && source !== 'plugin' && source !== 'scheduled') return undefined;
  const item: ApprovalItem = { id, kind, source, since };
  for (const key of ['owner', 'session', 'chat', 'plugin', 'automation', 'run', 'tool', 'title', 'connector', 'connectorLabel', 'input', 'until'] as const) {
    const one = text(held[key]);
    if (one !== undefined) item[key] = one;
  }
  if (Array.isArray(held.options)) item.options = held.options.map(optionOf).filter((one): one is ApprovalOption => one !== undefined);
  const request = bag(held.request);
  if (request !== null) item.request = request;
  return item;
}

/** The items a list answer holds, in its order. */
export function listOf(answer: unknown): ApprovalItem[] {
  const items = bag(answer)?.items;
  return Array.isArray(items) ? items.map(itemOf).filter((one): one is ApprovalItem => one !== undefined) : [];
}

/** The items after one `x-ahpd/approvals/changed`: an item put or replaced, or one taken off. */
export function applyChange(items: readonly ApprovalItem[], params: Bag): ApprovalItem[] {
  const removed = text(bag(params.removed)?.id);
  if (removed !== undefined) return items.filter((one) => one.id !== removed);
  const item = itemOf(params.item);
  if (item === undefined) return [...items];
  const at = items.findIndex((one) => one.id === item.id);
  return at < 0 ? [...items, item] : items.map((one, index) => (index === at ? item : one));
}

/** What an item's connector reads as: its label, else its id. */
export const connectorName = (item: ApprovalItem): string | undefined => (item.connectorLabel !== undefined && item.connectorLabel !== '' ? item.connectorLabel : item.connector);

/** Every host's items in one list, oldest first, each with its host. */
export function allItems(state: ApprovalsState | undefined): { host: string; item: ApprovalItem }[] {
  return Object.entries(state?.hosts ?? {})
    .flatMap(([host, held]) => held.items.map((item) => ({ host, item })))
    .sort((a, b) => a.item.since.localeCompare(b.item.since));
}

/** How many items wait on every host. */
export const countOf = (state: ApprovalsState | undefined): number =>
  Object.values(state?.hosts ?? {}).reduce((sum, held) => sum + held.items.length, 0);

/** Whether a host offers this connection the list. */
export const servesApprovals = (offers: Offers | undefined): boolean => offers?.methods.includes(APPROVALS_LIST) === true;

function stateOf(scena: Scena): ApprovalsState {
  return scena.store.get<ApprovalsState>(APPROVALS_STATE) ?? { hosts: {} };
}

function publish(scena: Scena, next: ApprovalsState): void {
  scena.store.set(APPROVALS_STATE, next);
  const count = countOf(next);
  if (scena.store.get<number>(APPROVALS_COUNT) !== count) scena.store.set(APPROVALS_COUNT, count);
  if (scena.store.get<boolean>(APPROVALS_WAITING) !== count > 0) scena.store.set(APPROVALS_WAITING, count > 0);
}

/** Sets one host's list, or takes it away with `undefined`. */
function setHost(scena: Scena, host: string, held: HostApprovals | undefined): void {
  const hosts = { ...stateOf(scena).hosts };
  if (held === undefined) {
    if (!(host in hosts)) return;
    delete hosts[host];
  } else hosts[host] = held;
  publish(scena, { hosts });
}

/** Changes one host's items, when it has a list. */
function changeItems(scena: Scena, host: string, change: (items: ApprovalItem[]) => ApprovalItem[]): void {
  const held = stateOf(scena).hosts[host];
  if (held !== undefined) setHost(scena, host, { ...held, items: change(held.items) });
}

/** A failure's words. */
const reasonOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * Keeps one host's list: read when the host connects and offers the list, and
 * again when its offers change; each change the host says is applied, and a
 * change said while a list is being read is applied after it.
 */
function watchHost(scena: Scena, host: string): Disposable {
  const paths = ahpPaths(host);
  /** The offers the list was last read for; undefined while it is not kept. */
  let seen: Offers | undefined;
  /** Changes heard while a list is being read. */
  let heard: Bag[] | undefined;
  /** Each read's number, so an older answer is dropped. */
  let reads = 0;

  const read = async (): Promise<void> => {
    reads += 1;
    const mine = reads;
    heard = [];
    const before = stateOf(scena).hosts[host];
    setHost(scena, host, { items: before?.items ?? [], reading: before === undefined || before.reading, error: null });
    try {
      const answer = await hostBridge(host).request(APPROVALS_LIST as never, {} as never);
      if (mine !== reads) return;
      let items = listOf(answer);
      for (const params of heard ?? []) items = applyChange(items, params);
      heard = undefined;
      setHost(scena, host, { items, reading: false, error: null });
    } catch (error) {
      if (mine !== reads) return;
      heard = undefined;
      setHost(scena, host, { items: [], reading: false, error: reasonOf(error) });
    }
  };

  const check = (): void => {
    const up = scena.store.get<Connection>(paths.connection)?.status === 'connected';
    const offers = scena.store.get<Offers>(paths.offers);
    if (!up || !servesApprovals(offers)) {
      if (seen === undefined) return;
      seen = undefined;
      heard = undefined;
      reads += 1;
      setHost(scena, host, undefined);
      return;
    }
    if (offers === seen) return;
    seen = offers;
    void read();
  };

  const stop = onNotice(APPROVALS_CHANGED, (from, params) => {
    if (from !== host || seen === undefined) return;
    if (heard !== undefined) {
      heard.push(params);
      return;
    }
    changeItems(scena, host, (items) => applyChange(items, params));
  });
  const connection = scena.store.subscribe(paths.connection, check);
  const offers = scena.store.subscribe(paths.offers, check);
  check();
  return {
    dispose: () => {
      stop();
      connection.dispose();
      offers.dispose();
      reads += 1;
      setHost(scena, host, undefined);
    },
  };
}

/** Keeps `APPROVALS_SERVED`, every host's list and the count. */
export function watchApprovals(scena: Scena): Disposable {
  if (scena.store.get<number>(APPROVALS_COUNT) === undefined) scena.store.set(APPROVALS_COUNT, 0);
  if (scena.store.get<boolean>(APPROVALS_WAITING) === undefined) scena.store.set(APPROVALS_WAITING, false);
  return combineDisposables(
    trackHosts(scena, APPROVALS_SERVED, (offers) => servesApprovals(offers)),
    onEachHost(scena, (host) => watchHost(scena, host)),
  );
}

/** Why an answer found the item no longer waiting, from the host's refusal; nothing for any other failure. */
export function goneWhy(error: unknown): 'answered' | 'withdrawn' | 'notWaiting' | undefined {
  const held = bag(error);
  if (held === null || held.code !== AhpErrorCodes.NotFound) return undefined;
  const settled = bag(held.data)?.settled;
  return settled === 'answered' || settled === 'withdrawn' ? settled : 'notWaiting';
}

/** What an answer did: the host took it, or the item no longer waited and was taken off the list. */
export type Answered = { done: true } | { done: false; why: 'answered' | 'withdrawn' | 'notWaiting' };

/** Sends one answer, and takes the item off once the host takes it or says it no longer waits; any other refusal is thrown. */
async function answer(scena: Scena, host: string, item: ApprovalItem, params: Bag): Promise<Answered> {
  const drop = (): void => changeItems(scena, host, (items) => items.filter((one) => one.id !== item.id));
  try {
    await hostBridge(host).request(APPROVALS_ANSWER as never, { id: item.id, ...params } as never);
  } catch (error) {
    const why = goneWhy(error);
    if (why === undefined) throw error;
    drop();
    return { done: false, why };
  }
  drop();
  return { done: true };
}

/**
 * Answers one tool item with one of its options, as `x-ahpd/approvals/answer`
 * takes it: `approved` by the option's kind, and the option itself.
 */
export function answerApproval(scena: Scena, host: string, item: ApprovalItem, option: ApprovalOption): Promise<Answered> {
  return answer(scena, host, item, { approved: option.kind === 'approve', option: option.id });
}

/**
 * Answers one question item, as its chat would: `accept` with the answers by
 * question id, or `decline`. The host sends it on as the chat's own answer.
 */
export function answerQuestion(scena: Scena, host: string, item: ApprovalItem, response: 'accept' | 'decline', answers?: Record<string, unknown>): Promise<Answered> {
  return answer(scena, host, item, { response, ...(answers === undefined || Object.keys(answers).length === 0 ? {} : { answers }) });
}
