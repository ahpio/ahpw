import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createScena } from '@softov/scena/core';

const ask = vi.fn();
vi.mock('../notify/index.js', () => ({ ask: (options: unknown) => ask(options) }));

const { answerClose, closeButtons } = await import('./question.js');

beforeEach(() => ask.mockReset());

/** A scena with one tab whose guard gives `answer`, asked to close. */
function asked(answer: unknown) {
  const scena = createScena();
  scena.surfaces.open({ surface: 'main', key: 'doc', resource: { component: 'Doc' }, props: { title: 'notes.md' } });
  scena.surfaces.guardClose('doc', () => answer as never);
  scena.surfaces.requestClose('doc');
  const open = () => scena.surfaces.listAt('main').map((mount) => mount.key);
  return { scena, open, ask: scena.surfaces.closeAsked()! };
}

describe('the close question', () => {
  it('asks Save, Don\'t save and Keep open when the page can save, else Keep open and Close', () => {
    expect(closeButtons(true).map((one) => one.id)).toEqual(['save', 'close', 'keep']);
    expect(closeButtons(false).map((one) => one.id)).toEqual(['keep', 'close']);
  });

  it('saves, then closes the tab once the work is kept', async () => {
    const save = vi.fn(async () => true);
    const { scena, open, ask: question } = asked({ reason: 'Unsaved', detail: { save } });
    ask.mockResolvedValue('save');
    await answerClose(scena, question);
    expect(ask.mock.calls[0]![0]).toMatchObject({ body: 'Unsaved', buttons: closeButtons(true) });
    expect(save).toHaveBeenCalledOnce();
    expect(open()).toEqual([]);
  });

  it('keeps the tab when the save is not kept, or it throws', async () => {
    for (const save of [async () => false, async () => { throw new Error('refused'); }]) {
      const { scena, open, ask: question } = asked({ reason: 'Unsaved', detail: { save } });
      ask.mockResolvedValue('save');
      await answerClose(scena, question);
      expect(open()).toEqual(['doc']);
      expect(scena.surfaces.closeAsked()).toBeNull();
    }
  });

  it('closes on Don\'t save and Close, and keeps on Keep open or a dismissed dialog', async () => {
    for (const [chosen, left] of [['close', []], ['keep', ['doc']], [null, ['doc']]] as const) {
      const save = vi.fn(async () => true);
      const { scena, open, ask: question } = asked({ reason: 'Unsaved', detail: { save } });
      ask.mockResolvedValue(chosen);
      await answerClose(scena, question);
      expect(save).not.toHaveBeenCalled();
      expect(open()).toEqual(left);
    }
  });

  it('asks Keep open or Close for a guard that gives only a reason', async () => {
    const { scena, open, ask: question } = asked('Unsent');
    ask.mockResolvedValue('close');
    await answerClose(scena, question);
    expect(ask.mock.calls[0]![0]).toMatchObject({ buttons: closeButtons(false) });
    expect(open()).toEqual([]);
  });
});
