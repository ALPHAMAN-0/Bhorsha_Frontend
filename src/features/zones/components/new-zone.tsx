'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useMemo, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Field, Input, Segmented, Textarea } from '@/components/ui/field';
import { useCreateZone } from '../hooks';
import { RADIUS_MAX_M, ZONE_REASON_MAX } from '../types';
import { addPoint, draftArea, EMPTY_DRAFT, type MapShape, type ZoneDraft, type ZoneErrors, zoneErrors, zoneInput } from '../zones';
import { VehicleChecks } from './vehicle-checks';
import { ZoneMap } from './zone-map';

export function NewZone() {
  const router = useRouter();
  const create = useCreateZone();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  // After the first try, each message goes away as soon as its field is right.
  const [tried, setTried] = useState(false);
  const errors: ZoneErrors = tried ? zoneErrors(draft) : {};
  const set = (patch: Partial<ZoneDraft>) => setDraft((old) => ({ ...old, ...patch }));

  const { kind, shape, points, radius } = draft;
  const shapes = useMemo((): MapShape[] => {
    const area = draftArea({ shape, points, radius });
    return area ? [{ id: 'new', label: 'The new zone', tone: kind === 'DIRECTIVE' ? 'ban' : 'water', area }] : [];
  }, [kind, shape, points, radius]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (Object.keys(zoneErrors(draft)).length > 0) return;
    create.mutate(zoneInput(draft), {
      onSuccess: () => {
        // Next keeps this page in memory: without this, "New zone" would open with the old answers.
        setDraft(EMPTY_DRAFT);
        setTried(false);
        router.push('/ops/zones');
      },
    });
  };

  return (
    <Card>
      <CardBody>
        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-1.5">
            <Segmented
              name="zone-kind"
              value={kind}
              onChange={(value) => set({ kind: value })}
              options={[
                { value: 'DIRECTIVE', label: 'Directive' },
                { value: 'DEEP_WATER', label: 'Deep water' },
              ]}
            />
            <p className="text-xs text-slate-500">
              {kind === 'DIRECTIVE' ? 'A ban by the authorities, such as motorcycles on a holiday.' : 'A flooded spot that you know of from outside the app.'}
            </p>
          </div>
          <VehicleChecks value={draft.vehicles} error={errors.vehicles} onChange={(vehicles) => set({ vehicles })} />

          <fieldset className="space-y-3">
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Area</legend>
            <Segmented
              name="zone-shape"
              value={shape}
              onChange={(value) => set({ shape: value })}
              options={[
                { value: 'circle', label: 'Circle' },
                { value: 'polygon', label: 'Polygon' },
              ]}
            />
            <ZoneMap shapes={shapes} onPick={(point) => setDraft((old) => ({ ...old, points: addPoint(old, point) }))} className="h-72 rounded-lg border border-slate-200 sm:h-96" />
            <div className="grid gap-4 sm:grid-cols-2">
              {shape === 'circle' ? (
                <>
                  <Field label="Centre" hint="Click on the map, or write latitude, longitude." error={errors.points}>
                    <Input required placeholder="23.7806, 90.4070" value={points} onChange={(event) => set({ points: event.target.value })} />
                  </Field>
                  <Field label="Radius (metres)">
                    <Input type="number" required min={1} max={RADIUS_MAX_M} step={1} value={radius} onChange={(event) => set({ radius: event.target.value })} />
                  </Field>
                </>
              ) : (
                <Field label="Corners, in order" hint="Click on the map for each corner, or write one per line. Delete a line to take it away." error={errors.points} className="sm:col-span-2">
                  <Textarea required rows={5} placeholder={'23.7806, 90.4070\n23.7850, 90.4100'} value={points} onChange={(event) => set({ points: event.target.value })} />
                </Field>
              )}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts (Dhaka time)" hint="Empty: now.">
              <Input type="datetime-local" value={draft.starts} onChange={(event) => set({ starts: event.target.value })} />
            </Field>
            <Field label="Ends (Dhaka time)" hint={kind === 'DEEP_WATER' ? 'Empty: the usual 3 hours.' : undefined} error={errors.ends}>
              <Input type="datetime-local" required={kind === 'DIRECTIVE'} value={draft.ends} onChange={(event) => set({ ends: event.target.value })} />
            </Field>
          </div>
          <Field label="Reason" hint="Riders see this.">
            <Textarea required minLength={3} maxLength={ZONE_REASON_MAX} value={draft.reason} onChange={(event) => set({ reason: event.target.value })} />
          </Field>

          <ErrorAlert error={create.error} title="The zone was not made" />
          <div className="flex justify-end gap-2">
            <ButtonLink href="/ops/zones" variant="secondary">
              Cancel
            </ButtonLink>
            <Button type="submit" loading={create.isPending}>
              Make the zone
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
