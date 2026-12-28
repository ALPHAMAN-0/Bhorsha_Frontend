'use client';

import { Capacitor } from '@capacitor/core';
import { type FormEvent, useState } from 'react';
import { useAction } from '@/hooks/useAction';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/messages';
import { formatTk } from '@/lib/rides';
import type { Earnings, Payment } from '@/lib/types';
import { Icon } from './Icon';
import { ErrorText } from './ui';

/** Who owes whom, and paying Bhorsha by bKash. */
export function BalanceCard({
  earnings,
  onPaid,
}: {
  earnings: Earnings;
  onPaid: () => void;
}) {
  const { netTk, duesLimitTk, canGoOnline } = earnings;
  if (netTk >= 0) {
    return (
      <div className="alert paid">
        <Icon name="check" />
        <div>
          <strong>
            {netTk === 0
              ? 'You owe nothing'
              : `Bhorsha Ride owes you ${formatTk(netTk)}`}
          </strong>
        </div>
      </div>
    );
  }
  const owed = -netTk;
  return (
    <section>
      <div className={canGoOnline ? 'alert cash' : 'alert'}>
        <Icon name="warning" />
        <div>
          <strong>You owe Bhorsha Ride {formatTk(owed)}</strong>
          <p>
            {canGoOnline
              ? `Over ${formatTk(duesLimitTk)} you cannot go online until you pay.`
              : `This is over ${formatTk(duesLimitTk)}. Pay it to go online again.`}
          </p>
        </div>
      </div>
      <PayDues key={owed} owed={owed} onPaid={onPaid} />
    </section>
  );
}

function PayDues({ owed, onPaid }: { owed: number; onPaid: () => void }) {
  const [asked, setAsked] = useState(false);
  const [amount, setAmount] = useState(String(owed));
  const { data: payments, reload } = useLoad(api.myPayments);
  const { busy, error, run } = useAction();
  const open = payments?.find(
    (payment) =>
      payment.purpose === 'DRIVER_DUES' && payment.status === 'PENDING',
  );

  if (open) {
    return (
      <OpenPayment
        payment={open}
        onClosed={() => {
          void reload();
          onPaid();
        }}
      />
    );
  }

  if (!asked) {
    return (
      <button type="button" className="wide" onClick={() => setAsked(true)}>
        Pay dues
      </button>
    );
  }

  function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const { checkoutUrl } = await api.settleDues(Number(amount));
      if (checkoutUrl) {
        window.location.assign(checkoutUrl);
      }
      if (!checkoutUrl || Capacitor.isNativePlatform()) {
        // The Android app opens the checkout in the browser and stays here: "I have paid" shows.
        await reload();
      }
    });
  }

  return (
    <form className="stack" onSubmit={pay}>
      <label>
        How much do you pay now? (Tk)
        <input
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      <ErrorText>{error}</ErrorText>
      <button type="submit" className="wide" disabled={busy}>
        Pay with bKash
      </button>
    </form>
  );
}

/** A payment that was started but not finished: bKash may still have it. */
function OpenPayment({
  payment,
  onClosed,
}: {
  payment: Payment;
  /** It is paid, or it failed: either way the balance is read again. */
  onClosed: () => void;
}) {
  const { busy, error, setError, run } = useAction();

  function check() {
    void run(async () => {
      const { status } = await api.confirmPayment(payment.id);
      if (status === 'PENDING') {
        setError('bKash does not have your payment yet.');
      } else {
        onClosed();
      }
    });
  }

  return (
    <div className="stack">
      <p className="notice">
        You started to pay {formatTk(payment.amountTk)} on{' '}
        {formatDateTime(payment.createdAt)}.
      </p>
      <div className="buttons">
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={check}
        >
          I have paid
        </button>
        {payment.checkoutUrl && (
          <a className="button" href={payment.checkoutUrl}>
            Go on paying
          </a>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
