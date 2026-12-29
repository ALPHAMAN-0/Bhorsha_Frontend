'use client';

import { useQuery } from '@tanstack/react-query';
import { Waves } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { ErrorAlert } from '@/components/ui/alert';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, Spinner } from '@/components/ui/feedback';
import { FloodReportForm } from '@/features/flood/components/flood-report-form';
import { FloodRow } from '@/features/flood/components/flood-watch';
import { useNearbyFloods } from '@/features/flood/hooks';
import { currentPosition } from '@/lib/geo';
import { useTripPlan } from '../trip-plan';

/** R12 Report deep water, and see what others have reported near here. */
export function ReportFlood() {
  return (
    <>
      <PageHeader title="Deep water" description="Help the next rider. A report is shown to riders and drivers nearby for 3 hours." />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader title="Report deep water here" />
          <CardBody>
            <FloodReportForm />
          </CardBody>
        </Card>
        <NearbyReports />
      </div>
    </>
  );
}

function NearbyReports() {
  // Around this device. When the browser does not say where that is, around the pickup that was chosen.
  const here = useQuery({ queryKey: ['device-position'], queryFn: currentPosition, staleTime: 60_000, retry: false });
  const { pickup } = useTripPlan();
  const near = here.data ?? pickup;
  const floods = useNearbyFloods(near);

  return (
    <Card>
      <CardHeader title="Reported near you" description="Are you there? Say if the water is still deep. Bikes are not sent through confirmed water." />
      <CardBody>
        {!near ? (
          here.isPending ? (
            <Spinner label="Looking where you are" />
          ) : (
            <EmptyState
              icon={<Waves className="size-5" aria-hidden />}
              title="We do not know where you are"
              description="Allow your location in the browser, or choose a pickup first. Then you see the reports near you."
            />
          )
        ) : floods.isError ? (
          <ErrorAlert error={floods.error} title="The reports did not load" />
        ) : floods.isPending ? (
          <Spinner label="Loading the reports" />
        ) : floods.data.length === 0 ? (
          <EmptyState icon={<Waves className="size-5" aria-hidden />} title="No deep water reported near you" />
        ) : (
          <ul className="divide-y divide-line">
            {floods.data.map((report) => (
              <FloodRow key={report.id} report={report} />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
