'use client';

import { type CSSProperties, useState } from 'react';
import { useLoad } from '@/hooks/useLoad';
import { api } from '@/lib/client';
import { lastSevenDays } from '@/lib/money';
import { formatTk } from '@/lib/rides';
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
  const most = Math.max(...days.map((day) => day.keptTk));
  const shown = days[picked];
  return (
    <div className="week">
      <div className="bars" role="group" aria-label="Cash you kept each day">
        {days.map((day, i) => (
          <button
            key={day.from}
            type="button"
            aria-pressed={i === picked}
            aria-label={`${day.label} ${day.date}: ${formatTk(day.keptTk)}`}
            onClick={() => setPicked(i)}
          >
            <span
              className={day.keptTk > 0 ? 'bar' : 'bar none'}
              style={
                {
                  '--part': most > 0 ? Math.max(0, day.keptTk) / most : 0,
                } as CSSProperties
              }
            />
            {day.label}
          </button>
        ))}
      </div>
      <p role="status">
        {picked === TODAY ? 'Today' : `${shown.label}, ${shown.date}`} ·{' '}
        <strong>{formatTk(shown.keptTk)}</strong> · {shown.rides} cash{' '}
        {shown.rides === 1 ? 'ride' : 'rides'}
      </p>
    </div>
  );
}
