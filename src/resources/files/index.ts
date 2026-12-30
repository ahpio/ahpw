import type { ContextSnapshot, Disposable, Scena } from '@softov/scena/types';
import { combineDisposables, translate } from '@softov/scena';
import { FILE_KIND, fileTabKey, fileTabOf, MARKDOWN_VIEWER, openAsItems, TEXT_VIEWER, viewersOf } from './viewers.js';
import { EMOJIcon } from '../emojis.js';
import { AUDIO, IMAGES, selectorOf, VIDEOS } from './icons.js';
import { windowHost } from '../../bridges/data.js';
import { serveAsTool } from '../agent-tools/registry.js';
import { recordRecentFile } from './recent-files.js';
import { PALETTE_SLOT } from '../../shell/CommandPalette.js';
import { english } from '../../i18n/locales.js';
import { forgetClosedUntitled, openUntitled, openUntitledOnStrip, UNTITLED_PAGE } from './untitled.js';

/** Arguments of `ahp.openFile`. */
export interface OpenFileArgs {
  uri: string;
  /** The file's host; the window's host by default. */
  host?: string;
  line?: number | null;
  end?: number | null;
  /** The viewer to open it in; by default the text when lines are named, else the file's first viewer. */
  viewer?: string;
}

/** Arguments of `ahp.openDiff`: the file, and the content of each side that exists. */
export interface OpenDiffArgs {
  file: string;
  /** The file's host; the window's host by default. */
  host?: string;
  before?: string;
  after?: string;
  /** The changeset the change is in and its id there, so the tab offers the host's operations on it. */
  changeset?: string;
  change?: string;
  /** Whether the changeset takes review marks. */
  review?: boolean;
}

serveAsTool({
  id: 'ahp.openFile',
  order: 3,
  text: 'Open a file in a tab.',
  input: () => ({ type: 'object', properties: { uri: { type: 'string', description: 'File URI' }, line: { type: 'integer', description: 'First line to show, from 1' }, end: { type: 'integer', description: 'Last line of the range to select' }, host: { type: 'string', description: 'Host id; this session\'s by default' } }, required: ['uri'] }),
});
serveAsTool({
  id: 'ahp.openDiff',
  order: 4,
  text: 'Open a diff of a file.',
  input: () => ({ type: 'object', properties: { file: { type: 'string', description: 'File URI' }, before: { type: 'string', description: 'URI of the old content' }, after: { type: 'string', description: 'URI of the new content' }, host: { type: 'string', description: 'Host id; this session\'s by default' } }, required: ['file'] }),
});

/** The command slot of a tab strip's own buttons. */
const STRIP_SLOT = 'surface/title';

const nameOf = (uri: string): string => decodeURIComponent(uri.replace(/\/+$/, '').split('/').pop() ?? uri);

/** Files and diffs, opened in `main` from links, tool calls and changes. */
export function registerFiles(scena: Scena): Disposable {
  /** The active tab in `main` when it shows a file in `from` that may also show in `to`. */
  const switchable = (ctx: ContextSnapshot, from: string, to: string): { host: string; uri: string } | undefined => {
    if (ctx['$/surface/name'] !== 'main') return undefined;
    const tab = fileTabOf(ctx['$/tab/key'] as string | undefined);
    if (tab === undefined || tab.component !== from) return undefined;
    return viewersOf(scena, tab.uri).some((viewer) => viewer.component === to) ? tab : undefined;
  };
  /** Replace the active file tab with the same file in `to`. */
  const switchTo = (from: string, to: string): void => {
    const tab = switchable({ '$/surface/name': 'main', '$/tab/key': scena.store.get<string>('$/tab/key') }, from, to);
    if (tab === undefined) return;
    scena.surfaces.close(fileTabKey(from, tab.host, tab.uri));
    void scena.commands.execute('ahp.openFile', { host: tab.host, uri: tab.uri, viewer: to });
  };
  return combineDisposables(
    scena.components.register({
      component: TEXT_VIEWER,
      category: 'page',
      props: { icon: EMOJIcon.file },
      renderer: { kind: 'react', load: () => import('./FilePage.js') },
      opens: { resourceKinds: [FILE_KIND], title: { t: 'files/viewers/text' }, icon: EMOJIcon.file, priority: 10 },
    }),
    scena.components.register({
      component: MARKDOWN_VIEWER,
      category: 'page',
      props: { icon: EMOJIcon.markdown },
      renderer: { kind: 'react', load: () => import('./MarkdownPage.js') },
      opens: { resourceKinds: [FILE_KIND], title: { t: 'files/viewers/markdown' }, icon: EMOJIcon.markdown, priority: 20, selector: '$/resource/ext == "md" || $/resource/ext == "markdown"' },
    }),
    scena.components.register({
      component: 'ImagePage',
      category: 'page',
      props: { icon: EMOJIcon.image },
      renderer: { kind: 'react', load: () => import('./ImagePage.js') },
      opens: { resourceKinds: [FILE_KIND], title: { t: 'files/viewers/image' }, icon: EMOJIcon.image, priority: 20, selector: selectorOf(IMAGES) },
    }),
    scena.components.register({
      component: 'VideoPage',
      category: 'page',
      props: { icon: EMOJIcon.video },
      renderer: { kind: 'react', load: () => import('./VideoPage.js') },
      opens: { resourceKinds: [FILE_KIND], title: { t: 'files/viewers/video' }, icon: EMOJIcon.video, priority: 20, selector: selectorOf(VIDEOS) },
    }),
    scena.components.register({
      component: 'AudioPage',
      category: 'page',
      props: { icon: EMOJIcon.audio },
      renderer: { kind: 'react', load: () => import('./AudioPage.js') },
      opens: { resourceKinds: [FILE_KIND], title: { t: 'files/viewers/audio' }, icon: EMOJIcon.audio, priority: 20, selector: selectorOf(AUDIO) },
    }),
    // A new file, not yet on the host.
    scena.components.register({
      component: UNTITLED_PAGE,
      category: 'page',
      props: { icon: EMOJIcon.file },
      renderer: { kind: 'react', load: () => import('./UntitledPage.js') },
    }),
    scena.commands.register({
      id: 'ahp.newFile',
      title: () => translate('files/commands/newFile'),
      keywords: [english('files/commands/newFile'), 'untitled'],
      icon: EMOJIcon.file,
      category: 'Files',
      slots: [PALETTE_SLOT],
      run: () => openUntitled(scena),
    }),
    forgetClosedUntitled(scena),
    openUntitledOnStrip(scena),
    scena.components.register({
      component: 'DiffPage',
      category: 'page',
      props: { icon: EMOJIcon.diff },
      renderer: { kind: 'react', load: () => import('./DiffPage.js') },
    }),
    scena.commands.register({
      id: 'ahp.openFile',
      title: () => translate('files/commands/openFile'),
      run: (ctx, args) => {
        const target = args as OpenFileArgs | undefined;
        if (target?.uri === undefined) return;
        const viewers = viewersOf(scena, target.uri);
        const named = target.line === undefined || target.line === null ? null : TEXT_VIEWER;
        const viewer = viewers.find((one) => one.component === (target.viewer ?? named)) ?? viewers[0];
        const component = viewer?.component ?? TEXT_VIEWER;
        const host = target.host ?? windowHost();
        recordRecentFile({ host, uri: target.uri });
        ctx.surfaces.open({
          surface: 'main',
          key: fileTabKey(component, host, target.uri),
          resource: { component, host, uri: target.uri, line: target.line ?? null, end: target.end ?? null },
          props: { title: nameOf(target.uri) },
        });
      },
    }),
    // A Markdown file's tab switches between the text and the drawn page.
    scena.commands.register({
      id: 'ahp.showFileText',
      title: () => translate('files/commands/showText'),
      icon: EMOJIcon.file,
      slots: [STRIP_SLOT],
      when: (ctx) => switchable(ctx, MARKDOWN_VIEWER, TEXT_VIEWER) !== undefined,
      run: () => switchTo(MARKDOWN_VIEWER, TEXT_VIEWER),
    }),
    scena.commands.register({
      id: 'ahp.showFileMarkdown',
      title: () => translate('files/commands/showMarkdown'),
      icon: EMOJIcon.markdown,
      slots: [STRIP_SLOT],
      when: (ctx) => switchable(ctx, TEXT_VIEWER, MARKDOWN_VIEWER) !== undefined,
      run: () => switchTo(TEXT_VIEWER, MARKDOWN_VIEWER),
    }),
    // A file tab's menu offers the file's other viewers.
    scena.mountMenus.register('tab:context', (mount) => {
      const node = mount.component as { component?: unknown; host?: unknown; uri?: unknown };
      if (typeof node.uri !== 'string' || typeof node.component !== 'string' || typeof node.host !== 'string') return [];
      if (!viewersOf(scena, node.uri).some((viewer) => viewer.component === node.component)) return [];
      return openAsItems(scena, node.host, node.uri, node.component);
    }),
    scena.commands.register({
      id: 'ahp.openDiff',
      title: () => translate('files/commands/openDiff'),
      run: (ctx, args) => {
        const target = args as OpenDiffArgs | undefined;
        if (target?.file === undefined) return;
        const host = target.host ?? windowHost();
        ctx.surfaces.open({
          surface: 'main',
          key: `diff:${host}:${target.file}:${target.after ?? target.before ?? ''}`,
          resource: {
            component: 'DiffPage',
            host,
            file: target.file,
            ...(target.before === undefined ? {} : { before: target.before }),
            ...(target.after === undefined ? {} : { after: target.after }),
            ...(target.changeset === undefined ? {} : { changeset: target.changeset, change: target.change ?? null, review: target.review === true }),
          },
          props: { title: nameOf(target.file) },
        });
      },
    }),
  );
}
