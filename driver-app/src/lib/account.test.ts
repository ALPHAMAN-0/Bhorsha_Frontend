import { describe, expect, it } from 'vitest';
import { vehiclesLine, verificationBadge } from './account';
import type { Vehicle } from './types';

const vehicle = (more: Partial<Vehicle> = {}): Vehicle => ({
  id: 1,
  type: 'CAR',
  regNo: 'DHAKA METRO-GA 11-2345',
  seats: 3,
  ...more,
});

describe('the account page', () => {
  it('names the vehicle, and says when there are more or none', () => {
    expect(vehiclesLine([vehicle()])).toBe('Car · DHAKA METRO-GA 11-2345');
    expect(vehiclesLine([vehicle(), vehicle({ id: 2 })])).toMatch(
      / and 1 more$/,
    );
    expect(vehiclesLine([])).toMatch(/^None yet/);
  });

  it('calls a driver verified only once they are', () => {
    expect(verificationBadge('VERIFIED').label).toBe('Verified');
    expect(verificationBadge('PENDING').label).toBe('Being checked');
    expect(verificationBadge('REJECTED').label).toBe('Not verified');
  });
});
