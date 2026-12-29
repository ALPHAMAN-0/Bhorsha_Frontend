'use client';

import { useMutation } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Droplets,
  KeyRound,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  UserRound,
  Venus,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { sendRideSos, sendSos } from '@/features/safety/api';
import { useCreateJoinRequest, useNearbyOffers } from '@/features/trips/hooks';
import type { NearbyOffer } from '@/features/trips/types';
import { ApiError } from '@/lib/api/errors';
import { cn } from '@/lib/cn';
import { formatDateTime, formatTk } from '@/lib/format';
import { currentPosition, distanceKm, type Place } from '@/lib/geo';
import { reportFloodedRoad, saveEmergencyContact, saveSafetySettings, type SafetySettings } from '../api';
import { PlaceAutocompleteInput } from '@/features/trips/components/place-autocomplete-input';
import {
  emergencyContactSchema,
  floodReportSchema,
  zodFieldErrors,
  type FloodReportForm,
} from '../schemas';

function apiFieldErrorList(error: unknown, besideFields: string[] = []) {
  if (!(error instanceof ApiError)) return null;
  const fields = Object.entries(error.fieldErrors).filter(([field]) => !besideFields.includes(field));
  if (fields.length === 0) return null;
  return (
    <div className="rounded-[1.25rem] border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
      {fields.map(([field, message]) => (
        <p key={field}>
          <strong>{field}:</strong> {message}
        </p>
      ))}
    </div>
  );
}

function conflictTitle(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.status === 409 ? `${fallback} (409)` : fallback;
}

/* ------------------------------------------------------------------ */
/* R14 Safety                                                          */
/* ------------------------------------------------------------------ */

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B7266]',
        checked ? 'bg-[#0B7266]' : 'bg-slate-300',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-5',
        )}
      />
    </button>
  );
}

function SafetyRow({
  icon: Icon,
  title,
  subtitle,
  right,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  right: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-5 py-4 sm:px-6">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-[#10231b]">{title}</p>
        <p className="truncate text-sm text-slate-600">{subtitle}</p>
      </div>
      {right}
    </div>
  );
}

export function EmergencyContactForm({
  initialName,
  onSaved,
}: {
  initialName: string;
  onSaved: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: saveEmergencyContact,
    onSuccess: (_data, variables) => onSaved(variables.name),
  });

  function submit() {
    const checked = emergencyContactSchema.safeParse({
      name,
      phone,
      relationship: relationship || undefined,
    });
    if (!checked.success) {
      setErrors(zodFieldErrors(checked.error));
      return;
    }
    setErrors({});
    save.mutate(checked.data);
  }

  return (
    <div className="space-y-4 border-t border-slate-100 bg-[#f7fbf8] px-5 py-5 sm:px-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact name" error={errors.name ?? (save.error instanceof ApiError ? save.error.fieldErrors.name : undefined)}>
          <Input value={name} disabled={save.isPending} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Phone" error={errors.phone ?? (save.error instanceof ApiError ? save.error.fieldErrors.phone : undefined)}>
          <Input
            value={phone}
            disabled={save.isPending}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="+8801712345678"
            inputMode="tel"
          />
        </Field>
      </div>
      <Field label="Relationship (optional)" error={errors.relationship ?? (save.error instanceof ApiError ? save.error.fieldErrors.relationship : undefined)}>
        <Input
          value={relationship}
          disabled={save.isPending}
          onChange={(event) => setRelationship(event.target.value)}
          placeholder="Sister, friend, parent"
        />
      </Field>
      {save.isSuccess && (
        <Alert tone="success" title="Emergency contact saved">
          The backend accepted the change.
        </Alert>
      )}
      {save.isError && (
        <>
          <ErrorAlert error={save.error} title={conflictTitle(save.error, 'Emergency contact could not be saved')} />
          {apiFieldErrorList(save.error, ['name', 'phone', 'relationship'])}
        </>
      )}
      <Button size="lg" className="w-full sm:w-auto" loading={save.isPending} disabled={save.isPending} onClick={submit}>
        Save emergency contact
      </Button>
    </div>
  );
}

/** R14 Safety. Switch changes are sent to the safety-settings endpoint; a failed save reverts the switch. */
export function RiderSafety() {
  const [contactName, setContactName] = useState('Salma Hossain');
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [settings, setSettings] = useState<SafetySettings>({
    shareEveryTrip: true,
    askForPin: true,
    womenOnlyFirst: true,
  });
  const saveSettings = useMutation({ mutationFn: saveSafetySettings });
  const firstName = contactName.split(' ')[0] || 'Salma';

  function changeSetting(key: keyof SafetySettings, next: boolean) {
    const previous = settings;
    const updated = { ...settings, [key]: next };
    setSettings(updated);
    saveSettings.mutate(updated, { onError: () => setSettings(previous) });
  }

  return (
    <div className="space-y-5">
      <PageHeader className="mb-0" eyebrow={null} title="Safety" />

      <section className="rounded-[1.25rem] bg-[#0B7266] p-5 text-white shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1"><h2 className="text-lg font-bold sm:text-xl">You are well protected</h2><p className="text-sm text-white/80">3 of 4 safety steps done</p></span>

        </div>
        <div
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-valuenow={75}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Safety protection, 3 of 4"
        >
          <div className="h-full w-3/4 rounded-full bg-orange-400" />
        </div>
      </section>

      <Card className="overflow-hidden">
        <div className="divide-y divide-slate-100">
          <div>
            <button
              type="button"
              aria-expanded={showEmergencyForm}
              aria-controls="emergency-contact-form"
              onClick={() => setShowEmergencyForm((show) => !show)}
              className="block w-full text-left transition hover:bg-[#f7fbf8] focus-visible:outline-2 focus-visible:outline-[#0B7266]"
            >
              <SafetyRow
                icon={UserRound}
                title="Emergency contacts"
                subtitle={contactName}
                right={
                  <span className="shrink-0 text-sm font-semibold text-[#0B7266]">1 added</span>
                }
              />
            </button>
            {showEmergencyForm && (
              <div id="emergency-contact-form">
                <EmergencyContactForm initialName={contactName} onSaved={setContactName} />
              </div>
            )}
          </div>

          <SafetyRow
            icon={Share2}
            title="Share every trip"
            subtitle={`${firstName} can follow you live`}
            right={<Toggle label="Share every trip" checked={settings.shareEveryTrip} onChange={(next) => changeSetting('shareEveryTrip', next)} />}
          />
          <SafetyRow
            icon={KeyRound}
            title="Ask for trip PIN"
            subtitle="Checks that it is the right car"
            right={<Toggle label="Ask for trip PIN" checked={settings.askForPin} onChange={(next) => changeSetting('askForPin', next)} />}
          />
          <SafetyRow
            icon={Venus}
            title="Women-only shared rides"
            subtitle="Show these first"
            right={
              <Toggle label="Women-only shared rides first" checked={settings.womenOnlyFirst} onChange={(next) => changeSetting('womenOnlyFirst', next)} />
            }
          />

          <Link
            href="/rider/report-flood"
            className="block transition hover:bg-[#f7fbf8] focus-visible:outline-2 focus-visible:outline-[#0B7266]"
          >
            <SafetyRow
              icon={Waves}
              title="Flood and road alerts"
              subtitle="See and send reports"
              right={<ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />}
            />
          </Link>

          <SafetyRow
            icon={MessageCircle}
            title="Help"
            subtitle="Chat with us, 24 hours"
            right={<ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden />}
          />
        </div>
      </Card>
      {saveSettings.isPending && <p role="status" className="text-sm text-slate-600">Saving safety settings…</p>}
      {saveSettings.isError && (
        <ErrorAlert error={saveSettings.error} title="Safety settings could not be saved" />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* R11 SOS                                                             */
/* ------------------------------------------------------------------ */

const SOS_HOLD_MS = 1000;
const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** R11 SOS: keep holding for 1 second, then the real SOS API is called. Letting go cancels. */
export function RiderSos() {
  const searchParams = useSearchParams();
  const rideId = Number(searchParams.get('rideId')) || undefined;
  const [progress, setProgress] = useState(0);
  const [, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const startedAt = useRef(0);

  const sos = useMutation({
    mutationFn: async () => {
      const position = (await currentPosition()) ?? {};
      return rideId ? sendRideSos(rideId, position) : sendSos(position);
    },
    onError: () => setProgress(0),
  });

  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
    },
    [],
  );

  function stopHold() {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setHolding(false);
    if (!sos.isPending && !sos.isSuccess) setProgress(0);
  }

  function startHold() {
    if (sos.isPending || sos.isSuccess || timer.current) return;
    sos.reset();
    setHolding(true);
    startedAt.current = Date.now();
    timer.current = window.setInterval(() => {
      const next = Math.min(100, ((Date.now() - startedAt.current) / SOS_HOLD_MS) * 100);
      setProgress(next);
      if (next >= 100) {
        if (timer.current) window.clearInterval(timer.current);
        timer.current = null;
        setHolding(false);
        sos.mutate();
      }
    }, 50);
  }

  const heading = sos.isSuccess ? 'SOS sent' : sos.isPending ? 'Sending SOS…' : 'Keep holding';

  return (
    <div className="space-y-5">
      <PageHeader className="mb-0" eyebrow={null} title={heading} />

      <Card>
        <CardBody className="space-y-5 py-8 text-center">
          {sos.isSuccess ? (
            <>
              <span className="mx-auto grid size-24 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
                <CheckCircle2 className="size-14" aria-hidden />
              </span>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
                Sent to {sos.data.sent_to} at {formatDateTime(sos.data.sent_at)}
                {sos.data.lat !== null ? ' with your location.' : '. Your location was not available.'}
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={sos.isPending}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  startHold();
                }}
                onPointerUp={stopHold}
                onPointerCancel={stopHold}
                onContextMenu={(event) => event.preventDefault()}
                onKeyDown={(event) => {
                  if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
                    event.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={stopHold}
                className="relative mx-auto grid size-72 touch-none place-items-center rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600 disabled:opacity-70 sm:size-80"
                aria-label="Press and hold to send SOS"
              >
                <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                  <circle cx="60" cy="60" r={RING_RADIUS} fill="none" stroke="#ffe4e6" strokeWidth="5" />
                  <circle
                    cx="60"
                    cy="60"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="#e11d48"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress / 100)}
                  />
                </svg>
                <span className="grid size-60 place-items-center rounded-full bg-rose-600 text-white shadow-lg shadow-rose-600/30 sm:size-72">
                  <span className="flex flex-col items-center gap-2 px-6">
                    <strong className="text-6xl font-extrabold tracking-wide">SOS</strong>
                    <span className="text-base font-semibold text-rose-50" aria-live="polite">
                      {sos.isPending ? 'Sending…' : '1 second left'}
                    </span>
                  </span>
                </span>
              </button>
              <p className="text-sm font-medium text-slate-600">Let go to cancel</p>
            </>
          )}

          {sos.isError && (
            <div className="text-left">
              <ErrorAlert error={sos.error} title={conflictTitle(sos.error, 'SOS could not be sent')} />
              <p className="mt-2 text-sm text-slate-600">Keep holding the button again to retry.</p>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-3">
          <h2 className="font-bold text-[#10231b]">This sends your live location to</h2>
          <ul className="space-y-3 text-sm text-slate-700">
            <li className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
                <UserRound className="size-4" aria-hidden />
              </span>
              Salma (sister)
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
                <ShieldCheck className="size-4" aria-hidden />
              </span>
              Bhorsha safety team
            </li>
            <li className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
                <Phone className="size-4" aria-hidden />
              </span>
              999, if you ask us to call
            </li>
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* R12 Report flood                                                    */
/* ------------------------------------------------------------------ */

const DEPTH_OPTIONS: Array<{
  value: FloodReportForm['waterLevel'];
  label: string;
  hint: string;
}> = [
  { value: 'ANKLE_DEEP', label: 'Ankle deep', hint: 'Cars can pass slowly' },
  { value: 'KNEE_DEEP', label: 'Knee deep', hint: 'Only big vehicles' },
  { value: 'ROAD_CLOSED', label: 'Road closed', hint: 'Nothing can pass' },
];

/** R12 Report flood. The report is sent without showing the rider's name to other riders. */
export function ReportFlood() {
  const [waterLevel, setWaterLevel] = useState<FloodReportForm['waterLevel']>('KNEE_DEEP');
  const [place, setPlace] = useState<Place>({ label: 'Mirpur Road, near Technical', lat: 23.7806, lng: 90.3673 });
  const [changingPlace, setChangingPlace] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const report = useMutation({ mutationFn: reportFloodedRoad });

  async function submit() {
    const checked = floodReportSchema.safeParse({
      road: place.label,
      waterLevel,
      lat: place.lat,
      lng: place.lng,
    });
    if (!checked.success) {
      setErrors(zodFieldErrors(checked.error));
      return;
    }
    setErrors({});
    report.mutate(checked.data);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        className="mb-0"
        eyebrow={null}
        title="Report flood"
        description="Help the next rider. Your report shows on the map for 2 hours."
      />

      <Card>
        <CardBody className="space-y-5">
          <div>
            <p className="mb-3 text-sm font-semibold text-[#10231b]">Where is the water?</p>
            <div className="flex items-center gap-3 rounded-[1.25rem] border border-emerald-950/10 bg-[#f7fbf8] px-4 py-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-[#0B7266]">
                <MapPin className="size-5" aria-hidden />
              </span>
              <p className="min-w-0 flex-1 font-bold text-[#10231b]">{place.label}</p>
              <button
                type="button"
                aria-expanded={changingPlace}
                onClick={() => setChangingPlace((value) => !value)}
                className="shrink-0 text-sm font-semibold text-[#0B7266] hover:underline focus-visible:outline-2 focus-visible:outline-[#0B7266]"
              >
                Change
              </button>
            </div>
            {changingPlace && (
              <div className="mt-3">
                <PlaceAutocompleteInput
                  label={<span className="sr-only">Flood location</span>}
                  value={place}
                  placeholder="Search the flooded place"
                  onClear={() => {}}
                  onSelect={(next) => {
                    setPlace(next);
                    setChangingPlace(false);
                    report.reset();
                  }}
                />
              </div>
            )}
            {(errors.road ?? (report.error instanceof ApiError ? report.error.fieldErrors.road : undefined)) && (
              <p role="alert" className="mt-2 text-sm font-medium text-rose-700">
                {errors.road ?? (report.error instanceof ApiError ? report.error.fieldErrors.road : undefined)}
              </p>
            )}
          </div>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-[#10231b]">How deep is it?</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {DEPTH_OPTIONS.map((option) => {
                const selected = waterLevel === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={report.isPending}
                    onClick={() => {
                      setWaterLevel(option.value);
                      report.reset();
                    }}
                    className={cn(
                      'relative rounded-[1.25rem] border p-4 text-left transition disabled:opacity-50',
                      selected
                        ? 'border-[#0B7266] bg-[#dcf2e3]'
                        : 'border-emerald-950/10 bg-white hover:border-[#0B7266]/40',
                    )}
                  >
                    {selected && (
                      <span className="absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-[#0B7266] text-white">
                        <Check className="size-4" aria-hidden />
                      </span>
                    )}
                    <Droplets className={cn('size-7', selected ? 'text-[#0B7266]' : 'text-slate-400')} aria-hidden />
                    <span className="mt-2 block font-bold text-[#10231b]">{option.label}</span>
                    <span className="mt-0.5 block text-sm text-slate-600">{option.hint}</span>
                  </button>
                );
              })}
            </div>
            {(errors.waterLevel ?? (report.error instanceof ApiError ? report.error.fieldErrors.waterLevel ?? report.error.fieldErrors.water_level : undefined)) && (
              <p role="alert" className="mt-2 text-sm font-medium text-rose-700">
                {errors.waterLevel ?? (report.error instanceof ApiError ? report.error.fieldErrors.waterLevel ?? report.error.fieldErrors.water_level : undefined)}
              </p>
            )}
          </fieldset>

          {report.isError && (
            <>
              <ErrorAlert error={report.error} title={conflictTitle(report.error, 'Flood report could not be sent')} />
              {apiFieldErrorList(report.error, ['road', 'waterLevel', 'water_level'])}
            </>
          )}

          <Button
            size="lg"
            className="w-full"
            loading={report.isPending}
            disabled={report.isPending || report.isSuccess}
            onClick={() => void submit()}
          >
            {report.isSuccess ? (
              <>
                <Check className="size-5" aria-hidden /> Report sent
              </>
            ) : (
              'Send report'
            )}
          </Button>

          <p className="text-center text-sm text-slate-600">Your name is not shown.</p>
        </CardBody>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* R10 Rides going your way                                            */
/* ------------------------------------------------------------------ */

interface TripEnds {
  pickup: Place;
  dropoff: Place;
  distanceKm: number;
}

const FALLBACK_CENTER = { lat: 23.7806, lng: 90.407 }; // Mohakhali, as in the share hub.

let cachedSelectionRaw: string | null | undefined;
let cachedSelectionEnds: TripEnds | null = null;

function storedTripEnds(): TripEnds | null {
  try {
    const raw = window.sessionStorage.getItem('bhorsha-ride-selection');
    if (raw === cachedSelectionRaw) return cachedSelectionEnds;
    cachedSelectionRaw = raw;
    cachedSelectionEnds = null;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      pickup?: Place | null;
      dropoff?: Place | null;
      distanceKm?: number;
    };
    if (!parsed.pickup || !parsed.dropoff) return null;
    cachedSelectionEnds = {
      pickup: parsed.pickup,
      dropoff: parsed.dropoff,
      distanceKm: Math.max(0.5, parsed.distanceKm || distanceKm(parsed.pickup, parsed.dropoff)),
    };
    return cachedSelectionEnds;
  } catch {
    return null;
  }
}

const subscribeToNothing = () => () => {};
const noStoredEnds = () => null;

const DESIGN_RIDES = [
  {
    name: 'Sharmin Akter',
    rating: '4.9',
    trust: 95,
    gettingOutAt: 'Mohakhali',
    price: 190,
    joinLabel: 'Join her ride',
  },
  {
    name: 'Tanvir Rahman',
    rating: '4.8',
    trust: 90,
    gettingOutAt: 'Gulshan 1',
    price: 210,
    joinLabel: 'Join his ride',
  },
] as const;

/**
 * R10 Rides going your way. The design cards stay as designed; when a live
 * nearby offer maps to a card, Join sends the real join request for it.
 * With no live offer, Join never fakes success.
 */
export function RidesGoingYourWay() {
  const searchParams = useSearchParams();
  const storedEnds = useSyncExternalStore(subscribeToNothing, storedTripEnds, noStoredEnds);
  const [notice, setNotice] = useState<string | null>(null);
  const [joiningName, setJoiningName] = useState<string | null>(null);
  const [requestedNames, setRequestedNames] = useState<string[]>([]);
  const join = useCreateJoinRequest();

  const ends = useMemo<TripEnds | null>(() => {
    const pickupLat = Number(searchParams.get('pickupLat'));
    const pickupLng = Number(searchParams.get('pickupLng'));
    const dropoffLat = Number(searchParams.get('dropoffLat'));
    const dropoffLng = Number(searchParams.get('dropoffLng'));
    if ([pickupLat, pickupLng, dropoffLat, dropoffLng].every((value) => Number.isFinite(value) && value !== 0)) {
      const pickup = { label: searchParams.get('pickup') ?? 'Pickup', lat: pickupLat, lng: pickupLng };
      const dropoff = { label: searchParams.get('dropoff') ?? 'Drop-off', lat: dropoffLat, lng: dropoffLng };
      return { pickup, dropoff, distanceKm: Math.max(0.5, distanceKm(pickup, dropoff)) };
    }
    return storedEnds;
  }, [searchParams, storedEnds]);

  const center = ends?.pickup ?? FALLBACK_CENTER;
  const offersQuery = useNearbyOffers({ lat: center.lat, lng: center.lng, radius_km: 5 });
  const offers = offersQuery.data ?? [];

  function joinRide(rideName: string, offer: NearbyOffer | undefined) {
    if (!offer) {
      setNotice('This ride is not live to join yet. Keep your own ride, or check again in a few minutes.');
      return;
    }
    if (!ends) {
      setNotice('Choose your pickup and drop-off first, then you can ask to join a live ride.');
      return;
    }
    const target =
      offer.kind === 'RIDE' && offer.ride_id !== null
        ? { ride_id: offer.ride_id }
        : offer.route_offer_id !== null
          ? { route_offer_id: offer.route_offer_id }
          : null;
    if (!target) {
      setNotice('This ride is no longer open to join. Please pick another one.');
      return;
    }
    setNotice(null);
    setJoiningName(rideName);
    join.mutate(
      {
        ...target,
        seats: 1,
        pickup_lat: ends.pickup.lat,
        pickup_lng: ends.pickup.lng,
        dropoff_lat: ends.dropoff.lat,
        dropoff_lng: ends.dropoff.lng,
        distance_km: ends.distanceKm,
      },
      {
        onSuccess: () => setRequestedNames((names) => [...names, rideName]),
        onSettled: () => setJoiningName(null),
      },
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        className="mb-0"
        eyebrow={null}
        title="Rides going your way"
        description="Your fare drops when someone shares part of the route. Your drop-off does not change."
      />

      {notice && (
        <Alert tone="warning" title="Not joined yet">
          {notice}
        </Alert>
      )}
      {join.isError && (
        <ErrorAlert error={join.error} title={conflictTitle(join.error, 'Join request could not be sent')} />
      )}

      <div className="space-y-3">
        {DESIGN_RIDES.map((ride, index) => {
          const requested = requestedNames.includes(ride.name);
          return (
            <Card key={ride.name}>
              <CardBody>
                <div className="flex items-center gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#dcf2e3] text-lg font-extrabold text-[#0B7266]">
                    {ride.name[0]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#10231b]">{ride.name}</p>
                    <p className="text-sm text-slate-600">
                      ★ {ride.rating} · Trust {ride.trust}
                    </p>
                    <p className="text-sm text-slate-600">Getting out at {ride.gettingOutAt}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xl font-extrabold text-[#10231b]">{formatTk(ride.price)}</p>
                    <p className="text-sm text-slate-400 line-through">{formatTk(285)}</p>
                  </div>
                </div>
                <Button
                  size="lg"
                  className="mt-4 w-full"
                  loading={joiningName === ride.name}
                  disabled={requested || joiningName !== null}
                  onClick={() => joinRide(ride.name, offers[index])}
                >
                  {requested ? 'Requested' : ride.joinLabel}
                </Button>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <ButtonLink href="/rider/choose" variant="secondary" size="lg" className="w-full">
        No thanks, keep my own ride
      </ButtonLink>

      <p className="text-center text-sm text-slate-600">
        You keep your seat. The driver earns the same.
      </p>
    </div>
  );
}
