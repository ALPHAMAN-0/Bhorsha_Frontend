'use client';

import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ChoiceCards, Field, FieldSet, Input } from '@/components/ui/field';
import { useForm } from '@/lib/forms/use-form';
import { useOnLeave } from '@/lib/use-on-leave';
import { useReportFlood } from '../hooks';
import { DEPTH_LABEL, FLOOD_WHERE_MAX, type FloodDepth, floodNote } from '../types';

const DEPTHS: ReadonlyArray<{ value: FloodDepth; title: string; text: string }> = [
  { value: 'ANKLE', title: DEPTH_LABEL.ANKLE, text: 'Cars can pass slowly' },
  { value: 'KNEE', title: DEPTH_LABEL.KNEE, text: 'Only big vehicles pass' },
  { value: 'CLOSED', title: DEPTH_LABEL.CLOSED, text: 'Nothing can pass' },
];

/** Reports deep water at the place of this device. */
export function FloodReportForm() {
  const report = useReportFlood();
  const form = useForm(() => import('../forms').then((rules) => rules.floodForm), { depth: '', where: '' });
  // The next visit is about another place.
  useOnLeave(() => {
    if (form.sent) form.reset();
  });

  if (form.sent) {
    return (
      <Alert tone="success" title="Thank you">
        Riders and drivers nearby see it now, for 3 hours. When more people confirm it, bikes are not sent that way.
      </Alert>
    );
  }
  return (
    <form className="space-y-5" {...form.sendTo((input) => report.mutateAsync(floodNote(input)))}>
      <p className="text-note text-muted">Do this while you are at the water: we use your location as the spot. Your name is not shown.</p>
      <FieldSet label="How deep is it?" error={form.problem('depth')}>
        <ChoiceCards name="depth" className="sm:grid-cols-3" value={form.values.depth} options={DEPTHS} onChange={(depth) => form.set('depth', depth)} />
      </FieldSet>
      <Field label="Where exactly? (optional)" error={form.problem('where')}>
        <Input maxLength={FLOOD_WHERE_MAX} placeholder="Under the flyover" {...form.text('where')} />
      </Field>
      <ErrorAlert error={form.error} title="The report was not sent" />
      <Button type="submit" size="lg" className="w-full" loading={form.busy}>
        Send report
      </Button>
    </form>
  );
}
