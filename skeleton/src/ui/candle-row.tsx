// Keeps the blown-out count between 0 and the budget.
export function boundBlownOut(used: number, budget: number): number {
  return Math.min(Math.max(used, 0), Math.max(budget, 0));
}

export interface CandleRowProps {
  budget: number;
  used: number;
}

export function CandleRow({ budget, used }: CandleRowProps) {
  const total = Math.max(budget, 0);
  const out = boundBlownOut(used, budget);
  const lit = total - out;
  return (
    <div className="hh-candles" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={i < lit ? "hh-candle hh-candle--lit" : "hh-candle hh-candle--out"}
        />
      ))}
    </div>
  );
}
