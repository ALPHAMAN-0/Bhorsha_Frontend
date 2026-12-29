import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/** A whole page with one message: something went wrong, or the page does not exist. */
export function MessagePage({ title, children, actions, note }: { title: string; children: ReactNode; actions: ReactNode; note?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-warn-pale text-warn">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-ink">{title}</h1>
      <div className="mt-2 text-body text-muted">{children}</div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>
      {note && <p className="mt-6 text-xs text-muted">{note}</p>}
    </div>
  );
}
