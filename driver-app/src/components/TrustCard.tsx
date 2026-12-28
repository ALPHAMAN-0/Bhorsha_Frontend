import { formatDateTime } from '@/lib/messages';
import { STRIKES_TO_SUSPEND } from '@/lib/strikes';
import type { Suspension } from '@/lib/types';
import { Icon } from './Icon';

/** Where the driver stands: how many strikes count, or until when they are suspended. */
export function TrustCard({
  counted,
  suspension,
}: {
  counted: number;
  /** The one that runs now. */
  suspension: Suspension | undefined;
}) {
  if (suspension) {
    return (
      <section className="trust-card stopped">
        <Icon name="shield" />
        <h2>You are suspended</h2>
        <p className="until">Until {formatDateTime(suspension.endsAt)}</p>
        <p>
          You got {suspension.strikeCount} strikes that count at the same time.
          If one is not fair, tell us below.
        </p>
      </section>
    );
  }
  const left = Math.max(1, STRIKES_TO_SUSPEND - counted);
  return (
    <section className="trust-card">
      <Icon name="shield" />
      <h2>Strikes that count now</h2>
      <p>
        <strong>{counted}</strong> of {STRIKES_TO_SUSPEND}
      </p>
      <div className="marks" aria-hidden="true">
        {Array.from({ length: STRIKES_TO_SUSPEND }, (_, i) => (
          <span key={i} className={i < counted ? 'on' : undefined} />
        ))}
      </div>
      <p>
        {counted === 0
          ? 'You are in good standing. Keep it up.'
          : `${left} more ${left === 1 ? 'suspends' : 'suspend'} you for 7 days.`}
      </p>
    </section>
  );
}
