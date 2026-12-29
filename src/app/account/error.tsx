'use client';

import { PageError } from '@/components/layout/page-error';

/** Inside the frame of the account pages, so the menu still works. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} home="/account" />;
}
