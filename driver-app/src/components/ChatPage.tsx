'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  initials,
  livePassengers,
  passengerWords,
  riderName,
} from '@/lib/rides';
import { ChatPanel } from './ChatPanel';
import { useDriver } from './DriverProvider';
import { Icon } from './Icon';
import { Sos } from './Sos';

/** The chat with one rider of the running ride, over the whole screen. */
export function ChatPage() {
  const riderId = Number(useSearchParams().get('rider'));
  const { ride, profile, error } = useDriver();
  const passenger = ride
    ? livePassengers(ride).find((p) => p.rider_id === riderId)
    : undefined;

  return (
    <div className="chat-page">
      <header className="chat-top">
        <Link href="/" className="back" aria-label="Back to the ride">
          <Icon name="back" />
        </Link>
        {passenger && (
          <span className="avatar" aria-hidden="true">
            {initials(riderName(passenger))}
          </span>
        )}
        <div className="doc-text">
          <h1>{passenger ? riderName(passenger) : 'Chat'}</h1>
          {passenger && <span>Rider · {passengerWords(passenger)}</span>}
        </div>
        <Sos />
      </header>
      {passenger ? (
        <ChatPanel key={riderId} passenger={passenger} />
      ) : (
        <p className="muted chat-closed">
          {profile || error
            ? 'This chat is closed: the rider is not on your ride any more.'
            : 'Loading…'}
        </p>
      )}
    </div>
  );
}
