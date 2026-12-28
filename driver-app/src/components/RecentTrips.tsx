'use client';

import Link from 'next/link';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/messages';
import { recentTrips } from '@/lib/recent';
import { formatTk } from '@/lib/rides';
import { Icon } from './Icon';
import { ErrorText } from './ui';

const SHOWN = 3;

/** The last few drop-offs and their fares. Past rides has them all. */
export function RecentTrips() {
  const { data, error } = useLoad(() => api.myRides());
  const trips = data && recentTrips(data.items, SHOWN);
  return (
    <section>
      <div className="row">
        <h2>Recent trips</h2>
        <Link href="/trips/">See all</Link>
      </div>
      <ErrorText>{error}</ErrorText>
      {trips?.length === 0 && <p className="muted">No trips yet.</p>}
      {trips && trips.length > 0 && (
        <>
          <p className="muted">Fares before commission.</p>
          <ul className="recent">
            {trips.map((trip) => (
              <li key={trip.id}>
                <span className="tile">
                  <Icon name="car" />
                </span>
                <span className="doc-text">
                  {trip.title}
                  <span>
                    {[formatDateTime(trip.droppedAt), trip.paidBy]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <strong>{formatTk(trip.fareTk)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
