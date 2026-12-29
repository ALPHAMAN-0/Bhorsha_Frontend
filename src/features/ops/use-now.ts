import { useEffect, useState } from 'react';
import { useServerTime } from '@/lib/api/server-data';

/**
 * The time, read again every few seconds. It starts with the time at which the server read the data
 * (Prefetch), so both write the same words. Without that it is 0 until the page runs in the browser:
 * a prerender may not read the clock.
 */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(useServerTime() ?? 0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, everyMs);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [everyMs]);
  return now;
}
