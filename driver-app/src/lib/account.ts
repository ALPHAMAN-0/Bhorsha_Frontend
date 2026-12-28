import { vehicleWords } from './rides';
import type { DriverProfile, Vehicle } from './types';

/** Whether Bhorsha has checked the driver, with the look of its badge. */
export function verificationBadge(
  verification: DriverProfile['verification'],
): { label: string; look: string } {
  switch (verification) {
    case 'VERIFIED':
      return { label: 'Verified', look: 'badge online' };
    case 'REJECTED':
      return { label: 'Not verified', look: 'badge bad' };
    case 'PENDING':
      return { label: 'Being checked', look: 'badge warn' };
  }
}

/** The driver's vehicle in a line: the first one, and how many more there are. */
export function vehiclesLine(vehicles: Vehicle[]): string {
  const [first, ...more] = vehicles;
  if (!first) {
    return 'None yet. Add the one you drive';
  }
  const line = `${vehicleWords(first.type)} · ${first.regNo}`;
  return more.length > 0 ? `${line} and ${more.length} more` : line;
}
