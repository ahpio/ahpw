import { useEffect, useRef, type ReactElement } from 'react';
import { useI18n, useScena, useStore } from '@softov/scena/react';
import { Alert, Button } from '../../ui/index.js';
import { Terminal, type ITheme } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import '@xterm/xterm/css/xterm.css';
import type { StateAction } from '@microsoft/agent-host-protocol';
import { ahpPaths, channelErrorPath, channelPath, hostBridge, type HostFacts } from '../../bridges/data.js';
import { clientClaim, deltaOf, foldTerminal, holderOf, joinParts, normalizeState, NOTHING_DRAWN, type Drawn, type FoldedTerminal } from './terminal.js';
import './terminal-page.css';

/** A CSS custom property's value on an element, or the fallback. */
function cssVar(element: HTMLElement, name: string, fallback: string): string {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  return value === '' ? fallback : value;
}

/** An `--oo-rgb-*` triplet (`"91 155 255"`) as a translucent colour xterm can parse. */
function rgbVar(element: HTMLElement, name: string, alpha: number, fallback: string): string {
  const parts = cssVar(element, name, fallback).split(/[\s,]+/u).filter((part) => part !== '');
  return parts.length === 3 ? `rgba(${parts.join(', ')}, ${alpha})` : `rgba(${fallback.split(' ').join(', ')}, ${alpha})`;
}

/**
 * The xterm colours from the current theme's tokens. Read again whenever the
 * theme changes, since xterm paints on a canvas and does not follow CSS.
 */
function themeOf(element: HTMLElement): ITheme {
  return {
    background: cssVar(element, '--oo-color-canvas', '#1e1e1e'),
    foreground: cssVar(element, '--oo-color-text', '#d4d4d4'),
    cursor: cssVar(element, '--oo-color-accent', '#d4d4d4'),
    cursorAccent: cssVar(element, '--oo-color-canvas', '#1e1e1e'),
    selectionBackground: rgbVar(element, '--oo-rgb-accent', 0.35, '91 155 255'),
    selectionInactiveBackground: rgbVar(element, '--oo-rgb-accent', 0.2, '91 155 255'),
  };
}

/**
 * One terminal on the host, drawn by xterm. Its state is followed like any
 * channel; the screen is written only the new tail of the output. Keys go to
 * the host as `terminal/input` and nothing is echoed, except on a terminal
 * without a pty (`isPty: false`), where nothing on the other end echoes.
 */
export default function TerminalPage({ host, uri }: { host: string; uri?: string }): ReactElement {
  const scena = useScena();
  const { t } = useI18n();
  const holder = useRef<HTMLDivElement>(null);
  const raw = useStore<unknown>(channelPath(host, uri ?? ''));
  const error = useStore<string | null>(channelErrorPath(host, uri ?? ''));
  const facts = useStore<HostFacts | null>(ahpPaths(host).host);
  const clientId = facts?.clientId ?? null;
  const state = raw === undefined ? null : normalizeState(raw);
  const owner = state === null ? null : holderOf(state.claim, clientId);
  const exited = state?.lifecycle.status === 'exited';
  const detached = (useStore<string[]>(ahpPaths(host).detached) ?? []).includes(uri ?? '');
  /** Whether typing reaches the terminal: it is ours, still running, and followed. */
  const typing = owner?.kind === 'you' && !exited && !detached;
  const typingRef = useRef(typing);
  typingRef.current = typing;

  useEffect(() => (uri === undefined || detached ? undefined : hostBridge(host).follow(uri, foldTerminal)), [host, uri, detached]);

  useEffect(() => {
    const container = holder.current;
    if (container === null || uri === undefined) return;
    const firstTheme = themeOf(container);
    const term = new Terminal({
      fontFamily: cssVar(container, '--oo-font-mono', 'ui-monospace, SFMono-Regular, Menlo, monospace'),
      fontSize: 13,
      cursorBlink: true,
      scrollback: 5_000,
      theme: firstTheme,
    });

    // Follow theme switches: the controller rewrites `data-theme`,
    // `data-theme-mode` and inline tokens on <html>; a CSS-file theme lands
    // when its stylesheet loads. Read once a frame however many of those come,
    // and given to xterm only when a colour changed: each read of a tab not
    // shown makes the browser render it, and each new theme redraws the whole
    // screen. A page loading its images and scripts was hundreds of both, in
    // every terminal open, enough to hold the page from loading.
    let painted = JSON.stringify(firstTheme);
    let frame = 0;
    const recolor = (): void => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const theme = themeOf(container);
        const key = JSON.stringify(theme);
        if (key === painted) return;
        painted = key;
        term.options.theme = theme;
      });
    };
    const onLoad = (event: Event): void => {
      if (event.target instanceof HTMLLinkElement && event.target.rel === 'stylesheet') recolor();
    };
    const themeWatch = new MutationObserver(recolor);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-theme-mode', 'style', 'class'] });
    document.addEventListener('load', onLoad, true);
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.loadAddon(new WebLinksAddon());
    term.open(container);

    /** How far the screen has drawn the stream. */
    let drawn: Drawn = NOTHING_DRAWN;
    /**
     * True on a terminal with no pty: this client echoes, sends Enter as a
     * newline, and starts a line of output at the left margin, since plain
     * text ends its lines with `\n` alone.
     */
    let discipline = false;

    const draw = (value: unknown): void => {
      if (value === undefined) return;
      const next = normalizeState(value) as FoldedTerminal;
      discipline = next.isPty === false;
      term.options.convertEol = discipline;
      const delta = deltaOf(drawn, joinParts(next.content), next.trimmed ?? 0);
      if (delta.reset) term.reset();
      if (delta.text !== '') term.write(delta.text);
      drawn = delta.drawn;
    };
    draw(scena.store.get(channelPath(host, uri)));
    const watch = scena.store.subscribe(channelPath(host, uri), () => draw(scena.store.get(channelPath(host, uri))));

    const send = (action: { type: string } & Record<string, unknown>): void => hostBridge(host).dispatch(uri, action as unknown as StateAction);
    const input = term.onData((data) => {
      if (!typingRef.current) return;
      send({ type: 'terminal/input', data: discipline ? data.replaceAll('\r', '\n') : data });
      if (!discipline) return;
      if (data === '\r') term.write('\r\n');
      else if (data === '\u{7F}') term.write('\b \b');
      else term.write(data);
    });

    let size = '';
    const resize = (): void => {
      if (container.clientWidth === 0 || container.clientHeight === 0) return;
      fit.fit();
      const next = `${term.cols}x${term.rows}`;
      if (next === size || !typingRef.current) return;
      size = next;
      send({ type: 'terminal/resized', cols: term.cols, rows: term.rows });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    term.focus();

    return () => {
      observer.disconnect();
      themeWatch.disconnect();
      document.removeEventListener('load', onLoad, true);
      cancelAnimationFrame(frame);
      input.dispose();
      watch.dispose();
      term.dispose();
    };
  }, [scena, host, uri]);

  if (uri === undefined) return <Alert tone="warning" message={t('terminals/noTerminal')} />;
  const takeOver = (): void => {
    if (clientId !== null) hostBridge(host).dispatch(uri, { type: 'terminal/claimed', claim: clientClaim(clientId) } as unknown as StateAction);
  };
  return (
    <div className="web-terminal">
      {error === null || error === undefined ? null : <Alert tone="danger" title={t('terminals/notReadable')} message={error} />}
      {detached ? (
        <div className="web-terminal__note">
          {t('terminals/disconnected')}
          <Button variant="link" onClick={() => void scena.commands.execute('ahp.connectTerminal', { uri })}>{t('terminals/connect')}</Button>
        </div>
      ) : state === null || typing ? null : (
        <div className="web-terminal__note">
          {exited
            ? typeof (state.lifecycle as { exitCode?: number }).exitCode === 'number'
              ? t('terminals/note/exitedWith', { code: (state.lifecycle as { exitCode: number }).exitCode })
              : t('terminals/note/exited')
            : t(owner?.kind === 'session' ? 'terminals/note/session' : 'terminals/note/another')}
          {exited || clientId === null ? null : <Button variant="link" onClick={takeOver}>{t('terminals/takeOver')}</Button>}
        </div>
      )}
      <div className="web-terminal__screen" ref={holder} />
    </div>
  );
}
