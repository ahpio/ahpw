import { translate } from '@softov/scena';
import type { PickerAction, Scena } from '@softov/scena/types';
import type { PaletteMode } from './palette-mode.js';
import { recentRows } from './palette-recent.js';

/** What a mode's rows need from the open palette. */
export interface ModeContext {
  start: boolean;
  found: PickerAction[] | null;
  activeFile: { host: string; uri: string } | undefined;
  setSearch: (text: string) => void;
  setStart: (start: boolean) => void;
}

/** A row that says something and does nothing. */
const noteRow = (title: string): PickerAction => ({ title, disabled: true, onSelect: () => undefined });

/** A row that writes `prefix` into the box, so the palette changes mode. */
function prefixRow(title: string, prefix: string, keys: string | undefined, palette: ModeContext): PickerAction {
  return {
    title,
    ...(prefix === '' ? {} : { description: prefix }),
    ...(keys === undefined ? {} : { keys }),
    onSelect: (ctx) => {
      ctx.keepOpen();
      palette.setStart(false);
      palette.setSearch(prefix);
    },
  };
}

/** The rows of every mode but the commands, which the command list draws. */
export function modeRows(scena: Scena, mode: PaletteMode, palette: ModeContext): PickerAction[] {
  const open = (file: { host: string; uri: string; line: number | null }): void => {
    void scena.commands.execute('ahp.openFile', { host: file.host, uri: file.uri, ...(file.line === null ? {} : { line: file.line }) });
  };
  switch (mode.kind) {
    case 'files': {
      if (mode.text !== '') return palette.found ?? [noteRow(translate('shell/palette/files/searching'))];
      const recent = recentRows(open);
      if (!palette.start) return recent;
      return [
        prefixRow(translate('shell/palette/modes/files'), '', 'ctrl+p', palette),
        prefixRow(translate('shell/palette/modes/commands'), '>', 'ctrl+shift+p', palette),
        prefixRow(translate('shell/palette/modes/text'), '%', undefined, palette),
        {
          title: translate('shell/palette/modes/newSession'),
          onSelect: (ctx) => {
            ctx.closeMenu();
            void scena.commands.execute('ahp.newSession', { place: 'main' });
          },
        },
        prefixRow(translate('shell/palette/modes/more'), '?', undefined, palette),
        ...recent.map((row) => ({ ...row, group: translate('shell/palette/recent') })),
      ];
    }
    case 'help':
      return [
        prefixRow(translate('shell/palette/modes/files'), '', 'ctrl+p', palette),
        prefixRow(translate('shell/palette/modes/line'), ':', undefined, palette),
        prefixRow(translate('shell/palette/modes/symbols'), '@', undefined, palette),
        prefixRow(translate('shell/palette/modes/text'), '%', undefined, palette),
        prefixRow(translate('shell/palette/modes/commands'), '>', 'ctrl+shift+p', palette),
      ];
    case 'symbols':
      return [noteRow(translate('shell/palette/noSymbols'))];
    case 'text':
      return [noteRow(translate('shell/palette/noTextSearch'))];
    case 'line': {
      const file = palette.activeFile;
      if (file === undefined) return [noteRow(translate('shell/palette/line/noFile'))];
      if (mode.line === null) return [noteRow(translate('shell/palette/line/type'))];
      const line = mode.line;
      return [{
        title: translate('shell/palette/line/go', { line }),
        onSelect: (ctx) => {
          ctx.closeMenu();
          open({ host: file.host, uri: file.uri, line });
        },
      }];
    }
    default:
      return [];
  }
}
