'use client';

import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

/**
 * Displays how recently polled data refreshed ("Updated 4 s ago") alongside
 * a manual refresh button, matching Interaction Spec's polling transparency.
 */
export function LivePollIndicator({
  dataUpdatedAt,
  isFetching,
  onRefresh,
}: {
  dataUpdatedAt: number;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const sync = () => {
      if (!dataUpdatedAt) {
        setSecondsAgo(0);
        return;
      }
      setSecondsAgo(Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)));
    };
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, [dataUpdatedAt]);

  return (
    <span className="inline-flex items-center gap-2 text-xs text-slate-500">
      <span className="inline-flex items-center gap-1.5">
        <span
          className="size-2 rounded-full bg-emerald-500"
          aria-hidden
        />
        <span className="font-mono tabular-nums">
          {dataUpdatedAt ? `Updated ${secondsAgo} s ago` : 'Checking…'}
        </span>
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRefresh}
        disabled={isFetching}
        aria-label="Refresh ride status"
        className="h-7 px-2 text-xs"
      >
        <RefreshCw className={isFetching ? 'size-3.5 animate-spin' : 'size-3.5'} aria-hidden />
      </Button>
    </span>
  );
}
