// "What's inside" page: built from features.js (the same list the app menu uses)
// and from the engine itself, so the worked example always matches the demo.
import { FEATURES as F } from './features.js';
import * as E from './engine.js';

if (window.top !== window.self) { document.documentElement.replaceChildren(); throw new Error('no frames'); }

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style') Object.assign(el.style, v);
    else el.setAttribute(k, String(v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const rs = (n) => (n < 0 ? '−₹' : '₹') + E.fmt(Math.abs(n));
const list = (bullets) => h('ul', null, bullets.map((b) => h('li', { text: b })));

const demo = E.createState();
const L = E.leaks(demo);
const ex = L.losing.find((x) => x.fix.lever === 'ship') || L.losing[0];
const q = E.eqi(demo);

document.title = `What's inside ${F.product}`;
document.getElementById('about').replaceChildren(
  h('header', { class: 'ab-hero' },
    h('p', { class: 'eyebrow', text: `${F.full} · for ${F.client}` }),
    h('h1', { text: `What's inside ${F.product}` }),
    h('p', { class: 'lede', text: F.intro }),
    h('div', { class: 'ab-actions' },
      h('a', { class: 'primary', href: './' }, 'Open the demo'),
      h('a', { class: 'ghost', href: './#money' }, 'See the money leaks'))),

  h('section', { class: 'ab-sec' },
    h('h2', { text: 'How it works' }),
    h('ol', { class: 'steps' }, F.steps.map((s, i) => h('li', null,
      h('span', { class: 'step-n', text: String(i + 1) }), h('b', { text: s.title }), h('p', { text: s.text }))))),

  h('section', { class: 'ab-sec ab-two' },
    h('div', { class: 'panel' },
      h('h2', { text: 'EQI: one score for healthy stock' }),
      h('p', { class: 'muted', text: F.eqi.line }),
      h('div', { class: 'eqi-split', role: 'img', 'aria-label': 'Score parts: 50, 30 and 20 points' },
        F.eqi.parts.map((p, i) => h('span', { class: 'p' + i, style: { flexGrow: String(p.of) } }, String(p.of)))),
      h('ul', { class: 'eqi-parts-list' }, F.eqi.parts.map((p, i) => h('li', null,
        h('i', { class: 'p' + i }), h('b', { text: `${p.label} · ${p.of}` }), h('span', { text: p.text })))),
      h('p', { class: 'small muted', text: `The demo shop starts at ${q.score} (${q.level.name}). Autopilot lifts it to about 75; a few taps by the owner take it past 85.` })),
    h('div', { class: 'panel' },
      h('h2', { text: 'Where money leaks: a real example' }),
      h('p', { class: 'muted', text: `${ex.p.name}. ${ex.why}.` }),
      h('div', { class: 'sum' },
        ex.sale.lines.map((l) => h('div', { class: 'sum-row' }, h('span', { text: l.label }), h('b', { text: rs(l.v) }))),
        h('div', { class: 'sum-row total bad' }, h('span', { text: 'Left from one sale' }), h('b', { text: rs(ex.per) }))),
      h('p', { class: 'calc' }, `${rs(ex.per)} × about ${ex.units} a month = `, h('b', { class: 't-bad', text: rs(-ex.monthLoss) + ' a month' })),
      h('div', { class: 'fix' },
        h('b', { class: 'fix-head', text: 'Fix' }),
        h('p', { text: ex.fix.title }),
        h('div', { class: 'fix-line' }, h('span', { text: 'New profit per sale' }), h('b', { text: rs(ex.newPer) })),
        h('div', { class: 'fix-line' }, h('span', { text: `× ${ex.units} a month` }), h('b', { text: '+' + rs(ex.newMonth) + ' a month' }))),
      h('p', { class: 'small muted', text: `Across the demo shop: about ${rs(L.perMonth)} leaks a month, and ${rs(L.cashBack)} of stuck stock can turn back into cash.` }))),

  h('section', { class: 'ab-sec' },
    h('h2', { text: 'The screens' }),
    h('div', { class: 'ab-grid' }, F.screens.map((s) => h('div', { class: 'panel' }, h('h3', { text: s.label }), list(s.bullets))))),

  h('section', { class: 'ab-sec' },
    h('h2', { text: 'Safe and fast' }),
    h('div', { class: 'ab-grid small-cards' }, F.sections.map((s) => h('div', { class: 'panel' }, h('h3', { text: s.title }), list(s.bullets))))),

  h('p', { class: 'ab-foot', text: `Demo with invented data. Updated ${F.updated}.` }));
