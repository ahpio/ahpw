import { useEffect } from 'react';
import { useScena } from '@softov/scena/react';
import type { CloseAsk } from '@softov/scena/types';
import { answerClose } from './question.js';

/**
 * ahpw's close question, in place of scena's (`DefaultShell`'s
 * `closeConfirm`). It draws nothing itself: each close scena asks goes to
 * ahpw's dialog, one at a time, as scena hands them out.
 */
export function CloseQuestion(): null {
  const scena = useScena();
  useEffect(() => {
    /** The close being asked now, so a repeat of the same ask is not asked twice. */
    let asking: string | null = null;
    const follow = (asked: CloseAsk | null): void => {
      if (asked === null || asked.key === asking) return;
      asking = asked.key;
      void answerClose(scena, asked).finally(() => { if (asking === asked.key) asking = null; });
    };
    follow(scena.surfaces.closeAsked());
    const sub = scena.events.on('scena:mount:close-asked', (asked) => follow(asked as CloseAsk | null));
    return () => sub.dispose();
  }, [scena]);
  return null;
}
