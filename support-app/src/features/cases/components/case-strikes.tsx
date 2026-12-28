'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { TBody, TD, TH, THead, Table } from '@/components/ui/table';
import { useCreateStrike, useStrikesOfUser } from '@/features/cases/hooks';
import type { Strike, SupportCase } from '@/features/cases/types';
import { formatDateTime } from '@/lib/format';
import { SuccessMessage } from './case-actions';

export function CaseStrikes({ item }: { item: SupportCase }) {
  const userId = item.subject_id;
  const strikes = useStrikesOfUser(userId);
  const create = useCreateStrike(userId ?? 0);
  const [reason, setReason] = useState('');
  const own = (strikes.data ?? []).filter((strike) => strike.case_id === item.id);
  const live = own.some((strike) => strike.status === 'ACTIVE');

  return (
    <Card>
      <CardHeader title="Strikes" description="A strike can only come from an upheld case, against its reported person." />
      {userId === null ? (
        <EmptyState title="No reported person" description="This case names nobody, so it cannot lead to a strike." />
      ) : strikes.isPending ? (
        <CardBody><Skeleton className="h-10 w-full" /></CardBody>
      ) : strikes.error ? (
        <CardBody><ErrorAlert error={strikes.error} title="Could not load the strikes" /></CardBody>
      ) : (
        <>
          {own.length === 0 ? <EmptyState title="No strike for this case" /> : <StrikeTable strikes={own} />}
          <CardBody className="space-y-4 border-t border-slate-100">
            <ButtonLink href={`/ops/strikes?userId=${userId}`} variant="secondary" size="sm">All strikes of user #{userId}</ButtonLink>
            {create.isSuccess && !create.isPending && <SuccessMessage>Strike issued.</SuccessMessage>}
            {item.status === 'UPHELD' && !live && (
              <form className="space-y-3" onSubmit={(event) => {
                event.preventDefault();
                create.mutate({ caseId: item.id, userId, reason: reason.trim() }, { onSuccess: () => setReason('') });
              }}>
                {create.error && <ErrorAlert error={create.error} title="The strike was refused" />}
                <Field label={`Issue a strike against user #${userId}`}>
                  <Input value={reason} required maxLength={2000} onChange={(event) => setReason(event.target.value)} />
                </Field>
                <Button type="submit" variant="danger" loading={create.isPending} disabled={!reason.trim()}>Issue strike</Button>
              </form>
            )}
          </CardBody>
        </>
      )}
    </Card>
  );
}

function StrikeTable({ strikes }: { strikes: Strike[] }) {
  return (
    <Table>
      <THead><tr><TH>Strike</TH><TH>Status</TH><TH>Reason</TH><TH>Issued by</TH><TH>Expires</TH></tr></THead>
      <TBody>{strikes.map((strike) => (
        <tr key={strike.id}>
          <TD>#{strike.id}</TD><TD><StatusBadge status={strike.status} /></TD><TD className="max-w-xs">{strike.reason}</TD>
          <TD>Officer #{strike.issued_by}</TD><TD>{formatDateTime(strike.expires_at)}</TD>
        </tr>
      ))}</TBody>
    </Table>
  );
}
