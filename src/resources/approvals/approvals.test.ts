import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AhpErrorCodes } from '@microsoft/agent-host-protocol';
import { RpcError } from '@microsoft/agent-host-protocol/client';

const { request } = vi.hoisted(() => ({ request: vi.fn<(method: string, params: unknown) => Promise<unknown>>() }));
vi.mock('../../bridges/data.js', async (original) => ({ ...await original<typeof import('../../bridges/data.js')>(), hostBridge: () => ({ request }) }));

const { createScena } = await import('@softov/scena/core');
const { ahpPaths, windowHost } = await import('../../bridges/data.js');
const { hearNotice } = await import('../../bridges/notices.js');
const { NO_OFFERS } = await import('../../bridges/offers.js');
const {
  allItems, answerApproval, answerQuestion, applyChange, APPROVALS_COUNT, APPROVALS_SERVED, APPROVALS_STATE, APPROVALS_WAITING, connectorName, goneWhy, itemOf, listOf, watchApprovals,
} = await import('./approvals.js');
type ApprovalsState = import('./approvals.js').ApprovalsState;

const host = windowHost();
const offering = { ...NO_OFFERS, methods: ['x-ahpd/approvals/list', 'x-ahpd/approvals/answer'] };

const session = {
  id: 'toolConfirmation:ahp-chat://s1/c1:t1:call1',
  kind: 'tool',
  source: 'session',
  session: 'ahp-session://s1',
  chat: 'ahp-chat://s1/c1',
  tool: 'Bash',
  input: '{"command":"rm -rf build"}',
  options: [{ id: 'allow', label: 'Allow', kind: 'approve' }, { id: 'deny', label: 'Deny', kind: 'deny' }],
  since: '2026-12-28T10:00:00.000Z',
};
const flow = {
  id: 'approval:1',
  kind: 'tool',
  source: 'plugin',
  plugin: 'flow',
  owner: 'user:bo',
  tool: 'send_message',
  connector: 'wpb',
  connectorLabel: '+55 67 99999-6777 · Shop',
  input: '{"connector":"wpb","to":"+55","text":"hi","token":"$secret:wpb"}',
  options: [{ id: 'allow', label: 'Allow', kind: 'approve' }, { id: 'always', label: 'Always Allow', kind: 'approve' }, { id: 'deny', label: 'Deny', kind: 'deny' }],
  since: '2026-12-28T10:05:00.000Z',
  until: '2026-12-28T10:15:00.000Z',
};

/** A page with the host connected and offering what `offers` says, and the approvals kept. */
function page(offers = offering) {
  const scena = createScena();
  scena.store.set(ahpPaths(host).offers, offers);
  scena.store.set(ahpPaths(host).connection, { status: 'connected', error: null, generation: 1 });
  const kept = watchApprovals(scena);
  const items = () => allItems(scena.store.get<ApprovalsState>(APPROVALS_STATE)).map((one) => one.item.id);
  return { scena, kept, items, count: () => scena.store.get<number>(APPROVALS_COUNT) };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  request.mockReset();
});

describe('an item as the host sent it', () => {
  it('keeps every field as given, the input untouched', () => {
    expect(itemOf(flow)).toEqual(flow);
    expect(itemOf(session)?.input).toBe('{"command":"rm -rf build"}');
  });

  it('drops an item with no id, kind, source or time', () => {
    expect(itemOf({ ...flow, id: undefined })).toBeUndefined();
    expect(itemOf({ ...flow, kind: 'other' })).toBeUndefined();
    expect(itemOf({ ...flow, source: 'mcp' })).toBeUndefined();
    expect(itemOf({ ...flow, since: undefined })).toBeUndefined();
    expect(listOf({ items: [flow, { id: 'x' }] }).map((one) => one.id)).toEqual(['approval:1']);
  });

  it('reads its connector by label, else by id', () => {
    expect(connectorName(itemOf(flow)!)).toBe('+55 67 99999-6777 · Shop');
    expect(connectorName(itemOf({ ...flow, connectorLabel: undefined })!)).toBe('wpb');
    expect(connectorName(itemOf(session)!)).toBeUndefined();
  });

  it('puts, replaces and takes off an item by a change', () => {
    const one = applyChange([], { channel: 'ahp-root://', item: session });
    expect(one.map((item) => item.id)).toEqual([session.id]);
    expect(applyChange(one, { item: { ...session, tool: 'Edit' } })[0]?.tool).toBe('Edit');
    expect(applyChange(one, { removed: { id: session.id, why: 'answered' } })).toEqual([]);
  });
});

describe('the list', () => {
  it('reads the list from a host that offers it, and counts it', async () => {
    request.mockResolvedValueOnce({ items: [session, flow] });
    const { scena, items, count, kept } = page();
    expect(scena.store.get(APPROVALS_SERVED)).toBe(true);
    await settle();
    expect(request).toHaveBeenCalledWith('x-ahpd/approvals/list', {});
    expect(items()).toEqual([session.id, flow.id]);
    expect(count()).toBe(2);
    expect(scena.store.get(APPROVALS_WAITING)).toBe(true);
    kept.dispose();
  });

  it('shows nothing and asks nothing of a host that does not offer it', async () => {
    const { scena, items, count, kept } = page(NO_OFFERS);
    await settle();
    expect(scena.store.get(APPROVALS_SERVED)).toBe(false);
    expect(request).not.toHaveBeenCalled();
    expect(items()).toEqual([]);
    expect(count()).toBe(0);
    expect(scena.store.get(APPROVALS_WAITING)).toBe(false);
    kept.dispose();
  });

  it('reads again when the offers change, as after a sign-in, and drops the list when they no longer offer it', async () => {
    request.mockResolvedValue({ items: [flow] });
    const { scena, items, kept } = page(NO_OFFERS);
    scena.store.set(ahpPaths(host).offers, offering);
    await settle();
    expect(scena.store.get(APPROVALS_SERVED)).toBe(true);
    expect(items()).toEqual([flow.id]);
    scena.store.set(ahpPaths(host).offers, { ...offering });
    await settle();
    expect(request).toHaveBeenCalledTimes(2);
    scena.store.set(ahpPaths(host).offers, NO_OFFERS);
    await settle();
    expect(scena.store.get(APPROVALS_SERVED)).toBe(false);
    expect(items()).toEqual([]);
    kept.dispose();
  });

  it('keeps the list live from the changes the host says, without asking again', async () => {
    request.mockResolvedValueOnce({ items: [] });
    const { items, count, kept } = page();
    await settle();
    hearNotice(host, 'x-ahpd/approvals/changed', { channel: 'ahp-root://', item: flow });
    expect(items()).toEqual([flow.id]);
    expect(count()).toBe(1);
    hearNotice(host, 'x-ahpd/approvals/changed', { channel: 'ahp-root://', item: session });
    expect(count()).toBe(2);
    hearNotice(host, 'x-ahpd/approvals/changed', { channel: 'ahp-root://', removed: { id: flow.id, why: 'withdrawn' } });
    expect(items()).toEqual([session.id]);
    expect(count()).toBe(1);
    hearNotice('another', 'x-ahpd/approvals/changed', { channel: 'ahp-root://', item: flow });
    expect(count()).toBe(1);
    expect(request).toHaveBeenCalledOnce();
    kept.dispose();
  });

  it('applies a change said while the list is read after it', async () => {
    let answer: (value: unknown) => void = () => undefined;
    request.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const { items, kept } = page();
    hearNotice(host, 'x-ahpd/approvals/changed', { item: flow });
    hearNotice(host, 'x-ahpd/approvals/changed', { removed: { id: session.id, why: 'answered' } });
    answer({ items: [session] });
    await settle();
    expect(items()).toEqual([flow.id]);
    kept.dispose();
  });

  it('drops the list when the host disconnects, and reads it again when it is back', async () => {
    request.mockResolvedValue({ items: [flow] });
    const { scena, items, count, kept } = page();
    await settle();
    scena.store.set(ahpPaths(host).connection, { status: 'reconnecting', error: null, generation: 1 });
    await settle();
    expect(items()).toEqual([]);
    expect(count()).toBe(0);
    scena.store.set(ahpPaths(host).connection, { status: 'connected', error: null, generation: 2 });
    await settle();
    expect(items()).toEqual([flow.id]);
    expect(request).toHaveBeenCalledTimes(2);
    kept.dispose();
  });
});

describe('an answer', () => {
  it('sends the option picked, and takes the item off', async () => {
    request.mockResolvedValueOnce({ items: [session, flow] });
    const { scena, items, count, kept } = page();
    await settle();
    request.mockResolvedValueOnce({ answered: true });
    const item = itemOf(flow)!;
    expect(await answerApproval(scena, host, item, item.options![1]!)).toEqual({ done: true });
    expect(request).toHaveBeenLastCalledWith('x-ahpd/approvals/answer', { id: flow.id, approved: true, option: 'always' });
    expect(items()).toEqual([session.id]);
    expect(count()).toBe(1);
    request.mockResolvedValueOnce({ answered: true });
    const asked = itemOf(session)!;
    await answerApproval(scena, host, asked, asked.options![1]!);
    expect(request).toHaveBeenLastCalledWith('x-ahpd/approvals/answer', { id: session.id, approved: false, option: 'deny' });
    expect(count()).toBe(0);
    kept.dispose();
  });

  it('takes off an item another answer got to first, and says so', async () => {
    request.mockResolvedValueOnce({ items: [flow] });
    const { scena, items, kept } = page();
    await settle();
    request.mockRejectedValueOnce(new RpcError(AhpErrorCodes.NotFound, `${flow.id} is already answered`, { settled: 'answered' }));
    const item = itemOf(flow)!;
    expect(await answerApproval(scena, host, item, item.options![0]!)).toEqual({ done: false, why: 'answered' });
    expect(items()).toEqual([]);
    kept.dispose();
  });

  it('keeps the item and throws any other refusal', async () => {
    request.mockResolvedValueOnce({ items: [flow] });
    const { scena, items, kept } = page();
    await settle();
    request.mockRejectedValueOnce(new RpcError(AhpErrorCodes.PermissionDenied, 'refused'));
    const item = itemOf(flow)!;
    await expect(answerApproval(scena, host, item, item.options![0]!)).rejects.toThrow('refused');
    expect(items()).toEqual([flow.id]);
    kept.dispose();
  });

  it('answers a question with its response and answers, as its chat would', async () => {
    const asked = { id: 'chatInput:1', kind: 'question', source: 'session', session: 'ahp-session://s1', chat: 'ahp-chat://s1/c1', request: { id: 'r1', questions: [] }, since: '2026-12-28T10:00:00.000Z' };
    request.mockResolvedValueOnce({ items: [asked] });
    const { scena, items, kept } = page();
    await settle();
    request.mockResolvedValueOnce({ answered: true });
    const answers = { q1: { state: 'submitted', value: { kind: 'text', value: 'yes' } } };
    expect(await answerQuestion(scena, host, itemOf(asked)!, 'accept', answers)).toEqual({ done: true });
    expect(request).toHaveBeenLastCalledWith('x-ahpd/approvals/answer', { id: 'chatInput:1', response: 'accept', answers });
    expect(items()).toEqual([]);
    kept.dispose();
  });

  it('reads why an item no longer waits from the refusal', () => {
    expect(goneWhy(new RpcError(AhpErrorCodes.NotFound, 'x', { settled: 'withdrawn' }))).toBe('withdrawn');
    expect(goneWhy(new RpcError(AhpErrorCodes.NotFound, 'x is not waiting'))).toBe('notWaiting');
    expect(goneWhy(new Error('down'))).toBeUndefined();
  });
});
