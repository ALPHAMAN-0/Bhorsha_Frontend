import { describe, expect, it } from 'vitest';
import { parseRideFilters, ridersPay, rideFiltersToSearch } from '../filters';
import { makeRide, makeSeat } from './make-ride';

const params = (query: string) => new URLSearchParams(query);

describe('the ride list of the office', () => {
  it('reads the address and writes the same one back', () => {
    const filters = parseRideFilters(params('status=IN_PROGRESS&page=3'));
    expect(filters).toEqual({ page: 3, limit: 20, status: 'IN_PROGRESS' });
    expect(rideFiltersToSearch(filters)).toBe('?status=IN_PROGRESS&page=3');
  });

  it('ignores what the API would refuse', () => {
    expect(parseRideFilters(params('status=LIVE&page=-1'))).toEqual({ page: 1, limit: 20, status: undefined });
    expect(rideFiltersToSearch(parseRideFilters(params('')))).toBe('');
  });

  it('adds up the fares of the riders who ride', () => {
    const seats = [
      makeSeat({ fare_bdt: 100.1 }),
      makeSeat({ id: 13, rider_id: 4, fare_bdt: 50.2 }),
      makeSeat({ id: 14, rider_id: 11, status: 'CANCELLED', fare_bdt: 70 }),
      makeSeat({ id: 15, rider_id: 12, status: 'NO_SHOW', fare_bdt: 70 }),
    ];
    expect(ridersPay(makeRide({ passengers: seats }))).toBe(150.3);
    expect(ridersPay(makeRide({ status: 'CANCELLED', seat: { status: 'CANCELLED' } }))).toBeNull();
  });
});
