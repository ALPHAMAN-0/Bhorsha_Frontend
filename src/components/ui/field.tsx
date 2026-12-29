'use client';

import { type ComponentProps, createContext, type ReactNode, use, useId } from 'react';
import { cn } from '@/lib/cn';

/** What the control inside a Field takes from it: its id, and the line under it for people who hear the page. */
const FieldContext = createContext<{ id?: string; describedBy?: string; invalid: boolean }>({ invalid: false });

/** One labelled form control with an optional hint, or the field's error in its place. */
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
  const id = useId();
  const line = error || hint;
  const describedBy = line ? `${id}-line` : undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <FieldContext value={{ id, describedBy, invalid: Boolean(error) }}>{children}</FieldContext>
      {line && (
        <p id={describedBy} className={cn('text-note', error ? 'text-danger' : 'text-muted')}>
          {line}
        </p>
      )}
    </div>
  );
}

type FieldProps = Pick<ComponentProps<'input'>, 'id' | 'aria-describedby' | 'aria-invalid'>;

/** Ties a control to the Field around it. What the control was given itself stays. */
export function useFieldProps<Props extends FieldProps>(props: Props): Props {
  const { id, describedBy, invalid } = use(FieldContext);
  return {
    ...props,
    id: props.id ?? id,
    'aria-describedby': cn(props['aria-describedby'], describedBy) || undefined,
    'aria-invalid': props['aria-invalid'] ?? (invalid || undefined),
  };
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
  return <input className={cn(CONTROL, DATE_TIME, 'h-12', className)} {...useFieldProps(props)} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(CONTROL, 'h-12', className)} {...useFieldProps(props)} />;
}

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={cn(CONTROL, 'py-3', className)} {...useFieldProps(props)} />;
}

/** The label, the hint and the error of a group of choices, such as Segmented or ChoiceCards. */
export function FieldSet({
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
  const id = useId();
  const line = error || hint;
  return (
    <fieldset aria-describedby={line ? id : undefined} className={cn('min-w-0 space-y-2', className)}>
      <legend className="mb-2 text-sm font-semibold text-ink">{label}</legend>
      {children}
      {line && (
        <p id={id} className={cn('text-note', error ? 'text-danger' : 'text-muted')}>
          {line}
        </p>
      )}
    </fieldset>
  );
}

/** A row of mutually exclusive choices that looks like the round chips of the design (radio inputs underneath). */
export function Segmented<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  /** For people who hear the page, where no FieldSet names the group. */
  label?: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: ReactNode; disabled?: boolean }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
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

/** Choices that need a line of explanation: one card each, with a radio button. */
export function ChoiceCards<T extends string>({
  name,
  value,
  options,
  onChange,
  className,
}: {
  name: string;
  value: T | '';
  options: ReadonlyArray<{ value: T; title: ReactNode; text?: ReactNode; disabled?: boolean }>;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" className={cn('grid gap-3', className)}>
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] px-4 py-3 transition-colors',
            'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
            value === option.value ? 'border-focus bg-brand-pale' : 'border-edge bg-white hover:bg-subtle',
            option.disabled && 'cursor-not-allowed opacity-45',
          )}
        >
          <input
            type="radio"
            name={name}
            className="mt-1 size-4 shrink-0 accent-brand focus:outline-hidden"
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
          />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">{option.title}</span>
            {option.text && <span className="mt-0.5 block text-note text-muted">{option.text}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}
