'use client';

import { KeyRound } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { AuthFrame, AuthSwitch } from '@/components/layout/auth-frame';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { ApiError } from '@/lib/api/errors';
import { isPhone, normalizePhone } from '@/lib/phone';
import { useResetPassword } from '../hooks';
import { useTextedCode } from '../use-texted-code';
import { CodeSentNote } from './code-sent-note';
import { CodeField, PasswordField, PhoneField } from './fields';

/** A new password with a code texted to the phone. Also how a logged-in user changes theirs. */
export function ResetPasswordForm() {
  const reset = useResetPassword();
  const code = useTextedCode('PASSWORD_RESET');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const codeError = reset.error instanceof ApiError && reset.error.code === 'OTP_INVALID' ? reset.error.message : undefined;

  function askForCode(e: FormEvent) {
    e.preventDefault();
    if (!isPhone(phone)) {
      setPhoneError('Enter a Bangladeshi mobile number, like 01712 345678');
      return;
    }
    setPhoneError(undefined);
    code.send(normalizePhone(phone), () => setStep('code'));
  }

  function save(e: FormEvent) {
    e.preventDefault();
    reset.mutate({ phone: normalizePhone(phone), otp, newPassword });
  }

  if (reset.isSuccess) {
    return (
      <AuthFrame icon={KeyRound} title="Password changed">
        <Alert tone="success">Every device was logged out. Log in with your new password.</Alert>
        <ButtonLink href="/login" size="lg" className="w-full">
          Log in
        </ButtonLink>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      icon={KeyRound}
      title="Set a new password"
      description="We text a code to the phone of your account. A new password logs every device out."
    >
      {step === 'phone' ? (
        <form onSubmit={askForCode} className="space-y-4">
          <PhoneField required value={phone} onChange={setPhone} error={phoneError} />
          <ErrorAlert error={code.error} title="The code was not sent" />
          <Button type="submit" size="lg" className="w-full" loading={code.isSending} disabled={code.waitSeconds > 0}>
            {code.waitSeconds > 0 ? `Text me a code in ${code.waitSeconds} s` : 'Text me a code'}
          </Button>
        </form>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <CodeSentNote code={code} phone={normalizePhone(phone)} onChangePhone={() => setStep('phone')} />
          {!codeError && <ErrorAlert error={reset.error} title="The password was not changed" />}
          <CodeField required autoFocus value={otp} onChange={setOtp} error={codeError} />
          <PasswordField required isNew label="New password" value={newPassword} onChange={setNewPassword} />
          <Button type="submit" size="lg" className="w-full" disabled={otp.length !== 6} loading={reset.isPending}>
            Save the new password
          </Button>
        </form>
      )}
      <AuthSwitch question="Remember it after all?" href="/login" action="Log in" />
    </AuthFrame>
  );
}
