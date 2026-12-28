'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, CarFront, Circle, CircleDot } from 'lucide-react';
import Link from 'next/link';
import { riderReportSchema, REPORT_REASONS } from './validation';

export function ReportProblemPreview() {
  const [reason, setReason] = useState<(typeof REPORT_REASONS)[number]>('Asked for extra money');
  const [details, setDetails] = useState('He asked for Tk 50 more than the fare.');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = riderReportSchema.safeParse({ reason, details });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Check your report.');
      setSent(false);
      return;
    }
    setError('');
    setSent(true);
  }

  return <main className="min-h-dvh bg-white text-[#151b1a]">
    <header className="mx-auto flex h-14 max-w-[480px] items-center justify-between px-6">
      <Link href="/preview/cases" aria-label="Back" className="grid size-8 place-items-center rounded-full hover:bg-slate-50"><ArrowLeft className="size-5" /></Link>
      <h1 className="text-sm font-medium">Report a problem</h1>
      <span className="size-8" aria-hidden />
    </header>
    <form id="r13-report" onSubmit={submit} className="mx-auto max-w-[480px] px-6 pt-2 pb-28">
      <h2 className="mb-3 text-xl font-semibold tracking-tight">What went wrong?</h2>
      <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#eaf7f4] text-[#087b70]"><CarFront className="size-5" /></span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">Banani to Gulshan 2</span><span className="block text-xs text-slate-500">Today 9:41 · Karim Hossain</span></span>
        <span className="text-sm font-medium">Tk 285</span>
      </div>
      <fieldset className="space-y-2" aria-describedby={error ? 'r13-error' : undefined}>
        <legend className="sr-only">Choose a problem</legend>
        {REPORT_REASONS.map((item) => {
          const selected = reason === item;
          return <button key={item} type="button" role="radio" aria-checked={selected} onClick={() => { setReason(item); setError(''); setSent(false); }} className={`flex h-10 w-full items-center justify-between rounded-xl border px-3 text-left text-sm transition-colors ${selected ? 'border-[#078477] bg-[#eff9f7]' : 'border-slate-200 hover:border-slate-300'}`}>
            <span>{item}</span>{selected ? <CircleDot className="size-5 text-[#078477]" /> : <Circle className="size-5 text-slate-300" />}
          </button>;
        })}
      </fieldset>
      <label htmlFor="r13-details" className="mb-1 mt-4 block text-[13px] font-medium">Tell us more (optional)</label>
      <textarea id="r13-details" rows={3} maxLength={1000} value={details} aria-invalid={!!error} onChange={(event) => { setDetails(event.target.value); setError(''); setSent(false); }} placeholder="Add any helpful details" className="block w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm placeholder:text-slate-400 focus:border-[#087b70] focus:ring-2 focus:ring-[#087b70]/20 focus:outline-none" />
      {error && <p id="r13-error" role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
      {sent && <p role="status" className="mt-2 text-xs text-teal-800">Report form validated in preview; nothing was sent.</p>}
      <p className="mt-2 text-xs leading-5 text-slate-500">We reply within 24 hours. Karim will not see your name.</p>
    </form>
    <div className="fixed inset-x-0 bottom-0 border-t border-slate-100 bg-white/95 px-6 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur">
      <div className="mx-auto max-w-[440px]"><button type="submit" form="r13-report" className="h-12 w-full rounded-full bg-[#087b70] text-sm font-semibold text-white transition-colors hover:bg-[#06675f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087b70]">Send report</button></div>
    </div>
  </main>;
}
