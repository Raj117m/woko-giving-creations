// WOKO screens (v2). Builds every element with createElement/textContent:
// no innerHTML anywhere, so Trusted Types can stay switched on.
import { FEATURES } from './features.js';
import * as E from './engine.js';

// ---------- security + speed layers ----------
if (window.top !== window.self) { document.documentElement.replaceChildren(); throw new Error('WOKO will not run inside a frame'); }
const tt = window.trustedTypes ? window.trustedTypes.createPolicy('woko', {
  createScriptURL: (u) => { if (u === './sw.js') return u; throw new TypeError('blocked script URL'); },
}) : null;
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register(tt ? tt.createScriptURL('./sw.js') : './sw.js').catch(() => {});
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 900px)'); // tables + boards from here up
const big = matchMedia('(min-width: 1180px)'); // side panel from here up

// ---------- tiny DOM helpers ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',
  truck: 'M2 6h12v10H2z M14 10h4l3 3v3h-7 M5 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  users: 'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M2 21v-1a6 6 0 0 1 12 0v1 M16 3.5a4 4 0 0 1 0 7 M22 21v-1a6 6 0 0 0-4-5.6',
  bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
  gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9L7 7 M17 17l2.1 2.1 M4.9 19.1L7 17 M17 7l2.1-2.1',
  play: 'M7 4l13 8-13 8z', pause: 'M7 4h4v16H7z M14 4h4v16h-4z',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M20 20l-4-4',
  x: 'M6 6l12 12 M18 6L6 18', check: 'M5 12l5 5L20 7', arrow: 'M5 12h14 M13 6l6 6-6 6',
  send: 'M4 12l16-8-6 16-3-7z', inbox: 'M4 13l2-8h12l2 8 M4 13v6h16v-6h-5l-1 2h-4l-1-2z',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1.4-4.6A8 8 0 1 1 21 12z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  copy: 'M9 9h11v11H9z M5 15H4V4h11v1', info: 'M12 8h.01 M11 12h1v5h1 M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z',
  alert: 'M12 9v4 M12 17h.01 M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  sort: 'M8 9l4-4 4 4 M8 15l4 4 4-4', skip: 'M5 5l9 7-9 7z M18 5v14',
  logo: 'M4 6l3.5 12L11 9l3 9 3.5-12',
  target: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9z M12 11.2a.8.8 0 1 0 0 1.6a.8.8 0 0 0 0-1.6z',
  medal: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5l-5.3 2.9 1.2-6-4.5-4.1 6-.7z',
  tag: 'M3 12V4h8l10 10-8 8z M7.5 7.5h.01',
  rupee: 'M7 4h10 M7 8.5h10 M8 4c4.5 0 6.5 1.6 6.5 4.5S12.5 13 8.5 13H7l7.5 7',
};
function icon(name, cls = 'ic') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}
const rs = (n) => '₹' + E.fmt(n);
const pct = (x) => Math.round(x * 100) + '%';
const lakh = (n) => (n >= 100000 ? '₹' + (n / 100000).toFixed(n >= 1000000 ? 1 : 2).replace(/\.?0+$/, '') + 'L' : rs(n));

// ---------- motion helpers: numbers count, bars grow, both from their last value ----------
const lastNum = new Map();
function count(key, value, format = rs) {
  const el = h('span', { class: 'num' });
  const from = lastNum.has(key) ? lastNum.get(key) : value;
  lastNum.set(key, value);
  if (from === value || reduce.matches) { el.textContent = format(value); return el; }
  const t0 = performance.now(), dur = play.on ? 240 : 520;
  el.textContent = format(from);
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
    el.textContent = format(from + (value - from) * e);
    if (k < 1 && el.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return el;
}
const lastBar = new Map();
function bar(key, ratio, cls, marker, thin) {
  ratio = Math.max(0, Math.min(1, ratio));
  const fill = h('span', { class: 'fill ' + cls });
  const from = lastBar.has(key) ? lastBar.get(key) : 0;
  lastBar.set(key, ratio);
  if (reduce.matches || from === ratio) fill.style.transform = `scaleX(${ratio})`;
  else {
    fill.style.transform = `scaleX(${from})`;
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.transform = `scaleX(${ratio})`; }));
  }
  return h('div', { class: 'track' + (thin ? ' thin' : '') }, fill,
    marker != null ? h('span', { class: 'rp', style: { left: Math.min(100, marker * 100) + '%' } }) : null);
}

// ---------- state (fake demo data, saved only in this browser) ----------
const KEY = 'woko.demo.v' + E.VERSION;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.v === E.VERSION && Array.isArray(s.products) && s.products.length) return s; }
  } catch { /* corrupt or blocked storage: start fresh */ }
  return E.createState();
}
let state = load();
let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or off */ } }, 300);
}
function changed() { state.rev++; save(); render(); }

let screen = 'home';
const ui = { q: '', g: 'all', sort: 'days', dir: 1, sSort: 'score', ordersTab: 'ready', moneyTab: 'leaks', showScript: false, allAsks: false };
let side = null; // { type: 'product' | 'po' | 'supplier', id }
let play = { on: false, left: 0, total: 28, timer: 0 };
const seenLog = new Set();

// ---------- render loop: one draw per frame at most ----------
let queued = false, entering = true;
function render() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; draw(); });
}
function draw() {
  const main = document.getElementById('main');
  const focusId = document.activeElement && document.activeElement.id;
  main.replaceChildren(h('div', { class: 'page' + (entering ? ' enter' : '') }, (SCREENS[screen] || SCREENS.home)()));
  entering = false;
  if (focusId === 'search') { const s = document.getElementById('search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }
  drawTop();
  drawEqiBar();
  drawSide();
  placeIndicator();
}
function drawTop() {
  document.getElementById('today').textContent = E.dateText(state.now, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (state.tally.days ? ` · day ${state.tally.days}` : '');
  const live = document.getElementById('live');
  live.className = 'live' + (state.settings.autopilot ? '' : ' off') + (play.on ? ' running' : '');
  live.lastChild.textContent = play.on ? 'Autopilot running' : state.settings.autopilot ? 'Autopilot on' : 'Autopilot off';
  for (const a of document.querySelectorAll('#nav a')) {
    if (a.dataset.id === screen) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}
function placeIndicator() {
  const nav = document.getElementById('nav');
  const ind = nav.querySelector('.nav-ind');
  const a = nav.querySelector('a[aria-current]');
  if (!a) { ind.style.opacity = '0'; return; }
  ind.style.opacity = '1';
  ind.style.width = a.offsetWidth + 'px';
  ind.style.height = a.offsetHeight + 'px';
  ind.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
}
window.addEventListener('resize', () => placeIndicator());
for (const mq of [wide, big]) mq.addEventListener('change', () => render());

function go(id, opts = {}) {
  if (id === 'ideas') id = 'money';
  const next = FEATURES.screens.some((s) => s.id === id) ? id : 'home';
  const switching = next !== screen;
  screen = next;
  if (opts.g) ui.g = opts.g;
  if (location.hash.slice(1) !== screen) history.replaceState(null, '', '#' + screen);
  if (switching && side && !big.matches) side = null;
  if (switching) entering = true;
  if (switching && document.startViewTransition && !reduce.matches && !document.hidden) {
    const vt = document.startViewTransition(() => draw());
    vt.ready.catch(() => {}); vt.finished.catch(() => {});
  }
  else render();
  if (switching) { document.getElementById('main').focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }
}
window.addEventListener('hashchange', () => go(location.hash.slice(1)));

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2000);
}

// ---------- autopilot playback ----------
function togglePlay() {
  if (play.on) { play.on = false; clearTimeout(play.timer); render(); return; }
  play = { on: true, left: 28, total: 28, timer: 0 };
  tick();
}
function tick() {
  if (!play.on) return;
  E.step(state);
  play.left--;
  save(); render();
  if (play.left <= 0) { play.on = false; toast('4 weeks done. Open Orders to see every grouped order.'); render(); return; }
  play.timer = setTimeout(tick, reduce.matches ? 60 : 280);
}

// ---------- shared calculations ----------
let previewCache = { rev: -1, map: null };
function previews() {
  if (previewCache.rev === state.rev && previewCache.now === state.now) return previewCache.map;
  const map = new Map();
  for (const s of state.suppliers) {
    const at = E.nextRunDate(s, state.now);
    map.set(s.id, { at, run: E.planRun(structuredClone(state), s, at) });
  }
  previewCache = { rev: state.rev, now: state.now, map };
  return map;
}
function relDay(t) {
  const d = Math.round((t - state.now) / E.DAY);
  return d === 0 ? 'today' : d === 1 ? 'tomorrow' : d === -1 ? 'yesterday' : d > 0 ? `in ${d} days` : `${-d} days ago`;
}
const cycleText = (c) => (c === 7 ? 'weekly' : c === 14 ? 'every 2 weeks' : 'monthly');
const groupName = { all: 'All', low: 'Low', star: 'Stars', steady: 'Steady', slow: 'Slow', dead: 'Dead', loser: 'Losing money' };
function stockState(p, t, grp) {
  if (E.COVER[grp] === 0) return 'off';
  return p.stock <= p.min ? 'bad' : p.stock < t.rp ? 'warn' : 'ok';
}
function daysChip(p, t, grp) {
  if (E.COVER[grp] === 0) return h('span', { class: 'chip', text: 'not reordered' });
  if (!isFinite(t.daysLeft)) return h('span', { class: 'chip', text: 'no sales' });
  const d = Math.floor(t.daysLeft), st = stockState(p, t, grp);
  return h('span', { class: 'chip ' + st, text: d <= 0 ? 'sold out' : `${d} day${d === 1 ? '' : 's'}` });
}

// ---------- screens ----------
const SCREENS = {
  home() {
    const m = E.cashMeter(state);
    const parts = [['healthy', 'Selling well', 'bg-ok'], ['slow', 'Slow', 'bg-slow'], ['dead', 'Dead stock', 'bg-dead'], ['loser', 'Losing money', 'bg-loser']];
    const weeks = state.weeks.slice(-8);
    const maxLost = Math.max(1, ...weeks.map((w) => w.lost));
    return [
      h('div', { class: 'head' },
        h('div', null, h('h1', { text: 'Good stock, less cash stuck.' }),
          h('p', { text: `${state.products.length} handcrafted products from ${state.suppliers.length} artisan suppliers. WOKO orders, groups and learns on its own.` }))),
      h('div', { class: 'bento' },
        h('section', { class: 'panel c8' },
          h('p', { class: 'cash-line', text: 'Cash sitting on your shelves' }),
          h('div', { class: 'cash-big' }, count('cash', m.total)),
          h('div', { class: 'stack', role: 'img', 'aria-label': 'How the stock value splits' },
            parts.map(([k, , cls]) => h('span', { class: cls, style: { flexGrow: String(Math.max(0.002, m[k] / Math.max(1, m.total))) } }))),
          h('div', { class: 'split' }, parts.map(([k, label, cls]) =>
            h('div', null, h('span', null, h('i', { class: cls }), label), h('b', null, count('cash-' + k, m[k]))))),
          h('div', { class: 'cash-foot' },
            h('span', null, h('b', null, count('free', m.freeable)), ' can be turned back into cash'),
            h('button', { class: 'linkish', text: 'How to free it', onclick: () => { ui.moneyTab = 'leaks'; go('money'); } }),
            h('span', { class: 'muted', style: { marginLeft: 'auto' } }, count('onorder', m.onOrder), ' on the way'))),
        h('section', { class: 'panel pilot c4 phone-first' },
          h('h2', { text: play.on ? 'Autopilot is running the shop' : 'Watch WOKO run the shop' }),
          h('p', { text: 'It sells, groups one order per supplier, sends it, receives goods and learns real delivery times. Nobody touches anything.' }),
          play.on || state.tally.days ? h('div', null,
            h('div', { class: 'meter' }, h('span', { style: { transform: `scaleX(${play.on ? (play.total - play.left) / play.total : 1})` } })),
            h('div', { class: 'days', style: { marginTop: '8px' }, text: play.on ? `Day ${play.total - play.left} of ${play.total}` : `${state.tally.days} days simulated` })) : null,
          h('div', { class: 'row' },
            h('button', { class: 'primary', onclick: togglePlay }, icon(play.on ? 'pause' : 'play', 'ic solid'), play.on ? 'Pause' : state.tally.days ? 'Play 4 more weeks' : 'Play 4 weeks'),
            state.tally.days && !play.on ? h('button', { class: 'ghost', onclick: () => go('orders') }, 'See orders', icon('arrow', 'ic sm')) : null)),
        state.tally.days ? h('section', { class: 'panel flush c12' }, h('div', { class: 'kpis' },
          kpi('Orders on the way', count('k1', state.pos.filter((p) => p.status === 'sent').length, String)),
          kpi('Sent by autopilot', count('k2', state.tally.autoSent, String)),
          kpi('Saved on bulk discounts', count('k3', state.tally.saved)),
          kpi('Sales made (simulated)', count('k4', state.tally.revenue, lakh)))) : null,
        h('section', { class: 'panel c8 week-panel' },
          h('div', { class: 'sec-head' }, h('h2', { text: 'Next 7 days' }),
            h('span', { class: 'muted small legend-wk' }, h('span', { class: 't-warn', text: '↑ ' }), 'order goes out · ', h('span', { class: 't-ok', text: '↓ ' }), 'goods arrive')),
          weekAhead()),
        h('section', { class: 'panel c4 money-mini' }, leakMini()),
        !state.tally.days ? null : h('section', { class: 'panel c7' },
          h('div', { class: 'sec-head' }, h('h2', { text: 'What autopilot did' }), state.log.length ? h('span', { class: 'muted', text: `${state.log.length} events` }) : null),
          feed()),
        !state.tally.days ? null : h('section', { class: 'panel c5' },
          h('div', { class: 'sec-head' }, h('h2', { text: 'Sales lost to sell-outs' }), weeks.length ? h('span', { class: 'muted', text: 'per week' }) : null),
          weeks.length ? h('div', { class: 'chart' }, weeks.map((w, i) => h('div', null,
            h('em', { text: w.lost >= 1000 ? '₹' + Math.round(w.lost / 1000) + 'k' : rs(w.lost) }),
            h('i', { style: { height: Math.max(4, (w.lost / maxLost) * 100) + '%', animationDelay: i * 40 + 'ms' } }),
            h('span', { text: 'W' + (i + 1) }))))
            : h('div', { class: 'empty' }, icon('info'), 'Play autopilot to watch this fall week by week.'))),
    ];
  },

  products() {
    const g = E.classify(state);
    const counts = { all: state.products.length, low: 0 };
    for (const p of state.products) {
      counts[g[p.id]] = (counts[g[p.id]] || 0) + 1;
      if (E.COVER[g[p.id]] > 0 && p.stock <= p.min) counts.low++;
    }
    const q = ui.q.trim().toLowerCase();
    let rows = state.products
      .filter((p) => (ui.g === 'all' || (ui.g === 'low' ? E.COVER[g[p.id]] > 0 && p.stock <= p.min : g[p.id] === ui.g)))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || E.sup(state, p.sup).name.toLowerCase().includes(q))
      .map((p) => ({ p, t: E.targets(state, p, g[p.id]), grp: g[p.id] }));
    const key = {
      days: (r) => (E.COVER[r.grp] === 0 ? 1e9 : isFinite(r.t.daysLeft) ? r.t.daysLeft : 1e8),
      name: (r) => r.p.name, stock: (r) => r.p.stock / Math.max(1, r.t.S), profit: (r) => E.unitProfit(r.p), coming: (r) => r.p.onOrder,
    }[ui.sort];
    rows.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * ui.dir; });
    const list = wide.matches ? productTable(rows) : h('div', { class: 'rows' }, rows.map(productRow));
    return [
      h('div', { class: 'head' }, h('div', null, h('h1', { text: 'Products' }),
        h('p', { text: 'Each bar is stock against the level WOKO aims for. The dark tick is the danger line.' }))),
      h('div', { class: 'toolbar' },
        h('label', { class: 'search' }, icon('search', 'ic sm'),
          h('input', { id: 'search', type: 'search', placeholder: 'Search a product or supplier', value: ui.q, maxlength: 60, autocomplete: 'off', 'aria-label': 'Search products',
            oninput: (e) => { ui.q = e.target.value.slice(0, 60); render(); } })),
        h('div', { class: 'seg', role: 'group', 'aria-label': 'Filter' }, ['all', 'low', 'star', 'steady', 'slow', 'dead', 'loser'].map((k) =>
          h('button', { 'aria-pressed': String(ui.g === k), onclick: () => { ui.g = k; render(); } }, groupName[k], h('b', { text: String(counts[k] || 0) })))),
        h('span', { class: 'count', text: `${rows.length} shown` })),
      rows.length ? list : h('div', { class: 'panel empty' }, icon('search'), 'No products match. Clear the search or pick All.'),
    ];
  },

  orders() {
    const pv = previews();
    const runs = state.suppliers.map((s) => ({ s, ...pv.get(s.id) })).sort((a, b) => a.at - b.at);
    const ready = state.pos.filter((p) => p.status === 'ready' || p.status === 'held').sort((a, b) => b.date - a.date);
    const way = state.pos.filter((p) => p.status === 'sent').sort((a, b) => a.arrive - b.arrive);
    const done = state.pos.filter((p) => p.status === 'received').sort((a, b) => b.got - a.got).slice(0, 10);
    const skipped = state.pos.filter((p) => p.status === 'skip').length;
    const cols = [
      { id: 'next', title: 'Next runs', short: 'Next', n: runs.length, body: runs.map(runCard), foot: skipped ? h('p', { class: 'note', text: `${skipped} tiny order${skipped > 1 ? 's' : ''} skipped so far: nothing urgent, below the supplier's minimum.` }) : null },
      { id: 'ready', title: 'To send', n: ready.length, body: ready.length ? ready.map(poCard) : h('p', { class: 'note', text: state.settings.autopilot ? 'Autopilot sends orders the moment they are made.' : 'Orders wait here while autopilot is off.' }) },
      { id: 'way', title: 'On the way', short: 'Coming', n: way.length, body: way.length ? way.map(poCard) : h('p', { class: 'note', text: 'Nothing in transit.' }) },
      { id: 'done', title: 'Received', n: done.length, body: done.length ? done.map(poCard) : h('p', { class: 'note', text: 'Deliveries land here. Play autopilot to see some.' }) },
    ];
    if (!wide.matches && !cols.find((c) => c.id === ui.ordersTab)) ui.ordersTab = 'next';
    return [
      h('div', { class: 'head' }, h('div', null, h('h1', { text: 'Orders' }),
        h('p', { text: 'One grouped order per supplier, on that supplier\'s own cycle. Tap any order for the WhatsApp message and call script.' }))),
      wide.matches ? null : h('div', { class: 'toolbar' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'Order stage' }, cols.map((c) =>
        h('button', { 'aria-pressed': String(ui.ordersTab === c.id), onclick: () => { ui.ordersTab = c.id; render(); } }, c.short || c.title, h('b', { text: String(c.n) }))))),
      h('div', { class: 'board' }, cols.map((c) => h('section', { class: 'col' + (ui.ordersTab === c.id ? ' show' : '') },
        h('header', null, c.title, h('span', { text: String(c.n) })), c.body, c.foot))),
    ];
  },

  suppliers() {
    const cards = E.scorecard(state);
    const key = { score: (c) => -c.score, name: (c) => c.s.name, ontime: (c) => -c.onTime, lead: (c) => c.lead.days }[ui.sSort];
    cards.sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
    return [
      h('div', { class: 'head' }, h('div', null, h('h1', { text: 'Suppliers' }),
        h('p', { text: 'You set each delivery time once. WOKO measures every delivery and switches to the real number after three. Tap a supplier to edit.' }))),
      wide.matches ? supplierTable(cards) : h('div', { class: 'rows' }, cards.map(supplierRow)),
    ];
  },

  settings() {
    const st = state.settings;
    return [
      h('div', { class: 'head' }, h('div', null, h('h1', { text: 'Settings' }),
        h('p', { text: 'Autopilot runs on its own. These are the only guard rails, kept tiny on purpose.' }))),
      h('div', { class: 'settings' },
        h('section', { class: 'panel' },
          h('label', { class: 'switch-row' },
            h('span', null, h('b', { text: 'Autopilot' }), h('small', { text: 'Sends grouped orders without asking. Off means orders wait for you under Orders → To send.' })),
            h('input', { type: 'checkbox', class: 'bx-toggle', checked: st.autopilot, 'aria-label': 'Autopilot', onchange: (e) => { st.autopilot = e.target.checked; toast(st.autopilot ? 'Autopilot on' : 'Autopilot off'); changed(); } })),
          h('div', { class: 'form' },
            field('Weekly cash cap', 'Orders past this in 7 days wait for you', num(st.weekCap, 10000, 5000000, (v) => { st.weekCap = v; changed(); }, 10000)),
            field('Hold a line above', 'Times its normal order size; catches crazy spikes', num(st.spikeX, 2, 10, (v) => { st.spikeX = v; changed(); })))),
        h('section', { class: 'panel' }, h('b', { text: 'Never ordered, by design' }),
          h('p', { class: 'small muted', style: { margin: '6px 0 0' }, text: 'Products that lose money and dead stock (no sale in 60 days) are never reordered. Hamper maker helps clear them.' })),
        h('section', { class: 'panel' }, h('b', { text: 'Demo data' }),
          h('p', { class: 'small muted', style: { margin: '6px 0 12px' }, text: 'Every product, supplier and number here is made up for the demo and stays only in this browser.' }),
          h('div', { class: 'actions' },
            h('button', { class: 'ghost', onclick: () => { if (play.on) togglePlay(); state = E.createState(); lastNum.clear(); lastBar.clear(); seenLog.clear(); side = null; save(); toast('Demo reset to day one'); go('home'); } }, 'Reset demo'),
            h('a', { class: 'ghost', href: 'about.html', target: '_blank', rel: 'noopener noreferrer' }, "What's inside", icon('arrow', 'ic sm'))))),
    ];
  },
};

// ---------- EQI: the balance score, pinned on every screen ----------
const lastRing = new Map();
function ringBox(key, score, size, big) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 44 44'); svg.setAttribute('class', 'ring'); svg.setAttribute('aria-hidden', 'true');
  const circle = (cls, r) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', '22'); c.setAttribute('cy', '22'); c.setAttribute('r', String(r)); c.setAttribute('pathLength', '100'); c.setAttribute('class', cls);
    return c;
  };
  const fill = circle('ring-fill', 19);
  const from = lastRing.has(key) ? lastRing.get(key) : score;
  lastRing.set(key, score);
  fill.style.strokeDashoffset = String(100 - from);
  if (from !== score && !reduce.matches) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.strokeDashoffset = String(100 - score); }));
  else fill.style.strokeDashoffset = String(100 - score);
  const a = (E.EQI_GOAL / 100) * 2 * Math.PI;
  const goal = document.createElementNS(NS, 'line');
  goal.setAttribute('x1', String(22 + 15.2 * Math.cos(a))); goal.setAttribute('y1', String(22 + 15.2 * Math.sin(a)));
  goal.setAttribute('x2', String(22 + 22.6 * Math.cos(a))); goal.setAttribute('y2', String(22 + 22.6 * Math.sin(a)));
  goal.setAttribute('class', 'ring-goal');
  svg.append(circle('ring-track', 19), fill, goal);
  const q = E.eqi(state);
  return h('span', { class: 'ringbox' + (big ? ' big' : '') + (score >= E.EQI_GOAL ? ' won' : ''), style: { width: size + 'px', height: size + 'px' } },
    svg, h('span', { class: 'ring-num' }, count('ring-' + key, score, String), big ? h('small', { text: q.level.name }) : null));
}

const seenAsk = new Set();
let askCache = { rev: -1 };
function askList() {
  if (askCache.rev === state.rev && askCache.now === state.now && askCache.play === play.on) return askCache.list;
  const list = E.asks(state).map((a) => ({ ...a, gain: play.on ? null : E.askGain(state, a) }));
  if (!play.on) list.sort((x, y) => y.gain - x.gain);
  askCache = { rev: state.rev, now: state.now, play: play.on, list };
  return list;
}
let gainFx = null; // { n, at }: the "+6" that floats up from the ring
function doAsk(a) {
  const before = E.eqi(state).score;
  const msg = E.applyAsk(state, a);
  if (!msg) { toast('Already done'); render(); return; }
  const d = E.eqi(state).score - before;
  gainFx = { n: d, at: performance.now() };
  toast(d > 0 ? `+${d} EQI. ${msg}` : msg);
  changed();
  setTimeout(render, 1500); // clear the float once it has finished
}
const askIcon = { send: 'send', approve: 'alert', chase: 'phone', hamper: 'bulb', offer: 'tag' };
function gainChip(a) {
  if (a.gain == null) return null;
  if (a.gain > 0) return h('span', { class: 'gain', text: `+${a.gain} EQI` });
  return h('span', { class: 'gain zero', text: a.kind === 'chase' ? 'keeps it on time' : 'frees cash' });
}
function openAsk(a) {
  if (a.kind === 'hamper' || a.kind === 'offer') openSide({ type: 'product', id: a.ref });
  else openSide({ type: 'po', id: a.ref });
}

let lastScore = null, winUntil = 0, badgeSeen = null;
function drawEqiBar() {
  const host = document.getElementById('eqibar');
  const q = E.eqi(state), list = askList(), streak = E.eqiStreak(state);
  if (lastScore != null && lastScore < q.goal && q.score >= q.goal) {
    winUntil = performance.now() + 1800;
    toast(`EQI state reached at ${q.score}. Stock matches demand.`);
    setTimeout(render, 1850);
  }
  lastScore = q.score;
  const got = E.badges(state).filter((b) => b.got);
  if (badgeSeen) { const fresh = got.filter((b) => !badgeSeen.has(b.id)); if (fresh.length) setTimeout(() => toast('Badge unlocked: ' + fresh.map((b) => b.name).join(', ')), performance.now() < winUntil || (gainFx && performance.now() - gainFx.at < 600) ? 2100 : 0); }
  badgeSeen = new Set(got.map((b) => b.id));
  const fxAge = gainFx ? performance.now() - gainFx.at : Infinity;
  const top = list[0];
  host.className = 'eqibar' + (q.reached ? ' won' : '') + (performance.now() < winUntil ? ' celebrate' : '');
  host.replaceChildren(
    h('a', { class: 'eqi-main', href: '#eqi', 'aria-label': `EQI ${q.score} of 100, ${q.level.name}. Open the EQI screen.` },
      ringBox('bar', q.score, 42),
      h('span', { class: 'eqi-text' },
        h('b', null, 'EQI', h('em', { text: q.level.name })),
        h('small', { text: q.reached ? (streak > 1 ? `${streak} days in a row` : 'Stock matches demand') : `${q.goal - q.score} points to EQI state` })),
      fxAge < 1400 && gainFx.n ? h('span', { class: 'gain-fx' + (gainFx.n < 0 ? ' down' : ''), style: { animationDelay: -Math.round(fxAge) + 'ms' }, text: (gainFx.n > 0 ? '+' : '') + gainFx.n }) : null),
    top ? h('div', { class: 'eqi-ask' },
      h('button', { class: 'linkish', onclick: () => openAsk(top) }, h('small', { text: play.on ? 'Next ask' : 'Best next step' }), h('b', { text: top.title })),
      gainChip(top),
      h('button', { class: 'ghost sm', disabled: play.on, onclick: () => doAsk(top) }, top.btn))
      : h('div', { class: 'eqi-ask calm' }, icon('check', 'ic sm'), h('span', { text: 'Nothing needs you. WOKO holds the balance.' })),
    h('a', { class: 'eqi-count' + (list.length ? '' : ' none'), href: '#eqi', 'aria-label': `${list.length} asks for you` }, h('b', { text: String(list.length) }), h('span', { text: list.length === 1 ? 'ask' : 'asks' })));
}

const STATUS_ORDER = ['ok', 'coming', 'low', 'out', 'over', 'clear', 'gone'];
const lastDot = new Map();
function dotField(q) {
  const counts = q.counts;
  return h('div', null,
    h('div', { class: 'dots', role: 'list' }, state.products.map((p) => {
      const st = q.status[p.id];
      const flip = lastDot.has(p.id) && lastDot.get(p.id) !== st;
      lastDot.set(p.id, st);
      return h('button', { class: 'pdot eq-' + st + (flip ? ' flip' : ''), role: 'listitem', title: `${p.name}: ${E.EQI_STATUS[st]}`, 'aria-label': `${p.name}: ${E.EQI_STATUS[st]}`,
        onclick: () => openSide({ type: 'product', id: p.id }) });
    })),
    h('ul', { class: 'dot-legend' }, STATUS_ORDER.filter((k) => counts[k]).map((k) =>
      h('li', null, h('i', { class: 'eq-' + k }), E.EQI_STATUS[k], h('b', null, count('dl-' + k, counts[k], String))))));
}
function leverCol(kind, title, sub, items) {
  const ico = { out: 'x', thin: 'sort', in: 'check' }[kind];
  return h('div', { class: 'lever ' + kind },
    h('div', { class: 'flow', 'aria-hidden': 'true' }),
    h('header', null, h('span', { class: 'lv-ic' }, icon(ico, 'ic sm')), h('span', null, h('b', { text: title }), h('small', { text: sub }))),
    items.map((x) => h('div', { class: 'lv-row' },
      h('b', { class: 'lv-n' }, count('lvn-' + x.id, x.n, String)),
      h('span', null, x.title, h('small', { text: x.how })),
      h('em', null, count('lv-' + x.id, x.value, lakh)))));
}
function eqiChart() {
  const pts = state.eqiHist.slice(-60);
  if (pts.length < 2) return h('div', { class: 'empty' }, icon('play'), 'Play autopilot to draw the EQI line day by day.');
  const W = 300, H = 120, lo = 40, y = (v) => H - ((Math.max(lo, v) - lo) / (100 - lo)) * H, x = (i) => (i / (pts.length - 1)) * W;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'eqichart');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `EQI went from ${pts[0].s} to ${pts.at(-1).s}`);
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); return e; };
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.s).toFixed(1)}`).join(' ');
  svg.append(
    el('polygon', { points: `0,${H} ${line} ${W},${H}`, class: 'eqa' }),
    el('line', { x1: 0, x2: W, y1: y(E.EQI_GOAL), y2: y(E.EQI_GOAL), class: 'eqg' }),
    el('polyline', { points: line, class: 'eql' }));
  const last = pts.at(-1);
  return h('div', { class: 'chartbox' },
    h('div', { class: 'plot' }, svg, h('span', { class: 'chart-dot' + (last.s >= E.EQI_GOAL ? ' won' : ''), style: { left: '100%', top: (y(last.s) / H) * 100 + '%' } })),
    h('div', { class: 'chart-axis' }, h('span', { text: E.dateText(pts[0].t) }), h('span', { text: 'EQI ' + E.EQI_GOAL }), h('span', { text: E.dateText(last.t) })));
}
SCREENS.eqi = function () {
  const q = E.eqi(state), list = askList(), lv = E.levers(state), streak = E.eqiStreak(state);
  const best = Math.max(0, ...state.eqiHist.map((x) => x.s));
  const bs = E.badges(state);
  return [
    h('div', { class: 'head' }, h('div', null, h('h1', { text: 'EQI: stock in balance' }),
      h('p', { text: 'EQI state means every product you keep sits between its safety line and its aim, no cash is stuck in stock that does not sell, and nothing is sold out. WOKO steers there every day. A few steps need your hand.' }))),
    h('div', { class: 'bento' },
      h('section', { class: 'panel c7 eqi-hero' + (q.reached ? ' won' : '') },
        h('div', { class: 'hero-ring' }, ringBox('hero', q.score, 164, true),
          h('ol', { class: 'ladder' }, E.EQI_LEVELS.map((l) => h('li', { class: q.level.at === l.at ? 'here' : q.score >= l.at ? 'past' : null },
            h('b', { text: String(l.at) }), h('span', { text: l.name }))))),
        h('div', { class: 'hero-side' },
          h('div', { class: 'parts' }, q.parts.map((pt) => h('div', { class: 'part' },
            h('div', { class: 'part-top' }, h('span', { text: pt.label }), h('b', null, count('pt-' + pt.id, Math.round(pt.got), String), h('i', { text: ' / ' + pt.of }))),
            bar('pt-' + pt.id, pt.got / pt.of, pt.got / pt.of >= 0.85 ? 'ok' : pt.got / pt.of >= 0.5 ? 'warn' : 'bad'),
            h('small', { text: pt.note })))),
          h('div', { class: 'hero-foot' },
            h('span', null, h('b', { text: String(streak) }), streak === 1 ? ' day in EQI' : ' days in EQI'),
            h('span', null, h('b', { text: String(best) }), ' best score'),
            h('span', null, h('b', { text: String(state.tally.done) }), ' steps by you'),
            h('button', { class: play.on ? 'ghost sm' : 'primary sm', onclick: togglePlay }, icon(play.on ? 'pause' : 'play', 'ic sm solid'), play.on ? 'Pause' : state.tally.days ? 'Play 4 more weeks' : 'Play 4 weeks')))),
      h('section', { class: 'panel c5' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'Asked of you' }), list.length ? h('span', { class: 'muted small', text: play.on ? 'Pause to act' : 'Biggest gain first' }) : null),
        list.length ? h('ul', { class: 'asks' }, list.slice(0, ui.allAsks ? 99 : 4).map((a) => h('li', { class: 'ask' + (seenAsk.has(a.id) ? '' : ' enter'), onanimationend: () => seenAsk.add(a.id) },
          h('span', { class: 'ask-ic k-' + a.kind }, icon(askIcon[a.kind], 'ic sm')),
          h('button', { class: 't', onclick: () => openAsk(a) }, a.title, h('small', { text: a.why })),
          h('span', { class: 'ask-go' }, gainChip(a), h('button', { class: 'ghost sm', disabled: play.on, onclick: () => doAsk(a) }, a.btn)))))
          : h('div', { class: 'empty' }, icon('check'), 'Nothing needs you. WOKO holds the balance alone.'),
        list.length > 4 ? h('button', { class: 'linkish more', onclick: () => { ui.allAsks = !ui.allAsks; render(); } }, ui.allAsks ? 'Show fewer' : `Show all ${list.length}`) : null),
      h('section', { class: 'panel c12' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'How WOKO keeps you in EQI' }), h('span', { class: 'muted small sec-note', text: 'Unneeded stock out, important stock in' })),
        h('div', { class: 'lever-grid' },
          leverCol('out', 'Kept out', 'Never reordered. Cleared to free cash.', lv.out),
          leverCol('thin', 'Kept thin', 'Ordered with a small buffer.', lv.thin),
          leverCol('in', 'Kept in', 'Always stocked. Stars get extra.', lv.in)),
        h('div', { class: 'habits' }, lv.habits.map((x, i) => h('span', null, h('b', null, count('hb' + i, x.n, String)), x.title)))),
      h('section', { class: 'panel c7' },
        h('div', { class: 'sec-head' }, h('h2', { text: `${state.products.length} products, one dot each` }), h('span', { class: 'muted small sec-note', text: 'Tap a dot to see why' })),
        dotField(q)),
      h('section', { class: 'panel c5' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'What WOKO changed' }), state.log.length ? h('span', { class: 'muted small', text: 'newest first' }) : null),
        feed()),
      h('section', { class: 'panel c5' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'EQI day by day' }), h('span', { class: 'muted small', text: 'dashed line: EQI state' })),
        eqiChart()),
      h('section', { class: 'panel c7' },
        h('div', { class: 'sec-head' }, h('h2', { text: 'Badges' }), h('span', { class: 'muted small', text: `${bs.filter((b) => b.got).length} of ${bs.length}` })),
        h('ul', { class: 'badges' }, bs.map((b) => h('li', { class: b.got ? 'got' : null },
          h('span', { class: 'medal' }, icon('medal', 'ic')), h('b', { text: b.name }), h('small', { text: b.how })))))),
  ];
};

// ---------- Money: every leak, the sum, and the fix ----------
const minus = (n) => (n < 0 ? '−₹' + E.fmt(-n) : '₹' + E.fmt(n));
const signed = (n) => (n < 0 ? '−₹' : '+₹') + E.fmt(Math.abs(n));
function sumRows(rows, total, totalLabel, bad) {
  return h('div', { class: 'sum' },
    rows.map(([label, v]) => h('div', { class: 'sum-row' }, h('span', { text: label }), h('b', { text: typeof v === 'number' ? minus(v) : v }))),
    h('div', { class: 'sum-row total' + (bad ? ' bad' : ' good') }, h('span', { text: totalLabel }), h('b', { text: total })));
}
function fixBox(title, lines, btn, onapply) {
  return h('div', { class: 'fix' },
    h('div', { class: 'fix-head' }, icon('check', 'ic sm'), h('b', { text: 'Fix' })),
    h('p', { text: title }),
    lines.map((l) => h('div', { class: 'fix-line' }, h('span', { text: l[0] }), h('b', { text: l[1] }))),
    btn ? h('button', { class: 'ghost sm', disabled: play.on, onclick: (e) => onapply(e) }, btn) : null);
}
function fixAndClose(kind, pid) {
  return (e) => {
    const card = e.currentTarget.closest('.leak');
    const go2 = () => {
      const before = E.eqi(state).score;
      const msg = E.applyFix(state, kind, pid);
      if (!msg) { render(); return; }
      const d = E.eqi(state).score - before;
      if (d) gainFx = { n: d, at: performance.now() };
      toast(msg);
      changed();
      setTimeout(render, 1500);
    };
    if (card && !reduce.matches) { card.classList.add('leaving'); setTimeout(go2, 320); } else go2();
  };
}
function leakCard(kind, x) {
  const p = x.p;
  const head = (sub, cls) => h('header', null,
    h('button', { class: 't', onclick: () => openSide({ type: 'product', id: p.id }) }, p.name, h('small', { text: E.sup(state, p.sup).name })),
    h('span', { class: 'chip ' + cls, text: sub }));
  if (kind === 'losing') return h('article', { class: 'leak losing' },
    head(x.why || 'Loses money', 'bad'),
    sumRows(x.sale.lines.map((l) => [l.label, l.v]), minus(x.per) + ' per sale', 'Left from one sale', x.per < 0),
    h('p', { class: 'calc' }, `${minus(x.per)} × about ${x.units} sold a month = `, h('b', { class: 't-bad', text: minus(-x.monthLoss) + ' a month' })),
    fixBox(x.fix.title, [
      ['New profit per sale', '₹' + E.fmt(x.newPer)],
      [`× ${x.units} a month`, signed(x.newMonth) + ' a month'],
      ['Break-even price today', '₹' + E.fmt(x.breakEven)],
    ], 'Apply fix', fixAndClose('losing', p.id)));
  if (kind === 'dead') return h('article', { class: 'leak dead' },
    head(`No sale in ${x.days} days`, 'off'),
    sumRows([['In stock', `${p.stock} pcs`], ['Cost each', '₹' + E.fmt(p.cost)]], '₹' + E.fmt(x.value), 'Cash stuck', true),
    h('p', { class: 'calc' }, 'Holding it costs about ', h('b', { text: '₹' + E.fmt(x.hold) + ' a month' }), ' (money at 1% a month).'),
    fixBox('Clear it at 30% off, or put it in hampers. WOKO never reorders it.', [
      [`${p.stock} × ₹${E.fmt(x.clear)} sale price`, '₹' + E.fmt(x.back) + ' back'],
      ['Above what it cost', '+₹' + E.fmt(x.above)],
    ], 'Cleared', fixAndClose('dead', p.id)));
  if (kind === 'over') return h('article', { class: 'leak over' },
    head(`${x.months.toFixed(1)} months to sell off`, 'warn'),
    sumRows([['In stock', `${p.stock} pcs`], ['Needed until next refill', `${x.need} pcs`], ['Extra', `${x.extra} pcs`], ['Cost each', '₹' + E.fmt(p.cost)]], '₹' + E.fmt(x.value), 'Cash stuck in extra', true),
    fixBox('Run a 10% offer on the extra. WOKO skips it in orders until it is back in range.', [
      [`${x.extra} × ₹${E.fmt(x.offer)} offer price`, '₹' + E.fmt(x.back) + ' back'],
    ], 'Done, sold', fixAndClose('over', p.id)));
  return h('article', { class: 'leak out' },
    head(x.coming ? `${x.coming} on the way` : 'In the next order', x.coming ? 'ok' : 'bad'),
    sumRows([['Usually sells', `${x.daily.toFixed(1)} a day`], ['Profit per sale', '₹' + E.fmt(x.per)], ['Days in a week', '× 7']], '₹' + E.fmt(x.week) + ' a week', 'Profit missed while at zero', true),
    fixBox(x.coming ? 'Refill already ordered. WOKO keeps more safety stock for it next time.' : 'WOKO puts it in the next grouped order and brings that order forward if needed.', [], null));
}
function leakGroup(id, title, sub, total, list, kind) {
  return h('section', { class: 'leak-group', id: 'lk-' + id },
    h('div', { class: 'lg-head' },
      h('div', null, h('h2', { text: title }), h('p', { class: 'muted small', text: sub })),
      list.length ? h('b', { class: 'lg-total', text: total }) : null),
    list.length ? h('div', { class: 'leaks' }, list.map((x) => leakCard(kind, x)))
      : h('div', { class: 'none' }, icon('check', 'ic sm'), 'No leak here right now.'));
}
SCREENS.money = function () {
  const L = E.leaks(state);
  const parts = [['losing', 'Selling at a loss', 'bg-loser'], ['outs', 'Sold out', 'bg-out'], ['dead', 'Dead stock', 'bg-dead'], ['over', 'Too much stock', 'bg-slow']];
  return [
    h('div', { class: 'head' }, h('div', null, h('h1', { text: 'Where money leaks' }),
      h('p', { text: 'Each leak shows the sum line by line and one fix. Apply a fix and WOKO plans around it.' })),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Money view' },
        [['leaks', 'Leaks'], ['hampers', 'Hampers'], ['fest', 'Festivals']].map(([k, t]) =>
          h('button', { 'aria-pressed': String(ui.moneyTab === k), text: t, onclick: () => { ui.moneyTab = k; render(); } })))),
    ui.moneyTab === 'hampers' ? hampers() : ui.moneyTab === 'fest' ? festivals() : [
      h('section', { class: 'panel money-sum' },
        h('div', { class: 'ms-cells' },
          h('div', null, h('span', { text: 'Leaking now' }), h('b', { class: 't-bad' }, count('ms1', L.perMonth)), h('small', { text: 'a month' })),
          h('div', null, h('span', { text: 'Cash you can get back' }), h('b', null, count('ms2', L.cashBack)), h('small', { text: 'one time' })),
          h('div', null, h('span', { text: 'Profit after the price fixes' }), h('b', { class: 't-ok' }, count('ms3', L.gainMonth, (n) => '+' + rs(n))), h('small', { text: 'a month' }))),
        h('div', { class: 'stack', role: 'img', 'aria-label': 'What the monthly leak is made of' },
          parts.map(([k, , cls]) => h('span', { class: cls, style: { flexGrow: String(Math.max(0.002, L.month[k] / Math.max(1, L.perMonth))) } }))),
        h('div', { class: 'split' }, parts.map(([k, label, cls]) =>
          h('a', { href: '#money', onclick: (e) => { e.preventDefault(); document.getElementById('lk-' + k)?.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); } },
            h('span', null, h('i', { class: cls }), label), h('b', null, count('msp-' + k, L.month[k]), h('small', { text: ' /mo' })))))),
      leakGroup('losing', 'Selling at a loss', 'Every sale of these loses money. WOKO already stopped reordering them.', minus(-L.month.losing) + ' a month', L.losing, 'losing'),
      leakGroup('outs', 'Profit lost to sell-outs', 'Customers ask, the shelf is empty.', minus(-L.month.outs) + ' a month', L.outs, 'outs'),
      leakGroup('dead', 'Cash stuck in dead stock', 'No sale in 60+ days. Money sits on the shelf.', '₹' + E.fmt(L.dead.reduce((n, x) => n + x.value, 0)) + ' stuck', L.dead, 'dead'),
      leakGroup('over', 'Too much stock', 'More than needed until the next refill.', '₹' + E.fmt(L.over.reduce((n, x) => n + x.value, 0)) + ' stuck', L.over, 'over'),
    ],
  ];
};
function leakMini() {
  const L = E.leaks(state);
  const rows = [['losing', 'Selling at a loss', L.losing.length], ['outs', 'Sold out', L.outs.length], ['dead', 'Dead stock', L.dead.length], ['over', 'Too much stock', L.over.length]];
  return [
    h('div', { class: 'sec-head' }, h('h2', { text: 'Money leaking' }), h('span', { class: 'muted small', text: 'a month' })),
    h('div', { class: 'leak-big t-bad' }, count('lm', L.perMonth)),
    h('ul', { class: 'leak-mini' }, rows.map(([k, label, n]) => h('li', null,
      h('span', null, label, h('small', { text: n ? `${n} product${n === 1 ? '' : 's'}` : 'none' })),
      h('b', { text: L.month[k] ? '₹' + E.fmt(L.month[k]) : '—' })))),
    h('button', { class: 'ghost wide', onclick: () => { ui.moneyTab = 'leaks'; go('money'); } }, 'See every fix, with the sums', icon('arrow', 'ic sm'))];
}

// ---------- home pieces ----------
function kpi(label, value) { return h('div', { class: 'kpi' }, h('span', { text: label }), h('b', null, value)); }
function weekAhead() {
  const pv = previews();
  const days = Array.from({ length: 7 }, (_, k) => ({ t: state.now + k * E.DAY, ev: [] }));
  for (const s of state.suppliers) {
    const { at } = pv.get(s.id);
    const d = days.find((x) => x.t === at);
    if (d) d.ev.push({ kind: 'out', text: s.name, id: s.id });
  }
  for (const po of state.pos) if (po.status === 'sent') {
    const d = days.find((x) => po.arrive >= x.t && po.arrive < x.t + E.DAY);
    if (d) d.ev.push({ kind: 'in', text: E.sup(state, po.sup).name, po: po.id });
  }
  return h('div', { class: 'week' }, days.map((d, i) => h('div', { class: 'day' + (i === 0 ? ' today-col' : '') },
    h('header', null, h('span', { text: i === 0 ? 'Today' : E.dateText(d.t, { weekday: 'short' }) }), h('b', { text: E.dateText(d.t, { day: 'numeric' }) })),
    d.ev.length ? d.ev.map((e) => h('button', { class: 'ev ' + e.kind, title: e.text,
      onclick: () => (e.po ? openSide({ type: 'po', id: e.po }) : openSide({ type: 'supplier', id: e.id })) },
      icon(e.kind === 'out' ? 'send' : 'inbox'), h('span', { text: e.text.split(' ')[0] })))
      : h('span', { class: 'empty-day', text: 'Quiet day' }))));
}
function feed() {
  if (!state.log.length) return h('div', { class: 'empty' }, icon('play'), 'Press Play 4 weeks to watch orders go out and goods come in.');
  const ico = { order: 'send', in: 'inbox', skip: 'skip', held: 'alert', out: 'alert', you: 'check', eqi: 'target' };
  return h('ul', { class: 'feed' }, state.log.slice(0, 8).map((e) => {
    const k = e.t + '|' + e.msg;
    const fresh = !seenLog.has(k);
    seenLog.add(k);
    return h('li', { class: e.kind + (fresh && state.tally.days ? ' enter' : '') },
      h('span', { class: 'dot' }, icon(ico[e.kind] || 'info', 'ic sm')),
      h('span', null, e.msg, h('small', { text: E.dateText(e.t) })));
  }));
}

// ---------- products ----------
function sortHead(label, k, right, extra) {
  const on = ui.sort === k;
  return h('th', { class: [right ? 'r' : '', extra || ''].join(' ').trim() || null }, h('button', { 'aria-sort': on ? (ui.dir > 0 ? 'ascending' : 'descending') : null,
    onclick: () => { if (ui.sort === k) ui.dir = -ui.dir; else { ui.sort = k; ui.dir = k === 'profit' || k === 'coming' ? -1 : 1; } render(); } },
  label, on ? h('span', { text: ui.dir > 0 ? '↑' : '↓' }) : icon('sort', 'ic sm')));
}
function productTable(rows) {
  const pv = previews();
  return h('div', { class: 'panel flush' }, h('table', { class: 'tbl' },
    h('thead', null, h('tr', null, sortHead('Product', 'name'), h('th', { class: 'opt' }, h('span', { text: 'Group' })), sortHead('Stock', 'stock'),
      sortHead('Lasts', 'days'), sortHead('Coming', 'coming', true, 'opt'), sortHead('Profit / sale', 'profit', true), h('th', { class: 'opt' }, h('span', { text: 'Next order' })))),
    h('tbody', null, rows.map(({ p, t, grp }) => {
      const s = E.sup(state, p.sup);
      const stopped = E.COVER[grp] === 0;
      const up = E.unitProfit(p);
      return h('tr', { class: side && side.type === 'product' && side.id === p.id ? 'sel' : null, tabindex: 0,
        onclick: () => openSide({ type: 'product', id: p.id }), onkeydown: (e) => { if (e.key === 'Enter') openSide({ type: 'product', id: p.id }); } },
      h('td', null, h('div', { class: 'pname', text: p.name }), h('div', { class: 'psub', text: s.name })),
      h('td', { class: 'opt' }, h('span', { class: 'pill g-' + grp }, h('i'), groupName[grp] || grp)),
      h('td', null, h('div', { class: 'stockcell' }, h('span', { class: 'small', text: `${p.stock} in stock` }), h('span', { class: 'small muted', text: stopped ? '' : `aim ${t.S}` }),
        bar('p' + p.id, p.stock / Math.max(1, t.S), stockState(p, t, grp), stopped ? null : t.rp / Math.max(1, t.S), true))),
      h('td', null, daysChip(p, t, grp)),
      h('td', { class: 'r opt', text: p.onOrder ? String(p.onOrder) : '·' }),
      h('td', { class: 'r' }, h('b', { class: up <= 0 ? 't-bad' : null, text: rs(up) })),
      h('td', { class: 'small muted opt', text: stopped ? 'Stopped' : E.dateText(pv.get(s.id).at) }));
    }))));
}
function productRow({ p, t, grp }) {
  const s = E.sup(state, p.sup);
  const stopped = E.COVER[grp] === 0;
  return h('button', { class: 'prow', onclick: () => openSide({ type: 'product', id: p.id }) },
    h('div', { style: { minWidth: '0' } }, h('div', { class: 'pname', text: p.name }),
      h('div', { class: 'psub', text: `${s.name} · ${p.stock} in stock${p.onOrder ? ` · ${p.onOrder} coming` : ''}` })),
    daysChip(p, t, grp),
    bar('p' + p.id, p.stock / Math.max(1, t.S), stockState(p, t, grp), stopped ? null : t.rp / Math.max(1, t.S), true));
}

// ---------- orders ----------
function runCard({ s, at, run }) {
  const n = run.lines.filter((l) => !l.held).length;
  return h('div', { class: 'card', role: 'button', tabindex: 0, onclick: () => openSide({ type: 'supplier', id: s.id }) },
    h('div', { class: 'l1' }, h('span', { text: `${E.dateText(at)} · ${relDay(at)}` }), h('span', { text: cycleText(s.cycle) })),
    h('div', { class: 'l2', text: s.name }),
    h('div', { class: 'l3', text: run.status === 'skip' ? 'Probably skipped: nothing urgent' : `About ${n} products · ${rs(run.net)}` }),
    h('div', { class: 'act' }, h('button', { class: 'ghost sm', onclick: (e) => { e.stopPropagation(); orderNow(s); } }, 'Order now')));
}
function poCard(po) {
  const s = E.sup(state, po.sup);
  const n = po.lines.filter((l) => !l.held).length;
  const when = po.status === 'sent' ? `due ${E.dateText(po.arrive)} · ${relDay(po.arrive)}` : po.status === 'received' ? `arrived ${E.dateText(po.got)} in ${Math.round((po.got - po.sent) / E.DAY)} days` : `made ${E.dateText(po.date)}`;
  const tags = [po.early && 'brought forward', po.discount && `${s.tier.pct}% bulk off`, po.manual && 'by hand', po.status === 'held' && 'held', po.lines.some((l) => l.topUp) && 'topped up'].filter(Boolean);
  return h('button', { class: 'card' + (side && side.type === 'po' && side.id === po.id ? ' sel' : ''), onclick: () => openSide({ type: 'po', id: po.id }) },
    h('div', { class: 'l1' }, h('span', { text: po.id }), h('span', { text: when })),
    h('div', { class: 'l2', text: s.name }),
    h('div', { class: 'l3', text: `${n} products · ${rs(po.net)}` }),
    tags.length ? h('div', { class: 'tags' }, tags.map((t) => h('span', { text: t }))) : null);
}
function orderNow(s) {
  const run = E.placeRun(state, s, state.now, { manual: true });
  toast(run.status === 'skip' ? `${s.name}: nothing needed right now` : run.status === 'sent' ? `${run.id} sent to ${s.name}` : `${run.id} ready to send`);
  if (run.status !== 'skip') { ui.ordersTab = run.status === 'sent' ? 'way' : 'ready'; side = { type: 'po', id: run.id }; }
  changed();
}
function copy(text) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Copied. Paste it in WhatsApp.'), () => toast('This browser blocked copying'));
  else toast('Copying is not available here');
}

// ---------- suppliers ----------
function supplierTable(cards) {
  const head = (label, k, right, extra) => h('th', { class: [right ? 'r' : '', extra || ''].join(' ').trim() || null }, k ? h('button', { 'aria-sort': ui.sSort === k ? 'ascending' : null, onclick: () => { ui.sSort = k; render(); } }, label, icon('sort', 'ic sm')) : h('span', { text: label }));
  return h('div', { class: 'panel flush' }, h('table', { class: 'tbl' },
    h('thead', null, h('tr', null, head('Supplier', 'name'), head('Score', 'score', true), head('On time', 'ontime', true), head('Promised / real', null, true), head('WOKO uses', 'lead', true), head('Orders', null, false, 'opt'), head('Capacity this month', null, false, 'opt'))),
    h('tbody', null, cards.map((c) => {
      const s = c.s, used = c.used / s.capacity;
      return h('tr', { class: side && side.type === 'supplier' && side.id === s.id ? 'sel' : null, tabindex: 0,
        onclick: () => openSide({ type: 'supplier', id: s.id }), onkeydown: (e) => { if (e.key === 'Enter') openSide({ type: 'supplier', id: s.id }); } },
      h('td', null, h('div', { class: 'pname', text: s.name }), h('div', { class: 'psub', text: s.craft })),
      h('td', { class: 'r' }, h('span', { class: 'chip ' + (c.score >= 80 ? 'ok' : c.score >= 60 ? 'warn' : 'bad'), text: String(c.score) })),
      h('td', { class: 'r', text: pct(c.onTime) }),
      h('td', { class: 'r', text: `${s.promised} / ${c.avg.toFixed(1)} d` }),
      h('td', { class: 'r' }, h('b', { text: `${c.lead.days} days` })),
      h('td', { class: 'small opt', text: `${cycleText(s.cycle)}, ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][s.day]}` }),
      h('td', { class: 'opt' }, h('div', { class: 'stockcell' }, h('span', { class: 'small', text: `${c.used} of ${s.capacity}` }), h('span'),
        bar('s' + s.id, used, used > 0.9 ? 'bad' : used > 0.7 ? 'warn' : 'ok', null, true))));
    }))));
}
function supplierRow(c) {
  const s = c.s;
  return h('button', { class: 'prow', onclick: () => openSide({ type: 'supplier', id: s.id }) },
    h('div', { style: { minWidth: '0' } }, h('div', { class: 'pname', text: s.name }),
      h('div', { class: 'psub', text: `On time ${pct(c.onTime)} · WOKO uses ${c.lead.days} days · ${cycleText(s.cycle)}` })),
    h('span', { class: 'chip ' + (c.score >= 80 ? 'ok' : c.score >= 60 ? 'warn' : 'bad'), text: String(c.score) }));
}

// ---------- ideas ----------
function festivals() {
  const list = E.festivalPlan(state);
  if (!list.length) return h('div', { class: 'panel empty' }, 'No festivals left in the plan.');
  return h('div', { class: 'cols-auto' }, list.map((f) => {
    const urgent = f.bySup.filter((x) => x.daysLeft >= 0).sort((a, b) => a.daysLeft - b.daysLeft)[0];
    return h('section', { class: 'panel fest' },
      h('h2', { text: f.name }),
      h('div', { class: 'when', text: `${E.dateText(f.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${relDay(f.date)}${urgent ? ` · first order ${relDay(urgent.orderBy)}` : ''}` }),
      h('ul', null, f.bySup.slice(0, 5).map((x) => h('li', null,
        h('span', null, x.s.name, h('span', { class: 'muted', text: ` +${x.extra} pcs` })),
        h('span', { class: x.daysLeft < 0 ? 't-bad' : x.daysLeft <= 7 ? 't-warn' : 'muted', text: x.daysLeft < 0 ? 'missed' : x.daysLeft === 0 ? 'order today' : `by ${E.dateText(x.orderBy)}` })))));
  }));
}
function hampers() {
  const list = E.hampers(state);
  if (!list.length) return h('div', { class: 'panel empty' }, icon('check'), 'No stuck stock worth bundling right now.');
  return h('div', { class: 'cols-auto' }, list.map((x) => h('section', { class: 'panel hamper' },
    h('div', { class: 'sec-head' }, h('h2', { text: `${x.lead.name} hamper` }), h('span', { class: 'price', text: rs(x.price) })),
    h('div', { class: 'bundle' }, x.items.map((q, i) => h('span', { class: i === 0 ? 'lead' : null, text: q.name }))),
    h('div', { class: 'facts' },
      h('div', null, h('span', { text: 'Profit each' }), h('b', { text: rs(x.profit) })),
      h('div', null, h('span', { text: 'Cash freed' }), h('b', { text: rs(x.freed) })),
      h('div', null, h('span', { text: 'Can make' }), h('b', { text: String(x.can) })),
      h('div', null, h('span', { text: 'Separately' }), h('b', { text: rs(x.full) }))))));
}

// ---------- side panel (laptop) / bottom sheet (phone) ----------
function openSide(v) {
  ui.showScript = false;
  side = v;
  render();
}
function closeSide() {
  const el = document.getElementById('side');
  el.classList.remove('open');
  document.getElementById('scrim').classList.remove('open');
  document.getElementById('app').classList.remove('has-side');
  side = null;
  setTimeout(() => { if (!side) { el.hidden = true; document.getElementById('scrim').hidden = true; render(); } }, reduce.matches ? 0 : 300);
}
function drawSide() {
  const el = document.getElementById('side'), scrim = document.getElementById('scrim');
  if (!side) return;
  let body;
  if (side.type === 'product') body = productDetail(E.prod(state, side.id));
  else if (side.type === 'po') body = poDetail(state.pos.find((p) => p.id === side.id));
  else body = supplierDetail(E.sup(state, side.id));
  if (!body) { side = null; return; }
  el.replaceChildren(h('div', { class: 'grab' }), body);
  if (el.hidden) {
    el.hidden = false; scrim.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('open'); scrim.classList.add('open'); }));
  }
  document.getElementById('app').classList.toggle('has-side', big.matches);
}
function sideHead(title, sub) {
  return h('div', { class: 'side-head' }, h('div', null, h('h3', { text: title }), sub ? h('p', { text: sub }) : null),
    h('button', { class: 'ghost icon', 'aria-label': 'Close', onclick: closeSide }, icon('x')));
}
function fact(label, value) { return h('div', null, h('span', { text: label }), h('b', null, value)); }
function field(label, sub, control) { return h('label', { class: 'field' }, h('span', null, label, sub ? h('small', { text: sub }) : null), control); }
function num(value, min, max, onset, stepv = 1) {
  return h('input', { type: 'number', inputmode: 'numeric', value, min, max, step: stepv,
    onchange: (e) => { const v = Number(e.target.value); if (Number.isFinite(v)) onset(Math.min(max, Math.max(min, Math.round(v)))); else e.target.value = value; } });
}

function productDetail(p) {
  if (!p) return null;
  const g = E.classify(state)[p.id];
  const t = E.targets(state, p, g);
  const s = E.sup(state, p.sup);
  const up = E.unitProfit(p);
  const stopped = E.COVER[g] === 0;
  const next = previews().get(s.id).at;
  const why = stopped
    ? (g === 'loser' ? `Loses ${rs(-up)} on every sale${p.lossWhy ? ': ' + p.lossWhy.toLowerCase() : ''}. WOKO has stopped ordering it.` : 'No sale in 60+ days. WOKO stopped ordering it. Put it in a hamper to free the cash.')
    : `Next ${s.name} order goes out ${relDay(next)} (${E.dateText(next)}). Goods take about ${t.lead} days and the order after that comes ${t.gap} days later, so WOKO fills this up to about ${t.S}, counting what is already on the way.`;
  return h('div', null,
    sideHead(p.name, s.name),
    h('div', { class: 'pills' }, h('span', { class: 'pill g-' + g }, h('i'), E.GROUP_TEXT[g]),
      h('span', { class: 'pill peq-' + E.eqi(state).status[p.id] }, icon('target', 'ic sm'), 'EQI: ' + E.EQI_STATUS[E.eqi(state).status[p.id]])),
    spark(p),
    h('div', { class: 'legend-line' }, h('span', null, h('i'), 'sold per week'), h('span', null, h('i', { class: 'f' }), 'WOKO forecast')),
    h('div', { class: 'why', text: why }),
    g === 'loser' ? lossDetail(p) : null,
    h('div', { class: 'facts' },
      fact('In stock', `${p.stock}${p.onOrder ? `  +${p.onOrder} coming` : ''}`),
      fact('Sells per day now', t.daily.toFixed(1)),
      fact('Danger line', String(t.rp)),
      fact('Safety stock', String(t.safety)),
      fact('Cost / price', `${rs(p.cost)} / ${rs(p.price)}`),
      fact('Profit per sale', h('span', { class: up <= 0 ? 't-bad' : null, text: `${rs(up)} (${pct(up / p.price)})` }))),
    h('div', { class: 'form' }, field('Minimum level', 'WOKO never plans below this', num(p.min, 0, 999, (v) => { p.min = v; toast(`Minimum set to ${v}`); changed(); }))));
}
function lossDetail(p) {
  const x = E.leaks(state).losing.find((y) => y.p.id === p.id);
  if (!x) return null;
  return h('div', { class: 'leak losing in-side' },
    sumRows(x.sale.lines.map((l) => [l.label, l.v]), minus(x.per) + ' per sale', 'Left from one sale', x.per < 0),
    fixBox(x.fix.title, [['New profit per sale', '₹' + E.fmt(x.newPer)], [`× ${x.units} a month`, signed(x.newMonth) + ' a month']], 'Apply fix', fixAndClose('losing', p.id)));
}
function spark(p) {
  const hist = p.hist.slice(-16), fc = E.forecastWeeks(state, p, 6);
  const all = [...hist, ...fc];
  const max = Math.max(1, ...all);
  const W = 400, H = 96, n = all.length - 1;
  const pt = (v, i) => [(i / n) * W, H - (v / max) * (H - 10) - 5];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'spark'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Weekly sales for 16 weeks and the forecast for the next 6');
  const defs = document.createElementNS(NS, 'defs'), lg = document.createElementNS(NS, 'linearGradient');
  lg.setAttribute('id', 'sg'); lg.setAttribute('x1', '0'); lg.setAttribute('x2', '0'); lg.setAttribute('y1', '0'); lg.setAttribute('y2', '1');
  for (const [o, c] of [['0', 'rgba(23,21,15,.14)'], ['1', 'rgba(23,21,15,0)']]) { const st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', o); st.setAttribute('stop-color', c); lg.append(st); }
  defs.append(lg);
  const hp = hist.map(pt);
  const area = document.createElementNS(NS, 'path'); area.setAttribute('class', 'a');
  area.setAttribute('d', `M${hp.map((q) => q.join(',')).join(' L')} L${hp.at(-1)[0]},${H} L0,${H} Z`);
  const a = document.createElementNS(NS, 'polyline'); a.setAttribute('class', 'h'); a.setAttribute('points', hp.map((q) => q.join(',')).join(' '));
  const b = document.createElementNS(NS, 'polyline'); b.setAttribute('class', 'f');
  b.setAttribute('points', [hist.at(-1), ...fc].map((v, i) => pt(v, i + hist.length - 1).join(',')).join(' '));
  svg.append(defs, area, a, b);
  return svg;
}
function poDetail(po) {
  if (!po) return null;
  const s = E.sup(state, po.sup);
  const msg = E.poMessage(state, po), script = E.callScript(state, po);
  const status = { ready: 'Ready to send', held: 'Held by a guard rail', sent: 'On the way', received: 'Received', skip: 'Skipped' }[po.status];
  return h('div', null,
    sideHead(`${po.id} · ${s.name}`, `${status}${po.early ? ' · brought forward' : ''}${po.manual ? ' · placed by hand' : ''}`),
    h('div', { class: 'facts' },
      fact('Made', E.dateText(po.date)),
      fact(po.status === 'received' ? 'Arrived' : 'Due', po.status === 'received' ? E.dateText(po.got) : po.arrive ? E.dateText(po.arrive) : 'after sending'),
      fact('Total', rs(po.net)),
      fact('Bulk discount', po.discount ? rs(po.discount) : 'none')),
    h('ul', { class: 'items' }, po.lines.map((l) => h('li', null,
      h('span', null, E.prod(state, l.pid).name, l.held ? h('small', { class: 't-warn', text: 'held: unusual spike' }) : l.topUp ? h('small', { text: 'top-up' }) : l.critical ? h('small', { class: 't-bad', text: 'urgent' }) : null),
      h('b', { text: `× ${l.qty}` })))),
    po.notes.length ? h('div', { class: 'notes' }, po.notes.map((n) => h('div', null, icon('info', 'ic sm'), h('span', { text: n })))) : null,
    po.status === 'received' ? null : h('div', { class: 'actions' },
      h('button', { class: 'ghost', onclick: () => copy(msg) }, icon('copy', 'ic sm'), 'Copy WhatsApp text'),
      h('a', { class: 'ghost', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener noreferrer' }, icon('chat', 'ic sm'), 'Open WhatsApp'),
      h('button', { class: 'ghost', 'aria-expanded': String(ui.showScript), onclick: () => { ui.showScript = !ui.showScript; render(); } }, icon('phone', 'ic sm'), ui.showScript ? 'Hide call script' : 'Call script'),
      po.status === 'ready' || po.status === 'held' ? h('button', { class: 'ghost', onclick: () => { E.sendPO(state, po, state.now); toast(`${po.id} marked as sent`); ui.ordersTab = 'way'; changed(); } }, icon('check', 'ic sm'), 'Mark sent') : null),
    ui.showScript ? h('pre', { class: 'script', text: script }) : null);
}
function supplierDetail(s) {
  if (!s) return null;
  const c = E.scorecard(state).find((x) => x.s.id === s.id);
  const pv = previews().get(s.id);
  const items = state.products.filter((p) => p.sup === s.id).length;
  return h('div', null,
    sideHead(s.name, `${s.craft} · ${items} products · score ${c.score}`),
    h('div', { class: 'facts' },
      fact('On time', pct(c.onTime)),
      fact('Promised / real', `${s.promised} / ${c.avg.toFixed(1)} days`),
      fact('WOKO plans with', `${c.lead.days} days`),
      fact('Returns', pct(s.quality)),
      fact('Minimum order', rs(s.mov)),
      fact('Bulk discount', `${s.tier.pct}% above ${lakh(s.tier.at)}`)),
    h('div', { class: 'why', text: `${c.lead.source}. Next order ${relDay(pv.at)} (${E.dateText(pv.at)}): ${pv.run.status === 'skip' ? 'probably skipped, nothing urgent.' : `about ${pv.run.lines.filter((l) => !l.held).length} products, ${rs(pv.run.net)}.`}` }),
    h('b', { class: 'small', text: 'Last deliveries (days)' }),
    h('div', { class: 'hist' }, s.deliveries.map((d) => h('span', { class: d > s.promised ? 'late' : d < s.promised ? 'early' : null, text: String(d) }))),
    h('div', { class: 'form' },
      field('Delivery time you expect', 'Days from order to goods in hand', num(s.promised, 1, 120, (v) => { s.promised = v; toast(`${s.name}: ${v} days`); changed(); })),
      field('Order cycle', null, h('select', { 'aria-label': 'Order cycle', onchange: (e) => { s.cycle = Number(e.target.value); changed(); } },
        [[7, 'Weekly'], [14, 'Every 2 weeks'], [30, 'Monthly']].map(([v, t]) => h('option', { value: v, selected: s.cycle === v, text: t })))),
      field('Order day', null, h('select', { 'aria-label': 'Order day', onchange: (e) => { s.day = Number(e.target.value); changed(); } },
        ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, k) => h('option', { value: k, selected: s.day === k, text: d })))),
      field('Use my number only', 'Ignore what WOKO learned', h('input', { type: 'checkbox', class: 'bx-toggle', checked: s.lock, 'aria-label': 'Use my number only', onchange: (e) => { s.lock = e.target.checked; changed(); } }))),
    h('div', { class: 'actions' }, h('button', { class: 'ghost', onclick: () => orderNow(s) }, icon('send', 'ic sm'), 'Order now')));
}
document.getElementById('scrim').addEventListener('click', closeSide);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side) closeSide(); });

// ---------- start ----------
const logo = document.createElementNS(NS, 'svg');
logo.setAttribute('viewBox', '0 0 24 24'); logo.setAttribute('aria-hidden', 'true');
const lp = document.createElementNS(NS, 'path'); lp.setAttribute('d', ICONS.logo); lp.setAttribute('fill', 'none'); lp.setAttribute('stroke', '#FD6D03');
lp.setAttribute('stroke-width', '2.4'); lp.setAttribute('stroke-linecap', 'round'); lp.setAttribute('stroke-linejoin', 'round');
logo.append(lp);
document.querySelector('.brand .mark').append(logo);
document.getElementById('gear').append(icon('gear'));
document.getElementById('inside').prepend(icon('info', 'ic sm'));
document.getElementById('nav').replaceChildren(h('span', { class: 'nav-ind' }), ...FEATURES.screens.filter((s) => s.nav).map((s) =>
  h('a', { href: '#' + s.id, 'data-id': s.id }, icon(s.icon), h('span', { text: s.label }))));
go(location.hash.slice(1) || 'home');
if (document.fonts) document.fonts.ready.then(placeIndicator);
