# WOKO · Working Capital Optimizer

Smart, near-autonomous inventory for **Giving Creations** (handcrafted gifts from artisan suppliers).
Never too little stock, never too much.

[![Open the demo](https://img.shields.io/badge/Open_the_demo-FD6D03?style=for-the-badge)](https://raj117m.github.io/woko-giving-creations/)
[![What's inside](https://img.shields.io/badge/What's_inside-1C1A17?style=for-the-badge)](https://raj117m.github.io/woko-giving-creations/about.html)

**What's inside** is a one-page list of every key part, security layer and speed layer.
It is built from `features.js`, the same list the app's menu uses, so editing that one file updates both.

## What it does
- Reads products, stock and sales from the shop's existing system (demo: fake data).
- One grouped order per supplier, on that supplier's own cycle (weekly, every 2 weeks, monthly).
- Meets minimum order values, tops up to bulk-discount tiers, respects artisan capacity, skips tiny orders.
- Learns real delivery times from each delivery; the owner can edit or lock them.
- Never reorders products that lose money or dead stock; stars get extra cover.
- Ready WhatsApp message and call script for every order (suppliers take orders by hand).
- Extras: cash-in-stock meter, hamper maker, festival pre-buy planner, supplier scorecard.

## Run locally
Any static server, e.g. `python -m http.server 8792`, then open http://localhost:8792.
Tests: `node test/engine.test.mjs`.

All products, suppliers and numbers in this demo are made up.
