'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { useVerifyDriver } from '@/features/identity/hooks';
import { type DriverReview, userStatus } from '@/features/identity/types';
import { ReasonDialog } from '@/features/ops/reason-dialog';
import { formatDateTime } from '@/lib/format';
import { useDriver, useDriverDocuments } from '../documents';
import { DriverPapers } from './driver-papers';

/** One driver (Admin): their papers, then the decision whether they may drive. */
export function OpsDriver({ id }: { id: number }) {
  const { data: driver, error, isPending } = useDriver(id);
  if (isPending) return <Skeleton className="h-64 w-full" />;
  if (error) return <ErrorAlert error={error} title="Could not load the driver" />;
  if (!driver) return <EmptyState title={`Driver #${id} was not found`} description="Check the number, or look for them in the list." />;
  return (
    <div className="space-y-6">
      <DriverFacts driver={driver} />
      <DriverPapers driverId={id} />
    </div>
  );
}

function DriverFacts({ driver }: { driver: DriverReview }) {
  const verify = useVerifyDriver();
  const papers = useDriverDocuments(driver.userId).data;
  const [dialog, setDialog] = useState<'verify' | 'reject' | null>(null);
  const account = userStatus(driver.user);
  const complete = papers !== undefined && papers.approved === papers.required;

  const close = () => setDialog(null);
  const open = (which: 'verify' | 'reject') => {
    verify.reset();
    setDialog(which);
  };

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {driver.user.fullName} <StatusBadge status={driver.verification} />
            {account !== 'ACTIVE' && <StatusBadge status={account} label={`Account ${account.toLowerCase()}`} />}
          </span>
        }
        actions={
          <>
            {driver.verification !== 'VERIFIED' && (
              <Button size="sm" onClick={() => open('verify')}>
                Verify driver
              </Button>
            )}
            {driver.verification !== 'REJECTED' && (
              <Button variant="secondary" size="sm" onClick={() => open('reject')}>
                {driver.verification === 'VERIFIED' ? 'Take verification back' : 'Reject driver'}
              </Button>
            )}
          </>
        }
      />
      <CardBody className="space-y-4">
        {driver.rejectionReason && (
          <Alert tone="error" title="Rejected">
            {driver.rejectionReason}
          </Alert>
        )}
        <DetailList
          items={[
            { label: 'Phone', value: driver.user.phone },
            { label: 'Licence number', value: driver.licenceNo },
            { label: 'Papers approved', value: papers ? `${papers.approved} of ${papers.required}` : '—' },
            { label: 'Now', value: <StatusBadge status={driver.status} /> },
            { label: 'Signed up', value: formatDateTime(driver.createdAt) },
            { label: 'Last decision', value: driver.reviewedAt ? `${formatDateTime(driver.reviewedAt)} by user #${driver.reviewedBy}` : 'None yet' },
            {
              label: 'Account',
              value: (
                <Link href={`/ops/users/${driver.userId}`} className="text-teal-800 underline underline-offset-2">
                  User #{driver.userId}
                </Link>
              ),
            },
          ]}
        />
      </CardBody>

      {dialog === 'verify' && (
        <Dialog
          open
          onClose={close}
          title={`Verify ${driver.user.fullName}?`}
          footer={
            <>
              <Button variant="secondary" onClick={close} disabled={verify.isPending}>
                Cancel
              </Button>
              <Button
                loading={verify.isPending}
                onClick={() => verify.mutate({ id: driver.userId, input: { verification: 'VERIFIED' } }, { onSuccess: close })}
              >
                {complete ? 'Verify' : 'Verify anyway'}
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-600">They can go online and take passengers right away.</p>
          {!complete && (
            <Alert tone="warning" title="Not every paper is approved">
              {papers ? `${papers.approved} of ${papers.required} papers are approved.` : 'The papers did not load.'} Verify only if you have checked the rest
              yourself.
            </Alert>
          )}
          <ErrorAlert error={verify.error} title="The driver was not verified" />
        </Dialog>
      )}
      {dialog === 'reject' && (
        <ReasonDialog
          title={driver.verification === 'VERIFIED' ? `Take verification back from ${driver.user.fullName}?` : `Reject ${driver.user.fullName}?`}
          description="They cannot go online until they are verified again."
          hint="The driver sees this."
          minLength={1}
          maxLength={1000}
          action={driver.verification === 'VERIFIED' ? 'Take back' : 'Reject'}
          pending={verify.isPending}
          error={verify.error}
          onClose={close}
          onSubmit={(rejectionReason) => verify.mutate({ id: driver.userId, input: { verification: 'REJECTED', rejectionReason } }, { onSuccess: close })}
        />
      )}
    </Card>
  );
}
