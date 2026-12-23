'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { ListState } from '@/features/ops/list';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { formatDateTime, humanize } from '@/lib/format';
import { type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { useSosList } from '../hooks';
import { deliveries, mapUrl, placeText, rideText } from '../sos';
import type { Sos } from '../types';

const parse = (params: ParamSource) => ({ page: positiveInt(params.get('page')) ?? 1 });
const search = ({ page }: { page: number }) => toSearch({ page: page === 1 ? undefined : page });

const LINK = 'text-teal-800 underline underline-offset-2';

/** Every SOS. New ones appear by themselves: the alerts above every ops page read the same list. */
export function SosList() {
  const [{ page }, change] = useUrlFilters(parse, search);
  const list = useSosList(page);
  const now = useNow(10_000);
  return (
    <Card>
      <CardHeader title="All alerts" description="Newest first. Each one is also emailed to the safety inbox and texted to the sender's emergency contact." />
      <ListState query={list} what="the SOS alerts" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No SOS alerts" />}>
        {({ items, meta }) => (
          <>
            <ul className="divide-y divide-slate-100">
              {items.map((sos) => (
                <SosRow key={sos.id} sos={sos} now={now} />
              ))}
            </ul>
            <Pagination {...meta} onPage={(next) => change({ page: next })} />
          </>
        )}
      </ListState>
    </Card>
  );
}

function SosRow({ sos, now }: { sos: Sos; now: number }) {
  const { person, ride, position } = sos;
  return (
    <li className="space-y-1 px-5 py-4 text-sm">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-medium text-slate-900">
          {person.full_name} ({ROLE_LABEL[person.role].toLowerCase()})
        </span>
        <span className="text-slate-500">{formatDateTime(sos.sent_at)}</span>
      </p>
      <p className="text-slate-700">
        <a href={`tel:${person.phone}`} className={LINK}>
          Call {person.phone}
        </a>
        , <UserRef id={person.id} />
      </p>
      <p className="break-words text-slate-700">
        {rideText(sos)}
        {ride && (
          <>
            .{' '}
            <Link href={`/ops/dispatch?rideId=${ride.id}`} className={LINK}>
              Ride #{ride.id}
            </Link>
            , now {humanize(ride.status).toLowerCase()}
          </>
        )}
      </p>
      <p className="text-slate-700">
        {placeText(position, now)}
        {position && (
          <>
            .{' '}
            <a href={mapUrl(position)} target="_blank" rel="noreferrer" className={LINK}>
              Open the map
            </a>
          </>
        )}
      </p>
      <p className="flex flex-wrap gap-2 pt-1">
        {deliveries(sos).map(({ text, tone }) => (
          <Badge key={text} tone={tone}>
            {text}
          </Badge>
        ))}
      </p>
    </li>
  );
}
