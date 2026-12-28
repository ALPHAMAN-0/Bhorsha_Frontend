import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import { OpsShell } from '@support/components/ops-shell';

export const metadata: Metadata = { title: 'Appeal preview' };

export default function AppealPreviewPage() {
  return (
    <OpsShell previewOperator>
      <Link href="/preview/strikes" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:underline"><ArrowLeft className="size-3.5" /> Strikes and appeals</Link>
      <PageHeader title="Sadia Afrin’s appeal" description="Appeal for Strike 5 · Received today at 09:11" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.9fr)]">
        <Card className="rounded-2xl"><CardBody className="space-y-5 p-5">
          <section><h2 className="text-sm font-semibold text-slate-900">What Sadia said</h2><p className="mt-2 text-sm leading-6 text-slate-700">I cancelled late because the pickup location in the app was wrong. I contacted support as soon as I noticed.</p></section>
          <div className="grid gap-x-8 gap-y-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
            <Fact label="Strike reason" value="Cancelled late 4 times" /><Fact label="Person" value="Sadia Afrin · Rider" />
            <Fact label="Case" value="Case 3" /><Fact label="Given by" value="Mahmud Hasan" />
          </div>
          <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-800"><Info className="mr-2 inline size-4 align-text-bottom" />This is sample content for checking the page layout. Decisions are not saved.</div>
        </CardBody></Card>
        <Card className="rounded-2xl"><CardBody className="space-y-4 p-5">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-slate-900">Decide this appeal</h2><Badge tone="green">61h left</Badge></div>
          <label className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-teal-600 bg-teal-50 p-3 opacity-80"><input type="radio" checked readOnly /><span><span className="block text-sm font-medium">Remove the strike</span><span className="text-xs text-slate-500">The appeal is accepted</span></span></label>
          <label className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-slate-200 p-3 opacity-70"><input type="radio" checked={false} readOnly /><span><span className="block text-sm font-medium">Keep the strike</span><span className="text-xs text-slate-500">The appeal is rejected</span></span></label>
          <label className="block text-xs font-medium text-slate-700">Reason, both people will see this<textarea disabled value="The pickup location was incorrect, so the cancellation should be excused." className="mt-1.5 min-h-20 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-600" /></label>
          <button type="button" disabled className="h-11 w-full rounded-full bg-teal-700 text-sm font-semibold text-white opacity-60">Accept appeal and remove strike</button>
        </CardBody></Card>
      </div>
    </OpsShell>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3"><span className="text-slate-500">{label}</span><span className="text-right font-medium text-slate-900">{value}</span></div>;
}
