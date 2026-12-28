// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';
import { ScenaProvider } from '@softov/scena/react';
import { RawDialog } from './RawDialog.js';

/** What the host answers `x-ahpd/messaging/raw` with, and what it was asked. */
const request = vi.fn<(method: string, params: unknown) => Promise<unknown>>();
vi.mock('../../bridges/data.js', () => ({ hostBridge: () => ({ request: (method: string, params: unknown) => request(method, params) }) }));

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  request.mockReset();
});

const draw = async (): Promise<void> => {
  await act(async () => root.render(createElement(ScenaProvider, {
    scena: createScena(),
    children: createElement(RawDialog, { host: 'local', conversation: 'conv-1', messageId: 'm-1', onClose: () => {} }),
  })));
};

describe('the raw view of a message', () => {
  it('asks the host for the message, and shows each payload as the platform sent it, as indented JSON', async () => {
    const entry = { id: '111', time: 9, messaging: [{ sender: { id: 'igsid-1' }, message: { mid: 'mid.1', text: 'oi', is_echo: true } }] };
    request.mockResolvedValue({ messageId: 'm-1', entries: [
      { at: '2026-12-28T10:00:00.000Z', direction: 'incoming', event: 'echo', payload: entry, bytes: 90 },
      { at: '2026-12-28T10:00:01.000Z', direction: 'incoming', event: 'status', text: '{"entry":[{"id":"1', cut: true, bytes: 40_000 },
    ] });
    await draw();
    expect(request).toHaveBeenCalledWith('x-ahpd/messaging/raw', { conversation: 'conv-1', messageId: 'm-1' });
    const text = document.body.textContent ?? '';
    const pres = [...document.body.querySelectorAll('pre')].map((one) => one.textContent);
    expect(pres).toEqual([JSON.stringify(entry, null, 2), '{"entry":[{"id":"1']);
    expect(text).toContain('echo · incoming');
    expect(text).toContain('Cut');
    expect(text).toContain('40000 bytes');
  });

  it('says there is no raw payload when the host kept none', async () => {
    request.mockResolvedValue({ messageId: 'm-1', entries: [] });
    await draw();
    expect(document.body.textContent).toContain('No raw payload');
    expect(document.body.querySelector('pre')).toBeNull();
  });

  it('says why when the host refuses, as it does for a message the reader may not read', async () => {
    request.mockRejectedValue(new Error('Message m-1 not found'));
    await draw();
    expect(document.body.textContent).toContain('Message m-1 not found');
  });
});
