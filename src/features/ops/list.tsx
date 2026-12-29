'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { Field, Input, Segmented, Select } from '@/components/ui/field';
import { useHydrated } from '@/components/ui/use-hydrated';
import { humanize } from '@/lib/format';
import { positiveInt } from '@/lib/query-params';
import { dhakaDay } from './dates';

/** The part of a query that a list shows: loading, an error with a retry, nothing found, or the rows. */
export function ListState<T>({
  query,
  what,
  isEmpty,
  empty,
  children,
}: {
  query: { data: T | undefined; error: unknown; isPending: boolean; refetch: () => unknown };
  /** For the error: "Could not load the payments". */
  what: string;
  isEmpty: (data: T) => boolean;
  empty: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const hydrated = useHydrated();
  if (hydrated && query.error) {
    return (
      <div className="space-y-3 p-5">
        <ErrorAlert error={query.error} title={`Could not load ${what}`} />
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!hydrated || query.isPending || query.data === undefined) {
    return (
      <div className="space-y-2 p-5" aria-busy>
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }
  return isEmpty(query.data) ? empty : children(query.data);
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-4">{children}</div>;
}

/** The filters of a list, above its card. */
export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">{children}</div>;
}

/** One filter as chips. With `all`, a first chip takes the filter away. */
export function FilterChips<T extends string>({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string;
  all?: string;
  value: T | undefined;
  options: ReadonlyArray<{ value: T; label: ReactNode }>;
  onChange: (value: T | undefined) => void;
}) {
  return (
    <Segmented
      name={useId()}
      label={label}
      value={value ?? ''}
      options={[...(all ? [{ value: '' as const, label: all }] : []), ...options]}
      onChange={(next) => onChange(next || undefined)}
    />
  );
}

/** One dropdown of a filter bar; "any" clears it. */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  any,
  names,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: readonly T[];
  any: string;
  names?: Partial<Record<T, string>>;
  onChange: (value: T | undefined) => void;
}) {
  return (
    <Field label={label} className="w-44">
      <Select value={value ?? ''} onChange={(event) => onChange((event.target.value || undefined) as T | undefined)}>
        <option value="">{any}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {names?.[option] ?? humanize(option)}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** An input that is applied when the typing is done, and that follows the address when it changes. */
function useFilterInput(value: string) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.value = value;
  }, [value]);
  return { ref, defaultValue: value };
}

/** A user, ride or case number in a filter bar. Applied with Enter or on leaving the field; empty clears it. */
export function FilterNumber({ label, value, onChange }: { label: string; value: number | undefined; onChange: (value: number | undefined) => void }) {
  const field = useFilterInput(value === undefined ? '' : String(value));
  const apply = (input: HTMLInputElement) => {
    const next = positiveInt(input.value);
    input.value = next === undefined ? '' : String(next);
    if (next !== value) onChange(next);
  };
  return (
    <Field label={label} className="w-36">
      <Input
        {...field}
        inputMode="numeric"
        placeholder="Any"
        onBlur={(event) => apply(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') apply(event.currentTarget);
        }}
      />
    </Field>
  );
}

/** A day in a filter bar, up to today. A day that is not fully typed yet changes nothing. */
export function FilterDay({ label, value, onChange }: { label: string; value: string | undefined; onChange: (value: string | undefined) => void }) {
  const field = useFilterInput(value ?? '');
  return (
    <Field label={label} className="w-40">
      <Input
        {...field}
        type="date"
        min="2026-01-01"
        max={dhakaDay()}
        onChange={({ currentTarget: input }) => {
          if (input.validity.valid) onChange(input.value || undefined);
        }}
      />
    </Field>
  );
}
