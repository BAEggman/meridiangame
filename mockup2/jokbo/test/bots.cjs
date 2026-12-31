// 가상 손: node test/bots.cjs [판] [번 수] — 솜씨 셋으로 판을 끝까지 하고 깬 비율을 잰다.
//   앎: 손패에서 가장 큰 족보를 내고 이름을 늘 맞힌다 · 찍음: 족보는 노리지만 이름은 셋 중 하나를 찍는다 · 막 냄: 아무 카드나 낸다(족보를 모름)
const { DATA, CORE } = require('./load.cjs'), { ANTES, HELPERS, HANDS, RULE } = DATA;
const mulberry = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 도우미 값어치(앎 · 찍음이 장터에서 고르는 차례)
const WANT = { epi: 9, shape: 8, sixteen: 8, link: 8, pop: 7, male: 7, fresh: 7, call: 6, big: 6, twice: 5, last: 5, tcbox: 5, hand: 6, toss: 5, lethal: 4, small: 3, coin: 2 };
function shopBot(run, R, skill) {
  if (skill.aim === 'random' || skill.noshop) return CORE.leave(run);
  for (let g = 0; g < 6; g++) {
    const items = run.shop.items.map((it, i) => ({ it, i })).filter(o => !o.it.sold && o.it.cost <= run.money);
    const help = items.filter(o => o.it.t === 'help' && run.helpers.length < RULE.slots).sort((a, b) => WANT[b.it.k] - WANT[a.it.k])[0];
    if (help) { CORE.buy(run, help.i); continue; }
    const study = items.find(o => o.it.t === 'study' && HANDS[o.it.id].ante === run.ante);
    if (study) { CORE.buy(run, study.i); continue; }
    break;
  }
  CORE.leave(run);
}
function playBot(run, R, skill, mem) {
  const B = run.B;
  if (skill.aim === 'random') {      // 막 냄: 아무 카드 1 ~ 5장
    const k = 1 + Math.floor(R() * Math.min(5, B.hand.length)), us = CORE.shuffle(B.hand.slice(), { rs: Math.floor(R() * 1e9) }).slice(0, k).map(c => c.u);
    const j = CORE.judge(us.map(u => B.hand.find(c => c.u === u)), run.ante);
    return CORE.play(run, us, j.id === 'none' ? '' : callOf(j.id, mem, R, skill, B));
  }
  const best = CORE.best(run), need = (B.goal - B.score) / B.hands;
  if (B.discards && best.total < need * .9 && B.draw.length) {      // 모자라면 노릴 족보의 카드만 남기고 버린다
    const keep = aim(run, best), out = B.hand.filter(c => !keep.has(c.u)).sort((a, b) => a.n - b.n).slice(0, 5).map(c => c.u);
    if (out.length) return CORE.discard(run, out);
  }
  return CORE.play(run, best.cards.map(c => c.u), best.id === 'none' ? '' : callOf(best.id, mem, R, skill, B));
}
// 노릴 족보: 값 ÷ (1 + 모자란 장 수)가 가장 큰 것. 모자란 카드는 뽑을 더미에 있어야 한다
function aim(run, best) {
  const B = run.B, fit = (c, w) => c.n === w.n && (!w.g || c.g === w.g) && (!w.s || (c.s === w.s && c.p === w.p));
  let top = { v: best.total, keep: new Set(best.id === 'none' ? [] : best.cards.map(c => c.u)) };
  for (const id of CORE.opens(run.ante)) {
    const b = CORE.baseOf(run, id), val = (b.chips + 16) * b.mult * 1.5;
    for (const need of CORE.needs(id)) {
      const took = new Set(), dtook = new Set(); let miss = 0, ok = true;
      for (const w of need) { const c = B.hand.find(c => !took.has(c.u) && fit(c, w)); if (c) { took.add(c.u); continue; } const d = B.draw.find(c => !dtook.has(c.u) && fit(c, w)); if (!d) { ok = false; break; } dtook.add(d.u); miss++; }
      if (!ok || !miss) continue; const v = val / (1 + miss * 1.2);
      if (v > top.v) top = { v, keep: took };
    }
  }
  return top.keep;
}
function callOf(id, mem, R, skill, B) {
  const c = CORE.callFor(id, mem, { mask: B.boss === 'mask' });
  if (c.kind === 'first') { CORE.seeFirst(mem, id); return 'first'; }
  if (c.kind === 'auto') return 'auto';
  const right = R() < skill.call; CORE.answer(mem, id, c.i, right); return right ? 'ok' : 'bad';
}
function runAnte(ante, seed, skill, mem) {
  const R = mulberry(seed * 7919 + 13), run = CORE.newRun(ante, seed); mem = mem || {};
  for (let g = 0; g < 400 && !run.over; g++) {
    if (run.phase === 'shop') shopBot(run, R, skill);
    else if (run.phase === 'play') playBot(run, R, skill, mem);
    else if (run.phase === 'won') CORE.cashOut(run);
  }
  return run;
}
const SKILL = { know: { aim: 'best', call: 1 }, guess: { aim: 'best', call: 1 / 3 }, blind: { aim: 'random', call: 1 / 3 }, noshop: { aim: 'best', call: 1, noshop: true } };
function rate(ante, n, skill) { let w = 0, hands = 0, stars = 0; for (let s = 1; s <= n; s++) { const r = runAnte(ante, s, SKILL[skill]); if (r.over === 'clear') { w++; hands += r.tally.hands; stars += CORE.stars(r); } } return { win: w / n, hands: w ? hands / w : 0, stars: w ? stars / w : 0 }; }
module.exports = { DATA, CORE, runAnte, rate, SKILL };
if (require.main === module) {
  const only = +process.argv[2] || 0, n = +process.argv[3] || 200;
  for (const a of ANTES) { if (only && a.id !== only) continue; const out = ['know', 'guess', 'blind'].map(k => { const r = rate(a.id, n, k); return `${k} ${Math.round(r.win * 100)}%${r.hands ? ` (내기 ${r.hands.toFixed(1)} · 별 ${r.stars.toFixed(1)})` : ''}`; }); console.log(`${a.id}판 ${a.n}: ${out.join(' · ')}`); }
}
