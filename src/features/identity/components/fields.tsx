'use client';

import { Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, useState } from 'react';
import { Field, Input } from '@/components/ui/field';
import { PASSWORD_MAX, PASSWORD_MIN } from '../types';

type InputProps = Omit<ComponentProps<'input'>, 'type' | 'onChange'> & { error?: string; onChange: (value: string) => void };

export function PhoneField({
  label = 'Phone number',
  hint = 'A Bangladeshi mobile number, for example 01712 345678',
  error,
  onChange,
  ...props
}: InputProps & { label?: string; hint?: string }) {
  return (
    <Field label={label} hint={hint} error={error}>
      <Input
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="01XXX XXXXXX"
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </Field>
  );
}

/** A password with a button to look at it: on a phone keyboard, typing blind goes wrong. */
export function PasswordField({
  label = 'Password',
  isNew = false,
  error,
  onChange,
  ...props
}: InputProps & { label?: string; isNew?: boolean }) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Field label={label} hint={isNew ? `At least ${PASSWORD_MIN} characters` : undefined} error={error}>
        <Input
          type={shown ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={isNew ? PASSWORD_MIN : undefined}
          maxLength={PASSWORD_MAX}
          aria-invalid={error ? true : undefined}
          className="pr-12"
          onChange={(e) => onChange(e.target.value)}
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

/** The 6-digit code from the text message. Phones offer it from the keyboard (one-time-code). */
export function CodeField({ error, onChange, value, ...props }: InputProps) {
  return (
    <Field label="Code from the text message" hint="6 digits, valid for 5 minutes" error={error}>
      <Input
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        placeholder="••••••"
        aria-invalid={error ? true : undefined}
        className="text-center font-mono text-xl tracking-[0.4em] sm:text-xl"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        {...props}
      />
    </Field>
  );
}
