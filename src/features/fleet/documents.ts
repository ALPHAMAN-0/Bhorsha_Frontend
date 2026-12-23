import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listDrivers } from '@/features/identity/api';
import { identityKeys } from '@/features/identity/hooks';
import type { DriverReview } from '@/features/identity/types';
import { api } from '@/lib/api/client';
import { VEHICLE_LABEL, type VehicleType } from './types';

/** Mirrors the backend's fleet/driver-document.ts: snake_case. */
export type DocumentType = 'DRIVING_LICENCE' | 'NATIONAL_ID' | 'VEHICLE_REGISTRATION' | 'FITNESS_CERTIFICATE' | 'TAX_TOKEN';
export type DocumentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';

export const DOCUMENT_LABEL: Record<DocumentType, string> = {
  DRIVING_LICENCE: 'Driving licence',
  NATIONAL_ID: 'National ID',
  VEHICLE_REGISTRATION: 'Vehicle registration',
  FITNESS_CERTIFICATE: 'Fitness certificate',
  TAX_TOKEN: 'Tax token',
};

export interface DriverDocument {
  id: number;
  driver_id: number;
  /** Null for the driver's own papers (licence and National ID). */
  vehicle_id: number | null;
  type: DocumentType;
  status: DocumentStatus;
  file_name: string;
  content_type: string;
  size_bytes: number;
  sha256: string;
  review_note: string | null;
  reviewed_by: number | null;
  reviewed_at: string | null;
  uploaded_at: string;
}

/** One paper the driver must have, with its best copy: approved before waiting before rejected. */
export interface RequiredPaper {
  type: DocumentType;
  vehicle_id: number | null;
  status: DocumentStatus | 'MISSING';
  document_id: number | null;
  review_note: string | null;
}

/** GET /drivers/:id/documents */
export interface DriverDocuments {
  driver_id: number;
  approved: number;
  required: number;
  /** The vehicles they drive now. */
  vehicles?: Array<{ id: number; type: VehicleType; reg_no: string }>;
  checklist: RequiredPaper[];
  /** Every upload, newest first, replaced ones too. */
  documents: DriverDocument[];
}

/** "Car DHAKA METRO-GA 11-2345", to compare with the paper. Of a removed vehicle only the number is left. */
export function vehicleName(vehicles: DriverDocuments['vehicles'], id: number): string {
  const vehicle = vehicles?.find((one) => one.id === id);
  return vehicle ? `${VEHICLE_LABEL[vehicle.type]} ${vehicle.reg_no}` : `Vehicle #${id}`;
}

export type ReviewInput = { decision: 'APPROVED' | 'REJECTED'; note?: string };

export const documentFileUrl = (id: number) => `/api/v1/driver-documents/${id}/file`;

export const QUEUE_PAGE_SIZE = 20;

const keys = {
  all: ['driver-documents'] as const,
  queue: (page: number) => ['driver-documents', 'queue', page] as const,
  ofDriver: (id: number) => ['driver-documents', 'driver', id] as const,
};

/** Papers waiting for a decision, oldest first. */
export function useDocumentQueue(page: number) {
  return useQuery({
    queryKey: keys.queue(page),
    queryFn: () => api.page<DriverDocument>('/driver-documents', { page, limit: QUEUE_PAGE_SIZE }),
  });
}

export function useDriverDocuments(driverId: number) {
  return useQuery({ queryKey: keys.ofDriver(driverId), queryFn: () => api.get<DriverDocuments>(`/drivers/${driverId}/documents`) });
}

/** Admin: approves or rejects one waiting paper. It cannot be changed afterwards; the driver can upload again. */
export function useReviewDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: ReviewInput & { id: number }) => api.patch<DriverDocument>(`/driver-documents/${id}`, input),
    // Also after a refusal: someone else may have decided it.
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}

/**
 * The API has no GET /drivers/:id, so this looks through the list: first the drivers waiting for a
 * decision (the usual case), then all of them.
 */
export async function findDriver(id: number): Promise<DriverReview | null> {
  for (const verification of ['PENDING', undefined] as const) {
    for (let page = 1; ; page++) {
      const { items, meta } = await listDrivers({ page, limit: 50, verification });
      const found = items.find((driver) => driver.userId === id);
      if (found) return found;
      if (items.length === 0 || page * meta.limit >= meta.total) break;
    }
  }
  return null;
}

export function useDriver(id: number) {
  // Under identityKeys.drivers, so a decision on the driver loads it again.
  return useQuery({ queryKey: [...identityKeys.drivers, 'one', id], queryFn: () => findDriver(id) });
}

export interface PaperCopies extends RequiredPaper {
  /** The copy the checklist speaks of. */
  current: DriverDocument | null;
  /** A newer upload waiting for a decision while an approved copy still counts. */
  waiting: DriverDocument | null;
}

/** Puts every upload with the paper it belongs to. `older` is the rest: replaced, rejected before, or of a removed vehicle. */
export function groupPapers({ checklist, documents }: Pick<DriverDocuments, 'checklist' | 'documents'>): { papers: PaperCopies[]; older: DriverDocument[] } {
  const papers = checklist.map((paper) => ({
    ...paper,
    current: documents.find((document) => document.id === paper.document_id) ?? null,
    waiting:
      documents.find(
        (document) =>
          document.status === 'PENDING' && document.type === paper.type && document.vehicle_id === paper.vehicle_id && document.id !== paper.document_id,
      ) ?? null,
  }));
  const shown = new Set(papers.flatMap((paper) => [paper.current?.id, paper.waiting?.id]));
  return { papers, older: documents.filter((document) => !shown.has(document.id)) };
}

/** The queue has one row per paper; a reviewer works driver by driver. Keeps the order: longest wait first. */
export function groupByDriver(queue: DriverDocument[]): Array<{ driverId: number; documents: DriverDocument[] }> {
  const drivers = new Map<number, DriverDocument[]>();
  for (const document of queue) drivers.set(document.driver_id, [...(drivers.get(document.driver_id) ?? []), document]);
  return [...drivers].map(([driverId, documents]) => ({ driverId, documents }));
}
