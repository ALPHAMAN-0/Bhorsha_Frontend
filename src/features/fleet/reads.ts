import type { DriverFilters, DriverReview } from '@/features/identity/types';
import type { Page } from '@/lib/api/client';
import type { Read, Reader } from '@/lib/api/read';
import type { DriverDocument, DriverDocuments } from './documents';
import { DRIVER_PAGE_SIZE, type DriverListName } from './filters';
import type { Verification } from './types';

/** Admin only. */
export const driversRead = (filters: DriverFilters): Read<Page<DriverReview>> => ({
  queryKey: ['drivers', 'list', filters],
  load: (api) => api.page('/drivers', filters),
});

export const driverPage = (verification: Verification, page: number): DriverFilters => ({ verification, page, limit: DRIVER_PAGE_SIZE });

/** Papers waiting for a decision, the oldest first. */
export const paperQueueRead = (page: number): Read<Page<DriverDocument>> => ({
  queryKey: ['driver-documents', 'queue', page],
  load: (api) => api.page('/driver-documents', { page, limit: 20 }),
});

/** The list that was asked for, and the numbers on the other two chips. */
export const driverListReads = ({ list, page }: { list: DriverListName; page: number }): Array<Read<unknown>> => [
  driversRead(driverPage('PENDING', 1)),
  paperQueueRead(1),
  list === 'PAPERS' ? paperQueueRead(page) : driversRead(driverPage(list, page)),
];

export const papersRead = (driverId: number): Read<DriverDocuments> => ({
  queryKey: ['driver-documents', 'driver', driverId],
  load: (api) => api.get(`/drivers/${driverId}/documents`),
});

export const driverRead = (id: number): Read<DriverReview | null> => ({
  // Under ['drivers'], so a decision on the driver loads it again.
  queryKey: ['drivers', 'one', id],
  load: (api) => findDriver(api, id),
});

/**
 * The API has no GET /drivers/:id, so this looks through the list: first the drivers waiting for a
 * decision (the usual case), then all of them.
 */
export async function findDriver(api: Pick<Reader, 'page'>, id: number): Promise<DriverReview | null> {
  for (const verification of ['PENDING', undefined] as const) {
    for (let page = 1; ; page++) {
      const { items, meta } = await api.page<DriverReview>('/drivers', { page, limit: 50, verification });
      const found = items.find((driver) => driver.userId === id);
      if (found) return found;
      if (items.length === 0 || page * meta.limit >= meta.total) break;
    }
  }
  return null;
}
