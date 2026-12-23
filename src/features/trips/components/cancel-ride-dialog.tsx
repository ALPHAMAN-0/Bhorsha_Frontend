'use client';

import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/feedback';
import { formatTk } from '@/lib/format';
import { clock, useSecondsUntil } from '@/lib/use-seconds-until';
import { useCancelFee, useCancelRide } from '../hooks';
import type { CancelledRide } from '../types';

/** Says what cancelling costs before it is done: it is free early, and a late cancel pays the driver. */
export function CancelRideDialog({
  rideId,
  open,
  onClose,
  onCancelled,
}: {
  rideId: number;
  open: boolean;
  onClose: () => void;
  onCancelled: (ride: CancelledRide) => void;
}) {
  const fee = useCancelFee(rideId, open);
  const cancel = useCancelRide();
  const freeSeconds = useSecondsUntil(fee.data?.free_until);

  function close() {
    cancel.reset();
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Cancel your seat?"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={cancel.isPending}>
            Keep the ride
          </Button>
          <Button variant="danger" loading={cancel.isPending} disabled={fee.isPending} onClick={() => cancel.mutate(rideId, { onSuccess: onCancelled })}>
            {fee.data?.fee_charged ? `Cancel and pay ${formatTk(fee.data.fee_bdt)}` : 'Cancel the ride'}
          </Button>
        </>
      }
    >
      {fee.isPending ? (
        <Spinner label="Checking what it costs" />
      ) : fee.data ? (
        <Alert tone={fee.data.fee_charged ? 'warning' : 'info'} title={fee.data.fee_charged ? `This costs ${formatTk(fee.data.fee_bdt)}` : 'This is free'}>
          {fee.data.message}
          {!fee.data.fee_charged && freeSeconds > 0 && ` Free for another ${clock(freeSeconds)}.`}
        </Alert>
      ) : (
        <p className="text-sm text-slate-600">We could not check the fee. A late cancel may cost a small fee that goes to the driver.</p>
      )}
      <ErrorAlert error={cancel.error} title="The ride was not cancelled" />
    </Dialog>
  );
}
