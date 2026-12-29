'use client';

import { useEffect, useRef } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { formatTk } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { EXAMPLE_KM, exampleRide, fareChanges, fareName, firstKm, overTheLimit } from '../fares';
import { useChangeFareRule } from '../hooks';
import type { FareRule } from '../types';

interface ChangeFareProps {
  /** The prices the form was opened with. */
  rule: FareRule;
  /** The prices in use, once they are no longer those. */
  newer: FareRule | undefined;
  /** Opens the form with these prices, or closes it with null. */
  onEdit: (rule: FareRule | null) => void;
  onSaved: () => void;
}

export function ChangeFare({ rule, newer, onEdit, onSaved }: ChangeFareProps) {
  const change = useChangeFareRule();
  const form = useForm(() => import('../forms').then((rules) => rules.fareForm(rule)), {
    baseTk: String(rule.baseTk),
    perKmTk: String(rule.perKmTk),
    shareDiscountPercent: String(rule.shareDiscountPercent),
    perMinTk: String(rule.perMinTk),
  });
  const { values } = form;
  const box = useRef<HTMLDivElement>(null);
  // On a phone the form opens below the three cards. The braces matter: a new Chrome answers a scroll
  // with a promise, and React takes what an effect returns for its clean-up.
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  const tooHigh = [
    ...(Number(values.baseTk) > rule.ceilingBaseTk ? [`the price for the first ${firstKm(rule)} to ${formatTk(rule.ceilingBaseTk)}`] : []),
    ...(Number(values.perKmTk) > rule.ceilingPerKmTk ? [`the price for each km to ${formatTk(rule.ceilingPerKmTk)}`] : []),
  ];

  return (
    <div ref={box} className="grid scroll-m-6 items-start gap-6 lg:grid-cols-[2fr_1fr]">
      <Card>
        <CardHeader title={`Change the ${fareName(rule.vehicleType)}`} />
        <CardBody>
          <form
            className="space-y-5"
            {...form.sendTo(async (checked) => {
              const changes = fareChanges(rule, checked);
              if (Object.keys(changes).length === 0) return onEdit(null);
              await change.mutateAsync({ id: rule.id, ...changes }).catch((refusal: unknown) => Promise.reject(overTheLimit(refusal)));
              onSaved();
            })}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={`First ${firstKm(rule)} (Tk)`} error={form.problem('baseTk')}>
                <Input inputMode="decimal" {...form.text('baseTk')} />
              </Field>
              <Field label="Each km after (Tk)" error={form.problem('perKmTk')}>
                <Input inputMode="decimal" {...form.text('perKmTk')} />
              </Field>
              <Field label="Shared ride discount (%)" error={form.problem('shareDiscountPercent')}>
                <Input inputMode="decimal" {...form.text('shareDiscountPercent')} />
              </Field>
              <Field label="Each minute (Tk)" hint="0 turns it off" error={form.problem('perMinTk')}>
                <Input inputMode="decimal" {...form.text('perMinTk')} />
              </Field>
            </div>
            {tooHigh.length > 0 && (
              <Alert tone="warning" title="This fare is above the legal limit">
                Lower {tooHigh.join(' and ')} or less to save.
              </Alert>
            )}
            {newer && !form.busy ? (
              <Alert tone="warning" title={`The ${fareName(rule.vehicleType)} has changed since you opened this form`}>
                <p>Somebody else has saved new prices. Yours were not saved.</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => onEdit(newer)}>
                  Show the new prices
                </Button>
              </Alert>
            ) : (
              <ErrorAlert error={form.error} title="The fare was not saved" />
            )}
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" disabled={form.busy} onClick={() => onEdit(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={form.busy} disabled={!form.changed || newer !== undefined}>
                Save fare
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
      <ExampleRide rule={rule} typed={values} />
    </div>
  );
}

function ExampleRide({ rule, typed }: { rule: FareRule; typed: Record<'baseTk' | 'perKmTk' | 'shareDiscountPercent' | 'perMinTk', string> }) {
  const prices = { baseTk: Number(typed.baseTk), perKmTk: Number(typed.perKmTk), shareDiscountPercent: Number(typed.shareDiscountPercent) };
  const now = exampleRide(rule, rule.baseDistanceM);
  const next = exampleRide(prices, rule.baseDistanceM);
  const limit = exampleRide({ baseTk: rule.ceilingBaseTk, perKmTk: rule.ceilingPerKmTk, shareDiscountPercent: 0 }, rule.baseDistanceM);
  const tk = (value: number) => (Number.isFinite(value) ? formatTk(value) : '—');
  return (
    <Card>
      <CardHeader title={`What a ${EXAMPLE_KM} km ride costs`} />
      <CardBody>
        <DetailList
          items={[
            { label: `First ${firstKm(rule)}`, value: tk(prices.baseTk) },
            { label: `${next.restKm} km at ${tk(prices.perKmTk)}`, value: tk(next.rest) },
          ]}
        />
        <div className="mt-4 border-t border-line pt-4">
          <DetailList
            items={[
              { label: 'Solo rider pays', value: tk(next.alone) },
              { label: 'Shared rider pays', value: tk(next.shared) },
              { label: 'Legal limit', value: tk(limit.alone) },
            ]}
          />
        </div>
        <p className="mt-5 text-body text-muted">Today a solo rider pays {tk(now.alone)} for this ride.</p>
        <p className="mt-2 text-note text-muted">Without the minutes and busy hours, which can add to a real fare up to the legal limit.</p>
      </CardBody>
    </Card>
  );
}
