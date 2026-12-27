import { dayEnd, dayStart, validDay } from '@/features/ops/dates';
import { canVisit, type Role } from '@/lib/auth/roles';
import { humanize } from '@/lib/format';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { AUDIT_ENTITIES, type AuditEntity, type AuditLog } from './types';

export const AUDIT_PAGE_SIZE = 50;

export interface AuditFilters {
  entity?: AuditEntity;
  userId?: number;
  /** Dhaka days, both included. */
  from?: string;
  to?: string;
}

export const parseAuditFilters = (params: ParamSource): AuditFilters => ({
  entity: oneOf(params.get('entity'), Object.keys(AUDIT_ENTITIES) as AuditEntity[]),
  userId: positiveInt(params.get('userId')),
  from: validDay(params.get('from')),
  to: validDay(params.get('to')),
});

export const auditFiltersToSearch = ({ entity, userId, from, to }: AuditFilters): string => toSearch({ entity, userId, from, to });

/** The query of GET /audit-logs. The next page is everything older than the last row. */
export const auditQuery = (filters: AuditFilters, cursor: number | null) => ({
  entity: filters.entity,
  userId: filters.userId,
  from: filters.from && dayStart(filters.from),
  to: filters.to && dayEnd(filters.to),
  cursor,
  limit: AUDIT_PAGE_SIZE,
});

/** The cursor of the next page, or null when this one was the last. */
export const olderThan = (rows: AuditLog[]): number | null => (rows.length < AUDIT_PAGE_SIZE ? null : (rows.at(-1)?.id ?? null));

export const recordName = ({ entity, entity_id }: Pick<AuditLog, 'entity' | 'entity_id'>): string =>
  `${AUDIT_ENTITIES[entity as AuditEntity] ?? humanize(entity)}${entity_id ? ` #${entity_id}` : ''}`;

/** The page of the record that changed, if there is one that this role may open. */
export function recordHref({ entity, entity_id }: Pick<AuditLog, 'entity' | 'entity_id'>, role: Role | undefined): string | null {
  const id = positiveInt(entity_id);
  if (!id || !role) return null;
  const pages: Record<string, string> = {
    support_cases: `/ops/cases/${id}`,
    payment_intents: `/ops/payments/${id}`,
    rides: `/ops/dispatch?rideId=${id}`,
    users: `/ops/users/${id}`,
    // A driver's profile has the number of their account.
    driver_profiles: `/ops/drivers/${id}`,
  };
  const href = pages[entity];
  return href && canVisit(role, href.split('?')[0]) ? href : null;
}

export interface FieldChange {
  field: string;
  /** Not set when the row has no old values: then it only says what was saved. */
  before?: string;
  after?: string;
}

/** What the row says about each field. With values before and after, only the fields that differ. */
export function fieldChanges({ old_value, new_value }: Pick<AuditLog, 'old_value' | 'new_value'>): FieldChange[] {
  const before = fieldsOf(old_value);
  const after = fieldsOf(new_value);
  if (!before || !after) {
    const only = before ? 'before' : 'after';
    return Object.entries(before ?? after ?? {}).map(([field, value]) => ({ field, [only]: showValue(value) }));
  }
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((field) => field !== 'updated_at' && JSON.stringify(before[field]) !== JSON.stringify(after[field]))
    .map((field) => ({ field, before: showValue(before[field]), after: showValue(after[field]) }));
}

function fieldsOf(value: unknown): Record<string, unknown> | null {
  if (value === null || value === undefined) return null;
  return typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : { value };
}

const MOMENT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Dhaka' });

function showValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value !== 'string') return JSON.stringify(value);
  return /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(value) ? MOMENT.format(new Date(value)) : value;
}
