import { describe, expect, it } from 'vitest';
import {
  applyCaseFilters,
  caseFiltersToSearch,
  caseListQuery,
  DEFAULT_CASE_FILTERS,
  mayHaveMore,
  nextLimit,
  parseCaseFilters,
} from './filters';
import type { SupportCase } from './types';

const params = (query: string) => new URLSearchParams(query);

function makeCase(id: number, patch: Partial<SupportCase> = {}): SupportCase {
  return {
    id,
    type: 'OTHER',
    status: 'OPEN',
    reporter_id: 1,
    subject_id: null,
    ride_id: null,
    assigned_to: null,
    description: 'd',
    amount_claimed_tk: null,
    resolution: null,
    resolved_at: null,
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    ...patch,
  };
}

describe('parseCaseFilters', () => {
  it('reads valid values', () => {
    expect(parseCaseFilters(params('status=UNDER_REVIEW&type=SAFETY&assignee=mine&limit=60'))).toEqual({
      status: 'UNDER_REVIEW',
      type: 'SAFETY',
      assignee: 'mine',
      limit: 60,
    });
  });

  it('falls back to the defaults for missing or invalid values', () => {
    expect(parseCaseFilters(params(''))).toEqual({ status: undefined, type: undefined, assignee: 'all', limit: 20 });
    expect(parseCaseFilters(params("status=DROP TABLE&type=x&assignee=everyone&limit=-5"))).toEqual({
      status: undefined,
      type: undefined,
      assignee: 'all',
      limit: 20,
    });
  });

  it('keeps the limit within 1 to 100', () => {
    expect(parseCaseFilters(params('limit=5000')).limit).toBe(100);
    expect(parseCaseFilters(params('limit=0')).limit).toBe(20);
    expect(parseCaseFilters(params('limit=abc')).limit).toBe(20);
  });
});

describe('caseListQuery', () => {
  it('sends only what the API understands', () => {
    expect(caseListQuery({ ...DEFAULT_CASE_FILTERS, type: 'SAFETY', assignee: 'mine' })).toEqual({ limit: 20 });
    expect(caseListQuery({ ...DEFAULT_CASE_FILTERS, status: 'OPEN', limit: 40 })).toEqual({ status: 'OPEN', limit: 40 });
  });

  it('clamps the limit', () => {
    expect(caseListQuery({ ...DEFAULT_CASE_FILTERS, limit: 900 }).limit).toBe(100);
    expect(caseListQuery({ ...DEFAULT_CASE_FILTERS, limit: 0 }).limit).toBe(1);
  });
});

describe('caseFiltersToSearch', () => {
  it('leaves defaults out and round-trips', () => {
    expect(caseFiltersToSearch(DEFAULT_CASE_FILTERS)).toBe('');
    const filters = { status: 'OPEN' as const, type: 'CONDUCT' as const, assignee: 'unassigned' as const, limit: 40 };
    const search = caseFiltersToSearch(filters);
    expect(search).toBe('?status=OPEN&type=CONDUCT&assignee=unassigned&limit=40');
    expect(parseCaseFilters(new URLSearchParams(search))).toEqual(filters);
  });
});

describe('applyCaseFilters', () => {
  const cases = [
    makeCase(1, { type: 'SAFETY', assigned_to: 9 }),
    makeCase(2, { type: 'OTHER', assigned_to: null }),
    makeCase(3, { type: 'SAFETY', assigned_to: 4 }),
  ];

  it('filters by type', () => {
    expect(applyCaseFilters(cases, { ...DEFAULT_CASE_FILTERS, type: 'SAFETY' }, 9).map((c) => c.id)).toEqual([1, 3]);
  });

  it('filters by assignee', () => {
    expect(applyCaseFilters(cases, { ...DEFAULT_CASE_FILTERS, assignee: 'mine' }, 9).map((c) => c.id)).toEqual([1]);
    expect(applyCaseFilters(cases, { ...DEFAULT_CASE_FILTERS, assignee: 'unassigned' }, 9).map((c) => c.id)).toEqual([2]);
    expect(applyCaseFilters(cases, { ...DEFAULT_CASE_FILTERS, assignee: 'mine' }, undefined)).toEqual([]);
  });

  it('returns everything without filters', () => {
    expect(applyCaseFilters(cases, DEFAULT_CASE_FILTERS, 9)).toHaveLength(3);
    expect(applyCaseFilters([], DEFAULT_CASE_FILTERS, 9)).toEqual([]);
  });
});

describe('paging by limit', () => {
  it('offers more only while a full page came back and the cap is not reached', () => {
    expect(mayHaveMore(20, { ...DEFAULT_CASE_FILTERS, limit: 20 })).toBe(true);
    expect(mayHaveMore(13, { ...DEFAULT_CASE_FILTERS, limit: 20 })).toBe(false);
    expect(mayHaveMore(100, { ...DEFAULT_CASE_FILTERS, limit: 100 })).toBe(false);
  });

  it('grows by a page up to 100', () => {
    expect(nextLimit(20)).toBe(40);
    expect(nextLimit(90)).toBe(100);
    expect(nextLimit(100)).toBe(100);
  });
});
