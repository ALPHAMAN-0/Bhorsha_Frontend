'use client';

import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { useSession } from '@/features/identity/hooks';
import { useNow } from '@/features/ops/use-now';
import { firstName, formatLongDay } from '@/lib/format';
import { greeting } from '../dashboard';

export function Greeting() {
  const { data: user } = useSession();
  const now = useNow(60_000);
  if (!user || !now) return <GreetingSkeleton />;
  return <PageHeader title={`${greeting(now)}, ${firstName(user.fullName)}`} description={formatLongDay(now)} />;
}

export const GreetingSkeleton = () => <PageHeader title="Dashboard" description={<Skeleton className="h-4.5 w-44" />} />;
