import type { CSSProperties } from 'react';

export interface Bar {
  label: string;
  /** What a screen reader says for the bar. */
  words: string;
  amount: number;
}

/** A row of bars that share one scale. A tap picks a bar: the page then says more about it. */
export function Bars({
  legend,
  bars,
  picked,
  onPick,
}: {
  legend: string;
  bars: Bar[];
  picked: number;
  onPick: (index: number) => void;
}) {
  const most = Math.max(...bars.map((bar) => bar.amount));
  return (
    <div
      className="bars"
      role="group"
      aria-label={legend}
      style={{ '--count': bars.length } as CSSProperties}
    >
      {bars.map((bar, i) => (
        <button
          key={bar.label}
          type="button"
          aria-pressed={i === picked}
          aria-label={bar.words}
          onClick={() => onPick(i)}
        >
          <span
            className={bar.amount > 0 ? 'bar' : 'bar none'}
            style={
              {
                '--part': most > 0 ? Math.max(0, bar.amount) / most : 0,
              } as CSSProperties
            }
          />
          {bar.label}
        </button>
      ))}
    </div>
  );
}
