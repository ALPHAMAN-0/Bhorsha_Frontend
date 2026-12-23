'use client';

import { UserRoundPlus } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { AuthFrame, AuthSwitch } from '@/components/layout/auth-frame';
import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input, Segmented } from '@/components/ui/field';
import { ApiError } from '@/lib/api/errors';
import { isPhone, normalizePhone } from '@/lib/phone';
import { useLogin, useRegister } from '../hooks';
import type { RegisterInput } from '../types';
import { useTextedCode } from '../use-texted-code';
import { CodeSentNote } from './code-sent-note';
import { CodeField, PasswordField, PhoneField } from './fields';

/**
 * Sign-up in two steps: the details, then the code texted to the phone. The account is made only
 * with the right code, and the new user is logged in at once.
 */
export function RegisterForm() {
  const router = useRouter();
  const wantsToDrive = useSearchParams().get('role') === 'DRIVER';
  const register = useRegister();
  const login = useLogin();
  const code = useTextedCode('SIGN_UP');

  const [step, setStep] = useState<'details' | 'code'>('details');
  const [role, setRole] = useState<RegisterInput['role']>(wantsToDrive ? 'DRIVER' : 'RIDER');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [licenceNo, setLicenceNo] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [phoneError, setPhoneError] = useState<string>();

  const fieldErrors = register.error instanceof ApiError ? register.error.fieldErrors : {};
  const codeError = register.error instanceof ApiError && register.error.code === 'OTP_INVALID' ? register.error.message : undefined;

  function askForCode(e: FormEvent) {
    e.preventDefault();
    if (!isPhone(phone)) {
      setPhoneError('Enter a Bangladeshi mobile number, like 01712 345678');
      return;
    }
    setPhoneError(undefined);
    register.reset();
    code.send(normalizePhone(phone), () => {
      setOtp('');
      setStep('code');
    });
  }

  function createAccount(e: FormEvent) {
    e.preventDefault();
    const input: RegisterInput = {
      fullName: fullName.trim(),
      phone: normalizePhone(phone),
      password,
      role,
      otp,
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(role === 'DRIVER' ? { licenceNo: licenceNo.trim() } : {}),
    };
    register.mutate(input, {
      onSuccess: () =>
        login.mutate(
          { phone: input.phone, password },
          {
            onSuccess: ({ home }) => {
              router.replace(home);
              router.refresh();
            },
            // The account exists; only the automatic login failed.
            onError: () => router.replace('/login'),
          },
        ),
      onError: (error) => {
        // Anything but the code itself (a taken phone or email) is fixed on the first step.
        if (error instanceof ApiError && (error.status === 409 || error.code === 'VALIDATION_FAILED')) setStep('details');
      },
    });
  }

  return (
    <AuthFrame
      icon={UserRoundPlus}
      title="Create your account"
      description={step === 'details' ? 'We text a code to your phone to check that it is yours.' : 'Step 2 of 2: check your phone.'}
    >
      {!codeError && <ErrorAlert error={register.error} title="The account was not created" />}

      {step === 'details' ? (
        <form onSubmit={askForCode} className="space-y-4">
          <Segmented
            name="role"
            value={role}
            onChange={setRole}
            options={[
              { value: 'RIDER', label: 'I want to ride' },
              { value: 'DRIVER', label: 'I want to drive' },
            ]}
          />
          <Field label="Full name" error={fieldErrors.fullName}>
            <Input required maxLength={100} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <PhoneField required value={phone} onChange={setPhone} error={phoneError ?? fieldErrors.phone} />
          <Field label="Email (optional)" error={fieldErrors.email}>
            <Input type="email" maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {role === 'DRIVER' && (
            <Field
              label="Driving licence number"
              hint="An admin checks your papers before your first ride"
              error={fieldErrors.licenceNo}
            >
              <Input required maxLength={30} value={licenceNo} onChange={(e) => setLicenceNo(e.target.value)} />
            </Field>
          )}
          <PasswordField required isNew value={password} onChange={setPassword} error={fieldErrors.password} />
          <ErrorAlert error={code.error} title="The code was not sent" />
          <Button type="submit" size="lg" className="w-full" loading={code.isSending} disabled={code.waitSeconds > 0}>
            {code.waitSeconds > 0 ? `Text me a code in ${code.waitSeconds} s` : 'Text me a code'}
          </Button>
        </form>
      ) : (
        <form onSubmit={createAccount} className="space-y-4">
          <CodeSentNote code={code} phone={normalizePhone(phone)} onChangePhone={() => setStep('details')} />
          <CodeField required autoFocus value={otp} onChange={setOtp} error={codeError} />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={otp.length !== 6}
            loading={register.isPending || login.isPending || login.isSuccess}
          >
            Create account
          </Button>
        </form>
      )}
      <AuthSwitch question="Already have an account?" href="/login" action="Log in" />
    </AuthFrame>
  );
}
