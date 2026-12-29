'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/errors';
import { normalizePhone } from '@/lib/phone';
import { useSecondsUntil } from '@/lib/use-seconds-until';
import { useRequestOtp } from './hooks';
import type { OtpPurpose } from './types';

/** Asks for a texted code and keeps the wait before the next one (one a minute per phone). */
export function useTextedCode(purpose: OtpPurpose) {
  const request = useRequestOtp();
  const [next, setNext] = useState<{ phone: string; at: number } | null>(null);
  const seconds = useSecondsUntil(next?.at);

  /** Throws the refusal, for the form that asked. */
  async function send(phone: string): Promise<void> {
    const waitFor = (wait: number) => setNext({ phone, at: Date.now() + wait * 1000 });
    try {
      waitFor((await request.mutateAsync({ phone, purpose })).resendAfterSeconds);
    } catch (error) {
      const wait = error instanceof ApiError ? (error.details as { retryAfterSeconds?: number } | null)?.retryAfterSeconds : undefined;
      if (wait) waitFor(wait);
      throw error;
    }
  }

  return {
    send,
    /** For a button outside a form: the refusal is in `error`. */
    sendAgain: (phone: string) => void send(phone).catch(() => undefined),
    /** How long this number waits for another code. A different one does not: the first may have been a typing mistake. */
    secondsFor: (phone: string) => (next?.phone === normalizePhone(phone) ? seconds : 0),
    isSending: request.isPending,
    error: request.error,
  };
}
