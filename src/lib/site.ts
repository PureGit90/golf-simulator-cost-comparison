// Per-site settings for the golf simulator cost comparison.
export const SITE_NAME = 'Golf Simulator Cost Compared';
export const TAGLINE = 'What a golf simulator really costs, package by package.';
export const SITE_DESCRIPTION =
  'Golf simulator packages from four retailers, priced ready to play with the projector counted, plus the software you pay every year.';

// Nothing is crawlable until GATE approval. /publish-directory sets PUBLIC_NOINDEX=false on production only.
export const NOINDEX = import.meta.env.PUBLIC_NOINDEX !== 'false';

export const CONTACT_EMAIL: string | null = null;
export const OPERATOR_NAME = 'PALM ICON LLC';
export const OPERATOR_PLACE = 'Miami, Florida';

export const DATA_DATE = '2026-11-23';
export const DATA_DATE_LABEL = 'November 23, 2026';

export const NAV: { href: string; label: string }[] = [
  { href: '/all/', label: 'All packages' },
  { href: '/golf-simulator-software-costs/', label: 'Software costs' },
  { href: '/how-we-compare/', label: 'Method' },
];

export const CATEGORIES: { slug: string; name: string; short: string; intro: string; seoTitle: string }[] = [
  {
    slug: 'under-5000',
    name: 'Under $5,000',
    short: 'Under $5,000',
    intro: 'Launch monitors with a full package, projector included, under $5,000. The yearly software decides which is cheapest to own.',
    seoTitle: 'Golf Simulator Packages Under $5,000 Compared',
  },
  {
    slug: '5000-to-10000',
    name: '$5,000 to $10,000',
    short: '$5,000 to $10,000',
    intro: 'Camera and radar units from $5,000 to $10,000 ready to play, where retailer price gaps run to $2,000 for the same monitor.',
    seoTitle: 'Golf Simulator Packages $5,000 to $10,000',
  },
  {
    slug: 'over-10000',
    name: 'Over $10,000',
    short: 'Over $10,000',
    intro: 'Premium launch monitors over $10,000, where software can cost $700 to $1,100 a year on top.',
    seoTitle: 'Premium Golf Simulator Packages Over $10,000',
  },
];

export const CONFIDENCE: Record<string, { label: string; note: string; tone: string }> = {
  vendor: { label: 'Retailer-published prices', note: "Taken from each retailer's own package page.", tone: 'primary' },
  'third-party': { label: 'Third-party reported', note: 'Not confirmed on the retailer page.', tone: 'signal' },
  quote: { label: 'Quote only', note: 'No published price.', tone: 'neutral' },
};

// Shop Indoor Golf's cheapest projector add-on, read on its SkyTrak ST MAX and Garmin R50 package pages.
export const SIG_PROJECTOR = 500;
// Years of software counted in the five-year total, at each plan's list price.
export const YEARS = 5;

// The same launch monitor at four retailers, ready to play. Each row is read on that retailer's own page.
export const HERO_PANEL: {
  title: string;
  subtitle?: string;
  rows: { label: string; value: string; kind?: 'sub' | 'total' }[];
  source: { label: string; href: string };
} | null = {
  title: 'One launch monitor, four prices',
  subtitle: 'Uneekor EYE MINI Lite, full package, ready to play',
  rows: [
    { label: 'PlayBetter (projector included)', value: '$4,694' },
    { label: 'Shop Indoor Golf ($4,300 + $500 projector)', value: '$4,800' },
    { label: 'Rain or Shine Golf (retractable, projector included)', value: '$5,040' },
    { label: 'Total Golf Simulators (projector included)', value: '$5,500' },
    { label: 'Gap for the same monitor', value: '$806', kind: 'total' },
  ],
  source: { label: "Retailers' own package pages", href: '/listings/uneekor-eye-mini-lite/' },
};

export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
export const categoryByName = (name: string) => CATEGORIES.find((c) => c.name === name);

// Affiliate tracking parameters added to every package link at that retailer (deep links to the product page).
// Shop Indoor Golf runs on Affiliatly, which tracks ?aff=<id> on any store page; approved 2026-12-07.
export const AFFILIATE_PARAMS: Record<string, Record<string, string>> = {
  'Shop Indoor Golf': { aff: '939' },
};
