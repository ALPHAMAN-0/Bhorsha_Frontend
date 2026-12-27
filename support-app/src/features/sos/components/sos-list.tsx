'use client';

import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { Siren } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { ListState } from '@/features/ops/list';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { useSosList, useSosWatch } from '../hooks';
import { SosAlertRow } from './sos-alert-row';
import { SosDetail } from './sos-detail';

const parse = (params: ParamSource) => ({ page: positiveInt(params.get('page')) ?? 1 });
const search = ({ page }: { page: number }) => toSearch({ page: page === 1 ? undefined : page });

/** O04: choose an alert from the live feed and inspect its response details. */
export function SosList() {
  useSosWatch();
  const [{ page }, change] = useUrlFilters(parse, search);
  const list = useSosList(page);
  const now = useNow(10_000);
  const searchParams = useSearchParams();
  const selectedId = positiveInt(searchParams.get('alert'));
  const selected = useMemo(() => list.data?.items.find((item) => item.id === selectedId), [list.data, selectedId]);

  if (selectedId && selected) return <SosDetail sos={selected} now={now} backHref={page > 1 ? `/ops/sos?page=${page}` : '/ops/sos'} />;

  return (
    <Card>
      <CardHeader title="All alerts" description="Newest first. Open an alert to see the caller, ride and response details." />
      <ListState query={list} what="the SOS alerts" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No SOS alerts" description="New alerts will appear here as soon as someone asks for help." icon={<Siren className="size-5" aria-hidden />} />}>
        {({ items, meta }) => (
          <>
            <ul className="divide-y divide-slate-100">
              {items.map((sos) => <SosAlertRow key={sos.id} sos={sos} now={now} page={page} />)}
            </ul>
            <Pagination {...meta} onPage={(next) => change({ page: next })} />
          </>
        )}
      </ListState>
    </Card>
  );
}
