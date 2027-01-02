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

it('shares the same glyph views with the host settings, which add a sections view of their own', async () => {
  const { fieldsGlyphView, jsonGlyphView, yamlView } = await import('./yamlView.js');
  expect(SETTINGS_VIEWS).toEqual([fieldsGlyphView, jsonGlyphView, yamlView]);
  expect([fieldsGlyphView, jsonGlyphView, yamlView].map((one) => [one.label, one.title])).toEqual([['☷', 'Fields'], ['{…}', 'JSON'], ['≣', 'YAML']]);
});

it('draws the sections view as a glyph with a title too', async () => {
  const { sectionsGlyphView } = await import('./yamlView.js');
  const view = sectionsGlyphView([{ id: 'general', title: 'General', keys: ['name'] }] as never);
  expect([view.label, view.title]).toEqual(['§', 'Sections']);
});
