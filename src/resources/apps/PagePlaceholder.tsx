import type { ReactElement } from 'react';
import { PageAlert } from '../../ui/display/PageAlert.js';
import { UNAVAILABLE_WORDS } from './apps.js';

/** What a view opened in the main area shows when it has nothing to draw: a served `ui://` page, until ahpw draws them, or a resource it cannot reach. */
export default function AppPagePlaceholder({ title, message, page }: { title?: string; message?: string; page?: string }): ReactElement {
  const said = message ?? `${UNAVAILABLE_WORDS.unsupported}${page === undefined ? '' : ` (${page})`}`;
  return <PageAlert tone="info" title={title ?? 'Page'} message={said} />;
}
