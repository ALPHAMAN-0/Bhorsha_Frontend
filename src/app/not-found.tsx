import type { Metadata } from 'next';
import { Logo } from '@/components/layout/logo';
import { ButtonLink } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Page not found' };

/**
 * For an address that does not exist. Next.js sends this file with every page, so it holds only
 * text and a link. "/" sends people who are logged in to their own start page.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70svh] max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <Logo />
      <h1 className="mt-8 text-2xl font-bold text-ink">This page does not exist</h1>
      <p className="mt-2 mb-6 text-body text-muted">The address may have a typing mistake, or the page was removed.</p>
      <ButtonLink href="/" prefetch={false}>
        Go to the start page
      </ButtonLink>
    </main>
  );
}
