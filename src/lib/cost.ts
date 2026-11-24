import { YEARS } from './site';

export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const usdExact = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

type Pkg = { readyPrice: number | null; retailer: string; price: number };
type Sw = { courses: { perYear: number; label: string } | null; gspro: { perYear: number; label: string } | null };

export function cheapest<T extends Pkg>(packages: T[]): T | null {
  return packages.filter((p) => p.readyPrice != null).sort((a, b) => a.readyPrice! - b.readyPrice!)[0] ?? null;
}

// Gap between retailers for the same monitor: each retailer's cheapest ready-to-play package, highest minus
// lowest. null when only one retailer has a priced package (tiers from one retailer are not a price gap).
export function spread(packages: Pkg[]): number | null {
  const best = new Map<string, number>();
  for (const p of packages) {
    if (p.readyPrice == null) continue;
    best.set(p.retailer, Math.min(best.get(p.retailer) ?? Infinity, p.readyPrice));
  }
  const v = [...best.values()];
  return v.length > 1 ? Math.max(...v) - Math.min(...v) : null;
}

// Cheapest ready-to-play package plus YEARS of the cheapest priced course-play route at list price.
// Included first years are not subtracted, so the figure errs high, never low.
// The cheaper of the brand's own course-play plan and the all-in GSPro route.
export function cheapestPlay(sw: Sw): { perYear: number; label: string } | null {
  const routes = [sw.courses, sw.gspro].filter((r): r is { perYear: number; label: string } => r != null);
  return routes.sort((a, b) => a.perYear - b.perYear)[0] ?? null;
}

export function fiveYear(packages: Pkg[], sw: Sw): number | null {
  const c = cheapest(packages);
  const play = cheapestPlay(sw);
  if (!c || !play) return null;
  return c.readyPrice! + YEARS * play.perYear;
}

export const perYear = (n: number) => (n === 0 ? '$0' : `${usdExact(n)} a year`);
