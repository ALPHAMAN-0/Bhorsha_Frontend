'use client';

import { useEffect } from 'react';
import { buttonClass } from '../ui/button-class';

/**
 * The page an error.tsx shows when a page could not be built. The frame around it (header, menu, SOS)
 * stays. A refused API call does not come here: each page shows those itself, with ErrorAlert.
 *
 * Next.js loads this with every page, so it uses no other part of the app.
 */
export function PageError({ error, retry, home }: { error: unknown; retry: () => void; home: string }) {
  // Next.js gives an error from the server a number, which is also in the server's log.
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-warn-pale text-2xl font-bold text-warn" aria-hidden>
        !
      </span>
      <h1 className="mt-5 text-2xl font-bold text-ink">This page did not open</h1>
      <p className="mt-2 text-body text-muted">Something went wrong on our side. Nothing you saved is lost.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className={buttonClass()}>
          Try again
        </button>
        {/* Not a <Link>: a new document also throws away what went wrong. */}
        <a href={home} className={buttonClass('secondary')}>
          Go to the start page
        </a>
      </div>
      {digest && (
        <p className="mt-6 text-xs text-muted">
          Reference <span className="select-all font-mono">{digest}</span>. Quote it if you report this problem.
        </p>
      )}
    </div>
  );
}
