'use client';

import { Share2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, ErrorAlert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import type { SosAlert } from '../api';

/** Why an SOS did not go out. */
export function SosProblem({ error }: { error: unknown }) {
  // The limit on repeats: the alerts before this one did go out.
  if (error instanceof ApiError && error.status === 429) {
    return (
      <Alert tone="warning" title="Help has already been told">
        {error.message}
      </Alert>
    );
  }
  return <ErrorAlert error={error} title="Your SOS was not sent" />;
}

/** Who has been told, and the link with which others can follow. */
export function SosResult({ alert }: { alert: SosAlert }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: 'Follow me on Bhorsha Ride', url: alert.tracking_url });
      else {
        await navigator.clipboard.writeText(alert.tracking_url);
        setCopied(true);
      }
    } catch {
      // The person closed the share sheet.
    }
  }

  return (
    <>
      <Alert tone="success" title="The safety team has your alert">
        Sent at {formatDateTime(alert.sent_at)}
        {alert.lat !== null ? ' with your location.' : '. Your location was not available, so tell them where you are if they call.'}
      </Alert>
      {alert.sms.status === 'SENT' ? (
        <Alert tone="success" title="Your emergency contact was texted">
          {alert.sms.to} got a link that shows where you are.
        </Alert>
      ) : (
        <Alert tone="warning" title="No text message went out">
          {alert.sms.status === 'NO_CONTACT' ? (
            <>
              You have no emergency contact yet.{' '}
              <Link href="/account" className="font-medium underline underline-offset-2">
                Add one
              </Link>{' '}
              for next time, and share the link below yourself now.
            </>
          ) : (
            `The message to ${alert.sms.to} failed. Share the link below yourself now.`
          )}
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => void share()}>
          <Share2 className="size-4" aria-hidden />
          {copied ? 'Link copied' : 'Share my live location'}
        </Button>
        <span className="text-xs text-muted">Works until {formatDateTime(alert.tracking_expires_at)}</span>
      </div>
    </>
  );
}
