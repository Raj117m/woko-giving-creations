// WOKO screens. Builds every element with createElement/textContent:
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
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h4v16H7z M14 4h4v16h-4z',
};
function icon(name, cls = 'ic') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}
const rs = (n) => '₹' + E.fmt(n);
const pct = (x) => Math.round(x * 100) + '%';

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
let filter = { q: '', g: 'all' };
let sheetView = null;
let play = { on: false, left: 0, total: 28, timer: 0 };

// ---------- render loop: one draw per frame at most ----------
let queued = false;
function render() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; draw(); });
}
function draw() {
  const main = document.getElementById('main');
  const keepFocus = document.activeElement && document.activeElement.id === 'search';
  const build = SCREENS[screen] || SCREENS.home;
  main.replaceChildren(build());
  if (keepFocus) { const s = document.getElementById('search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }
  document.getElementById('today').textContent = E.dateText(state.now, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (state.tally.days ? ` · day ${state.tally.days}` : '');
  for (const a of document.querySelectorAll('#nav a')) a.toggleAttribute('aria-current', a.dataset.id === screen) && a.setAttribute('aria-current', 'page');
  drawSheet();
}

function go(id) {
  screen = FEATURES.screens.some((s) => s.id === id) ? id : 'home';
  if (location.hash.slice(1) !== screen) history.replaceState(null, '', '#' + screen);
  render();
  document.getElementById('main').focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', () => go(location.hash.slice(1)));

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1800);
}

// ---------- autopilot playback ----------
function togglePlay() {
  if (play.on) { play.on = false; clearTimeout(play.timer); render(); return; }
  play = { on: true, left: 28, total: 28, timer: 0 };
  tick();
}
function tick() {
  if (!play.on) return;
  const events = E.step(state);
  play.left--;
  for (const e of events) if (e.kind === 'order') { toast(e.msg.split(':')[0]); break; }
  save(); render();
  if (play.left <= 0) { play.on = false; toast('4 weeks done. See Orders and Suppliers.'); render(); return; }
  play.timer = setTimeout(tick, matchMedia('(prefers-reduced-motion: reduce)').matches ? 60 : 260);
}

// ---------- screens ----------
const SCREENS = {
  home() {
    const m = E.cashMeter(state);
    const al = E.alerts(state);
    const total = Math.max(1, m.total);
    const seg = (v, cls) => h('span', { class: cls, style: { width: (v / total) * 100 + '%' } });
    const weeks = state.weeks.slice(-8);
    const maxLost = Math.max(1, ...weeks.map((w) => w.lost));
    return h('div', null,
      h('h1', { text: 'Never too little, never too much.' }),
      h('p', { class: 'sub', text: `${state.products.length} handcrafted products · ${state.suppliers.length} artisan suppliers · autopilot ${state.settings.autopilot ? 'ON' : 'OFF'}` }),
      h('div', { class: 'grid two' },
        h('section', { class: 'card' },
          h('h2', { text: 'Cash sitting in stock' }),
          h('div', { class: 'meter-big num', text: rs(m.total) }),
          h('div', { class: 'stack', role: 'img', 'aria-label': 'Stock value split' },
            seg(m.healthy, 'bg-ok'), seg(m.slow, 'bg-slow'), seg(m.dead, 'bg-dead'), seg(m.loser, 'bg-loser')),
          h('div', { class: 'legend' },
            h('span', null, h('i', { class: 'bg-ok' }), `Selling well ${rs(m.healthy)}`),
            h('span', null, h('i', { class: 'bg-slow' }), `Slow ${rs(m.slow)}`),
            h('span', null, h('i', { class: 'bg-dead' }), `Dead ${rs(m.dead)}`),
            h('span', null, h('i', { class: 'bg-loser' }), `Losing money ${rs(m.loser)}`)),
          h('p', { class: 'small', style: { marginBottom: '0' } },
            h('b', { text: `${rs(m.freeable)} can be freed. ` }),
            h('button', { class: 'linkbtn', text: 'See hamper ideas', onclick: () => go('ideas') }),
            h('span', { class: 'muted', text: ` · ${rs(m.onOrder)} on the way` }))),
        h('section', { class: 'card play' },
          h('h2', { text: play.on ? `Autopilot running… ${play.total - play.left} of ${play.total} days` : 'Watch WOKO run the shop' }),
          h('p', { class: 'muted small', style: { margin: 0 }, text: 'It sells, groups orders per supplier, sends them, receives goods and learns delivery times. No one touches anything.' }),
          play.on ? h('div', { class: 'progress' }, h('span', { style: { transform: `scaleX(${(play.total - play.left) / play.total})` } })) : null,
          h('div', { class: 'btns' },
            h('button', { class: 'bx bx-slide', onclick: togglePlay }, icon(play.on ? 'pause' : 'play', 'ic fill'), h('span', { text: play.on ? 'Pause' : 'Play 4 weeks' })),
            state.tally.days ? h('button', { class: 'bx bx-fill', onclick: () => go('orders') }, h('span', { text: 'See orders' })) : null))),
      h('div', { class: 'section kpis' },
        kpi(al.filter((a) => a.level === 'bad').length, 'products at or below minimum'),
        kpi(state.pos.filter((p) => p.status === 'sent').length, 'orders on the way'),
        kpi(state.tally.autoSent, 'orders sent by autopilot'),
        kpi(rs(state.tally.saved), 'saved via bulk discounts')),
      h('div', { class: 'grid two section' },
        h('section', { class: 'card' },
          h('h2', { text: 'Needs attention' }),
          al.length ? h('ul', { class: 'alerts' }, al.slice(0, 7).map((a) => h('li', { class: a.level, text: a.msg })))
            : h('p', { class: 'muted', text: 'All clear. Nothing below minimum.' })),
        h('section', { class: 'card' },
          h('h2', { text: weeks.length ? 'Missed sales per week' : 'What autopilot did' }),
          weeks.length ? h('div', { class: 'bars' }, weeks.map((w, i) => h('div', { title: rs(w.lost) },
            h('i', { style: { height: Math.max(3, (w.lost / maxLost) * 70) + 'px' } }), h('span', { text: 'W' + (i + 1) })))) : null,
          weeks.length ? h('p', { class: 'small muted', text: 'Sales lost to sell-outs, falling as autopilot settles in.' }) : null,
          state.log.length ? h('ul', { class: 'alerts', style: { marginTop: '10px' } }, state.log.slice(0, 6).map((e) => h('li', { class: e.kind, text: `${E.dateText(e.t)} · ${e.msg}` })))
            : h('p', { class: 'muted', text: 'Press Play 4 weeks to watch it work.' }))));
  },

  products() {
    const g = E.classify(state);
    const counts = { all: state.products.length };
    for (const k of Object.values(g)) counts[k] = (counts[k] || 0) + 1;
    const list = h('div', { class: 'list cols' });
    const fill = () => {
      const q = filter.q.trim().toLowerCase();
      const items = state.products
        .filter((p) => (filter.g === 'all' || g[p.id] === filter.g) && (!q || p.name.toLowerCase().includes(q) || E.sup(state, p.sup).name.toLowerCase().includes(q)))
        .map((p) => ({ p, t: E.targets(state, p, g[p.id]) }))
        .sort((a, b) => (E.COVER[g[a.p.id]] === 0) - (E.COVER[g[b.p.id]] === 0) || a.t.daysLeft - b.t.daysLeft);
      list.replaceChildren(...items.map(({ p, t }) => productRow(p, t, g[p.id])));
      if (!items.length) list.append(h('p', { class: 'muted', text: 'No products match.' }));
    };
    fill();
    const groups = ['all', 'star', 'steady', 'slow', 'dead', 'loser'];
    const names = { all: 'All', star: 'Stars', steady: 'Steady', slow: 'Slow', dead: 'Dead', loser: 'Losing money' };
    return h('div', null,
      h('h1', { text: 'Products' }),
      h('p', { class: 'sub', text: 'Sorted by days of stock left. The dark line on each bar is the danger line.' }),
      h('div', { class: 'tools' },
        h('input', { id: 'search', class: 'search', type: 'search', placeholder: 'Search product or supplier', value: filter.q, maxlength: 60, autocomplete: 'off', 'aria-label': 'Search products',
          oninput: (e) => { filter.q = e.target.value.slice(0, 60); fill(); } }),
        h('div', { class: 'bx-seg', role: 'group', 'aria-label': 'Filter by group' }, groups.map((k) =>
          h('button', { 'aria-pressed': String(filter.g === k), text: `${names[k]} ${counts[k] || 0}`, onclick: () => { filter.g = k; render(); } })))),
      list);
  },

  orders() {
    const open = state.pos.filter((p) => ['ready', 'held', 'sent'].includes(p.status)).sort((a, b) => b.date - a.date);
    const done = state.pos.filter((p) => p.status === 'received').sort((a, b) => b.got - a.got).slice(0, 6);
    const skipped = state.pos.filter((p) => p.status === 'skip').sort((a, b) => b.date - a.date).slice(0, 4);
    const runs = state.suppliers.map((s) => ({ s, at: E.nextRunDate(s, state.now) })).sort((a, b) => a.at - b.at);
    return h('div', null,
      h('h1', { text: 'Orders' }),
      h('p', { class: 'sub', text: 'One grouped order per supplier, on that supplier\'s own cycle. Never one product at a time.' }),
      h('div', { class: 'grid two' },
        h('section', null,
          h('h2', { text: `Open orders (${open.length})` }),
          open.length ? h('div', { class: 'grid' }, open.map(poCard)) : h('p', { class: 'muted card', text: 'No open orders. Play 4 weeks on Home to see autopilot order.' }),
          done.length ? h('div', { class: 'section' }, h('h2', { text: 'Recently received' }), h('div', { class: 'grid' }, done.map(poCard))) : null,
          skipped.length ? h('div', { class: 'section' }, h('h2', { text: 'Runs skipped (saved a tiny order)' }),
            h('ul', { class: 'alerts card' }, skipped.map((p) => h('li', { class: 'skip', text: `${E.dateText(p.date)} · ${E.sup(state, p.sup).name}: ${p.reason}` })))) : null),
        h('section', null,
          h('h2', { text: 'Next order runs' }),
          h('div', { class: 'runs' }, runs.map(({ s, at }) => {
            const preview = E.planRun(structuredClone(state), s, at);
            const cyc = s.cycle === 7 ? 'weekly' : s.cycle === 14 ? 'every 2 weeks' : 'monthly';
            return h('div', { class: 'card run' },
              h('div', null, h('b', { text: s.name }), h('div', { class: 'small muted', text: `${E.dateText(at)} · ${cyc} · min ${rs(s.mov)}` })),
              h('button', { class: 'bx bx-fill small', onclick: () => orderNow(s) }, h('span', { text: 'Order now' })),
              h('div', { class: 'small', style: { gridColumn: '1 / -1' }, text: preview.status === 'skip' ? `Likely skip: ${preview.reason}` : `About ${preview.lines.filter((l) => !l.held).length} products, ${rs(preview.net)}` }));
          })))));
  },

  suppliers() {
    const cards = E.scorecard(state);
    return h('div', null,
      h('h1', { text: 'Suppliers' }),
      h('p', { class: 'sub', text: 'Set each delivery time once. WOKO measures every delivery and switches to the real number after 3. Lock to keep yours.' }),
      h('div', { class: 'list cols' }, cards.map((c, i) => supplierCard(c, i))));
  },

  ideas() {
    const fest = E.festivalPlan(state);
    const hs = E.hampers(state);
    return h('div', null,
      h('h1', { text: 'Ideas that free cash' }),
      h('p', { class: 'sub', text: 'Festival pre-buy deadlines from real delivery times, and hampers that turn stuck stock into sales.' }),
      h('div', { class: 'grid two' },
        h('section', null, h('h2', { text: 'Festival pre-buy planner' }),
          h('div', { class: 'grid' }, fest.map((f) => h('div', { class: 'card fest' },
            h('div', { class: 'row between' }, h('b', { text: f.name }), h('span', { class: 'small muted', text: E.dateText(f.date, { day: 'numeric', month: 'short', year: 'numeric' }) })),
            f.bySup.slice(0, 4).map((x) => h('div', { class: 'line' },
              h('span', { text: `${x.s.name}: +${x.extra} pcs extra` }),
              h('span', { class: x.daysLeft < 0 ? 'late' : x.daysLeft <= 7 ? 'soon' : 'small', text: x.daysLeft < 0 ? 'too late' : x.daysLeft === 0 ? 'order today' : `order by ${E.dateText(x.orderBy)}` }))))))),
        h('section', null, h('h2', { text: 'Hamper maker' }),
          h('div', { class: 'grid' }, hs.map((x) => h('div', { class: 'card hamper' },
            h('div', { class: 'row between' }, h('b', { text: `${x.lead.name} hamper` }), h('span', { class: 'pill g-star', text: `${rs(x.price)}` })),
            h('div', { class: 'items' }, x.items.map((q, i) => h('span', { class: i === 0 ? 'lead' : null, text: q.name }))),
            h('div', { class: 'small muted', text: `Profit ${rs(x.profit)} each (full price ${rs(x.full)}) · can make ${x.can} · frees ${rs(x.freed)}` })))))));
  },

  settings() {
    const st = state.settings;
    return h('div', null,
      h('h1', { text: 'Settings' }),
      h('p', { class: 'sub', text: 'Autopilot runs on its own. These are the only guard rails, kept tiny on purpose.' }),
      h('div', { class: 'grid' },
        h('section', { class: 'card' },
          h('label', { class: 'row between' },
            h('span', null, h('b', { text: 'Autopilot' }), h('div', { class: 'small muted', text: 'Sends grouped orders without asking. Off = orders wait for you.' })),
            h('input', { type: 'checkbox', class: 'bx-toggle', checked: st.autopilot, 'aria-label': 'Autopilot', onchange: (e) => { st.autopilot = e.target.checked; toast(st.autopilot ? 'Autopilot on' : 'Autopilot off'); changed(); } })),
          h('div', { class: 'edit' },
            h('label', null, 'Weekly cash cap ₹', num(st.weekCap, 10000, 5000000, (v) => { st.weekCap = v; changed(); }, 10000)),
            h('label', null, 'Hold an order line if over', num(st.spikeX, 2, 10, (v) => { st.spikeX = v; changed(); }), '× normal'))),
        h('section', { class: 'card' },
          h('b', { text: 'Never ordered, by design' }),
          h('p', { class: 'small muted', text: 'Products that lose money and dead stock (no sale in 60 days) are never reordered. WOKO suggests hampers to clear them.' })),
        h('section', { class: 'card' },
          h('b', { text: 'Demo data' }),
          h('p', { class: 'small muted', text: 'All products, suppliers and numbers here are made up for the demo and stay only in this browser.' }),
          h('div', { class: 'btns' },
            h('button', { class: 'bx bx-fill', onclick: () => { if (play.on) togglePlay(); state = E.createState(); save(); toast('Demo reset'); go('home'); } }, h('span', { text: 'Reset demo' })),
            h('a', { class: 'bx bx-fill', href: 'about.html', target: '_blank', rel: 'noopener noreferrer' }, h('span', { text: "What's inside" }))))));
  },
};

// ---------- pieces ----------
function kpi(value, label) {
  return h('div', { class: 'kpi' }, h('b', { text: String(value) }), h('span', { text: label }));
}
function num(value, min, max, onset, stepv = 1) {
  return h('input', { type: 'number', inputmode: 'numeric', value, min, max, step: stepv,
    onchange: (e) => { const v = Number(e.target.value); if (Number.isFinite(v)) onset(Math.min(max, Math.max(min, Math.round(v)))); else e.target.value = value; } });
}
function productRow(p, t, grp) {
  const s = E.sup(state, p.sup);
  const stopped = E.COVER[grp] === 0;
  const ratio = Math.min(1, p.stock / Math.max(1, t.S));
  const cls = stopped ? 'off' : p.stock <= p.min ? 'bad' : p.stock < t.rp ? 'warn' : 'ok';
  const days = !isFinite(t.daysLeft) ? 'no recent sales' : `${Math.floor(t.daysLeft)} days left`;
  return h('button', { class: 'bar-row', onclick: () => { sheetView = { type: 'product', id: p.id }; drawSheet(); } },
    h('div', { style: { minWidth: '0' } }, h('div', { class: 'name', text: p.name }),
      h('div', { class: 'meta' }, h('span', { class: `pill g-${grp}`, text: grp === 'loser' ? 'losing money' : grp }), ` ${s.name} · ${days}${p.onOrder ? ` · ${p.onOrder} coming` : ''}`)),
    h('div', { class: 'n', text: `${p.stock} / ${stopped ? 0 : t.S}` }),
    h('div', { class: 'track' },
      h('span', { class: `fill ${cls}`, style: { transform: `scaleX(${ratio})` } }),
      stopped ? null : h('span', { class: 'rp', style: { left: Math.min(100, (t.rp / Math.max(1, t.S)) * 100) + '%' } })));
}
function poCard(po) {
  const s = E.sup(state, po.sup);
  const msg = E.poMessage(state, po);
  const statusText = { ready: 'ready to send', held: 'held', sent: `on the way · due ${E.dateText(po.arrive)}`, received: `received ${E.dateText(po.got)}` }[po.status] || po.status;
  return h('div', { class: 'card po' },
    h('div', { class: 'row between wrap' }, h('b', { text: `${po.id} · ${s.name}` }), h('span', { class: `pill s-${po.status}`, text: statusText })),
    h('div', { class: 'small muted', text: `${E.dateText(po.date)}${po.early ? ' · brought forward' : ''}${po.manual ? ' · placed by hand' : ''} · ${rs(po.net)}${po.discount ? ` after ${rs(po.discount)} bulk discount` : ''}` }),
    h('ul', null, po.lines.map((l) => h('li', { text: `${E.prod(state, l.pid).name} × ${l.qty}${l.held ? ' (held: unusual spike)' : l.topUp ? ' (top-up)' : l.critical ? ' (urgent)' : ''}` }))),
    po.notes.length ? h('div', { class: 'notes' }, po.notes.map((n) => h('div', { text: n }))) : null,
    po.status === 'received' ? null : h('div', { class: 'btns' },
      h('button', { class: 'bx bx-fill small', onclick: () => copy(msg) }, h('span', { text: 'Copy WhatsApp text' })),
      h('a', { class: 'bx bx-fill small', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener noreferrer' }, h('span', { text: 'Open WhatsApp' })),
      h('button', { class: 'bx bx-fill small', onclick: () => { sheetView = { type: 'call', id: po.id }; drawSheet(); } }, h('span', { text: 'Call script' })),
      po.status === 'ready' || po.status === 'held' ? h('button', { class: 'bx bx-fill small', onclick: () => { E.sendPO(state, po, state.now); toast(`${po.id} marked sent`); changed(); } }, h('span', { text: 'Mark sent' })) : null));
}
function supplierCard(c, i) {
  const s = c.s;
  const usedPct = Math.min(1, c.used / s.capacity);
  return h('div', { class: 'card' },
    h('div', { class: 'row between' },
      h('div', null, h('b', { text: `#${i + 1} ${s.name}` }), h('div', { class: 'small muted', text: s.craft })),
      h('div', { class: 'score', title: 'Score out of 100', text: String(c.score) })),
    h('div', { class: 'facts four' },
      h('div', null, h('span', { text: 'On time' }), h('b', { text: pct(c.onTime) })),
      h('div', null, h('span', { text: 'Promised / real' }), h('b', { text: `${s.promised} / ${c.avg.toFixed(1)} days` })),
      h('div', null, h('span', { text: 'WOKO plans with' }), h('b', { text: `${c.lead.days} days` })),
      h('div', null, h('span', { text: 'Returns' }), h('b', { text: pct(s.quality) }))),
    h('div', { class: 'small muted', text: `${c.lead.source} · min order ${rs(s.mov)} · ${s.tier.pct}% off above ${rs(s.tier.at)}` }),
    h('div', { class: 'small', style: { marginTop: '8px' }, text: `Capacity this month: ${c.used} of ${s.capacity} pcs` }),
    h('div', { class: 'track', style: { marginTop: '4px' } }, h('span', { class: `fill ${usedPct > 0.9 ? 'bad' : usedPct > 0.7 ? 'warn' : 'ok'}`, style: { transform: `scaleX(${usedPct})` } })),
    h('div', { class: 'edit' },
      h('label', null, 'Delivery days', num(s.promised, 1, 120, (v) => { s.promised = v; toast(`${s.name}: ${v} days`); changed(); })),
      h('label', null, 'Order', h('select', { 'aria-label': 'Order cycle', onchange: (e) => { s.cycle = Number(e.target.value); changed(); } },
        [[7, 'weekly'], [14, 'every 2 weeks'], [30, 'monthly']].map(([v, t]) => h('option', { value: v, selected: s.cycle === v, text: t })))),
      h('label', null, 'on', h('select', { 'aria-label': 'Order day', onchange: (e) => { s.day = Number(e.target.value); changed(); } },
        ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, k) => h('option', { value: k, selected: s.day === k, text: d })))),
      h('label', null, h('input', { type: 'checkbox', class: 'bx-check', checked: s.lock, onchange: (e) => { s.lock = e.target.checked; changed(); } }), 'Use my number only')));
}
function orderNow(s) {
  const run = E.placeRun(state, s, state.now, { manual: true });
  toast(run.status === 'skip' ? `${s.name}: nothing needed` : run.status === 'sent' ? `${run.id} sent to ${s.name}` : `${run.id} ${run.status}`);
  changed();
}
function copy(text) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Copied. Paste in WhatsApp.'), () => toast('Copy blocked by browser'));
  else toast('Copy not available here');
}

// ---------- bottom sheet (product detail, call script) ----------
function closeSheet() { sheetView = null; drawSheet(); }
function drawSheet() {
  const el = document.getElementById('sheet');
  if (!sheetView) { el.hidden = true; el.replaceChildren(); return; }
  let body;
  if (sheetView.type === 'product') body = productDetail(E.prod(state, sheetView.id));
  else {
    const po = state.pos.find((p) => p.id === sheetView.id);
    body = h('div', null, h('h2', { text: `Call script · ${po.id}` }), h('pre', { text: E.callScript(state, po) }),
      h('div', { class: 'btns' }, h('button', { class: 'bx bx-fill', onclick: () => copy(E.callScript(state, po)) }, h('span', { text: 'Copy' }))));
  }
  el.replaceChildren(h('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'row between' }, h('span'), h('button', { class: 'bx bx-fill small', onclick: closeSheet, 'aria-label': 'Close' }, h('span', { text: 'Close' }))), body));
  el.hidden = false;
}
document.getElementById('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetView) closeSheet(); });

function productDetail(p) {
  const g = E.classify(state)[p.id];
  const t = E.targets(state, p, g);
  const s = E.sup(state, p.sup);
  const up = E.unitProfit(p);
  const next = E.nextRunDate(s, state.now);
  const stopped = E.COVER[g] === 0;
  const why = stopped ? (g === 'loser' ? `Loses ${rs(-up)} on every sale${p.lossWhy ? ': ' + p.lossWhy.toLowerCase() : ''}. WOKO has stopped ordering it.` : 'No sale in 60+ days. WOKO stopped ordering it; put it in a hamper.')
    : `Next ${s.name} run is ${E.dateText(next)}. Goods take about ${t.lead} days, and the run after that is ${t.cycle} days later, so WOKO tops it up to about ${t.S} units (stock plus on the way).`;
  return h('div', null,
    h('h2', { text: p.name, style: { fontSize: '20px', marginBottom: '4px' } }),
    h('div', { class: 'row wrap' }, h('span', { class: `pill g-${g}`, text: E.GROUP_TEXT[g] }), h('span', { class: 'small muted', text: s.name })),
    spark(p),
    h('p', { class: 'small', text: why }),
    h('div', { class: 'facts four' },
      h('div', null, h('span', { text: 'In stock' }), h('b', { text: `${p.stock}${p.onOrder ? ` (+${p.onOrder})` : ''}` })),
      h('div', null, h('span', { text: 'Sells per day now' }), h('b', { text: t.daily.toFixed(1) })),
      h('div', null, h('span', { text: 'Danger line' }), h('b', { text: String(t.rp) })),
      h('div', null, h('span', { text: 'Safety stock' }), h('b', { text: String(t.safety) })),
      h('div', null, h('span', { text: 'Cost / price' }), h('b', { text: `${rs(p.cost)} / ${rs(p.price)}` })),
      h('div', null, h('span', { text: 'Profit per sale' }), h('b', { class: up <= 0 ? 'late' : null, text: rs(up) })),
      h('div', null, h('span', { text: 'Margin' }), h('b', { text: pct(up / p.price) })),
      h('div', null, h('span', { text: 'Delivery time used' }), h('b', { text: `${t.lead} days` }))),
    h('div', { class: 'edit' }, h('label', null, 'Minimum level', num(p.min, 0, 999, (v) => { p.min = v; toast(`Minimum set to ${v}`); changed(); }))));
}
function spark(p) {
  const hist = p.hist.slice(-16);
  const fc = E.forecastWeeks(state, p, 6);
  const all = [...hist, ...fc];
  const max = Math.max(1, ...all);
  const W = 320, H = 80, n = all.length - 1;
  const pt = (v, i) => `${((i / n) * W).toFixed(1)},${(H - (v / max) * (H - 8) - 4).toFixed(1)}`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'spark'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Weekly sales, last 16 weeks, and forecast for the next 6');
  const a = document.createElementNS(NS, 'polyline'); a.setAttribute('class', 'h'); a.setAttribute('points', hist.map(pt).join(' '));
  const b = document.createElementNS(NS, 'polyline'); b.setAttribute('class', 'f'); b.setAttribute('points', [hist.at(-1), ...fc].map((v, i) => pt(v, i + hist.length - 1)).join(' '));
  svg.append(a, b);
  return h('div', null, svg, h('div', { class: 'small muted', text: 'Weekly sales (solid) and WOKO forecast (dashed)' }));
}

// ---------- start ----------
document.getElementById('gear').append(icon('gear'));
document.getElementById('nav').replaceChildren(...FEATURES.screens.filter((s) => s.nav).map((s) =>
  h('a', { href: '#' + s.id, 'data-id': s.id }, icon(s.icon), h('span', { text: s.label }))));
go(location.hash.slice(1) || 'home');
