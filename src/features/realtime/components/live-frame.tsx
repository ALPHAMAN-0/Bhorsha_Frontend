import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/feedback';
import { expectMap } from '@/features/geo/open-street-map';
import { cn } from '@/lib/cn';

/** The heading of the live map. With `fill`, what is below it takes the rest of the screen (LiveCanvas). */
export function LiveFrame({ numbers, actions, fill, children }: { numbers?: string; actions?: ReactNode; fill: boolean; children: ReactNode }) {
  return (
    <div data-full-width={fill ? '' : undefined} className={cn(fill && 'flex h-[calc(100dvh-10.3125rem)] min-h-130 flex-col lg:h-[calc(100dvh-3.5rem)]')}>
      <PageHeader title="Live map" description={numbers ?? <Skeleton className="my-0.5 h-3.5 w-64 max-w-full" />} actions={actions} />
      {children}
    </div>
  );
}

/** From one side of the page to the other and down to its end: over the space that every other page keeps free. */
export function LiveCanvas({ children }: { children?: ReactNode }) {
  expectMap();
  return <div className="relative -mx-4 -mb-6 min-h-0 flex-1 bg-subtle sm:-mx-6 lg:-mx-8 lg:-mb-7">{children}</div>;
}
