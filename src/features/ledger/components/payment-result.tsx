'use client';

import { Smartphone } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthFrame } from '@/components/layout/auth-frame';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Spinner } from '@/components/ui/feedback';
import { useSession } from '@/features/identity/hooks';
import { formatTk } from '@/lib/format';
import { useReturnedPayment } from '../hooks';
import type { CheckoutHint, Payment } from '../types';

const HINTS: readonly string[] = ['success', 'failure', 'cancel'] satisfies CheckoutHint[];

/**
 * Where bKash sends the payer back (PAYMENT_RETURN_URL on the API): a rider who paid a fare, or a
 * driver who paid dues, maybe from the driver app with no login here. The address only hints at the
 * result; the API asks bKash, now and again every 2 minutes, so nothing is lost if this page closes.
 */
export function PaymentReturn() {
  const params = useSearchParams();
  const providerRef = params.get('paymentID');
  const status = params.get('status') ?? '';
  const hint = HINTS.includes(status) ? (status as CheckoutHint) : undefined;
  const session = useSession();
  const loggedIn = Boolean(session.data);
  const returned = useReturnedPayment(providerRef, hint, loggedIn);

  let content: ReactNode;
  if (session.isPending || (loggedIn && providerRef && returned.isPending)) {
    content = <Spinner label="Asking bKash about your payment" />;
  } else if (!loggedIn) {
    content = (
      <>
        <Alert title="Go back to the app you paid from">
          Your payment is checked with bKash automatically. The app shows it within a couple of minutes.
        </Alert>
        <ButtonLink variant="secondary" className="w-full" href={`/login?next=${encodeURIComponent(`/payments/return?${params}`)}`}>
          I paid on this website: log in to see it
        </ButtonLink>
      </>
    );
  } else if (returned.isError) {
    content = (
      <>
        <ErrorAlert error={returned.error} title="We could not check the payment yet" />
        <Button className="w-full" loading={returned.isFetching} onClick={() => void returned.refetch()}>
          Check again
        </Button>
      </>
    );
  } else if (returned.data) {
    content = <PaymentResult payment={returned.data} />;
  } else {
    content = (
      <>
        <Alert tone="warning" title="We found no payment of yours here">
          If you paid with another account, log in with that one.
        </Alert>
        <HomeLink driver={session.data?.role === 'DRIVER'} />
      </>
    );
  }

  return (
    <AuthFrame icon={Smartphone} title="Your bKash payment">
      {content}
    </AuthFrame>
  );
}

function PaymentResult({ payment }: { payment: Payment }) {
  const dues = payment.purpose === 'DRIVER_DUES';
  const amount = formatTk(payment.amountTk);
  return (
    <>
      {payment.status === 'SUCCEEDED' && (
        <Alert tone="success" title={`${amount} paid`}>
          {dues ? 'Your dues went down by this amount.' : 'Pay the driver nothing: we hold the fare until your drop-off.'}
        </Alert>
      )}
      {payment.status === 'PENDING' && (
        <Alert tone="info" title={`bKash has not finished ${amount} yet`}>
          <Spinner label="Still checking. You can also leave this page." />
        </Alert>
      )}
      {(payment.status === 'FAILED' || payment.status === 'EXPIRED') && (
        <Alert tone="warning" title={`${amount} was not paid`}>
          {dues ? 'Nothing was taken. You can try again from your earnings.' : 'Nothing was taken. Try again from your ride, or pay the driver in cash.'}
        </Alert>
      )}
      {payment.status === 'REFUNDED' && (
        <Alert tone="info" title={`${formatTk(payment.refundedTk)} refunded`}>
          It goes back to the bKash account you paid from.
        </Alert>
      )}
      <HomeLink driver={dues} />
    </>
  );
}

function HomeLink({ driver }: { driver: boolean }) {
  return (
    <ButtonLink className="w-full" href={driver ? '/driver/earnings' : '/rider'}>
      {driver ? 'Back to my earnings' : 'Back to my ride'}
    </ButtonLink>
  );
}
