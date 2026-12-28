import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn('rounded-2xl border border-line bg-white shadow-card', className)} {...props} />;
}

/** The title of a card. The line under it goes away when a CardBody follows, as in the design. */
export function CardHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div
      data-card-header=""
      className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 has-[+[data-card-body]]:border-b-0"
    >
      <div className="min-w-0">
        <h2 className="text-card font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-note text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** `:where` lets a page set its own padding, for example p-0 around a table. */
export function CardBody({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-card-body=""
      className={cn('[:where(&)]:p-5 [:where([data-card-header]+&)]:pt-0.5', className)}
      {...props}
    />
  );
}

/** A text of this length gets a row of its own, under its label. */
const LONG = 48;

/** Label / value pairs, e.g. the facts of a ride or a case. Two columns where the card is wide enough. */
export function DetailList({ items }: { items: ReadonlyArray<{ label: string; value: ReactNode }> }) {
  return (
    <div className="@container">
      <dl className="grid gap-x-10 gap-y-3.5 @xl:grid-cols-2">
        {items.map(({ label, value }) => {
          const long = typeof value === 'string' && value.length > LONG;
          return (
            <div key={label} className={long ? 'space-y-1 @xl:col-span-2' : 'flex items-baseline justify-between gap-4'}>
              <dt className={cn('text-note text-muted', !long && 'shrink-0')}>{label}</dt>
              <dd className={cn('min-w-0 break-words text-ink', long ? 'text-body' : 'text-right text-sm font-semibold')}>{value}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
