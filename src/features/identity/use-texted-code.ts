'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/errors';
import { useSecondsUntil } from '@/lib/use-seconds-until';
import { useRequestOtp } from './hooks';
import type { OtpPurpose } from './types';

/** Asks for a texted code and keeps the wait before the next one (one a minute per phone). */
export function useTextedCode(purpose: OtpPurpose) {
  const request = useRequestOtp();
  const [nextAt, setNextAt] = useState<number | null>(null);
  const waitSeconds = useSecondsUntil(nextAt);

  /** Throws the refusal, for the form that asked. */
  async function send(phone: string): Promise<void> {
    try {
      const answer = await request.mutateAsync({ phone, purpose });
      setNextAt(Date.now() + answer.resendAfterSeconds * 1000);
    } catch (error) {
      const wait = error instanceof ApiError ? (error.details as { retryAfterSeconds?: number } | null)?.retryAfterSeconds : undefined;
      if (wait) setNextAt(Date.now() + wait * 1000);
      throw error;
    }
  }

  return {
    send,
    /** For a button outside a form: the refusal is in `error`. */
    sendAgain: (phone: string) => void send(phone).catch(() => undefined),
    waitSeconds,
    isSending: request.isPending,
    error: request.error,
  };
}
