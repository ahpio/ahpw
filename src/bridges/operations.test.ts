import { beforeEach, describe, expect, it, vi } from 'vitest';
import { INVOKE_OPERATION, invokeOperation, listOperations, madeId, OPERATION_FORM, operationForm, operationsReducer, rowOperations, startingInput, type Operation, type OperationsState } from './operations.js';
import { runnableBy } from './own-grants.js';

const { request, refreshOffers } = vi.hoisted(() => ({ request: vi.fn(), refreshOffers: vi.fn() }));

vi.mock('./data.js', () => ({ hostBridge: () => ({ request, refreshOffers }) }));

beforeEach(() => {
  request.mockReset();
  refreshOffers.mockReset();
  refreshOffers.mockResolvedValue(undefined);
});

const op = (id: string, kind: string, scopes: string[]): Operation => ({ id, kind, scopes, grant: 'g', status: 'idle' });

const TUNNEL_OPS: Operation[] = [
  op('devtunnel/create', 'devtunnel', ['list']),
  op('devtunnel/remove', 'devtunnel', ['tunnel']),
  op('cloudflare/create', 'cloudflare', ['list']),
  op('cloudflare/remove', 'cloudflare', ['tunnel']),
];

describe('a channel with operations', () => {
  it('folds added, changed, removed and operations', () => {
    const fold = operationsReducer('x-ahpd-tunnels');
    let state: OperationsState = { records: [], operations: [] };
    state = fold(state, { type: 'x-ahpd-tunnels/added', id: 'a', record: { id: 'a', status: 'stopped' } });
    state = fold(state, { type: 'x-ahpd-tunnels/changed', id: 'a', record: { id: 'a', status: 'running' } });
    state = fold(state, { type: 'x-ahpd-tunnels/added', id: 'b', record: { id: 'b' } });
    expect(state.records).toEqual([{ id: 'a', record: { id: 'a', status: 'running' } }, { id: 'b', record: { id: 'b' } }]);
    state = fold(state, { type: 'x-ahpd-tunnels/removed', id: 'a' });
    expect(state.records.map((one) => one.id)).toEqual(['b']);
    state = fold(state, { type: 'x-ahpd-tunnels/operations', operations: TUNNEL_OPS });
    expect(state.operations).toBe(TUNNEL_OPS);
    expect(state.records.map((one) => one.id)).toEqual(['b']);
  });

  it('leaves the state alone for another channel\'s action', () => {
    const fold = operationsReducer('x-ahpd-tunnels');
    const state: OperationsState = { records: [{ id: 'a', record: {} }], operations: [] };
    expect(fold(state, { type: 'x-ahpd-clients/removed', id: 'a' })).toBe(state);
    expect(fold(state, { type: 'x-ahpd-clients/operations', operations: TUNNEL_OPS })).toBe(state);
  });

  it('gives a row its kind\'s operations, and the list its list operations', () => {
    const state: OperationsState = { records: [], operations: TUNNEL_OPS };
    expect(listOperations(state).map((one) => one.id)).toEqual(['devtunnel/create', 'cloudflare/create']);
    expect(rowOperations(state, { id: 'a', kind: 'devtunnel' }).map((one) => one.id)).toEqual(['devtunnel/remove']);
  });

  it('keeps only the ids a record offers now, when it lists them', () => {
    const state: OperationsState = { records: [], operations: [op('devtunnel/enable', 'devtunnel', ['tunnel']), op('devtunnel/disable', 'devtunnel', ['tunnel']), op('devtunnel/stop', 'devtunnel', ['tunnel']), op('devtunnel/start', 'devtunnel', ['tunnel'])] };
    expect(rowOperations(state, { id: 'a', kind: 'devtunnel', operations: ['devtunnel/disable', 'devtunnel/stop'] }).map((one) => one.id)).toEqual(['devtunnel/disable', 'devtunnel/stop']);
    expect(rowOperations(state, { id: 'a', kind: 'devtunnel', operations: [] })).toEqual([]);
    expect(rowOperations(state, { id: 'a', kind: 'devtunnel' })).toHaveLength(4);
  });

  it('takes a record\'s own definition of an operation over the list\'s, keeping the list\'s status', () => {
    const edit = { ...op('connector/update', 'connector', ['connector']), status: 'running' as const, input: { type: 'object', properties: { config: { type: 'object' } } } };
    const state: OperationsState = { records: [], operations: [edit, op('connector/signin', 'connector', ['connector'])] };
    const row = {
      id: 'a',
      operations: ['connector/update', 'connector/signin'],
      rowOperations: [
        { id: 'connector/update', input: { type: 'object', properties: { config: { type: 'object', properties: { key: { type: 'string' } } } } } },
        { id: 'connector/signin', label: 'Sign in with Claude' },
      ],
    };
    const listed = rowOperations(state, row);
    expect(listed.map((one) => [one.id, one.label, one.status])).toEqual([['connector/update', edit.label, 'running'], ['connector/signin', 'Sign in with Claude', 'idle']]);
    expect(listed[0]?.input).toEqual(row.rowOperations[0]?.input);
  });

  it('makes the operation a row says is running running, and only it', () => {
    const state: OperationsState = { records: [], operations: [op('install', 'host', ['agent']), op('login', 'host', ['agent']), op('remove', 'host', ['agent'])] };
    const row = { id: 'a', operations: ['install', 'remove'], operation: { id: 'install', status: 'running' } };
    expect(rowOperations(state, row).map((one) => [one.id, one.status])).toEqual([['install', 'running'], ['remove', 'idle']]);
    expect(rowOperations(state, { ...row, operation: { id: 'install', status: 'idle' } }).every((one) => one.status === 'idle')).toBe(true);
    expect(rowOperations(state, { ...row, operation: 'install' }).every((one) => one.status === 'idle')).toBe(true);
    expect(state.operations?.[0]?.status).toBe('idle');
  });

  it('gives a reader the operations their grants run', () => {
    const ops = [{ ...op('enable', 'host', ['agent']), grant: 'agent:put' }, { ...op('remove', 'host', ['agent']), grant: 'agent:remove' }];
    expect(runnableBy(ops, null).map((one) => one.id)).toEqual(['enable', 'remove']);
    expect(runnableBy(ops, ['agent:put']).map((one) => one.id)).toEqual(['enable']);
    expect(runnableBy(ops, ['operation:invoke']).map((one) => one.id)).toEqual(['enable', 'remove']);
    expect(runnableBy(ops, ['agent:list'])).toEqual([]);
  });

  it('gives a row with no kind every record operation', () => {
    const state: OperationsState = { records: [], operations: [op('drop', 'host', ['client'])] };
    expect(rowOperations(state, { id: '3', clientId: 'c' }).map((one) => one.id)).toEqual(['drop']);
    expect(listOperations(state)).toEqual([]);
    expect(rowOperations(undefined, {})).toEqual([]);
  });

  it('sends a target and an input only when given', async () => {
    request.mockResolvedValue({});
    const drop = op('drop', 'host', ['client']);
    await invokeOperation('h', 'x-ahpd-clients://', drop, '3');
    expect(request).toHaveBeenLastCalledWith(INVOKE_OPERATION, { channel: 'x-ahpd-clients://', operationId: 'drop', target: { id: '3' } });
    const create = op('devtunnel/create', 'devtunnel', ['list']);
    await invokeOperation('h', 'x-ahpd-tunnels://', create, undefined, { port: 1 });
    expect(request).toHaveBeenLastCalledWith(INVOKE_OPERATION, { channel: 'x-ahpd-tunnels://', operationId: 'devtunnel/create', input: { port: 1 } });
    await invokeOperation('h', 'x-ahpd-tunnels://', create);
    expect(request).toHaveBeenLastCalledWith(INVOKE_OPERATION, { channel: 'x-ahpd-tunnels://', operationId: 'devtunnel/create' });
  });

  it('starts a form from what it shows: a default, or the one value an enum allows', () => {
    const schema = {
      type: 'object',
      required: ['connector', 'port', 'region'],
      properties: {
        connector: { type: 'string', enum: ['devtunnel'] },
        port: { type: 'number', default: 4321 },
        region: { type: 'string', enum: ['eu', 'us'] },
        anonymous: { type: 'boolean', default: false },
      },
    };
    expect(startingInput(schema, {})).toEqual({ connector: 'devtunnel', port: 4321 });
    expect(startingInput(schema, { connector: 'other', port: 1 })).toEqual({ connector: 'other', port: 1 });
    expect(startingInput({}, { a: 1 })).toEqual({ a: 1 });
  });

  it('reads the id of the record an answer names', () => {
    expect(madeId({ id: 'devtunnel-1', status: 'running' })).toBe('devtunnel-1');
    expect(madeId({})).toBeUndefined();
    expect(madeId({ id: '' })).toBeUndefined();
    expect(madeId(null)).toBeUndefined();
  });
});

describe('operationForm', () => {
  const edit = { id: 'connector/update', scopes: ['row'], input: { type: 'object', properties: { owner: { type: 'string' } } } } as unknown as Operation;

  it('asks the host for the form filled for this connection, when it serves the command', async () => {
    const filled = { ...edit, input: { type: 'object', properties: { owner: { type: 'string', enum: ['user:cy'] } } } };
    request.mockResolvedValue({ operation: filled });
    expect(await operationForm('h', [OPERATION_FORM], 'x-ahpd-connectors://', edit, 'ci')).toEqual(filled);
    expect(request).toHaveBeenLastCalledWith(OPERATION_FORM, { channel: 'x-ahpd-connectors://', operationId: 'connector/update', target: { id: 'ci' } });
  });

  it('keeps the list\'s form on a host without the command, or when it refuses', async () => {
    expect(await operationForm('h', [], 'x-ahpd-connectors://', edit, 'ci')).toBe(edit);
    expect(request).not.toHaveBeenCalled();
    request.mockRejectedValue(new Error('no'));
    expect(await operationForm('h', [OPERATION_FORM], 'x-ahpd-connectors://', edit, 'ci')).toBe(edit);
  });
});

describe('an operation that moves the channels a host serves', () => {
  const create = op('definition/create', 'definition', ['list']);

  it('reads the offers again after it succeeds, on collections and applications', async () => {
    request.mockResolvedValue({});
    await invokeOperation('h', 'x-ahpd-collections://', create, undefined, { document: {} });
    await invokeOperation('h', 'x-ahpd-apps://', op('application/create', 'application', ['list']), undefined, { descriptor: {} });
    expect(refreshOffers).toHaveBeenCalledTimes(2);
  });

  it('does not after a refusal, or on another channel', async () => {
    request.mockRejectedValueOnce(new Error('no'));
    await expect(invokeOperation('h', 'x-ahpd-collections://', create)).rejects.toThrow('no');
    request.mockResolvedValue({});
    await invokeOperation('h', 'x-ahpd-tunnels://', op('devtunnel/create', 'devtunnel', ['list']));
    expect(refreshOffers).not.toHaveBeenCalled();
  });

  it('does not fail the operation when the offers cannot be read again', async () => {
    request.mockResolvedValue({ id: 'x' });
    refreshOffers.mockRejectedValue(new Error('gone'));
    await expect(invokeOperation('h', 'x-ahpd-collections://', create)).resolves.toEqual({ id: 'x' });
  });
});
