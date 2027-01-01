import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Scena } from '@softov/scena/types';
import type { Operation } from '../../bridges/operations.js';
import { runnableBy } from '../../bridges/own-grants.js';
import { operationItems } from '../operations/run.js';
import { createScena } from '@softov/scena/core';
import { agentActions, agentMenu, agentMenuItems, agentPageMenuItems, MAIN_ACTIONS, menuOperations, runAgentOperation, settleAnswer } from './main-actions.js';
import { SIGN_INS, signInKey, type SignIns } from './sign-in.js';

const { confirm, failed, done, warn, request, settleProgress, openSite } = vi.hoisted(() => ({
  confirm: vi.fn(), failed: vi.fn(), done: vi.fn(), warn: vi.fn(), request: vi.fn(), settleProgress: vi.fn(), openSite: vi.fn(),
}));

vi.mock('../../shell/notify/confirm.js', () => ({ confirm }));
vi.mock('../../shell/notify/say.js', () => ({ failed, done, warn }));
vi.mock('../../shell/sites/open.js', () => ({ openSite }));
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
  op('verify', 'config:change', { label: 'Open verification page' }),
  op('remove', 'agent:remove', { confirmation: 'Remove this agent?' }),
];
/** The operations without `verify`, as a row offers them outside the `verify` state. */
const WITHOUT_VERIFY = OPERATIONS.filter((one) => one.id !== 'verify');
/** A signed-in agent whose program supports ACP logout, so its row offers `logout`. */
const WITH_LOGOUT: Operation[] = [...OPERATIONS, op('logout', 'config:change', { label: 'Sign out', confirmation: "Sign this agent's program out on this host?" })];
/** Where each operation of a split is drawn, by id. */
const drawn = (split: ReturnType<typeof agentActions>) => ({
  main: ids(split.main),
  again: split.again?.id,
  plain: ids(split.plain),
  danger: ids(split.danger),
});
const ids = (list: readonly Operation[]): string[] => list.map((one) => one.id);
/** A menu item as `operationItems` makes it. */
type Item = { title: string; disabled?: boolean; group?: string; color?: string };
const scena = { store: { set: vi.fn() }, commands: { execute: vi.fn() } } as unknown as Scena;
const place = { host: 'h', channel: 'x-ahpd-agents://', target: 'mine', held: { name: 'Mine' } };
const VERIFY = OPERATIONS.find((one) => one.id === 'verify')!;

beforeEach(() => {
  confirm.mockReset();
  failed.mockReset();
  done.mockReset();
  warn.mockReset();
  openSite.mockReset();
  request.mockReset();
  settleProgress.mockReset();
});

describe('agentActions', () => {
  it('draws Install and Log in first, the code as no button, and Remove alone in the danger zone', () => {
    const split = agentActions(WITHOUT_VERIFY);
    expect(ids(split.main)).toEqual(['install', 'login']);
    expect(split.code?.id).toBe('loginCode');
    expect(ids(split.plain)).toEqual(['pause', 'check']);
    expect(ids(split.danger)).toEqual(['remove']);
  });

  it('gives a person without config:change no main action and no code field', () => {
    const split = agentActions(runnableBy(WITHOUT_VERIFY, ['agent:put', 'agent:remove']));
    expect(split.main).toEqual([]);
    expect(split.code).toBeUndefined();
    expect(ids(split.danger)).toEqual(['remove']);
  });

  it('gives one who holds config:change, or every grant, both', () => {
    expect(ids(agentActions(runnableBy(WITHOUT_VERIFY, ['config:change'])).main)).toEqual(['install', 'login']);
    expect(ids(agentActions(runnableBy(WITHOUT_VERIFY, null)).main)).toEqual(['install', 'login']);
  });

  it('never offers the code in a menu, and leads the menu with the main actions, out of the red group', () => {
    const items = operationItems(scena, place, menuOperations(WITHOUT_VERIFY), MAIN_ACTIONS) as Item[];
    expect(items.map((one) => one.title)).toEqual(['install', 'login', 'pause', 'check', 'remove']);
    expect(items[0]).not.toHaveProperty('color');
    expect(items[4]).toMatchObject({ group: 'more', color: 'red' });
  });

  it('turns a main action off while its row runs it', () => {
    const items = operationItems(scena, place, [{ ...OPERATIONS[2]!, status: 'running' }], MAIN_ACTIONS) as Item[];
    expect(items[0]?.disabled).toBe(true);
  });
});

describe('agentActions by sign-in state', () => {
  /** A signed-in agent's program is found, so Install is not offered. */
  const found = (list: readonly Operation[]): Operation[] => list.filter((one) => one.id !== 'install');

  it('shows Log in alone while the sign-in is required', () => {
    expect(drawn(agentActions(found(WITHOUT_VERIFY), 'required'))).toEqual({ main: ['login'], again: undefined, plain: ['pause', 'check'], danger: ['remove'] });
  });

  it('shows Open verification page alone while the account waits, with Log in kept for the menu', () => {
    expect(drawn(agentActions(found(OPERATIONS), 'verify'))).toEqual({ main: ['verify'], again: 'login', plain: ['pause', 'check'], danger: ['remove'] });
  });

  it('shows no sign-in action once ready, with Log in kept for the menu', () => {
    expect(drawn(agentActions(found(WITHOUT_VERIFY), 'ready'))).toEqual({ main: [], again: 'login', plain: ['pause', 'check'], danger: ['remove'] });
  });

  it('never draws Log in or Open verification page twice, whatever the host offers', () => {
    for (const state of ['required', 'verify', 'ready'] as const) {
      const split = agentActions(OPERATIONS, state);
      const all = [...ids(split.main), ...ids(split.plain), ...ids(split.danger)];
      expect(all.filter((id) => id === 'login' || id === 'verify').length).toBeLessThanOrEqual(1);
    }
    expect(ids(agentActions(OPERATIONS, 'required').main)).toEqual(['install', 'login']);
  });

  describe('a row that offers the flow sign-in', () => {
    const WITH_SIGNIN: Operation[] = [...OPERATIONS.slice(0, 4), op('signin', 'config:change', { label: 'Sign in', confirmation: 'Sign in?' }), ...OPERATIONS.slice(4)];

    it('draws Sign in, and never Log in beside it', () => {
      const split = agentActions(WITH_SIGNIN, 'required');
      expect(ids(split.main)).toEqual(['install', 'signin']);
      const all = [...ids(split.main), ...ids(split.plain), ...ids(split.danger), ...(split.again === undefined ? [] : [split.again.id])];
      expect(all).not.toContain('login');
    });

    it('keeps Sign in for the menu once ready, and Log in out of it', () => {
      const split = agentActions(found(WITH_SIGNIN), 'ready');
      expect(split.again?.id).toBe('signin');
      expect(ids([...split.plain, ...split.danger])).not.toContain('login');
    });

    it("leads a row with no state with Install and Sign in", () => {
      expect(ids(agentActions(WITH_SIGNIN).main)).toEqual(['install', 'signin']);
    });
  });

  it('keeps Install first beside the sign-in action', () => {
    expect(ids(agentActions(OPERATIONS, 'verify').main)).toEqual(['install', 'verify']);
  });

  it("keeps today's split for a row that says no state", () => {
    expect(drawn(agentActions(OPERATIONS))).toEqual({ main: ['install', 'login'], again: undefined, plain: ['pause', 'check', 'verify'], danger: ['remove'] });
  });

  it('gives no Sign in again to a person who may not run login', () => {
    expect(agentActions(runnableBy(OPERATIONS, ['agent:put', 'agent:remove']), 'ready').again).toBeUndefined();
  });
});

describe('agentMenu', () => {
  const titles = (menu: ReturnType<typeof agentMenu>) => ({ main: ids(menu.main), again: menu.again?.id, rest: ids(menu.rest) });

  it('holds Sign in again in the verify and ready states', () => {
    expect(titles(agentMenu(OPERATIONS, 'verify'))).toEqual({ main: ['install', 'verify'], again: 'login', rest: ['pause', 'check', 'remove'] });
    expect(titles(agentMenu(WITHOUT_VERIFY, 'ready'))).toEqual({ main: ['install'], again: 'login', rest: ['pause', 'check', 'remove'] });
  });

  it('holds no Sign in again while the sign-in is required, or when login is not offered', () => {
    expect(titles(agentMenu(WITHOUT_VERIFY, 'required'))).toEqual({ main: ['install', 'login'], again: undefined, rest: ['pause', 'check', 'remove'] });
    expect(agentMenu(WITHOUT_VERIFY.filter((one) => one.id !== 'login'), 'ready').again).toBeUndefined();
  });

  it('titles Sign in again, first in the last group and not red, and runs login', async () => {
    const items = agentMenuItems(scena, place, OPERATIONS, 'verify') as (Item & { onSelect: (menu: { closeMenu: () => void }) => void })[];
    expect(items.map((one) => one.title)).toEqual(['install', 'Open verification page', 'Sign in again', 'pause', 'check', 'remove']);
    expect(items[1]).not.toHaveProperty('group');
    expect(items[2]).toMatchObject({ group: 'more' });
    expect(items[2]).not.toHaveProperty('color');
    expect(items[5]).toMatchObject({ group: 'more', color: 'red' });
    confirm.mockResolvedValue(false);
    items[2]!.onSelect({ closeMenu: () => {} });
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: "Sign this agent's program in on this host?" })));
  });

  it("keeps today's menu for a row that says no state, and never the code", () => {
    expect(titles(agentMenu(OPERATIONS))).toEqual({ main: ['install', 'login'], again: undefined, rest: ['pause', 'check', 'verify', 'remove'] });
  });
});

describe('agentPageMenuItems', () => {
  const titles = (items: ReturnType<typeof agentPageMenuItems>): string[] => (items as Item[]).map((one) => one.title);

  it("holds the row menu without its main actions and danger operations, and never Open", () => {
    // The row's menu adds Open and New session outside `agentMenuItems`; the page is already open, so this menu starts from the split.
    const row = (agentMenuItems(scena, place, WITH_LOGOUT, 'ready') as Item[]).map((one) => one.title);
    const page = titles(agentPageMenuItems(scena, place, WITH_LOGOUT, 'ready'));
    expect(row).toEqual(['install', 'Sign in again', 'Sign out', 'pause', 'check', 'remove']);
    expect(page).toEqual(['Sign in again', 'Sign out', 'pause', 'check']);
    expect(page).toEqual(row.filter((title) => title !== 'install' && title !== 'remove'));
    expect(new Set(page).size).toBe(page.length);
  });

  it('leads with Sign in again and Sign out, out of red, and keeps the rest in the last group', () => {
    const items = agentPageMenuItems(scena, place, WITH_LOGOUT, 'verify') as Item[];
    expect(items.map((one) => one.title)).toEqual(['Sign in again', 'Sign out', 'pause', 'check']);
    expect(items[0]).toMatchObject({ group: 'more' });
    expect(items[0]).not.toHaveProperty('color');
    expect(items[1]).toMatchObject({ group: 'more' });
    expect(items[1]).not.toHaveProperty('color');
  });

  it('shows Sign out only while the row offers logout and the person may run it', () => {
    const noLogout = WITH_LOGOUT.filter((one) => one.id !== 'logout');
    expect(titles(agentPageMenuItems(scena, place, noLogout, 'ready'))).not.toContain('Sign out');
    const noGrant = runnableBy(WITH_LOGOUT, ['agent:put', 'agent:remove']);
    expect(titles(agentPageMenuItems(scena, place, noGrant, 'ready'))).not.toContain('Sign out');
    expect(titles(agentPageMenuItems(scena, place, noGrant, 'ready'))).not.toContain('Sign in again');
    const configOnly = runnableBy(WITH_LOGOUT, ['config:change']);
    expect(titles(agentPageMenuItems(scena, place, configOnly, 'ready'))).toContain('Sign out');
  });

  it("asks the host's confirmation first, then sends logout from the page's menu", async () => {
    const items = agentPageMenuItems(scena, place, WITH_LOGOUT, 'ready') as (Item & { onSelect: (menu: { closeMenu: () => void }) => void })[];
    const item = items.find((one) => one.title === 'Sign out')!;
    const closeMenu = vi.fn();
    confirm.mockResolvedValue(true);
    request.mockResolvedValue({ row: { id: 'mine', signIn: 'required' } });
    item.onSelect({ closeMenu });
    expect(closeMenu).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('x-ahpd/invokeOperation', { channel: 'x-ahpd-agents://', operationId: 'logout', target: { id: 'mine' } }));
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: "Sign this agent's program out on this host?", tone: 'danger' }));
  });
});

describe('Sign out', () => {
  const signOut = (menu: ReturnType<typeof agentMenu>) => menu.signOut?.id;

  it('is in the menu only while the row offers logout and the person may run it', () => {
    expect(signOut(agentMenu(WITH_LOGOUT, 'ready'))).toBe('logout');
    expect(signOut(agentMenu(OPERATIONS, 'ready'))).toBeUndefined();
    expect(signOut(agentMenu(runnableBy(WITH_LOGOUT, ['agent:put', 'agent:remove']), 'ready'))).toBeUndefined();
    expect(signOut(agentMenu(runnableBy(WITH_LOGOUT, ['config:change']), 'ready'))).toBe('logout');
  });

  it('leads the last group beside Sign in again, out of red, and never on the page', () => {
    const items = agentMenuItems(scena, place, WITH_LOGOUT, 'ready') as Item[];
    expect(items.map((one) => one.title)).toEqual(['install', 'Sign in again', 'Sign out', 'pause', 'check', 'remove']);
    expect(items[2]).toMatchObject({ group: 'more' });
    expect(items[2]).not.toHaveProperty('color');
    for (const state of [undefined, 'required', 'verify', 'ready'] as const) {
      const split = agentActions(WITH_LOGOUT, state);
      expect([...ids(split.main), ...ids(split.plain), ...ids(split.danger)]).not.toContain('logout');
    }
  });

  it("asks the host's confirmation first, then sends logout", async () => {
    const items = agentMenuItems(scena, place, WITH_LOGOUT, 'ready') as (Item & { onSelect: (menu: { closeMenu: () => void }) => void })[];
    const item = items.find((one) => one.title === 'Sign out')!;
    const closeMenu = vi.fn();
    confirm.mockResolvedValue(true);
    request.mockResolvedValue({ row: { id: 'mine', signIn: 'required' } });
    item.onSelect({ closeMenu });
    expect(closeMenu).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('x-ahpd/invokeOperation', { channel: 'x-ahpd-agents://', operationId: 'logout', target: { id: 'mine' } }));
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ body: "Sign this agent's program out on this host?", tone: 'danger' }));
  });

  it('sends nothing on a no, and says a refusal in the host\'s words', async () => {
    const logout = WITH_LOGOUT.find((one) => one.id === 'logout')!;
    confirm.mockResolvedValue(false);
    await runAgentOperation(scena, place, logout);
    expect(request).not.toHaveBeenCalled();

    confirm.mockResolvedValue(true);
    const refusal = new Error('x-ahpd/agents/logout needs config:change');
    request.mockRejectedValue(refusal);
    await runAgentOperation(scena, place, logout);
    expect(failed).toHaveBeenCalledWith("Couldn't run Sign out", refusal);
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

describe('Open verification page', () => {
  const link = 'https://accounts.google.com/v3/signin/continue?plt=AL-fake&continue=x';

  it("asks nothing, and opens the answer's https: page in a new tab that cannot reach back", async () => {
    request.mockResolvedValue({ verified: false, link, row: { id: 'mine' } });
    const { store } = createScena();
    await runAgentOperation({ ...scena, store } as unknown as Scena, place, VERIFY);
    expect(confirm).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledWith('x-ahpd/invokeOperation', { channel: 'x-ahpd-agents://', operationId: 'verify', target: { id: 'mine' } });
    expect(openSite).toHaveBeenCalledWith(link, 'noopener,noreferrer');
    expect(warn).not.toHaveBeenCalled();
    // The link is opened and dropped: the store never holds it.
    expect(JSON.stringify(store.get(SIGN_INS) ?? {})).not.toContain('accounts.google.com');
  });

  it('says the account is verified, and opens nothing', async () => {
    request.mockResolvedValue({ verified: true, row: { id: 'mine' } });
    await runAgentOperation(scena, place, VERIFY);
    expect(done).toHaveBeenCalledWith('The account is verified');
    expect(openSite).not.toHaveBeenCalled();
  });

  it('says there is no page when the answer names none', async () => {
    request.mockResolvedValue({ verified: false, row: { id: 'mine' } });
    await runAgentOperation(scena, place, VERIFY);
    expect(warn).toHaveBeenCalledWith('There is no verification page to open');
    expect(openSite).not.toHaveBeenCalled();
  });

  it('opens no link that is not https:, and says there is no page', async () => {
    for (const bad of ['http://accounts.google.com/v3', 'javascript:alert(1)', 'data:text/html,hi', 'not a url']) {
      request.mockResolvedValue({ verified: false, link: bad, row: {} });
      await runAgentOperation(scena, place, VERIFY);
    }
    expect(openSite).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(4);
  });

  it('opens nothing and says nothing more when the host refuses', async () => {
    request.mockRejectedValue(new Error('x-ahpd/invokeOperation needs config:change'));
    await runAgentOperation(scena, place, VERIFY);
    expect(failed).toHaveBeenCalledOnce();
    expect(openSite).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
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
