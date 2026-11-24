import { defineCollection, z } from 'astro:content';

// One retailer package for this launch monitor, read on the retailer's own page.
// projector: true = included at the listed price, false = not included, null = not checked for that line.
// readyPrice = price plus the retailer's cheapest projector when none is included; null when not checked.
const pkg = z.object({
  retailer: z.string().min(1),
  name: z.string().min(1),
  price: z.number().positive(),
  url: z.string().url(),
  projector: z.boolean().nullable(),
  readyPrice: z.number().positive().nullable(),
  softwareIncluded: z.string().nullable(),
  note: z.string().nullable(),
  line: z.string().min(1),
});

const plan = z.object({ name: z.string().min(1), perYear: z.number().min(0) });
const route = z.object({ label: z.string().min(1), perYear: z.number().min(0) });

const listings = defineCollection({
  type: 'data',
  schema: z.object({
    name: z.string().min(1),
    directoryType: z.enum(['software-tool', 'local-business', 'product']),
    brand: z.string().min(1),
    technology: z.string().min(1),
    summary: z.string().min(1),
    // A concrete comparative judgment the top-ranking pages do not already have (guardrail 2).
    differentiator: z.string().min(1),
    // The brand's own page. Package links go to each retailer.
    url: z.string().url(),
    // Tracked links per retailer, set once a program approves us. Keyed by retailer name.
    affiliateUrls: z.record(z.string().url()).default({}),
    category: z.string().min(1),
    pricingConfidence: z.enum(['vendor', 'third-party', 'quote']).default('vendor'),
    packages: z.array(pkg).min(1),
    software: z.object({
      plans: z.array(plan),
      // Cheapest priced way to play courses on this monitor. null = not computed.
      courses: route.nullable(),
      // Yearly cost to run GSPro, including any brand plan GSPro needs. null = GSPro does not list it.
      gspro: route.nullable(),
      note: z.string().min(1),
    }),
    bestFor: z.string().optional(),
    skipIf: z.string().optional(),
    watchOut: z.array(z.string()).default([]),
    lastChecked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sources: z.array(z.string().url()).min(1),
  }),
});

export const collections = { listings };
