import { translate } from '@softov/scena';
import type { CloseAsk, Label, Scena } from '@softov/scena/types';
import { ask, type ConfirmButton } from '../notify/index.js';

/** What an ahpw page's close guard gives with its reason: how to keep the work. */
export interface CloseDetail {
  /** Keeps the work; answers whether it was kept. A save may ask its own questions, as a folder and a name. */
  save?: () => Promise<boolean>;
}

/** A tab's title as words: a string, a message of the catalog, else nothing. */
function titleOf(label: Label | undefined): string | undefined {
  if (typeof label === 'string') return label;
  if (label !== undefined && typeof label === 'object' && 't' in label) return translate(label.t as string);
  return undefined;
}

/** The buttons of the question: Save, Don't save and Keep open when the page can save, else Keep open and Close. */
export function closeButtons(canSave: boolean): ConfirmButton[] {
  return canSave
    ? [
        { id: 'save', label: translate('close/save'), tone: 'primary' },
        { id: 'close', label: translate('close/discard'), tone: 'danger' },
        { id: 'keep', label: translate('close/keep') },
      ]
    : [
        { id: 'keep', label: translate('close/keep') },
        { id: 'close', label: translate('close/close'), tone: 'danger' },
      ];
}

/**
 * Asks one close of scena's queue in ahpw's own dialog, and answers it. Save
 * runs the page's save once the dialog is gone, so the save can ask its own
 * questions; the tab closes only when the save says the work was kept.
 * Escape, a click beside the dialog and Keep open keep the tab.
 */
export async function answerClose(scena: Scena, asked: CloseAsk): Promise<void> {
  const save = (asked.detail as CloseDetail | undefined)?.save;
  const chosen = await ask({
    title: translate('close/title', { title: titleOf(asked.title) ?? asked.key }),
    body: asked.reason,
    buttons: closeButtons(save !== undefined),
  });
  if (chosen === 'save' && save !== undefined) {
    const kept = await save().catch(() => false);
    scena.surfaces.answerClose(kept);
    return;
  }
  scena.surfaces.answerClose(chosen === 'close');
}
