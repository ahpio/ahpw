// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { labelOfItem, ValueTree } from './ValueTree.js';

const LISTS = [
  { name: 'groups', title: 'Groups', icon: 'folder', search: ['title'], kinds: [{ name: 'group', title: 'Group', schema: { type: 'object', properties: { title: { type: 'string' } } } }] },
  { name: 'tasks', title: 'Tasks', filters: [{ field: 'done', type: 'boolean' }], kinds: [] },
];

function draw(value: unknown): HTMLElement {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  act(() => { createRoot(host).render(createElement(ValueTree, { value })); });
  return host;
}

it('names each item of a list of objects by its title, else its name, label or id, else its place', () => {
  expect(labelOfItem({ title: 'Tasks', name: 'tasks' }, 0)).toBe('Tasks');
  expect(labelOfItem({ name: 'tasks' }, 0)).toBe('tasks');
  expect(labelOfItem({ id: 'x' }, 0)).toBe('x');
  expect(labelOfItem({ size: 1 }, 2)).toBe('#3');
});

it('draws a list of objects as one folded line for each, and opens to its fields', () => {
  const host = draw(LISTS);
  const items = [...host.querySelectorAll(':scope > div > details')];
  expect(items.map((one) => one.querySelector('summary')?.textContent)).toEqual(['Groups', 'Tasks']);
  expect(items.every((one) => !(one as HTMLDetailsElement).open)).toBe(true);
  // A plain field is a line of its own inside; what holds more folds under its name.
  const groups = items[0]!;
  expect(groups.textContent).toContain('icon folder');
  expect(groups.textContent).toContain('search title');
  expect([...groups.querySelectorAll('details > summary')].map((one) => one.textContent)).toContain('kinds');
});

it('leaves out what is empty and says booleans in words', () => {
  const host = draw({ done: true, notes: '', tags: [], nothing: null });
  expect(host.textContent).toContain('done Yes');
  expect(host.textContent).not.toContain('notes');
  expect(host.textContent).not.toContain('tags');
  expect(host.textContent).not.toContain('nothing');
});
