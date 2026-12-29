'use client';

import './globals.css';

/** Only when the root layout itself fails. It replaces the whole document, so it uses nothing of the app but its colours. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-white px-6 font-sans text-ink">
        <title>Something went wrong · Bhorsha Ride</title>
        <main className="max-w-md text-center">
          <h1 className="text-2xl font-bold">Bhorsha Ride did not open</h1>
          <p className="mt-2 text-body text-muted">Something went wrong on our side. In an emergency, call 999.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 h-11 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
