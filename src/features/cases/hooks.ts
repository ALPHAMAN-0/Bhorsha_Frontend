import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createStrike,
  decideAppeal,
  getCase,
  getCaseLogs,
  listCases,
  listStrikesOfUser,
  updateCase,
} from './api';
import { caseListQuery } from './filters';
import type { CaseFilters } from './filters';
import type { UpdateCaseInput } from './types';

export const caseKeys = {
  all: ['cases'] as const,
  list: (query: ReturnType<typeof caseListQuery>) => ['cases', 'list', query] as const,
  one: (id: number) => ['cases', id] as const,
  logs: (id: number, all: boolean, limit: number) => ['cases', id, 'logs', all, limit] as const,
  strikes: (userId: number) => ['strikes', 'user', userId] as const,
};

export function useCases(filters: CaseFilters) {
  const query = caseListQuery(filters);
  return useQuery({ queryKey: caseKeys.list(query), queryFn: () => listCases(query), placeholderData: keepPreviousData });
}

export function useCase(id: number) {
  return useQuery({ queryKey: caseKeys.one(id), queryFn: () => getCase(id) });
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

export function useDecideAppeal(userId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, decisionReason }: { id: number; status: 'ACCEPTED' | 'REJECTED'; decisionReason: string }) =>
      decideAppeal(id, { status, decisionReason }),
    onSuccess: () => {
      if (userId !== null) void queryClient.invalidateQueries({ queryKey: caseKeys.strikes(userId) });
    },
  });
}
