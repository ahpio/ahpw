import type { Capability, ConnectorRow } from '../../bridges/connectors.js';
import type { PluginView } from '../../bridges/views.js';

/**
 * One view a connector's page shows above its capabilities: the surface it is
 * drawn on, the title and description of the `view` capability that declares
 * it, and the view the plugin sent. `title` is absent when no capability
 * declares the surface, and `view` is absent when the plugin has not sent one.
 */
export interface ViewRow {
  surface: string;
  title?: string;
  description?: string;
  view?: PluginView;
}

/**
 * The views of a connector, in the order its adapter declares them, then the
 * surfaces the plugin sent that no capability declares. Empty when the adapter
 * declares no view and the row holds none, so the page shows no section.
 */
export function viewRows(capabilities: readonly Capability[], views: ConnectorRow['views']): ViewRow[] {
  const sent = new Map(Object.entries(views ?? {}));
  const declared = capabilities.filter((one) => one.type === 'view');
  const named = new Set(declared.map((one) => one.name));
  const drawn = (surface: string): { view?: PluginView } => {
    const view = sent.get(surface);
    return view === undefined ? {} : { view };
  };
  return [
    ...declared.map((one) => ({ surface: one.name, title: one.title, description: one.description, ...drawn(one.name) })),
    ...[...sent.keys()].filter((surface) => !named.has(surface)).map((surface) => ({ surface, ...drawn(surface) })),
  ];
}
