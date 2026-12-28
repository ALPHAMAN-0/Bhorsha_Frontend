'use client';

import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Textarea } from '@/components/ui/field';
import { useCreateStrike, useUpdateCase } from '@/features/cases/hooks';
import { useSession } from '@/features/identity/hooks';
import { CLOSED_CASE_STATUSES, type SupportCase } from '@/features/cases/types';
import { caseResolutionSchema } from '@/features/cases/validation';

export function CaseDecision({ item, preview = false }: { item: SupportCase; preview?: boolean }) {
  const [decision, setDecision] = useState<'UPHELD' | 'DISMISSED'>('UPHELD');
  const [reason, setReason] = useState(item.resolution ?? '');
  const [reasonError, setReasonError] = useState('');
  const [previewMessage, setPreviewMessage] = useState('');
  const { data: me } = useSession(!preview);
  const update = useUpdateCase(item.id);
  const createStrike = useCreateStrike(item.subject_id ?? 0);
  const closed = CLOSED_CASE_STATUSES.includes(item.status);
  const assigned = item.assigned_to !== null && item.assigned_to === me?.id;
  const isBusy = update.isPending || createStrike.isPending;

  function decide(withStrike: boolean) {
    const parsed = caseResolutionSchema.safeParse({ status: decision, resolution: reason });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? 'Check the decision reason.');
      return;
    }
    setReasonError('');
    if (preview) {
      setPreviewMessage('Validation passed. Preview only; no decision was saved.');
      return;
    }
    update.mutate({ status: parsed.data.status, resolution: parsed.data.resolution }, {
      onSuccess: (updated) => {
        if (decision === 'UPHELD' && withStrike && updated.subject_id !== null) {
          createStrike.mutate({ caseId: updated.id, userId: updated.subject_id, reason: parsed.data.resolution });
        }
      },
    });
  }

  return (
    <Card className="overflow-hidden rounded-[15px] border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
      <CardBody className="space-y-2.5 px-4 py-3.5">
        <h2 className="mb-0.5 text-[15px] font-medium text-slate-900">Decide this case</h2>
        {closed ? <Alert tone={item.status === 'UPHELD' ? 'success' : 'info'} title={`Case ${item.status.toLowerCase()}`}>{item.resolution || 'This case is closed and can no longer be changed.'}</Alert> : <>
          <div className="space-y-1.5" role="radiogroup" aria-label="Case decision">
            <DecisionOption selected={decision === 'UPHELD'} title="Uphold" description="The driver broke the rule" onClick={() => setDecision('UPHELD')} />
            <DecisionOption selected={decision === 'DISMISSED'} title="Dismiss" description="There is not enough proof" onClick={() => setDecision('DISMISSED')} />
          </div>
          {!preview && me && !assigned && <Button variant="secondary" size="sm" loading={update.isPending} onClick={() => update.mutate({ assignedTo: me.id, ...(item.status === 'OPEN' ? { status: 'UNDER_REVIEW' as const } : {}) })}>Assign to me</Button>}
          <label htmlFor="decision-reason" className="block pt-1 text-[13px] font-medium text-slate-900">Reason, both people will see this</label>
          <Textarea id="decision-reason" rows={1} value={reason} maxLength={4000} aria-invalid={!!reasonError} onChange={(event) => { setReason(event.target.value); setReasonError(''); setPreviewMessage(''); }} placeholder="Explain the decision" className="h-10 resize-none rounded-xl px-3 text-[13px]" />
          {reasonError && <p role="alert" className="text-xs text-rose-700">{reasonError}</p>}
          {previewMessage && <p role="status" className="text-xs text-teal-800">{previewMessage}</p>}
          {update.error && <ErrorAlert error={update.error} title="The decision was refused" />}
          {createStrike.error && <ErrorAlert error={createStrike.error} title="The case was upheld, but the strike was not issued" />}
          {update.isSuccess && !update.isPending && !createStrike.isPending && <Alert tone="success">Decision saved.</Alert>}
          {preview ? <>
            <p className="text-xs text-slate-500">Preview actions run local validation only; nothing will be saved.</p>
            {decision === 'UPHELD' ? <>
              <Button className="mt-1 h-[47px] w-full rounded-full bg-[#087b70] text-sm font-semibold hover:bg-[#06675f]" onClick={() => decide(true)}>Uphold and give a strike</Button>
              <Button variant="ghost" className="h-8 w-full rounded-full text-[13px] font-medium text-teal-700" onClick={() => decide(false)}>Uphold without a strike</Button>
            </> : <Button variant="secondary" className="w-full rounded-full" onClick={() => decide(false)}>Dismiss case</Button>}
          </> : decision === 'UPHELD' ? <>
            {!assigned && <p className="text-xs text-amber-800">Assign this case to yourself before deciding.</p>}
            <Button className="mt-1 h-[47px] w-full rounded-full bg-[#087b70] text-sm font-semibold hover:bg-[#06675f]" disabled={!assigned || !reason.trim()} loading={isBusy} onClick={() => decide(true)}>Uphold and give a strike</Button>
            <Button variant="ghost" className="h-8 w-full rounded-full text-[13px] font-medium text-teal-700" disabled={!assigned || !reason.trim()} onClick={() => decide(false)}>Uphold without a strike</Button>
          </> : <Button variant="secondary" className="w-full rounded-full" disabled={!assigned || !reason.trim()} loading={isBusy} onClick={() => decide(false)}>Dismiss case</Button>}
        </>}
        {!preview && !closed && !me && <p className="text-xs text-slate-500">Sign in with a support account to decide this case.</p>}
      </CardBody>
    </Card>
  );
}

function DecisionOption({ selected, title, description, onClick }: { selected: boolean; title: string; description: string; onClick: () => void }) {
  return <button type="button" role="radio" aria-checked={selected} onClick={onClick} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${selected ? 'border-teal-600 bg-[#eff9f7]' : 'border-slate-200 hover:bg-slate-50'}`}>
    <span className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${selected ? 'border-teal-600' : 'border-slate-300'}`}>{selected && <span className="size-2 rounded-full bg-teal-600" />}</span>
    <span><span className="block text-sm font-medium text-slate-900">{title}</span><span className="block text-xs text-slate-500">{description}</span></span>
  </button>;
}
