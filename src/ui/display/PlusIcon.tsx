import type { ReactElement } from 'react';

/** The thin `+` drawn in a small round button, such as a composer's add button. */
export function PlusIcon(): ReactElement {
  return (
    <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
