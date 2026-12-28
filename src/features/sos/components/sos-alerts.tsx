'use client';

import { Phone, Siren } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { useSession } from '@/features/identity/hooks';
import { useRole } from '@/features/identity/use-role';
import { useNow } from '@/features/ops/use-now';
import { errorMessage } from '@/lib/api/errors';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { useSosWatch } from '../hooks';
import { ago, mapUrl, openAlerts, placeText, readSeen, rideText, saveSeen } from '../sos';
import type { Sos } from '../types';

/** On every ops page: each SOS of the last 30 minutes, until this officer has seen it. */
export function SosAlerts() {
  const role = useRole();
  const { data: user } = useSession();
  if (!user || (role !== 'ADMIN' && role !== 'SUPPORT')) return null;
  return <OpenAlerts key={user.id} officerId={user.id} />;
}

function OpenAlerts({ officerId }: { officerId: number }) {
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
  return (
    // Below the bar with the menu, which a wide screen has at the side.
    <section aria-label="SOS alerts" className="sticky top-31 z-20 mb-6 max-h-[40dvh] space-y-3 overflow-y-auto lg:top-4">
      {alerts.map((sos) => (
        <SosCard key={sos.id} sos={sos} now={now} onSeen={() => markSeen(sos.id)} />
      ))}
      {list.error && (
        <Alert tone="warning" title="New SOS alerts may be missing here">
          {errorMessage(list.error)}. This page keeps trying.
        </Alert>
      )}
    </section>
  );
}

const ACTION = 'inline-flex h-9 items-center gap-2 rounded-lg px-3 font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white';
const FILLED = cn(ACTION, 'bg-white text-rose-800 hover:bg-rose-50 focus-visible:outline-rose-800');

function SosCard({ sos, now, onSeen }: { sos: Sos; now: number; onSeen: () => void }) {
  const { person, ride, position } = sos;
  return (
    <div role="alert" className="flex gap-3 rounded-xl bg-rose-700 px-4 py-4 text-sm text-white shadow-lg sm:px-5">
      <Siren className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        <p className="text-base font-semibold">
          SOS from {person.full_name} ({ROLE_LABEL[person.role].toLowerCase()})
        </p>
        {/* Not read out again each time the minutes change. */}
        <p aria-live="off">
          <time dateTime={sos.sent_at} title={formatDateTime(sos.sent_at)}>
            Sent {ago(sos.sent_at, now)}
          </time>
          . {rideText(sos)}. {placeText(position, now)}.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          <a href={`tel:${person.phone}`} className={FILLED}>
            <Phone className="size-4" aria-hidden />
            Call {person.phone}
          </a>
          {position && (
            <a href={mapUrl(position)} target="_blank" rel="noreferrer" className={FILLED}>
              Open the map
            </a>
          )}
          {ride && (
            <Link href={`/ops/dispatch?rideId=${ride.id}`} className={FILLED}>
              Ride #{ride.id}
            </Link>
          )}
          <button type="button" onClick={onSeen} className={cn(ACTION, 'border border-rose-300 hover:bg-rose-800')}>
            Seen
          </button>
        </div>
      </div>
    </div>
  );
}
