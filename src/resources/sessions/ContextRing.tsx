import type { ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { Button, Donut } from '../../ui/index.js';
import { ringColor } from './footer.js';

/**
 * How full the context window is, as a ring that fills from the top. Its
 * tooltip is the count, as `24k / 600k`, and a click opens the session's
 * Usage view when there is one.
 */
export function ContextRing({ fraction, text, onOpen }: { fraction: number; text: string; onOpen?: () => void }): ReactElement {
  const { t } = useI18n();
  // Without a way to open the usage it is the ring alone, so it may stand in a
  // line that is itself a button, such as the one under a session's title.
  const donut = <Donut size={16} thickness={3} slices={[{ value: fraction, color: ringColor(fraction) }, { value: 1 - fraction, color: 'transparent' }]} />;
  return (
    <span aria-label={t('sessions/usage/ring', { text, percent: Math.round(fraction * 100) })} role="img" title={text}>
      {onOpen === undefined ? donut : (
        <Button variant="ghost" size="sm" title={text} onClick={onOpen}>{donut}</Button>
      )}
    </span>
  );
}
