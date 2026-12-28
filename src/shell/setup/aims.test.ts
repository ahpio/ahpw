import { describe, expect, it } from 'vitest';
import { AIMS, FIRST_AIM, itemsFor, viewsFor } from './aims.js';

describe('what a person came for', () => {
  it('starts on an answer the table holds', () => {
    expect(AIMS.map((one) => one.id)).toContain(FIRST_AIM);
  });

  it('shows the items of every answer picked, each once, in the table\'s order and not the order they were picked', () => {
    expect(itemsFor(['sessions', 'files'])).toEqual(['sessions:nav', 'folders:nav']);
    expect(itemsFor(['files', 'inbox'])).toEqual(['inbox:nav', 'approvals:nav', 'sessions:nav', 'folders:nav']);
  });

  it('keeps the views of every answer picked, each once', () => {
    expect(viewsFor(['sessions'])).toEqual(['changes:explorer', 'session:files']);
    expect(viewsFor(['sessions', 'automations'])).toEqual(['changes:explorer', 'session:files']);
    expect(viewsFor(['host', 'watch'])).toEqual([]);
  });

  it('shows nothing for an answer it does not know', () => {
    expect(itemsFor(['nothing'])).toEqual([]);
    expect(viewsFor([])).toEqual([]);
  });
});
