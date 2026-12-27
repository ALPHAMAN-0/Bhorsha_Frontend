'use client';

import { KeyRound } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { AuthFrame } from '@/components/layout/auth-frame';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PasswordField, PhoneField } from '@/features/identity/components/fields';
import { useLogin } from '@/features/identity/hooks';
import { normalizePhone } from '@/lib/phone';

/** Staff login for this isolated support app. */
export function OpsLoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const login = useLogin();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [notStaff, setNotStaff] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotStaff(false);
    try {
      const result = await login.mutateAsync({ phone: normalizePhone(phone), password });
      if (result.user.role !== 'ADMIN' && result.user.role !== 'SUPPORT') {
        setNotStaff(true);
        return;
      }
      const next = search.get('next');
      router.replace(next?.startsWith('/ops') ? next : '/ops');
    } catch {
      // The mutation error is shown below.
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg items-center px-4 py-8">
      <AuthFrame icon={KeyRound} title="Log in to Bhorsha Support" description="Support officers and admins use their staff account.">
        {search.get('reason') === 'expired' && <Alert tone="warning" title="Your login has ended">Please log in again to continue.</Alert>}
        {notStaff && <Alert tone="warning" title="Staff access required">Use a Support Officer or Admin account to open this workspace.</Alert>}
        {login.error && <ErrorAlert error={login.error} title="Login failed" />}
        <form onSubmit={submit} className="space-y-4">
          <PhoneField required value={phone} onChange={setPhone} disabled={login.isPending} />
          <PasswordField required value={password} onChange={setPassword} disabled={login.isPending} />
          <Button type="submit" size="lg" className="w-full" loading={login.isPending}>Log in</Button>
        </form>
      </AuthFrame>
    </div>
  );
}
