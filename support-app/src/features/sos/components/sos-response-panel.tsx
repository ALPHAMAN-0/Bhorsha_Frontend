import type { ReactNode } from 'react';
import { ExternalLink, FileText, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { humanize } from '@/lib/format';
import { deliveries, type DeliveryTone } from '../sos';
import type { Sos } from '../types';

/** Immediate contact actions and the people, vehicle and delivery facts. */
export function SosResponsePanel({ sos, route }: { sos: Sos; route: string | null }) {
  const { person, ride, position } = sos;
  const [email, sms] = deliveries(sos);
  return (
    <aside className="space-y-5">
      <Card>
        <CardHeader title="Do this now" description="Use these links to contact the people involved." />
        <div className="space-y-2 px-5 py-4">
          <a href={`tel:${person.phone}`} className="flex h-11 items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800"><Phone className="size-4" aria-hidden />Call {person.full_name}</a>
          <a href="tel:999" className="flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50">Call 999</a>
          {ride && <ButtonLink href={`/ops/dispatch?rideId=${ride.id}`} variant="secondary" className="w-full">View ride #{ride.id}</ButtonLink>}
          {route && <a href={route} target="_blank" rel="noreferrer" className="flex h-10 items-center justify-center gap-2 rounded-lg bg-teal-50 px-4 text-sm font-medium text-teal-900 hover:bg-teal-100">Open location in Maps <ExternalLink className="size-3.5" aria-hidden /></a>}
          <p className="border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">When you have confirmed everyone is safe, record the outcome in the related case or audit log.</p>
        </div>
      </Card>

      <Card>
        <CardHeader title="People on this ride" />
        <div className="space-y-4 px-5 py-4">
          <PersonRow initials={initials(person.full_name)} name={person.full_name} subtitle={`${ROLE_LABEL[person.role]} · ${person.phone}`} />
          {ride?.driver_name ? <PersonRow initials={initials(ride.driver_name)} name={ride.driver_name} subtitle={`Driver${ride.driver_id ? ` · ID ${ride.driver_id}` : ''}`} /> : <p className="text-sm text-slate-500">{ride ? 'No driver is listed for this ride.' : 'No ride is linked to this alert.'}</p>}
          <dl className="border-t border-slate-100 pt-3">
            <Fact label="Vehicle" value={ride ? humanize(ride.vehicle_type) : 'No ride linked'} />
            <Fact label="Plate" value={ride?.vehicle_reg_no ?? 'Not available'} />
            <Fact label="Ride status" value={ride ? humanize(ride.status) : '—'} />
            <Fact label="Location" value={position ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}` : 'Not shared'} />
          </dl>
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
  );
}

function PersonRow({ initials: badge, name, subtitle }: { initials: string; name: string; subtitle: string }) {
  const contents = <><span className="grid size-9 shrink-0 place-items-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">{badge}</span><span className="min-w-0"><span className="block text-sm font-medium text-slate-900">{name}</span><span className="block text-xs text-slate-500">{subtitle}</span></span></>;
  return <div className="flex items-center gap-3">{contents}</div>;
}

function Delivery({ icon, label, text, tone }: { icon: ReactNode; label: string; text: string; tone: DeliveryTone }) {
  const status = { green: 'Sent', amber: 'Pending', red: 'Failed', gray: 'No contact' }[tone];
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-slate-500">{icon}</span>
      <div className="min-w-0 flex-1"><p className="text-xs text-slate-500">{label}</p><p className="mt-0.5 text-sm font-medium text-slate-900">{text}</p></div>
      <Badge tone={tone}>{status}</Badge>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3 py-1.5 text-xs"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>;
}

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
