/* 학설 맞고 — 규칙. 화면 없이 돈다(node 검사에서도 그대로 쓴다).
   학설 하나가 화투의 한 달이다. 넉 장: pic 물건(열끗) · name 이름(띠) · text 원문(광 또는 피) · book 책(피).
   손볼 숫자는 모두 이 파일 위쪽의 RULE · FOES · FIT 에 있다. */
'use strict';
(function (root) {
const MG = root.MG = {};
MG.rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
MG.shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 난이도 네 단 ----------
//   camps 한 편에 셋씩 몇 편 · hand 손패 · floor 바닥 · gw 광의 수 · two 쌍피의 수 · stop 몇 점부터 스톱 · light 광 점수 · five 띠 · 열끗은 몇 장부터 · pi 피는 몇 장부터 · bak 이보다 적으면 피박
//   skill 상대가 패를 알아볼 몫 · retry 틀려도 몇 번 다시 짚나 · peek 귀띔 · fine 헛흔들기에 깎는 점수 · tell 흔들 석 장이 있다고 알려 주나(2 어느 패인지까지 · 1 있다는 것만)
MG.RULE = {
  1: { camps: 3, hand: 7, floor: 8, gw: 4, two: 2, stop: 5, light: { 3: 3, 4: 6 }, five: 4, pi: 8, bak: 4, skill: .35, retry: 9, peek: 0, fine: 0, tell: 2 },
  2: { camps: 3, hand: 7, floor: 8, gw: 4, two: 2, stop: 5, light: { 3: 3, 4: 6 }, five: 4, pi: 8, bak: 4, skill: .48, retry: 9, peek: 0, fine: 0, tell: 1 },
  3: { camps: 4, hand: 10, floor: 8, gw: 5, two: 2, stop: 7, light: { 3: 3, 4: 4, 5: 15 }, five: 5, pi: 10, bak: 5, skill: .6, retry: 1, peek: 3, fine: 1, tell: 0 },
  4: { camps: 4, hand: 10, floor: 8, gw: 5, two: 2, stop: 7, light: { 3: 3, 4: 4, 5: 15 }, five: 5, pi: 10, bak: 5, skill: .74, retry: 0, peek: 0, fine: 1, tell: 0 },
};
MG.TOP = 4;
// 맞춤 난이도: 짚은 것 가운데 맞은 몫이 up 넘는 판이 두 번 잇달으면 한 단 오르고, down 아래면 바로 한 단 내린다
MG.FIT = { up: .88, need: 4, twice: 2, down: .6, few: 3 };
MG.fit = function (lv, run, rate, n) {
  if (n >= MG.FIT.need && rate >= MG.FIT.up) { run++; if (run >= MG.FIT.twice && lv < MG.TOP) return { lv: lv + 1, run: 0 }; return { lv, run: Math.min(run, MG.FIT.twice) }; }
  if (n >= MG.FIT.few && rate < MG.FIT.down && lv > 1) return { lv: lv - 1, run: 0 };
  return { lv, run: 0 };
};

// 내리 지면 상대가 한잔한다: from 판을 잇달아 지면 솜씨가 step 만큼, 한 판 더 지면 또 step 만큼 무뎌진다(most 잔까지 · low 아래로는 안 내려간다). 이기면 깬다
MG.EASE = { from: 2, step: .13, most: 2, low: .3, wit: .4 };
MG.cups = low => Math.max(0, Math.min(MG.EASE.most, (low || 0) - MG.EASE.from + 1));
MG.dull = (skill, cups) => cups ? Math.min(skill, Math.max(MG.EASE.low, skill - MG.EASE.step * cups)) : skill;

// ---------- 상대 다섯 ----------
//   unit 점당 엽전 · purse 주머니(다 털면 다음 상대가 열린다) · k 패를 얼마나 더 아는가(솜씨 + (1 − 솜씨) × k) · wit 수를 읽을 몫 · go 고를 부를 몫 · w 어느 패를 더 탐내나
MG.FOES = [
  { id: 'toad', name: '두꺼비 영감', unit: 1, purse: 40, k: 0, wit: 0, go: .35, w: {}, say: '느긋합니다. 고를 잘 부르지 않습니다.' },
  { id: 'magpie', name: '까치 서방', unit: 2, purse: 100, k: .2, wit: .25, go: .85, w: { yeol: 1.4 }, say: '성급합니다. 고를 자주 부르니 고박을 노리세요.' },
  { id: 'turtle', name: '자라 부인', unit: 3, purse: 180, k: .4, wit: .5, go: .45, w: { pi: 1.9 }, say: '피를 쓸어 담습니다. 피박을 조심하세요.' },
  { id: 'fox', name: '여우 마님', unit: 5, purse: 300, k: .6, wit: .75, go: .5, w: { gwang: 1.5, tti: 1.5 }, say: '광과 단을 먼저 챙깁니다.' },
  { id: 'tiger', name: '호랑이 대감', unit: 10, purse: 600, k: .85, wit: 1, go: .5, w: {}, say: '거의 모든 학설을 알고 수를 읽습니다.' },
];
MG.PURSE = 50;                                              // 처음 가진 엽전
MG.skill = (tier, foe) => { const s = MG.RULE[tier].skill; return s + (1 - s) * MG.FOES[foe].k; };
// 한 판의 셈: 받거나 무는 엽전. 가진 만큼만 오가고, 내 주머니가 비면 개평을 받는다
MG.pay = function (win, pts, foe, mine, left) {
  const f = MG.FOES[foe], want = pts * f.unit;
  if (win === 0) { const got = Math.min(want, left); return { want, got, mine: mine + got, left: left - got, bust: left - got <= 0, alms: 0 }; }
  if (win === 1) { const got = Math.min(want, mine), rest = mine - got, alms = rest < f.unit * 5 ? f.unit * 10 : 0; return { want, got: -got, mine: rest + alms, left: Math.min(f.purse, left + got), bust: false, alms }; }
  return { want: 0, got: 0, mine, left, bust: false, alms: 0 };
};

// ---------- 패 나누기 ----------
const KIND = ['pic', 'name', 'text', 'book'];
//   claims [{ id, camp }] · o.need(id) 얼마나 자주 나와야 하나 · o.near 헷갈리는 짝 · o.phrase(id) 이번 판에 쓸 원문 구절의 번호
MG.deal = function (claims, tier, rng, o = {}) {
  const need = o.need || (() => 1), near = o.near || [], phrase = o.phrase || (() => 0), foe = o.foe || 0;
  const R = MG.RULE[tier], camps = { sb: [], no: [], yes: [], mm: [] };
  claims.forEach(c => camps[c.camp].push(c.id));
  // 어느 편이 빠질지도 덜 아는 쪽이 남게(셋만 쓰는 단에서)
  const order = Object.keys(camps).map(k => ({ k, v: rng() * camps[k].reduce((a, id) => a + need(id), 0) / camps[k].length })).sort((a, b) => b.v - a.v).map(x => x.k);
  const use = order.slice(0, R.camps), sets = {};
  use.forEach(k => {
    const pool = camps[k].slice(), out = [];
    while (out.length < 3) {
      const w = pool.map(id => need(id) * (tier === 4 && out.some(a => near.some(n => n.includes(a) && n.includes(id))) ? 4 : 1));      // 어려움: 이미 뽑은 것과 헷갈리는 학설을 먼저
      let x = rng() * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (x -= w[i]) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
    }
    sets[k] = out;
  });
  const ids = [].concat(...use.map(k => sets[k])), key = {}; ids.forEach(id => { key[id] = need(id) + (rng() - .5) * .8; });
  const weak = ids.slice().sort((a, b) => key[b] - key[a]);
  const light = weak.slice(0, R.gw), two = weak.slice(0, R.two);                    // 덜 아는 학설의 원문이 광, 가장 덜 아는 둘의 책이 쌍피
  const godori = use[Math.floor(rng() * use.length)], ph = {}; ids.forEach(id => { ph[id] = phrase(id); });
  const cards = {}, all = [];
  ids.forEach(id => KIND.forEach(k => { const c = id + ':' + k; cards[c] = { c, id, k, ph: ph[id], camp: use.find(u => sets[u].includes(id)), v: k === 'pic' ? 'yeol' : k === 'name' ? 'tti' : k === 'text' && light.includes(id) ? 'gwang' : 'pi', bird: k === 'pic' && sets[godori].includes(id), two: k === 'book' && two.includes(id) }; all.push(c); }));
  const S = { tier, R, foe, skill: MG.skill(tier, foe), use, sets, ids, light, two, godori, ph, cards, hands: [[], []], floor: [], stock: [], piles: [[], []], turn: o.first || 0, goes: [0, 0], at: [0, 0], stuck: {}, shook: [[], []], free: [0, 0], fines: [0, 0],
    mission: o.mission === false ? null : weak[0], stake: o.stake || 1, over: false, win: -1, stat: { ok: 0, no: 0, miss: 0 } };
  const most = cs => { const n = {}; cs.forEach(c => { n[cards[c].id] = (n[cards[c].id] || 0) + 1; }); return Math.max(...Object.values(n)); };
  for (let t = 0; t < 80; t++) {                            // 바닥에 한 학설이 셋 깔리거나 한 손에 넉 장이 들어오면 다시 섞는다
    MG.shuffle(all, rng);
    S.hands = [all.slice(0, R.hand), all.slice(R.hand, 2 * R.hand)]; S.floor = all.slice(2 * R.hand, 2 * R.hand + R.floor); S.stock = all.slice(2 * R.hand + R.floor);
    if (most(S.floor) < 3 && most(S.hands[0]) < 4 && most(S.hands[1]) < 4) break;
  }
  return S;
};
MG.mates = (S, c) => S.floor.filter(x => x !== c && S.cards[x].id === S.cards[c].id);
// 장 수. 피는 쌍피를 둘로 센다
MG.count = (S, p, v) => S.piles[p].reduce((n, c) => n + (S.cards[c].v === v ? (S.cards[c].two ? 2 : 1) : 0), 0);
MG.score = function (S, p) {
  const R = S.R, out = [], n = v => MG.count(S, p, v), g = n('gwang'), t = n('tti'), y = n('yeol'), pi = n('pi'), has = c => S.piles[p].includes(c);
  if (R.light[g]) out.push({ k: 'gwang', name: `광 ${g}장`, pt: R.light[g] });
  S.use.forEach(k => { if (S.sets[k].every(id => has(id + ':name'))) out.push({ k: 'dan', camp: k, name: '단', pt: 3 }); });
  if (S.sets[S.godori].every(id => has(id + ':pic'))) out.push({ k: 'godori', camp: S.godori, name: '고도리', pt: 5 });
  if (t >= R.five) out.push({ k: 'tti', name: `띠 ${t}장`, pt: t - R.five + 1 });
  if (y >= R.five) out.push({ k: 'yeol', name: `열끗 ${y}장`, pt: y - R.five + 1 });
  if (pi >= R.pi) out.push({ k: 'pi', name: `피 ${pi}장`, pt: pi - R.pi + 1 });
  if (S.fines[p]) out.push({ k: 'fine', name: `헛흔들기 ${S.fines[p]}번`, pt: -S.fines[p] * (R.fine || 1) });
  return { pt: out.reduce((a, b) => a + b.pt, 0), list: out };
};
// 미션: 그 학설 넉 장을 내가 다 모았나. 'on' 아직 될 수 있다 · 'yes' 다 모음 · 'no' 상대가 한 장이라도 먹음
MG.missionOf = S => { if (!S.mission) return ''; const cs = KIND.map(k => S.mission + ':' + k); return cs.every(c => S.piles[0].includes(c)) ? 'yes' : cs.some(c => S.piles[1].includes(c)) ? 'no' : 'on'; };

// ---------- 한 차례 ----------
const take = (S, p, cs) => { cs.forEach(c => { const i = S.floor.indexOf(c); if (i >= 0) S.floor.splice(i, 1); S.piles[p].push(c); }); cs.forEach(c => { delete S.stuck[S.cards[c].id]; }); };
// 피 한 장을 뺏는다. 낱장 피가 있으면 그것부터, 없으면 쌍피
MG.steal = (S, p) => { const q = 1 - p, pi = S.piles[q].filter(c => S.cards[c].v === 'pi'), c = pi.find(x => !S.cards[x].two) || pi[0]; if (!c) return null; S.piles[q].splice(S.piles[q].indexOf(c), 1); S.piles[p].push(c); return c; };
// 손패 c 를 낸다. to = 짚은 바닥 패(없으면 내려놓기). 돌려주는 st 에 두 장이 아직 겹쳐 있다(뒤집은 다음에 가져간다)
MG.put = function (S, p, c, to) {
  S.hands[p].splice(S.hands[p].indexOf(c), 1); const mates = to ? MG.mates(S, c) : [];
  S.floor.push(c); return { p, c, to: to || null, all: mates.length >= 3, was: mates.length };
};
// 손패에 석 장이 모인 학설: [{ id, cards, four 바닥에 있는 넷째 장 }]. 이미 흔든 것은 폭탄이 될 때만
MG.triples = function (S, p) {
  const by = {}; S.hands[p].forEach(c => { (by[S.cards[c].id] = by[S.cards[c].id] || []).push(c); });
  return Object.keys(by).filter(id => by[id].length === 3).map(id => ({ id, cards: by[id], four: S.floor.find(c => S.cards[c].id === id) || null, done: S.shook[p].includes(id) })).filter(t => !t.done || t.four);
};
// 흔들기 · 폭탄. cards 석 장이 정말 한 학설이어야 한다. to 를 함께 짚으면 폭탄. 돌려주는 st 는 put 의 것과 같은 꼴이다
MG.shake = function (S, p, cards, to) {
  const id = S.cards[cards[0]].id, same = cards.length === 3 && new Set(cards).size === 3 && cards.every(c => S.hands[p].includes(c) && S.cards[c].id === id);
  if (!same || (to && S.cards[to].id !== id)) { if (S.R.fine) S.fines[p]++; return { ok: false, cards, to: to || null }; }
  if (!to && S.shook[p].includes(id)) return { ok: false, again: true, cards, to: null };
  if (!S.shook[p].includes(id)) S.shook[p].push(id);
  if (!to) return { ok: true, id, cards };
  cards.forEach(c => { S.hands[p].splice(S.hands[p].indexOf(c), 1); S.floor.push(c); }); S.free[p] += 2;      // 폭탄: 손패 석 장을 한 번에 썼으니 두 번은 뒤집기만 한다
  return { ok: true, bomb: true, id, cards, st: { p, c: null, to, bomb: cards.concat(to), all: false, was: 0 } };
};
// 폭탄 뒤의 차례: 손패를 안 내고 뒤집기만
MG.pass = (S, p) => { S.free[p]--; return { p, c: null, to: null, all: false, was: 0 }; };
MG.flip = S => { const c = S.stock.shift(); if (c === undefined) return null; S.floor.push(c); return c; };
const lastTurn = S => !S.stock.length;
// 뒤집은 s 까지 보고 한 차례를 매듭짓는다. sto = 뒤집은 패로 짚은 패
MG.settle = function (S, st, s, sto) {
  const p = st.p, ev = [], got = [], id = st.c ? S.cards[st.c].id : '', sid = s ? S.cards[s].id : '';
  const whole = i => ev.push(S.stuck[i] === undefined ? 'four' : S.stuck[i] === p ? 'jappuk' : 'ppukeat');
  if (st.bomb) { got.push(...st.bomb); ev.push('bomb'); }
  if (s && st.c && sid === id && st.to && !st.all && st.was === 1) { S.stuck[id] = p; return { ev: ['ppuk'], got, stole: [] }; }      // 뻑: 셋이 그대로 눌러앉는다
  if (s && st.c && sid === id && st.to && st.was === 2) { got.push(...MG.mates(S, s), s); ev.push('ttadak'); }
  else {
    if (st.to && st.c) { if (st.all) { got.push(...MG.mates(S, st.c), st.c); whole(id); } else got.push(st.to, st.c); }
    if (s && sto) {
      const m = MG.mates(S, s).filter(x => !got.includes(x));
      if (m.length >= 3) { got.push(...m, s); whole(sid); } else { got.push(sto, s); if (st.c && sto === st.c && !st.to) ev.push('jjok'); }
    }
  }
  take(S, p, got);
  if (!S.floor.length && got.length && !lastTurn(S)) ev.push('sweep');
  const stole = [], rob = () => { const x = MG.steal(S, p); if (x) stole.push(x); };
  ev.forEach(e => { if (e !== 'four') { rob(); if (e === 'jappuk') rob(); } });
  return { ev, got, stole };
};
// 다음 차례는 누구인가. -1 이면 낼 패가 없어 끝(나가리)
MG.next = (S, p) => { const can = q => S.hands[q].length + S.free[q] > 0; return can(1 - p) ? 1 - p : can(p) ? p : -1; };
MG.canStop = (S, p) => { const s = MG.score(S, p).pt; return s >= S.R.stop && s > S.at[p]; };
MG.go = (S, p) => { S.goes[p]++; S.at[p] = MG.score(S, p).pt; };
MG.final = function (S, p) {
  const s = MG.score(S, p), q = 1 - p, g = S.goes[p], x = [], by = (k, t) => { mul *= k; x.push(`${t} ×${k}`); }; let mul = 1;
  if (g >= 3) by(Math.pow(2, g - 2), `${g}고`);
  if (S.shook[p].length) by(Math.pow(2, S.shook[p].length), '흔들기');
  if (s.list.some(l => l.k === 'pi') && MG.count(S, q, 'pi') < S.R.bak) by(2, '피박');
  if (s.list.some(l => l.k === 'gwang') && MG.count(S, q, 'gwang') === 0) by(2, '광박');
  if (S.goes[q] > 0) by(2, '고박');
  if (p === 0 && MG.missionOf(S) === 'yes') by(2, '미션');
  if (S.stake > 1) by(S.stake, '지난 판 나가리');
  return { base: s.pt, go: g, mul, x, total: (s.pt + g) * mul, list: s.list };
};

// ---------- 상대의 눈 ----------
// 패 하나의 값어치. w 는 그 상대가 더 탐내는 패
MG.worth = function (S, p, c, w = {}) {
  const k = S.cards[c]; let v = { gwang: 5, yeol: 2.2, tti: 2, pi: k.two ? 2.2 : 1 }[k.v] * (w[k.v] || 1); if (k.bird) v += 1.5;
  const set = k.k === 'name' ? S.sets[k.camp].map(i => i + ':name') : k.bird ? S.sets[k.camp].map(i => i + ':pic') : null;
  if (set) { const mine = set.filter(x => S.piles[p].includes(x)).length, his = set.filter(x => S.piles[1 - p].includes(x)).length; v += mine * 1.4 + (his === 2 ? 2.5 : 0); }
  if (p === 1 && k.id === S.mission && MG.missionOf(S) === 'on') v += .8;
  return v;
};
// 바닥에 남겨 두는 것이 얼마나 위험한가: 아직 안 보인 짝이 상대 손에 있을 몫 × 그 값
MG.risk = function (S, p, floor, gone) {
  const q = 1 - p, seen = new Set([].concat(S.hands[p].filter(c => !gone.includes(c)), S.piles[0], S.piles[1], floor, gone)), pool = S.hands[q].length + S.stock.length || 1, vs = [];
  new Set(floor.map(c => S.cards[c].id)).forEach(id => { const hid = KIND.map(k => id + ':' + k).filter(c => !seen.has(c)); if (!hid.length) return; const pr = 1 - Math.pow(1 - S.hands[q].length / pool, hid.length), here = floor.filter(c => S.cards[c].id === id);
    vs.push(pr * (Math.max(...here.map(c => MG.worth(S, q, c))) + (here.length >= 3 ? 8 : 1.2))); });
  vs.sort((a, b) => b - a); return (vs[0] || 0) + (vs[1] || 0) * .3;
};
MG.ai = function (S, p, skill, rng, foe = {}) {
  const w = foe.w || {}, wise = rng() < (foe.wit || 0), opts = [], seen = {};
  S.hands[p].forEach(c => { const m = MG.mates(S, c); seen[c] = !m.length || rng() < skill; if (m.length && seen[c]) m.forEach(t => { const got = m.length >= 3 ? m : [t]; opts.push({ c, to: t, v: MG.worth(S, p, c, w) + got.reduce((a, x) => a + MG.worth(S, p, x, w), 0) + (m.length >= 3 ? 4 : 0), left: S.floor.filter(x => !got.includes(x)) }); }); });
  if (!opts.length || wise) {
    const drop = S.hands[p].filter(c => !MG.mates(S, c).length), from = drop.length && rng() < skill ? drop : opts.length ? [] : S.hands[p];
    from.forEach(c => opts.push({ c, to: null, v: -MG.worth(S, p, c, w) * .5, left: S.floor.concat(c) }));
  }
  if (wise) opts.forEach(o => { o.v -= .8 * MG.risk(S, p, o.left, [o.c].concat(o.to || [])); });
  return opts.sort((a, b) => b.v - a.v)[0];
};
MG.aiFlip = (S, p, s, skill, rng, foe = {}) => { const m = MG.mates(S, s); if (!m.length || rng() > skill) return null; return m.sort((a, b) => MG.worth(S, p, b, foe.w) - MG.worth(S, p, a, foe.w))[0]; };
MG.aiShake = (S, p, skill, rng) => { const t = MG.triples(S, p).find(x => x.four || !x.done); return t && rng() < skill ? t : null; };
MG.aiGo = function (S, p, rng, foe = {}) {
  const left = S.hands[p].length + S.free[p], his = MG.score(S, 1 - p).pt, near = S.R.stop - his;
  if (left < 3 || near <= (foe.wit > .6 ? 2 : 1)) return false;
  return rng() < (foe.go === undefined ? .5 : foe.go) * (near <= 3 && foe.wit > .4 ? .4 : 1);
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
