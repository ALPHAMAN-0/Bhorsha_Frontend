'use client';

import { useCallback, useEffect, useState } from 'react';
import { currentPosition } from './geo';

/** What the browser says about sharing the location. `unknown` where it does not tell. */
export type LocationPermission = PermissionState | 'unknown';

/** Whether this site may read the location, and `ask`, which makes the browser ask. */
export function useLocationPermission(): { permission: LocationPermission; ask: () => Promise<void> } {
  const [permission, setPermission] = useState<LocationPermission>('unknown');

  useEffect(() => {
    let status: PermissionStatus | undefined;
    let isGone = false;
    const read = () => status && setPermission(status.state);
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((found) => {
        if (isGone) return;
        status = found;
        read();
        status.addEventListener('change', read);
      })
      .catch(() => undefined);
    return () => {
      isGone = true;
      status?.removeEventListener('change', read);
    };
  }, []);

  const ask = useCallback(async () => {
    if (await currentPosition()) setPermission('granted');
  }, []);

  return { permission, ask };
}
