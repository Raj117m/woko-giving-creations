// WOKO engine: the brain. Pure logic, no screen code, no network calls.
// Fake demo data, forecasting, product groups, grouped supplier order runs,
// learning of real delivery times, and the day-by-day autopilot simulation.

export const VERSION = 4;
export const DAY = 86400000;
export const START = Date.UTC(2026, 11, 5); // Sat 5 Dec 2026
const HIST_WEEKS = 26;

// ---------- small maths helpers ----------
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normal(r, mean, sd) {
  const u = Math.max(r(), 1e-9), v = r();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function poisson(r, mean) {
  if (mean <= 0) return 0;
  if (mean > 30) return Math.max(0, Math.round(normal(r, mean, Math.sqrt(mean))));
  const L = Math.exp(-mean);
  let k = 0, p = 1;
  do { k++; p *= r(); } while (p > L);
  return k - 1;
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------- seasons (month multipliers per product tag) ----------
const TAG_SEASON = {
  festive:   [0.8, 0.8, 0.9, 0.8, 0.7, 0.7, 0.8, 1.0, 1.1, 2.2, 2.6, 1.3],
  corporate: [1.2, 0.8, 0.9, 0.8, 0.7, 0.7, 0.8, 0.9, 1.0, 1.5, 1.6, 1.7],
  wedding:   [1.4, 1.4, 1.0, 0.8, 0.9, 0.8, 0.7, 0.8, 0.9, 1.0, 1.4, 1.5],
  home:      [1.0, 1.0, 1.0, 1.0, 1.0, 0.9, 0.9, 1.0, 1.0, 1.2, 1.3, 1.2],
  kids:      [0.9, 0.9, 1.0, 1.1, 1.3, 1.1, 0.9, 0.9, 1.0, 1.2, 1.3, 1.4],
  gift:      [1.1, 1.4, 1.0, 0.9, 0.9, 0.9, 0.9, 1.3, 1.0, 1.3, 1.5, 1.6],
};
export function seasonFactor(tags, t) {
  const m = new Date(t).getUTCMonth();
  let f = 0;
  for (const tag of tags) f = Math.max(f, (TAG_SEASON[tag] || [])[m] || 0);
  return f || 1;
}

// ---------- fake suppliers and catalogue (no real client data) ----------
// id, name, craft, promised days, order cycle days, order weekday (0 Sun),
// minimum order Rs, [bulk tier Rs, discount %], capacity units/month,
// hidden true lead mean, sd, quality return rate, past deliveries known
const SUPPLIER_SEED = [
  ['S1', 'Kutch Kala Collective', 'Embroidery', 14, 14, 1, 15000, [40000, 5], 700, 16, 3, 0.02, 6],
  ['S2', 'Bastar Dhokra Group', 'Brass & dhokra', 21, 30, 2, 25000, [60000, 6], 420, 24, 4, 0.03, 5],
  ['S3', 'Channapatna Toy Makers', 'Wooden toys', 10, 14, 3, 12000, [30000, 5], 800, 9, 2, 0.01, 7],
  ['S4', 'Khurja Pottery Unit', 'Pottery & terracotta', 12, 7, 4, 10000, [25000, 4], 900, 13, 2, 0.05, 8],
  ['S5', 'Assam Bamboo Weavers', 'Bamboo & cane', 18, 30, 1, 15000, [35000, 5], 480, 22, 5, 0.02, 4],
  ['S6', 'Bagru Block Print Co-op', 'Block-print textiles', 9, 7, 5, 12000, [30000, 5], 1000, 9, 1, 0.02, 9],
  ['S7', "Madhubani Women's Circle", 'Painted art', 15, 14, 2, 10000, [25000, 5], 600, 15, 3, 0.01, 6],
  ['S8', 'Sundarbans Candle & Paper', 'Candles & paper', 7, 7, 3, 8000, [20000, 4], 1200, 8, 2, 0.03, 1],
];
const CATALOG = {
  S1: [['Mirror-work cushion cover', 320, 'home gift'], ['Embroidered tote bag', 280, 'gift'], ['Kutchi wall hanging', 650, 'home festive'], ['Embroidered coaster set', 220, 'corporate gift'], ['Mirror-work potli bag', 180, 'wedding gift'], ['Embroidered table runner', 540, 'home festive'], ['Bandhani stole', 720, 'wedding gift'], ['Kutchi keychain set', 90, 'corporate'], ['Embroidered spectacle case', 150, 'gift'], ['Mirror-work bookmark set', 70, 'corporate']],
  S2: [['Dhokra elephant', 950, 'home corporate'], ['Dhokra tribal figurine', 780, 'home gift'], ['Brass diya small', 160, 'festive'], ['Brass diya large', 420, 'festive wedding'], ['Dhokra horse pair', 1250, 'corporate wedding'], ['Brass urli bowl', 1450, 'festive wedding'], ['Dhokra Ganesha', 880, 'festive gift'], ['Brass bell hanging', 520, 'festive home'], ['Dhokra candle stand', 690, 'festive'], ['Brass incense holder', 240, 'home gift']],
  S3: [['Channapatna spinning top', 60, 'kids'], ['Stacking rings toy', 240, 'kids'], ['Wooden rattle', 130, 'kids'], ['Pull-along duck', 310, 'kids'], ['Lacquer bangle box', 360, 'wedding gift'], ['Wooden kitchen set', 890, 'kids'], ['Mini rocking horse', 1100, 'kids'], ['Abacus counting toy', 420, 'kids'], ['Wooden yo-yo pair', 80, 'kids'], ['Lacquer pen stand', 190, 'corporate']],
  S4: [['Blue pottery mug', 210, 'corporate gift'], ['Ceramic planter small', 160, 'home'], ['Ceramic planter large', 480, 'home'], ['Glazed serving bowl', 340, 'home wedding'], ['Terracotta diya set (12)', 120, 'festive'], ['Terracotta lantern', 260, 'festive'], ['Ceramic tea set', 1150, 'wedding gift'], ['Hand-painted plate', 390, 'home'], ['Clay water bottle', 230, 'home'], ['Terracotta wind chime', 180, 'home']],
  S5: [['Bamboo pen stand', 140, 'corporate'], ['Cane fruit basket', 380, 'home'], ['Bamboo desk organiser', 460, 'corporate'], ['Bamboo lamp shade', 820, 'home'], ['Cane storage box', 540, 'home'], ['Bamboo coaster set', 170, 'corporate'], ['Bamboo bottle', 390, 'corporate gift'], ['Cane serving tray', 480, 'home wedding'], ['Bamboo photo frame', 210, 'gift'], ['Bamboo wind chime', 260, 'home']],
  S6: [['Block-print dupatta', 420, 'wedding gift'], ['Block-print table cover', 560, 'home'], ['Block-print napkin set', 290, 'home'], ['Block-print apron', 240, 'home'], ['Block-print cushion cover', 210, 'home gift'], ['Kantha quilted throw', 1350, 'home wedding'], ['Block-print tote', 190, 'gift'], ['Block-print bedsheet', 980, 'home wedding'], ['Block-print scarf', 330, 'gift'], ['Fabric gift pouch set', 150, 'festive corporate']],
  S7: [['Madhubani painting A4', 650, 'home gift'], ['Madhubani painting A3', 1200, 'home corporate'], ['Madhubani bookmark set', 90, 'corporate'], ['Madhubani coaster set', 240, 'corporate gift'], ['Painted wooden tray', 560, 'home festive'], ['Madhubani greeting cards (10)', 180, 'festive gift'], ['Madhubani wall plate', 420, 'home'], ['Painted keychain set', 110, 'gift'], ['Madhubani notebook', 160, 'corporate'], ['Painted jewellery box', 520, 'wedding gift']],
  S8: [['Soy candle jar', 190, 'gift festive'], ['Beeswax diya candles', 140, 'festive'], ['Scented candle trio', 340, 'gift festive'], ['Handmade paper journal', 210, 'corporate'], ['Handmade paper gift bags (10)', 160, 'festive corporate'], ['Seed paper cards (10)', 120, 'corporate'], ['Gift wrap sheets (5)', 90, 'festive'], ['Floating candle set', 150, 'festive wedding'], ['Candle gift box', 480, 'corporate festive'], ['Handmade paper envelope set', 80, 'corporate']],
};
const LOSERS = {
  'Mini rocking horse': { priceX: 1.45, shipPct: 0.27, why: 'Bulky to ship: courier eats the margin' },
  'Bamboo lamp shade': { priceX: 1.45, ret: 0.22, why: 'About 1 in 5 comes back broken' },
  'Ceramic tea set': { priceX: 1.4, ret: 0.18, why: 'Breakage returns wipe out the profit' },
  'Dhokra horse pair': { priceX: 1.12, why: 'Priced below its real cost' },
  'Kantha quilted throw': { priceX: 1.35, disc: 0.25, why: 'Always sold at a heavy discount' },
};
const DEAD = ['Madhubani painting A3', 'Brass urli bowl', 'Cane storage box', 'Block-print bedsheet'];
const SLOW = ['Abacus counting toy', 'Hand-painted plate', 'Bamboo wind chime', 'Lacquer bangle box'];
const LOW = ['Terracotta diya set (12)', 'Soy candle jar', 'Blue pottery mug', 'Block-print tote', 'Madhubani greeting cards (10)', 'Embroidered coaster set', 'Channapatna spinning top', 'Fabric gift pouch set'];

export function createState(seed = 20261205) {
  const r = rng(seed);
  const suppliers = SUPPLIER_SEED.map(([id, name, craft, promised, cycle, day, mov, tier, capacity, mean, sd, quality, known]) => ({
    id, name, craft, promised, cycle, day, mov, tier: { at: tier[0], pct: tier[1] }, capacity,
    quality, lock: false, lastRun: null, truth: { mean, sd },
    deliveries: Array.from({ length: known }, () => Math.max(3, Math.round(normal(r, mean, sd)))),
  }));
  const products = [];
  let n = 1;
  for (const s of suppliers) {
    for (const [name, cost, tagStr] of CATALOG[s.id]) {
      const L = LOSERS[name] || {};
      const priceX = L.priceX || 1.7 + r() * 0.9;
      let base = clamp((0.5 + r() * 1.8) * Math.sqrt(250 / (cost + 50)), 0.08, 4);
      if (DEAD.includes(name)) base = 0.03;
      if (SLOW.includes(name)) base *= 0.25;
      products.push({
        id: 'P' + String(n++).padStart(2, '0'), name, sup: s.id, tags: tagStr.split(' '),
        cost, price: Math.round((cost * priceX) / 10) * 10 - 1,
        disc: L.disc ?? 0.05, shipPct: L.shipPct ?? 0.06, ret: L.ret ?? s.quality, lossWhy: L.why || null,
        base, stock: 0, onOrder: 0, min: 1, since: DEAD.includes(name) ? 60 + Math.floor(r() * 50) : Math.floor(r() * 4),
        hist: [], week: 0,
      });
    }
  }
  const state = {
    v: VERSION, seed, now: START, histEnd: START, dayIndex: 0, rev: 0,
    settings: { autopilot: true, weekCap: 500000, spikeX: 3 },
    suppliers, products, pos: [], log: [], poSeq: 100,
    tally: { revenue: 0, profit: 0, lost: 0, autoSent: 0, days: 0, saved: 0 },
    weeks: [], wk: { revenue: 0, lost: 0 },
  };
  // 26 weeks of fake sales history
  for (const p of products) {
    for (let i = 0; i < HIST_WEEKS; i++) {
      const mid = START - (HIST_WEEKS - 1 - i) * 7 * DAY - 3.5 * DAY;
      const dead = DEAD.includes(p.name) && i > HIST_WEEKS - 12;
      p.hist.push(dead ? 0 : poisson(r, p.base * 7 * seasonFactor(p.tags, mid) * (0.8 + r() * 0.4)));
    }
  }
  // starting stock and minimum levels
  const g = classify(state);
  for (const s of suppliers) s.lastRun = START - (2 + Math.floor(r() * (s.cycle - 2))) * DAY;
  for (const p of products) {
    p.min = Math.max(1, Math.ceil(level(state, p) * 5));
    const t = targets(state, p, g[p.id]);
    if (DEAD.includes(p.name)) p.stock = 24 + Math.floor(r() * 16);
    else if (LOW.includes(p.name)) p.stock = Math.max(0, Math.min(p.min, Math.floor(t.rp * 0.45)));
    else if (g[p.id] === 'loser') p.stock = 6 + Math.floor(r() * 10);
    else p.stock = Math.round(Math.max(t.rp * 1.1, t.S * (0.6 + r() * 0.6)));
  }
  // two orders already on the way, to show the pipeline
  for (const sid of ['S2', 'S5']) {
    const s = sup(state, sid);
    const sent = START - 12 * DAY;
    const run = planRun(state, s, sent, { force: true });
    run.status = 'ready';
    sendPO(state, run, sent, Math.round(15 + r() * 5));
    s.lastRun = sent;
    state.pos.push(run);
  }
  state.rev++;
  return state;
}

export const sup = (state, id) => state.suppliers.find((s) => s.id === id);
export const prod = (state, id) => state.products.find((p) => p.id === id);

// ---------- forecasting ----------
function weekMid(state, i) {
  return state.histEnd - (HIST_WEEKS - 1 - i) * 7 * DAY - 3.5 * DAY;
}
/** Daily sales rate with the season taken out (last 8 weeks). */
export function level(state, p, weeks = 8) {
  let units = 0, weight = 0;
  for (let i = HIST_WEEKS - weeks; i < HIST_WEEKS; i++) {
    units += p.hist[i];
    weight += 7 * seasonFactor(p.tags, weekMid(state, i));
  }
  return weight ? units / weight : 0;
}
export function sdDaily(state, p) {
  const xs = [];
  for (let i = HIST_WEEKS - 8; i < HIST_WEEKS; i++) xs.push(p.hist[i] / seasonFactor(p.tags, weekMid(state, i)));
  const m = sum(xs) / xs.length;
  return Math.sqrt(sum(xs.map((x) => (x - m) ** 2)) / xs.length) / Math.sqrt(7);
}
/** Expected units sold from time t over the next `days` days. */
export function demand(state, p, t, days, lv = level(state, p)) {
  let d = 0;
  for (let k = 0; k < days; k++) d += lv * seasonFactor(p.tags, t + k * DAY);
  return d;
}
export function forecastWeeks(state, p, weeks = 6) {
  const lv = level(state, p);
  return Array.from({ length: weeks }, (_, k) => demand(state, p, state.now + k * 7 * DAY, 7, lv));
}

// ---------- money per product ----------
export function unitProfit(p) {
  return Math.round(p.price * (1 - p.disc) - p.cost - p.price * p.shipPct - p.price * p.ret);
}

// ---------- groups: star / steady / slow / dead / loser ----------
let cache = { key: null, val: null };
export function classify(state) {
  const key = state.now + '|' + state.rev + '|' + state.products.length;
  if (cache.key === key && cache.state === state) return cache.val;
  const vel = state.products.map((p) => level(state, p)).sort((a, b) => a - b);
  const median = vel[Math.floor(vel.length / 2)];
  const low = vel[Math.floor(vel.length * 0.2)];
  const out = {};
  for (const p of state.products) {
    const up = unitProfit(p), lv = level(state, p);
    if (up <= 0) out[p.id] = 'loser';
    else if (p.since >= 60) out[p.id] = 'dead';
    else if (lv <= low) out[p.id] = 'slow';
    else if (up / p.price >= 0.28 && lv >= median) out[p.id] = 'star';
    else out[p.id] = 'steady';
  }
  cache = { key, val: out, state };
  return out;
}
export const COVER = { star: 1.25, steady: 1, slow: 0.6, dead: 0, loser: 0 };
export const GROUP_TEXT = {
  star: 'Star: profitable and fast, keep more',
  steady: 'Steady: normal stock',
  slow: 'Slow: keep less stock',
  dead: 'Dead stock: no sale in 60+ days, stop and clear',
  loser: 'Loses money: stop ordering, clear stock',
};

// ---------- delivery times: owner's number or learned ----------
export function leadUsed(s) {
  if (s.lock) return { days: s.promised, source: 'your number (locked)' };
  if (s.deliveries.length >= 3) {
    const xs = [...s.deliveries].sort((a, b) => a - b);
    return { days: xs[Math.ceil(0.8 * xs.length) - 1], source: `learned from ${xs.length} deliveries` };
  }
  return { days: s.promised, source: `your number (${s.deliveries.length} of 3 deliveries seen)` };
}

/** Days an order placed at t must cover: delivery time + gap until the next run. */
export function horizon(state, s, t) {
  const lead = leadUsed(s).days;
  const next = nextRunDate({ ...s, lastRun: t }, t + DAY);
  return { lead, gap: Math.round((next - t) / DAY), H: lead + Math.round((next - t) / DAY) };
}
/** How much stock a product should have after an order placed at t. */
export function orderUpTo(state, p, grp, t, H) {
  const lv = level(state, p);
  const cov = COVER[grp] ?? 1;
  const safety = Math.max(1.65 * sdDaily(state, p) * Math.sqrt(H), p.min);
  const need = demand(state, p, t, H, lv);
  // stars carry 25% extra cover; slow items keep a thinner safety buffer
  const S = need + safety * Math.min(1, cov) + (cov > 1 ? need * (cov - 1) * 0.5 : 0);
  return { S: Math.ceil(S), safety: Math.ceil(safety), need, lv };
}

/** Danger line, order-up-to level and days of stock left for one product. */
export function targets(state, p, group) {
  const s = sup(state, p.sup);
  const { lead, gap, H } = horizon(state, s, state.now);
  const o = orderUpTo(state, p, group, state.now, H);
  const rp = Math.ceil(demand(state, p, state.now, lead, o.lv) + o.safety);
  const daily = o.lv * seasonFactor(p.tags, state.now);
  return { lead, cycle: s.cycle, gap, lv: o.lv, daily, safety: o.safety, rp, S: Math.max(o.S, rp), daysLeft: daily > 0 ? p.stock / daily : Infinity };
}

// ---------- order runs: one grouped order per supplier per cycle ----------
export function isRunDay(s, t) {
  return new Date(t).getUTCDay() === s.day && (s.lastRun == null || t - s.lastRun >= (s.cycle - 3) * DAY);
}
export function nextRunDate(s, from) {
  for (let k = 0; k < 70; k++) if (isRunDay(s, from + k * DAY)) return from + k * DAY;
  return from + s.cycle * DAY;
}
/** Would anything from this supplier sell out before the next scheduled run lands? */
export function needsEarly(state, s, t) {
  if (s.earlyUsed) return null; // at most one brought-forward run between normal runs
  if (s.lastRun != null && t - s.lastRun < 3 * DAY) return null;
  const next = nextRunDate(s, t);
  if (next === t) return null;
  const lead = leadUsed(s).days;
  const g = classify(state);
  const gap = Math.round((next - t) / DAY) + lead;
  for (const p of state.products) {
    if (p.sup !== s.id || COVER[g[p.id]] === 0) continue;
    if (p.stock + p.onOrder - demand(state, p, t, gap) < 0) return p;
  }
  return null;
}
function unitsThisMonth(state, s, t) {
  const m = new Date(t).getUTCMonth(), y = new Date(t).getUTCFullYear();
  let u = 0;
  for (const po of state.pos) {
    if (po.sup !== s.id || po.status === 'skip' || po.status === 'held') continue;
    const d = new Date(po.date);
    if (d.getUTCMonth() === m && d.getUTCFullYear() === y) u += sum(po.lines.filter((l) => !l.held).map((l) => l.qty));
  }
  return u;
}
function spentLastWeek(state, t) {
  return sum(state.pos.filter((po) => po.sent != null && t - po.sent < 7 * DAY).map((po) => po.net));
}

export function planRun(state, s, t, opts = {}) {
  const g = classify(state);
  const { H } = horizon(state, s, t);
  const lines = [], notes = [];
  let urgent = false;
  for (const p of state.products) {
    if (p.sup !== s.id) continue;
    const grp = g[p.id];
    if (COVER[grp] === 0) continue;
    const o = orderUpTo(state, p, grp, t, H);
    const pos = p.stock + p.onOrder;
    const qty = o.S - pos;
    const isUrgent = pos - o.need < p.min;
    if (qty <= 0) continue;
    if (qty < Math.max(2, Math.round(0.15 * o.S)) && !isUrgent) continue;
    const longRun = level(state, p, HIST_WEEKS) * H * COVER[grp] + o.safety;
    const { lead } = horizon(state, s, t);
    const critical = p.stock - demand(state, p, t, lead, o.lv) < p.min; // would hit minimum before this order lands
    const line = { pid: p.id, qty, cost: p.cost, urgent: isUrgent, critical, group: grp };
    if (qty > state.settings.spikeX * longRun + 5) line.held = true;
    lines.push(line);
    if (isUrgent) urgent = true;
  }
  const run = { id: 'PO-' + ++state.poSeq, sup: s.id, date: t, lines, notes, total: 0, discount: 0, net: 0, status: 'ready', early: !!opts.early, manual: !!opts.manual };
  const live = () => lines.filter((l) => !l.held);
  const total = () => sum(live().map((l) => l.qty * l.cost));

  // artisan capacity: trim slow, then steady, before stars and urgent lines
  let room = s.capacity - unitsThisMonth(state, s, t);
  let units = sum(live().map((l) => l.qty));
  if (units > room) {
    let over = units - room, moved = 0;
    for (const grp of ['slow', 'steady', 'star']) {
      for (const l of live().filter((x) => x.group === grp && !x.urgent)) {
        const cut = Math.min(l.qty - 1, over);
        l.qty -= cut; over -= cut; moved += cut;
        if (over <= 0) break;
      }
      if (over <= 0) break;
    }
    if (moved) notes.push(`${moved} units moved to the next run (artisan capacity ${s.capacity}/month)`);
    if (over > 0) notes.push(`Capacity full even for urgent items: ask ${s.name} for extra`);
  }
  room = Math.max(0, s.capacity - unitsThisMonth(state, s, t) - sum(live().map((l) => l.qty)));

  const topUp = (gap) => {
    const stars = state.products
      .filter((p) => p.sup === s.id && (g[p.id] === 'star' || g[p.id] === 'steady'))
      .sort((a, b) => (g[a.id] === 'star' ? 0 : 1) - (g[b.id] === 'star' ? 0 : 1) || unitProfit(b) - unitProfit(a));
    let added = 0, guard = 0;
    while (gap > 0 && room > 0 && stars.length && guard++ < 200) {
      for (const p of stars) {
        if (gap <= 0 || room <= 0) break;
        const step = Math.max(1, Math.min(room, Math.ceil(level(state, p) * 7)));
        let l = lines.find((x) => x.pid === p.id && !x.held);
        if (!l) { l = { pid: p.id, qty: 0, cost: p.cost, urgent: false, group: g[p.id], topUp: true }; lines.push(l); }
        l.qty += step; room -= step; gap -= step * p.cost; added += step * p.cost;
      }
    }
    return added;
  };

  if (!opts.force && total() < s.mov) {
    if (!urgent && !opts.manual) {
      run.status = 'skip';
      run.reason = `Only ₹${fmt(total())} needed, below ${s.name}'s ₹${fmt(s.mov)} minimum, and nothing urgent. Waits for the next run.`;
      return finish(run, total());
    }
    const added = topUp(s.mov - total());
    if (added) notes.push(`Added ₹${fmt(added)} of best sellers to reach the ₹${fmt(s.mov)} minimum order`);
  }
  const t1 = total();
  if (t1 >= 0.85 * s.tier.at && t1 < s.tier.at) {
    const added = topUp(s.tier.at - t1);
    if (total() >= s.tier.at) notes.push(`Added ₹${fmt(added)} of best sellers to unlock the ${s.tier.pct}% bulk discount`);
  }
  if (lines.some((l) => l.held)) notes.push('Unusual spike held for a look (tiny guard rail)');
  const tot = total();
  if (tot >= s.tier.at) run.discount = Math.round((tot * s.tier.pct) / 100);
  finish(run, tot);
  if (!live().length) { run.status = 'skip'; run.reason = 'Nothing needed this cycle.'; }
  else if (spentLastWeek(state, t) + run.net > state.settings.weekCap) {
    run.status = 'held';
    run.reason = `Weekly cash cap of ₹${fmt(state.settings.weekCap)} reached`;
  }
  return run;
}
function finish(run, total) {
  run.total = total;
  run.net = total - run.discount;
  return run;
}

export function sendPO(state, po, t, actualDays) {
  const s = sup(state, po.sup);
  po.status = 'sent';
  po.sent = t;
  const days = actualDays ?? Math.max(3, Math.round(normal(rng(state.seed + po.date / DAY + state.poSeq), s.truth.mean, s.truth.sd)));
  po.arrive = t + days * DAY;
  for (const l of po.lines) if (!l.held) prod(state, l.pid).onOrder += l.qty;
  state.rev++;
}
function receivePO(state, po, t) {
  const s = sup(state, po.sup);
  for (const l of po.lines) if (!l.held) {
    const p = prod(state, l.pid);
    p.stock += l.qty;
    p.onOrder = Math.max(0, p.onOrder - l.qty);
  }
  const days = Math.round((t - po.sent) / DAY);
  po.status = 'received';
  po.got = t;
  const before = leadUsed(s).days;
  s.deliveries.push(days);
  if (s.deliveries.length > 12) s.deliveries.shift();
  const after = leadUsed(s).days;
  return { days, before, after };
}

/** Place a supplier's order run now: autopilot sends it, otherwise it waits. */
export function placeRun(state, s, t, opts = {}) {
  const run = planRun(state, s, t, opts);
  s.lastRun = t;
  s.earlyUsed = !!opts.early;
  state.pos.push(run);
  if (run.status === 'ready' && state.settings.autopilot) {
    sendPO(state, run, t);
    state.tally.autoSent++;
  }
  if (run.discount) state.tally.saved += run.discount;
  state.rev++;
  return run;
}

// ---------- one simulated day ----------
export function step(state) {
  const t = state.now;
  const r = rng(state.seed * 31 + state.dayIndex * 7919 + 17);
  const events = [];
  for (const po of state.pos) {
    if (po.status === 'sent' && po.arrive <= t) {
      const s = sup(state, po.sup);
      const res = receivePO(state, po, t);
      let msg = `${s.name} delivered ${po.id} in ${res.days} days (promised ${s.promised}).`;
      if (res.after !== res.before) msg += ` WOKO now plans with ${res.after} days.`;
      events.push({ t, kind: 'in', msg });
    }
  }
  const gNow = classify(state);
  for (const p of state.products) {
    const trueRate = p.base * seasonFactor(p.tags, t) * (0.85 + r() * 0.3);
    const want = poisson(r, trueRate);
    const sold = Math.min(want, p.stock);
    p.stock -= sold;
    p.week += sold + (p.stock === 0 ? Math.min(want - sold, sold) : 0); // count some missed demand on sold-out days so the forecast does not shrink
    p.since = sold > 0 ? 0 : p.since + 1;
    state.tally.revenue += sold * p.price * (1 - p.disc);
    state.wk.revenue += sold * p.price * (1 - p.disc);
    state.tally.profit += sold * unitProfit(p);
    if (want > sold && COVER[gNow[p.id]] > 0) {
      // only count missed sales of products WOKO is meant to keep (stopped products run out on purpose)
      state.tally.lost += (want - sold) * p.price;
      state.wk.lost += (want - sold) * p.price;
      if (p.stock === 0 && sold > 0) events.push({ t, kind: 'out', msg: `${p.name} sold out.` });
    }
  }
  state.rev++;
  for (const s of state.suppliers) {
    let early = null;
    if (isRunDay(s, t) || (early = needsEarly(state, s, t))) {
      const run = placeRun(state, s, t, { early: !!early });
      if (run.status === 'skip') events.push({ t, kind: 'skip', msg: `${s.name}: run skipped. ${run.reason}` });
      else if (run.status === 'held') events.push({ t, kind: 'held', msg: `${s.name}: ${run.id} held. ${run.reason}.` });
      else {
        const n = run.lines.filter((l) => !l.held).length;
        const why = early ? ` Brought forward: ${early.name} would sell out first.` : '';
        events.push({ t, kind: 'order', msg: `${run.status === 'sent' ? 'Auto-sent' : 'Ready'} ${run.id} to ${s.name}: ${n} products, ₹${fmt(run.net)}.${why}` });
      }
    }
  }
  state.dayIndex++;
  state.tally.days++;
  state.now = t + DAY;
  if (state.dayIndex % 7 === 0) {
    for (const p of state.products) { p.hist.push(p.week); p.hist.shift(); p.week = 0; }
    state.histEnd = state.now;
    state.weeks.push({ revenue: Math.round(state.wk.revenue), lost: Math.round(state.wk.lost) });
    state.wk = { revenue: 0, lost: 0 };
  }
  state.rev++;
  state.log = [...events.reverse(), ...state.log].slice(0, 60);
  return events;
}

// ---------- money and the extra ideas ----------
export function cashMeter(state) {
  const g = classify(state);
  const out = { total: 0, healthy: 0, slow: 0, dead: 0, loser: 0, onOrder: 0 };
  for (const p of state.products) {
    const v = p.stock * p.cost;
    out.total += v;
    const k = g[p.id] === 'star' || g[p.id] === 'steady' ? 'healthy' : g[p.id];
    out[k] += v;
    out.onOrder += p.onOrder * p.cost;
  }
  out.freeable = out.slow + out.dead + out.loser;
  return out;
}

export function hampers(state, max = 6) {
  const g = classify(state);
  const stuck = state.products
    .filter((p) => ['slow', 'dead', 'loser'].includes(g[p.id]) && p.stock >= 3)
    .sort((a, b) => b.stock * b.cost - a.stock * a.cost)
    .slice(0, max);
  const stars = state.products.filter((p) => g[p.id] === 'star' && p.stock > 2).sort((a, b) => unitProfit(b) - unitProfit(a));
  return stuck.map((p, i) => {
    const shares = (q) => q.tags.some((t) => p.tags.includes(t));
    const pool = [...stars.filter((q) => q.sup !== p.sup && shares(q)), ...stars.filter((q) => q.sup !== p.sup)];
    const picks = [];
    for (const q of pool.slice(i % 3)) if (!picks.includes(q) && picks.length < 2) picks.push(q);
    const items = [p, ...picks];
    const full = sum(items.map((q) => q.price));
    const price = Math.round((full * 0.88) / 10) * 10 - 1;
    const cost = sum(items.map((q) => q.cost)) + Math.round(price * 0.06);
    const can = Math.min(p.stock, ...picks.map((q) => q.stock));
    return { lead: p, items, price, full, profit: price - cost, can, freed: can * p.cost };
  });
}

export const FESTIVALS = [
  { name: 'Christmas & year-end gifting', date: Date.UTC(2026, 11, 25), tags: ['gift', 'corporate', 'festive'], lift: 1.5 },
  { name: 'New Year corporate gifts', date: Date.UTC(2027, 0, 1), tags: ['corporate'], lift: 1.6 },
  { name: 'Makar Sankranti & Lohri', date: Date.UTC(2027, 0, 14), tags: ['festive', 'home'], lift: 1.3 },
  { name: 'Wedding season peak (approx.)', date: Date.UTC(2027, 1, 1), tags: ['wedding'], lift: 1.5 },
  { name: "Valentine's Day", date: Date.UTC(2027, 1, 14), tags: ['gift'], lift: 1.4 },
  { name: "Women's Day gifting", date: Date.UTC(2027, 2, 8), tags: ['gift', 'corporate'], lift: 1.3 },
];
export function festivalPlan(state) {
  const g = classify(state);
  return FESTIVALS.filter((f) => f.date > state.now).map((f) => {
    const bySup = [];
    for (const s of state.suppliers) {
      const items = state.products.filter((p) => p.sup === s.id && COVER[g[p.id]] > 0 && p.tags.some((t) => f.tags.includes(t)));
      if (!items.length) continue;
      const extra = Math.round(sum(items.map((p) => level(state, p) * 10 * (f.lift - 1))));
      if (extra < 1) continue;
      const lead = leadUsed(s).days;
      const orderBy = f.date - (lead + 10) * DAY;
      bySup.push({ s, items, extra, orderBy, daysLeft: Math.round((orderBy - state.now) / DAY) });
    }
    bySup.sort((a, b) => a.orderBy - b.orderBy);
    return { ...f, bySup };
  });
}

export function scorecard(state) {
  return state.suppliers.map((s) => {
    const d = s.deliveries;
    const onTime = d.length ? d.filter((x) => x <= s.promised).length / d.length : 1;
    const avg = d.length ? sum(d) / d.length : s.promised;
    const delay = avg - s.promised;
    const used = unitsThisMonth(state, s, state.now);
    const score = Math.round(clamp(50 * onTime + 30 * (1 - clamp(delay, 0, 7) / 7) + 20 * (1 - clamp(s.quality * 10, 0, 1)), 0, 100));
    return { s, onTime, avg, delay, used, score, lead: leadUsed(s) };
  }).sort((a, b) => b.score - a.score);
}

export function alerts(state) {
  const g = classify(state);
  const out = [];
  for (const p of state.products) {
    if (COVER[g[p.id]] === 0) continue;
    if (p.stock <= p.min) out.push({ level: 'bad', pid: p.id, msg: `${p.name}: ${p.stock} left, at or below minimum ${p.min}${p.onOrder ? ` (${p.onOrder} on the way)` : '. In the next order run.'}` });
  }
  for (const s of state.suppliers) {
    const p = needsEarly(state, s, state.now);
    if (p) out.push({ level: 'warn', msg: `${p.name} would sell out before ${s.name}'s next run: WOKO brings that run forward` });
  }
  for (const po of state.pos) {
    const s = sup(state, po.sup);
    if (po.status === 'sent' && state.now - po.sent > leadUsed(s).days * DAY) out.push({ level: 'warn', msg: `${po.id} from ${s.name} is late: follow up on call` });
    if (po.status === 'held') out.push({ level: 'warn', msg: `${po.id} for ${s.name} held: ${po.reason || 'spike check'}` });
    if (po.status === 'ready') out.push({ level: 'warn', msg: `${po.id} for ${s.name} is ready to send on WhatsApp` });
  }
  return out;
}

// ---------- supplier messages (WhatsApp and phone, done by hand) ----------
export function poMessage(state, po) {
  const s = sup(state, po.sup);
  const lines = po.lines.filter((l) => !l.held).map((l, i) => `${i + 1}. ${prod(state, l.pid).name} - ${l.qty} pcs`);
  return [
    `Namaste ${s.name} ji,`,
    `Giving Creations ka naya order (${po.id}):`,
    ...lines,
    `Total: ₹${fmt(po.net)}${po.discount ? ` (after ${s.tier.pct}% bulk discount)` : ''}`,
    `Kripya delivery date confirm karein. Dhanyavaad!`,
  ].join('\n');
}
export function callScript(state, po) {
  const s = sup(state, po.sup);
  const items = po.lines.filter((l) => !l.held).map((l) => `${prod(state, l.pid).name}: ${l.qty}`);
  return [
    `Namaste ji, Giving Creations se bol raha hoon.`,
    `Order ${po.id} note kar lijiye, ${items.length} items:`,
    ...items,
    `Total ₹${fmt(po.net)}. Kab tak bhej payenge? Last baar ${s.deliveries.at(-1) ?? s.promised} din lage the.`,
  ].join('\n');
}

export function fmt(n) {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n));
}
export function dateText(t, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(t).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
}
