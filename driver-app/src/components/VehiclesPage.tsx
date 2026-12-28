'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useForm } from '@/hooks/useForm';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { seatWords, vehicleWords } from '@/lib/rides';
import { PLATE_EXAMPLE, plateForm } from '@/lib/schemas';
import type { Vehicle, VehicleType } from '@/lib/types';
import { TextField } from './TextField';
import { ConfirmButton, ErrorText } from './ui';

const TYPES: VehicleType[] = ['CAR', 'CNG', 'BIKE'];

export function VehiclesPage() {
  const { data: vehicles, error, reload } = useLoad(api.vehicles);

  return (
    <>
      <ErrorText>{error}</ErrorText>
      {vehicles?.length === 0 && (
        <p>You have no vehicle yet. Add the one you drive.</p>
      )}
      {vehicles && vehicles.length > 0 && (
        <ul className="list">
          {vehicles.map((vehicle) => (
            <VehicleItem
              key={vehicle.id}
              vehicle={vehicle}
              onChanged={reload}
            />
          ))}
        </ul>
      )}
      {vehicles && <AddVehicle onAdded={reload} />}
    </>
  );
}

function VehicleItem({
  vehicle,
  onChanged,
}: {
  vehicle: Vehicle;
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const { busy, error, run } = useAction();

  async function change(regNo: string) {
    await api.changePlate(vehicle.id, regNo);
    await onChanged();
    setEditing(false);
  }

  function remove() {
    void run(async () => {
      await api.removeVehicle(vehicle.id);
      await onChanged();
    });
  }

  return (
    <li>
      <div className="row">
        <strong>{vehicle.regNo}</strong>
        <span className="muted">
          {vehicleWords(vehicle.type)} · {seatWords(vehicle.seats)}
        </span>
      </div>
      {editing ? (
        <PlateForm
          initial={vehicle.regNo}
          submit="Save"
          onSubmit={change}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="buttons">
          <ConfirmButton
            question={`Remove ${vehicle.regNo}?`}
            yes="Yes, remove"
            no="No, keep"
            disabled={busy}
            onConfirm={remove}
          >
            Remove
          </ConfirmButton>
          <button
            type="button"
            className="secondary"
            onClick={() => setEditing(true)}
          >
            Change plate
          </button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </li>
  );
}

function AddVehicle({ onAdded }: { onAdded: () => Promise<void> }) {
  const [type, setType] = useState<VehicleType>('CAR');
  const [added, setAdded] = useState(0);

  async function add(regNo: string) {
    await api.addVehicle(type, regNo);
    await onAdded();
    setAdded((n) => n + 1); // a new, empty form
  }

  return (
    <section className="card">
      <h2>Add a vehicle</h2>
      <label>
        Type
        <select
          value={type}
          onChange={(e) => setType(e.target.value as VehicleType)}
        >
          {TYPES.map((value) => (
            <option key={value} value={value}>
              {vehicleWords(value)}
            </option>
          ))}
        </select>
      </label>
      <PlateForm key={added} submit="Add vehicle" onSubmit={add} />
      {added > 0 && (
        <p role="status">
          Added. Now <Link href="/papers/">send its papers</Link>.
        </p>
      )}
    </section>
  );
}

function PlateForm({
  initial = '',
  submit,
  onSubmit,
  onCancel,
}: {
  initial?: string;
  submit: string;
  onSubmit: (regNo: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const form = useForm(plateForm, { regNo: initial });
  const plate = form.field('regNo');

  return (
    <form
      className="stack"
      noValidate
      onSubmit={form.submit(({ regNo }) => onSubmit(regNo))}
    >
      <TextField
        label="Number plate, in English"
        field={{
          ...plate,
          onChange: (typed) => plate.onChange(typed.toUpperCase()),
        }}
        autoCapitalize="characters"
        placeholder={PLATE_EXAMPLE}
        required
      />
      <ErrorText>{form.error}</ErrorText>
      <div className="buttons">
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Go back
          </button>
        )}
        <button type="submit" disabled={form.busy}>
          {submit}
        </button>
      </div>
    </form>
  );
}
