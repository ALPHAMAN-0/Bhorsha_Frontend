'use client';

import { useEffect } from 'react';
import { Button, ButtonLink } from '../ui/button';
import { MessagePage } from './message-page';

/**
 * The page an error.tsx shows when a page could not be built. The frame around it (header, menu, SOS)
 * stays. A refused API call does not come here: each page shows those itself, with ErrorAlert.
 */
export function PageError({ error, retry, home }: { error: unknown; retry: () => void; home: string }) {
  // Next.js gives an error from the server a number, which is also in the server's log.
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage
      title="This page did not open"
      actions={
        <>
          <Button onClick={() => retry()}>Try again</Button>
          <ButtonLink href={home} variant="secondary">
            Go to the start page
          </ButtonLink>
        </>
      }
      note={
        digest && (
          <>
            Reference <span className="select-all font-mono">{digest}</span>. Quote it if you report this problem.
          </>
        )
      }
    >
      <p>Something went wrong on our side. Nothing you saved is lost.</p>
    </MessagePage>
  );
}
