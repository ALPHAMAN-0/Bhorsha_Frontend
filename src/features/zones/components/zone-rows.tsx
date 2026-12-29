'use client';

import { useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { VEHICLE_LABEL } from '@/features/fleet/types';
import { ConfirmDialog } from '@/features/ops/confirm-dialog';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime, humanize } from '@/lib/format';
import { useForm } from '@/lib/forms/use-form';
import { changeZoneForm } from '../forms';
import { useChangeZone, useRemoveZone } from '../hooks';
import { ZONE_REASON_MAX, type ZoneRule } from '../types';
import { areaText, zoneChanges, zoneEdit, type ZoneState, zoneState } from '../zones';
import { VehicleChecks } from './vehicle-checks';

const STATE_TONE: Record<ZoneState, Tone> = { IN_FORCE: 'green', NOT_STARTED: 'blue', ENDED: 'gray', REMOVED: 'gray' };

export function ZoneRows({ zones, onShow }: { zones: ZoneRule[]; onShow: (id: number) => void }) {
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'remove'; zone: ZoneRule } | null>(null);
  const close = () => setDialog(null);
  return (
    <>
      <ul className="divide-y divide-line">
        {zones.map((zone) => {
          const state = zoneState(zone);
          return (
            <li key={zone.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1 basis-64 space-y-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  Zone #{zone.id} <Badge tone={STATE_TONE[state]}>{humanize(state)}</Badge> <Badge>{humanize(zone.kind)}</Badge>
                </p>
                <p className="break-words text-ink-soft">{zone.reason}</p>
                <p className="text-ink-soft">
                  Bans {zone.vehicle_types.map((type) => VEHICLE_LABEL[type]).join(', ')}. Area: {areaText(zone)}.
                </p>
                <p className="text-note text-muted">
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
  const [schema] = useState(() => changeZoneForm(zone));
  const form = useForm(schema, zoneEdit(zone));
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Change zone #${zone.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.busy}>
            Cancel
          </Button>
          <Button type="submit" form="change-zone" loading={form.busy} disabled={!form.changed}>
            Save
          </Button>
        </>
      }
    >
      <form
        id="change-zone"
        className="space-y-4"
        {...form.sendTo(async (edit) => {
          const changes = zoneChanges(zone, edit);
          if (Object.keys(changes).length > 0) await change.mutateAsync({ id: zone.id, ...changes });
          onClose();
        })}
      >
        <p className="text-sm text-muted">The kind and the area stay. For another area, remove this zone and make a new one.</p>
        <ErrorAlert error={form.error} title="Not saved" />
        <VehicleChecks value={form.values.vehicles} error={form.problem('vehicles')} onChange={(vehicles) => form.set('vehicles', vehicles)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts (Dhaka time)" error={form.problem('starts')}>
            <Input type="datetime-local" required {...form.text('starts')} />
          </Field>
          <Field label="Ends (Dhaka time)" error={form.problem('ends')}>
            <Input type="datetime-local" required {...form.text('ends')} />
          </Field>
        </div>
        <Field label="Reason" hint="Riders see this" error={form.problem('reason')}>
          <Textarea required maxLength={ZONE_REASON_MAX} {...form.text('reason')} />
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
