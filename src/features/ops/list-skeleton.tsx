import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/feedback';
import { expectMap } from '@/features/geo/open-street-map';

/** Where a list will be: its chips, then its rows. Shown while the server reads the rows. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy>
      <Skeleton className="mb-4 h-10 w-full max-w-md rounded-full" />
      <Card>
        <RowsSkeleton rows={rows} />
      </Card>
    </div>
  );
}

/** The same, under a map (useListMap). */
export function MapListSkeleton() {
  expectMap();
  return (
    <>
      <Skeleton className="mb-6 h-64 w-full sm:h-88" />
      <ListSkeleton />
    </>
  );
}

/** Rows of the height of a table row with two lines. */
export function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex h-15 items-center justify-between gap-6 px-5">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-4 w-1/5" />
        </div>
      ))}
    </div>
  );
}
