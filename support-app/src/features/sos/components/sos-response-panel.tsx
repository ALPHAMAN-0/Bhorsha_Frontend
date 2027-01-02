import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { deliveries } from '../sos';
import type { Sos, SosPreviewDetails } from '../types';

/** The compact response actions and passenger/vehicle facts shown beside the SOS map. */
export function SosResponsePanel({ sos, preview }: { sos: Sos; preview?: SosPreviewDetails }) {
  const { person, ride } = sos;
  const [email, sms] = deliveries(sos);
  const people = preview?.people ?? [
    { name: person.full_name, subtitle: `${person.role === 'RIDER' ? 'Rider' : person.role.toLowerCase()}, ${person.phone}` },
    ...(ride?.driver_name ? [{ name: ride.driver_name, subtitle: 'Driver' }] : []),
  ];

  return (
    <aside className="flex flex-col gap-4">
      <Card className="rounded-2xl px-4 py-4">
        <h2 className="mb-3 text-sm font-medium text-slate-900">Do this now</h2>
        <div className="space-y-2.5">
          <a href={`tel:${person.phone}`} className="flex h-12 items-center justify-center rounded-full bg-[#cb2b21] px-4 text-sm font-semibold text-white hover:bg-[#b8241b]">Call {person.full_name.split(' ')[0]}</a>
          <a href="tel:999" className="flex h-9 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 hover:bg-slate-50">Call 999</a>
          {preview?.driverPhone ? <a href={`tel:${preview.driverPhone}`} className="flex h-9 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-xs font-medium text-slate-800 hover:bg-slate-50">Call the driver</a> : ride?.driver_name ? <span title="The SOS response does not include the driver’s phone number." className="flex h-9 items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-xs text-slate-400">Call the driver</span> : null}
          {preview?.caseId ? <Link href={`/preview/cases/${preview.caseId}`} className="flex h-9 w-full items-center justify-center rounded-full bg-[#edf8f6] px-4 text-xs font-medium text-[#075d56] hover:bg-[#dff2ef]">View case {preview.caseId}</Link> : null}
          <button type="button" disabled className="h-9 w-full rounded-full px-4 text-xs font-medium text-[#08766c] disabled:cursor-default">Mark as safe</button>
        </div>
      </Card>

      <Card className="flex flex-col rounded-2xl px-4 py-3.5 lg:flex-1">
        <h2 className="mb-3 text-sm font-medium text-slate-900">People on this ride</h2>
        <div className="space-y-3.5">
          {people.map((item) => <PersonRow key={`${item.name}-${item.subtitle}`} name={item.name} subtitle={item.subtitle} />)}
          <dl className="border-t border-slate-100 pt-2.5">
            <Fact label="Car" value={preview?.vehicleName ?? (ride ? ride.vehicle_type.toLowerCase() : 'No ride linked')} />
            <Fact label="Plate" value={ride?.vehicle_reg_no ?? 'Not available'} />
            <Fact label="Emergency contact" value={preview?.emergencyContactName ?? (sos.sms_status === 'NO_CONTACT' ? 'Not available' : sos.sms_to ?? 'Not available')} />
          </dl>
        </div>
        {!preview && <p className="mt-auto pt-3 text-[11px] leading-4 text-slate-500">Email: {email.text}. Emergency contact: {sms.text}.</p>}
      </Card>
    </aside>
  );
}

function PersonRow({ name, subtitle }: { name: string; subtitle: string }) {
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d8f1ed] text-[11px] font-medium text-[#145b55]">{initials}</span>
      <span className="min-w-0"><span className="block truncate text-xs font-medium text-slate-900">{name}</span><span className="block truncate text-[10px] leading-4 text-slate-500">{subtitle}</span></span>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3 py-1 text-[11px]"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>;
}
