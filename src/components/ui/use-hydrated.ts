import { useSyncExternalStore } from 'react';

const never = () => () => {};

/**
 * False on the server and while React takes over its HTML, true from then on. The parts of a page
 * hydrate one after the other, so a late one can find data in the browser that an earlier one has
 * loaded. The server did not have it: to match its HTML, such a part must start as if loading.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
