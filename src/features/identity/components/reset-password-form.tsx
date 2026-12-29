'use client';

import { useState } from 'react';
import { AuthFrame, AuthSwitch } from '@/components/layout/auth-frame';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useForm } from '@/lib/forms/use-form';
import { formatPhone, localPhone } from '@/lib/phone';
import { useLogout, useResetPassword, useSession } from '../hooks';
import { useTextedCode } from '../use-texted-code';
import { CodeSentNote } from './code-sent-note';
import { CodeField, PasswordField, PhoneField } from './fields';

/** A new password with a code texted to the phone. Also how a logged-in user changes theirs. */
export function ResetPasswordForm() {
  const { data: user } = useSession();
  const code = useTextedCode('PASSWORD_RESET');
  /** The phone the code went to. */
  const [phone, setPhone] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) return <PasswordChanged />;
  if (phone) return <NewPassword phone={phone} code={code} onBack={() => setPhone(null)} onDone={() => setDone(true)} />;
  // The key: a user who is logged in finds their own number here.
  return <AskPhone key={user?.phone} phone={user?.phone} code={code} onSent={setPhone} />;
}

function PasswordChanged() {
  // The API has ended every login. This browser forgets its own the way a logout does.
  const logout = useLogout();
  return (
    <AuthFrame bar="New password" title="Password changed">
      <Alert tone="success">Every device was logged out. Log in with your new password.</Alert>
      <Button size="lg" className="w-full" loading={logout.isPending} onClick={() => logout.mutate()}>
        Log in
      </Button>
    </AuthFrame>
  );
}

type TextedCode = ReturnType<typeof useTextedCode>;

function AskPhone({ phone = '', code, onSent }: { phone?: string; code: TextedCode; onSent: (phone: string) => void }) {
  const form = useForm(() => import('../forms').then((rules) => rules.phoneForm), { phone: localPhone(phone) });
  const wait = code.secondsFor(form.values.phone);
  return (
    <AuthFrame bar="New password" title="Set a new password" description="We send a code to the phone of your account. A new password logs every device out.">
      <form
        className="space-y-5"
        {...form.sendTo(async (input) => {
          await code.send(input.phone);
          onSent(input.phone);
        })}
      >
        <ErrorAlert error={form.error} title="The code was not sent" />
        <PhoneField required autoComplete="username" hint="We will send a 6-digit code by SMS" {...form.text('phone')} error={form.problem('phone')} />
        <Button type="submit" size="lg" className="w-full" loading={form.busy} disabled={wait > 0}>
          {wait > 0 ? `Send me a code in ${wait} s` : 'Send me a code'}
        </Button>
      </form>
      <AuthSwitch question="Remember it after all?" href="/login" action="Log in" />
    </AuthFrame>
  );
}

function NewPassword({ phone, code, onBack, onDone }: { phone: string; code: TextedCode; onBack: () => void; onDone: () => void }) {
  const reset = useResetPassword();
  const form = useForm(() => import('../forms').then((rules) => rules.newPasswordForm), { otp: '', newPassword: '' });
  return (
    <AuthFrame bar="Check your number" onBack={onBack} title="Enter the 6-digit code" description={`We sent it by SMS to ${formatPhone(phone)}`}>
      <form
        className="space-y-5"
        {...form.sendTo(async (input) => {
          await reset.mutateAsync({ phone, ...input });
          onDone();
        })}
      >
        <ErrorAlert error={form.error} title="The password was not changed" />
        <CodeField required autoFocus {...form.text('otp')} error={form.problem('otp')} />
        <CodeSentNote code={code} phone={phone} onChangePhone={onBack} />
        <PasswordField required isNew label="New password" {...form.text('newPassword')} error={form.problem('newPassword')} />
        <Button type="submit" size="lg" className="w-full" loading={form.busy}>
          Save the new password
        </Button>
      </form>
    </AuthFrame>
  );
}
