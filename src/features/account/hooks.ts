'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { caseKeys } from '@/features/cases/hooks';
import { appealStrike, listMyCases, listMyStrikes, reportProblem, withdrawCase } from './api';

const LIMIT = 10;
const accountKeys = {
  cases: ['account', 'cases'] as const,
  strikes: ['account', 'strikes'] as const,
};

export function useMyCases(page: number) {
  return useQuery({
    queryKey: [...accountKeys.cases, page],
    queryFn: () => listMyCases(page, LIMIT),
    placeholderData: keepPreviousData,
  });
}

export function useReportProblem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reportProblem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.cases }),
  });
}

export function useWithdrawCase(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => withdrawCase(id),
    // Also after a refusal: an officer may have just decided it.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: caseKeys.one(id) }),
        queryClient.invalidateQueries({ queryKey: accountKeys.cases }),
      ]),
  });
}

export function useMyStrikes(page: number) {
  return useQuery({
    queryKey: [...accountKeys.strikes, page],
    queryFn: () => listMyStrikes(page, LIMIT),
    placeholderData: keepPreviousData,
  });
}

export function useAppealStrike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ strikeId, statement }: { strikeId: number; statement: string }) => appealStrike(strikeId, statement),
    onSettled: () => queryClient.invalidateQueries({ queryKey: accountKeys.strikes }),
  });
}
