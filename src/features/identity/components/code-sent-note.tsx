'use client';

import { ErrorAlert } from '@/components/ui/alert';
import { clock } from '@/lib/use-seconds-until';
import type { useTextedCode } from '../use-texted-code';

const LINK = 'rounded-md px-2 py-1 font-semibold text-brand hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-45';

/** Under the boxes of the code: the wait for a new one, and the way back to a wrong number. */
export function CodeSentNote({ code, phone, onChangePhone }: { code: ReturnType<typeof useTextedCode>; phone: string; onChangePhone: () => void }) {
  const wait = code.secondsFor(phone);
  return (
    <div className="space-y-2 text-center text-sm">
      <ErrorAlert error={code.error} title="The code was not sent" className="text-left" />
      {wait > 0 ? (
        <p className="py-1 font-medium text-muted">Send again in {clock(wait)}</p>
      ) : (
        <p>
          <button type="button" className={LINK} disabled={code.isSending} onClick={() => code.sendAgain(phone)}>
            {code.isSending ? 'Sending…' : 'Send again'}
          </button>
        </p>
      )}
      <p>
        <button type="button" onClick={onChangePhone} className={LINK}>
          Wrong number? Change it
        </button>
      </p>
      {process.env.NODE_ENV !== 'production' && (
        <p className="text-xs text-muted">Development: texts are not sent. The code is in the API log and in Mailpit (http://localhost:8025).</p>
      )}
    </div>
  );
}
