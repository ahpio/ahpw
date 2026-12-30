import type { PickerAction } from '@softov/scena/types';
import { folderLabel, folderName } from '../bridges/words.js';
import { iconOf } from '../resources/files/icons.js';
import { recentFiles } from '../resources/files/recent-files.js';

/** Lower case without accents, so "cancao" finds "canção.md". */
const folded = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** The recent files as rows, each opening its file; `word` keeps those whose name holds it. */
export function recentRows(open: (file: { host: string; uri: string; line: number | null }) => void, word = '', line: number | null = null): PickerAction[] {
  const typed = folded(word.trim());
  return recentFiles()
    .filter((one) => typed === '' || folded(folderName(one.uri)).includes(typed))
    .map((one) => {
      const path = folderLabel(one.uri);
      return {
        title: folderName(one.uri),
        description: path.slice(0, path.lastIndexOf('/')),
        icon: iconOf(one.uri),
        onSelect: (ctx) => {
          ctx.closeMenu();
          open({ ...one, line });
        },
      } satisfies PickerAction;
    });
}
