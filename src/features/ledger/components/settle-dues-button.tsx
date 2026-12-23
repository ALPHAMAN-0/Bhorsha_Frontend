'use client';

import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { formatTk } from '@/lib/format';
import { useSettleDues } from '../hooks';

/** Pays everything the driver owes through the bKash checkout. */
export function SettleDuesButton({ amountTk }: { amountTk: number }) {
  const settle = useSettleDues();
  return (
    <div className="space-y-2">
      <Button loading={settle.isPending || settle.isSuccess} onClick={() => settle.mutate()}>
        Pay {formatTk(amountTk)} with bKash
      </Button>
      <ErrorAlert error={settle.error} title="The payment did not start" />
    </div>
  );
}
