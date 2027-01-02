// @vitest-environment jsdom
import { act, createElement, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { SchemaForm } from '../../ui/index.js';
import { JSON_OBJECT_RENDERERS, JsonObjectValidity } from './JsonObjectField.js';
import { withJsonObjectFields } from './json-object.js';

type Bag = Record<string, unknown>;

const SCHEMA = { type: 'object', properties: { document: { type: 'object', title: 'Document' } }, required: ['document'] };

let root: Root | undefined;
let value: Bag = {};
let invalid = new Set<string>();
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

function Form({ held }: { held: Bag }): ReactElement {
  const [shown, setShown] = useState<Bag>(held);
  value = shown;
  const report = (id: string, valid: boolean): void => {
    if (valid) invalid.delete(id);
    else invalid.add(id);
  };
  return createElement(JsonObjectValidity.Provider, { value: report }, createElement(SchemaForm, {
    schema: withJsonObjectFields(SCHEMA) as never,
    formatRenderers: JSON_OBJECT_RENDERERS,
    value: shown,
    onChange: setShown,
  }));
}

function draw(held: Bag): void {
  invalid = new Set();
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ScenaProvider, { scena: createScena(), children: createElement(Form, { held }) })));
}

const area = (): HTMLTextAreaElement => document.querySelector('textarea') as HTMLTextAreaElement;

function type(text: string): void {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  act(() => {
    set.call(area(), text);
    area().dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('a free object field', () => {
  it('is drawn as JSON text holding the object, not as "No parameters defined."', () => {
    draw({ document: { name: 'todos' } });
    expect(document.body.textContent).not.toContain('No parameters defined.');
    expect(JSON.parse(area().value)).toEqual({ name: 'todos' });
  });

  it('sends the object its text parses to', () => {
    draw({});
    type('{"name":"videos","lists":[1]}');
    expect(value['document']).toEqual({ name: 'videos', lists: [1] });
    expect(invalid.size).toBe(0);
  });

  it('keeps text that does not parse on screen with its error, sends nothing new, and says it is invalid', () => {
    draw({ document: { name: 'todos' } });
    type('{"name":');
    expect(area().value).toBe('{"name":');
    expect(value['document']).toEqual({ name: 'todos' });
    expect(invalid.size).toBe(1);
    expect(document.body.textContent).toMatch(/JSON|token|end/i);
    type('{"name":"ok"}');
    expect(value['document']).toEqual({ name: 'ok' });
    expect(invalid.size).toBe(0);
  });

  it('refuses JSON that is not an object', () => {
    draw({});
    type('[1,2]');
    expect(document.body.textContent).toContain('The JSON must be an object.');
    expect(invalid.size).toBe(1);
  });
});
