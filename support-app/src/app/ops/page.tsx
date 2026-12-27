import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardBody } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Support workspace' };

const pages = [
  { href: '/ops/sos', title: 'SOS alerts', description: 'Respond to urgent requests for help.' },
  { href: '/ops/cases', title: 'Case queue', description: 'Assign, review and resolve complaints.' },
  { href: '/ops/support', title: 'My support cases', description: 'Continue cases assigned to you.' },
  { href: '/ops/strikes', title: 'Strikes', description: 'Review active and past strikes.' },
  { href: '/ops/appeals', title: 'Appeals', description: 'Decide pending strike appeals.' },
  { href: '/ops/audit-logs', title: 'Audit log', description: 'See changes made by staff and the system.' },
];

export default function OpsHomePage() {
  return (
    <>
      <PageHeader title="Support workspace" description="SOS alerts, cases and safety review." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {pages.map((page) => <li key={page.href}><Link href={page.href} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"><Card className="h-full transition-colors hover:border-teal-300"><CardBody><h2 className="text-base font-semibold text-slate-900">{page.title}</h2><p className="mt-1 text-sm text-slate-600">{page.description}</p></CardBody></Card></Link></li>)}
      </ul>
    </>
  );
}
