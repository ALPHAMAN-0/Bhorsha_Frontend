'use client';

import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { VEHICLE_LABEL, type VehicleType } from '@/features/fleet/types';
import { ListState } from '@/features/ops/list';
import { useRead } from '@/lib/api/use-read';
import { formatDate, formatTk } from '@/lib/format';
import { fareName, firstKm } from '../fares';
import { fareRulesRead } from '../reads';
import type { FareRule } from '../types';
import { ChangeFare } from './change-fare';
import { FareHistory } from './fare-history';

/** O16 (Admin): the prices in use, a form to change one, and every earlier version. */
export function FareRules() {
  const rules = useRead(fareRulesRead);
  /** The prices as they were when "Change" was pressed: the API refuses to change prices that are no longer in use. */
  const [editing, setEditing] = useState<FareRule | null>(null);
  const [saved, setSaved] = useState<VehicleType | null>(null);
  const edit = (rule: FareRule | null) => {
    setSaved(null);
    setEditing(rule);
  };
  return (
    <div className="space-y-6">
      <ListState query={rules} what="the prices" isEmpty={(items) => items.length === 0} empty={<EmptyState title="No prices are set" />}>
        {(items) => {
          const inUse = items.find(({ vehicleType }) => vehicleType === editing?.vehicleType);
          return (
            <>
              <ul className="grid gap-6 md:grid-cols-3">
                {items.map((item) => (
                  <li key={item.vehicleType}>
                    <FareCard rule={item} editing={item === inUse} onEdit={() => edit(item)} />
                  </li>
                ))}
              </ul>
              {saved && (
                <Alert tone="success" title={`The ${fareName(saved)} is saved`}>
                  New bookings use it from now. Rides that are already booked keep their price.
                </Alert>
              )}
              {editing && (
                <ChangeFare
                  key={editing.id}
                  rule={editing}
                  newer={inUse?.id === editing.id ? undefined : inUse}
                  onEdit={edit}
                  onSaved={() => {
                    setEditing(null);
                    setSaved(editing.vehicleType);
                  }}
                />
              )}
            </>
          );
        }}
      </ListState>
      <FareHistory />
    </div>
  );
}

function FareCard({ rule, editing, onEdit }: { rule: FareRule; editing: boolean; onEdit: () => void }) {
  const name = VEHICLE_LABEL[rule.vehicleType];
  return (
    <Card className="h-full">
      <CardHeader title={name} actions={<Badge tone="green">In use</Badge>} />
      <CardBody>
        <dl className="grid grid-cols-2 gap-4 border-b border-line pb-4">
          <Figure label={`First ${firstKm(rule)}`} value={formatTk(rule.baseTk)} />
          <Figure label="Each km after" value={formatTk(rule.perKmTk)} />
        </dl>
        <div className="py-4">
          <DetailList
            items={[
              { label: `Legal limit, first ${firstKm(rule)}`, value: formatTk(rule.ceilingBaseTk) },
              { label: 'Legal limit, each km', value: formatTk(rule.ceilingPerKmTk) },
              { label: 'Each minute', value: formatTk(rule.perMinTk) },
              { label: 'Shared ride', value: `${rule.shareDiscountPercent}% off` },
            ]}
          />
        </div>
        <p className="mb-2 text-note text-muted">{rule.updatedBy ? `Changed ${formatDate(rule.effectiveFrom)}` : 'Not changed yet'}</p>
        <Button variant={editing ? 'primary' : 'secondary'} className="w-full" aria-label={editing ? undefined : `Change the ${fareName(rule.vehicleType)}`} onClick={onEdit}>
          {editing ? 'Changing now' : 'Change'}
        </Button>
      </CardBody>
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-note text-muted">{label}</dt>
      <dd className="text-figure font-extrabold text-ink">{value}</dd>
    </div>
  );
}
