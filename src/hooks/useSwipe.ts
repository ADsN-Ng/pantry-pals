import { useRef, useState, type PointerEvent } from 'react';

const INTERACTIVE = 'button, a, input, select, textarea, label';
const LOCK_DISTANCE = 10;
const MAX_OFFSET = 160;

/**
 * Horizontal swipe on a row. Vertical drags are left to the browser so the
 * page still scrolls, and drags that start on a control are ignored so
 * buttons keep working.
 */
export function useSwipe({
  onSwipeLeft,
  onSwipeRight,
  threshold = 80,
}: {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
}) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const locked = useRef(false);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    start.current = null;
    locked.current = false;
    setDragging(false);
    setOffset(0);
  };

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      if ((event.target as HTMLElement).closest(INTERACTIVE)) return;
      start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      locked.current = false;
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const origin = start.current;
      if (!origin || origin.id !== event.pointerId) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (!locked.current) {
        if (Math.abs(dy) > LOCK_DISTANCE && Math.abs(dy) > Math.abs(dx)) {
          start.current = null;
          return;
        }
        if (Math.abs(dx) < LOCK_DISTANCE) return;
        locked.current = true;
        setDragging(true);
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      const limited = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, dx));
      if (limited > 0 && !onSwipeRight) return;
      if (limited < 0 && !onSwipeLeft) return;
      setOffset(limited);
    },
    onPointerUp() {
      if (locked.current) {
        if (offset >= threshold) onSwipeRight?.();
        else if (offset <= -threshold) onSwipeLeft?.();
      }
      reset();
    },
    onPointerCancel() {
      reset();
    },
  };

  return { handlers, offset, dragging, armed: Math.abs(offset) >= threshold };
}
