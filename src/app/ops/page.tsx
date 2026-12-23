import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardBody } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Ops console' };

const TILES = [
  { href: '/ops/live', title: 'Live map', text: 'Online drivers and active rides, updating live.' },
  { href: '/ops/cases', title: 'Case queue', text: 'Complaints to assign, review and resolve.' },
  { href: '/ops/dispatch', title: 'Dispatch inspector', text: 'Who was offered which ride, and what they answered.' },
];

export default function OpsHomePage() {
  return (
    <>
      <PageHeader title="Ops console" description="Tools for Support Officers and Admins." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TILES.map((tile) => (
          <li key={tile.href}>
            <Link href={tile.href} className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
              <Card className="h-full transition-colors hover:border-teal-300">
                <CardBody>
                  <h2 className="text-base font-semibold text-slate-900">{tile.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{tile.text}</p>
                </CardBody>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
