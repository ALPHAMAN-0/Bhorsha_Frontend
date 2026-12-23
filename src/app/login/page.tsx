import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/features/identity/components/login-form';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-slate-50" />}>
      <LoginForm />
    </Suspense>
  );
}
