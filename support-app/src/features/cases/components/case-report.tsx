'use client';

import { Card, CardBody } from '@/components/ui/card';
import type { SupportCase } from '@/features/cases/types';
import { formatTk, humanize } from '@/lib/format';

export function CaseReport({ item, reporterName, subjectName, preview }: { item: SupportCase; reporterName: string; subjectName: string; preview?: boolean }) {
  const facts = preview && item.type === 'OVERCHARGE'
    ? [['Locked fare', 'Tk 260'], ['Ride', `Ride ${item.ride_id ?? 21}`], ['Paid by the rider', 'Tk 310'], ['Driver', subjectName], ['Extra money claimed', 'Tk 50'], ['Legal limit', 'Tk 357']]
    : [['Ride', item.ride_id ? `Ride ${item.ride_id}` : 'Not linked'], ['Driver', subjectName], ['Amount claimed', formatTk(item.amount_claimed_tk === null ? null : Number(item.amount_claimed_tk))], ['Case type', humanize(item.type)], ['Reporter', reporterName], ['Status', humanize(item.status)]];

  return (
    <Card className="overflow-hidden rounded-[15px] border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
      <CardBody className="px-4 py-3.5 sm:px-4">
        <h2 className="text-[15px] font-medium text-slate-900">What {reporterName.split(' ')[0]} said</h2>
        <p className="mt-2 text-[13px] leading-[1.55] text-slate-600">{item.description}</p>
        <dl className="mt-4 grid gap-x-8 border-t border-slate-100 pt-2 sm:grid-cols-2">
          {facts.map(([label, value]) => <div key={label} className="flex min-h-[27px] items-center justify-between gap-3 text-xs"><dt className="text-slate-500">{label}</dt><dd className="text-right text-[13px] font-medium text-slate-900">{value}</dd></div>)}
        </dl>
      </CardBody>
    </Card>
  );
}
