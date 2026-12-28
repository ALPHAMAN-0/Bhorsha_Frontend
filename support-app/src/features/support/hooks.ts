import { useQuery } from '@tanstack/react-query';
import { getSupportDashboard } from './api';

export function useSupportDashboard(enabled = true) {
  return useQuery({ queryKey: ['support-dashboard'], queryFn: getSupportDashboard, enabled, refetchInterval: 60_000 });
}
