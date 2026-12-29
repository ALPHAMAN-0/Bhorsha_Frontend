'use client';

import { Badge, StatusBadge, type Tone } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import type { CaseType } from '@/features/cases/types';
import { useSession } from '@/features/identity/hooks';
import { ListState } from '@/features/ops/list';
import { useNow } from '@/features/ops/use-now';
import { UserRef } from '@/features/ops/user-ref';
import { useRead } from '@/lib/api/use-read';
import { formatWait, humanize } from '@/lib/format';
import { casesFor } from '../dashboard';
import { casesToDoRead } from '../reads';

/** The most urgent kind stands out. */
const TYPE_TONE: Record<CaseType, Tone> = { SAFETY: 'red', OVERCHARGE: 'amber', CONDUCT: 'gray', OTHER: 'gray' };
const ROWS = 5;

export function WaitingCases() {
  const { data: user } = useSession();
  const cases = useRead(casesToDoRead, { refetchInterval: 60_000, select: (all) => casesFor(user?.id ?? 0, all) });
  const now = useNow(60_000);
  return (
    <Card>
      <ListState query={cases} what="the cases" isEmpty={(mine) => mine.length === 0} empty={<EmptyState title="No case is waiting for you" />}>
        {(mine) => (
          <Table>
            <THead>
              <tr>
                <TH>Case</TH>
                <TH>Type</TH>
                <TH>About</TH>
                <TH>Ride</TH>
                <TH>Waiting</TH>
                <TH>Status</TH>
                <TH>
                  <span className="sr-only">Open</span>
                </TH>
              </tr>
            </THead>
            <TBody>
              {mine.slice(0, ROWS).map(({ id, type, subject_id, ride_id, created_at, status }) => (
                <tr key={id}>
                  <TD>Case {id}</TD>
                  <TD>
                    <Badge tone={TYPE_TONE[type]}>{humanize(type)}</Badge>
                  </TD>
                  <TD>{subject_id ? <UserRef id={subject_id} /> : '—'}</TD>
                  <TD>{ride_id ? `Ride ${ride_id}` : '—'}</TD>
                  <TD>{now ? formatWait(created_at, now) : ''}</TD>
                  <TD>
                    <StatusBadge status={status} />
                  </TD>
                  <TD className="text-right">
                    <TextLink href={`/ops/cases/${id}`} aria-label={`View case ${id}`}>
                      View
                    </TextLink>
                  </TD>
                </tr>
              ))}
            </TBody>
          </Table>
        )}
      </ListState>
    </Card>
  );
}
