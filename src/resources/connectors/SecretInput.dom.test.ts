// @vitest-environment jsdom
import { act, createElement, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { SchemaForm } from '../../ui/index.js';
import { adapterSchema } from './form.js';
import { SECRET_RENDERERS, secretState } from './SecretInput.js';

type Bag = Record<string, unknown>;

const SCHEMA = { type: 'object', properties: {
  token: { type: 'string', secret: true, description: 'The bot\'s token.' },
  key: { type: 'string', secret: true, description: 'The signing key.' },
} };
const OWN = { $secret: 'host:connector/hook/token' };

let root: Root | undefined;
let value: Bag = {};
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

/** The fields view of an adapter's settings, as the connector form draws it. */
function Form({ held }: { held: Bag }): ReactElement {
  const [shown, setShown] = useState<Bag>(held);
  value = shown;
  return createElement(SchemaForm, { schema: adapterSchema(SCHEMA, held), formatRenderers: SECRET_RENDERERS, value: shown, onChange: setShown });
}

function draw(held: Bag): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ScenaProvider, { scena: createScena(), children: createElement(Form, { held }) })));
}

const box = (state: string): HTMLElement => document.querySelector(`.web-secret-input[data-state="${state}"]`) as HTMLElement;

/** Type into an input as a person does, so React's change handler runs. */
function type(input: HTMLInputElement, text: string): void {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    set.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('a secret field in the fields view', () => {
  it('shows a held secret as saved, an unset one as not set, and keeps each field\'s description', () => {
    draw({ token: OWN });
    const saved = box('saved');
    expect(saved.textContent).toContain('Saved');
    const input = saved.querySelector('input')!;
    expect(input.type).toBe('password');
    expect(input.value).toBe('');
    expect(input.placeholder).toBe('•••••••• saved in vault');
    expect(box('unset').textContent).toContain('Not set');
    expect(document.body.textContent).toContain('The bot\'s token.');
    expect(document.body.textContent).toContain('The signing key.');
  });

  it('replaces the saved secret with what is typed, and keeps it when the field is emptied again', () => {
    draw({ token: OWN });
    const input = box('saved').querySelector('input')!;
    type(input, 'new-token');
    expect(value.token).toBe('new-token');
    expect(box('typed')).not.toBeNull();
    type(input, '');
    expect(value.token).toEqual(OWN);
    expect(box('saved')).not.toBeNull();
  });
});

describe('secretState', () => {
  it('reads the field\'s own reference and "" over a held one as saved, and another reference as another', () => {
    expect(secretState(OWN, OWN.$secret)).toBe('saved');
    expect(secretState('', OWN.$secret)).toBe('saved');
    expect(secretState(undefined, OWN.$secret)).toBe('unset');
    expect(secretState('', undefined)).toBe('unset');
    expect(secretState('typed', OWN.$secret)).toBe('typed');
    expect(secretState({ $secret: 'host:other' }, OWN.$secret)).toBe('other');
  });
});
