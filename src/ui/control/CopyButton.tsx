import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { EMOJIcon } from '../../resources/emojis.js';
import { Button } from './Button.js';

/** How long the check mark stays after a copy, in milliseconds. */
const SHOWN_MS = 1200;

/** The windows scena opened for tabs dragged out of the page. The shell names them once, through `copyFromWindows`. */
let otherWindows: () => Iterable<Window> = () => [];

/** Tell the copy which windows besides the page there are, so a copy in one of them is made there. Disposing forgets them. */
export function copyFromWindows(list: () => Iterable<Window>): { dispose(): void } {
  otherWindows = list;
  return { dispose: () => { if (otherWindows === list) otherWindows = () => []; } };
}

/**
 * The window the person is in. The browser refuses the clipboard to a
 * document that does not have focus, so a copy made from a tab dragged into a
 * window of its own has to go through that window, not the page.
 */
function activeWindow(): Window {
  for (const one of otherWindows()) {
    try {
      if (!one.closed && one.document.hasFocus()) return one;
    } catch {
      // A window being closed throws on its document.
    }
  }
  return window;
}

/** Copy `text` through a selected, hidden text box: the way left to a page served over plain http from another machine, where the browser has no `navigator.clipboard`. */
function copyBySelection(text: string, win: Window): boolean {
  const document = win.document;
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.position = 'fixed';
  box.style.opacity = '0';
  document.body.appendChild(box);
  box.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    box.remove();
  }
}

/** Copy `text` to the clipboard, through the hidden text box when the browser has no clipboard or refuses it. Answers whether it was copied. */
export async function copyText(text: string): Promise<boolean> {
  const win = activeWindow();
  const clipboard = win.navigator.clipboard as Clipboard | undefined;
  if (clipboard === undefined) return copyBySelection(text, win);
  return clipboard.writeText(text).then(() => true, () => copyBySelection(text, win));
}

/**
 * Copy a PNG to the clipboard. An image has no fallback as text has: on a page
 * served over plain http from another machine the browser has no clipboard,
 * and it fails with the reason.
 */
export async function copyImage(png: Blob): Promise<void> {
  const win = activeWindow() as Window & typeof globalThis;
  const clipboard = win.navigator.clipboard as Clipboard | undefined;
  if (clipboard === undefined || typeof win.ClipboardItem === 'undefined') throw new Error('The browser gives this page no clipboard; it needs HTTPS or localhost');
  await clipboard.write([new win.ClipboardItem({ 'image/png': png })]);
}

/** An icon that copies `text` to the clipboard, and shows a check mark for a moment once it has. `icon` tells it apart when two copy buttons sit side by side. */
export function CopyButton({ text, label, icon = EMOJIcon.copy }: { text: string; label?: string; icon?: string }): ReactElement {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const done = (): void => {
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), SHOWN_MS);
  };
  const copy = (): void => { void copyText(text).then((copied) => { if (copied) done(); }); };
  const title = copied ? t('shell/copy/copied') : label ?? t('shell/copy/copy');
  return (
    <Button variant="quiet" size="xs" active={copied} title={title} ariaLabel={title} onClick={copy}>
      {copied ? EMOJIcon.check : icon}
    </Button>
  );
}
