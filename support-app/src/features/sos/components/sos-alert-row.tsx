import Link from 'next/link';
import { Clock3, MapPin, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/format';
import { ago, placeText, rideText } from '../sos';
import type { Sos } from '../types';

/** A scan-friendly row that opens the complete alert response view. */
export function SosAlertRow({ sos, now, page }: { sos: Sos; now: number; page: number }) {
  const { person, position } = sos;
  return (
    <li className="px-4 py-4 sm:px-5">
      <Link href={`/ops/sos?alert=${sos.id}${page > 1 ? `&page=${page}` : ''}`} className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-700">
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
