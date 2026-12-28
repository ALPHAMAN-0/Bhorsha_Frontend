import type { InputHTMLAttributes, ReactNode } from 'react';
import type { FormField } from '@/hooks/useForm';

/** What ties an input to its form, its hint and its problem. */
export function inputProps(field: FormField, hint?: ReactNode) {
  const about = [
    hint && `${field.id}-hint`,
    field.problem && `${field.id}-problem`,
  ].filter(Boolean);
  return {
    id: field.id,
    name: field.name,
    value: field.value,
    onChange: (event: { target: { value: string } }) =>
      field.onChange(event.target.value),
    'aria-invalid': field.problem ? true : undefined,
    'aria-describedby': about.length > 0 ? about.join(' ') : undefined,
  };
}

/** What is wrong with a field, right under it. */
export function Problem({ field }: { field: FormField }) {
  return field.problem ? (
    <p id={`${field.id}-problem`} className="field-error">
      {field.problem}
    </p>
  ) : null;
}

type InputOptions = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  keyof ReturnType<typeof inputProps>
>;

interface Props extends InputOptions {
  label: ReactNode;
  hint?: ReactNode;
  field: FormField;
  /** With this it is a box for a longer text. */
  rows?: number;
}

/** A label, its input, and under it the hint and the problem. */
export function TextField({ label, hint, field, rows, ...input }: Props) {
  const props = inputProps(field, hint);
  return (
    <div className="text-field">
      <label htmlFor={field.id}>{label}</label>
      {rows ? (
        <textarea
          {...props}
          rows={rows}
          maxLength={input.maxLength}
          required={input.required}
        />
      ) : (
        <input {...input} {...props} />
      )}
      {hint && (
        <p id={`${field.id}-hint`} className="muted">
          {hint}
        </p>
      )}
      <Problem field={field} />
    </div>
  );
}
