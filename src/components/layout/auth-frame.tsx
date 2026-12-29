import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';
import { WakeApi } from './server-starting';

const HOME = { title: 'Rides you can trust', text: 'Checked drivers, fair fares and help at one tap, all over Dhaka.' };
/** The words of the staff page (O01). */
const STAFF = { title: 'Keep every ride safe and fair', text: 'One place to answer SOS alerts, settle cases and check drivers.' };

const ROUND = 'grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus';

/**
 * The frame of the pages for visitors: log in, sign up, reset the password. On a phone it is the
 * screen of the design, with a bar at the top. On a wide screen the brand stands beside the form.
 */
export function AuthFrame({
  bar,
  onBack,
  staff = false,
  title,
  description,
  children,
}: {
  /** The name of the step, in the bar at the top. */
  bar?: string;
  /** Back to the step before. Without it, the arrow goes to the welcome page. */
  onBack?: () => void;
  staff?: boolean;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const words = staff ? STAFF : HOME;
  const arrow = <ArrowLeft className="size-6" aria-hidden />;
  return (
    <div className="flex min-h-dvh bg-white lg:bg-page">
      <WakeApi />
      <aside className="hidden w-4/9 shrink-0 flex-col bg-menu p-16 lg:flex">
        <Link href="/" prefetch={false} className="self-start" aria-label="Bhorsha Ride home">
          <Logo dark />
        </Link>
        <div className="my-auto max-w-120 space-y-4 pb-11">
          <p className="text-[2rem] leading-10 font-extrabold text-white">{words.title}</p>
          <p className="max-w-110 text-base text-menu-text">{words.text}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-2 px-2.5 sm:px-6">
          {onBack ? (
            <button type="button" onClick={onBack} className={ROUND} aria-label="Back">
              {arrow}
            </button>
          ) : (
            <Link href="/" prefetch={false} className={ROUND} aria-label="Back to the welcome page">
              {arrow}
            </Link>
          )}
          <p className="flex-1 pr-13 text-center text-card font-semibold text-ink">{bar}</p>
        </header>
        <main className="mx-auto flex w-full max-w-113 flex-1 flex-col px-4 pt-7 pb-10 sm:px-6 lg:justify-center lg:pt-0 lg:pb-16">
          <h1 className="text-2xl font-bold text-ink">{title}</h1>
          {description && <p className="mt-1.5 text-body text-muted">{description}</p>}
          <div className="mt-7 space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** "Already have an account? Log in" */
export function AuthSwitch({ question, href, action }: { question: string; href: string; action: string }) {
  return (
    <p className="text-center text-sm text-muted">
      {question}{' '}
      <Link href={href} prefetch={false} className="font-semibold text-brand underline-offset-2 hover:underline">
        {action}
      </Link>
    </p>
  );
}
