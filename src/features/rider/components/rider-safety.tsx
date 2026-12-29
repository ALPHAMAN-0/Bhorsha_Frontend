'use client';

import { ChevronRight, CircleCheck, Flag, KeyRound, type LucideIcon, MapPin, Phone, Siren, UserRound, Venus, Waves } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { useHydrated } from '@/components/ui/use-hydrated';
import { ContactForm } from '@/features/identity/components/contact-form';
import { useEmergencyContact, useGender } from '@/features/identity/hooks';
import { cn } from '@/lib/cn';
import { useLocationPermission } from '@/lib/use-location-permission';

/** R14 Safety: what makes an SOS work, and everything that protects a rider. */
export function RiderSafety() {
  const women = useGender().data?.women_only_sharing;
  return (
    <>
      <PageHeader title="Safety" description="Two steps make an SOS work better. The rest protects you on every ride." />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-5">
          <Steps />
          <Contact />
        </div>
        <Card aria-label="On every ride">
          <ul className="divide-y divide-line">
            <Row icon={Siren} title="SOS" href="/rider/sos">
              Hold the button for 1 second. Our safety team sees where you are.
            </Row>
            <Row icon={Phone} title="Call 999" href="tel:999">
              Police, fire service and ambulance. In danger, call first.
            </Row>
            <Row icon={KeyRound} title="Pickup PIN">
              Always on. The trip starts only when the driver has your PIN, so you are in the right vehicle.
            </Row>
            {women?.available && (
              <Row icon={Venus} title="Women-only shared rides" href="/account">
                {women.eligible ? 'You can choose them when you book.' : 'For women who have said so on their account page.'}
              </Row>
            )}
            <Row icon={Waves} title="Flood and road alerts" href="/rider/report-flood">
              See and send reports of deep water.
            </Row>
            <Row icon={Flag} title="Report a problem" href="/account/cases">
              A person reads every report. Your old reports are there too.
            </Row>
          </ul>
        </Card>
      </div>
    </>
  );
}

/** Counted from what is really set, not from what we wish. */
function Steps() {
  const contact = useEmergencyContact();
  const { permission, ask } = useLocationPermission();
  // The browser may hold the contact already, and the server did not have it.
  const isKnown = useHydrated() && !contact.isPending;
  if (!isKnown) return <Skeleton className="h-44 w-full" />;

  const steps = [
    {
      isDone: Boolean(contact.data),
      icon: UserRound,
      title: contact.data ? `${contact.data.name} gets a text message` : 'Add an emergency contact',
      text: contact.data ? 'When you press SOS, with a link that shows where you are.' : 'This person gets a text message when you press SOS.',
    },
    {
      isDone: permission === 'granted',
      icon: MapPin,
      title: permission === 'granted' ? 'Your location goes with an SOS' : 'Allow your location',
      text:
        permission === 'denied'
          ? 'It is blocked for this site. Allow it in the settings of your browser.'
          : permission === 'granted'
            ? 'This browser may share it.'
            : 'Then an SOS says at once where you are.',
      action:
        permission === 'prompt' || permission === 'unknown' ? (
          <Button size="sm" variant="secondary" onClick={() => void ask()}>
            Allow
          </Button>
        ) : null,
    },
  ];
  const done = steps.filter(({ isDone }) => isDone).length;

  return (
    <Card>
      <CardHeader title={done === steps.length ? 'You are ready for an SOS' : `${done} of ${steps.length} steps done`} />
      <CardBody>
        <ul className="space-y-4">
          {steps.map(({ isDone, icon, title, text, action }) => (
            <li key={title} className="flex items-center gap-3.5">
              <RoundIcon icon={isDone ? CircleCheck : icon} tone={isDone ? 'good' : 'warn'} />
              <Words title={title}>{text}</Words>
              {action}
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

function Contact() {
  const contact = useEmergencyContact();
  const isHydrated = useHydrated();
  if (contact.isError) return <ErrorAlert error={contact.error} title="Your emergency contact did not load" />;
  if (!isHydrated || contact.isPending) return <Skeleton className="h-96 w-full" />;
  return (
    <Card>
      <CardHeader title="Emergency contact" description="Someone who can help you fast: family, or a friend nearby." />
      <CardBody>
        <ContactForm contact={contact.data} />
      </CardBody>
    </Card>
  );
}

const TONES = { brand: 'bg-brand-pale text-brand', good: 'bg-good-pale text-good', warn: 'bg-warn-pale text-warn' };

const RoundIcon = ({ icon: Icon, tone = 'brand' }: { icon: LucideIcon; tone?: keyof typeof TONES }) => (
  <span className={cn('grid size-11 shrink-0 place-items-center rounded-full', TONES[tone])}>
    <Icon className="size-5" aria-hidden />
  </span>
);

const Words = ({ title, children }: { title: string; children: ReactNode }) => (
  <span className="min-w-0 flex-1">
    <span className="block text-sm font-semibold text-ink">{title}</span>
    <span className="block text-note text-muted">{children}</span>
  </span>
);

/** One line of the list. Without `href` it only tells. */
function Row({ icon, title, href, children }: { icon: LucideIcon; title: string; href?: string; children: ReactNode }) {
  const words = (
    <>
      <RoundIcon icon={icon} />
      <Words title={title}>{children}</Words>
      {href && <ChevronRight className="size-5 shrink-0 text-faint" aria-hidden />}
    </>
  );
  const line = 'flex items-center gap-3.5 px-5 py-4';
  return (
    <li>
      {href ? (
        <Link href={href} className={cn(line, 'transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus')}>
          {words}
        </Link>
      ) : (
        <div className={line}>{words}</div>
      )}
    </li>
  );
}
