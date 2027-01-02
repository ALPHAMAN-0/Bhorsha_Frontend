'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createReport, getMyReportRide, listMyReportRides, type CreateReportInput } from './api';

export function useMyReportRides() {
  return useQuery({
    queryKey: ['report-problem', 'my-rides'],
    queryFn: () => listMyReportRides(),
    staleTime: 30_000,
  });
}

export function useMyReportRide(id: number | null) {
  return useQuery({
    queryKey: ['report-problem', 'ride', id],
    queryFn: () => getMyReportRide(id as number),
    enabled: id !== null,
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReportInput) => createReport(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['account', 'cases'] }),
  });
}
