import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { MapShape } from '../zones';
import { ZoneMap } from './zone-map';

/** The map above a list: everything that is listed, or the one row that was asked for. */
export function useListMap(shapes: MapShape[]) {
  const [shownId, setShownId] = useState<MapShape['id'] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // A row that has left the list (another page, removed) is not looked for any more.
  const shown = useMemo(() => shapes.filter(({ id }) => id === shownId), [shapes, shownId]);
  const map = (
    <div ref={box} className="relative mb-6 overflow-hidden rounded-2xl border border-line shadow-card">
      <ZoneMap shapes={shown.length > 0 ? shown : shapes} className="h-64 sm:h-88" />
      {shown.length > 0 && (
        <Button variant="secondary" size="sm" className="absolute top-3 right-3" onClick={() => setShownId(null)}>
          Show all
        </Button>
      )}
    </div>
  );
  const show = (id: MapShape['id']) => {
    setShownId(id);
    // In the middle: an open SOS stays at the top of the screen and would cover the map.
    box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  return [map, show] as const;
}
