// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { participantLook } from './participant-look.js';
import { participantColor, ParticipantHead } from './Participants.js';

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

function draw(element: ReturnType<typeof createElement>): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ScenaProvider, { scena: createScena(), children: element })));
}

const book = { named: new Map<string, string>(), bots: new Map([['ember', { name: 'Ember', color: 'orange', body: 'round' }], ['exo', { name: 'Exo', color: 'blue', body: 'round' }]]) };

describe('ParticipantHead', () => {
  it('names a participant it does not know by the raw id, with the id as its title', () => {
    draw(createElement(ParticipantHead, { who: participantLook('flow:welcome', book) }));
    const row = document.querySelector('.web-turn__author')!;
    expect(row.querySelector('.web-turn__author-name')?.textContent).toBe('flow:welcome');
    expect(row.getAttribute('title')).toBe('flow:welcome');
  });

  it('draws two bots in their own colours, so a talk between them reads as two', () => {
    const ember = participantLook('bot:ember', book);
    const exo = participantLook('bot:exo', book);
    expect(participantColor(ember)).not.toBe(participantColor(exo));
    draw(createElement(ParticipantHead, { who: ember }));
    expect(document.querySelector('.web-turn__author-name')?.textContent).toBe('Ember');
    expect(document.querySelector('.web-turn__author')?.getAttribute('data-kind')).toBe('bot');
  });
});
