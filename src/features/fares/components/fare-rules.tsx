'use client';

import { type FormEvent, useState } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, DetailList } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { Pagination, Table, TBody, TD, TH, THead } from '@/components/ui/table';
import { VEHICLE_LABEL, VEHICLE_TYPES } from '@/features/fleet/types';
import { FilterBar, FilterSelect, ListState } from '@/features/ops/list';
import { useUrlFilters } from '@/features/ops/use-url-filters';
import { UserRef } from '@/features/ops/user-ref';
import { formatDateTime, formatTk } from '@/lib/format';
import { fareChanges, fareFiltersToSearch, parseFareFilters } from '../fares';
import { useChangeFareRule, useFareHistory, useFareRules } from '../hooks';
import { FARE_FIELDS, type FareField, type FareRule } from '../types';

const firstKm = (rule: FareRule) => `First ${rule.baseDistanceM / 1000} km`;

export function FareRules() {
  const rules = useFareRules();
  const [editing, setEditing] = useState<FareRule | null>(null);
  return (
    <div className="space-y-6">
      <ListState query={rules} what="the prices" isEmpty={(items) => items.length === 0} empty={<EmptyState title="No prices are set" />}>
        {(items) => (
          <ul className="grid gap-4 md:grid-cols-3">
            {items.map((rule) => (
              <li key={rule.id}>
                <Card className="h-full">
                  <CardHeader
                    title={VEHICLE_LABEL[rule.vehicleType]}
                    description={`Since ${formatDateTime(rule.effectiveFrom)}`}
                    actions={
                      <Button variant="secondary" size="sm" aria-label={`Change the ${VEHICLE_LABEL[rule.vehicleType]} prices`} onClick={() => setEditing(rule)}>
                        Change
                      </Button>
                    }
                  />
                  <CardBody>
                    <DetailList
                      items={[
                        { label: firstKm(rule), value: <Price value={rule.baseTk} limit={rule.ceilingBaseTk} /> },
                        { label: 'Each km after', value: <Price value={rule.perKmTk} limit={rule.ceilingPerKmTk} /> },
                        { label: 'Each minute', value: formatTk(rule.perMinTk) },
                        { label: 'Shared ride', value: `${rule.shareDiscountPercent}% off` },
                      ]}
                    />
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </ListState>
      <FareHistory />
      {editing && <ChangePrices rule={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Price({ value, limit }: { value: number; limit: number }) {
  return (
    <>
      {formatTk(value)} <span className="block text-xs text-slate-500">legal limit {formatTk(limit)}</span>
    </>
  );
}

function ChangePrices({ rule, onClose }: { rule: FareRule; onClose: () => void }) {
  const change = useChangeFareRule();
  const [form, setForm] = useState(() => Object.fromEntries(FARE_FIELDS.map((field) => [field, String(rule[field])])) as Record<FareField, string>);
  const changes = fareChanges(rule, form);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    change.mutate({ id: rule.id, ...changes }, { onSuccess: onClose });
  };
  const input = (field: FareField, min: number, max?: number) => (
    <Input
      type="number"
      inputMode="decimal"
      required
      step="0.01"
      min={min}
      max={max}
      value={form[field]}
      onChange={(event) => setForm((old) => ({ ...old, [field]: event.target.value }))}
    />
  );
  return (
    <Dialog
      open
      onClose={onClose}
      title={`${VEHICLE_LABEL[rule.vehicleType]} prices`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="fare-rule" loading={change.isPending} disabled={Object.keys(changes).length === 0}>
            Save
          </Button>
        </>
      }
    >
      <form id="fare-rule" onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">New prices count for every booking from now on. Rides that are already booked keep their price.</p>
        <ErrorAlert error={change.error} title="Not saved" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${firstKm(rule)} (Tk)`} hint={`Legal limit ${formatTk(rule.ceilingBaseTk)}`}>
            {input('baseTk', 0.01, rule.ceilingBaseTk)}
          </Field>
          <Field label="Each km after (Tk)" hint={`Legal limit ${formatTk(rule.ceilingPerKmTk)}`}>
            {input('perKmTk', 0.01, rule.ceilingPerKmTk)}
          </Field>
          <Field label="Each minute (Tk)" hint="0 turns it off">
            {input('perMinTk', 0)}
          </Field>
          <Field label="Shared ride discount (%)">{input('shareDiscountPercent', 0.01, 99.99)}</Field>
        </div>
      </form>
    </Dialog>
  );
}

function FareHistory() {
  const [filters, change] = useUrlFilters(parseFareFilters, fareFiltersToSearch);
  const history = useFareHistory(filters);
  return (
    <Card>
      <CardHeader title="All versions" description="A ride keeps the version it was booked with." />
      <FilterBar>
        <FilterSelect
          label="Vehicle"
          any="Any vehicle"
          value={filters.vehicleType}
          options={VEHICLE_TYPES}
          names={VEHICLE_LABEL}
          onChange={(vehicleType) => change({ vehicleType })}
        />
      </FilterBar>
      <ListState query={history} what="the versions" isEmpty={({ items }) => items.length === 0} empty={<EmptyState title="No versions match" />}>
        {({ items, meta }) => (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Vehicle</TH>
                  <TH>Used from</TH>
                  <TH>Until</TH>
                  <TH>Base fare</TH>
                  <TH>Each km</TH>
                  <TH>Each minute</TH>
                  <TH>Shared</TH>
                  <TH>Set by</TH>
                  <TH>Version</TH>
                </tr>
              </THead>
              <TBody>
                {items.map((rule) => (
                  <tr key={rule.id}>
                    <TD className="font-medium text-slate-900">{VEHICLE_LABEL[rule.vehicleType]}</TD>
                    <TD className="whitespace-nowrap">{formatDateTime(rule.effectiveFrom)}</TD>
                    <TD className="whitespace-nowrap">{rule.effectiveTo ? formatDateTime(rule.effectiveTo) : <Badge tone="green">In use</Badge>}</TD>
                    <TD>{formatTk(rule.baseTk)}</TD>
                    <TD>{formatTk(rule.perKmTk)}</TD>
                    <TD>{formatTk(rule.perMinTk)}</TD>
                    <TD>{rule.shareDiscountPercent}% off</TD>
                    <TD>{rule.updatedBy ? <UserRef id={rule.updatedBy} /> : '—'}</TD>
                    <TD>#{rule.id}</TD>
                  </tr>
                ))}
              </TBody>
            </Table>
            <Pagination {...meta} onPage={(page) => change({ page })} />
          </>
        )}
      </ListState>
    </Card>
  );
}
