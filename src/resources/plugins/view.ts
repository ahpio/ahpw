import { a2uiV010Converter } from '@softov/scena/core';
import type { ComponentNode } from '@softov/scena/types';
import type { PluginView, PluginViewComponent } from '../../bridges/plugins.js';

/**
 * The kinds a view may use, as ahpd checks them; any other kind is not drawn.
 * `Progress`, `DateTime` and `KeyValue` are this app's, registered with the
 * plugins resource, and `Image` is drawn by this app's `ViewImage`.
 */
export const VIEW_KINDS: ReadonlySet<string> = new Set(['Text', 'Link', 'Button', 'Card', 'Row', 'Column', 'List', 'Divider', 'Icon', 'Progress', 'DateTime', 'KeyValue', 'Image']);

/** A `data:` URL an `Image` may draw, as ahpd checks it: a PNG, JPEG, GIF or WebP in base64, never an SVG. */
const IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** Schemes a resource URI may not have: a web or data URL is checked as one, and these the page could open itself. */
const NOT_RESOURCE: ReadonlySet<string> = new Set(['http', 'https', 'data', 'file', 'javascript', 'vbscript', 'blob']);

/** A resource URI's scheme and the rest after `://`. */
const RESOURCE_URI = /^([a-z][a-z0-9+.-]*):\/\/./i;

/**
 * Whether a URL is a resource URI an `Image` reads through the host, such as
 * `instagram-picture://<id>/<hash>.jpg`. Its scheme is a plain one, and not a
 * web, data, file, script or blob one.
 */
export function isResourceImageUri(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const scheme = RESOURCE_URI.exec(value)?.[1];
  return scheme !== undefined && !NOT_RESOURCE.has(scheme.toLowerCase());
}

/**
 * Whether an `Image` may draw this URL, as ahpd checks a literal one: an
 * absolute http(s) URL with a host, a raster `data:` URL in base64, or a
 * resource URI the page reads through the host. A bound URL reaches the host
 * unchecked, so the app checks it again before it draws it.
 */
export function isImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (IMAGE_DATA_URL.test(value)) return true;
  if (isResourceImageUri(value)) return true;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.host !== '';
  }
  catch {
    return false;
  }
}

/** The ids a component names below it: its child, its children, or the one a list repeats. */
function below(one: PluginViewComponent): string[] {
  const children = one.children === undefined ? [] : Array.isArray(one.children) ? one.children : [one.children.componentId];
  return [...(one.child === undefined ? [] : [one.child]), ...children];
}

/** Whether a component names itself, directly or through the ones below it. */
function hasCycle(view: PluginView): boolean {
  const done = new Set<string>();
  const visit = (id: string, path: Set<string>): boolean => {
    if (path.has(id)) return true;
    if (done.has(id)) return false;
    const one = view.components[id];
    if (one === undefined) return false;
    path.add(id);
    const cut = below(one).some((next) => visit(next, path));
    path.delete(id);
    done.add(id);
    return cut;
  };
  return visit(view.root, new Set());
}

/**
 * A component as scena's draws it. A Button's A2UI `action` becomes the
 * `onClick` that scena turns into a `scena:action:event`, and its `child` the
 * label it holds. An Image becomes this app's `ViewImage` with only the props
 * ahpd names, its `url`, `variant` and `label`, so a view cannot style the page,
 * and the `host` the view came from, which reads a resource URI.
 */
function asScena(one: PluginViewComponent, host: string | undefined): PluginViewComponent {
  if (one.component === 'Image') {
    const { id, url, variant, label } = one;
    return { id, component: 'ViewImage', url, ...(variant === undefined ? {} : { variant }), ...(label === undefined ? {} : { label }), ...(host === undefined ? {} : { host }) };
  }
  if (one.component !== 'Button') return one;
  const { action, child, ...rest } = one;
  return {
    ...rest,
    ...(action === undefined ? {} : { onClick: action }),
    ...(child === undefined ? {} : { children: [child] }),
  };
}

/**
 * A view as a node scena draws, or null when it has no root or names itself.
 * A component of a kind outside `VIEW_KINDS` is left out, so the host cannot
 * mount one of ahpw's own pages; scena draws its place as a missing component.
 * `host` is the host the view came from, where its Images read a resource URI.
 */
export function viewNode(view: PluginView, surfaceId: string, host?: string): ComponentNode | null {
  if (view.components[view.root] === undefined || hasCycle(view)) return null;
  const components = Object.fromEntries(Object.entries(view.components)
    .filter(([, one]) => VIEW_KINDS.has(one.component))
    .map(([id, one]) => [id, asScena(one, host)]));
  return a2uiV010Converter.translate({ schema: 'a2ui/v0.10', surfaceId, payload: { root: view.root, components } });
}

/**
 * Where scena keeps a view's data model, as its surface bridge keeps a
 * surface's: `$/surfaces/<key>/data`, with the mount key as one segment.
 */
export function viewDataPath(key: string): `$/${string}` {
  return `$/surfaces/${key.replace(/~/g, '~0').replace(/\//g, '~1')}/data`;
}

/** The methods the view's Buttons call, the only ones a click may send. */
export function viewMethods(view: PluginView): ReadonlySet<string> {
  return new Set(Object.values(view.components).flatMap((one) => (
    one.component === 'Button' && one.action !== undefined ? [one.action.event.name] : [])));
}
