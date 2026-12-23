import { beforeEach, describe, expect, it, vi } from 'vitest';

const listDrivers = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ api: {} }));
vi.mock('@/features/identity/api', () => ({ listDrivers }));
vi.mock('@/features/identity/hooks', () => ({ identityKeys: { drivers: ['drivers'] } }));

import { type DriverDocument, findDriver, groupByDriver, groupPapers, type RequiredPaper, vehicleName } from './documents';

const doc = (id: number, over: Partial<DriverDocument> = {}): DriverDocument => ({
  id,
  driver_id: 8,
  vehicle_id: null,
  type: 'DRIVING_LICENCE',
  status: 'PENDING',
  file_name: 'a.png',
  content_type: 'image/png',
  size_bytes: 1,
  sha256: '',
  review_note: null,
  reviewed_by: null,
  reviewed_at: null,
  uploaded_at: '2026-12-23T18:26:11.134Z',
  ...over,
});
const paper = (over: Partial<RequiredPaper> = {}): RequiredPaper => ({
  type: 'DRIVING_LICENCE',
  vehicle_id: null,
  status: 'MISSING',
  document_id: null,
  review_note: null,
  ...over,
});

describe('vehicleName', () => {
  it('is the plate to compare with the paper, or the number of a removed vehicle', () => {
    const vehicles = [{ id: 3, type: 'CAR' as const, reg_no: 'DHAKA METRO-GA 11-2345' }];
    expect(vehicleName(vehicles, 3)).toBe('Car DHAKA METRO-GA 11-2345');
    expect(vehicleName(vehicles, 9)).toBe('Vehicle #9');
    expect(vehicleName(undefined, 3)).toBe('Vehicle #3');
  });
});

describe('groupPapers', () => {
  it('keeps a new copy visible while the approved one still counts', () => {
    const { papers, older } = groupPapers({
      checklist: [paper({ status: 'APPROVED', document_id: 1 })],
      documents: [doc(3), doc(2, { status: 'SUPERSEDED' }), doc(1, { status: 'APPROVED' })],
    });
    expect(papers[0].current?.id).toBe(1);
    expect(papers[0].waiting?.id).toBe(3);
    expect(older.map((d) => d.id)).toEqual([2]);
  });

  it('does not mix the papers of two vehicles', () => {
    const { papers } = groupPapers({
      checklist: [
        paper({ type: 'TAX_TOKEN', vehicle_id: 4, status: 'PENDING', document_id: 5 }),
        paper({ type: 'TAX_TOKEN', vehicle_id: 9, status: 'APPROVED', document_id: 6 }),
      ],
      documents: [doc(6, { type: 'TAX_TOKEN', vehicle_id: 9, status: 'APPROVED' }), doc(5, { type: 'TAX_TOKEN', vehicle_id: 4 })],
    });
    expect(papers.map((p) => [p.current?.id, p.waiting])).toEqual([[5, null], [6, null]]);
  });

  it('lists the papers of a removed vehicle with the older ones', () => {
    const { papers, older } = groupPapers({ checklist: [paper()], documents: [doc(7, { type: 'TAX_TOKEN', vehicle_id: 2 })] });
    expect(papers[0].current).toBeNull();
    expect(older.map((d) => d.id)).toEqual([7]);
  });
});

describe('groupByDriver', () => {
  it('makes one row per driver, longest wait first', () => {
    const rows = groupByDriver([doc(1), doc(2, { driver_id: 5 }), doc(3)]);
    expect(rows.map((row) => [row.driverId, row.documents.map((d) => d.id)])).toEqual([[8, [1, 3]], [5, [2]]]);
  });
});

describe('findDriver', () => {
  beforeEach(() => listDrivers.mockReset());
  const answer = (ids: number[], total: number, page = 1) => ({ items: ids.map((userId) => ({ userId })), meta: { page, limit: 50, total } });

  it('looks at the waiting drivers first', async () => {
    listDrivers.mockResolvedValueOnce(answer([8], 1));
    expect((await findDriver(8))?.userId).toBe(8);
    expect(listDrivers).toHaveBeenCalledTimes(1);
    expect(listDrivers).toHaveBeenCalledWith({ page: 1, limit: 50, verification: 'PENDING' });
  });

  it('then goes through every page, and stops at the last one', async () => {
    listDrivers.mockResolvedValueOnce(answer([], 0)).mockResolvedValueOnce(answer([1], 60)).mockResolvedValueOnce(answer([2], 60, 2));
    expect(await findDriver(8)).toBeNull();
    expect(listDrivers).toHaveBeenCalledTimes(3);
  });
});
