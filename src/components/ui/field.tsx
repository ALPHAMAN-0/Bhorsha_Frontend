import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** A labelled form control with an optional hint, or the field's error in its place. */
export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="block text-sm font-semibold text-ink">{label}</span>
      {children}
      {error ? (
        <span className="block text-note text-danger">{error}</span>
      ) : hint ? (
        <span className="block text-note text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

/** 16 px text on a phone: an iPhone zooms in on a field with smaller text. */
const CONTROL =
  'block w-full rounded-xl border border-field bg-white px-3.5 text-base text-ink sm:text-body placeholder:text-faint ' +
  'focus:border-focus focus:shadow-focused focus:outline-hidden ' +
  'aria-invalid:border-danger-line aria-invalid:shadow-wrong aria-invalid:focus:shadow-wrong-focused ' +
  'disabled:cursor-not-allowed disabled:border-edge disabled:bg-subtle disabled:text-muted';

/** A date with a time is long: smaller, so that it fits beside its icon in half a dialog. */
const DATE_TIME = '[&[type=datetime-local]]:px-3 sm:[&[type=datetime-local]]:text-sm';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(CONTROL, DATE_TIME, 'h-12', className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(CONTROL, 'h-12', className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={cn(CONTROL, 'py-3', className)} {...props} />;
}

/** A row of mutually exclusive choices that looks like the round chips of the design (radio inputs underneath). */
export function Segmented<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: ReactNode; disabled?: boolean }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold transition-colors',
            'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
            value === option.value ? 'border-focus bg-brand-pale text-brand' : 'border-edge bg-white text-ink hover:bg-subtle',
            option.disabled && 'cursor-not-allowed opacity-45',
          )}
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
