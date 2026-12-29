'use client';

import Link from 'next/link';
import { NAV } from '@/components/layout/nav-config';
import { Card, CardBody } from '@/components/ui/card';
import { useRole } from '@/features/identity/use-role';
import type { Role } from '@/features/identity/types';
import { useSosList } from '@/features/sos/hooks';
import { dayText } from '@/features/sos/sos';
import { useNow } from './use-now';

const PAGE_TEXT: Record<string, string> = {
  '/ops/sos': 'People who asked for help.',
  '/ops/live': 'Online drivers and active rides, updating live.',
  '/ops/cases': 'Complaints to assign, review and resolve.',
  '/ops/dispatch': 'Who was offered which ride, and what they answered.',
  '/ops/strikes': 'Strikes of riders and drivers. Change one, or take it back.',
  '/ops/appeals': 'Strikes that someone does not accept. Decide who is right.',
  '/ops/rides': 'Every ride, with its riders, driver and fare.',
  '/ops/payments': 'bKash payments, refunds and the nightly checks.',
  '/ops/floods': 'Deep water that riders and drivers reported.',
  '/ops/zones': 'Where some vehicles are not offered, and until when.',
  '/ops/audit-logs': 'Who changed what, and when.',
  '/ops/users': 'Find, add, suspend or deactivate riders, drivers and staff.',
  '/ops/drivers': 'Check the papers of new drivers, then decide who may drive.',
  '/ops/fare-rules': 'What a ride costs, for each vehicle type.',
};

/** The pages of the menu, with what each is for. */
export const opsPages = (role: Role | undefined) =>
  NAV.ops.filter(({ href, adminOnly }) => href !== '/ops' && (!adminOnly || role === 'ADMIN')).map((item) => ({ ...item, text: PAGE_TEXT[item.href] }));

export function OpsTiles() {
  const role = useRole();
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {opsPages(role).map(({ href, label, icon: Icon, text }) => (
        <li key={href}>
          <Link href={href} className="block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            <Card className="h-full transition-colors hover:border-focus">
              <CardBody>
                <h2 className="flex items-center gap-2.5 text-card font-semibold text-ink">
                  <Icon className="size-5 text-brand" aria-hidden />
                  {label}
                </h2>
                <p className="mt-1 text-note text-muted">{href === '/ops/sos' ? <SosText otherwise={text} /> : text}</p>
              </CardBody>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The alerts at the top of every ops page keep this list up to date. */
function SosText({ otherwise }: { otherwise: string }) {
  const { data } = useSosList(1);
  const now = useNow(30_000);
  return now && data ? dayText(data, now) : otherwise;
}
