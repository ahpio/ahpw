import { combineDisposables, getLocale, listLocaleInfo, setLocale, translate } from '@softov/scena';
import type { BindingPath, Disposable, HostCtx, ListSpec, PickerAction, Scena, SurfaceName } from '@softov/scena/types';
import { THEME_ID_PATH, listThemes } from '@softov/scena/styles';
import { english } from '../i18n/locales.js';
import { PALETTE_SLOT, openPalette } from './CommandPalette.js';
import { holderOf } from './containers.js';
import { containerKey, hostOf } from '@softov/scena/ui';
import { EMOJIcon } from '../resources/emojis.js';

function toggle(scena: Scena, surface: SurfaceName): void {
  const current = scena.layout.get().surfaces[surface];
  scena.layout.setSurface(surface, { ...current, visible: !(current?.visible ?? true) });
}

function hide(scena: Scena, surface: SurfaceName): void {
  scena.layout.setSurface(surface, { ...scena.layout.get().surfaces[surface], visible: false });
}

/** The menus of a sidebar pane, of its stack, and of the activity bar: each names its surface in `$/surface/name`. */
const MENU_SLOTS = ['pane:context', 'surface:context', 'rail:context'];

/** Where the open menu was opened. A function `when` reads the store: a slot query passes it no context. */
const menuSurface = (scena: Scena): unknown => scena.store.get('$/surface/name' as BindingPath);


/** Opens `list` as a sub-list when run from the palette, else opens the palette on it. */
function subList(scena: Scena, host: HostCtx | undefined, list: ListSpec): void {
  if (host !== undefined) host.pushList(list);
  else openPalette(scena, list);
}

/** Every registered language, the chosen one ticked. */
/** The shortcuts of the two the gear's App group and the layout menu share. */
export const THEME_KEYS = 'ctrl+k t';
export const LANGUAGE_KEYS = 'ctrl+k l';

export function localeList(): ListSpec {
  const current = getLocale();
  return {
    title: translate('shell/commands/selectLocale'),
    items: listLocaleInfo().map((info): PickerAction => ({
      title: info.name ?? info.locale,
      description: info.locale,
      active: info.locale === current,
      onSelect: (host) => {
        setLocale(info.locale);
        host.closeMenu();
      },
    })),
  };
}

/** Every registered theme, the chosen one ticked; light or dark stays the title bar's toggle. */
export function themeList(scena: Scena): ListSpec {
  const current = scena.store.get<string>(THEME_ID_PATH) ?? 'default';
  return {
    title: translate('shell/commands/selectTheme'),
    items: listThemes().map((theme): PickerAction => ({
      title: theme.label,
      active: theme.id === current,
      onSelect: (host) => {
        scena.store.set(THEME_ID_PATH, theme.id);
        host.closeMenu();
      },
    })),
  };
}

// Ported from web-next's shell/commands.ts: the palette itself, the layout of
// the window, the main area's layout and the language. Titles are functions so
// the palette shows them in the chosen language.
export function registerShellCommands(scena: Scena): Disposable {
  return combineDisposables(
    scena.commands.register({
      id: 'sidebar.activate',
      title: () => translate('shell/commands/activateSection'),
      keywords: [english('shell/commands/activateSection')],
      run: (ctx, args) => {
        const asked = (args as { section?: string } | undefined)?.section;
        if (!asked) return;
        // A section whose views a person moved shows where they are now.
        const section = holderOf(ctx.scena, asked);
        // A container moved to the right sidebar or the panel shows there, as its tab.
        // A view of the right sidebar is there by its default place, with no move kept.
        const host = hostOf(ctx.scena, section);
        if (host !== undefined) {
          ctx.scena.layout.setSurface(host, { ...ctx.scena.layout.get().surfaces[host], visible: true, activeContainerKey: containerKey(section) });
          ctx.scena.surfaces.focus(containerKey(section));
          return;
        }
        const current = ctx.scena.layout.get().surfaces['sidebar:left'];
        // An activity item passes `toggle`: its section, already showing, closes the sidebar, as in VS Code;
        // on a narrow window it is the way back to the page. Anything else asking to show a section shows it.
        const toggle = (args as { toggle?: boolean } | undefined)?.toggle === true;
        const showing = current?.visible !== false && current?.section === section;
        ctx.scena.layout.setSurface('sidebar:left', { ...current, section, visible: !(toggle && showing) });
      },
    }),
    scena.commands.register({
      id: 'ahp.palette',
      title: () => translate('shell/commands/palette'),
      keywords: [english('shell/commands/palette')],
      keys: 'ctrl+p',
      run: (ctx) => openPalette(ctx.scena, undefined, 'files'),
    }),
    scena.commands.register({
      id: 'workbench.showCommands',
      title: () => translate('shell/commands/showCommands'),
      keywords: [english('shell/commands/showCommands')],
      keys: 'ctrl+shift+p',
      run: (ctx) => openPalette(ctx.scena, undefined, 'commands'),
    }),
    scena.commands.register({
      id: 'ahp.searchStart',
      title: () => translate('shell/commands/searchStart'),
      keywords: [english('shell/commands/searchStart')],
      run: (ctx) => openPalette(ctx.scena, undefined, 'start'),
    }),

    scena.commands.register({
      id: 'sidebar.toggleLeft',
      title: () => translate('shell/commands/toggleLeft'),
      keywords: [english('shell/commands/toggleLeft')],
      icon: EMOJIcon.panelLeft,
      category: 'View',
      slots: [PALETTE_SLOT],
      keys: 'ctrl+b',
      run: (ctx) => toggle(ctx.scena, 'sidebar:left'),
    }),
    scena.commands.register({
      id: 'sidebar.toggleRight',
      title: () => translate('shell/commands/toggleRight'),
      keywords: [english('shell/commands/toggleRight')],
      icon: EMOJIcon.panelRight,
      category: 'View',
      slots: [PALETTE_SLOT],
      keys: 'ctrl+alt+b',
      run: (ctx) => toggle(ctx.scena, 'sidebar:right'),
    }),
    scena.commands.register({
      id: 'view.toggleActivityBar',
      title: () => translate('shell/commands/toggleActivityBar'),
      keywords: [english('shell/commands/toggleActivityBar')],
      icon: '☰',
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => toggle(ctx.scena, 'activitybar'),
    }),
    // A menu opened on a shown surface only hides it, as VS Code's "Hide Primary Side Bar" does.
    scena.commands.register({
      id: 'sidebar.hideLeft',
      title: () => translate('shell/commands/hideLeft'),
      keywords: [english('shell/commands/hideLeft')],
      category: 'View',
      slots: MENU_SLOTS,
      when: () => {
        const left = scena.layout.get().surfaces['sidebar:left'];
        // A pane's or a strip's menu names the container it is in; the left sidebar shows one at a time.
        const named = menuSurface(scena);
        const onLeft = typeof named === 'string' && (named === 'sidebar:left' || named === 'activitybar' || named === left?.section);
        return onLeft && left?.visible !== false;
      },
      run: (ctx) => {
        hide(ctx.scena, 'sidebar:left');
        ctx.host?.closeMenu();
      },
    }),
    // The strips of the right sidebar and the panel hide their own place.
    scena.commands.register({
      id: 'sidebar.hideRight',
      title: () => translate('shell/commands/hideRight'),
      keywords: [english('shell/commands/hideRight')],
      category: 'View',
      slots: ['tab-group:context'],
      when: () => menuSurface(scena) === 'sidebar:right',
      run: (ctx) => {
        hide(ctx.scena, 'sidebar:right');
        ctx.host?.closeMenu();
      },
    }),
    scena.commands.register({
      id: 'panel.hideFromMenu',
      title: () => translate('shell/commands/hidePanel'),
      keywords: [english('shell/commands/hidePanel')],
      category: 'View',
      slots: ['tab-group:context'],
      when: () => menuSurface(scena) === 'panel:bottom',
      run: (ctx) => {
        hide(ctx.scena, 'panel:bottom');
        ctx.host?.closeMenu();
      },
    }),
    scena.commands.register({
      id: 'view.hideActivityBar',
      title: () => translate('shell/commands/hideActivityBar'),
      keywords: [english('shell/commands/hideActivityBar')],
      category: 'View',
      slots: ['rail:context'],
      when: () => menuSurface(scena) === 'activitybar',
      run: (ctx) => {
        hide(ctx.scena, 'activitybar');
        ctx.host?.closeMenu();
      },
    }),
    scena.commands.register({
      id: 'view.toggleStatusBar',
      title: () => translate('shell/commands/toggleStatusBar'),
      keywords: [english('shell/commands/toggleStatusBar')],
      icon: '▂',
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => toggle(ctx.scena, 'statusbar'),
    }),
    scena.commands.register({
      id: 'view.toggleTitleBar',
      title: () => translate('shell/commands/toggleTitleBar'),
      keywords: [english('shell/commands/toggleTitleBar')],
      icon: '▔',
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => toggle(ctx.scena, 'titlebar'),
    }),

    // The language, as a sub-list of every registered locale.
    scena.commands.register({
      id: 'workbench.selectLocale',
      title: () => translate('shell/commands/selectLocale'),
      keywords: [english('shell/commands/selectLocale'), 'language', 'locale'],
      icon: EMOJIcon.language,
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => subList(ctx.scena, ctx.host, localeList()),
    }),
    // The theme, as a sub-list of every registered one.
    scena.commands.register({
      id: 'workbench.selectTheme',
      title: () => translate('shell/commands/selectTheme'),
      keywords: [english('shell/commands/selectTheme'), 'theme', 'color'],
      icon: EMOJIcon.theme,
      category: 'View',
      slots: [PALETTE_SLOT],
      run: (ctx) => subList(ctx.scena, ctx.host, themeList(ctx.scena)),
    }),
  );
}
