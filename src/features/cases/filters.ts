import { clamp, oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { CASE_STATUSES, CASE_TYPES, type CaseStatus, type CaseType, type SupportCase } from './types';

/** GET /cases accepts only status and limit (1 to 100, default 20), newest first, no cursor. */
export const CASE_PAGE_SIZE = 20;
export const CASE_MAX_LIMIT = 100;

export type AssigneeFilter = 'all' | 'mine' | 'unassigned';
export const ASSIGNEE_FILTERS: readonly AssigneeFilter[] = ['all', 'mine', 'unassigned'];

export interface CaseFilters {
  /** Sent to the API. */
  status?: CaseStatus;
  /** Applied in the browser to the loaded cases: the API has no such filter. */
  type?: CaseType;
  assignee: AssigneeFilter;
  /** How many newest cases to load. */
  limit: number;
}

export const DEFAULT_CASE_FILTERS: CaseFilters = { assignee: 'all', limit: CASE_PAGE_SIZE };

export function parseCaseFilters(params: ParamSource): CaseFilters {
  return {
    status: oneOf(params.get('status'), CASE_STATUSES),
    type: oneOf(params.get('type'), CASE_TYPES),
    assignee: oneOf(params.get('assignee'), ASSIGNEE_FILTERS) ?? 'all',
    limit: clamp(positiveInt(params.get('limit')) ?? CASE_PAGE_SIZE, 1, CASE_MAX_LIMIT),
  };
}

/** The query string of the page URL; defaults are left out. */
export function caseFiltersToSearch(filters: CaseFilters): string {
  return toSearch({
    status: filters.status,
    type: filters.type,
    assignee: filters.assignee === 'all' ? undefined : filters.assignee,
    limit: filters.limit === CASE_PAGE_SIZE ? undefined : filters.limit,
  });
}

/** The query the API understands. */
export function caseListQuery(filters: CaseFilters): { status?: CaseStatus; limit: number } {
  return {
    ...(filters.status ? { status: filters.status } : {}),
    limit: clamp(filters.limit, 1, CASE_MAX_LIMIT),
  };
}

export function applyCaseFilters(cases: SupportCase[], filters: CaseFilters, myId: number | undefined): SupportCase[] {
  return cases.filter((item) => {
    if (filters.type && item.type !== filters.type) return false;
    if (filters.assignee === 'mine') return myId !== undefined && item.assigned_to === myId;
    if (filters.assignee === 'unassigned') return item.assigned_to === null;
    return true;
  });
}

/** Whether the API may have more cases than the `limit` newest ones we asked for. */
export function mayHaveMore(loaded: number, filters: CaseFilters): boolean {
  return loaded >= filters.limit && filters.limit < CASE_MAX_LIMIT;
}

export function nextLimit(limit: number): number {
  return Math.min(CASE_MAX_LIMIT, limit + CASE_PAGE_SIZE);
}
