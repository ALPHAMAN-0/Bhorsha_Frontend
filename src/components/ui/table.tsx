import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './button';

/**
 * A table that scrolls sideways on small screens instead of squeezing its columns. It follows the
 * round corners of its card. The colours sit on the table, so a class on a cell can change them.
 * The box is `relative` to hold the words for screen readers: they would make the page wider.
 */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="relative overflow-x-auto first:rounded-t-2xl last:rounded-b-2xl">
      <table className={cn('w-full min-w-max text-left text-note text-ink', className)} {...props} />
    </div>
  );
}

export function THead(props: ComponentProps<'thead'>) {
  return <thead className="bg-subtle text-xs text-muted" {...props} />;
}

export function TBody(props: ComponentProps<'tbody'>) {
  return <tbody className="divide-y divide-line" {...props} />;
}

export function TH({ className, ...props }: ComponentProps<'th'>) {
  return <th scope="col" className={cn('h-11 px-4 font-semibold first:pl-5 last:pr-5', className)} {...props} />;
}

/** A row is at least 60 px high. In a table cell, a height is a smallest height. */
export function TD({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('h-15 px-4 py-3 align-middle first:pl-5 last:pr-5', className)} {...props} />;
}

/** Previous / next for the page + limit lists; meta comes from the API. */
export function Pagination({
  page,
  limit,
  total,
  what = '',
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  /** What is counted: "1 to 20 of 1,284 people". */
  what?: string;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit && page === 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-note text-muted">
      <span>
        {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total.toLocaleString('en-US')} {what}
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="size-4" aria-hidden /> Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
