// ONE list of what WOKO contains. The app's menu AND the "What's inside" page
// are both built from this file, so adding or removing a feature here updates both.
// Rule: every bullet is 3-7 words (checked by test/engine.test.mjs).

export const FEATURES = {
  product: 'WOKO',
  full: 'Working Capital Optimizer',
  client: 'Giving Creations',
  updated: '5 Dec 2026',
  oneLine: 'Never too little stock, never too much.',
  screens: [
    {
      id: 'home', label: 'Home', icon: 'home', nav: true,
      bullets: [
        'Cash stuck in stock, in rupees',
        'Dead and slow stock value upfront',
        'Alerts before anything runs out',
        'Play four weeks of autopilot',
        'Missed sales chart falling weekly',
      ],
    },
    {
      id: 'eqi', label: 'EQI', icon: 'target', nav: true,
      bullets: [
        'EQI score pinned on every screen',
        'Score 85 means EQI state',
        'Balance, cash and sell-outs scored',
        'One dot per product, live',
        'Shows what WOKO keeps out',
        'Asks you, shows points per task',
        'Badges and streaks for steady stock',
      ],
    },
    {
      id: 'products', label: 'Products', icon: 'box', nav: true,
      bullets: [
        'All 80 products, one screen',
        'Progress bar: stock versus target',
        'Minimum level per product, editable',
        'Days of stock left, live',
        'Star, steady, slow, dead, loser groups',
        'Tap any product: see why',
        'Sortable table on laptop screens',
      ],
    },
    {
      id: 'orders', label: 'Orders', icon: 'truck', nav: true,
      bullets: [
        'One grouped order per supplier',
        'Weekly, fortnightly or monthly cycles',
        'Meets each supplier minimum order',
        'Tops up to unlock bulk discounts',
        'Skips tiny orders when nothing urgent',
        'Brings run forward before sell-outs',
        'Ready WhatsApp message, one tap',
        'Phone call script for suppliers',
        'Pipeline board: next, send, arriving',
      ],
    },
    {
      id: 'suppliers', label: 'Suppliers', icon: 'users', nav: true,
      bullets: [
        'Owner sets each delivery time',
        'Learns real times from deliveries',
        'Lock any number to override',
        'Artisan monthly capacity respected',
        'Scorecard: on-time, delays, returns',
      ],
    },
    {
      id: 'ideas', label: 'Ideas', icon: 'bulb', nav: true,
      bullets: [
        'Festival pre-buy planner with deadlines',
        'Hamper maker clears stuck stock',
        'Pairs slow items with best sellers',
        'Shows cash freed per hamper',
      ],
    },
    {
      id: 'settings', label: 'Settings', icon: 'gear', nav: false,
      bullets: [
        'Autopilot on by default',
        'Tiny guard rails, owner sets',
        'Weekly cash cap, one number',
        'Holds only crazy order spikes',
        'One off switch stops everything',
      ],
    },
  ],
  sections: [
    {
      title: 'How the smart ordering works',
      bullets: [
        'Reads sales from his existing system',
        'Learns season patterns per product',
        'Forecasts demand until next delivery',
        'Losing products are never reordered',
        'Profitable stars get extra cover',
        'Slow products get thinner stock',
        'Runs alone, no daily checking',
        'Steers every product toward EQI',
      ],
    },
    {
      title: 'Security layers (this demo)',
      bullets: [
        'Strict content security policy enforced',
        'Trusted Types block script injection',
        'No outside scripts, fonts or trackers',
        'Page makes zero calls elsewhere',
        'Text-only rendering, no HTML injection',
        'Refuses to run inside frames',
        'No referrer leaks to other sites',
        'Hidden from search engines (noindex)',
        'HTTPS only on GitHub Pages',
        'Fake demo data, no client data',
      ],
    },
    {
      title: 'Security layers (real version)',
      bullets: [
        'Read-only key to his system',
        'Owner login with two-step code',
        'Data encrypted at rest and transit',
        'Audit log of every order',
        'Daily backups, restore tested monthly',
        'Secrets never stored in code',
        'Security headers set on server',
      ],
    },
    {
      title: 'Design and motion',
      bullets: [
        'Phone: one column, bottom tabs',
        'Laptop: sidebar, tables, side panel',
        'Details slide in, never lose place',
        'Screens glide gently when switching',
        'Numbers count up, bars grow',
        'EQI ring fills, points float up',
        'Calm motion, off when phone asks',
      ],
    },
    {
      title: 'Speed layers (no lag)',
      bullets: [
        'No framework, tiny plain JavaScript',
        'Everything loads from one place',
        'Works offline after first visit',
        'Screen updates batched per frame',
        'Long lists draw only when visible',
        'Animations use smooth GPU transforms',
        'Respects reduced-motion phone setting',
      ],
    },
    {
      title: 'Demo now, real version later',
      bullets: [
        'Demo runs on realistic fake data',
        'Real link once software is known',
        'WhatsApp sending stays one tap',
        'Learning sharpens with his history',
      ],
    },
  ],
};
