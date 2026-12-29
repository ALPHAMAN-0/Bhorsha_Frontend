'use client';

import { useState } from 'react';
import { useLoad } from '@/hooks/useLoad';
import { busiest, timesOfDay } from '@/lib/busy';
import { api } from '@/lib/client';
import type { Ride } from '@/lib/types';
import { Bars } from './Bars';
import { ErrorText } from './ui';

/** The API gives at most 50 rides at a time. */
const PAGE_SIZE = 50;
const PAGES = [1, 2];
const MOST_RIDES = PAGE_SIZE * PAGES.length;

/** The parts of the day that bring the driver rides, so they know when to be online. */
export function BusyTimes({ from }: { from?: string }) {
  const { data, error } = useLoad(async () => {
    const pages = await Promise.all(
      PAGES.map((pageNo) => api.myRides(pageNo, PAGE_SIZE)),
    );
    return {
      rides: pages.flatMap((page) => page.items),
      total: pages[0].total,
    };
  });
  return (
    <section>
      <h2>When you get rides</h2>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <div className="week" aria-hidden="true" />}
      {data && <TimesChart key={from} rides={data.rides} from={from} />}
      {data && data.total > MOST_RIDES && (
        <p className="muted">Counted from your last {MOST_RIDES} rides.</p>
      )}
    </section>
  );
}

function TimesChart({ rides, from }: { rides: Ride[]; from?: string }) {
  const times = timesOfDay(rides, from);
  const [picked, setPicked] = useState(() => busiest(times));
  const total = times.reduce((sum, time) => sum + time.rides, 0);
  if (total === 0) {
    return <p className="muted">No finished rides in this time.</p>;
  }
  const shown = times[picked];
  return (
    <div className="week">
      <Bars
        legend="Finished rides in each part of the day"
        bars={times.map((time) => ({
          label: time.label,
          words: `${time.words}: ${rideWords(time.rides)}`,
          amount: time.rides,
        }))}
        picked={picked}
        onPick={setPicked}
      />
      <p role="status">
        {shown.words} · <strong>{rideWords(shown.rides)}</strong> of {total}
      </p>
    </div>
  );
}

const rideWords = (count: number) =>
  `${count} ${count === 1 ? 'ride' : 'rides'}`;
