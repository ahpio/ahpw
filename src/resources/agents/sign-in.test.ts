import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { RpcError } from '@microsoft/agent-host-protocol/client';
import { awaitAgentSignIn, dropSignInFlow, flowOf, noteSignInFlow, openSignInPage, resumeAgentSignIn, SIGN_INS, signInKey, signInLink, withFlow, type SignIns } from './sign-in.js';
import { RpcTimeoutError } from '@microsoft/agent-host-protocol/client';

const request = vi.hoisted(() => vi.fn());
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ request }) }));

const LINK = 'https://accounts.google.com/o/oauth2/auth?client_id=fake&state=s1';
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

  it('is kept in the entry, and dropped on its own', () => {
    const held = withFlow({}, 'h', 'mine', DEVICE);
    expect(held[signInKey('h', 'mine')]).toMatchObject({ flow: { state: 's1', code: 'ABCD-1234' } });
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
