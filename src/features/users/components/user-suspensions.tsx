'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { ListState } from '@/features/ops/list';
import { formatDateTime } from '@/lib/format';
import { type UserSuspension, useUserSuspensions } from '../suspensions';

const LIFTED: Record<string, string> = { STRIKE_REVOKED: 'a strike was revoked', APPEAL_ACCEPTED: 'an appeal was accepted' };

/** The suspensions three strikes led to. One set by hand on the account has no row here. */
export function UserSuspensions({ userId, endedByHand = false }: { userId: number; endedByHand?: boolean }) {
  const [page, setPage] = useState(1);
  const suspensions = useUserSuspensions(userId, page);
  return (
    <Card>
      <CardHeader title={`Suspensions of user #${userId}`} description="Three strikes that count start one. It ends after 7 days, or when a strike behind it goes." />
      <ListState query={suspensions} what="the suspensions" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="Never suspended for strikes" />}>
        {({ items, meta }) => (
          <>
            <ul className="divide-y divide-slate-100">
              {items.map((item) => (
                <li key={item.id} className="space-y-1 px-5 py-3 text-sm">
                  <p className="flex flex-wrap items-center gap-2 text-slate-900">
                    {formatDateTime(item.startsAt)} to {formatDateTime(item.liftedAt ?? item.endsAt)} <State item={item} endedByHand={endedByHand} />
                  </p>
                  <p className="text-xs text-slate-500">
                    For strikes {item.strikeIds.map((id) => `#${id}`).join(', ')}
                    {item.liftedAt && `. Ended early: ${LIFTED[item.liftedReason ?? ''] ?? item.liftedReason}`}
                  </p>
                </li>
              ))}
            </ul>
            {meta.total > meta.limit && <Pagination {...meta} onPage={setPage} />}
          </>
        )}
      </ListState>
    </Card>
  );
}

function State({ item, endedByHand }: { item: UserSuspension; endedByHand: boolean }) {
  if (item.liftedAt) return <Badge tone="green">Lifted</Badge>;
  if (!item.active) return <Badge>Over</Badge>;
  // The API keeps calling it active after an Admin ended it on the account.
  return endedByHand ? <Badge tone="green">Ended by an Admin</Badge> : <Badge tone="amber">Running</Badge>;
}
