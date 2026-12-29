'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useSyncExternalStore } from 'react';
import { AuthFrame, AuthSwitch } from '@/components/layout/auth-frame';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { loggedOutReason } from '@/lib/api/keep-alive';
import { useForm } from '@/lib/forms/use-form';
import { localPhone } from '@/lib/phone';
import { useLogin } from '../hooks';
import { PasswordField, PhoneField } from './fields';

/**
 * The seed accounts and their public password, offered as one-tap logins. Only in development, or
 * on a demo site that says so: a real site must not offer an admin login on its front page.
 */
const DEMO_ACCOUNTS =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO_ACCOUNTS === 'true'
    ? [
        { label: 'Rider', phone: '+8801711000003', staff: false },
        { label: 'Admin', phone: '+8801700000001', staff: true },
        { label: 'Support Officer', phone: '+8801700000002', staff: true },
      ]
    : [];
const DEMO_PASSWORD = 'Bhorsha@123';

/** The page the user wanted before the login. Only a path on this site: browsers read "/\host" as another one. */
function wantedPage(): string | null {
  const next = new URLSearchParams(window.location.search).get('next');
  return next?.startsWith('/') && !/^\/[/\\]/.test(next) ? next : null;
}

/**
 * The login of riders and drivers, and with `staff` the one of the ops console (O01). The account
 * decides where it leads, so both take every account.
 */
export function LoginForm({ staff = false }: { staff?: boolean }) {
  const router = useRouter();
  const login = useLogin();
  const form = useForm(() => import('../forms').then((rules) => rules.loginForm), { phone: '', password: '' });
  const demo = DEMO_ACCOUNTS.filter((account) => account.staff === staff);

  return (
    <AuthFrame
      staff={staff}
      bar={staff ? 'Ops console' : 'Log in'}
      title={staff ? 'Staff sign in' : 'Welcome back'}
      description={staff ? 'For Admin and Support Officer accounts only.' : 'Log in with the phone number of your account.'}
    >
      {/* Only this note needs the address, so the form is in the HTML of the page. */}
      <Suspense fallback={null}>
        <LoginEnded />
      </Suspense>
      <form
        className="space-y-5"
        {...form.sendTo(async (input) => {
          const { home } = await login.mutateAsync(input);
          router.replace(wantedPage() ?? home);
          router.refresh();
        })}
      >
        <ErrorAlert error={form.error} title={staff ? 'You are not signed in' : 'You are not logged in'} />
        <PhoneField required autoComplete="username" {...form.text('phone')} error={form.problem('phone')} />
        <PasswordField required {...form.text('password')} error={form.problem('password')} />
        <Button type="submit" size="lg" className="w-full" loading={form.busy || login.isSuccess}>
          {staff ? 'Sign in' : 'Log in'}
        </Button>
      </form>

      <p className="text-center text-note text-muted">
        Lost your password?{' '}
        <Link href="/reset-password" className="font-semibold text-brand underline-offset-2 hover:underline">
          Reset it with a code by SMS
        </Link>
      </p>
      {demo.length > 0 && (
        <div className="space-y-2 border-t border-line pt-4">
          <p className="text-xs font-medium text-muted">Demo accounts (password: {DEMO_PASSWORD})</p>
          <div className="flex flex-wrap gap-2">
            {demo.map(({ label, phone }) => (
              <Button key={phone} variant="secondary" size="sm" onClick={() => form.reset({ phone: localPhone(phone), password: DEMO_PASSWORD })}>
                {label} ({localPhone(phone)})
              </Button>
            ))}
          </div>
        </div>
      )}
      {staff ? (
        <AuthSwitch question="Not staff?" href="/login" action="Log in as a rider or driver" />
      ) : (
        <AuthSwitch question="New to Bhorsha Ride?" href="/register" action="Create an account" />
      )}
    </AuthFrame>
  );
}

const never = () => () => undefined;

/** Why the user is here again, after the API ended their login. */
function LoginEnded() {
  const reason = useSyncExternalStore(never, loggedOutReason, () => null);
  if (useSearchParams().get('reason') !== 'expired') return null;
  return (
    <Alert tone="warning" title={reason ?? 'Your login has ended'}>
      Please log in again to continue.
    </Alert>
  );
}
