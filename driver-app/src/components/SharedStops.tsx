import { areaWords } from '@/lib/places';
import { formatTk, mapLink, riderName, type Stop } from '@/lib/rides';

/** Every stop of a shared ride in the order to drive them, and what its riders pay together. */
export function SharedStops({
  stops,
  totalTk,
}: {
  stops: Stop[];
  totalTk: number;
}) {
  return (
    <div className="shared">
      <ol className="trip-stops" aria-label="Next stops">
        {stops.map((stop) => (
          <StopRow key={`${stop.kind}-${stop.passenger.id}`} stop={stop} />
        ))}
      </ol>
      <p className="row total">
        <span>Total for this ride</span>
        <strong>{formatTk(totalTk)}</strong>
      </p>
    </div>
  );
}

function StopRow({ stop: { kind, passenger, point } }: { stop: Stop }) {
  const place = kind === 'pickup' ? passenger.origin : passenger.destination;
  const doing = `${kind === 'pickup' ? 'Pick up' : 'Drop off'} ${riderName(passenger)}`;
  return (
    <li>
      <div className="doc-text">
        <strong>{doing}</strong>
        <span>{place ?? areaWords(point) ?? 'See the map'}</span>
      </div>
      <a
        href={mapLink(point)}
        target="_blank"
        rel="noreferrer"
        aria-label={`Map: ${doing}`}
      >
        Map
      </a>
    </li>
  );
}
