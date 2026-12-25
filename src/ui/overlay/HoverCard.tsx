import { useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Popup } from '@softov/scena/ui';
import './hover-card.css';

/** How long the pointer rests on something before its card opens, and how long the card waits after the pointer leaves. */
export const HOVER_OPEN_MS = 400;
export const HOVER_CLOSE_MS = 200;
/** The space between what is hovered and its card. */
const HOVER_GAP = 6;

/** Where a card opens: `at` the point given, or `above` it, clear of what is hovered. */
export type HoverPlace = 'at' | 'above';

/**
 * The timers a hover card is opened and closed on: it opens only once the
 * pointer has rested, and closes a moment after it leaves, so the pointer can
 * cross the gap into the card. `hold` keeps a card open while the pointer is
 * in it, and `close` shuts one at once, as a click does.
 */
export function useHoverCard<Point>(): {
  at: Point | undefined;
  show: (point: () => Point | undefined) => void;
  hide: () => void;
  hold: () => void;
  close: () => void;
} {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [at, setAt] = useState<Point | undefined>(undefined);
  const later = (run: () => void, ms: number): void => {
    clearTimeout(timer.current);
    timer.current = setTimeout(run, ms);
  };
  return {
    at,
    show: (point) => later(() => setAt(point()), HOVER_OPEN_MS),
    hide: () => later(() => setAt(undefined), HOVER_CLOSE_MS),
    hold: () => clearTimeout(timer.current),
    close: () => { clearTimeout(timer.current); setAt(undefined); },
  };
}

/**
 * A card that a hover opens, in a popup at `x`, `y`, framed as a card: the
 * popup itself draws nothing, the way a menu draws its own frame. `above`
 * moves it up by
 * its own height once it has one, so it clears what is hovered; the pointer
 * entering or leaving the card is handed back, since a card is kept open
 * while the pointer is in it.
 */
export function HoverCard({ x, y, place = 'at', className, onEnter, onLeave, onClose, children }: {
  x: number;
  y: number;
  place?: HoverPlace;
  className?: string;
  onEnter: () => void;
  onLeave: () => void;
  onClose: () => void;
  children: ReactNode;
}): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  // The popup's own height, its padding and border with it, which is what has to clear what is hovered.
  useLayoutEffect(() => {
    if (place !== 'above') return;
    const popup = box.current?.closest<HTMLElement>('.oo-popup') ?? box.current;
    setHeight(popup?.offsetHeight ?? 0);
  }, [place, children]);
  return (
    <Popup
      x={x}
      y={place === 'above' ? Math.max(0, y - height - HOVER_GAP) : y}
      onClose={onClose}
      className={['web-hover-card', className].filter((one) => one !== undefined).join(' ')}
    >
      <div ref={box} onMouseEnter={onEnter} onMouseLeave={onLeave}>{children}</div>
    </Popup>
  );
}
