import { useSyncExternalStore } from 'react';
import { useServerTime } from '@/lib/api/server-data';

const never = () => () => {};

/**
 * Whether to show what the browser holds. False on the server and while React takes over its HTML,
 * true from then on. The parts of a page hydrate one after the other, so a late one can find data in
 * the browser that an earlier one has loaded. The server did not have it: to match its HTML, such a
 * part must start as if loading. Where the server did read the data (Prefetch), it is always true.
 */
export function useHydrated(): boolean {
  const fromServer = useServerTime() !== null;
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return fromServer || hydrated;
}
