'use client';

import { KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState, useSyncExternalStore } from 'react';
import { AuthFrame, AuthSwitch } from '@/components/layout/auth-frame';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { loggedOutReason } from '@/lib/api/keep-alive';
import { normalizePhone } from '@/lib/phone';
import { useLogin } from '../hooks';
import { PasswordField, PhoneField } from './fields';

/**
 * The seed accounts and their public password, offered as one-tap logins. Only in development, or
 * on a demo site that says so: a real site must not offer an admin login on its front page.
 */
const DEMO_ACCOUNTS =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO_ACCOUNTS === 'true'
    ? [
        { label: 'Rider', phone: '+8801711000003' },
        { label: 'Admin', phone: '+8801700000001' },
      ]
    : [];
const DEMO_PASSWORD = 'Bhorsha@123';

/** Only a path on this site. Browsers also read "/\host" as another site. */
function safeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || /^\/[/\\]/.test(raw)) return null;
  return raw;
}

const never = () => () => undefined;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useLogin();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const expired = searchParams.get('reason') === 'expired';
  const nextPath = safeNext(searchParams.get('next'));
  const reason = useSyncExternalStore(never, loggedOutReason, () => null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate(
      { phone: normalizePhone(phone), password },
      {
        onSuccess: ({ home }) => {
          router.replace(nextPath ?? home);
          router.refresh();
        },
      },
    );
  }

  function fillDemo(demoPhone: string) {
    setPhone(demoPhone);
    setPassword(DEMO_PASSWORD);
    login.reset();
  }

  return (
    <AuthFrame icon={KeyRound} title="Log in to Bhorsha" description="Riders, drivers and staff use the same login.">
      {expired && (
        <Alert tone="warning" title={reason ?? 'Your login has ended'}>
          Please log in again to continue.
        </Alert>
      )}
      {login.isError && <ErrorAlert error={login.error} title="Login failed" />}

      <form onSubmit={handleSubmit} className="space-y-4">
        <PhoneField required value={phone} onChange={setPhone} disabled={login.isPending} />
        <PasswordField required value={password} onChange={setPassword} disabled={login.isPending} />
        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
          Log in
        </Button>
        <p className="text-center text-sm">
          <Link href="/reset-password" className="font-medium text-teal-800 underline-offset-2 hover:underline">
            Forgot your password?
          </Link>
        </p>
      </form>

      {DEMO_ACCOUNTS.length > 0 && (
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-500">Demo accounts (password: {DEMO_PASSWORD})</p>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button key={account.phone} variant="secondary" size="sm" onClick={() => fillDemo(account.phone)}>
                {account.label} ({account.phone})
              </Button>
            ))}
          </div>
        </div>
      )}
      <AuthSwitch question="New to Bhorsha?" href="/register" action="Create an account" />
    </AuthFrame>
  );
}
