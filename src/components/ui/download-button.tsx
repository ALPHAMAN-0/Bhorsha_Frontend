'use client';

import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { sendToLogin } from '@/lib/api/client';
import { ApiError, type ErrorEnvelope } from '@/lib/api/errors';
import { sessionFetch } from '@/lib/api/keep-alive';
import { whenAwake } from '@/lib/api/wake';
import { ErrorAlert } from './alert';
import { Button } from './button';

async function saveFile(url: string, fileName: string): Promise<void> {
  const response = await sessionFetch(url, { cache: 'no-store' });
  if (!response.ok) {
    if (response.status === 401) sendToLogin();
    const json = (await response.json().catch(() => null)) as ErrorEnvelope | null;
    throw new ApiError(
      response.status,
      json?.error.code ?? `HTTP_${response.status}`,
      json?.error.message ?? `The file did not load (${response.status})`,
      null,
      json?.meta.requestId,
    );
  }
  const href = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = href;
  link.download = fileName;
  link.click();
  // Long enough for the browser to have read it.
  window.setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

/**
 * Saves a private file from the API. A plain link would show a page of JSON when the login has run
 * out or the API refuses; this renews the login first and shows the refusal next to the button.
 */
export function DownloadButton({ url, fileName, children = 'Download' }: { url: string; fileName: string; children?: ReactNode }) {
  const save = useMutation({ mutationFn: () => whenAwake(() => saveFile(url, fileName)) });
  return (
    <div className="space-y-2">
      <Button variant="secondary" size="sm" loading={save.isPending} onClick={() => save.mutate()}>
        {!save.isPending && <Download className="size-3.5" aria-hidden />}
        {children}
      </Button>
      <ErrorAlert error={save.error} title="The file did not download" />
    </div>
  );
}
