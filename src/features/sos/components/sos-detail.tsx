import Link from 'next/link';
import { ArrowLeft, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';
import { ago, deliveries, mapUrl, placeText, type DeliveryTone } from '../sos';
import type { Sos } from '../types';
import { SosMapPanel } from './sos-map-panel';
import { SosResponsePanel } from './sos-response-panel';

/** The SOS call, location and immediate response context. */
export function SosDetail({ sos, now, backHref }: { sos: Sos; now: number; backHref: string }) {
  const { person, ride, position } = sos;
  const route = position ? mapUrl(position) : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={backHref} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="size-4" aria-hidden />SOS alerts</Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">SOS from {person.full_name}</h1>
            <Badge tone="red"><span className="size-1.5 rounded-full bg-current" />Needs response</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">{ride ? `Ride #${ride.id}` : 'Not on a ride'} · Sent {ago(sos.sent_at, now)} · {formatDateTime(sos.sent_at)}</p>
        </div>
        <a href={`tel:${person.phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-700 px-5 text-sm font-semibold text-white shadow-sm hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"><Phone className="size-4" aria-hidden />Call {person.full_name.split(' ')[0]}</a>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.9fr)]">
        <div className="space-y-5">
          <SosMapPanel position={position} />
          <SosTimeline sos={sos} now={now} />
        </div>
        <SosResponsePanel sos={sos} route={route} />
      </div>
    </div>
  );
}

function SosTimeline({ sos, now }: { sos: Sos; now: number }) {
  const [email, sms] = deliveries(sos);
  const { person, position } = sos;
  return (
    <Card>
      <CardHeader title="What happened" description="Alert details and notification delivery status." />
      <ol className="divide-y divide-slate-100 px-5">
        <TimelineItem time={formatDateTime(sos.sent_at)} title={`${person.full_name} sent an SOS`} description={position ? placeText(position, now) : 'No location was included with this alert.'} />
        <TimelineItem time={formatDateTime(sos.sent_at)} title={email.text} description="Notification to the Bhorsha Ride safety inbox." tone={email.tone} />
        <TimelineItem time={formatDateTime(sos.sent_at)} title={sms.text} description={sms.tone === 'gray' ? 'The rider has not added an emergency contact.' : 'Notification to the rider’s emergency contact.'} tone={sms.tone} />
      </ol>
    </Card>
  );
}

function TimelineItem({ time, title, description, tone }: { time: string; title: string; description: string; tone?: DeliveryTone }) {
  const label = { green: 'Delivered', amber: 'Sending', red: 'Failed', gray: 'Not available' }[tone ?? 'gray'];
  return (
    <li className="flex gap-4 py-4">
      <time className="w-24 shrink-0 text-xs text-slate-500">{time}</time>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium text-slate-900">{title}</span>{tone && <Badge tone={tone}>{label}</Badge>}</div>
        <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      </div>
    </li>
  );
}
