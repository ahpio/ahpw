import type { HostAlert } from '../../bridges/plugins.js';

/** How many alert lines a row names before it says how many more. */
const SHOWN = 2;

/** Every alert of a row, one to a line with its mark, errors first: what its tooltip says. */
export function alertTip(alerts: readonly HostAlert[] | undefined): string | undefined {
  const marks: Record<string, string> = { error: '\u2716', warning: '\u26A0' };
  const lines = ['error', 'warning'].flatMap((level) => (alerts ?? []).filter((alert) => alert.level === level).map((alert) => `${marks[level] ?? ''} ${alert.text}`));
  return lines.length === 0 ? undefined : lines.join('\n');
}

/**
 * The lines a row says its alerts in: errors first, then warnings, each text once,
 * and not one the row already says. Past the shown ones the last line ends with how many more.
 */
export function alertLines(alerts: readonly HostAlert[] | undefined, already: readonly (string | undefined)[] = []): string[] {
  const texts = [...new Set(
    ['error', 'warning'].flatMap((level) => (alerts ?? []).filter((alert) => alert.level === level).map((alert) => alert.text)),
  )].filter((text) => !already.includes(text));
  const lines = texts.slice(0, SHOWN);
  const more = texts.length - lines.length;
  if (more > 0 && lines.length > 0) lines[lines.length - 1] += ` +${String(more)}`;
  return lines;
}
