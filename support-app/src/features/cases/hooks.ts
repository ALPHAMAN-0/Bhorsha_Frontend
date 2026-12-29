import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createStrike,
  decideAppeal,
  getCase,
  getCaseLogs,
  listAppeals,
  listCases,
  listStrikes,
  listStrikesOfUser,
  revokeStrike,
  updateCase,
  updateStrike,
} from './api';
import { caseListQuery } from './filters';
import type { CaseFilters } from './filters';
import type { StrikeFilters } from './strikes';
import type { AppealStatus, UpdateCaseInput } from './types';

export const caseKeys = {
  all: ['cases'] as const,
  list: (query: ReturnType<typeof caseListQuery>) => ['cases', 'list', query] as const,
  one: (id: number) => ['cases', id] as const,
  logs: (id: number, all: boolean, limit: number) => ['cases', id, 'logs', all, limit] as const,
  strikes: (userId: number) => ['strikes', 'user', userId] as const,
};

export function useCases(filters: CaseFilters, enabled = true) {
  const query = caseListQuery(filters);
  return useQuery({ queryKey: caseKeys.list(query), queryFn: () => listCases(query), placeholderData: keepPreviousData, enabled });
}

export function useCase(id: number, enabled = true) {
  return useQuery({ queryKey: caseKeys.one(id), queryFn: () => getCase(id), enabled });
}

export function useCaseLogs(id: number, all: boolean, limit = 200) {
  return useQuery({ queryKey: caseKeys.logs(id, all, limit), queryFn: () => getCaseLogs(id, { all, limit }) });
}

export function useUpdateCase(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateCaseInput) => updateCase(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(caseKeys.one(id), updated);
      void queryClient.invalidateQueries({ queryKey: ['cases', 'list'] });
    },
  });
}

export function useStrikesOfUser(userId: number | null) {
  return useQuery({
    queryKey: caseKeys.strikes(userId ?? 0),
    queryFn: () => listStrikesOfUser(userId as number),
    enabled: userId !== null,
  });
}

export function useCreateStrike(userId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createStrike,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: caseKeys.strikes(userId) }),
  });
}

/** What a strike or an appeal changes: strikes, appeals, and the suspensions and status of the user. */
function useRefreshStrikes() {
  const queryClient = useQueryClient();
  return () => {
    for (const queryKey of [['strikes'], ['appeals'], ['users']]) void queryClient.invalidateQueries({ queryKey });
  };
}

export function useStrikes(filters: StrikeFilters, enabled = true) {
  return useQuery({ queryKey: ['strikes', 'list', filters], queryFn: () => listStrikes(filters), enabled });
}

export function useUpdateStrike() {
  const refresh = useRefreshStrikes();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: number; reason?: string; expiresAt?: string }) => updateStrike(id, input),
    onSettled: refresh,
  });
}

export function useRevokeStrike() {
  const refresh = useRefreshStrikes();
  return useMutation({ mutationFn: revokeStrike, onSettled: refresh });
}

export function useAppeals(status: AppealStatus | undefined, enabled = true) {
  return useQuery({ queryKey: ['appeals', 'list', status ?? 'all'], queryFn: () => listAppeals(status), enabled });
}

export function useDecideAppeal() {
  const refresh = useRefreshStrikes();
  return useMutation({
    mutationFn: ({ id, ...input }: { id: number; status: 'ACCEPTED' | 'REJECTED'; decisionReason: string }) => decideAppeal(id, input),
    onSettled: refresh,
  });
}
