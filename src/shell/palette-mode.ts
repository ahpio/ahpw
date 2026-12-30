/** What the palette's box asks for, read from its first character, as VS Code's Quick Open. */
export type PaletteMode =
  | { kind: 'files'; text: string }
  | { kind: 'commands'; text: string }
  | { kind: 'help' }
  | { kind: 'symbols' }
  | { kind: 'text'; text: string }
  | { kind: 'line'; line: number | null };

/** The first characters that pick a mode, and the mode each picks. */
export const PREFIXES = ['>', '?', '@', '%', ':'] as const;

/** The mode of what the box holds: `>` commands, `?` help, `@` symbols, `%` text, `:` a line; else files. */
export function paletteMode(search: string): PaletteMode {
  const first = search.charAt(0);
  const rest = search.slice(1);
  if (first === '>') return { kind: 'commands', text: rest };
  if (first === '?') return { kind: 'help' };
  if (first === '@') return { kind: 'symbols' };
  if (first === '%') return { kind: 'text', text: rest };
  if (first === ':') {
    const line = /^\s*(\d+)\s*$/.exec(rest);
    return { kind: 'line', line: line === null ? null : Number(line[1]) };
  }
  return { kind: 'files', text: search };
}

/** A file searched with a line, as `notes.md:42`: the name part, and the line; no line when none is named. */
export function withLine(text: string): { text: string; line: number | null } {
  const match = /^(.*[^:\s]):(\d+)$/.exec(text.trim());
  return match === null ? { text, line: null } : { text: match[1]!, line: Number(match[2]) };
}
