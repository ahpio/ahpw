// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RpcError } from '@microsoft/agent-host-protocol/client';
import { NO_OFFERS, type Offers } from './offers.js';
import { checkUpdate, mayForceUpdate, mayUpdateHost, readVersion, tellNewer, UPDATE, UPDATE_HOST, updateHost, VERSION, type HostVersion } from './update.js';

const { request, published } = vi.hoisted(() => ({ request: vi.fn(), published: vi.fn() }));

vi.mock('./data.js', () => ({
  hostBridge: () => ({ request }),
  ahpPaths: (host: string) => ({ offers: `${host}/offers`, version: `${host}/version` }),
}));
vi.mock('../shell/notify/context.js', () => ({ tryNotify: (fn: (n: unknown) => void) => { fn({ publish: published }); return true; } }));

const BOTH: Offers = { ...NO_OFFERS, methods: [VERSION, UPDATE] };
const NEWER: HostVersion = { current: '0.16.0', latest: '0.17.0', checkedAt: '2026-12-15T09:00:00.000Z', newer: true, mayUpdate: true };

/** A store over a map, enough for `readVersion`. */
const storeOf = (offers: Offers) => {
  const kept = new Map<string, unknown>([['h/offers', offers]]);
  return { get: (path: string) => kept.get(path), set: (path: string, value: unknown) => { kept.set(path, value); }, kept };
};

beforeEach(() => {
  request.mockReset();
  published.mockReset();
  localStorage.clear();
});

describe('the host version', () => {
  it('reads x-ahpd/version into the store, and tells what it heard', async () => {
    request.mockResolvedValue(NEWER);
    const store = storeOf(BOTH);
    const heard = vi.fn();
    await expect(readVersion(store as never, 'h', heard)).resolves.toEqual(NEWER);
    expect(request).toHaveBeenCalledWith(VERSION, {});
    expect(store.kept.get('h/version')).toEqual(NEWER);
    expect(heard).toHaveBeenCalledWith(NEWER);
  });

  it('asks nothing of a host that does not offer it, and writes null', async () => {
    const store = storeOf(NO_OFFERS);
    await expect(readVersion(store as never, 'h')).resolves.toBeNull();
    expect(request).not.toHaveBeenCalled();
    expect(store.kept.get('h/version')).toBeNull();
  });

  it('writes null when the host fails to answer', async () => {
    request.mockRejectedValue(new Error('gone'));
    const store = storeOf(BOTH);
    await expect(readVersion(store as never, 'h')).resolves.toBeNull();
    expect(store.kept.get('h/version')).toBeNull();
  });

  it('offers the update only to the host\'s own connection of a host that offers it', () => {
    expect(mayUpdateHost(BOTH, NEWER)).toBe(true);
    expect(mayUpdateHost(BOTH, { ...NEWER, mayUpdate: false })).toBe(false);
    expect(mayUpdateHost({ ...NO_OFFERS, methods: [VERSION] }, NEWER)).toBe(false);
    expect(mayUpdateHost(BOTH, null)).toBe(false);
  });

  it('checks with check, updates with no params, and with force when forced', async () => {
    request.mockResolvedValue({});
    await checkUpdate('h');
    expect(request).toHaveBeenLastCalledWith(UPDATE, { check: true });
    await updateHost('h');
    expect(request).toHaveBeenLastCalledWith(UPDATE, {});
    await updateHost('h', true);
    expect(request).toHaveBeenLastCalledWith(UPDATE, { force: true });
  });

  it('does not offer to force a refusal of a caller who may never update', () => {
    expect(mayForceUpdate(new RpcError(-32009, 'only the deployment token may'))).toBe(false);
    expect(mayForceUpdate(new RpcError(-32603, 'a turn is running'))).toBe(true);
  });
});

describe('telling a person', () => {
  it('tells once per version, with Update for the host\'s own connection', () => {
    tellNewer('h', NEWER, BOTH, 'laptop');
    tellNewer('h', NEWER, BOTH, 'laptop');
    expect(published).toHaveBeenCalledOnce();
    const said = published.mock.calls[0]![0] as { title: string; description: string; actions: { command: string; args: unknown }[] };
    expect(said.title).toContain('0.17.0');
    expect(said.description).toContain('0.16.0');
    expect(said.actions).toEqual([expect.objectContaining({ command: UPDATE_HOST, args: { host: 'h' } })]);
    tellNewer('h', { ...NEWER, latest: '0.17.1' }, BOTH, 'laptop');
    expect(published).toHaveBeenCalledTimes(2);
  });

  it('names the command to run on the host when this connection may not update', () => {
    tellNewer('h', { ...NEWER, mayUpdate: false }, BOTH, 'laptop');
    const said = published.mock.calls[0]![0] as { description: string; actions: { command: string }[] };
    expect(said.description).toContain('ahpd update');
    expect(said.actions).toEqual([expect.objectContaining({ command: 'ahp.openHostInfo' })]);
  });

  it('tells nothing when nothing is newer, or the check is off', () => {
    tellNewer('h', { ...NEWER, newer: false }, BOTH, 'laptop');
    tellNewer('h', { current: '0.16.0', newer: false, mayUpdate: true }, BOTH, 'laptop');
    expect(published).not.toHaveBeenCalled();
  });
});
