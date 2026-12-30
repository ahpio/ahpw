import type { BindingPath } from '@softov/scena/types';

/**
 * The row selected in the explorer, as `ExplorerSelection`; null while none is.
 * In the store, so the palette's `@` reads where the person is in the tree.
 */
export const EXPLORER_SELECTED = '$/ahp/folders/selected' as BindingPath;

/** The selected row: its key in the tree, and the file or folder it stands for. */
export interface ExplorerSelection {
  host: string;
  key: string;
  uri: string;
  directory: boolean;
}

/** The folder a selection names: the folder itself, or the folder that holds the file. */
export function selectedFolder(selection: ExplorerSelection): string {
  if (selection.directory) return selection.uri;
  const cut = selection.uri.replace(/\/+$/, '').lastIndexOf('/');
  return cut <= 'file://'.length ? selection.uri : selection.uri.slice(0, cut);
}
