import type { Metadata } from 'next';
import { RegisterForm } from '@/features/identity/components/register-form';

export const metadata: Metadata = { title: 'Drive with Bhorsha Ride' };

export default function DriverRegisterPage() {
  return <RegisterForm role="DRIVER" />;
}
