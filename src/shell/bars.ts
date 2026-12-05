import type { Disposable, Scena, SurfaceName } from '@softov/scena/types';
import { combineDisposables, translate } from '@softov/scena';
import { english } from '../i18n/locales.js';

/**
 * Each sidebar's bar, as VS Code's Activity Bar Position and "show labels".
 * The left sidebar's bar is the activity bar: vertical beside it, or a strip
 * at its top or bottom. The right sidebar's bar is its tab strip: at its top,
 * its bottom, or vertical along its outer edge. Either shows labels or icons.
 */

export type BarPosition = 'vertical' | 'top' | 'bottom';
type Side = 'left' | 'right';

const HOST: Record<Side, SurfaceName> = { left: 'sidebar:left', right: 'sidebar:right' };
/** Where each side keeps its labels: the activity bar's own state on the left. */
const LABELS: Record<Side, 'activitybar' | 'sidebar:right'> = { left: 'activitybar', right: 'sidebar:right' };
/** The menu each side's rows go in, and the surface that menu names. */
const MENU: Record<Side, { slot: string; surface: SurfaceName }> = {
  left: { slot: 'rail:context', surface: 'activitybar' },
  right: { slot: 'tab-group:context', surface: 'sidebar:right' },
};
const POSITIONS: Record<Side, readonly BarPosition[]> = { left: ['vertical', 'top', 'bottom'], right: ['top', 'bottom', 'vertical'] };
const USUAL: Record<Side, BarPosition> = { left: 'vertical', right: 'top' };

export function setBarPosition(scena: Scena, surface: SurfaceName, position: BarPosition): void {
  const current = scena.layout.get().surfaces[surface];
  scena.layout.setSurface(surface, { ...current, strip: { ...current?.strip, position } });
}

/** Whether a bar shows labels: off by default on the activity bar, on for the right sidebar's tabs. */
export function barLabels(scena: Scena, surface: 'activitybar' | 'sidebar:right'): boolean {
  const state = scena.layout.get().surfaces[surface];
  return surface === 'activitybar' ? state?.rail?.labels === true : state?.strip?.labels !== false;
}

export function setBarLabels(scena: Scena, surface: 'activitybar' | 'sidebar:right', labels: boolean): void {
  const current = scena.layout.get().surfaces[surface];
  if (surface === 'activitybar') scena.layout.setSurface(surface, { ...current, rail: { ...current?.rail, labels } });
  else scena.layout.setSurface(surface, { ...current, strip: { ...current?.strip, labels } });
}

const positionOf = (scena: Scena, side: Side): BarPosition => scena.layout.get().surfaces[HOST[side]]?.strip?.position ?? USUAL[side];
const menuOn = (scena: Scena, side: Side): boolean => scena.store.get('$/surface/name' as never) === MENU[side].surface;

/** The rows that move each bar and turn its labels, in that bar's own menu. */
export function registerBarCommands(scena: Scena): Disposable {
  const sides: Side[] = ['left', 'right'];
  return combineDisposables(...sides.flatMap((side) => [
    ...POSITIONS[side].map((position) => scena.commands.register({
      id: `view.bar.${side}.${position}`,
      title: () => translate(`shell/commands/bar/${side}/${position}`),
      keywords: [english(`shell/commands/bar/${side}/${position}`)],
      category: 'View',
      slots: [MENU[side].slot],
      when: () => menuOn(scena, side) && positionOf(scena, side) !== position,
      run: (ctx) => {
        setBarPosition(ctx.scena, HOST[side], position);
        ctx.host?.closeMenu();
      },
    })),
    scena.commands.register({
      id: `view.bar.${side}.labels`,
      title: () => translate(barLabels(scena, LABELS[side]) ? 'shell/commands/bar/hideLabels' : 'shell/commands/bar/showLabels'),
      keywords: [english('shell/commands/bar/showLabels')],
      category: 'View',
      slots: [MENU[side].slot],
      when: () => menuOn(scena, side),
      run: (ctx) => {
        setBarLabels(ctx.scena, LABELS[side], !barLabels(ctx.scena, LABELS[side]));
        ctx.host?.closeMenu();
      },
    }),
  ]));
}
