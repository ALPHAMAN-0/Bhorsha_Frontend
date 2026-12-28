import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { type AuditFilters, auditQuery, olderThan } from './audit';
import type { AuditLog } from './types';

/** GET /audit-logs (Support and Admin), newest first. */
export function useAuditLogs(filters: AuditFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['audit-logs', filters],
    queryFn: ({ pageParam }) => api.get<AuditLog[]>('/audit-logs', auditQuery(filters, pageParam)),
    initialPageParam: null as number | null,
    getNextPageParam: olderThan,
    enabled,
  });
}
