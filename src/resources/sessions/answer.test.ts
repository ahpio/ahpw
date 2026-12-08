import { describe, expect, it } from 'vitest';
import type { ChatInputQuestion } from '@microsoft/agent-host-protocol';
import { EMPTY, allowsOther, answerWords, draftOf, encode, headingOf } from './answer.js';

const single = { id: 'q1', kind: 'single-select', message: 'Color?', options: [{ id: 'blue', label: 'Blue' }, { id: 'red', label: 'Red' }], allowFreeformInput: true } as unknown as ChatInputQuestion;
const multi = { id: 'q2', kind: 'multi-select', message: 'Which?', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] } as unknown as ChatInputQuestion;
const text = { id: 'q3', kind: 'text', message: 'Name?' } as unknown as ChatInputQuestion;
const yes = { id: 'q4', kind: 'boolean', message: 'Sure?' } as unknown as ChatInputQuestion;

describe('encode', () => {
  it('sends a choice, and text typed beside it as freeformValues', () => {
    expect(encode(single, { ...EMPTY, picked: ['blue'] })).toEqual({ state: 'submitted', value: { kind: 'selected', value: 'blue' } });
    expect(encode(multi, { picked: ['a', 'b'], text: 'c', other: true })).toEqual({ state: 'submitted', value: { kind: 'selected-many', value: ['a', 'b'], freeformValues: ['c'] } });
  });

  it('sends typed text alone as a text answer', () => {
    expect(encode(single, { picked: [], text: ' teal ', other: true })).toEqual({ state: 'submitted', value: { kind: 'text', value: 'teal' } });
  });

  it('ignores the box while "Other" is not picked', () => {
    expect(encode(single, { picked: [], text: 'teal', other: false })).toBeUndefined();
  });

  it('answers text and yes/no questions', () => {
    expect(encode(text, { ...EMPTY, text: 'Ann' })).toEqual({ state: 'submitted', value: { kind: 'text', value: 'Ann' } });
    expect(encode(yes, { ...EMPTY, picked: ['no'] })).toEqual({ state: 'submitted', value: { kind: 'boolean', value: false } });
    expect(encode(text, EMPTY)).toBeUndefined();
  });
});

describe('draftOf and answerWords', () => {
  it('reads an answer back into a draft and into words', () => {
    const answer = encode(multi, { picked: ['a'], text: 'c', other: true });
    expect(draftOf(answer)).toEqual({ picked: ['a'], text: 'c', other: true });
    expect(answerWords(multi, answer)).toBe('A, c');
    expect(answerWords(single, undefined)).toBe('Skipped');
  });
});

describe('allowsOther', () => {
  it('takes words on a select question unless the host says false, and none on a yes/no question', () => {
    const ask = (fields: Record<string, unknown>): ChatInputQuestion => ({ id: 'q', message: 'Which?', options: [], ...fields }) as unknown as ChatInputQuestion;
    expect(allowsOther(ask({ kind: 'single-select' }))).toBe(true);
    expect(allowsOther(ask({ kind: 'multi-select', allowFreeformInput: true }))).toBe(true);
    expect(allowsOther(ask({ kind: 'single-select', allowFreeformInput: false }))).toBe(false);
    expect(allowsOther(ask({ kind: 'boolean' }))).toBe(false);
    expect(allowsOther(ask({ kind: 'text' }))).toBe(false);
  });
});

describe('headingOf', () => {
  const ask = (fields: Record<string, unknown>): ChatInputQuestion => ({ id: 'q', kind: 'text', message: 'Which?', ...fields }) as unknown as ChatInputQuestion;

  it('omits the title when absent, blank, or identical to the question text', () => {
    expect(headingOf(ask({}))).toBeUndefined();
    expect(headingOf(ask({ title: '   ' }))).toBeUndefined();
    expect(headingOf(ask({ title: 'Which?' }))).toBeUndefined();
    expect(headingOf(ask({ title: ' Which? ' }))).toBeUndefined();
  });

  it('returns the trimmed title when it differs from the question text', () => {
    expect(headingOf(ask({ title: ' Scope ' }))).toBe('Scope');
  });
});
