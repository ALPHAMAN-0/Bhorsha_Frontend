'use client';

import { ArrowRight, Ban, Bike, Car, Edit2, KeyRound, Navigation, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Spinner } from '@/components/ui/feedback';
import { FloodWatch } from '@/features/flood/components/flood-watch';
import { useGender } from '@/features/identity/hooks';
import { cn } from '@/lib/cn';
import { formatKm, formatTk } from '@/lib/format';
import { useCreateRide, useQuote } from '../hooks';
import type { QuoteInput, RideView, VehicleType } from '../types';
import { LocationPicker, type TripSelection } from './location-picker';

const VEHICLES: ReadonlyArray<{
  type: VehicleType;
  label: string;
  subtitle: string;
  icon: typeof Car;
  capacityNote: string;
}> = [
  { type: 'CAR', label: 'Car', subtitle: 'Up to 3 seats · Shareable', icon: Car, capacityNote: '3 seats' },
  { type: 'CNG', label: 'CNG', subtitle: 'Up to 2 seats · Shareable', icon: Navigation, capacityNote: '2 seats' },
  { type: 'BIKE', label: 'Bike', subtitle: '1 seat · Solo only', icon: Bike, capacityNote: 'Solo' },
];

/**
 * R2 · Book -> R3 · Confirm sequence.
 * Step 1 auto-detects pickup via GPS, leaves drop-off blank until searched,
 * reveals the interactive map once drop-off is chosen, and shows live BRTA-capped
 * vehicle quotes to proceed to Step 2 Confirm & Book.
 */
export function BookConfirmFlow({ onBooked }: { onBooked: (ride: RideView) => void }) {
  const [step, setStep] = useState<'book' | 'confirm'>('book');
  const [selection, setSelection] = useState<TripSelection>({
    pickup: null,
    dropoff: null,
    distanceKm: 0,
    durationMin: null,
    source: 'straight-line',
  });
  const [vehicleType, setVehicleType] = useState<VehicleType>('CAR');
  const [isShared, setIsShared] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);
  const gender = useGender();
  // Switched off for everyone until the policy review; then only for women.
  const mayBookWomenOnly = Boolean(gender.data?.women_only_sharing.available && gender.data.women_only_sharing.eligible);

  const safeShared = vehicleType === 'BIKE' ? false : isShared;

  const hasEndpoints = Boolean(selection.pickup && selection.dropoff);
  const samePlace = Boolean(
    selection.pickup &&
      selection.dropoff &&
      Math.abs(selection.pickup.lat - selection.dropoff.lat) < 0.0001 &&
      Math.abs(selection.pickup.lng - selection.dropoff.lng) < 0.0001,
  );
  const canContinue = hasEndpoints && !samePlace && selection.distanceKm >= 0.5;
  const quoteEnabled = canContinue;

  // Live quote per vehicle once both pickup and drop-off are set. The two ends let the API check
  // the route: some vehicles are not offered through deep water or a banned zone.
  const quoteFor = (vehicle: VehicleType, shared: boolean): QuoteInput => ({
    vehicle_type: vehicle,
    distance_km: selection.distanceKm,
    is_shared: shared,
    origin_lat: selection.pickup?.lat,
    origin_lng: selection.pickup?.lng,
    dest_lat: selection.dropoff?.lat,
    dest_lng: selection.dropoff?.lng,
  });
  const carQuote = useQuote(quoteFor('CAR', false), quoteEnabled);
  const cngQuote = useQuote(quoteFor('CNG', false), quoteEnabled);
  const bikeQuote = useQuote(quoteFor('BIKE', false), quoteEnabled);
  const selectedQuote = useQuote(quoteFor(vehicleType, safeShared), quoteEnabled);
  const blocked = (canContinue && selectedQuote.data?.blocked) || {};
  const blockedReason = blocked[vehicleType];

  const bookMutation = useCreateRide();

  const quoteByVehicle: Record<VehicleType, typeof carQuote.data> = {
    CAR: carQuote.data,
    CNG: cngQuote.data,
    BIKE: bikeQuote.data,
  };

  function selectVehicle(next: VehicleType) {
    setVehicleType(next);
    if (next === 'BIKE') {
      setIsShared(false);
    }
  }

  function handleBook() {
    if (!canContinue || !selection.pickup || !selection.dropoff) return;
    bookMutation.mutate(
      {
        origin: selection.pickup.label,
        destination: selection.dropoff.label,
        origin_lat: selection.pickup.lat,
        origin_lng: selection.pickup.lng,
        dest_lat: selection.dropoff.lat,
        dest_lng: selection.dropoff.lng,
        distance_km: selection.distanceKm,
        vehicle_type: vehicleType,
        is_shared: safeShared,
        women_only: womenOnly && mayBookWomenOnly,
      },
      {
        onSuccess: (ride) => {
          setStep('book');
          onBooked(ride);
        },
      },
    );
  }

  const activeQuote = selectedQuote.data;

  // R3 · Confirm screen
  if (step === 'confirm' && selection.pickup && selection.dropoff) {
    return (
      <Card>
        <CardHeader
          title="Confirm your ride"
          description={`${selection.pickup.label} → ${selection.dropoff.label} · ${vehicleType} · ${formatKm(selection.distanceKm)}${activeQuote ? ` · about ${activeQuote.predicted_minutes} min` : ''}`}
          actions={
            <Button
              variant="secondary"
              size="sm"
              disabled={bookMutation.isPending}
              onClick={() => setStep('book')}
            >
              <Edit2 className="size-3.5" aria-hidden />
              Edit
            </Button>
          }
        />

        <CardBody className="space-y-5">
          <ErrorAlert error={bookMutation.error} title="Could not book ride" />
          {blockedReason && (
            <Alert tone="warning" title="This vehicle cannot take your route now">
              {blockedReason}
            </Alert>
          )}

          {/* Share this ride option (CAR / CNG only) */}
          {vehicleType !== 'BIKE' ? (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Users className="size-4 text-teal-700" aria-hidden />
                  <span className="text-sm font-semibold text-slate-900">Share this ride</span>
                  {activeQuote && activeQuote.share_discount_percent > 0 && (
                    <Badge tone="green">{activeQuote.share_discount_percent}% off</Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Co-riders see your first name and rating, never your phone number or exact address.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={safeShared}
                aria-label="Share this ride"
                disabled={bookMutation.isPending}
                onClick={() => setIsShared((v) => !v)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700',
                  safeShared ? 'bg-teal-700' : 'bg-slate-300',
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-xs transition duration-200',
                    safeShared ? 'translate-x-5' : 'translate-x-0',
                  )}
                />
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              Bikes carry one passenger only and cannot be shared.
            </div>
          )}
          {safeShared && mayBookWomenOnly && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <input
                type="checkbox"
                className="size-4 accent-teal-700"
                checked={womenOnly}
                disabled={bookMutation.isPending}
                onChange={(e) => setWomenOnly(e.target.checked)}
              />
              Share with women only
            </label>
          )}

          {/* Fare quote lock box */}
          {selectedQuote.isError ? (
            <ErrorAlert error={selectedQuote.error} title="Could not load fare quote" />
          ) : (
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-wide text-teal-900 uppercase">
                    {safeShared ? 'Shared fare · Locked at booking' : 'Solo fare · Locked at booking'}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                      {activeQuote ? formatTk(activeQuote.fare_share_bdt) : '—'}
                    </span>
                    {safeShared && activeQuote && activeQuote.total_fare_bdt > activeQuote.fare_share_bdt && (
                      <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                        {formatTk(activeQuote.total_fare_bdt)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded-lg bg-white px-3 py-2 text-right ring-1 ring-teal-200">
                  <span className="block text-[11px] font-medium text-slate-500 uppercase">
                    BRTA legal ceiling
                  </span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {activeQuote ? formatTk(activeQuote.brta_ceiling_bdt) : '—'}
                  </span>
                </div>
              </div>

              {activeQuote?.surge_label && (
                <p className="mt-3 text-sm text-amber-900">
                  <Badge tone="amber">{activeQuote.surge_label}</Badge> Many riders and few drivers right now. It never goes above the ceiling.
                </p>
              )}

              {activeQuote && (
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-teal-200/70 pt-3 text-xs text-slate-600 sm:grid-cols-4">
                  <div>
                    <span className="block text-slate-400">
                      Base ({activeQuote.base_distance_km} km)
                    </span>
                    <span className="font-medium text-slate-800">
                      {formatTk(activeQuote.base_fare_bdt)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">After base</span>
                    <span className="font-medium text-slate-800">
                      {formatTk(activeQuote.per_km_bdt)}/km
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Distance</span>
                    <span className="font-medium text-slate-800">{formatKm(activeQuote.distance_km)}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Time (about {activeQuote.predicted_minutes} min)</span>
                    <span className="font-medium text-slate-800">{formatTk(activeQuote.time_fare_bdt)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Guarantees & PIN note */}
          <div className="space-y-1.5 text-xs text-slate-600">
            <p className="flex items-center gap-2">
              <KeyRound className="size-3.5 text-teal-700" aria-hidden />
              <span>You&apos;ll get a 4-digit pickup PIN to share with your driver when boarding.</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="size-3.5 text-teal-700" aria-hidden />
              <span>Your fare stays locked even if co-riders join or traffic slows down.</span>
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            loading={bookMutation.isPending}
            disabled={!canContinue || selectedQuote.isPending || Boolean(blockedReason)}
            onClick={handleBook}
          >
            Book and lock · {activeQuote ? formatTk(activeQuote.fare_share_bdt) : 'Confirm'}
          </Button>
        </CardBody>
      </Card>
    );
  }

  // R2 · Book screen
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <span>Choose pickup &amp; vehicle</span>
            <Badge tone="teal">BRTA Fare Guard</Badge>
          </span>
        }
        description="Pickup auto-detects your location. Type and select a drop-off to open the map, refine your exact pin, and preview locked fares."
      />
      <CardBody className="space-y-6">
        <LocationPicker
          selection={selection}
          onChange={setSelection}
          disabled={bookMutation.isPending}
        />

        {/* Vehicle picker with live quote per vehicle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Choose a ride</span>
            <span className="text-xs text-slate-500">
              {canContinue
                ? `${formatKm(selection.distanceKm)}${activeQuote ? ` · about ${activeQuote.predicted_minutes} min` : ''}`
                : selection.dropoff
                  ? 'Set pickup to preview fare'
                  : 'Select drop-off to preview fare'}
            </span>
          </div>

          {(carQuote.isError || cngQuote.isError || bikeQuote.isError) && (
            <ErrorAlert
              error={carQuote.error ?? cngQuote.error ?? bikeQuote.error}
              title="Could not fetch upfront quotes"
            />
          )}

          <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Vehicle type">
            {VEHICLES.map(({ type, label, subtitle, icon: Icon, capacityNote }) => {
              const selected = vehicleType === type;
              const quote = canContinue ? quoteByVehicle[type] : undefined;
              const reason = blocked[type];
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={Boolean(reason)}
                  onClick={() => selectVehicle(type)}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-4 text-left transition-all',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700',
                    selected
                      ? 'border-teal-700 bg-teal-50/70 ring-2 ring-teal-700/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                    reason && 'cursor-not-allowed border-amber-300 bg-amber-50/60 ring-0 hover:border-amber-300 hover:bg-amber-50/60',
                  )}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon
                        className={cn('size-5', selected ? 'text-teal-700' : 'text-slate-600')}
                        aria-hidden
                      />
                      <span className="font-semibold text-slate-900">{label}</span>
                    </div>
                    <Badge tone={selected ? 'teal' : 'gray'}>{capacityNote}</Badge>
                  </div>

                  <p className="mt-1 text-xs text-slate-500">{subtitle}</p>

                  {reason ? (
                    <p className="mt-3 flex gap-1.5 border-t border-amber-200 pt-2 text-xs text-amber-900">
                      <Ban className="mt-px size-3.5 shrink-0" aria-hidden />
                      Not offered now: {reason}
                    </p>
                  ) : (
                    <div className="mt-3 flex items-baseline justify-between border-t border-slate-200/70 pt-2">
                      <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                        {quote ? (
                          formatTk(quote.total_fare_bdt)
                        ) : canContinue ? (
                          <Spinner label="" />
                        ) : (
                          '—'
                        )}
                      </span>
                      {quote && (
                        <span className="text-[11px] text-slate-500">
                          Cap {formatTk(quote.brta_ceiling_bdt)}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={!canContinue || Boolean(blockedReason)}
          onClick={() => {
            bookMutation.reset();
            setStep('confirm');
          }}
        >
          {blockedReason ? 'Choose another vehicle' : `Continue with ${VEHICLES.find((v) => v.type === vehicleType)?.label}`}
          <ArrowRight className="size-4" aria-hidden />
        </Button>

        <FloodWatch near={selection.pickup} />
      </CardBody>
    </Card>
  );
}
