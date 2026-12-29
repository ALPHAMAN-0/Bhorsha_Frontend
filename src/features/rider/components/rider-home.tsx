'use client';

import {
  ArrowRight,
  Banknote,
  Briefcase,
  Car,
  Clock3,
  Home,
  MapPin,
  TriangleAlert,
  Users,
  Venus,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PlaceAutocompleteInput } from '@/features/trips/components/place-autocomplete-input';
import { useSession } from '@/features/identity/hooks';
import { LocationPicker, type TripSelection } from '@/features/trips/components/location-picker';
import { useCreateRide, useQuote } from '@/features/trips/hooks';
import type { VehicleType } from '@/features/trips/types';
import { ApiError } from '@/lib/api/errors';
import { cn } from '@/lib/cn';
import { formatKm, formatTk } from '@/lib/format';
import { DHAKA_PLACES, distanceKm, type Place } from '@/lib/geo';
import { bookingSchema, zodFieldErrors, type BookingForm } from '../schemas';

const STORAGE_KEY = 'bhorsha-ride-selection';
const EMPTY_SELECTION: TripSelection = {
  pickup: null,
  dropoff: null,
  distanceKm: 0,
  durationMin: null,
  source: 'straight-line',
};

function savedPlace(label: string): Place {
  return DHAKA_PLACES.find((place) => place.label === label) ?? DHAKA_PLACES[3];
}

function selectionFromStorage(): TripSelection {
  if (typeof window === 'undefined') return EMPTY_SELECTION;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TripSelection) : EMPTY_SELECTION;
  } catch {
    return EMPTY_SELECTION;
  }
}

function makeSelection(pickup: Place | null, dropoff: Place | null): TripSelection {
  if (!pickup || !dropoff) {
    return { pickup, dropoff, distanceKm: 0, durationMin: null, source: 'straight-line' };
  }
  const km = Math.max(0.5, distanceKm(pickup, dropoff));
  return {
    pickup,
    dropoff,
    distanceKm: km,
    durationMin: Math.max(4, Math.round((km / 18) * 60)),
    source: 'straight-line',
  };
}

function validateSelection(selection: TripSelection, vehicleType: VehicleType, rideOption: BookingForm['rideOption']) {
  if (!selection.pickup || !selection.dropoff) {
    return { errors: { dropoff: 'Choose pickup and drop-off places' } as Record<string, string>, data: null };
  }
  const result = bookingSchema.safeParse({
    pickup: selection.pickup,
    dropoff: selection.dropoff,
    distanceKm: selection.distanceKm,
    vehicleType,
    rideOption,
  });
  if (!result.success) return { errors: zodFieldErrors(result.error), data: null };
  return { errors: {} as Record<string, string>, data: result.data };
}

/** "Gulshan 2 Circle" -> "Gulshan 2", "Uttara, Sector 7" -> "Uttara". */
function shortLabel(label: string): string {
  return label
    .split(',')[0]
    .replace(/\s*\(.*\)$/, '')
    .replace(/\s+Circle$/, '')
    .trim();
}

const SAVED_ROWS: Array<{ title: string; subtitle: string; place: Place; icon: typeof Home }> = [
  { title: 'Home', subtitle: 'Road 11, Banani', place: { ...savedPlace('Banani'), label: 'Road 11, Banani' }, icon: Home },
  { title: 'Office', subtitle: 'Gulshan 2 Circle', place: { ...savedPlace('Gulshan 2'), label: 'Gulshan 2 Circle' }, icon: Briefcase },
  { title: 'Uttara, Sector 7', subtitle: 'Yesterday', place: { ...savedPlace('Uttara Sector 7'), label: 'Uttara, Sector 7' }, icon: Clock3 },
];

/** R04 Home. */
export function RiderHome() {
  const router = useRouter();
  const { data: user } = useSession();
  const [selection, setSelection] = useState<TripSelection>(EMPTY_SELECTION);
  const [changingPickup, setChangingPickup] = useState(false);
  const selectionRef = useRef(selection);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'Nadia';

  function applySelection(next: TripSelection) {
    selectionRef.current = next;
    setSelection(next);
  }

  function chooseRow(place: Place) {
    applySelection(makeSelection(selectionRef.current.pickup, place));
  }

  const ready = Boolean(selection.pickup && selection.dropoff);

  function continueToChoose() {
    if (!validateSelection(selection, 'CAR', 'SOLO').data) return;
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    router.push('/rider/choose');
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(360px,0.85fr)_minmax(0,1.45fr)] lg:grid-rows-[auto_1fr] lg:h-[max(34rem,calc(100dvh-8rem))]">
      <section className="space-y-5 lg:col-start-1 lg:row-start-1">
        <div className="flex items-start gap-3 rounded-[1.25rem] border border-amber-200 bg-amber-50 p-5 text-amber-900 shadow-sm">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-bold">Mirpur Road is flooded</p>
            <p className="mt-1 text-sm leading-relaxed">We will route you around it.</p>
          </div>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-[#10231b] sm:text-4xl">
          Good morning, {firstName}
        </h1>

        <div className="rounded-[1.25rem] border border-emerald-950/10 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
              <MapPin className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-[#10231b]">Current location</span>
              {selection.pickup && (
                <span className="block truncate text-sm text-slate-600">{selection.pickup.label}</span>
              )}
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={changingPickup}
              onClick={() => setChangingPickup((value) => !value)}
            >
              Change
            </Button>
          </div>
          {changingPickup && (
            <div className="mt-4">
              <PlaceAutocompleteInput
                label={<span className="sr-only">Pickup</span>}
                value={selection.pickup}
                placeholder="Search pickup"
                onClear={() => applySelection(makeSelection(null, selectionRef.current.dropoff))}
                onSelect={(place) => {
                  applySelection(makeSelection(place, selectionRef.current.dropoff));
                  setChangingPickup(false);
                }}
              />
            </div>
          )}
        </div>

        <PlaceAutocompleteInput
          label={<span className="sr-only">Where to?</span>}
          value={selection.dropoff}
          bias={selection.pickup ?? undefined}
          placeholder="Where to?"
          onClear={() => applySelection(makeSelection(selectionRef.current.pickup, null))}
          onSelect={(place) => applySelection(makeSelection(selectionRef.current.pickup, place))}
        />
      </section>

      <section className="rounded-[1.25rem] border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-0">
        <LocationPicker minimal hideSearch selection={selection} onChange={applySelection} />
      </section>

      <section className="flex flex-col gap-5 lg:col-start-1 lg:row-start-2 lg:min-h-0">
        <div className="flex flex-1 flex-col divide-y divide-emerald-950/10 overflow-hidden rounded-[1.25rem] border border-emerald-950/10 bg-white shadow-sm">
          {SAVED_ROWS.map(({ title, subtitle, place, icon: Icon }) => {
            const selected = selection.dropoff?.label === place.label;
            return (
              <button
                key={title}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseRow(place)}
                className={cn(
                  'flex w-full flex-1 items-center gap-4 p-5 text-left transition',
                  selected ? 'bg-[#eef8f1]' : 'hover:bg-[#eef8f1]/60',
                )}
              >
                <span
                  className={cn(
                    'grid size-11 shrink-0 place-items-center rounded-full',
                    selected ? 'bg-[#0B7266] text-white' : 'bg-[#dcf2e3] text-[#0B7266]',
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold text-[#10231b]">{title}</span>
                  <span className="block truncate text-sm text-slate-600">{subtitle}</span>
                </span>
              </button>
            );
          })}
        </div>

        <Button
          size="lg"
          className="w-full shrink-0 rounded-full"
          disabled={!ready}
          onClick={continueToChoose}
        >
          Choose ride <ArrowRight className="size-4" aria-hidden />
        </Button>
      </section>
    </div>
  );
}

/** Women-only fare sits between the shared and solo live quotes. */
function womenOnlyFare(solo: number | undefined, shared: number | undefined): number | undefined {
  if (solo === undefined || shared === undefined) return undefined;
  if (solo - shared < 2) return shared;
  const derived = Math.round(shared + (solo - shared) * 0.21);
  return Math.min(solo - 1, Math.max(shared + 1, derived));
}

/** R05 Choose ride. */
export function ChooseRide() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selection, setSelection] = useState<TripSelection>(() => {
    const stored = selectionFromStorage();
    if (stored.pickup && stored.dropoff) return stored;
    const pickupLabel = searchParams.get('pickup');
    const dropoffLabel = searchParams.get('dropoff');
    if (pickupLabel && dropoffLabel) {
      return makeSelection(savedPlace(pickupLabel), savedPlace(dropoffLabel));
    }
    return stored;
  });
  // No vehicle selector on the design; fares are quoted for a car.
  const vehicleType: VehicleType = 'CAR';
  const [rideOption, setRideOption] = useState<BookingForm['rideOption']>('SOLO');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'bKash'>('Cash');
  const [changingPayment, setChangingPayment] = useState(false);
  const createRide = useCreateRide();

  const ready = Boolean(selection.pickup && selection.dropoff && selection.distanceKm >= 0.5);
  const soloQuote = useQuote(
    { vehicle_type: vehicleType, distance_km: selection.distanceKm, is_shared: false },
    ready,
  );
  const sharedQuote = useQuote(
    { vehicle_type: vehicleType, distance_km: selection.distanceKm, is_shared: true },
    ready,
  );

  const soloFare = soloQuote.data?.fare_share_bdt;
  const sharedFare = sharedQuote.data?.fare_share_bdt;

  const options = [
    {
      id: 'SOLO' as const,
      title: 'Solo',
      detail: 'Just you · 3 min away',
      fare: soloFare,
      icon: Car,
    },
    {
      id: 'SHARED' as const,
      title: 'Shared',
      detail: 'One more rider · 5 min away',
      fare: sharedFare,
      icon: Users,
    },
    {
      id: 'WOMEN_ONLY' as const,
      title: 'Women only',
      detail: 'Female driver · 6 min away',
      fare: womenOnlyFare(soloFare, sharedFare),
      icon: Venus,
    },
  ];
  const selectedOption = options.find((option) => option.id === rideOption) ?? options[0];

  function confirm() {
    if (rideOption === 'SHARED') {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
      router.push('/rider/going-your-way');
      return;
    }
    const checked = validateSelection(selection, vehicleType, rideOption);
    if (!checked.data) return;
    createRide.mutate(
      {
        origin: checked.data.pickup.label,
        destination: checked.data.dropoff.label,
        origin_lat: checked.data.pickup.lat,
        origin_lng: checked.data.pickup.lng,
        dest_lat: checked.data.dropoff.lat,
        dest_lng: checked.data.dropoff.lng,
        distance_km: checked.data.distanceKm,
        vehicle_type: checked.data.vehicleType,
        is_shared: checked.data.rideOption !== 'SOLO',
      },
      { onSuccess: (ride) => router.push(`/rider/ride/${ride.id}`) },
    );
  }

  const apiFieldErrors = createRide.error instanceof ApiError ? createRide.error.fieldErrors : {};
  const durationMin =
    selection.durationMin ?? Math.max(4, Math.round((selection.distanceKm / 18) * 60));

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.85fr)] lg:h-[max(34rem,calc(100dvh-8rem))]">
      <section
        className={cn(
          'rounded-[1.25rem] border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-6 lg:min-h-0',
          ready && 'hidden lg:block',
        )}
      >
        <LocationPicker
          minimal
          hideSearch
          selection={selection}
          disabled={createRide.isPending}
          onChange={(next) => {
            setSelection(next);
            window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          }}
        />
      </section>

      <section className="flex min-h-0 flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#10231b]">
            {selection.pickup && selection.dropoff
              ? `${shortLabel(selection.pickup.label)} to ${shortLabel(selection.dropoff.label)}`
              : 'Where to?'}
          </h1>
          {ready && (
            <p className="mt-1 text-sm text-slate-600">
              {formatKm(selection.distanceKm)} · about {durationMin} min · No surge
            </p>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3" role="radiogroup" aria-label="Ride option">
          {options.map((option) => {
            const Icon = option.icon;
            const selected = rideOption === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={createRide.isPending}
                onClick={() => setRideOption(option.id)}
                className={cn(
                  'flex w-full flex-1 items-center gap-4 rounded-[1.25rem] border bg-white p-5 text-left shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50',
                  selected
                    ? 'border-[#0B7266] ring-2 ring-[#0B7266]/15'
                    : 'border-emerald-950/10 hover:border-[#0B7266]/40',
                )}
              >
                <span
                  className={cn(
                    'grid size-12 shrink-0 place-items-center rounded-full',
                    selected ? 'bg-[#0B7266] text-white' : 'bg-[#dcf2e3] text-[#0B7266]',
                  )}
                >
                  <Icon className="size-6" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold text-[#10231b]">{option.title}</span>
                  <span className="block text-sm text-slate-600">{option.detail}</span>
                  <span className="mt-1 inline-block rounded-full bg-[#dcf2e3] px-2 py-0.5 text-xs font-semibold text-[#0B7266]">No surge</span>
                </span>
                <span className="shrink-0 text-xl font-bold text-[#10231b]">
                  {option.fare !== undefined ? formatTk(option.fare) : '—'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-[1.25rem] border border-emerald-950/10 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
              <Banknote className="size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-[#10231b]">{paymentMethod}</span>
              <span className="block text-sm text-slate-600">
                {paymentMethod === 'Cash' ? 'Pay the driver at the end' : 'Pay with bKash at the end'}
              </span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={changingPayment}
              onClick={() => setChangingPayment((value) => !value)}
            >
              Change
            </Button>
          </div>
          {changingPayment && (
            <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment method">
              {(['Cash', 'bKash'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === method}
                  onClick={() => {
                    setPaymentMethod(method);
                    setChangingPayment(false);
                  }}
                  className={cn(
                    'h-11 rounded-full text-sm font-bold transition',
                    paymentMethod === method
                      ? 'bg-[#0B7266] text-white'
                      : 'bg-[#dcf2e3] text-[#0B7266] hover:bg-[#0B7266]/15',
                  )}
                >
                  {method}
                </button>
              ))}
            </div>
          )}
          {apiFieldErrors.payment_method && (
            <p role="alert" className="mt-2 text-sm font-medium text-rose-700">{apiFieldErrors.payment_method}</p>
          )}
        </div>

        {rideOption === 'WOMEN_ONLY' && (
          <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Women-only booking is not confirmed by the backend yet, so this request will go as a shared ride.
          </p>
        )}

        {createRide.isError && (
          <ErrorAlert
            error={createRide.error}
            title={
              createRide.error instanceof ApiError && createRide.error.status === 409
                ? 'This ride could not be booked (409)'
                : createRide.error instanceof ApiError && createRide.error.status === 400
                  ? 'This ride could not be booked (400)'
                  : 'Could not book ride'
            }
          />
        )}
        {Object.keys(apiFieldErrors).length > 0 && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            {Object.entries(apiFieldErrors).filter(([field]) => field !== 'payment_method').map(([field, message]) => (
              <p key={field}>
                <strong>{field}:</strong> {message}
              </p>
            ))}
          </div>
        )}

        <Button
          size="lg"
          className="w-full shrink-0 rounded-full"
          loading={createRide.isPending}
          disabled={!ready || createRide.isPending || selectedOption.fare === undefined}
          onClick={confirm}
        >
          {createRide.isPending
            ? 'Booking…'
            : selectedOption.fare !== undefined
              ? `Book ${selectedOption.title} · ${formatTk(selectedOption.fare)}`
              : `Book ${selectedOption.title}`}
        </Button>
      </section>
    </div>
  );
}
