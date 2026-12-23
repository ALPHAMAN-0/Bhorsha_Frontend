'use client';

import type { ReactNode } from 'react';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { Field, Input, Select } from '@/components/ui/field';
import { humanize } from '@/lib/format';
import { positiveInt } from '@/lib/query-params';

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
  if (query.error) {
    return (
      <div className="space-y-3 p-5">
        <ErrorAlert error={query.error} title={`Could not load ${what}`} />
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (query.isPending || query.data === undefined) {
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
  return <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-5 py-4">{children}</div>;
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

/** A user, ride or case number in a filter bar. Applied with Enter or on leaving the field; empty clears it. */
export function FilterNumber({ label, value, onChange }: { label: string; value: number | undefined; onChange: (value: number | undefined) => void }) {
  const apply = (input: HTMLInputElement) => {
    const next = positiveInt(input.value);
    input.value = next === undefined ? '' : String(next);
    if (next !== value) onChange(next);
  };
  return (
    <Field label={label} className="w-36">
      {/* Remounted when the address changes, so it always shows the filter in use. */}
      <Input
        key={value ?? ''}
        inputMode="numeric"
        placeholder="Any"
        defaultValue={value ?? ''}
        onBlur={(event) => apply(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') apply(event.currentTarget);
        }}
      />
    </Field>
  );
}
