'use client';

import { PageError } from '@/components/layout/page-error';

/** For the pages without a frame (welcome, login, sign-up) and for an error in a frame itself. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="min-h-dvh bg-white">
      <PageError error={error} retry={retry} home="/" />
    </main>
  );
}
