'use client';

import { useState } from 'react';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { lastSevenDays } from '@/lib/money';
import { formatTk } from '@/lib/rides';
import { Bars } from './Bars';
import { ErrorText } from './ui';

const TODAY = 6;

/** Cash kept on each of the last seven days. A tap on a day says how much. */
export function WeekChart() {
  const [picked, setPicked] = useState(TODAY);
  const { data: days, error } = useLoad(() =>
    Promise.all(
      lastSevenDays(Date.now()).map(async (day) => {
        const { earnings } = await api.earnings(day);
        const { netCashEarningsTk, cashRideCount } = earnings.rideEarnings;
        return { ...day, keptTk: netCashEarningsTk, rides: cashRideCount };
      }),
    ),
  );

  if (!days) {
    return error ? (
      <ErrorText>{error}</ErrorText>
    ) : (
      <div className="week" aria-hidden="true" />
    );
  }
  const shown = days[picked];
  return (
    <div className="week">
      <Bars
        legend="Cash you kept each day"
        bars={days.map((day) => ({
          label: day.label,
          words: `${day.label} ${day.date}: ${formatTk(day.keptTk)}`,
          amount: day.keptTk,
        }))}
        picked={picked}
        onPick={setPicked}
      />
      <p role="status">
        {picked === TODAY ? 'Today' : `${shown.label}, ${shown.date}`} ·{' '}
        <strong>{formatTk(shown.keptTk)}</strong> · {shown.rides} cash{' '}
        {shown.rides === 1 ? 'ride' : 'rides'}
      </p>
    </div>
  );
}
