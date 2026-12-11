/**
 * A selection the person made inside a block the live preview draws whole, a
 * table or a fenced block, as the range of the text it was drawn from.
 *
 * The editor leaves a locked block's events to the page, so a selection in it
 * is the browser's own and the editor's selection stays where it was. This
 * reads it back, so a comment can be put on the cells or the code selected.
 */
import type { EditorView } from '@codemirror/view';

/** The block's element, with the Markdown it was drawn from. */
const BLOCK = '.web-lp-block[data-markdown]';

/** How many characters of `within`'s text come before the point `node`, `offset`. */
const textBefore = (within: Node, node: Node, offset: number): number => {
  const range = within.ownerDocument!.createRange();
  range.setStart(within, 0);
  range.setEnd(node, offset);
  return range.toString().length;
};

/** Each cell of a table's row, as its start and end in the line, its spaces left out. */
export const cellsOf = (line: string): { from: number; to: number }[] => {
  const bars: number[] = [];
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === '\\') i += 1;
    else if (line[i] === '|') bars.push(i);
  }
  // A row may or may not start and end with a bar; the bars between are where its cells part.
  const lead = bars.length > 0 && line.slice(0, bars[0]).trim() === '';
  const trail = bars.length > (lead ? 1 : 0) && line.slice(bars.at(-1)! + 1).trim() === '';
  const inner = bars.slice(lead ? 1 : 0, trail ? -1 : undefined);
  const edges = [lead ? bars[0]! : -1, ...inner, trail ? bars.at(-1)! : line.length];
  const cells: { from: number; to: number }[] = [];
  for (let i = 0; i + 1 < edges.length; i += 1) {
    let from = edges[i]! + 1;
    let to = edges[i + 1]!;
    while (from < to && /\s/.test(line[from]!)) from += 1;
    while (to > from && /\s/.test(line[to - 1]!)) to -= 1;
    cells.push({ from, to });
  }
  return cells;
};

/** The offset in a block's Markdown of a point in its drawn table; null outside a cell. */
const tablePoint = (markdown: string, node: Node, offset: number, end: boolean): number | null => {
  const element = node instanceof Element ? node : node.parentElement;
  const cell = element?.closest('td, th');
  const row = cell?.closest('tr');
  const table = row?.closest('table');
  if (cell == null || row == null || table == null) return null;
  // The head row is the first line, under it the line of dashes, then the body's rows.
  const rows = [...table.querySelectorAll('tr')];
  const index = rows.indexOf(row);
  const lines = markdown.split('\n');
  const number = index === 0 ? 0 : index + 1;
  const line = lines[number];
  if (line === undefined) return null;
  const start = lines.slice(0, number).reduce((sum, one) => sum + one.length + 1, 0);
  const span = cellsOf(line)[[...row.children].indexOf(cell)];
  if (span === undefined) return null;
  // The cell's text as written holds its markers (`**`, backticks): the selection is found in it when it can be, else the whole cell.
  const written = line.slice(span.from, span.to);
  const shown = cell.textContent ?? '';
  const at = textBefore(cell, node, offset);
  if (written === shown) return start + span.from + at;
  return start + (end ? span.to : span.from);
};

/** The offset in a block's Markdown of a point in its drawn code; null outside it. */
const codePoint = (markdown: string, holder: Element, node: Node, offset: number): number | null => {
  const element = node instanceof Element ? node : node.parentElement;
  const pre = element?.closest('pre');
  if (pre == null || !holder.contains(pre)) return null;
  const lines = markdown.split('\n');
  // The code starts after the opening fence's line and stops before the closing one.
  const from = lines[0]!.length + 1;
  const body = /^\s*(```|~~~)/.test(lines.at(-1) ?? '') && lines.length > 1 ? lines.slice(1, -1).join('\n') : lines.slice(1).join('\n');
  return from + Math.min(textBefore(pre, node, offset), body.length);
};

/**
 * The range of the text that `selection` covers, when it starts and ends in
 * one drawn block of `view`; null for any other selection. A selection the
 * drawing cannot place, as one over a diagram, covers the whole block.
 */
export function blockSelection(view: EditorView, selection: Selection | null): { from: number; to: number } | null {
  if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  const element = (node: Node): Element | null => (node instanceof Element ? node : node.parentElement);
  const holder = element(range.startContainer)?.closest<HTMLElement>(BLOCK);
  if (holder == null || !view.contentDOM.contains(holder) || element(range.endContainer)?.closest(BLOCK) !== holder) return null;
  const markdown = holder.dataset.markdown!;
  const base = view.posAtDOM(holder);
  if (view.state.doc.sliceString(base, base + markdown.length) !== markdown) return null;
  const point = (node: Node, offset: number, end: boolean): number =>
    tablePoint(markdown, node, offset, end) ?? codePoint(markdown, holder, node, offset) ?? (end ? markdown.length : 0);
  const from = point(range.startContainer, range.startOffset, false);
  const to = point(range.endContainer, range.endOffset, true);
  if (to <= from) return { from: base, to: base + markdown.length };
  return { from: base + from, to: base + to };
}
