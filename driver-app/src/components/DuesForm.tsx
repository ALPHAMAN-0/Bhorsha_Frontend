'use client';

import { Capacitor } from '@capacitor/core';
import { useForm } from '@/hooks/useForm';
import { api } from '@/lib/client';
import { duesForm } from '@/lib/schemas';
import { TextField } from './TextField';
import { ErrorText } from './ui';

/** How much of the dues the driver pays now, by bKash. */
export function DuesForm({
  owed,
  onStarted,
}: {
  owed: number;
  /** The payment is made or waits for bKash: the list of payments has changed. */
  onStarted: () => Promise<void>;
}) {
  const { field, submit, busy, error } = useForm(duesForm, {
    amountTk: String(owed),
  });

  async function pay(amountTk: number) {
    const { checkoutUrl } = await api.settleDues(amountTk);
    if (checkoutUrl) {
      window.location.assign(checkoutUrl);
    }
    if (!checkoutUrl || Capacitor.isNativePlatform()) {
      // The Android app opens the checkout in the browser and stays here: "I have paid" shows.
      await onStarted();
    }
  }

  return (
    <form
      className="stack"
      noValidate
      onSubmit={submit(({ amountTk }) => pay(amountTk))}
    >
      <TextField
        label="How much do you pay now? (Tk)"
        field={field('amountTk')}
        inputMode="decimal"
        autoComplete="off"
        required
      />
      <ErrorText>{error}</ErrorText>
      <button type="submit" className="wide" disabled={busy}>
        Pay with bKash
      </button>
    </form>
  );
}
