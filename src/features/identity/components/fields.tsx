'use client';

import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useState } from 'react';
import { Field, Input, useFieldProps } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/forms/limits';
import type { TextProps } from '@/lib/forms/use-form';
import { localPhone } from '@/lib/phone';

/** What useForm's text() gives, and what else an <input> takes. */
type InputProps = Omit<ComponentProps<'input'>, 'type' | keyof TextProps> & TextProps & { error?: string };

/** A Bangladeshi mobile number, with the +880 of the design in front. It can be typed in any common way. */
export function PhoneField({ label = 'Phone number', hint, error, onChange, ...props }: InputProps & { label?: string; hint?: string }) {
  return (
    <Field label={label} hint={hint} error={error}>
      <span className="relative block">
        <span className="absolute top-1/2 left-3.5 -translate-y-1/2 border-r border-edge pr-2.5 text-base text-ink sm:text-body" aria-hidden>
          +880
        </span>
        <Input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="1712 345 678"
          className="pl-18"
          onChange={onChange}
          // "+8801712-345678" becomes "1712 345 678": the +880 stands in front already.
          onBlur={() => onChange({ target: { value: localPhone(props.value) } })}
          {...props}
        />
      </span>
    </Field>
  );
}

/** A password with a button to look at it: on a phone keyboard, typing blind goes wrong. */
export function PasswordField({
  label = 'Password',
  hint,
  isNew = false,
  error,
  ...props
}: InputProps & { label?: string; hint?: string; isNew?: boolean }) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Field label={label} hint={hint ?? (isNew ? `At least ${PASSWORD_MIN} letters or numbers` : undefined)} error={error}>
        <Input
          type={shown ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          maxLength={PASSWORD_MAX}
          className="pr-12"
          {...props}
        />
      </Field>
      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="absolute top-6.5 right-0 grid size-12 place-items-center rounded-xl text-faint hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-focus"
      >
        <Icon className="size-5" aria-hidden />
      </button>
    </div>
  );
}

const CODE_LENGTH = 6;

/**
 * The 6-digit code from the text message, as six boxes. Under the boxes it is one field, so a phone
 * can fill it in from the message (one-time-code) and a code can be pasted.
 */
export function CodeField({ error, ...props }: InputProps) {
  return (
    <Field label={<span className="sr-only">Code from the text message</span>} error={error}>
      <CodeBoxes {...props} />
    </Field>
  );
}

function CodeBoxes({ value, onChange, ...props }: Omit<InputProps, 'error'>) {
  const input = useFieldProps(props);
  const invalid = Boolean(input['aria-invalid']);
  const next = Math.min(value.length, CODE_LENGTH - 1);
  return (
    <span className="relative block">
      <input
        inputMode="numeric"
        autoComplete="one-time-code"
        className="peer absolute inset-0 z-10 size-full cursor-text text-base opacity-0"
        value={value}
        onChange={(event) => onChange({ target: { value: event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH) } })}
        // The digits show in order, so the next one always goes to the end.
        onClick={(event) => event.currentTarget.setSelectionRange(CODE_LENGTH, CODE_LENGTH)}
        {...input}
      />
      <span className="grid grid-cols-6 gap-1.5 sm:gap-2 peer-focus:*:data-next:border-focus peer-focus:*:data-next:shadow-focused" aria-hidden>
        {Array.from({ length: CODE_LENGTH }, (_, at) => (
          <span
            key={at}
            data-next={at === next ? '' : undefined}
            className={cn(
              'grid h-17 place-items-center rounded-2xl border text-figure font-bold',
              invalid ? 'border-danger-line bg-white' : at <= value.length ? 'border-field bg-white' : 'border-line bg-subtle',
              value[at] ? 'text-ink' : 'text-field',
            )}
          >
            {value[at] ?? (at === value.length ? '' : '–')}
          </span>
        ))}
      </span>
    </span>
  );
}
