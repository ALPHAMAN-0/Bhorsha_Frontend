'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { NAV } from '@/components/layout/nav-config';
import { Card, CardBody } from '@/components/ui/card';
import { useRole } from '@/features/identity/use-role';
import type { Role } from '@/features/identity/types';
import { nasrinAppUrl } from '@/lib/nasrin-app';

const PAGE_TEXT: Record<string, string> = {
  '/ops/live': 'Online drivers and active rides, updating live.',
  '/ops/dispatch': 'Who was offered which ride, and what they answered.',
  '/ops/rides': 'Every ride, with its riders, driver and fare.',
  '/ops/payments': 'bKash payments, refunds and the nightly checks.',
  '/ops/zones': 'Where some vehicles are not offered, and reports of deep water.',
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
          <Link href={href} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
            <Card className="h-full transition-colors hover:border-teal-300">
              <CardBody>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Icon className="size-4 text-teal-700" aria-hidden />
                  {label}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </CardBody>
            </Card>
          </Link>
        </li>
      ))}
      <li>
        <a href={nasrinAppUrl('/ops')} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" target="_blank" rel="noreferrer">
          <Card className="h-full transition-colors hover:border-teal-300">
            <CardBody>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900"><ExternalLink className="size-4 text-teal-700" aria-hidden />Support workspace</h2>
              <p className="mt-1 text-sm text-slate-600">SOS alerts, cases, strikes, appeals and audit log.</p>
            </CardBody>
          </Card>
        </a>
      </li>
    </ul>
  );
}
