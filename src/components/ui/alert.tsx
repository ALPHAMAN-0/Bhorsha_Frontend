import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { ApiError, errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/cn';

type AlertTone = 'info' | 'success' | 'warning' | 'error';

const STYLES: Record<AlertTone, { box: string; Icon: typeof Info }> = {
  info: { box: 'bg-info-pale text-info', Icon: Info },
  success: { box: 'bg-good-pale text-good', Icon: CircleCheck },
  warning: { box: 'bg-warn-pale text-warn', Icon: TriangleAlert },
  error: { box: 'bg-danger-pale text-danger', Icon: CircleAlert },
};

export function Alert({
  tone = 'info',
  title,
  className,
  children,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const { box, Icon } = STYLES[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3.5 rounded-xl px-4 py-3', box, className)}>
      <Icon className="size-6 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 space-y-0.5 py-0.5">
        {title && <p className="text-sm font-semibold">{title}</p>}
        {children && <div className="text-note text-muted">{children}</div>}
      </div>
    </div>
  );
}

/**
 * Shows what the backend said when a call was refused, with a short reference: the first
 * 8 characters of the request ID. Support finds the request with it (GET /request-logs?requestId=).
 */
export function ErrorAlert({ error, title, className }: { error: unknown; title?: string; className?: string }) {
  if (!error) return null;
  const requestId = error instanceof ApiError ? error.requestId : undefined;
  return (
    <Alert tone="error" title={title} className={className}>
      {errorMessage(error)}
      {requestId && (
        <span className="mt-1 block text-xs" title={`Request id ${requestId}`}>
          Reference <span className="select-all font-mono">{requestId.slice(0, 8)}</span>. Quote it if you report
          this problem.
        </span>
      )}
    </Alert>
  );
}
