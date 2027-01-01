import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { RpcError } from '@microsoft/agent-host-protocol/client';
import type { Operation } from '../../bridges/operations.js';
import type { ProgressFrame } from '../../bridges/progress.js';
import { awaitAgentSignIn, dropSignInFlow, flowOf, noteSignInAnswer, noteSignInFlow, noteSignInFrame, openSignInPage, resumeAgentSignIn, sendCode, SIGN_INS, signInKey, signInLink, withAnswer, withFlow, withFrame, type SignIns } from './sign-in.js';
import { RpcTimeoutError } from '@microsoft/agent-host-protocol/client';

const request = vi.hoisted(() => vi.fn());
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ request }) }));

const LINK = 'https://accounts.google.com/o/oauth2/auth?client_id=fake&state=s1';
const TOKEN = 'x-ahpd-agents/login/mine/u1';
const CODE = '4/0AbCdEf-pasted_code';
const loginCode: Operation = { id: 'loginCode', kind: 'host', label: 'Send code', scopes: ['agent'], grant: 'config:change', status: 'idle', input: { type: 'object' } };
const frame = (more: Partial<ProgressFrame> = {}, meta: Record<string, unknown> = {}): ProgressFrame => ({
  progressToken: TOKEN,
  progress: 1,
  message: 'Signing in to Mine',
  _meta: { 'x-ahpd.agent': 'mine', 'x-ahpd.title': 'Signing in to Mine', 'x-ahpd.terminal': 'ahp-terminal://login', ...meta },
  ...more,
});

beforeEach(() => {
  request.mockReset();
});

describe('a sign-in link', () => {
  it('is kept only when it is https', () => {
    expect(signInLink(LINK)).toBe(LINK);
    for (const bad of ['http://accounts.google.com/o', 'javascript:alert(1)', 'data:text/html,<b>x</b>', 'file:///etc/passwd', 'not a url', '', undefined, 42]) {
      expect(signInLink(bad)).toBeUndefined();
    }
  });

  it('opens an https link through openSite, in a new tab with noopener and noreferrer', async () => {
    const open = vi.fn();
    expect(openSignInPage(LINK, open)).toBe(true);
    expect(open).toHaveBeenCalledWith(LINK, 'noopener,noreferrer');
    const windowOpen = vi.fn();
    vi.stubGlobal('window', { open: windowOpen });
    vi.stubGlobal('location', { origin: 'https://ahpw.example' });
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(['https://accounts.google.com']), setItem: vi.fn() });
    try {
      expect(openSignInPage(LINK)).toBe(true);
      await vi.waitFor(() => expect(windowOpen).toHaveBeenCalledWith(LINK, '_blank', 'noopener,noreferrer'));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('never opens an http, javascript or data link', () => {
    const open = vi.fn();
    for (const bad of ['http://accounts.google.com/o', 'javascript:alert(1)', 'data:text/html,x', undefined]) expect(openSignInPage(bad, open)).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
});

describe('the sign-in state', () => {
  it("keeps a sign-in's terminal from its first frame, and its link once a frame names it", () => {
    let held: SignIns = withFrame({}, 'h', frame());
    expect(held[signInKey('h', 'mine')]).toEqual({ token: TOKEN, terminal: 'ahp-terminal://login' });
    held = withFrame(held, 'h', frame({ progress: 2 }, { 'x-ahpd.link': LINK, 'x-ahpd.code': true }));
    expect(held[signInKey('h', 'mine')]).toEqual({ token: TOKEN, terminal: 'ahp-terminal://login', link: LINK });
  });

  it("keeps no link a frame names that is not https", () => {
    const held = withFrame({}, 'h', frame({}, { 'x-ahpd.link': 'javascript:alert(1)' }));
    expect(held[signInKey('h', 'mine')]?.link).toBeUndefined();
  });

  it("reads no install's frame", () => {
    const held: SignIns = {};
    expect(withFrame(held, 'h', frame({ progressToken: 'x-ahpd-agents/install/mine/u2' }))).toBe(held);
  });

  it('starts again for a new sign-in, and keeps the terminal once the last frame came', () => {
    let held = withFrame({}, 'h', frame({}, { 'x-ahpd.link': LINK }));
    held = withFrame(held, 'h', frame({ progressToken: 'x-ahpd-agents/login/mine/u3' }));
    expect(held[signInKey('h', 'mine')]?.link).toBeUndefined();
    held = withFrame(held, 'h', frame({ progressToken: 'x-ahpd-agents/login/mine/u3', progress: 2, total: 2, message: 'The sign-in to Mine failed' }));
    expect(held[signInKey('h', 'mine')]).toEqual({ token: 'x-ahpd-agents/login/mine/u3', terminal: 'ahp-terminal://login', ended: true });
  });

  it("keeps the login answer's link and terminal", () => {
    const held = withAnswer({}, 'h', 'mine', { terminal: 'ahp-terminal://login', progressToken: TOKEN, link: LINK, code: true, running: true, row: {} });
    expect(held[signInKey('h', 'mine')]).toEqual({ token: TOKEN, terminal: 'ahp-terminal://login', link: LINK });
    expect(withAnswer(held, 'h', 'mine', { terminal: 'x', running: false })).toBe(held);
  });

  it('is kept in the store, by host and agent', () => {
    const { store } = createScena();
    noteSignInFrame(store, 'h', frame());
    noteSignInAnswer(store, 'g', 'mine', { progressToken: TOKEN, link: LINK });
    expect(Object.keys(store.get<SignIns>(SIGN_INS) ?? {})).toEqual([signInKey('h', 'mine'), signInKey('g', 'mine')]);
  });
});

describe('sendCode', () => {
  it('sends the code once, in the loginCode input, and empties the field', async () => {
    request.mockResolvedValue({ sent: true });
    const field = { value: `  ${CODE}  ` };
    expect(await sendCode('h', 'mine', loginCode, field)).toBeNull();
    expect(request).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith('x-ahpd/invokeOperation', { channel: 'x-ahpd-agents://', operationId: 'loginCode', target: { id: 'mine' }, input: { code: CODE } });
    expect(field.value).toBe('');
  });

  it("empties the field after a refusal too, and answers the host's words without the code", async () => {
    request.mockRejectedValue(new RpcError(-32009, `Only who started the sign-in of mine may send its code. ${CODE}`));
    const field = { value: CODE };
    const said = await sendCode('h', 'mine', loginCode, field);
    expect(said).toBe('Only who started the sign-in of mine may send its code. \u{2022}\u{2022}\u{2022}');
    expect(field.value).toBe('');
  });

  it('sends nothing for an empty field', async () => {
    const field = { value: '   ' };
    expect(await sendCode('h', 'mine', loginCode, field)).toBeNull();
    expect(request).not.toHaveBeenCalled();
    expect(field.value).toBe('');
  });

  it('keeps the code out of the store: the sign-in state holds only the link, the terminal and the token', async () => {
    const { store } = createScena();
    noteSignInAnswer(store, 'h', 'mine', { progressToken: TOKEN, link: LINK, terminal: 'ahp-terminal://login' });
    request.mockResolvedValue({ sent: true });
    await sendCode('h', 'mine', loginCode, { value: CODE });
    noteSignInFrame(store, 'h', frame({ progress: 3, total: 3, message: 'Signed in to Mine' }));
    expect(JSON.stringify(store.get(SIGN_INS))).not.toContain(CODE);
  });
});

describe('a flow the host keeps', () => {
  const DEVICE = { state: 's1', kind: 'wait', url: 'https://auth.openai.com/codex/device', code: 'ABCD-1234', message: 'Enter ABCD-1234', expires: 540, row: {} };

  it('is read from a signin answer, with the time it ends', () => {
    expect(flowOf(DEVICE, 1000)).toEqual({ kind: 'wait', url: DEVICE.url, state: 's1', code: 'ABCD-1234', message: 'Enter ABCD-1234', until: 541_000 });
    expect(flowOf({ state: 's2', kind: 'code', url: LINK, expires: 60 }, 0)).toEqual({ kind: 'code', url: LINK, state: 's2', until: 60_000 });
  });

  it('is nothing for an answer with no state, an unknown kind, or a page that is not https', () => {
    expect(flowOf({ ...DEVICE, state: '' })).toBeUndefined();
    expect(flowOf({ ...DEVICE, kind: 'other' })).toBeUndefined();
    expect(flowOf({ ...DEVICE, url: 'javascript:alert(1)' })).toBeUndefined();
    expect(flowOf(null)).toBeUndefined();
  });

  it('keeps an agent that is signed in already as a flow with no page', () => {
    expect(flowOf({ state: 's3', kind: 'wait', url: '', message: 'The agent is already signed in.', expires: 1 }, 0)).toMatchObject({ url: '', state: 's3' });
  });

  it('is kept in the entry with its link, and dropped on its own', () => {
    const held = withFlow({}, 'h', 'mine', DEVICE);
    expect(held[signInKey('h', 'mine')]).toMatchObject({ link: DEVICE.url, flow: { state: 's1', code: 'ABCD-1234' } });
    expect(withFlow(held, 'h', 'mine', { nothing: true })).toBe(held);
    const store = createScena().store;
    noteSignInFlow(store, 'h', 'mine', DEVICE);
    expect(store.get<SignIns>(SIGN_INS)?.[signInKey('h', 'mine')]?.flow?.state).toBe('s1');
    dropSignInFlow(store, 'h', 'mine');
    expect(store.get<SignIns>(SIGN_INS)?.[signInKey('h', 'mine')]).toBeUndefined();
  });

  it('is asked back by a reload with resume, which starts none', async () => {
    request.mockResolvedValueOnce(DEVICE);
    await expect(resumeAgentSignIn('h', 'mine')).resolves.toBe(DEVICE);
    expect(request).toHaveBeenCalledWith('x-ahpd/agents/signin', { id: 'mine', resume: true });
  });

  it('is waited for again after a request that timed out, until it ends', async () => {
    request.mockRejectedValueOnce(new RpcTimeoutError('x-ahpd/agents/signin-finish', 1)).mockResolvedValueOnce({ signedIn: true });
    await expect(awaitAgentSignIn('h', 'mine', 's1', 10_000, () => 0)).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledTimes(2);
    request.mockReset();
    request.mockRejectedValue(new RpcTimeoutError('x-ahpd/agents/signin-finish', 1));
    await expect(awaitAgentSignIn('h', 'mine', 's1', 5, () => 10)).rejects.toBeInstanceOf(RpcTimeoutError);
  });
});
