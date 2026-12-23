'use client';

import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { ConfirmDialog } from '@/features/ops/confirm-dialog';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime, humanize } from '@/lib/format';
import { useChangeZone, useRemoveZone } from '../hooks';
import { ZONE_REASON_MAX, type ZoneRule } from '../types';
import { areaText, endError, zoneChanges, zoneEdit, type ZoneState, zoneState } from '../zones';
import { VehicleChecks } from './vehicle-checks';

const STATE_TONE: Record<ZoneState, Tone> = { IN_FORCE: 'green', NOT_STARTED: 'blue', ENDED: 'gray', REMOVED: 'gray' };

export function ZoneRows({ zones, onShow }: { zones: ZoneRule[]; onShow: (id: number) => void }) {
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'remove'; zone: ZoneRule } | null>(null);
  const close = () => setDialog(null);
  return (
    <>
      <ul className="divide-y divide-slate-100">
        {zones.map((zone) => {
          const state = zoneState(zone);
          return (
            <li key={zone.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1 basis-64 space-y-1">
                <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                  Zone #{zone.id} <Badge tone={STATE_TONE[state]}>{humanize(state)}</Badge> <Badge>{humanize(zone.kind)}</Badge>
                </p>
                <p className="break-words text-slate-700">{zone.reason}</p>
                <p className="text-slate-700">
                  Bans {zone.vehicle_types.map((type) => VEHICLE_LABEL[type]).join(', ')}. Area: {areaText(zone)}.
                </p>
                <p className="text-xs leading-5 text-slate-500">
                  {formatDateTime(zone.starts_at)} to {formatDateTime(zone.ends_at)}. Made by <UserRef id={zone.created_by} />.
                  {zone.removed_at && (
                    <>
                      {' '}
                      Removed {formatDateTime(zone.removed_at)}
                      {zone.removed_by && (
                        <>
                          {' '}
                          by <UserRef id={zone.removed_by} />
                        </>
                      )}
                      .
                    </>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => onShow(zone.id)}>
                  Show on map
                </Button>
                {state !== 'REMOVED' && (
                  <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: 'edit', zone })}>
                    Change
                  </Button>
                )}
                {(state === 'IN_FORCE' || state === 'NOT_STARTED') && (
                  <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: 'remove', zone })}>
                    Remove
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {dialog?.kind === 'edit' && <ChangeZone zone={dialog.zone} onClose={close} />}
      {dialog?.kind === 'remove' && <RemoveZone zone={dialog.zone} onClose={close} />}
    </>
  );
}

function ChangeZone({ zone, onClose }: { zone: ZoneRule; onClose: () => void }) {
  const change = useChangeZone();
  const [form, setForm] = useState(() => zoneEdit(zone));
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((old) => ({ ...old, ...patch }));
  const changes = zoneChanges(zone, form);
  // A zone that has ended may still get a better reason, so its times count only when they change.
  const wrongEnd = changes.starts_at || changes.ends_at ? endError(form) : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!wrongEnd) change.mutate({ id: zone.id, ...changes }, { onSuccess: onClose });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Change zone #${zone.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="change-zone" loading={change.isPending} disabled={form.vehicles.length === 0 || Object.keys(changes).length === 0}>
            Save
          </Button>
        </>
      }
    >
      <form id="change-zone" onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">The kind and the area stay. For another area, remove this zone and make a new one.</p>
        <ErrorAlert error={change.error} title="Not saved" />
        <VehicleChecks value={form.vehicles} error={form.vehicles.length === 0 ? 'Choose at least one vehicle type.' : undefined} onChange={(vehicles) => set({ vehicles })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts (Dhaka time)">
            <Input type="datetime-local" required value={form.starts} onChange={(event) => set({ starts: event.target.value })} />
          </Field>
          <Field label="Ends (Dhaka time)" error={tried ? wrongEnd : undefined}>
            <Input type="datetime-local" required value={form.ends} onChange={(event) => set({ ends: event.target.value })} />
          </Field>
        </div>
        <Field label="Reason" hint="Riders see this.">
          <Textarea required minLength={3} maxLength={ZONE_REASON_MAX} value={form.reason} onChange={(event) => set({ reason: event.target.value })} />
        </Field>
      </form>
    </Dialog>
  );
}

function RemoveZone({ zone, onClose }: { zone: ZoneRule; onClose: () => void }) {
  const remove = useRemoveZone();
  return (
    <ConfirmDialog
      title={`Remove zone #${zone.id}?`}
      action="Remove"
      danger
      pending={remove.isPending}
      error={remove.error}
      onClose={onClose}
      onConfirm={() => remove.mutate(zone.id, { onSuccess: onClose })}
    >
      <p>The ban stops at once. The zone stays in this list as removed, and cannot be brought back.</p>
    </ConfirmDialog>
  );
}
