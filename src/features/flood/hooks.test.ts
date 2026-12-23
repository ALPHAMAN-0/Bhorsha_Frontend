import { describe, expect, it } from 'vitest';
import { toMapAreas } from './hooks';
import type { ActiveZone, FloodReport } from './types';

const zone: ActiveZone = {
  id: 1,
  kind: 'DIRECTIVE',
  vehicle_types: ['BIKE', 'CNG'],
  area: { kind: 'polygon', points: [{ lat: 1, lng: 2 }, { lat: 3, lng: 4 }, { lat: 5, lng: 6 }] },
  starts_at: '2026-12-24T00:00:00Z',
  ends_at: '2026-12-24T12:00:00Z',
  reason: 'Police directive: VIP movement',
};
const flood: FloodReport = {
  id: 7, lat: 23.7, lng: 90.4, note: 'Green Road', confirmed: false, confirmations: 1, confirmations_needed: 3, denials: 0,
  trusted_reporter: false, mine: false, my_vote: null, voting_open: true, distance_m: 120,
  created_at: '2026-12-24T09:00:00Z', expires_at: '2026-12-24T12:00:00Z',
};

describe('toMapAreas', () => {
  it('draws a zone in its own shape and says what it bans and until when', () => {
    const [area] = toMapAreas([zone], []);
    expect(area).toMatchObject({ key: 'zone-1', tone: 'ban', points: [{ lat: 1 }, { lat: 3 }, { lat: 5 }] });
    expect(area.label).toBe('Police directive: VIP movement (no BIKE, CNG until 24 Dec 2026, 18:00)');
    expect(toMapAreas([{ ...zone, kind: 'DEEP_WATER', area: { kind: 'circle', center: { lat: 1, lng: 2 }, radiusM: 300 } }], [])[0]).toMatchObject({
      tone: 'water', center: { lat: 1, lng: 2 }, radiusM: 300,
    });
  });

  it('marks a report that is not confirmed yet', () => {
    expect(toMapAreas([], [flood])[0]).toMatchObject({ label: 'Deep water: Green Road (not confirmed yet)', unconfirmed: true });
    expect(toMapAreas([], [{ ...flood, note: null, confirmed: true }])[0]).toMatchObject({ label: 'Deep water (confirmed)', unconfirmed: false });
  });
});
