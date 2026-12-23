'use client';

import { ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { clock } from '@/lib/use-seconds-until';
import type { useTextedCode } from '../use-texted-code';

/** "We texted a code to …", with the button for a new one once the minute is over. */
export function CodeSentNote({
  code,
  phone,
  onChangePhone,
}: {
  code: ReturnType<typeof useTextedCode>;
  phone: string;
  onChangePhone: () => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        We texted a code to <span className="font-medium text-slate-900">{code.sent?.sentTo ?? phone}</span>.{' '}
        <button type="button" onClick={onChangePhone} className="font-medium text-teal-800 underline-offset-2 hover:underline">
          Change number
        </button>
      </p>
      <ErrorAlert error={code.error} title="The code was not sent" />
      <Button
        variant="secondary"
        size="sm"
        disabled={code.waitSeconds > 0}
        loading={code.isSending}
        onClick={() => code.send(phone)}
      >
        {code.waitSeconds > 0 ? `Text a new code in ${clock(code.waitSeconds)}` : 'Text a new code'}
      </Button>
      {process.env.NODE_ENV !== 'production' && (
        <p className="text-xs text-slate-500">
          Development: texts are not sent. The code is in the API log and in Mailpit (http://localhost:8025).
        </p>
      )}
    </div>
  );
}
