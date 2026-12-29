'use client';

import { History, LogOut, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { PageSkeleton } from '@/components/ui/feedback';
import { ActionBar, PageHeader } from '@/components/layout/page-header';
import { useLogout, useSession } from '@/features/identity/hooks';

export function RiderAccount() {
  const { data: user, isPending } = useSession();
  const logout = useLogout();
  if (isPending) return <PageSkeleton />;

  const initials = user?.fullName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'BR';
  return (
    <div className="space-y-5">
      <PageHeader className="mb-0" title="Account" description="Your rider details and quick links." />
      <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5">
      <Card>
        <CardBody className="flex items-center gap-4">
          <span className="grid size-16 place-items-center rounded-full bg-[#dcf2e3] text-xl font-bold text-[#14532d]">{initials}</span>
          <div>
            <p className="text-xl font-bold">{user?.fullName ?? 'Rider'}</p>
            <p className="text-sm text-slate-600">{user?.phone ?? 'Phone not loaded'}</p>
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Your details" />
        <CardBody>
          <DetailList items={[
            { label: 'Name', value: user?.fullName ?? '—' },
            { label: 'Phone', value: user?.phone ?? '—' },
            { label: 'Email', value: user?.email ?? 'Not added' },
            { label: 'Role', value: user?.role ?? 'RIDER' },
          ]} />
        </CardBody>
      </Card>
      </div>
      <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { href: '/rider/rides', label: 'Trips', icon: History },
          { href: '/rider/safety', label: 'Safety', icon: ShieldCheck },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 rounded-[1.25rem] border border-emerald-950/10 bg-white p-5 font-bold shadow-sm transition hover:bg-[#eef8f1]">
            <span className="grid size-10 place-items-center rounded-full bg-[#dcf2e3] text-[#14532d]"><Icon className="size-5" aria-hidden /></span>{label}
          </Link>
        ))}
      </div>
      <ActionBar>
        <Button variant="secondary" size="lg" className="w-full sm:w-auto" loading={logout.isPending} disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOut className="size-5" aria-hidden /> Sign out
        </Button>
      </ActionBar>
      </div>
      </div>
    </div>
  );
}
