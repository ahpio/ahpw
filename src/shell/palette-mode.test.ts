import { describe, expect, it } from 'vitest';
import { paletteMode, withLine } from './palette-mode.js';

describe('paletteMode', () => {
  it('reads the box as files when no prefix leads it', () => {
    expect(paletteMode('')).toEqual({ kind: 'files', text: '' });
    expect(paletteMode('main.ts')).toEqual({ kind: 'files', text: 'main.ts' });
  });

  it('reads > as the commands, with the rest as their search', () => {
    expect(paletteMode('>')).toEqual({ kind: 'commands', text: '' });
    expect(paletteMode('>theme')).toEqual({ kind: 'commands', text: 'theme' });
  });

  it('reads ?, @ and % as the help, the symbols and the text', () => {
    expect(paletteMode('?')).toEqual({ kind: 'help' });
    expect(paletteMode('@foo')).toEqual({ kind: 'symbols' });
    expect(paletteMode('%needle')).toEqual({ kind: 'text', text: 'needle' });
  });

  it('reads : and a number as a line of the active file', () => {
    expect(paletteMode(':')).toEqual({ kind: 'line', line: null });
    expect(paletteMode(':42')).toEqual({ kind: 'line', line: 42 });
    expect(paletteMode(': 7 ')).toEqual({ kind: 'line', line: 7 });
    expect(paletteMode(':x')).toEqual({ kind: 'line', line: null });
  });
});

describe('withLine', () => {
  it('splits a line number from the end of a name', () => {
    expect(withLine('main.ts:42')).toEqual({ text: 'main.ts', line: 42 });
    expect(withLine('src/main.ts:3')).toEqual({ text: 'src/main.ts', line: 3 });
  });

  it('keeps a name with no line as it is', () => {
    expect(withLine('main.ts')).toEqual({ text: 'main.ts', line: null });
    expect(withLine('main.ts:')).toEqual({ text: 'main.ts:', line: null });
    expect(withLine(':42')).toEqual({ text: ':42', line: null });
  });
});
