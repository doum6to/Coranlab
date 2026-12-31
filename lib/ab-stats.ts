/** Chance that B is really above A, from 0 to 1, given each side's average and its variance (normal approximation). */
export function chanceBAbove(a: { mean: number; variance: number }, b: { mean: number; variance: number }): number {
  const z = (b.mean - a.mean) / Math.sqrt(a.variance + b.variance || 1);
  // Zelen and Severo's approximation of the normal distribution.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - tail : tail;
}

/** Share of `base` people who did something `n` times over. */
export const rateStat = (n: number, base: number) => { const p = base > 0 ? n / base : 0; return { mean: p, variance: base > 0 ? (p * (1 - p)) / base : 1 }; };
/** Revenue per person, for sales of about the same amount. */
export const revenueStat = (sales: number, revenue: number, base: number) => { const r = rateStat(sales, base); const basket = sales > 0 ? revenue / sales : 0; return { mean: r.mean * basket, variance: r.variance * basket * basket }; };
