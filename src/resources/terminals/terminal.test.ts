import { describe, expect, it } from 'vitest';
import { deltaOf, foldTerminal, holderOf, inFolder, joinParts, KEEP, newTerminalUri, normalizeState, NOTHING_DRAWN } from './terminal.js';

describe('terminal', () => {
  it('joins parts by their type', () => {
    expect(joinParts([
      { type: 'unclassified', value: 'a' },
      { type: 'command', commandId: 'c', commandLine: 'ls', output: 'b', isComplete: false },
    ] as never)).toBe('ab');
  });

  it('fills the fields the reducer reads', () => {
    const state = normalizeState({ title: 'sh' });
    expect(state.content).toEqual([]);
    expect(state.lifecycle).toEqual({ status: 'running' });
    expect((state.claim as { kind: string }).kind).toBe('client');
  });

  it('folds data into a snapshot that had no content', () => {
    const state = foldTerminal({ title: 'sh' }, { type: 'terminal/data', data: 'hi' });
    expect(joinParts(state.content)).toBe('hi');
  });

  it('writes the tail, or everything after a clear', () => {
    const first = deltaOf(NOTHING_DRAWN, 'abc');
    expect(first).toMatchObject({ reset: false, text: 'abc', drawn: { end: 3 } });
    expect(deltaOf(first.drawn, 'abcde')).toMatchObject({ reset: false, text: 'de', drawn: { end: 5 } });
    expect(deltaOf(first.drawn, 'x')).toMatchObject({ reset: true, text: 'x', drawn: { end: 1 } });
    // A snapshot of another stretch: the drawn end is past what it holds.
    expect(deltaOf(deltaOf(NOTHING_DRAWN, 'abcdef').drawn, 'xy')).toMatchObject({ reset: true, text: 'xy' });
  });

  it('keeps writing the tail across a front this client trimmed, without a reset', () => {
    const drawn = deltaOf(NOTHING_DRAWN, 'abcdef').drawn;
    // Two characters went from the front, and "gh" came.
    expect(deltaOf(drawn, 'cdefgh', 2)).toMatchObject({ reset: false, text: 'gh', drawn: { end: 8 } });
  });

  it('keeps the last KEEP characters once it holds twice that, and counts what went', () => {
    let state = foldTerminal({ title: 'sh' }, { type: 'terminal/data', data: 'a'.repeat(KEEP) });
    state = foldTerminal(state, { type: 'terminal/data', data: 'b'.repeat(KEEP) });
    // At twice KEEP, nothing goes yet.
    expect(joinParts(state.content).length).toBe(2 * KEEP);
    expect(state.trimmed).toBeUndefined();
    state = foldTerminal(state, { type: 'terminal/data', data: 'c' });
    const text = joinParts(state.content);
    expect(text.length).toBe(KEEP);
    expect(text.endsWith('bc')).toBe(true);
    expect(state.trimmed).toBe(KEEP + 1);
    // Whole parts go first: a finished command, then the text after it.
    state = foldTerminal({ title: 'sh', content: [{ type: 'command', commandId: 'c1', commandLine: 'ls', output: 'o'.repeat(KEEP + 10), timestamp: 0, isComplete: true }, { type: 'unclassified', value: 'v'.repeat(KEEP) }] }, { type: 'terminal/data', data: 'w' });
    expect(state.content.map((part) => part.type)).toEqual(['unclassified']);
    expect(joinParts(state.content).length).toBe(KEEP);
    expect(state.trimmed).toBe(KEEP + 11);
  });

  it('says who holds the keyboard', () => {
    expect(holderOf({ kind: 'client', clientId: 'me' }, 'me')).toEqual({ kind: 'you' });
    expect(holderOf({ kind: 'client', clientId: 'other' }, 'me')).toEqual({ kind: 'another' });
    expect(holderOf({ kind: 'session', session: 's://1' }, 'me')).toEqual({ kind: 'session', session: 's://1' });
  });

  it('mints distinct terminal URIs', () => {
    expect(newTerminalUri()).not.toBe(newTerminalUri());
    expect(newTerminalUri()).toMatch(/^ahp-terminal:\//);
  });
});

describe('inFolder', () => {
  it('takes the folder and what is under it, not a sibling that shares its prefix', () => {
    expect(inFolder('file:///work/app', 'file:///work/app')).toBe(true);
    expect(inFolder('file:///work/app/src', 'file:///work/app/')).toBe(true);
    expect(inFolder('file:///work/app-2', 'file:///work/app')).toBe(false);
    expect(inFolder(undefined, 'file:///work/app')).toBe(false);
  });
});
