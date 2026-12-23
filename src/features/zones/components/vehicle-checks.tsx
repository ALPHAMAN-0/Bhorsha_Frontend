'use client';

import { VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from '@/features/fleet/types';

export function VehicleChecks({ value, error, onChange }: { value: VehicleType[]; error?: string; onChange: (value: VehicleType[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">Banned vehicle types</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {VEHICLE_TYPES.map((type) => (
          <label key={type} className="flex items-center gap-2 text-sm text-slate-900">
            <input
              type="checkbox"
              className="size-4 accent-teal-700"
              checked={value.includes(type)}
              onChange={(event) => onChange(event.target.checked ? [...value, type] : value.filter((other) => other !== type))}
            />
            {VEHICLE_LABEL[type]}
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </fieldset>
  );
}
