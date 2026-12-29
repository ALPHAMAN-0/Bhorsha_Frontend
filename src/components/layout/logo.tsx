import { cn } from '@/lib/cn';

/** The shield of the design with the name in both languages. `dark`: on the menu of the ops console. */
export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 24 24" className={cn('size-10 shrink-0', dark ? 'text-white' : 'text-brand')} aria-hidden>
        <path
          fill="currentColor"
          d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        />
        <path
          fill="none"
          className={dark ? 'stroke-brand-dark' : 'stroke-white'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m8.6 12.2 2.4 2.4 4.6-4.8"
        />
      </svg>
      <span>
        <span className={cn('block text-xl font-extrabold', dark ? 'text-white' : 'text-ink')}>Bhorsha Ride</span>
        <span lang="bn" className={cn('-mt-0.5 block text-sm leading-5 font-semibold', dark ? 'text-menu-icon' : 'text-brand')}>
          ভরসা রাইড
        </span>
      </span>
    </span>
  );
}
