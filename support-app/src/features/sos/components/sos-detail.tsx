import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { deliveries } from '../sos';
import type { Sos, SosPreviewDetails } from '../types';
import { SosMapPanel } from './sos-map-panel';
import { SosResponsePanel } from './sos-response-panel';

/** O04: map, ride activity and immediate SOS response context. */
export function SosDetail({ sos, now, preview }: { sos: Sos; now: number; preview?: SosPreviewDetails }) {
  const sentAgo = Math.max(0, Math.floor((now - Date.parse(sos.sent_at)) / 1000));
  const { person, ride, position } = sos;
  const [email, sms] = deliveries(sos);
  const activity = preview?.activity ?? [
    { time: clock(sos.sent_at), text: `${person.full_name} sent the SOS alert` },
    { time: clock(sos.sent_at), text: email.text },
    { time: clock(sos.sent_at), text: sms.text },
  ];

  return (
    <div className="space-y-4">
      <header>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[21px] font-semibold leading-tight tracking-tight text-slate-900">SOS from {person.full_name}</h1>
          <Badge tone="red"><span className="size-1.5 rounded-full bg-current" />Not answered yet</Badge>
        </div>
        <p className="mt-1 text-xs text-slate-500">{ride ? `Ride ${ride.id}` : 'Not on a ride'}, sent {relativeSeconds(sentAgo)} ago</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.98fr)]">
        <div className="space-y-4">
          <SosMapPanel position={position} visualPreview={Boolean(preview)} />
          <Card className="overflow-hidden rounded-2xl">
            <h2 className="px-4 pt-3.5 text-sm font-semibold text-slate-900">What happened</h2>
            <ol className="px-4 pb-2">
              {activity.map((item, index) => (
                <li key={`${item.time}-${index}`} className="flex gap-4 py-2 text-xs leading-5">
                  <time className="w-9 shrink-0 font-medium tabular-nums text-slate-600">{item.time}</time>
                  <span className="text-slate-700">{item.text}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <SosResponsePanel sos={sos} preview={preview} />
      </div>
    </div>
  );
}

function clock(value: string): string {
  return new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function relativeSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}
