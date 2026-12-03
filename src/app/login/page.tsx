'use client';

import { KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { Logo } from '@/components/layout/logo';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { useLogin } from '@/features/identity/hooks';

function safeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useLogin();

  const [phone, setPhone] = useState('+8801711000003');
  const [password, setPassword] = useState('Bhorsha@123');

  const expired = searchParams.get('reason') === 'expired';
  const nextPath = safeNext(searchParams.get('next'));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate(
      { phone: phone.trim(), password },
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
    setPassword('Bhorsha@123');
    login.reset();
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="Bhorsha home">
          <Logo />
        </Link>
        <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
          Back home
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
        <Card className="w-full">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <KeyRound className="size-4 text-teal-700" aria-hidden />
                <span>Log in to Bhorsha</span>
              </span>
            }
            description="Drivers, riders and staff use the same login."
          />

          <CardBody className="space-y-4">
            {expired && (
              <Alert tone="warning" title="Session expired">
                Please log in again to continue.
              </Alert>
            )}

            {login.isError && <ErrorAlert error={login.error} title="Login failed" />}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Phone number" hint="Bangladesh mobile format, e.g. +8801711000003">
                <Input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801711000003"
                  disabled={login.isPending}
                />
              </Field>

              <Field label="Password">
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={login.isPending}
                />
              </Field>

              <Button type="submit" variant="primary" size="lg" className="w-full" loading={login.isPending}>
                Log in
              </Button>
            </form>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <p className="text-xs font-medium text-slate-500">Demo accounts (password: Bhorsha@123)</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fillDemo('+8801711000003')}
                >
                  Rider (+8801711000003)
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fillDemo('+8801700000001')}
                >
                  Admin (+8801700000001)
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-slate-50" />}>
      <LoginForm />
    </Suspense>
  );
}
