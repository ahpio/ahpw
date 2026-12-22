import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Scena } from '@softov/scena/types';
import type { Operation } from '../../bridges/operations.js';
import { EMOJIcon } from '../emojis.js';
import { nameOf, operationItems, runOperation } from './run.js';

const { confirm, request } = vi.hoisted(() => ({ confirm: vi.fn(), request: vi.fn() }));

vi.mock('../../shell/notify/confirm.js', () => ({ confirm }));
vi.mock('../../shell/notify/say.js', () => ({ failed: vi.fn() }));
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ request }) }));

const scena = { store: { set: vi.fn() }, commands: { execute: vi.fn() } } as unknown as Scena;
const disable: Operation = { id: 'disable', kind: 'host', label: 'Disable', description: 'Turns the agent off.', scopes: ['agent'], grant: 'agent:put', status: 'idle' };
const remove: Operation = { ...disable, id: 'remove', label: 'Remove', confirmation: 'Remove this agent?' };
const place = { host: 'h', channel: 'x-ahpd-agents', target: 'claude', held: { name: 'Claude' } };

beforeEach(() => {
  confirm.mockReset();
  request.mockReset();
  request.mockResolvedValue({});
});

describe('runOperation', () => {
  const verify: Operation = { id: 'verify', kind: 'host', label: 'Open verification page', description: "Answers the page where the account this agent's program signs in as is verified, while it waits on one.", scopes: ['agent'], grant: 'config:change', status: 'idle' };
  const agents = { ...place, channel: 'x-ahpd-agents://' };

  it('runs an operation that only reads with no question, and answers what the host answered', async () => {
    request.mockResolvedValue({ verified: false, link: 'https://accounts.google.com/v3/signin/continue?plt=x' });
    expect(await runOperation(scena, agents, verify)).toEqual({ verified: false, link: 'https://accounts.google.com/v3/signin/continue?plt=x' });
    expect(confirm).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledOnce();
  });

  it("asks the host's own question before an operation that only reads, when it has one", async () => {
    confirm.mockResolvedValue(false);
    expect(await runOperation(scena, agents, { ...verify, confirmation: 'Read the page?' })).toBeUndefined();
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: 'Read the page?' }));
    expect(request).not.toHaveBeenCalled();
  });

  it('still asks before another operation with no question, and before verify on another channel', async () => {
    confirm.mockResolvedValue(false);
    await runOperation(scena, agents, disable);
    await runOperation(scena, { ...place, channel: 'x-ahpd-tunnels://' }, verify);
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(request).not.toHaveBeenCalled();
  });

  it('asks before an operation with no question, by its label, the name and its description, and sends nothing on a no', async () => {
    confirm.mockResolvedValue(false);
    await runOperation(scena, place, disable);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: 'Turns the agent off.', confirmLabel: 'Disable', tone: 'default' }));
    expect(request).not.toHaveBeenCalled();
  });

  it('runs it on a yes, and answers what the host answered', async () => {
    confirm.mockResolvedValue(true);
    request.mockResolvedValue({ progressToken: 't', ok: true });
    expect(await runOperation(scena, place, disable)).toEqual({ progressToken: 't', ok: true });
    expect(request).toHaveBeenCalledOnce();
  });

  it('answers nothing on a no, or when the host refuses, which it says', async () => {
    confirm.mockResolvedValue(false);
    expect(await runOperation(scena, place, disable)).toBeUndefined();
    confirm.mockResolvedValue(true);
    request.mockRejectedValue(new Error('refused'));
    expect(await runOperation(scena, place, disable)).toBeUndefined();
  });

  it("asks the host's own question in the danger tone", async () => {
    confirm.mockResolvedValue(true);
    await runOperation(scena, place, remove);
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: 'Remove this agent?', tone: 'danger' }));
  });

  it('opens the form of an operation with input, and asks nothing', async () => {
    await runOperation(scena, place, { ...disable, input: { type: 'object' } });
    expect(confirm).not.toHaveBeenCalled();
  });
});

describe('nameOf', () => {
  it('calls a record by its title, its name, else its id, and a list operation by nothing', () => {
    expect(nameOf({ ...place, held: { title: 'GitHub', name: 'x' } })).toBe('GitHub');
    expect(nameOf(place)).toBe('Claude');
    expect(nameOf({ ...place, held: {} })).toBe('claude');
    expect(nameOf({ host: 'h', channel: 'c' })).toBeUndefined();
  });
});

describe('operationItems', () => {
  it('attaches inferred icons from standard action names to menu items', () => {
    const items = operationItems(scena, place, [
      { ...disable, id: 'update', label: 'Edit' },
      { ...disable, id: 'revoke', label: 'Revoke', confirmation: 'Revoke?' },
      { ...disable, id: 'conversation/close', label: 'Close', confirmation: 'Close?' },
      remove,
    ]) as { title: string; icon?: string }[];
    expect(items.map((one) => ({ title: one.title, icon: one.icon }))).toEqual([
      { title: 'Edit', icon: EMOJIcon.edit },
      { title: 'Revoke', icon: EMOJIcon.clear },
      { title: 'Close', icon: EMOJIcon.close },
      { title: 'Remove', icon: EMOJIcon.trash },
    ]);
  });
});
