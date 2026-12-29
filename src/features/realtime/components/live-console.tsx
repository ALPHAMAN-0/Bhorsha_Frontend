'use client';

import { keepPreviousData } from '@tanstack/react-query';
import { List, Map as MapIcon, Wifi, WifiOff, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/field';
import { TextLink } from '@/components/ui/text-link';
import { useRole } from '@/features/identity/use-role';
import { FilterChips } from '@/features/ops/list';
import { RowsSkeleton } from '@/features/ops/list-skeleton';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { SosOnMap } from '@/features/sos/components/sos-alerts';
import { useSosList } from '@/features/sos/hooks';
import { liveFloodsRead } from '@/features/zones/reads';
import { useRead } from '@/lib/api/use-read';
import { activeRides, onlineDrivers, waitsForDriver } from '../live-state';
import {
  cityText,
  driverPinId,
  driverPins,
  floodPins,
  liveFiltersToSearch,
  parseLiveFilters,
  type Pin,
  type PinKind,
  pinsToShow,
  riderPins,
  type Show,
  sosPins,
} from '../live-view';
import { waitingRidesRead } from '../reads';
import { type ConnectionStatus, useOpsLive } from '../use-ops-live';
import { LiveCanvas, LiveFrame } from './live-frame';
import { LiveTables } from './live-tables';
import { PIN_PICTURE } from './pin-pictures';

const LiveMap = dynamic(() => import('./live-map').then((module) => module.LiveMap), {
  ssr: false,
  loading: () => <Skeleton className="absolute inset-0 rounded-none" />,
});

const CONNECTION: Record<ConnectionStatus, { label: string; tone: Tone }> = {
  connecting: { label: 'Connecting', tone: 'amber' },
  live: { label: 'Live', tone: 'green' },
  reconnecting: { label: 'Reconnecting', tone: 'amber' },
  unavailable: { label: 'Not connected', tone: 'red' },
};

const VIEW_OPTIONS = [
  { value: 'map', label: <><MapIcon className="size-4" aria-hidden /> Map</> },
  { value: 'list', label: <><List className="size-4" aria-hidden /> List</> },
] as const;

const CHIPS: ReadonlyArray<{ value: Show; label: string }> = [
  { value: 'free', label: 'Free drivers' },
  { value: 'busy', label: 'On a ride' },
  { value: 'sos', label: 'SOS' },
  { value: 'flood', label: 'Flooded roads' },
];

const LEGEND: ReadonlyArray<[PinKind, string]> = [
  ['free', 'Free driver'],
  ['busy', 'On a ride'],
  ['rider', 'Waiting rider'],
  ['flood', 'Flooded road'],
  ['sos', 'SOS'],
];

/** O03: where the drivers, the waiting riders, the deep water and the alerts are, as they change. */
export function LiveConsole() {
  const { state, status, socketError, error, refetch, isRefetching } = useOpsLive();
  const now = useNow(15_000);
  const admin = useRole() === 'ADMIN';
  const [{ view, show }, change] = useUrlFilters(parseLiveFilters, liveFiltersToSearch);
  const [chosenId, choose] = useState<string | null>(null);

  const drivers = useMemo(() => onlineDrivers(state), [state]);
  const rides = useMemo(() => activeRides(state), [state]);
  const waitingIds = rides.filter(waitsForDriver).map(({ rideId }) => rideId);
  const waiting = useRead(waitingRidesRead(waitingIds), { enabled: waitingIds.length > 0, placeholderData: keepPreviousData });
  const floods = useRead(liveFloodsRead, { refetchInterval: 60_000 });
  // The alerts on the map keep this list up to date.
  const sos = useSosList(1);
  const pins = useMemo(
    () =>
      pinsToShow(
        [
          ...floodPins(floods.data?.items ?? [], now),
          ...driverPins(drivers, admin, now),
          ...riderPins(waiting.data ?? [], rides, now),
          ...sosPins(sos.data?.items ?? [], now),
        ],
        show,
      ),
    [floods.data, drivers, admin, waiting.data, rides, sos.data, now, show],
  );
  const ready = state.loaded && !floods.isLoading && !waiting.isLoading && !sos.isLoading;
  const chosen = pins.find(({ id }) => id === chosenId);

  return (
    <LiveFrame
      fill={view === 'map'}
      numbers={state.loaded ? cityText(rides, drivers, now) : error ? 'The numbers are not known' : undefined}
      actions={
        <>
          <span role="status" className="self-center">
            <Badge tone={CONNECTION[status].tone}>
              {status === 'live' ? <Wifi className="size-3" aria-hidden /> : <WifiOff className="size-3" aria-hidden />}
              {CONNECTION[status].label}
            </Badge>
          </span>
          <Segmented name="view" label="Show as" value={view} options={VIEW_OPTIONS} onChange={(next) => change({ view: next })} />
        </>
      }
    >
      {status !== 'live' && socketError && (
        <Alert tone="warning" title="Live updates are paused" className="mb-4">
          {socketError}. The page tries again by itself. Until then it reads the positions every 10 seconds.
        </Alert>
      )}
      {error && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <ErrorAlert error={error} title={state.loaded ? 'These numbers may be old' : 'Could not load the drivers and rides'} className="flex-1" />
          <Button variant="secondary" loading={isRefetching} onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}

      {view === 'map' ? (
        <LiveCanvas>
          <LiveMap pins={pins} fit={ready ? (show ?? 'all') : null} chosenId={chosenId} onChoose={choose} />
          {/* Between the boxes a hand still reaches the map. The last line belongs to the name of the map's maker. */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 p-3 pb-7 *:*:pointer-events-auto sm:p-5 sm:pb-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <FilterChips
                label="What the map shows"
                all="All"
                value={show}
                options={CHIPS}
                onChange={(next) => {
                  change({ show: next });
                  choose(null);
                }}
              />
              <div className="w-full sm:w-90">
                <SosOnMap />
              </div>
            </div>
            <div className="flex flex-col items-start gap-3 max-sm:pr-12">
              {chosen && <PinCard pin={chosen} onClose={() => choose(null)} />}
              <Legend />
            </div>
          </div>
        </LiveCanvas>
      ) : state.loaded ? (
        <LiveTables
          drivers={drivers}
          rides={rides}
          now={now}
          onShow={(driverId) => {
            change({ view: 'map', show: undefined });
            choose(driverPinId(driverId));
          }}
        />
      ) : (
        !error && (
          <Card aria-busy>
            <RowsSkeleton rows={6} />
          </Card>
        )
      )}
    </LiveFrame>
  );
}

function PinCard({ pin, onClose }: { pin: Pin; onClose: () => void }) {
  return (
    <section aria-label={pin.title} className="w-full max-w-90 rounded-2xl bg-white p-4 shadow-float">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-card font-semibold text-ink">{pin.title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-m-1 rounded-full p-1 text-faint hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      {pin.lines.map((line) => (
        <p key={line} className="mt-0.5 text-note text-muted">
          {line}
        </p>
      ))}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {pin.links.map(({ href, label }) => (
          <TextLink key={href} href={href}>
            {label}
          </TextLink>
        ))}
      </div>
    </section>
  );
}

function Legend() {
  return (
    <section aria-label="What the map shows" className="rounded-2xl bg-white px-3 py-2.5 shadow-float sm:px-5 sm:py-4">
      <h2 className="mb-2 text-sm font-semibold text-ink max-sm:sr-only">What the map shows</h2>
      <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-ink-soft sm:gap-x-6 sm:text-sm">
        {LEGEND.map(([kind, label]) => (
          <li key={kind} className="flex items-center gap-1.5 sm:gap-2">
            <Image src={PIN_PICTURE[kind]} alt="" className="h-5 w-auto sm:h-9" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
