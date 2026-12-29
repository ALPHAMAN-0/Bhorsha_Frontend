import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { changeZoneForm, zoneForm } from './forms';
import type { ZoneRule } from './types';
import {
  addPoint,
  areaText,
  draftArea,
  EMPTY_DRAFT,
  floodFiltersToSearch,
  floodsQuery,
  floodState,
  parseFloodFilters,
  parseZoneFilters,
  readPoints,
  type ZoneDraft,
  zoneChanges,
  zoneEdit,
  zoneErrors,
  zoneFiltersToSearch,
  zoneInput,
  zonesQuery,
  zoneState,
} from './zones';

const now = Date.parse('2026-12-24T04:00:00Z'); // 10:00 in Dhaka
const draft = (patch: Partial<ZoneDraft> = {}): ZoneDraft => ({
  ...EMPTY_DRAFT,
  points: '23.7806, 90.4070',
  ends: '2026-12-24T13:00',
  reason: ' No motorcycles on Eid day ',
  ...patch,
});
const rule: ZoneRule = {
  id: 5,
  kind: 'DIRECTIVE',
  vehicle_types: ['BIKE', 'CNG'],
  center_lat: 23.78,
  center_lng: 90.4,
  radius_m: 1500,
  polygon: null,
  starts_at: '2026-12-24T03:00:00.000Z',
  ends_at: '2026-12-24T07:00:30.500Z',
  reason: 'Eid',
  active: true,
  created_by: 1,
  created_at: '2026-12-24T03:00:00.000Z',
  removed_at: null,
  removed_by: null,
};

describe('the filters of the pages', () => {
  const parse = (search: string) => parseZoneFilters(new URLSearchParams(search));
  const parseFloods = (search: string) => parseFloodFilters(new URLSearchParams(search));

  it('come back from the address as they were put in', () => {
    for (const filters of [
      { page: 1, live: undefined, kind: undefined },
      { page: 3, live: 'no', kind: 'DEEP_WATER' },
    ] as const) {
      expect(parse(zoneFiltersToSearch(filters))).toEqual(filters);
    }
    for (const filters of [
      { page: 1, list: 'live' },
      { page: 2, list: 'all' },
    ] as const) {
      expect(parseFloods(floodFiltersToSearch(filters))).toEqual(filters);
    }
  });

  it('ask for live ones, for the others, or for all', () => {
    expect(zonesQuery(parse('live=yes')).active).toBe(true);
    expect(zonesQuery(parse('live=no')).active).toBe(false);
    expect(zonesQuery(parse('')).active).toBeUndefined();
    expect(floodsQuery(parseFloods('')).active).toBe(true);
    expect(floodsQuery(parseFloods('list=over')).active).toBe(false);
    expect(floodsQuery(parseFloods('list=all')).active).toBeUndefined();
  });
});

describe('a flood report', () => {
  const report = { removed_at: null, active: true, confirmed: false, confirms: 1, denials: 0 };
  it('is new, confirmed by the API, or looks false when more people disagree', () => {
    expect(floodState(report)).toBe('NEW');
    expect(floodState({ ...report, confirmed: true })).toBe('CONFIRMED');
    expect(floodState({ ...report, denials: 2 })).toBe('NEW');
    expect(floodState({ ...report, denials: 3 })).toBe('LOOKS_FALSE');
    expect(floodState({ ...report, active: false })).toBe('ENDED');
    expect(floodState({ ...report, active: false, removed_at: '2026-12-24T04:00:00Z' })).toBe('REMOVED');
  });
});

describe('points', () => {
  it('are read one per line, as maps copy them', () => {
    expect(readPoints('23.7806, 90.4070\n\n 23.78 90.41 \n-1,-2')).toEqual([
      { lat: 23.7806, lng: 90.407 },
      { lat: 23.78, lng: 90.41 },
      { lat: -1, lng: -2 },
    ]);
    expect(readPoints(' ')).toEqual([]);
  });

  it('are refused when they are something else, or the wrong way round', () => {
    for (const wrong of ['Mohakhali', '23.7806', '90.4070, 23.7806', '23.78, 90.40, 5', '23.78,, 90.40']) expect(readPoints(wrong)).toBeNull();
  });

  it('a click moves the centre of a circle, and adds a corner to a polygon', () => {
    expect(addPoint({ shape: 'circle', points: '1, 2' }, { lat: 3, lng: 4 })).toBe('3, 4');
    expect(addPoint({ shape: 'polygon', points: '' }, { lat: 3, lng: 4 })).toBe('3, 4');
    expect(addPoint({ shape: 'polygon', points: '1, 2\n' }, { lat: 3, lng: 4 })).toBe('1, 2\n3, 4');
  });

  it('are drawn as soon as there is one', () => {
    expect(draftArea(draft({ points: '' }))).toBeNull();
    expect(draftArea(draft({ radius: '' }))).toEqual({ center: { lat: 23.7806, lng: 90.407 }, radiusM: 0 });
    expect(draftArea(draft({ shape: 'polygon' }))).toEqual({ corners: [{ lat: 23.7806, lng: 90.407 }] });
  });
});

describe('a new zone', () => {
  it('is sent as a circle, from now on, with its end in Dhaka time', () => {
    expect(zoneErrors(draft(), now)).toEqual({});
    expect(zoneInput(draft())).toEqual({
      kind: 'DIRECTIVE',
      vehicle_types: ['BIKE'],
      center_lat: 23.7806,
      center_lng: 90.407,
      radius_m: 500,
      ends_at: '2026-12-24T13:00:00+06:00',
      reason: 'No motorcycles on Eid day',
    });
  });

  it('is sent as a polygon without the radius', () => {
    const input = zoneInput(draft({ shape: 'polygon', points: '1, 1\n1, 2\n2, 2' }));
    expect(input.polygon).toHaveLength(3);
    expect(input).not.toHaveProperty('radius_m');
  });

  it('says what is missing', () => {
    expect(Object.keys(zoneErrors(draft({ points: '', radius: '0', ends: '' }), now))).toEqual(['points', 'radius', 'ends']);
    expect(zoneErrors(draft({ radius: '50001' }), now).radius).toBe('Type whole metres, 1 to 50,000');
    expect(zoneErrors(draft({ shape: 'polygon', points: '1, 1\n1, 2\n2, 2', radius: '' }), now)).toEqual({});
    expect(zoneErrors(draft({ shape: 'polygon', points: '1, 1\n1, 2' }), now).points).toMatch(/3 to 50/);
    expect(zoneErrors(draft({ points: '1, 1\n1, 2' }), now).points).toMatch(/one place/);
  });

  it('must end after its start, and in the future', () => {
    expect(zoneErrors(draft({ ends: '2026-12-24T09:59' }), now).ends).toMatch(/future/);
    expect(zoneErrors(draft({ starts: '2026-12-25T10:00', ends: '2026-12-25T10:00' }), now).ends).toMatch(/after the start/);
  });

  it('deep water may leave the end to the API', () => {
    expect(zoneErrors(draft({ kind: 'DEEP_WATER', ends: '' }), now)).toEqual({});
    expect(zoneInput(draft({ kind: 'DEEP_WATER', ends: '' }))).not.toHaveProperty('ends_at');
  });
});

describe('the forms', () => {
  const problems = (result: { error?: { issues: Array<{ path: PropertyKey[]; message: string }> } }) =>
    Object.fromEntries((result.error?.issues ?? []).map(({ path, message }) => [path[0], message]));

  it('show everything that is wrong at once', () => {
    expect(Object.keys(problems(z.safeParse(zoneForm, draft({ vehicles: [], points: 'here', ends: '', reason: 'no' })))).sort()).toEqual([
      'ends',
      'points',
      'reason',
      'vehicles',
    ]);
  });

  it('let a zone that has ended get a better reason, but no end in the past', () => {
    const over = { ...rule, starts_at: '2020-01-01T03:00:00.000Z', ends_at: '2020-01-02T03:00:00.000Z' };
    const form = changeZoneForm(over);
    expect(z.safeParse(form, { ...zoneEdit(over), reason: 'Eid day' }).success).toBe(true);
    expect(problems(z.safeParse(form, { ...zoneEdit(over), ends: '2020-01-03T09:00' }))).toEqual({ ends: 'The end must be in the future' });
    expect(problems(z.safeParse(form, { ...zoneEdit(over), ends: '' }))).toEqual({ ends: 'Choose an end' });
  });
});

describe('a zone that exists', () => {
  it('is in force between its times, until it is removed', () => {
    expect(zoneState(rule, now)).toBe('IN_FORCE');
    expect(zoneState(rule, Date.parse('2026-12-24T02:00:00Z'))).toBe('NOT_STARTED');
    expect(zoneState(rule, Date.parse('2026-12-24T08:00:00Z'))).toBe('ENDED');
    expect(zoneState({ ...rule, removed_at: '2026-12-24T03:30:00Z' }, now)).toBe('REMOVED');
  });

  it('says where it is', () => {
    expect(areaText(rule)).toBe('1.5 km around 23.7800, 90.4000');
    expect(areaText({ ...rule, polygon: [{ lat: 1, lng: 1 }, { lat: 1, lng: 2 }, { lat: 2, lng: 2 }] })).toBe('a polygon with 3 corners');
  });

  it('only sends what was changed: its times have seconds that the form does not show', () => {
    const form = zoneEdit(rule);
    expect(zoneChanges(rule, form)).toEqual({});
    expect(zoneChanges(rule, { ...form, vehicles: ['CNG', 'BIKE'], reason: 'Eid ' })).toEqual({});
    expect(zoneChanges(rule, { ...form, vehicles: ['BIKE'], ends: '2026-12-24T15:00' })).toEqual({
      vehicle_types: ['BIKE'],
      ends_at: '2026-12-24T15:00:00+06:00',
    });
  });
});
