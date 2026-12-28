import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';

/**
 * The frame of the pages for visitors: log in, sign up, reset the password. On a wide screen the
 * brand stands beside the form. Its words are those of the welcome screen of the design.
 */
export function AuthFrame({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-page">
      <aside className="hidden w-4/9 shrink-0 flex-col bg-menu p-16 lg:flex">
        <Link href="/" prefetch={false} className="self-start" aria-label="Bhorsha home">
          <Logo dark />
        </Link>
        <div className="my-auto max-w-120 space-y-4 pb-11">
          <p className="text-[2rem] leading-10 font-extrabold text-white">Rides you can trust</p>
          <p className="max-w-110 text-base text-menu-text">Checked drivers, fair fares and help at one tap, all over Dhaka.</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between px-4 sm:px-8">
          <Link href="/" prefetch={false} className="lg:invisible" aria-label="Bhorsha home">
            <Logo />
          </Link>
          <Link href="/" prefetch={false} className="py-1 text-sm font-semibold text-brand hover:text-brand-dark">
            Back home
          </Link>
        </header>
        <main className="mx-auto flex w-full max-w-113 flex-1 flex-col justify-center px-4 py-10">
          <h1 className="text-2xl font-bold text-ink">{title}</h1>
          {description && <p className="mt-1.5 text-body text-muted">{description}</p>}
          <div className="mt-8 space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** "Already have an account? Log in" */
export function AuthSwitch({ question, href, action }: { question: string; href: string; action: string }) {
  return (
    <p className="pt-2 text-center text-sm text-muted">
      {question}{' '}
      <Link href={href} prefetch={false} className="font-semibold text-brand underline-offset-2 hover:underline">
        {action}
      </Link>
    </p>
  );
}
