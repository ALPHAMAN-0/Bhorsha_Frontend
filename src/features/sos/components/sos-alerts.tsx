'use client';

import { Phone, Siren } from 'lucide-react';
import Link from 'next/link';
import { createContext, type ReactNode, use, useLayoutEffect, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { useSession } from '@/features/identity/hooks';
import { useNow } from '@/features/ops/use-now';
import { errorMessage } from '@/lib/api/errors';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { useSosWatch } from '../hooks';
import { ago, mapUrl, openAlerts, placeText, readSeen, rideText, saveSeen } from '../sos';
import type { Sos } from '../types';

/** Each SOS of the last 30 minutes, until this officer has seen it. */
export function SosAlerts({ onMap = false }: { onMap?: boolean }) {
  const { data: user } = useSession();
  if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPPORT')) return null;
  return <OpenAlerts key={user.id} officerId={user.id} onMap={onMap} />;
}

const TakeOver = createContext<(onMap: boolean) => void>(() => {});

/** The ops pages under the bar with the alerts. No page can hide it: only cards on a map take its place (SosOnMap). */
export function SosFrame({ bar, children }: { bar: ReactNode; children: ReactNode }) {
  const [onMap, setOnMap] = useState(false);
  return (
    <TakeOver value={setOnMap}>
      {!onMap && bar}
      {children}
    </TakeOver>
  );
}

/** The alerts as cards on a map, for as long as that map is there. */
export function SosOnMap() {
  const takeOver = use(TakeOver);
  useLayoutEffect(() => {
    takeOver(true);
    return () => takeOver(false);
  }, [takeOver]);
  return <SosAlerts onMap />;
}

function OpenAlerts({ officerId, onMap }: { officerId: number; onMap: boolean }) {
  const list = useSosWatch();
  const now = useNow(10_000);
  const [seen, setSeen] = useState(() => readSeen(officerId));
  const markSeen = (id: number) => {
    const ids = [...seen, id];
    setSeen(ids);
    saveSeen(officerId, ids);
  };

  const alerts = now ? openAlerts(list.data?.items ?? [], seen, now) : [];
  if (alerts.length === 0 && !list.error) return null;
  const Shape = onMap ? SosCard : SosBar;
  return (
    <section
      aria-label="SOS alerts"
      className={cn(
        'max-h-[40dvh] divide-y overflow-y-auto shadow-float',
        onMap
          ? 'divide-line rounded-2xl bg-white'
          : // The bar stays in sight, below the menu bar of a narrow screen.
            'sticky top-31 z-20 mb-6 divide-danger/15 rounded-xl bg-danger-pale lg:top-4',
      )}
    >
      {alerts.map((sos) => (
        <Shape key={sos.id} sos={sos} now={now}>
          <Actions sos={sos} onMap={onMap} onSeen={() => markSeen(sos.id)} />
        </Shape>
      ))}
      {list.error && (
        <Alert tone="warning" title="New SOS alerts may be missing here" className="rounded-none">
          {errorMessage(list.error)}. This page keeps trying.
        </Alert>
      )}
    </section>
  );
}

interface ShapeProps {
  sos: Sos;
  now: number;
  children: ReactNode;
}

const OpenAlert = ({ id, className }: { id: number; className?: string }) => (
  <ButtonLink href={`/ops/sos?alert=${id}`} variant="danger" className={className}>
    Open alert
  </ButtonLink>
);

/** Not read out again each time the minutes change. */
const Sent = ({ at, children }: { at: string; children: ReactNode }) => (
  <time dateTime={at} title={formatDateTime(at)} aria-live="off">
    {children}
  </time>
);

function SosBar({ sos, now, children }: ShapeProps) {
  const { person, position } = sos;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 text-note text-muted sm:flex-nowrap">
      <Siren className="hidden size-6 shrink-0 self-start text-danger sm:block" aria-hidden />
      <div className="min-w-0 flex-1 basis-full space-y-1 sm:basis-auto">
        <p className="text-sm font-semibold text-danger">
          SOS from {person.full_name} ({ROLE_LABEL[person.role].toLowerCase()})
        </p>
        <p aria-live="off">
          <Sent at={sos.sent_at}>Sent {ago(sos.sent_at, now)}</Sent>. {rideText(sos)}. {placeText(position, now)}.
        </p>
        {children}
      </div>
      <OpenAlert id={sos.id} className="max-sm:w-full" />
    </div>
  );
}

function SosCard({ sos, now, children }: ShapeProps) {
  const { person, ride } = sos;
  const who = `${person.full_name} (${ROLE_LABEL[person.role].toLowerCase()})`;
  return (
    <div role="alert" className="space-y-1.5 p-4 text-note text-muted sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <Badge tone="red">SOS</Badge>
        <Sent at={sos.sent_at}>{ago(sos.sent_at, now)}</Sent>
      </div>
      <p className="text-card font-semibold text-ink">{ride ? `Ride ${ride.id}` : who}</p>
      <p>
        {ride && `${who}. `}
        {rideText(sos)}
      </p>
      {children}
      <OpenAlert id={sos.id} className="mt-2 w-full" />
    </div>
  );
}

const LINK = 'inline-flex min-h-8 items-center gap-1.5 rounded font-semibold text-danger underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-danger';

/** What an officer may have to do at once, without opening the alert first. On a map, the alert has its pin. */
function Actions({ sos: { person, position, ride }, onMap, onSeen }: { sos: Sos; onMap: boolean; onSeen: () => void }) {
  return (
    <div className="flex flex-wrap gap-x-5 text-sm">
      <a href={`tel:${person.phone}`} className={LINK}>
        <Phone className="size-4" aria-hidden />
        Call {person.phone}
      </a>
      {position && !onMap && (
        <a href={mapUrl(position)} target="_blank" rel="noreferrer" className={LINK}>
          Open the map
        </a>
      )}
      {ride && (
        <Link href={`/ops/dispatch?rideId=${ride.id}`} className={LINK}>
          Ride #{ride.id}
        </Link>
      )}
      <button type="button" onClick={onSeen} className={LINK}>
        Seen
      </button>
    </div>
  );
}
