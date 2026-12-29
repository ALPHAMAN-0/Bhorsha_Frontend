'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthFrame, AuthSwitch } from '@/components/layout/auth-frame';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { ApiError } from '@/lib/api/errors';
import { useForm } from '@/lib/forms/use-form';
import { formatPhone } from '@/lib/phone';
import { useLogin, useRegister } from '../hooks';
import { MAX, type RegisterInput } from '../types';
import { useTextedCode } from '../use-texted-code';
import { CodeSentNote } from './code-sent-note';
import { CodeField, PasswordField, PhoneField } from './fields';

type Details = Omit<RegisterInput, 'otp'>;

/**
 * Sign-up in two steps: the details (R02), then the code texted to the phone (R03). The account is
 * made only with the right code, and the new user is logged in at once.
 */
export function RegisterForm({ role = 'RIDER' }: { role?: Details['role'] }) {
  const driver = role === 'DRIVER';
  const router = useRouter();
  const register = useRegister();
  const login = useLogin();
  const code = useTextedCode('SIGN_UP');
  /** The checked details, once a code is on its way. */
  const [details, setDetails] = useState<Details | null>(null);
  const form = useForm(() => import('../forms').then((rules) => rules.signUpForm[role]), { fullName: '', phone: '', password: '', licenceNo: '' });
  const codeStep = useForm(() => import('../forms').then((rules) => rules.codeForm), { otp: '' });

  const wait = code.secondsFor(form.values.phone);

  const goBack = () => {
    setDetails(null);
    codeStep.reset();
  };

  async function createAccount(input: RegisterInput) {
    try {
      await register.mutateAsync(input);
    } catch (refusal) {
      // Anything but the code itself, such as a phone that is taken, is put right on the first step.
      if (refusal instanceof ApiError && (refusal.status === 409 || refusal.code === 'VALIDATION_FAILED')) {
        goBack();
        form.refuse(refusal);
        return;
      }
      throw refusal;
    }
    try {
      const { home } = await login.mutateAsync({ phone: input.phone, password: input.password });
      router.replace(home);
      router.refresh();
    } catch {
      // The account exists; only the automatic login failed.
      router.replace('/login');
    }
  }

  if (details) {
    return (
      <AuthFrame bar="Check your number" onBack={goBack} title="Enter the 6-digit code" description={`We sent it by SMS to ${formatPhone(details.phone)}`}>
        <form className="space-y-5" {...codeStep.sendTo(({ otp }) => createAccount({ ...details, otp }))}>
          <ErrorAlert error={codeStep.error} title="The account was not created" />
          <CodeField required autoFocus {...codeStep.text('otp')} error={codeStep.problem('otp')} />
          <CodeSentNote code={code} phone={details.phone} onChangePhone={goBack} />
          <Button type="submit" size="lg" className="w-full" loading={codeStep.busy || login.isSuccess}>
            Continue
          </Button>
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame bar="Create account" title={driver ? 'Drive with Bhorsha Ride' : 'Tell us about you'}>
      <form
        className="space-y-5"
        {...form.sendTo(async (input) => {
          register.reset();
          await code.send(input.phone);
          setDetails({ ...input, role });
        })}
      >
        <ErrorAlert error={form.error} title={register.isError ? 'The account was not created' : 'The code was not sent'} />
        <Field label="Full name" error={form.problem('fullName')}>
          <Input required autoComplete="name" maxLength={MAX.fullName} {...form.text('fullName')} />
        </Field>
        <PhoneField required hint="We will send a 6-digit code by SMS" {...form.text('phone')} error={form.problem('phone')} />
        {driver && (
          <Field label="Driving licence number" hint="An Admin checks your papers before your first ride" error={form.problem('licenceNo')}>
            <Input required autoComplete="off" autoCapitalize="characters" maxLength={MAX.licenceNo} {...form.text('licenceNo')} />
          </Field>
        )}
        <PasswordField required isNew {...form.text('password')} error={form.problem('password')} />
        <Button type="submit" size="lg" className="w-full" loading={form.busy} disabled={wait > 0}>
          {wait > 0 ? `Send me a code in ${wait} s` : 'Send me a code'}
        </Button>
      </form>
      <AuthSwitch question="Already have an account?" href="/login" action="Log in" />
      {driver ? (
        <AuthSwitch question="Only want to ride?" href="/register" action="Create a rider account" />
      ) : (
        <AuthSwitch question="Want to drive?" href="/register/driver" action="Sign up as a driver" />
      )}
    </AuthFrame>
  );
}
