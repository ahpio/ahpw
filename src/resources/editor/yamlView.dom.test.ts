// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { SchemaForm } from '../../ui/index.js';
import { SETTINGS_VIEWS } from './yamlView.js';

it('draws the form views as glyphs, each named by its title', async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const schema = { type: 'object', properties: { name: { type: 'string' } } };
  await act(async () => {
    createRoot(host).render(createElement(ScenaProvider, { scena: createScena(), children: createElement(SchemaForm, { schema, value: {}, onChange: () => undefined, views: SETTINGS_VIEWS }) }));
  });
  const buttons = [...host.querySelectorAll('.oo-schema-form__modebar button')];
  expect(buttons.map((one) => one.textContent)).toEqual(['☷', '{…}', '≣']);
  expect(buttons.map((one) => one.getAttribute('title'))).toEqual(['Fields', 'JSON', 'YAML']);
  expect(buttons.map((one) => one.getAttribute('aria-label'))).toEqual(['Fields', 'JSON', 'YAML']);
});
