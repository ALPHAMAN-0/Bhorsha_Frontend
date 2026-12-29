import { describe, expect, it, vi } from 'vitest';
import type { Reader } from '@/lib/api/read';
import { attemptPage, attemptsRead, dispatchReads } from './reads';

const page = vi.fn().mockResolvedValue({ items: [{ id: 7 }], meta: { limit: 25, nextCursor: 7 } });
const api = { page, get: vi.fn() } as unknown as Reader;

describe('what the server reads for the dispatch page', () => {
  it('is the first page of offers, in the shape that "Load older offers" goes on from', async () => {
    expect(await attemptsRead({ status: 'DECLINED' }).load(api)).toEqual({ pages: [{ items: [{ id: 7 }], nextCursor: '7' }], pageParams: [null] });
    expect(page).toHaveBeenLastCalledWith('/dispatch/attempts', { status: 'DECLINED', limit: 25 });
    await attemptPage(api, {}, '7');
    expect(page).toHaveBeenLastCalledWith('/dispatch/attempts', { limit: 25, cursor: '7' });
  });

  it('has the story of a ride only when the address names one', () => {
    expect(dispatchReads({}).map((read) => read.queryKey[1])).toEqual(['attempts']);
    expect(dispatchReads({ rideId: 8 }).map((read) => read.queryKey[1])).toEqual(['attempts', 'ride']);
  });
});
