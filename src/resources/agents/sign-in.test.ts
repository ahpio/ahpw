import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { RpcError } from '@microsoft/agent-host-protocol/client';
import type { Operation } from '../../bridges/operations.js';
import type { ProgressFrame } from '../../bridges/progress.js';
import { noteSignInAnswer, noteSignInFrame, openSignInPage, sendCode, SIGN_INS, signInKey, signInLink, withAnswer, withFrame, type SignIns } from './sign-in.js';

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

  it("keeps the one-time code a frame names, and keeps it through frames that do not", () => {
    let held: SignIns = withFrame({}, 'h', frame({ progress: 2 }, { 'x-ahpd.link': LINK, 'x-ahpd.userCode': 'ABCD-1234' }));
    expect(held[signInKey('h', 'mine')]?.userCode).toBe('ABCD-1234');
    held = withFrame(held, 'h', frame({ progress: 3 }));
    expect(held[signInKey('h', 'mine')]?.userCode).toBe('ABCD-1234');
    expect(withFrame({}, 'h', frame())[signInKey('h', 'mine')]?.userCode).toBeUndefined();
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
