import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/identity/components/reset-password-form';

export const metadata: Metadata = { title: 'Reset your password' };

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
