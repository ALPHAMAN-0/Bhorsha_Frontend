import { describe, expect, it } from 'vitest';
import { AUDIT_PAGE_SIZE, auditFiltersToSearch, auditQuery, fieldChanges, olderThan, parseAuditFilters, recordHref, recordName } from './audit';
import type { AuditLog } from './types';

const parse = (search: string) => parseAuditFilters(new URLSearchParams(search));
const row = (id: number): AuditLog => ({
  id,
  user_id: 2,
  action: 'CASE_UPDATED',
  entity: 'support_cases',
  entity_id: '26',
  old_value: null,
  new_value: null,
  ip_address: null,
  request_id: null,
  created_at: '2026-12-23T18:37:41.893Z',
});

describe('audit log filters', () => {
  it('come back from the address as they were put in', () => {
    const filters = { entity: 'strikes', userId: 2, from: '2026-12-01', to: '2026-12-24' } as const;
    expect(parse(auditFiltersToSearch(filters))).toEqual(filters);
    expect(auditFiltersToSearch({})).toBe('');
  });

  it('drop what the API would refuse', () => {
    expect(parse('entity=drop_table&userId=-1&from=yesterday&to=2026-02-31')).toEqual({});
  });

  it('ask for whole Dhaka days: the API reads a day alone as a UTC day', () => {
    expect(auditQuery(parse('from=2026-12-24&to=2026-12-24'), null)).toMatchObject({
      from: '2026-12-24T00:00:00+06:00',
      to: '2026-12-24T23:59:59.999+06:00',
      cursor: null,
    });
  });
});

describe('older changes', () => {
  it('start below the last row of a full page', () => {
    const page = Array.from({ length: AUDIT_PAGE_SIZE }, (_, i) => row(900 - i));
    expect(olderThan(page)).toBe(900 - AUDIT_PAGE_SIZE + 1);
    expect(olderThan(page.slice(1))).toBeNull();
    expect(olderThan([])).toBeNull();
  });
});

describe('the record of a change', () => {
  it('has a name, also when the API adds a new table', () => {
    expect(recordName(row(1))).toBe('Case #26');
    expect(recordName({ entity: 'promo_codes', entity_id: null })).toBe('Promo codes');
  });

  it('links only to pages the role may open', () => {
    expect(recordHref(row(1), 'SUPPORT')).toBe('/ops/cases/26');
    expect(recordHref({ entity: 'rides', entity_id: '7' }, 'SUPPORT')).toBe('/ops/dispatch?rideId=7');
    expect(recordHref({ entity: 'users', entity_id: '7' }, 'SUPPORT')).toBeNull();
    expect(recordHref({ entity: 'users', entity_id: '7' }, 'ADMIN')).toBe('/ops/users/7');
    expect(recordHref({ entity: 'ratings', entity_id: '7' }, 'ADMIN')).toBeNull();
    expect(recordHref(row(1), undefined)).toBeNull();
  });
});

describe('what a change says', () => {
  it('shows only the fields that differ', () => {
    const changes = fieldChanges({
      old_value: { id: 26, status: 'UNDER_REVIEW', assigned_to: null, resolved_at: null, updated_at: 'a' },
      new_value: { id: 26, status: 'UPHELD', assigned_to: 2, resolved_at: '2026-12-23T18:37:41.894Z', updated_at: 'b' },
    });
    expect(changes).toEqual([
      { field: 'status', before: 'UNDER_REVIEW', after: 'UPHELD' },
      { field: 'assigned_to', before: '—', after: '2' },
      { field: 'resolved_at', before: '—', after: '24 Dec 2026, 00:37:41' },
    ]);
  });

  it('shows every field when only the new values were saved', () => {
    expect(fieldChanges({ old_value: null, new_value: { id: 4, tags: ['a'], note: '' } })).toEqual([
      { field: 'id', after: '4' },
      { field: 'tags', after: '["a"]' },
      { field: 'note', after: '—' },
    ]);
  });

  it('is empty when the API kept the values out', () => expect(fieldChanges({ old_value: null, new_value: null })).toEqual([]));
});
