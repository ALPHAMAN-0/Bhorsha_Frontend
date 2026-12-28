'use client';

import Link from 'next/link';
import { useRole } from '@/features/identity/use-role';

/** A user by number: a link for an Admin, plain text for Support, who cannot open accounts. */
export function UserRef({ id }: { id: number }) {
  const role = useRole();
  if (role !== 'ADMIN') return <>user #{id}</>;
  return (
    <Link href={`/ops/users/${id}`} className="font-semibold text-brand underline-offset-2 hover:underline">
      user #{id}
    </Link>
  );
}
