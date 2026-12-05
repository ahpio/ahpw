import type { SurfaceName } from '@softov/scena/types';

/**
 * The places each kind of view may go to, by a drag or a move, as Softov's
 * table of 2026-12-05 sets. scena reads them from `policy.places`: a view in a
 * container is in the place that hosts the container, and a window counts as
 * `main`.
 */

/** The lists, such as Sessions, the Explorer's panes, Agents and a plugin's sections: never `main`. */
export const LIST_PLACES: SurfaceName[] = ['sidebar:left', 'sidebar:right', 'panel:bottom'];

/** A session's views, such as Session Info, Files, Tools, Changes and the Browser: anywhere. */
export const ANYWHERE: SurfaceName[] = ['main', 'sidebar:left', 'sidebar:right', 'panel:bottom'];

/** A page, such as a session, the New session page or a canvas: where it opens today. */
export const PAGE_PLACES: SurfaceName[] = ['main', 'sidebar:right'];

/** Host settings, which its own setting can also open in the panel. */
export const SETTINGS_PLACES: SurfaceName[] = ['main', 'sidebar:right', 'panel:bottom'];

/** A terminal and the log. */
export const PANEL_PLACES: SurfaceName[] = ['panel:bottom', 'main'];
