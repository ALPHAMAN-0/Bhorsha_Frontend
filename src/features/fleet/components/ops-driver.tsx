'use client';

import { PageHeader } from '@/components/layout/page-header';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { ChoiceCards, Field, FieldSet, Textarea } from '@/components/ui/field';
import { TextLink } from '@/components/ui/text-link';
import { useVerifyDriver } from '@/features/identity/hooks';
import { type DriverReview, userStatus } from '@/features/identity/types';
import { UserStatusBadge } from '@/features/users/components/user-status-badge';
import { useRead } from '@/lib/api/use-read';
import { firstName, formatDateTime } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { formatPhone } from '@/lib/phone';
import type { DriverDocuments } from '../documents';
import { driverRead, papersRead } from '../reads';
import { REASON_MAX, VEHICLE_LABEL, VEHICLE_SEATS } from '../types';
import { DriverPapers } from './driver-papers';
import { VERIFICATION_BADGE } from './ops-drivers';

const ALL_DRIVERS = { href: '/ops/drivers', label: 'All drivers' };

/** O13 (Admin): one driver, their papers, and the decision whether they may drive. */
export function OpsDriver({ id }: { id: number }) {
  const { data: driver, error, isPending } = useRead(driverRead(id));
  const papers = useRead(papersRead(id)).data;
  if (isPending) return <DriverSkeleton />;
  if (error || !driver) {
    return (
      <>
        <PageHeader title={`Driver #${id}`} back={ALL_DRIVERS} />
        {error ? (
          <ErrorAlert error={error} title="Could not load the driver" />
        ) : (
          <EmptyState title={`Driver #${id} was not found`} description="Check the number, or look for them in the list." />
        )}
      </>
    );
  }
  const { label, tone } = VERIFICATION_BADGE[driver.verification];
  const kinds = [...new Set(papers?.vehicles?.map((vehicle) => VEHICLE_LABEL[vehicle.type]))].join(' and ');
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {driver.user.fullName} <Badge tone={tone}>{label}</Badge>
            {userStatus(driver.user) !== 'ACTIVE' && <UserStatusBadge user={driver.user} />}
          </span>
        }
        description={`${kinds ? `${kinds} driver` : 'Driver'}, applied ${formatDateTime(driver.createdAt)}`}
        back={ALL_DRIVERS}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[5fr_3fr]">
        <DriverPapers driverId={id} />
        <div className="space-y-6">
          <Details driver={driver} papers={papers} />
          {/* The key: after a decision, the form starts again with what can be decided now. */}
          <Decide key={driver.verification} driver={driver} papers={papers} />
        </div>
      </div>
    </>
  );
}

export function DriverSkeleton() {
  return (
    <>
      <PageHeader title={<Skeleton className="h-8 w-56" />} description={<Skeleton className="h-4.5 w-64" />} back={ALL_DRIVERS} />
      <div className="grid items-start gap-6 xl:grid-cols-[5fr_3fr]">
        <Skeleton className="h-150 w-full" />
        <Skeleton className="h-150 w-full" />
      </div>
    </>
  );
}

function Details({ driver, papers }: { driver: DriverReview; papers: DriverDocuments | undefined }) {
  return (
    <Card>
      <CardHeader title="Details" />
      <CardBody>
        <DetailList
          items={[
            { label: 'Phone', value: formatPhone(driver.user.phone) },
            { label: 'Licence number', value: driver.licenceNo },
            ...(papers?.vehicles ?? []).map((vehicle) => ({
              label: `${VEHICLE_LABEL[vehicle.type]}, ${VEHICLE_SEATS[vehicle.type]} ${VEHICLE_SEATS[vehicle.type] === 1 ? 'seat' : 'seats'}`,
              value: vehicle.reg_no,
            })),
            { label: 'Papers that are right', value: papers ? `${papers.approved} of ${papers.required}` : '—' },
            { label: 'Now', value: driver.status === 'ONLINE' ? 'Online' : 'Offline' },
            ...(driver.reviewedAt ? [{ label: 'Last decision', value: `${formatDateTime(driver.reviewedAt)} by user #${driver.reviewedBy}` }] : []),
            { label: 'Account', value: <TextLink href={`/ops/users/${driver.userId}`}>User #{driver.userId}</TextLink> },
          ]}
        />
      </CardBody>
    </Card>
  );
}

function Decide({ driver, papers }: { driver: DriverReview; papers: DriverDocuments | undefined }) {
  const verify = useVerifyDriver();
  const approved = driver.verification === 'VERIFIED';
  const form = useForm(() => import('../forms').then((rules) => rules.decideForm), { verification: approved ? 'REJECTED' : 'VERIFIED', rejectionReason: '' });
  const name = firstName(driver.user.fullName);
  const approving = form.values.verification === 'VERIFIED';
  const missing = papers ? papers.required - papers.approved : 0;

  return (
    <Card>
      <CardHeader title="Decide" />
      <CardBody>
        <form
          className="space-y-5"
          {...form.sendTo(({ verification, rejectionReason }) =>
            verify.mutateAsync({ id: driver.userId, input: verification === 'REJECTED' ? { verification, rejectionReason } : { verification } }),
          )}
        >
          {driver.rejectionReason && (
            <Alert tone="error" title="Rejected">
              {driver.rejectionReason}
            </Alert>
          )}
          <FieldSet label={<span className="sr-only">Your decision</span>}>
            <ChoiceCards
              name="verification"
              value={form.values.verification}
              onChange={(verification) => form.set('verification', verification)}
              // The API refuses a decision that changes nothing.
              options={[
                ...(approved ? [] : [{ value: 'VERIFIED' as const, title: 'Approve', text: `${name} can go online at once` }]),
                ...(driver.verification === 'REJECTED'
                  ? []
                  : [{ value: 'REJECTED' as const, title: approved ? 'Take the approval back' : 'Reject', text: 'You must give a reason' }]),
              ]}
            />
          </FieldSet>
          {approving && missing > 0 && (
            <Alert tone="warning" title={`${missing} of ${papers?.required} papers are not right yet`}>
              Approve only if you have checked them yourself.
            </Alert>
          )}
          {!approving && (
            <Field label="Reason" hint={`${name} will see this`} error={form.problem('rejectionReason')}>
              <Textarea maxLength={REASON_MAX} {...form.text('rejectionReason')} />
            </Field>
          )}
          <ErrorAlert error={form.error} title="Not saved" />
          <Button type="submit" size="lg" className="w-full" variant={approving ? 'primary' : 'danger'} loading={form.busy}>
            {approving ? `Approve ${name}` : approved ? 'Take the approval back' : `Reject ${name}`}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
