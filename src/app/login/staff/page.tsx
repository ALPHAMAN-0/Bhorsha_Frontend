import type { Metadata } from 'next';
import { LoginForm } from '@/features/identity/components/login-form';

export const metadata: Metadata = { title: 'Staff sign in' };

/** The way into the ops console (O01). */
export default function StaffLoginPage() {
  return <LoginForm staff />;
}
