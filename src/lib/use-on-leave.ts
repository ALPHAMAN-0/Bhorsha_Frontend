'use client';

import { useCallback, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

/**
 * Runs when the page is left. Next keeps the last pages with everything in them, so somebody who comes
 * back would find the old answer there, or a button that still spins. What must not be there on the way
 * back is put away here. What was only typed can stay.
 */
export function useOnLeave(putAway: () => void): void {
  const leave = useEffectEvent(putAway);
  useLayoutEffect(() => () => leave(), []);
}

/** For a form with many parts: give it this key, and call `done` once it was sent. When the page is left after that, the form starts empty again. */
export function useStartAgain(): { key: number; done: () => void } {
  const [key, setKey] = useState(0);
  const isDone = useRef(false);
  useOnLeave(() => {
    if (isDone.current) setKey((now) => now + 1);
    isDone.current = false;
  });
  const done = useCallback(() => {
    isDone.current = true;
  }, []);
  return { key, done };
}
