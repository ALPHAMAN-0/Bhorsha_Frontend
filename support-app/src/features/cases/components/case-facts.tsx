'use client';

import { Badge, StatusBadge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { DownloadButton } from '@/components/ui/download-button';
import { useSession } from '@/features/identity/hooks';
import { formatDateTime, formatTk, humanize } from '@/lib/format';
import { evidencePackUrl } from '@/features/cases/evidence';
import type { SupportCase } from '@/features/cases/types';

export function CaseFacts({ item }: { item: SupportCase }) {
  const { data: me } = useSession();
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            Case #{item.id} <StatusBadge status={item.status} /> <Badge>{humanize(item.type)}</Badge>
          </span>
        }
        actions={
          <>
            {item.ride_id && (
              <ButtonLink href={`/ops/dispatch?rideId=${item.ride_id}`} variant="secondary" size="sm">
                Dispatch for ride #{item.ride_id}
              </ButtonLink>
            )}
            <DownloadButton url={evidencePackUrl(item.id)} fileName={`case-${item.id}-evidence-pack.pdf`}>
              Evidence pack
            </DownloadButton>
          </>
        }
      />
      <CardBody className="space-y-4">
        <p className="text-sm whitespace-pre-wrap text-slate-800">{item.description}</p>
        <DetailList
          items={[
            { label: 'Reporter', value: `User #${item.reporter_id}` },
            { label: 'Reported person', value: item.subject_id ? `User #${item.subject_id}` : '—' },
            { label: 'Ride', value: item.ride_id ? `#${item.ride_id}` : '—' },
            { label: 'Assigned to', value: item.assigned_to === null ? 'Nobody yet' : item.assigned_to === me?.id ? 'Me' : `Officer #${item.assigned_to}` },
            { label: 'Amount claimed', value: item.amount_claimed_tk === null ? '—' : formatTk(Number(item.amount_claimed_tk)) },
            { label: 'Opened', value: formatDateTime(item.created_at) },
            { label: 'Resolution', value: item.resolution ?? '—' },
            { label: 'Resolved', value: formatDateTime(item.resolved_at) },
          ]}
        />
      </CardBody>
    </Card>
  );
}
