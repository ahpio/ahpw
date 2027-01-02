// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { Scena } from '@softov/scena/types';
import type { AdapterRow, Capability, ConnectorRow } from '../../bridges/connectors.js';
import { ahpPaths } from '../../bridges/data.js';
import { NO_OFFERS } from '../../bridges/offers.js';
import { Overview } from './Overview.js';

const HOST = 'h';
const RECEIVE: Capability = { type: 'receive', name: 'webhook', title: 'Webhook', description: 'Receives messages.' };
const ACTIVITY: Capability = { type: 'view', name: 'main', title: 'Webhook activity', description: 'The last deliveries.' };
const VIEW = { root: 'root', components: { root: { id: 'root', component: 'Text', text: 'hello' } } };

const adapter = (capabilities: Capability[]): AdapterRow => ({ name: 'whatsapp', title: 'WhatsApp', description: '', schema: {}, capabilities, plugin: 'whatsapp' });
const row = (more: Partial<ConnectorRow> = {}): ConnectorRow => ({ id: 'wa', adapter: 'whatsapp', owner: 'host', config: {}, state: 'ready', ...more });

let scena: Scena;
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  scena = createScena();
  scena.store.set(ahpPaths(HOST).offers, NO_OFFERS);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const render = async (record: ConnectorRow, capabilities: Capability[]): Promise<void> => {
  await act(async () => root.render(createElement(ScenaProvider, { scena, children: createElement(Overview, { host: HOST, row: record, adapter: adapter(capabilities) }) })));
};
/** The page's section headings and views, in the order they are drawn. */
const order = (): string[] => [...container.querySelectorAll('.oo-blocks > .oo-text, .web-connector__view')].map((one) => (
  one.matches('.oo-text') ? one.textContent ?? '' : `view:${one.getAttribute('aria-label') ?? ''}`));

describe('the connector overview', () => {
  it('shows its views before its capabilities, and does not list them in both', async () => {
    await render(row({ views: { main: VIEW } }), [RECEIVE, ACTIVITY]);
    expect(order()).toEqual(['Views (1)', 'view:Webhook activity', 'Capabilities (1)']);
    expect(container.querySelector('.web-connector__view .web-plugin__view')).not.toBeNull();
    // The view is drawn once, in the views section, and not again in its capability's row.
    expect(container.querySelectorAll('.web-plugin__view')).toHaveLength(1);
  });

  it('shows no views section for a connector with no view', async () => {
    await render(row(), [RECEIVE]);
    expect(order()).toEqual(['Capabilities (1)']);
  });

  it('says a declared view the plugin has not sent is missing', async () => {
    await render(row(), [RECEIVE, ACTIVITY]);
    expect(order()).toEqual(['Views (1)', 'view:Webhook activity', 'Capabilities (1)']);
    expect(container.querySelector('.web-connector__view')?.textContent).toContain("Its plugin hasn't sent this view.");
  });
});
