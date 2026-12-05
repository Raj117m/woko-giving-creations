// "What's inside" page: built from features.js, the same list the app menu uses,
// so it updates on its own whenever a feature is added or removed.
import { FEATURES as F } from './features.js';

if (window.top !== window.self) { document.documentElement.replaceChildren(); throw new Error('no frames'); }

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, String(v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const card = (title, bullets, wide) => h('section', { class: 'card' + (wide ? ' wide' : '') },
  h('h2', { text: title }), h('ul', null, bullets.map((b) => h('li', { text: b }))));

const count = F.screens.reduce((n, s) => n + s.bullets.length, 0) + F.sections.reduce((n, s) => n + s.bullets.length, 0);
document.title = `What's inside ${F.product}`;
document.getElementById('about').replaceChildren(
  h('div', { class: 'about-head' },
    h('div', null,
      h('h1', { text: `What's inside ${F.product}` }),
      h('p', { class: 'sub', text: `${F.full} for ${F.client}. ${F.oneLine}` }),
      h('p', { class: 'small muted', text: `${count} features listed · updated ${F.updated}` })),
    h('a', { class: 'bx bx-slide', href: './' }, h('span', { text: 'Open the demo' }))),
  h('div', { class: 'about-grid' },
    F.screens.map((s) => card(s.label, s.bullets)),
    F.sections.map((s) => card(s.title, s.bullets, s.bullets.length > 6))));
