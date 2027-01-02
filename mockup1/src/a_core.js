/* 학설 맞고 — 규칙. 화면 없이 돈다(node 검사에서도 그대로 쓴다).
   학설 하나가 화투의 한 달이다. 넉 장: pic 물건(열끗) · name 이름(띠) · text 원문(光 또는 피) · book 책(피). 원문 다섯 장이 그 판의 光이다. */
'use strict';
(function (root) {
const MG = root.MG = {};
// 단마다의 판: camps 한 편에 셋씩 몇 편 · hand 손패 · gw 光의 수. 점수표는 맞고 그대로이되 장 수가 적은 판은 문턱을 낮춘다
MG.RULE = {
  1: { camps: 3, hand: 7, floor: 8, gw: 4, stop: 5, light: { 3: 3, 4: 6 }, five: 4, pi: 7, skill: .35, retry: 9, peek: 0, bak: 3 },
  2: { camps: 3, hand: 7, floor: 8, gw: 4, stop: 5, light: { 3: 3, 4: 6 }, five: 4, pi: 7, skill: .5, retry: 9, peek: 0, bak: 3 },
  3: { camps: 4, hand: 10, floor: 8, gw: 5, stop: 7, light: { 3: 3, 4: 4, 5: 15 }, five: 5, pi: 9, skill: .7, retry: 1, peek: 3, bak: 4 },
  4: { camps: 4, hand: 10, floor: 8, gw: 5, stop: 7, light: { 3: 3, 4: 4, 5: 15 }, five: 5, pi: 9, skill: .92, retry: 0, peek: 0, bak: 4 },
};
const KIND = ['pic', 'name', 'text', 'book'];
// claims: [{id, camp}] · need: id → 얼마나 자주 나와야 하나 · near: 헷갈리는 짝
MG.deal = function (claims, tier, rng, need, near) {
  const R = MG.RULE[tier], camps = { sb: [], no: [], yes: [], mm: [] };
  claims.forEach(c => camps[c.camp].push(c.id));
  const order = Object.keys(camps); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const use = order.slice(0, R.camps), sets = {};
  use.forEach(k => {
    const pool = camps[k].slice(), out = [];
    while (out.length < 3) {
      // 어려움: 이미 뽑은 것과 헷갈리는 학설을 먼저
      const w = pool.map(id => need(id) * (tier === 4 && out.some(o => near.some(n => n.includes(o) && n.includes(id))) ? 4 : 1));
      let x = rng() * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (x -= w[i]) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
    }
    sets[k] = out;
  });
  const ids = [].concat(...use.map(k => sets[k]));
  const light = ids.slice().sort((a, b) => need(b) - need(a) + (rng() - .5) * .8).slice(0, R.gw);
  const godori = use[Math.floor(rng() * use.length)];
  const cards = {}, all = [];
  ids.forEach(id => KIND.forEach(k => { const c = id + ':' + k; cards[c] = { c, id, k, camp: use.find(u => sets[u].includes(id)), v: k === 'pic' ? 'yeol' : k === 'name' ? 'tti' : k === 'text' && light.includes(id) ? 'gwang' : 'pi', bird: k === 'pic' && sets[godori].includes(id) }; all.push(c); }));
  const S = { tier, R, use, sets, ids, light, godori, cards, hands: [[], []], floor: [], stock: [], piles: [[], []], turn: 0, goes: [0, 0], at: [0, 0], stuck: {}, over: false, win: -1, n: 0, stat: { ok: 0, no: 0, miss: 0 } };
  for (let t = 0; t < 60; t++) {
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    S.hands = [all.slice(0, R.hand), all.slice(R.hand, 2 * R.hand)]; S.floor = all.slice(2 * R.hand, 2 * R.hand + R.floor); S.stock = all.slice(2 * R.hand + R.floor);
    const n = {}; S.floor.forEach(c => { n[cards[c].id] = (n[cards[c].id] || 0) + 1; });
    const h = {}; S.hands[0].forEach(c => { h[cards[c].id] = (h[cards[c].id] || 0) + 1; });
    if (Math.max(...Object.values(n)) < 3 && Math.max(...Object.values(h)) < 4) break;
  }
  return S;
};
MG.mates = (S, c) => S.floor.filter(x => x !== c && S.cards[x].id === S.cards[c].id);
MG.count = (S, p, v) => S.piles[p].filter(c => S.cards[c].v === v).length;
MG.score = function (S, p) {
  const R = S.R, out = [], n = v => MG.count(S, p, v), g = n('gwang'), t = n('tti'), y = n('yeol'), pi = n('pi');
  if (R.light[g]) out.push({ k: 'gwang', name: `光 ${g}장`, pt: R.light[g] });
  S.use.forEach(k => { if (S.sets[k].every(id => S.piles[p].includes(id + ':name'))) out.push({ k: 'dan', camp: k, name: '단', pt: 3 }); });
  if (S.sets[S.godori].every(id => S.piles[p].includes(id + ':pic'))) out.push({ k: 'godori', camp: S.godori, name: '고도리', pt: 5 });
  if (t >= R.five) out.push({ k: 'tti', name: `띠 ${t}장`, pt: t - R.five + 1 });
  if (y >= R.five) out.push({ k: 'yeol', name: `열끗 ${y}장`, pt: y - R.five + 1 });
  if (pi >= R.pi) out.push({ k: 'pi', name: `피 ${pi}장`, pt: pi - R.pi + 1 });
  return { pt: out.reduce((a, b) => a + b.pt, 0), list: out };
};
const take = (S, p, cs) => { cs.forEach(c => { const i = S.floor.indexOf(c); if (i >= 0) S.floor.splice(i, 1); S.piles[p].push(c); }); cs.forEach(c => { delete S.stuck[S.cards[c].id]; }); };
MG.steal = (S, p) => { const q = 1 - p, i = S.piles[q].findIndex(c => S.cards[c].v === 'pi'); if (i < 0) return null; const c = S.piles[q].splice(i, 1)[0]; S.piles[p].push(c); return c; };
// 손패 c 를 낸다. to = 짚은 바닥 패(없으면 내려놓기). 돌려주는 st 에 두 장이 아직 겹쳐 있다(뒤집은 다음에 가져간다)
MG.put = function (S, p, c, to) {
  S.hands[p].splice(S.hands[p].indexOf(c), 1); const mates = to ? MG.mates(S, c) : [];
  S.floor.push(c); return { p, c, to: to || null, all: mates.length >= 3, was: mates.length };
};
MG.flip = S => { const c = S.stock.shift(); S.floor.push(c); return c; };
// 뒤집은 s 까지 보고 한 차례를 매듭짓는다. sto = 뒤집은 패로 짚은 패
MG.settle = function (S, st, s, sto) {
  const p = st.p, ev = [], got = [], id = S.cards[st.c].id, sid = s ? S.cards[s].id : '';
  if (s && sid === id && st.to && !st.all && st.was === 1) {                                  // 뻑: 셋이 그대로 눌러앉는다
    S.stuck[id] = p; ev.push('ppuk'); return { ev, got, stole: [] };
  }
  if (s && sid === id && st.to && st.was === 2) { got.push(...MG.mates(S, s), s); ev.push('ttadak'); }
  else {
    if (st.to) { const own = S.stuck[id]; if (st.all) { got.push(...MG.mates(S, st.c), st.c); if (own !== undefined) ev.push(own === p ? 'jappuk' : 'ppukeat'); else ev.push('four'); } else got.push(st.to, st.c); }
    if (s && sto) {
      if (sto === st.c && !st.to) { got.push(sto, s); ev.push('jjok'); }
      else { const m = MG.mates(S, s).filter(x => !got.includes(x)), own = S.stuck[sid]; if (m.length >= 3) { got.push(...m, s); if (own !== undefined) ev.push(own === p ? 'jappuk' : 'ppukeat'); else ev.push('four'); } else got.push(sto, s); }
    }
  }
  take(S, p, got);
  if (!S.floor.length && S.stock.length) ev.push('sweep');
  const stole = []; ev.forEach(e => { if (e !== 'four') { const x = MG.steal(S, p); if (x) stole.push(x); if (e === 'jappuk') { const y = MG.steal(S, p); if (y) stole.push(y); } } });
  return { ev, got, stole };
};
MG.canStop = (S, p) => { const s = MG.score(S, p).pt; return s >= S.R.stop && s > S.at[p]; };
MG.go = (S, p) => { S.goes[p]++; S.at[p] = MG.score(S, p).pt; };
MG.final = function (S, p) {
  const s = MG.score(S, p), q = 1 - p, g = S.goes[p], x = []; let pt = s.pt + g, mul = 1;
  if (g >= 3) { mul *= Math.pow(2, g - 2); x.push(`${g}고 × ${Math.pow(2, g - 2)}`); }
  if (s.list.some(l => l.k === 'pi') && MG.count(S, q, 'pi') < S.R.bak) { mul *= 2; x.push('피박 × 2'); }
  if (s.list.some(l => l.k === 'gwang') && MG.count(S, q, 'gwang') === 0) { mul *= 2; x.push('광박 × 2'); }
  if (S.goes[q] > 0) { mul *= 2; x.push('고박 × 2'); }
  return { base: s.pt, go: g, mul, x, total: pt * mul, list: s.list };
};
// 거간의 눈: 패 하나의 값어치
MG.worth = (S, p, c) => { const k = S.cards[c]; let v = { gwang: 5, yeol: 2.2, tti: 2, pi: 1 }[k.v]; if (k.bird) v += 1.5; const set = k.k === 'name' ? S.sets[k.camp].map(i => i + ':name') : k.bird ? S.sets[k.camp].map(i => i + ':pic') : null; if (set) { const mine = set.filter(x => S.piles[p].includes(x)).length, his = set.filter(x => S.piles[1 - p].includes(x)).length; v += mine * 1.4 + (his === 2 ? 2.5 : 0); } return v; };
MG.ai = function (S, p, skill, rng) {
  const opts = [];
  S.hands[p].forEach(c => { const m = MG.mates(S, c); if (m.length && rng() < skill) m.forEach(t => opts.push({ c, to: t, v: MG.worth(S, p, c) + MG.worth(S, p, t) + (m.length >= 3 ? 6 : 0) })); });
  if (opts.length) return opts.sort((a, b) => b.v - a.v)[0];
  const know = S.hands[p].filter(c => !MG.mates(S, c).length), from = know.length && rng() < skill ? know : S.hands[p];
  return { c: from.slice().sort((a, b) => MG.worth(S, p, a) - MG.worth(S, p, b))[0], to: null, v: 0 };
};
MG.aiFlip = (S, p, s, skill, rng) => { const m = MG.mates(S, s); if (!m.length || rng() > skill) return null; return m.sort((a, b) => MG.worth(S, p, b) - MG.worth(S, p, a))[0]; };
MG.aiGo = (S, p, rng) => { const left = S.hands[p].length, his = MG.score(S, 1 - p).pt; return left >= 3 && his < S.R.stop - 2 && rng() < .55; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
