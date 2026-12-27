'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { ArrowLeft, CarFront, Clock3, ExternalLink, FileText, MapPin, Phone, ShieldCheck, Siren, UserRound } from 'lucide-react';
import { Badge, type Tone } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/table';
import { ListState } from '@/features/ops/list';
import { useNow } from '@/features/ops/use-now';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { formatDateTime, humanize } from '@/lib/format';
import { type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import { useSosList } from '../hooks';
import { ago, deliveries, mapUrl, placeText, rideText } from '../sos';
import type { Sos } from '../types';

const parse = (params: ParamSource) => ({ page: positiveInt(params.get('page')) ?? 1 });
const search = ({ page }: { page: number }) => toSearch({ page: page === 1 ? undefined : page });
/** O04: select an alert from the live feed to see its response details. */
export function SosList() {
  const [{ page }, change] = useUrlFilters(parse, search);
  const list = useSosList(page);
  const now = useNow(10_000);
  const searchParams = useSearchParams();
  const selectedId = positiveInt(searchParams.get('alert'));
  const selected = useMemo(() => list.data?.items.find((item) => item.id === selectedId), [list.data, selectedId]);

  if (selectedId && selected) return <SosDetail sos={selected} now={now} onBack={() => change({ page })} />;

  return (
    <Card>
      <CardHeader title="All alerts" description="Newest first. Open an alert to see the caller, ride and response details." />
      <ListState query={list} what="the SOS alerts" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No SOS alerts" description="New alerts will appear here as soon as someone asks for help." icon={<Siren className="size-5" aria-hidden />} />}>
        {({ items, meta }) => (
          <>
            <ul className="divide-y divide-slate-100">
              {items.map((sos) => <AlertRow key={sos.id} sos={sos} now={now} />)}
            </ul>
            <Pagination {...meta} onPage={(next) => change({ page: next })} />
          </>
        )}
      </ListState>
    </Card>
  );
}

function AlertRow({ sos, now }: { sos: Sos; now: number }) {
  const { person, position } = sos;
  return (
    <li className="px-4 py-4 sm:px-5">
      <Link href={`/ops/sos?alert=${sos.id}`} className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-700">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-900">SOS from {person.full_name}</p>
            <p className="mt-1 text-sm text-slate-600">{rideText(sos)}</p>
          </div>
          <Badge tone="red"><span className="size-1.5 rounded-full bg-current" />Needs response</Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden />{formatDateTime(sos.sent_at)} · {ago(sos.sent_at, now)}</span>
          <span className="inline-flex items-center gap-1"><Phone className="size-3.5" aria-hidden />{person.phone}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{placeText(position, now)}</span>
        </div>
      </Link>
    </li>
  );
}

function SosDetail({ sos, now, onBack }: { sos: Sos; now: number; onBack: () => void }) {
  const { person, ride, position } = sos;
  const [email, sms] = deliveries(sos);
  const route = position ? mapUrl(position) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/ops/sos" onClick={onBack} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" aria-hidden />SOS alerts</Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">SOS from {person.full_name}</h1>
            <Badge tone="red"><span className="size-1.5 rounded-full bg-current" />Needs response</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">{ride ? `Ride #${ride.id}` : 'Not on a ride'} · Sent {ago(sos.sent_at, now)} · {formatDateTime(sos.sent_at)}</p>
        </div>
        <a href={`tel:${person.phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-700 px-5 text-sm font-semibold text-white shadow-sm hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"><Phone className="size-4" aria-hidden />Call {person.full_name.split(' ')[0]}</a>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.9fr)]">
        <div className="space-y-5">
          <MapPanel position={position} route={route} />
          <Card>
            <CardHeader title="What happened" description="Alert details and notification delivery status." />
            <ol className="divide-y divide-slate-100 px-5">
              <TimelineItem time={formatDateTime(sos.sent_at)} title={`${person.full_name} sent an SOS`} description={position ? placeText(position, now) : 'No location was included with this alert.'} />
              <TimelineItem time={formatDateTime(sos.sent_at)} title={email.text} description="Notification to the Bhorsha safety inbox." tone={email.tone} />
              <TimelineItem time={formatDateTime(sos.sent_at)} title={sms.text} description={sms.tone === 'gray' ? 'The rider has not added an emergency contact.' : 'Notification to the rider’s emergency contact.'} tone={sms.tone} />
            </ol>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader title="Do this now" description="Use these links to contact the people involved." />
            <div className="space-y-2 px-5 py-4">
              <a href={`tel:${person.phone}`} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800"><Phone className="size-4" aria-hidden />Call {person.full_name}</a>
              <a href="tel:999" className="flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50">Call 999</a>
              {ride?.driver_id && <a href={`/ops/users/${ride.driver_id}`} className="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50"><Phone className="size-4" aria-hidden />Contact driver</a>}
              {ride && <ButtonLink href={`/ops/dispatch?rideId=${ride.id}`} variant="secondary" className="w-full">View ride #{ride.id}</ButtonLink>}
              {route && <a href={route} target="_blank" rel="noreferrer" className="flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-50 px-4 text-sm font-medium text-teal-900 hover:bg-teal-100">Open location in Maps <ExternalLink className="size-3.5" aria-hidden /></a>}
              <p className="border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">When you have confirmed everyone is safe, record the outcome in the related case or audit log.</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="People on this ride" />
            <div className="space-y-4 px-5 py-4">
              <PersonRow initials={initials(person.full_name)} name={person.full_name} subtitle={`${ROLE_LABEL[person.role]} · ${person.phone}`} href={`/ops/users/${person.id}`} />
              {ride?.driver_name ? <PersonRow initials={initials(ride.driver_name)} name={ride.driver_name} subtitle={`Driver${ride.driver_id ? ` · ID ${ride.driver_id}` : ''}`} href={ride.driver_id ? `/ops/users/${ride.driver_id}` : undefined} /> : <p className="text-sm text-slate-500">{ride ? 'No driver is listed for this ride.' : 'No ride is linked to this alert.'}</p>}
              <div className="border-t border-slate-100 pt-3">
                <Fact label="Vehicle" value={ride ? humanize(ride.vehicle_type) : 'No ride linked'} />
                <Fact label="Plate" value={ride?.vehicle_reg_no ?? 'Not available'} />
                <Fact label="Ride status" value={ride ? humanize(ride.status) : '—'} />
                <Fact label="Location" value={position ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}` : 'Not shared'} />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Alert delivery" />
            <div className="space-y-3 px-5 py-4 text-sm">
              <Delivery icon={<FileText className="size-4" aria-hidden />} label="Safety inbox" text={email.text} tone={email.tone} />
              <Delivery icon={<Phone className="size-4" aria-hidden />} label="Emergency contact" text={sms.text} tone={sms.tone} />
              <p className="text-xs text-slate-500">Delivery information comes from this SOS alert.</p>
            </div>
          </Card>
        </aside>
      </div>
      <span className="sr-only"><CarFront /><UserRound /><ShieldCheck /></span>
    </div>
  );
}

function MapPanel({ position, route }: { position: Sos['position']; route: string | null }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-72 overflow-hidden bg-[#eef2ed] sm:h-[390px]">
        <div className="absolute inset-0 opacity-70" aria-hidden>
          <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(0deg, transparent 0 43%, #f8e9c7 43% 45%, transparent 45% 100%), linear-gradient(90deg, transparent 0 17%, #f8e9c7 17% 19%, transparent 19% 100%)', backgroundSize: '170px 125px' }} />
          <div className="absolute left-[8%] top-[20%] h-14 w-20 rounded bg-[#d6e9cc]" /><div className="absolute right-[12%] top-[14%] h-20 w-24 rounded bg-[#d6e9cc]" /><div className="absolute bottom-[12%] left-[18%] h-20 w-36 rounded-[45%] bg-[#b9dbe7]" /><div className="absolute right-[16%] bottom-[10%] h-16 w-32 rounded-[45%] bg-[#b9dbe7]" />
        </div>
        {position && <div className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-teal-700 text-white shadow-lg"><MapPin className="size-6" fill="currentColor" aria-hidden /></div>}
        {!position && <div className="absolute inset-0 grid place-items-center"><div className="rounded-xl bg-white/95 px-5 py-4 text-center shadow-sm"><MapPin className="mx-auto size-5 text-slate-500" aria-hidden /><p className="mt-2 text-sm font-medium text-slate-800">No location was shared</p><p className="mt-1 text-xs text-slate-500">Call the rider to confirm where they are.</p></div></div>}
        <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs text-slate-600 shadow-sm">{position ? `${position.source === 'DRIVER_LIVE' ? 'Driver location' : 'SOS location'} · ${formatDateTime(position.at)}` : 'Location unavailable'}</div>
        {route && <a href={route} target="_blank" rel="noreferrer" aria-label="Open location in Google Maps" className="absolute right-3 bottom-3 rounded-lg bg-white p-2 text-slate-700 shadow-sm hover:text-teal-800"><ExternalLink className="size-4" aria-hidden /></a>}
      </div>
    </Card>
  );
}

function TimelineItem({ time, title, description, tone }: { time: string; title: string; description: string; tone?: Tone }) {
  return <li className="flex gap-4 py-4"><time className="w-24 shrink-0 text-xs text-slate-500">{time}</time><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium text-slate-900">{title}</span>{tone && <Badge tone={tone}>{tone === 'green' ? 'Delivered' : tone === 'amber' ? 'Sending' : tone === 'red' ? 'Failed' : 'Not available'}</Badge>}</div><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></li>;
}

function PersonRow({ initials: badge, name, subtitle, href }: { initials: string; name: string; subtitle: string; href?: string }) {
  const contents = <><span className="grid size-9 shrink-0 place-items-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">{badge}</span><span className="min-w-0"><span className="block text-sm font-medium text-slate-900">{name}</span><span className="block text-xs text-slate-500">{subtitle}</span></span></>;
  return href ? <Link href={href} className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-teal-700">{contents}</Link> : <div className="flex items-center gap-3">{contents}</div>;
}

function Delivery({ icon, label, text, tone }: { icon: React.ReactNode; label: string; text: string; tone: Tone }) {
  return <div className="flex items-start gap-3"><span className="mt-0.5 text-slate-500">{icon}</span><div className="min-w-0 flex-1"><p className="text-xs text-slate-500">{label}</p><p className="mt-0.5 text-sm font-medium text-slate-900">{text}</p></div><Badge tone={tone}>{tone === 'green' ? 'Sent' : tone === 'amber' ? 'Pending' : tone === 'red' ? 'Failed' : 'No contact'}</Badge></div>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3 py-1.5 text-xs"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>;
}

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
