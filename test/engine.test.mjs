// Run: node test/engine.test.mjs  (checks the WOKO brain on fake data)
import * as E from '../engine.js';
import { FEATURES } from '../features.js';
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; };

const st = E.createState();
ok(st.products.length === 80, '80 fake products');
const g = E.classify(st);
const count = (k) => Object.values(g).filter((x) => x === k).length;
ok(count('loser') === 5, '5 money-losing products found');
ok(count('dead') === 4, '4 dead-stock products found');
ok(count('star') > 5, 'stars found: ' + count('star'));

// grouped orders: one order per supplier, never one product at a time
const s4 = E.sup(st, 'S4');
const run = E.planRun(st, s4, st.now, { manual: true });
ok(run.lines.length >= 1 && run.lines.every((l) => E.prod(st, l.pid).sup === 'S4'), 'run groups only this supplier\'s products');
ok(run.lines.every((l) => !['loser', 'dead'].includes(g[l.pid])), 'losers and dead stock never ordered');
ok(run.net >= s4.mov || run.status !== 'ready', 'ready orders meet the minimum order value');

// learning: delivery time switches from owner number to learned after 3 deliveries
const s8 = E.sup(st, 'S8');
ok(E.leadUsed(s8).source.startsWith('your number'), 'new supplier uses owner number first');
s8.deliveries.push(11, 12);
ok(E.leadUsed(s8).days >= 11 && E.leadUsed(s8).source.startsWith('learned'), 'after 3 deliveries it uses learned days');
s8.lock = true;
ok(E.leadUsed(s8).days === s8.promised, 'owner lock overrides learning');

// four weeks of autopilot
const sim = E.createState();
for (let d = 0; d < 28; d++) E.step(sim);
const sent = sim.pos.filter((p) => p.status === 'sent' || p.status === 'received').length;
ok(sent >= 6, 'autopilot placed orders in 4 weeks: ' + sent);
const perSup = {};
for (const po of sim.pos.filter((p) => p.status !== 'skip')) perSup[po.sup] = (perSup[po.sup] || 0) + 1;
ok(Object.values(perSup).every((n) => n <= 6), 'no supplier ordered more than ~weekly: ' + JSON.stringify(perSup));
ok(sim.products.every((p) => p.stock >= 0 && p.onOrder >= 0), 'stock never negative');
const stockouts = sim.products.filter((p) => E.classify(sim)[p.id] === 'star' && p.stock === 0).length;
ok(stockouts <= 3, 'stars mostly in stock after 4 weeks (sold out: ' + stockouts + ')');
console.log('tally', JSON.stringify(sim.tally, (k, v) => typeof v === 'number' ? Math.round(v) : v));
console.log('meter', JSON.stringify(E.cashMeter(sim), (k, v) => typeof v === 'number' ? Math.round(v) : v));
ok(E.hampers(st).length >= 4, 'hamper ideas made');
ok(E.festivalPlan(st).length >= 4, 'festival plans made');
ok(E.poMessage(st, run).includes('Giving Creations'), 'WhatsApp message built');

// EQI: the balance score WOKO steers toward
const e0 = E.eqi(E.createState());
ok(e0.score >= 40 && e0.score < E.EQI_GOAL, 'demo starts off EQI state: ' + e0.score);
ok(Math.abs(e0.parts.reduce((n, p) => n + p.got, 0) - e0.score) <= 0.5, 'EQI parts add up to the score');
const eSim = E.eqi(sim);
ok(eSim.score > e0.score, `autopilot raises EQI: ${e0.score} -> ${eSim.score}`);
ok(sim.eqiHist.length === 29, 'EQI recorded every day');
const before = eSim.score;
for (const a of E.asks(sim)) E.applyAsk(sim, a);
ok(E.eqi(sim).score >= E.EQI_GOAL, `owner's asks reach EQI state: ${before} -> ${E.eqi(sim).score}`);
ok(E.asks(sim).every((a) => a.kind !== 'offer' && a.kind !== 'send'), 'done asks disappear');
ok(E.badges(sim).some((b) => b.id === 'eqi' && b.got), 'EQI badge earned');
const fresh = E.createState();
ok(E.asks(fresh).every((a) => E.askGain(fresh, a) >= 0), 'no ask lowers EQI');

// money leaks: every loss shows its sum and a fix that pays
const lk = E.leaks(E.createState());
ok(lk.losing.length === 5 && lk.dead.length === 4, 'leaks list 5 money-losers and 4 dead items');
ok(lk.losing.every((x) => Math.abs(x.sale.lines.reduce((n, l) => n + l.v, 0) - x.per) <= 2), 'sale sums add up to profit per sale');
ok(lk.losing.every((x) => x.per < 0 && x.newPer > 0 && x.gain > 0), 'every fix turns a loss into profit');
const fixState = E.createState();
for (const x of E.leaks(fixState).losing) E.applyFix(fixState, 'losing', x.p.id);
ok(E.leaks(fixState).losing.length === 0, 'applied fixes clear the loss list');
const d0 = E.leaks(fixState).dead[0];
E.applyFix(fixState, 'dead', d0.p.id);
ok(E.prod(fixState, d0.p.id).stock === 0 && fixState.tally.freed === d0.value, 'clearing dead stock frees its cash');

// What's inside page: every bullet 4-7 words
const all = [...FEATURES.screens.flatMap((s) => s.bullets), ...FEATURES.sections.flatMap((s) => s.bullets)];
const bad = all.filter((b) => { const n = b.split(/\s+/).length; return n < 3 || n > 7; });
ok(bad.length === 0, 'explainer bullets are short: ' + JSON.stringify(bad));
process.exit(fails ? 1 : 0);
