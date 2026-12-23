import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterForm } from '@/features/identity/components/register-form';

export const metadata: Metadata = { title: 'Sign up' };

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-slate-50" />}>
      <RegisterForm />
    </Suspense>
  );
}
