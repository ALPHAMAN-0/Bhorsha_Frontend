import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Drive with Bhorsha Ride' };

/** Where the driver app is hosted; without it the page only explains. */
const DRIVER_APP_URL = process.env.NEXT_PUBLIC_DRIVER_APP_URL;

export default function DriverHomePage() {
  return (
    <>
      <PageHeader title="Drive with Bhorsha Ride" description="Your rides are in the driver app. This site shows your earnings and account." />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Driver app" />
          <CardBody className="space-y-4 text-sm text-slate-600">
            <p>Go online, answer offers, pick up riders with their PIN, share your route and send your papers for the check.</p>
            {DRIVER_APP_URL ? (
              <ButtonLink href={DRIVER_APP_URL}>Open the driver app</ButtonLink>
            ) : (
              <p className="font-medium text-slate-900">Use the same phone number and password there.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Earnings" />
          <CardBody className="space-y-4 text-sm text-slate-600">
            <p>What you earned, the commission you owe on cash fares, and paying it by bKash.</p>
            <ButtonLink href="/driver/earnings" variant="secondary">
              See my earnings
            </ButtonLink>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
