import { describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { chatOfKey, followFocus, sessionKey, sessionOfKey } from './focus.js';
import { ACTIVE_SESSION } from './state.js';

type Scena = ReturnType<typeof createScena>;

/** A session tab opened in `surface`, focused before `followFocus` sees it. */
const opened = (scena: Scena, surface: 'main' | 'sidebar:right', key: string): void => {
  scena.surfaces.open({ surface, key, resource: { component: 'SessionPage' } });
};

describe('followFocus', () => {
  it('starts on the session active in main before any focus', () => {
    const scena = createScena();
    scena.layout.setSurface('main', { visible: true, activeContainerKey: sessionKey('h1', 'echo:/a') });
    const follow = followFocus(scena);
    expect(scena.store.get(ACTIVE_SESSION)).toEqual({ host: 'h1', resource: 'echo:/a' });
    follow.dispose();
  });

  it('follows a session focused in the right sidebar', () => {
    const scena = createScena();
    const key = sessionKey('h2', 'echo:/b');
    opened(scena, 'sidebar:right', key);
    const follow = followFocus(scena);
    scena.surfaces.focus(key);
    expect(scena.store.get(ACTIVE_SESSION)).toEqual({ host: 'h2', resource: 'echo:/b' });
    follow.dispose();
  });

  it('switches back to the session focused in main', () => {
    const scena = createScena();
    const main = sessionKey('h1', 'echo:/a');
    const right = sessionKey('h2', 'echo:/b');
    opened(scena, 'main', main);
    opened(scena, 'sidebar:right', right);
    const follow = followFocus(scena);
    scena.surfaces.focus(right);
    expect(scena.store.get(ACTIVE_SESSION)).toEqual({ host: 'h2', resource: 'echo:/b' });
    scena.surfaces.focus(main);
    expect(scena.store.get(ACTIVE_SESSION)).toEqual({ host: 'h1', resource: 'echo:/a' });
    follow.dispose();
  });

  it('keeps the last session when another tab takes the focus', () => {
    const scena = createScena();
    const key = sessionKey('h2', 'echo:/b');
    opened(scena, 'sidebar:right', key);
    const follow = followFocus(scena);
    scena.surfaces.focus(key);
    scena.surfaces.open({ surface: 'sidebar:right', key: 'session:mcp', resource: { component: 'SessionMcpServers' } });
    expect(scena.store.get(ACTIVE_SESSION)).toEqual({ host: 'h2', resource: 'echo:/b' });
    opened(scena, 'main', 'file:h2:file:///x');
    scena.surfaces.focus('file:h2:file:///x');
    expect(scena.store.get(ACTIVE_SESSION)).toEqual({ host: 'h2', resource: 'echo:/b' });
    follow.dispose();
  });
});

describe('sessionOfKey', () => {
  it('reads the host and the resource of a session tab', () => {
    expect(sessionOfKey('session:daemon:ahp-session:/abc')).toEqual({ host: 'daemon', resource: 'ahp-session:/abc' });
  });

  it('keeps every colon of the resource', () => {
    expect(sessionOfKey(sessionKey('h1', 'cofold:/a:b:c'))).toEqual({ host: 'h1', resource: 'cofold:/a:b:c' });
  });

  it('answers null for a tab that is not a session', () => {
    expect(sessionOfKey('bot:h1:nimbo')).toBeNull();
    expect(sessionOfKey('session:new')).toBeNull();
    expect(sessionOfKey('session:h1:')).toBeNull();
    expect(sessionOfKey('session::x')).toBeNull();
  });

  it('answers null for no key', () => {
    expect(sessionOfKey(undefined)).toBeNull();
    expect(sessionOfKey('')).toBeNull();
  });

  it('reads the session of a page opened for one of its chats', () => {
    const key = sessionKey('h1', 'ahp-session:/a', 'ahp-chat://h1/a/sub:1');
    expect(key).not.toContain('ahp-chat://');
    expect(sessionOfKey(key)).toEqual({ host: 'h1', resource: 'ahp-session:/a' });
  });
});

describe('chatOfKey', () => {
  it('reads the chat a page was opened for', () => {
    expect(chatOfKey(sessionKey('h1', 'ahp-session:/a', 'ahp-chat://h1/a/sub:1'))).toBe('ahp-chat://h1/a/sub:1');
  });

  it('answers undefined for a page that shows the session\'s own chat', () => {
    expect(chatOfKey(sessionKey('h1', 'ahp-session:/a'))).toBeUndefined();
    expect(chatOfKey('bot:h1:nimbo')).toBeUndefined();
    expect(chatOfKey(undefined)).toBeUndefined();
  });

  it('keys a page of one chat apart from the session\'s own page', () => {
    expect(sessionKey('h1', 'ahp-session:/a', 'c://one')).not.toBe(sessionKey('h1', 'ahp-session:/a'));
    expect(sessionKey('h1', 'ahp-session:/a', 'c://one')).not.toBe(sessionKey('h1', 'ahp-session:/a', 'c://two'));
    // A chat that is not there is the session's own page.
    expect(sessionKey('h1', 'ahp-session:/a', '')).toBe(sessionKey('h1', 'ahp-session:/a'));
  });
});
