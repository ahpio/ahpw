import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Scena } from '@softov/scena/types';
import type { Operation } from '../../bridges/operations.js';
import { runnableBy } from '../../bridges/own-grants.js';
import { operationItems } from '../operations/run.js';
import { createScena } from '@softov/scena/core';
import { agentActions, MAIN_ACTIONS, menuOperations, runAgentOperation, settleAnswer } from './main-actions.js';
import { SIGN_INS, signInKey, type SignIns } from './sign-in.js';

const { confirm, failed, request, settleProgress } = vi.hoisted(() => ({ confirm: vi.fn(), failed: vi.fn(), request: vi.fn(), settleProgress: vi.fn() }));

vi.mock('../../shell/notify/confirm.js', () => ({ confirm }));
vi.mock('../../shell/notify/say.js', () => ({ failed }));
vi.mock('../../shell/notify/progress.js', () => ({ settleProgress }));
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ request }) }));

/** The agents channel's operations as ahpd 0.17 lists them. */
const op = (id: string, grant: string, more: Partial<Operation> = {}): Operation => ({ id, kind: 'host', label: id, scopes: ['agent'], grant, status: 'idle', ...more });
const OPERATIONS: Operation[] = [
  op('pause', 'agent:put'),
  op('check', 'agent:put'),
  op('install', 'config:change', { confirmation: "Install this agent's program on this host?" }),
  op('login', 'config:change', { confirmation: "Sign this agent's program in on this host?" }),
  op('loginCode', 'config:change', { input: { type: 'object', properties: { code: { type: 'string', writeOnly: true, secret: true } } } }),
  op('remove', 'agent:remove', { confirmation: 'Remove this agent?' }),
];
const ids = (list: readonly Operation[]): string[] => list.map((one) => one.id);
/** A menu item as `operationItems` makes it. */
type Item = { title: string; disabled?: boolean; group?: string; color?: string };
const scena = { store: { set: vi.fn() }, commands: { execute: vi.fn() } } as unknown as Scena;
const place = { host: 'h', channel: 'x-ahpd-agents://', target: 'mine', held: { name: 'Mine' } };

beforeEach(() => {
  confirm.mockReset();
  failed.mockReset();
  request.mockReset();
  settleProgress.mockReset();
});

describe('agentActions', () => {
  it('draws Install and Log in first, the code as no button, and Remove alone in the danger zone', () => {
    const split = agentActions(OPERATIONS);
    expect(ids(split.main)).toEqual(['install', 'login']);
    expect(split.code?.id).toBe('loginCode');
    expect(ids(split.plain)).toEqual(['pause', 'check']);
    expect(ids(split.danger)).toEqual(['remove']);
  });

  it('gives a person without config:change no main action and no code field', () => {
    const split = agentActions(runnableBy(OPERATIONS, ['agent:put', 'agent:remove']));
    expect(split.main).toEqual([]);
    expect(split.code).toBeUndefined();
    expect(ids(split.danger)).toEqual(['remove']);
  });

  it('gives one who holds config:change, or every grant, both', () => {
    expect(ids(agentActions(runnableBy(OPERATIONS, ['config:change'])).main)).toEqual(['install', 'login']);
    expect(ids(agentActions(runnableBy(OPERATIONS, null)).main)).toEqual(['install', 'login']);
  });

  it('never offers the code in a menu, and leads the menu with the main actions, out of the red group', () => {
    const items = operationItems(scena, place, menuOperations(OPERATIONS), MAIN_ACTIONS) as Item[];
    expect(items.map((one) => one.title)).toEqual(['install', 'login', 'pause', 'check', 'remove']);
    expect(items[0]).not.toHaveProperty('color');
    expect(items[4]).toMatchObject({ group: 'more', color: 'red' });
  });

  it('turns a main action off while its row runs it', () => {
    const items = operationItems(scena, place, [{ ...OPERATIONS[2]!, status: 'running' }], MAIN_ACTIONS) as Item[];
    expect(items[0]?.disabled).toBe(true);
  });
});

describe('runAgentOperation', () => {
  it("asks the host's own question before an install, and sends nothing on a no", async () => {
    confirm.mockResolvedValue(false);
    expect(await runAgentOperation(scena, place, OPERATIONS[2]!)).toBeUndefined();
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: "Install this agent's program on this host?", tone: 'danger' }));
    expect(request).not.toHaveBeenCalled();
  });

  it("marks a failed install's notification failed, with its output", async () => {
    confirm.mockResolvedValue(true);
    request.mockResolvedValue({ ok: false, exitCode: 6, output: 'curl: (6) Could not resolve host', progressToken: 'x-ahpd-agents/install/mine/1', terminal: 'ahp-terminal://t' });
    await runAgentOperation(scena, place, OPERATIONS[2]!);
    expect(settleProgress).toHaveBeenCalledWith('h', 'x-ahpd-agents/install/mine/1', false, 'curl: (6) Could not resolve host');
  });

  it("keeps a sign-in's link and terminal from the login answer, for its page", async () => {
    confirm.mockResolvedValue(true);
    const link = 'https://accounts.google.com/o/oauth2/auth?client_id=fake';
    request.mockResolvedValue({ terminal: 'ahp-terminal://login', progressToken: 'x-ahpd-agents/login/mine/1', link, code: true, running: true, row: {} });
    const { store } = createScena();
    await runAgentOperation({ ...scena, store } as unknown as Scena, place, OPERATIONS[3]!);
    expect(store.get<SignIns>(SIGN_INS)?.[signInKey('h', 'mine')]).toEqual({ token: 'x-ahpd-agents/login/mine/1', terminal: 'ahp-terminal://login', link });
    expect(settleProgress).not.toHaveBeenCalled();
  });

  it("says the host's refusal in its words, and settles nothing", async () => {
    confirm.mockResolvedValue(true);
    const refusal = new Error('x-ahpd/agents/install needs config:change');
    request.mockRejectedValue(refusal);
    await runAgentOperation(scena, place, OPERATIONS[2]!);
    expect(failed).toHaveBeenCalledWith('Couldn\'t run install', refusal);
    expect(settleProgress).not.toHaveBeenCalled();
  });
});

describe('settleAnswer', () => {
  it('settles a run that has ended, and not a sign-in that still runs', () => {
    settleAnswer('h', { progressToken: 't', ok: true, output: '' });
    expect(settleProgress).toHaveBeenCalledWith('h', 't', true, '');
    settleProgress.mockReset();
    settleAnswer('h', { progressToken: 't', running: true, link: 'https://accounts.google.com/o' });
    settleAnswer('h', null);
    expect(settleProgress).not.toHaveBeenCalled();
  });
});
