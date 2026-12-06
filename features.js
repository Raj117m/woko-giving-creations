// ONE list of what WOKO contains. The app's menu AND the "What's inside" page
// are both built from this file, so adding or removing a feature here updates both.
// Rule: every bullet is 3-7 words (checked by test/engine.test.mjs).

export const FEATURES = {
  product: 'WOKO',
  full: 'Working Capital Optimizer',
  client: 'Giving Creations',
  updated: '6 Dec 2026',
  oneLine: 'Never too little stock, never too much.',
  intro: 'WOKO watches 80 handcrafted products from 8 artisan suppliers. It orders the right amount at the right time, stops products that lose money, and shows the owner exactly where money leaks and how to fix it.',
  steps: [
    { title: 'Reads every sale', text: 'Sales flow in from the shop system on their own. Nobody scans or types.' },
    { title: 'Plans each product', text: 'Forecasts demand until the next delivery, with festivals and seasons, and sets a safety line and an aim.' },
    { title: 'One order per supplier', text: 'Groups products into one WhatsApp order per supplier: weekly, every two weeks or monthly.' },
    { title: 'Learns and fixes leaks', text: 'Learns real delivery times, stops money-losers and shows the owner the few steps that are left.' },
  ],
  eqi: {
    line: 'EQI is one score out of 100 for how healthy the stock is. At 85 or more the shop is in the EQI state.',
    parts: [
      { label: 'Products in balance', of: 50, text: 'Each kept product sits between its safety line and its aim.' },
      { label: 'Cash not stuck', of: 30, text: 'Little money tied up in stock that does not sell.' },
      { label: 'No sell-outs', of: 20, text: 'Nothing WOKO keeps is at zero.' },
    ],
  },
  screens: [
    {
      id: 'home', label: 'Home', icon: 'home', nav: true,
      bullets: [
        'Cash on the shelves, in rupees',
        'Money leaking each month, upfront',
        'Next seven days of orders',
        'Play four weeks of autopilot',
      ],
    },
    {
      id: 'eqi', label: 'EQI', icon: 'target', nav: true,
      bullets: [
        'EQI score pinned on every screen',
        'Shows what WOKO keeps out',
        'One dot per product, live',
        'Tasks show the points they add',
        'Badges and streaks for steady stock',
      ],
    },
    {
      id: 'money', label: 'Money', icon: 'rupee', nav: true,
      bullets: [
        'Every money leak, with the sum',
        'Loss per sale, line by line',
        'One clear fix per leak',
        'Profit after the fix, per month',
        'Hamper maker clears stuck stock',
        'Festival order-by dates',
      ],
    },
    {
      id: 'products', label: 'Products', icon: 'box', nav: true,
      bullets: [
        'All 80 products, one screen',
        'Stock bar against the aim',
        'Days of stock left, live',
        'Tap any product to see why',
      ],
    },
    {
      id: 'orders', label: 'Orders', icon: 'truck', nav: true,
      bullets: [
        'One grouped order per supplier',
        'Meets minimums, unlocks bulk discounts',
        'Skips tiny orders, brings urgent forward',
        'Ready WhatsApp message, one tap',
      ],
    },
    {
      id: 'suppliers', label: 'Suppliers', icon: 'users', nav: true,
      bullets: [
        'Owner sets each delivery time',
        'Learns real times from deliveries',
        'Artisan monthly capacity respected',
        'Scorecard: on time, delays, returns',
      ],
    },
    {
      id: 'settings', label: 'Settings', icon: 'gear', nav: false,
      bullets: [
        'Autopilot on by default',
        'Weekly cash cap, one number',
        'Holds only crazy order spikes',
      ],
    },
  ],
  sections: [
    {
      title: 'Security (this demo)',
      bullets: [
        'Strict content security policy',
        'Trusted Types block script injection',
        'No outside scripts or trackers',
        'Text-only rendering, no HTML injection',
        'Refuses to run inside frames',
        'Fake demo data, no client data',
      ],
    },
    {
      title: 'Security (real version)',
      bullets: [
        'Read-only key to his system',
        'Owner login with two-step code',
        'Data encrypted at rest and transit',
        'Audit log of every order',
        'Daily backups, restore tested monthly',
      ],
    },
    {
      title: 'Speed (no lag)',
      bullets: [
        'No framework, tiny plain JavaScript',
        'Works offline after first visit',
        'Screen updates batched per frame',
        'Animations use smooth GPU transforms',
        'Respects reduced-motion phone setting',
      ],
    },
    {
      title: 'Design and motion',
      bullets: [
        'Phone: one column, bottom tabs',
        'Laptop: sidebar, tables, side panel',
        'Screens glide in, cards settle softly',
        'Numbers count up, bars grow',
      ],
    },
    {
      title: 'Demo now, real version later',
      bullets: [
        'Demo runs on realistic fake data',
        'Real link once software is known',
        'Learning sharpens with his history',
      ],
    },
  ],
};
