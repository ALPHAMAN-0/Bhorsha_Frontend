'use client';

import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { ChoiceCards, Field, FieldSet, Input, Segmented, Textarea } from '@/components/ui/field';
import { useForm } from '@/lib/forms/use-form';
import type { LatLng } from '@/lib/geo';
import { useCreateZone } from '../hooks';
import { RADIUS_MAX_M, ZONE_REASON_MAX } from '../types';
import { addPoint, draftArea, EMPTY_DRAFT, type MapShape, zoneInput } from '../zones';
import { VehicleChecks } from './vehicle-checks';
import { ZoneMap } from './zone-map';

export function NewZone() {
  const router = useRouter();
  const create = useCreateZone();
  const form = useForm(() => import('../forms').then((rules) => rules.zoneForm), EMPTY_DRAFT);
  const { kind, shape, points, radius } = form.values;
  const shapes = useMemo((): MapShape[] => {
    const area = draftArea({ shape, points, radius });
    return area ? [{ id: 'new', label: 'The new zone', tone: kind === 'DIRECTIVE' ? 'ban' : 'water', area }] : [];
  }, [kind, shape, points, radius]);
  const pick = (point: LatLng) => form.set('points', addPoint({ shape, points }, point));

  return (
    <Card>
      <CardBody>
        <form
          className="space-y-6"
          {...form.sendTo(async (draft) => {
            await create.mutateAsync(zoneInput(draft));
            // Next keeps this page in memory: without this, "New zone" would open with the old answers.
            form.reset();
            router.push('/ops/zones');
          })}
        >
          <FieldSet label="Kind">
            <ChoiceCards
              name="kind"
              className="sm:grid-cols-2"
              value={kind}
              onChange={(value) => form.set('kind', value)}
              options={[
                { value: 'DIRECTIVE', title: 'Directive', text: 'A ban by the authorities, such as motorcycles on a holiday' },
                { value: 'DEEP_WATER', title: 'Deep water', text: 'A flooded spot that you know of from outside the app' },
              ]}
            />
          </FieldSet>
          <VehicleChecks value={form.values.vehicles} error={form.problem('vehicles')} onChange={(vehicles) => form.set('vehicles', vehicles)} />

          <FieldSet label="Area">
            <Segmented
              name="shape"
              value={shape}
              onChange={(value) => form.set('shape', value)}
              options={[
                { value: 'circle', label: 'Circle' },
                { value: 'polygon', label: 'Polygon' },
              ]}
            />
            <ZoneMap shapes={shapes} onPick={pick} className="my-3 h-72 rounded-xl border border-line sm:h-96" />
            <div className="grid gap-4 sm:grid-cols-2">
              {shape === 'circle' ? (
                <>
                  <Field label="Centre" hint="Click on the map, or write latitude, longitude" error={form.problem('points')}>
                    <Input required placeholder="23.7806, 90.4070" {...form.text('points')} />
                  </Field>
                  <Field label="Radius (metres)" hint={`1 to ${RADIUS_MAX_M.toLocaleString('en-US')}`} error={form.problem('radius')}>
                    <Input required inputMode="numeric" {...form.text('radius')} />
                  </Field>
                </>
              ) : (
                <Field
                  label="Corners, in order"
                  hint="Click on the map for each corner, or write one per line. Delete a line to take it away."
                  error={form.problem('points')}
                  className="sm:col-span-2"
                >
                  <Textarea required rows={5} placeholder={'23.7806, 90.4070\n23.7850, 90.4100'} {...form.text('points')} />
                </Field>
              )}
            </div>
          </FieldSet>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts (Dhaka time)" hint="Empty: now" error={form.problem('starts')}>
              <Input type="datetime-local" {...form.text('starts')} />
            </Field>
            <Field label="Ends (Dhaka time)" hint={kind === 'DEEP_WATER' ? 'Empty: the usual 3 hours' : undefined} error={form.problem('ends')}>
              <Input type="datetime-local" required={kind === 'DIRECTIVE'} {...form.text('ends')} />
            </Field>
          </div>
          <Field label="Reason" hint="Riders see this" error={form.problem('reason')}>
            <Textarea required maxLength={ZONE_REASON_MAX} {...form.text('reason')} />
          </Field>

          <ErrorAlert error={form.error} title="The zone was not made" />
          <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
            <ButtonLink href="/ops/zones" variant="secondary">
              Cancel
            </ButtonLink>
            <Button type="submit" loading={form.busy}>
              Make the zone
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
