'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { type FormField, useForm } from '@/hooks/useForm';
import { useNow } from '@/hooks/useNow';
import { api } from '@/lib/client';
import { formatWait, secondsUntil } from '@/lib/clock';
import {
  loginForm,
  MAX,
  phoneForm,
  resetForm,
  signUpForm,
} from '@/lib/schemas';
import {
  keepLoginNote,
  loadSession,
  saveSession,
  takeLoginNote,
} from '@/lib/session';
import type { OtpPurpose } from '@/lib/types';
import { Icon } from './Icon';
import { inputProps, Problem, TextField } from './TextField';
import { ErrorText } from './ui';

/** Logs the driver in on this browser and opens a page of the app. */
async function logIn(phone: string, password: string, next = '/') {
  const result = await api.login(phone, password);
  if (result.user.role !== 'DRIVER') {
    throw new Error(
      'This app is for drivers. Riders use the Bhorsha Ride app.',
    );
  }
  saveSession({
    token: result.accessToken,
    refreshToken: result.refreshToken,
    userId: result.user.id,
    name: result.user.fullName,
  });
  window.location.replace(next);
}

export function LoginPage() {
  const [note, setNote] = useState<string | null>(null);
  const { field, submit, busy, error } = useForm(loginForm, {
    phone: '',
    password: '',
  });

  useEffect(() => {
    if (loadSession()) {
      window.location.replace('/');
      return;
    }
    const told = takeLoginNote();
    if (told) {
      setNote(told);
    }
  }, []);

  return (
    <form
      className="auth-form"
      noValidate
      onSubmit={submit(({ phone, password }) => logIn(phone, password))}
    >
      <div>
        <h1>Welcome back</h1>
        <p className="lead">Sign in to start driving and see your earnings.</p>
      </div>
      {note && (
        <p className="notice" role="status">
          {note}
        </p>
      )}
      <PhoneInput
        field={field('phone')}
        hint="Use the number you registered with"
      />
      <PasswordInput field={field('password')} />
      <Link href="/reset/" className="forgot">
        Forgot password?
      </Link>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
      <div className="other">
        <p className="lead">New to Bhorsha Ride?</p>
        <Link href="/signup/" className="button outline">
          Create a driver account
        </Link>
      </div>
    </form>
  );
}

/** Takes the number with or without +880 or the first 0: the schema sorts it out. */
function PhoneInput({ field, hint }: { field: FormField; hint?: string }) {
  return (
    <div>
      <label htmlFor={field.id}>Phone number</label>
      <div className="field">
        <span className="prefix" aria-hidden="true">
          +880
        </span>
        <input
          {...inputProps(field, hint)}
          type="tel"
          autoComplete="tel"
          placeholder="1XXX XXXXXX"
          required
        />
      </div>
      {hint && (
        <p id={`${field.id}-hint`} className="hint">
          {hint}
        </p>
      )}
      <Problem field={field} />
    </div>
  );
}

/** The password to sign in with, and an eye to check what was typed. */
function PasswordInput({ field }: { field: FormField }) {
  const [shown, setShown] = useState(false);
  return (
    <div>
      <label htmlFor={field.id}>Password</label>
      <div className="field">
        <input
          {...inputProps(field)}
          type={shown ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <button
          type="button"
          className="eye"
          aria-label={shown ? 'Hide password' : 'Show password'}
          onClick={() => setShown(!shown)}
        >
          <Icon name={shown ? 'eyeOff' : 'eye'} />
        </button>
      </div>
      <Problem field={field} />
    </div>
  );
}

/* ------------------------------------------------------- the texted code */

/** Sends a code to a phone, and says when another one can be asked for. */
function useTextedCode(purpose: OtpPurpose) {
  const [sent, setSent] = useState<{ phone: string; againAt: number } | null>(
    null,
  );
  const { busy, error, run } = useAction();
  const now = useNow(Date.now, sent !== null);

  async function send(phone: string) {
    const { resendAfterSeconds } = await api.sendCode(phone, purpose);
    setSent({ phone, againAt: Date.now() + resendAfterSeconds * 1000 });
  }

  return {
    phone: sent?.phone ?? null,
    againIn: sent ? secondsUntil(sent.againAt, now) : 0,
    busy,
    error,
    send,
    sendAgain: () => sent && void run(() => send(sent.phone)),
    changePhone: () => setSent(null),
  };
}

type TextedCode = ReturnType<typeof useTextedCode>;

function PhoneStep({ code, submit }: { code: TextedCode; submit: string }) {
  const form = useForm(phoneForm, { phone: '' });
  return (
    <form
      className="stack"
      noValidate
      onSubmit={form.submit(({ phone }) => code.send(phone))}
    >
      <PhoneInput field={form.field('phone')} />
      <ErrorText>{form.error}</ErrorText>
      <button type="submit" disabled={form.busy}>
        {submit}
      </button>
    </form>
  );
}

function CodeInput({ code, field }: { code: TextedCode; field: FormField }) {
  return (
    <>
      <p role="status">
        We texted a 6-digit code to {code.phone}.{' '}
        <button type="button" className="plain" onClick={code.changePhone}>
          Change the number
        </button>
      </p>
      <TextField
        label="Code from the text"
        field={field}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        required
      />
      <button
        type="button"
        className="secondary"
        disabled={code.busy || code.againIn > 0}
        onClick={code.sendAgain}
      >
        {code.againIn > 0
          ? `Send it again in ${formatWait(code.againIn)}`
          : 'Send it again'}
      </button>
      <ErrorText>{code.error}</ErrorText>
    </>
  );
}

function NewPasswordInput({
  label,
  field,
}: {
  label: string;
  field: FormField;
}) {
  return (
    <TextField
      label={label}
      hint="At least 8 letters or numbers"
      field={field}
      type="password"
      autoComplete="new-password"
      maxLength={MAX.password}
      required
    />
  );
}

/* ----------------------------------------------------- sign up and reset */

export function SignUpPage() {
  const code = useTextedCode('SIGN_UP');
  return (
    <div className="auth-form">
      <h1>Drive with Bhorsha Ride</h1>
      {code.phone === null ? (
        <>
          <p className="muted">
            We text you a code first, to know the phone is yours.
          </p>
          <PhoneStep code={code} submit="Text me a code" />
        </>
      ) : (
        <SignUpForm code={code} phone={code.phone} />
      )}
      <p>
        Have an account? <Link href="/login/">Sign in</Link>
      </p>
    </div>
  );
}

function SignUpForm({ code, phone }: { code: TextedCode; phone: string }) {
  const { field, submit, busy, error } = useForm(signUpForm, {
    otp: '',
    fullName: '',
    licenceNo: '',
    email: '',
    password: '',
  });

  return (
    <form
      className="stack"
      noValidate
      onSubmit={submit(async (form) => {
        await api.signUp({ ...form, phone });
        await logIn(phone, form.password, '/papers/'); // the next thing a new driver has to do
      })}
    >
      <CodeInput code={code} field={field('otp')} />
      <TextField
        label="Your name, as on your licence"
        field={field('fullName')}
        autoComplete="name"
        maxLength={MAX.fullName}
        required
      />
      <TextField
        label="Driving licence number"
        field={field('licenceNo')}
        autoCapitalize="characters"
        maxLength={MAX.licenceNo}
        required
      />
      <TextField
        label="Email (optional)"
        field={field('email')}
        type="email"
        autoComplete="email"
      />
      <NewPasswordInput label="Choose a password" field={field('password')} />
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy}>
        {busy ? 'Signing up…' : 'Sign up'}
      </button>
    </form>
  );
}

export function ResetPage() {
  const code = useTextedCode('PASSWORD_RESET');
  return (
    <div className="auth-form">
      <h1>New password</h1>
      {code.phone === null ? (
        <PhoneStep code={code} submit="Text me a code" />
      ) : (
        <ResetForm code={code} phone={code.phone} />
      )}
      <p>
        <Link href="/login/">Back to sign in</Link>
      </p>
    </div>
  );
}

function ResetForm({ code, phone }: { code: TextedCode; phone: string }) {
  const { field, submit, busy, error } = useForm(resetForm, {
    otp: '',
    newPassword: '',
  });

  return (
    <form
      className="stack"
      noValidate
      onSubmit={submit(async ({ otp, newPassword }) => {
        await api.resetPassword(phone, otp, newPassword);
        keepLoginNote('Your password is changed. Sign in with the new one.');
        window.location.replace('/login/');
      })}
    >
      <CodeInput code={code} field={field('otp')} />
      <NewPasswordInput label="New password" field={field('newPassword')} />
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy}>
        Save new password
      </button>
    </form>
  );
}
