import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { formatTime } from '@/lib/messages';
import { contactWords, liveLinkSms, placeWords } from '@/lib/sos';
import type { Point, SosAnswer } from '@/lib/types';
import { DriverMap } from './DriverMap';
import { Icon } from './Icon';

/** After an SOS: who has been told, and what the driver can still do. */
export function SosSent({
  answer,
  point,
  onClose,
}: {
  answer: SosAnswer;
  point: Point | null;
  onClose: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const contact = contactWords(answer.sms);

  // The button that sent it is gone: a screen reader goes on from here.
  useEffect(() => title.current?.focus(), []);

  return (
    <>
      <DriverMap point={point} />
      <div className="sos-sheet">
        <div className="sos-head">
          <span>
            <Icon name="siren" />
          </span>
          <h2 id="sos-title" ref={title} tabIndex={-1}>
            SOS sent
          </h2>
          <p>{placeWords(answer)}</p>
        </div>
        <ul>
          <li>
            <span className="sos-icon">
              <Icon name="headset" />
            </span>
            <div className="doc-text">
              <strong>Bhorsha Ride safety team</strong>
              <span>Told at {formatTime(answer.sent_at)}</span>
            </div>
            <span className="badge online">Told</span>
          </li>
          <li>
            <span className="sos-icon">
              <Icon name="people" />
            </span>
            <div className="doc-text">
              <strong>Emergency contact</strong>
              <span>{contact.text}</span>
              {answer.sms.status === 'NO_CONTACT' && (
                <Link href="/account/" onClick={onClose}>
                  Add one
                </Link>
              )}
            </div>
            <span className={`badge ${contact.look}`}>{contact.badge}</span>
          </li>
        </ul>
        <a className="button danger" href="tel:999">
          <Icon name="phone" />
          Call 999
        </a>
        <a className="button outline" href={liveLinkSms(answer.tracking_url)}>
          Text my live link to someone
        </a>
        <button type="button" className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}
