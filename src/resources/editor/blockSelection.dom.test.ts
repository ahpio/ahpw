// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { ensureSyntaxTree } from '@codemirror/language';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { blockSelection, cellsOf } from './blockSelection.js';
import { livePreview } from './livePreview.js';

/*
 * A selection the browser makes inside a drawn table or code block, read back
 * as the range of the Markdown it covers, so a comment goes on it.
 */

const TABLE = '| Feature | tunnl.gg |\n| - | - |\n| HTTP Tunnels | **yes** |\n| UDP | no |';
const CODE = '```js\nconst a = 1;\nconst b = 2;\n```';
const DOC = `Intro\n\n${TABLE}\n\n${CODE}\n\nEnd`;

/** Draws a block as the page would: a table as a table, a fence as its code. */
const draw = (dom: HTMLElement, md: string): (() => void) => {
  if (md.startsWith('```')) {
    dom.innerHTML = `<pre><code>${md.split('\n').slice(1, -1).join('\n')}\n</code></pre>`;
  } else {
    dom.innerHTML = '<table><thead><tr><th>Feature</th><th>tunnl.gg</th></tr></thead>'
      + '<tbody><tr><td>HTTP Tunnels</td><td><strong>yes</strong></td></tr><tr><td>UDP</td><td>no</td></tr></tbody></table>';
  }
  return () => {};
};

let view: EditorView | undefined;
afterEach(() => { view?.destroy(); view = undefined; document.body.innerHTML = ''; });

const open = (): EditorView => {
  const state = EditorState.create({
    doc: DOC,
    extensions: [markdown({ base: markdownLanguage }), EditorState.readOnly.of(true), livePreview({ openLink: () => {}, image: () => () => {}, block: draw })],
  });
  ensureSyntaxTree(state, state.doc.length, 5000);
  const parent = document.createElement('div');
  document.body.append(parent);
  view = new EditorView({ state, parent });
  view.dispatch({});
  return view;
};

/** Selects from `start` to `end` of the text nodes `[node, offset]`. */
const select = (start: [Node, number], end: [Node, number]): Selection => {
  const selection = document.getSelection()!;
  const range = document.createRange();
  range.setStart(...start);
  range.setEnd(...end);
  selection.removeAllRanges();
  selection.addRange(range);
  return selection;
};

const textIn = (editor: EditorView, selector: string, index = 0): Text =>
  editor.contentDOM.querySelectorAll(selector)[index]!.firstChild as Text;

describe('a selection in a drawn block', () => {
  it('splits a table row into its cells, with or without the bars at its ends', () => {
    const line = '| a | b c |';
    expect(cellsOf(line).map((one) => line.slice(one.from, one.to))).toEqual(['a', 'b c']);
    expect(cellsOf('a | b').map((one) => 'a | b'.slice(one.from, one.to))).toEqual(['a', 'b']);
    expect(cellsOf('| a \\| b | c |').map((one) => '| a \\| b | c |'.slice(one.from, one.to))).toEqual(['a \\| b', 'c']);
  });

  it('is the words selected in a cell', () => {
    const editor = open();
    const cell = textIn(editor, 'td');
    const range = blockSelection(editor, select([cell, 5], [cell, 12]));
    expect(range && DOC.slice(range.from, range.to)).toBe('Tunnels');
  });

  it('runs from the first cell to the last across rows', () => {
    const editor = open();
    const range = blockSelection(editor, select([textIn(editor, 'th'), 0], [textIn(editor, 'td', 2), 3]));
    expect(range && DOC.slice(range.from, range.to)).toBe('Feature | tunnl.gg |\n| - | - |\n| HTTP Tunnels | **yes** |\n| UDP');
  });

  it('takes a whole cell whose text is written with markers', () => {
    const editor = open();
    const bold = editor.contentDOM.querySelector('strong')!.firstChild as Text;
    const range = blockSelection(editor, select([bold, 1], [bold, 2]));
    expect(range && DOC.slice(range.from, range.to)).toBe('**yes**');
  });

  it('is the code selected in a fenced block', () => {
    const editor = open();
    const code = textIn(editor, 'code');
    const range = blockSelection(editor, select([code, 6], [code, 18]));
    expect(range && DOC.slice(range.from, range.to)).toBe('a = 1;\nconst');
  });

  it('is nothing for a selection outside the blocks, or an empty one', () => {
    const editor = open();
    const cell = textIn(editor, 'td');
    expect(blockSelection(editor, select([cell, 2], [cell, 2]))).toBeNull();
    const line = editor.contentDOM.querySelector('.cm-line')!.firstChild as Text;
    expect(blockSelection(editor, select([line, 0], [line, 3]))).toBeNull();
  });
});
