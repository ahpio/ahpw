import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerMessages, setLocale } from '@softov/scena';

/** An async queue a test pushes events into, as the SDK's event streams. */
class Queue<T> implements AsyncIterableIterator<T> {
  private items: T[] = [];
  private takers: ((value: IteratorResult<T>) => void)[] = [];
  push(item: T): void {
    const taker = this.takers.shift();
    if (taker !== undefined) taker({ value: item, done: false });
    else this.items.push(item);
  }
  next(): Promise<IteratorResult<T>> {
    const item = this.items.shift();
    if (item !== undefined) return Promise.resolve({ value: item, done: false });
    return new Promise((resolve) => this.takers.push(resolve));
  }
  [Symbol.asyncIterator](): AsyncIterableIterator<T> {
    return this;
  }
}

/** The fake client's hosts: each one's status, and what its requests answer. */
const status = new Map<string, string>();
/** Each host's last sequence number. */
const seqs = new Map<string, number>();
/** What each `dispatch` sent, as host, channel and action type. */
const dispatched: [string, string, string][] = [];
/** The sessions `listSessions` answers with, while a test sets them; else it answers as any request. */
let listedSessions: { resource: string }[] | undefined;
/** The client id each host knows this page by, once a test gives one. */
const clientIds = new Map<string, string>();
const subscribed: [string, string][] = [];
const unsubscribed: [string, string][] = [];
/** While set, every subscribe waits for it before it answers. */
let answers: Promise<void> | undefined;
const removed: string[] = [];
/** The hosts each `addHost` named, in order. */
const added: string[] = [];
/** The hosts each `reconnectHost` named, in order. */
const reconnected: string[] = [];
let hostEvents: Queue<unknown>;
let channelEvents: Queue<unknown>;

class FakeMultiHostClient {
  constructor() {
    hostEvents = new Queue();
    channelEvents = new Queue();
  }
  async addHost(config: { id: string }): Promise<void> {
    added.push(config.id);
    if (!status.has(config.id)) status.set(config.id, 'connecting');
  }
  host(id: string) {
    const now = status.get(id);
    return now === undefined ? undefined : { id, state: { status: now }, agents: [], terminals: [], subscriptions: [], serverSeq: seqs.get(id) ?? 0, ...(clientIds.has(id) ? { clientId: clientIds.get(id) } : {}) };
  }
  hostsSnapshot() {
    return [...status.keys()].map((id) => this.host(id));
  }
  client(id: string) {
    return { rawClient: () => ({ request: async (method: string) => (method === 'listSessions' && listedSessions !== undefined ? { items: listedSessions } : { host: id, method }), setServerRequestHandler: () => undefined }) };
  }
  async subscribe(id: string, uri: string) {
    subscribed.push([id, uri]);
    if (answers !== undefined) await answers;
    return { snapshot: { state: { host: id, uri } } };
  }
  async unsubscribe(id: string, uri: string): Promise<void> {
    unsubscribed.push([id, uri]);
  }
  dispatch(id: string, channel: string, action: { type: string }) {
    dispatched.push([id, channel, action.type]);
    return { clientSeq: 1 };
  }
  hostEvents() {
    return hostEvents;
  }
  events() {
    return channelEvents;
  }
  aggregatedSessions() {
    return [];
  }
  async reconnectHost(id: string): Promise<void> {
    reconnected.push(id);
  }
  async removeHost(id: string): Promise<void> {
    status.delete(id);
    removed.push(id);
  }
  async shutdown(): Promise<void> {}
}

vi.mock('@microsoft/agent-host-protocol/hosts', () => ({ MultiHostClient: FakeMultiHostClient, ROOT_RESOURCE_URI: 'ahp-root:/' }));

const listeners = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
vi.stubGlobal('window', { ...listeners, location: { host: 'localhost:9187' }, setTimeout, requestAnimationFrame: (fn: () => void) => setTimeout(fn, 0) });
vi.stubGlobal('document', { ...listeners, hidden: true, visibilityState: 'hidden' });

const data = await import('./data.js');

const store = { set: vi.fn(), get: vi.fn(() => undefined), clearNamespace: vi.fn() };
const reducer = (state: never) => state;
/** Let the event loops of the data layer read what was pushed. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(async () => {
  status.clear();
  subscribed.length = 0;
  unsubscribed.length = 0;
  answers = undefined;
  store.set.mockClear();
  removed.length = 0;
  added.length = 0;
  reconnected.length = 0;
  await data.ahpProvider.provider.load(store as never, undefined as never);
});

afterEach(async () => {
  await data.ahpProvider.provider.unload?.(store as never, undefined as never);
});

describe('hostBridge', () => {
  it('gives the same handle for a host each time, and the window\'s host is daemon in mono', async () => {
    expect(data.hostBridge('a')).toBe(data.hostBridge('a'));
    expect(data.windowHost()).toBe('daemon');
    status.set('daemon', 'connected');
    await expect(data.hostBridge(data.windowHost()).request('listSessions' as never, {} as never)).resolves.toEqual({ host: 'daemon', method: 'listSessions' });
  });

  it('keeps each host\'s followed channels its own', async () => {
    status.set('a', 'connected');
    status.set('b', 'connected');
    data.hostBridge('a').follow('one://x', reducer);
    data.hostBridge('b').follow('one://y', reducer);
    await settle();
    expect(subscribed).toEqual([['a', 'one://x'], ['b', 'one://y']]);

    // A host that connects again takes back only its own channels.
    subscribed.length = 0;
    hostEvents.push({ type: 'connected', hostId: 'a', generation: 2 });
    await settle();
    expect(subscribed).toEqual([['a', 'one://x']]);
  });

  it('writes each host\'s facts under its own paths', async () => {
    expect(data.ahpPaths('a b').connection).toBe('$/ahp/hosts/a%20b/connection');
    expect(data.channelPath('a', 'one://x')).toBe('$/ahp/hosts/a/channels/one%3A%2F%2Fx');
    status.set('a', 'connected');
    store.set.mockClear();
    hostEvents.push({ type: 'connected', hostId: 'a', generation: 3 });
    await settle();
    expect(store.set).toHaveBeenCalledWith('$/ahp/hosts/a/connection', { status: 'connected', error: null, generation: 3 });
    expect(store.set.mock.calls.some(([path]) => String(path).startsWith('$/ahp/hosts/daemon/'))).toBe(false);
  });

  it('refuses the requests of a host that failed, and not those of another', async () => {
    status.set('a', 'connecting');
    status.set('b', 'connecting');
    const onA = data.hostBridge('a').request('listSessions' as never, {} as never);
    const onB = data.hostBridge('b').request('listSessions' as never, {} as never);
    onA.catch(() => undefined);

    status.set('a', 'failed');
    hostEvents.push({ type: 'stateChanged', hostId: 'a', state: { status: 'failed', error: new Error('refused') } });
    await settle();
    await expect(onA).rejects.toThrow();

    status.set('b', 'connected');
    hostEvents.push({ type: 'connected', hostId: 'b', generation: 1 });
    await expect(onB).resolves.toEqual({ host: 'b', method: 'listSessions' });
  });
});

describe('a host\'s facts', () => {
  it('writes the sequence number apart, and the facts only when they change', async () => {
    const held = new Map<unknown, unknown>();
    const fake = store as unknown as { get: ReturnType<typeof vi.fn>; set: ReturnType<typeof vi.fn> };
    fake.get.mockImplementation((path: unknown) => held.get(path));
    fake.set.mockImplementation((path: unknown, value: unknown) => { held.set(path, value); });
    try {
      status.set('a', 'connected');
      seqs.set('a', 1);
      hostEvents.push({ type: 'connected', hostId: 'a', generation: 1 });
      await settle();
      const facts = held.get(data.ahpPaths('a').host);
      expect(facts).toMatchObject({ clientId: undefined, subscriptions: 0 });
      expect(held.get(data.ahpPaths('a').serverSeq)).toBe(1);
      seqs.set('a', 2);
      hostEvents.push({ type: 'connected', hostId: 'a', generation: 2 });
      await settle();
      expect(held.get(data.ahpPaths('a').serverSeq)).toBe(2);
      expect(held.get(data.ahpPaths('a').host)).toBe(facts);
    } finally {
      fake.get.mockImplementation(() => undefined);
      fake.set.mockImplementation(() => undefined);
      seqs.clear();
    }
  });
});

describe('an action the host refused', () => {
  const chat = 'ahp-chat://default/s1';
  const turn = { type: 'chat/turnStarted', turnId: 't1', message: { text: 'hello' } };
  /** A store that keeps what is written, and the channel's state as the reducer leaves it. */
  const keeping = () => {
    const held = new Map<unknown, unknown>();
    const fake = store as unknown as { get: ReturnType<typeof vi.fn>; set: ReturnType<typeof vi.fn> };
    fake.get.mockImplementation((path: unknown) => held.get(path));
    fake.set.mockImplementation((path: unknown, value: unknown) => { held.set(path, value); });
    return {
      held,
      done: () => {
        fake.get.mockImplementation(() => undefined);
        fake.set.mockImplementation(() => undefined);
        clientIds.clear();
      },
    };
  };
  /** Wait past the hidden page's write timer. */
  const written = () => new Promise((resolve) => setTimeout(resolve, 150));

  it('is not reduced into the channel\'s state, and is kept for the page that sent it, once', async () => {
    const { held, done } = keeping();
    try {
      status.set('a', 'connected');
      clientIds.set('a', 'me');
      const reduced = vi.fn((state: unknown) => state);
      const release = data.hostBridge('a').follow(chat, reduced as never);
      await settle();
      held.set(data.channelPath('a', chat), { turns: [] });
      const refusal = { channel: chat, action: turn, serverSeq: 5, origin: { clientId: 'me', clientSeq: 7 }, rejectionReason: 'There is no bot .' };
      channelEvents.push({ hostId: 'a', event: { type: 'action', params: refusal } });
      // The host says it again to its sender alone; it is one refusal.
      channelEvents.push({ hostId: 'a', event: { type: 'action', params: refusal } });
      await written();
      expect(reduced).not.toHaveBeenCalled();
      expect(held.get(data.channelPath('a', chat))).toEqual({ turns: [] });
      expect(held.get(data.refusalsPath('a', chat))).toEqual([
        { channel: chat, clientSeq: 7, type: 'chat/turnStarted', reason: 'There is no bot .', action: turn },
      ]);
      data.dismissRefusal('a', chat, 7);
      expect(held.get(data.refusalsPath('a', chat))).toBeUndefined();
      release();
    } finally {
      done();
    }
  });

  it('keeps no refusal of another client\'s action, and reduces neither', async () => {
    const { held, done } = keeping();
    try {
      status.set('a', 'connected');
      clientIds.set('a', 'me');
      const reduced = vi.fn((state: unknown) => state);
      const release = data.hostBridge('a').follow(chat, reduced as never);
      await settle();
      held.set(data.channelPath('a', chat), { turns: [] });
      channelEvents.push({ hostId: 'a', event: { type: 'action', params: { channel: chat, action: turn, serverSeq: 5, origin: { clientId: 'other', clientSeq: 7 }, rejectionReason: 'no' } } });
      await written();
      expect(reduced).not.toHaveBeenCalled();
      expect(held.get(data.refusalsPath('a', chat))).toBeUndefined();
      release();
    } finally {
      done();
    }
  });

  it('lets go of a refused setting once the same kind of action of this page is taken', async () => {
    const { held, done } = keeping();
    try {
      status.set('a', 'connected');
      clientIds.set('a', 'me');
      const session = 'ahp-session:/s1';
      const change = { type: 'session/configChanged', config: { mode: 'plan' } };
      channelEvents.push({ hostId: 'a', event: { type: 'action', params: { channel: session, action: change, serverSeq: 1, origin: { clientId: 'me', clientSeq: 1 }, rejectionReason: 'mode is read-only' } } });
      await written();
      expect(held.get(data.refusalsPath('a', session))).toMatchObject([{ type: 'session/configChanged', reason: 'mode is read-only' }]);
      channelEvents.push({ hostId: 'a', event: { type: 'action', params: { channel: session, action: { type: 'session/isReadChanged', isRead: true }, serverSeq: 2, origin: { clientId: 'me', clientSeq: 2 } } } });
      await written();
      expect(held.get(data.refusalsPath('a', session))).toHaveLength(1);
      channelEvents.push({ hostId: 'a', event: { type: 'action', params: { channel: session, action: change, serverSeq: 3, origin: { clientId: 'me', clientSeq: 3 } } } });
      await written();
      expect(held.get(data.refusalsPath('a', session))).toBeUndefined();
    } finally {
      done();
    }
  });
});

describe('a session the host deleted', () => {
  const session = 'ahp-session:/d92a7e52';
  const chat = 'ahp-chat:/c1';
  const keeping = () => {
    const held = new Map<unknown, unknown>();
    const fake = store as unknown as { get: ReturnType<typeof vi.fn>; set: ReturnType<typeof vi.fn> };
    fake.get.mockImplementation((path: unknown) => held.get(path));
    fake.set.mockImplementation((path: unknown, value: unknown) => { held.set(path, value); });
    return {
      held,
      done: () => {
        fake.get.mockImplementation(() => undefined);
        fake.set.mockImplementation(() => undefined);
        clientIds.clear();
        dispatched.length = 0;
        listedSessions = undefined;
      },
    };
  };

  it('is said deleted elsewhere when the host removes it, and nothing more is sent on it or its chats', async () => {
    const { held, done } = keeping();
    try {
      status.set('h1', 'connected');
      held.set(data.channelPath('h1', session), { defaultChat: chat, chats: [{ resource: chat }] });
      data.hostBridge('h1').dispatch(session, { type: 'session/isReadChanged' } as never);
      channelEvents.push({ hostId: 'h1', event: { type: 'sessionRemoved', params: { session } } });
      await settle();
      expect(held.get(data.gonePath('h1', session))).toBe('elsewhere');
      data.hostBridge('h1').dispatch(session, { type: 'session/isReadChanged' } as never);
      data.hostBridge('h1').dispatch(chat, { type: 'chat/draftChanged' } as never);
      await expect(data.hostBridge('h1').dispatchAndWait(chat, { type: 'chat/turnStarted' } as never)).rejects.toThrow();
      // Another session of the host is sent on as before.
      data.hostBridge('h1').dispatch('ahp-session:/other', { type: 'session/isReadChanged' } as never);
      expect(dispatched).toEqual([['h1', session, 'session/isReadChanged'], ['h1', 'ahp-session:/other', 'session/isReadChanged']]);
    } finally {
      done();
    }
  });

  it('is this page\'s delete when this page deleted it, which the host\'s notice after does not change', async () => {
    const { held, done } = keeping();
    try {
      status.set('h2', 'connected');
      data.deletedHere('h2', session);
      expect(held.get(data.gonePath('h2', session))).toBe('here');
      channelEvents.push({ hostId: 'h2', event: { type: 'sessionRemoved', params: { session } } });
      await settle();
      expect(held.get(data.gonePath('h2', session))).toBe('here');
    } finally {
      done();
    }
  });

  it('is gone on a "No agent for session" refusal only once the host no longer lists it', async () => {
    const { held, done } = keeping();
    try {
      status.set('h3', 'connected');
      clientIds.set('h3', 'me');
      const refusal = (seq: number) => ({ hostId: 'h3', event: { type: 'action', params: { channel: session, action: { type: 'session/isReadChanged' }, serverSeq: seq, origin: { clientId: 'me', clientSeq: seq }, rejectionReason: `No agent for session: ${session}` } } });
      // Listed still: its agent is away, and the session is not deleted.
      listedSessions = [{ resource: session }];
      channelEvents.push(refusal(1));
      await settle();
      await settle();
      expect(held.get(data.gonePath('h3', session))).toBeUndefined();
      listedSessions = [];
      channelEvents.push(refusal(2));
      await settle();
      await settle();
      expect(held.get(data.gonePath('h3', session))).toBe('elsewhere');
    } finally {
      done();
    }
  });
});

describe('one subscribe per channel', () => {
  const session = 'ahp-session:/one';
  /** Holds every subscribe's answer until the returned function is called. */
  const holdAnswers = (): (() => void) => {
    let open = (): void => undefined;
    answers = new Promise((resolve) => { open = resolve; });
    return open;
  };
  const errorsSet = () => store.set.mock.calls.filter(([path, value]) => path === data.channelErrorPath('a', session) && value !== null);

  it('shares a page\'s subscribe with a one-off read that comes while it is read', async () => {
    status.set('a', 'connected');
    const answer = holdAnswers();
    data.hostBridge('a').follow(session, reducer);
    const read = data.hostBridge('a').readOnce(session);
    await settle();
    answer();
    await expect(read).resolves.toEqual({ host: 'a', uri: session });
    await settle();
    expect(subscribed).toEqual([['a', session]]);
    expect(unsubscribed).toEqual([]);
    expect(store.set).toHaveBeenCalledWith(data.channelPath('a', session), { host: 'a', uri: session });
    expect(errorsSet()).toEqual([]);
  });

  it('shares a one-off read\'s subscribe with a page that opens while it is read, and keeps it', async () => {
    status.set('a', 'connected');
    const answer = holdAnswers();
    const read = data.hostBridge('a').readOnce(session);
    await settle();
    data.hostBridge('a').follow(session, reducer);
    answer();
    await read;
    await settle();
    expect(subscribed).toEqual([['a', session]]);
    expect(unsubscribed).toEqual([]);
    expect(store.set).toHaveBeenCalledWith(data.channelPath('a', session), { host: 'a', uri: session });
  });

  it('lets a one-off read go once it is answered, when no page follows the channel', async () => {
    status.set('a', 'connected');
    await data.hostBridge('a').readOnce(session);
    expect(subscribed).toEqual([['a', session]]);
    expect(unsubscribed).toEqual([['a', session]]);
  });

  it('unsubscribes a released page only after the subscribe in flight is answered', async () => {
    vi.useFakeTimers();
    try {
      status.set('a', 'connected');
      const answer = holdAnswers();
      const stop = data.hostBridge('a').follow(session, reducer);
      const read = data.hostBridge('a').readOnce(session);
      stop();
      await vi.advanceTimersByTimeAsync(5_000);
      expect(unsubscribed).toEqual([]);
      answer();
      await read;
      await vi.advanceTimersByTimeAsync(0);
      expect(subscribed).toEqual([['a', session]]);
      expect(unsubscribed).toEqual([['a', session]]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('the page\'s language', () => {
  it('connects each connected host again when it changes, and not on a repeat', async () => {
    registerMessages('pt-BR', {});
    status.set('a', 'connected');
    status.set('b', 'failed');
    try {
      setLocale('pt-BR');
      await settle();
      expect(reconnected).toEqual(['a']);
      setLocale('pt-BR');
      await settle();
      expect(reconnected).toEqual(['a']);
    } finally {
      setLocale('en');
    }
  });
});

describe('a window with every host', () => {
  it('connects to each host the embedder lists, adds a new one, and lets a removed one go', async () => {
    let list = [{ id: 'a', name: 'A', url: 'ws://a:1' }, { id: 'b', name: 'B', url: 'ws://b:1' }];
    let onHosts: (hosts: typeof list) => void = () => undefined;
    (globalThis as Record<string, unknown>).ahpwEmbedder = {
      mode: 'multi',
      hostUrl: '*',
      host: async () => list[0],
      hosts: async () => list,
      token: async () => null,
      onHosts: (handler: (hosts: typeof list) => void) => { onHosts = handler; return () => undefined; },
    };
    vi.resetModules();
    const multi = await import('./data.js');
    await multi.ahpProvider.provider.unload?.(store as never, undefined as never);
    added.length = 0;
    await multi.ahpProvider.provider.load(store as never, undefined as never);
    expect(added).toEqual(['a', 'b']);
    expect(() => multi.windowHost()).toThrow();

    list = [{ id: 'b', name: 'B', url: 'ws://b:1' }, { id: 'c', name: 'C', url: 'ws://c:1' }];
    onHosts(list);
    await settle();
    expect(added).toEqual(['a', 'b', 'c']);
    expect(removed).toEqual(['a']);
    await multi.ahpProvider.provider.unload?.(store as never, undefined as never);
    delete (globalThis as Record<string, unknown>).ahpwEmbedder;
  });

  it('connects mono to the one host, daemon', async () => {
    expect(added).toEqual(['daemon']);
  });
});


describe('a host\'s session list', () => {
  it('writes each session\'s summary only when it changes, and clears one no longer listed', () => {
    const values = new Map<string, unknown>();
    const kept = { set: vi.fn((path: string, value: unknown) => values.set(path, value)), get: (path: string) => values.get(path) };
    const one = { resource: 's:/1', title: 'one', modifiedAt: 'b' } as never;
    const two = { resource: 's:/2', title: 'two', modifiedAt: 'a' } as never;
    data.writeSessions(kept as never, 'h', [one, two]);
    expect(values.get(data.summaryPath('h', 's:/1'))).toBe(one);
    expect(values.get(data.summaryPath('h', 's:/2'))).toBe(two);

    // Session 2 changes: session 1's path is not written again.
    kept.set.mockClear();
    const twoNow = { resource: 's:/2', title: 'two', modifiedAt: 'c' } as never;
    data.writeSessions(kept as never, 'h', [twoNow, one]);
    const written = kept.set.mock.calls.map(([path]) => path);
    expect(written).toContain(data.summaryPath('h', 's:/2'));
    expect(written).not.toContain(data.summaryPath('h', 's:/1'));

    data.writeSessions(kept as never, 'h', [twoNow]);
    expect(values.get(data.summaryPath('h', 's:/1'))).toBeUndefined();
  });
});

describe('what a host asks this browser', () => {
  it('answers a ping, as the host answers a client\'s, and refuses a method it does not know', async () => {
    const answer = data.hostRequests(store as never, 'a');
    await expect(answer('ping', { channel: 'ahp-root://' })).resolves.toEqual({});
    await expect(answer('nothing/here', {})).rejects.toMatchObject({ code: -32601 });
  });
});
