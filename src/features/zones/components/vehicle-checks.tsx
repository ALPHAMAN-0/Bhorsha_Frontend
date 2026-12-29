'use client';

import { FieldSet } from '@/components/ui/field';
import { VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from '@/features/fleet/types';

export function VehicleChecks({ value, error, onChange }: { value: VehicleType[]; error?: string; onChange: (value: VehicleType[]) => void }) {
  return (
    <FieldSet label="Banned vehicle types" error={error}>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {VEHICLE_TYPES.map((type) => (
          <label key={type} className="flex min-h-8 items-center gap-2 text-body text-ink">
            <input
              type="checkbox"
              name="vehicles"
              className="size-4.5 accent-brand"
              checked={value.includes(type)}
              onChange={(event) => onChange(event.target.checked ? [...value, type] : value.filter((other) => other !== type))}
            />
            {VEHICLE_LABEL[type]}
          </label>
        ))}
      </div>
    </FieldSet>
  );
}
