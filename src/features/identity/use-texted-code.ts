'use client';

import { useState } from 'react';
import { ApiError } from '@/lib/api/errors';
import { useSecondsUntil } from '@/lib/use-seconds-until';
import { useRequestOtp } from './hooks';
import type { OtpPurpose, OtpSent } from './types';

/** Asks for a texted code and keeps the wait before the next one (one a minute per phone). */
export function useTextedCode(purpose: OtpPurpose) {
  const request = useRequestOtp();
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [nextAt, setNextAt] = useState<number | null>(null);
  const waitSeconds = useSecondsUntil(nextAt);

  function send(phone: string, onSent?: () => void) {
    request.mutate(
      { phone, purpose },
      {
        onSuccess: (answer) => {
          setSent(answer);
          setNextAt(Date.now() + answer.resendAfterSeconds * 1000);
          onSent?.();
        },
        onError: (error) => {
          const wait = error instanceof ApiError ? (error.details as { retryAfterSeconds?: number } | null)?.retryAfterSeconds : undefined;
          if (wait) setNextAt(Date.now() + wait * 1000);
        },
      },
    );
  }

  return { send, sent, waitSeconds, isSending: request.isPending, error: request.error };
}
