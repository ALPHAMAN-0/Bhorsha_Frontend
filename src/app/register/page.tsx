import type { Metadata } from 'next';
import { RegisterForm } from '@/features/identity/components/register-form';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return <RegisterForm />;
}
