'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { endedEarly } from '@/features/identity/suspensions';
import type { Suspension } from '@/features/identity/types';
import { ListState } from '@/features/ops/list';
import { useRead } from '@/lib/api/use-read';
import { formatDateTime } from '@/lib/format';
import { suspensionsRead } from '../reads';

/** The pauses (the API says suspensions) that three strikes led to. One set by hand on the account has no row here. */
export function UserSuspensions({ userId }: { userId: number }) {
  const [page, setPage] = useState(1);
  const suspensions = useRead(suspensionsRead(userId, page));
  return (
    <Card>
      <CardHeader title="Pauses for strikes" description="Three strikes that count start one. It ends after 7 days, or when a strike behind it goes." />
      <ListState query={suspensions} what="the pauses" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="Never paused for strikes" />}>
        {({ items, meta }) => (
          <>
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <Row key={item.id} item={item} />
              ))}
            </ul>
            {meta.total > meta.limit && <Pagination {...meta} onPage={setPage} />}
          </>
        )}
      </ListState>
    </Card>
  );
}

function Row({ item }: { item: Suspension }) {
  const early = endedEarly(item);
  return (
    <li className="space-y-1 px-5 py-3 text-sm">
      <p className="flex flex-wrap items-center gap-2 text-ink">
        {formatDateTime(item.startsAt)} to {formatDateTime(item.liftedAt ?? item.endsAt)}
        {item.active ? <Badge tone="amber">Running</Badge> : early ? <Badge tone="green">Ended early</Badge> : <Badge>Over</Badge>}
      </p>
      <p className="text-note text-muted">
        For strikes {item.strikeIds.map((id) => `#${id}`).join(', ')}
        {early && `. Ended early: ${early}`}
      </p>
    </li>
  );
}
