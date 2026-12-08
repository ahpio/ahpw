// @vitest-environment jsdom
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import type { UsageMeta } from '../../bridges/usage-meta.js';
import { useUsageDialog } from './Usage.js';

// Two session cards, each with its own Usage button and dialog, as the Spatial layout draws them.
let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

/** A session's usage: one context total and a window, which the panel reads. */
const usageOf = (total: number): UsageMeta => ({ context: { total, entries: [], figures: { used: total, size: 1_000_000 } } });

/** One card: its Usage button, and the dialog that opens from it, with that card's session name and figures. */
function Card({ name, usage }: { name: string; usage: UsageMeta }): ReactElement {
  const view = useUsageDialog(usage, name);
  return createElement('div', { 'data-card': name, tabIndex: -1 },
    createElement('button', { type: 'button', onClick: view.openUsage }, 'Usage'),
    view.dialog);
}

/** Draw two cards as a Spatial layout draws them: one transformed world around both. */
function open(): { card: (name: string) => HTMLElement; dialog: () => HTMLElement | null; overlay: () => HTMLElement | null } {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(createElement(ScenaProvider, {
    scena: createScena(),
    children: createElement('div', { style: { transform: 'scale(0.5)' } },
      createElement(Card, { name: 'Session A', usage: usageOf(111) }),
      createElement(Card, { name: 'Session B', usage: usageOf(222) })),
  })));
  return {
    card: (name) => document.querySelector(`[data-card="${name}"]`) as HTMLElement,
    dialog: () => document.querySelector('[role="dialog"]'),
    overlay: () => document.querySelector('[role="dialog"]')?.parentElement ?? null,
  };
}

describe('the session Usage panel', () => {
  it('opens for the session whose button was clicked, while another card has the focus', () => {
    const { card, dialog } = open();
    act(() => card('Session A').focus());
    expect(document.activeElement).toBe(card('Session A'));

    const button = card('Session B').querySelector('button')!;
    act(() => button.click());

    const shown = dialog();
    expect(shown).not.toBeNull();
    expect(shown!.textContent).toContain('Usage · Session B');
    expect(shown!.textContent).toContain('222 of 1M');
    expect(shown!.textContent).not.toContain('111');
  });

  it('is a modal over the page, outside every card, in a transformed layout', () => {
    const { card, dialog, overlay } = open();
    act(() => card('Session B').querySelector('button')!.click());

    expect(dialog()).not.toBeNull();
    expect(card('Session A').contains(dialog())).toBe(false);
    expect(card('Session B').contains(dialog())).toBe(false);
    expect(overlay()!.style.position).toBe('fixed');
  });
});
