'use strict';
// 약령시 화투 — 규칙. 화면 없이 돈다(node 검사에서도 그대로 쓴다).
(function (root) {
const YK = root.YK = {};

YK.rng = function (seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
YK.hash = function (a, b) { let h = (2166136261 ^ a) >>> 0; h = Math.imul(h ^ b, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
YK.shuffle = function (arr, rng) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

// 숫자는 여기 한 곳에서 바꾼다.
//   full4 · three · full2: 약군 넉 장 · 석 장 · 두 장짜리 약군 / countFrom: 먹은 패가 이만큼부터 한 장에 1점
//   light: 光 한 장 / chan: 한 經의 光을 다 모은 덤 / danN · dan: 같은 빛깔 띠 danN 장에 dan 점(그 뒤 한 장에 1점)
//   good · bad: 좋은 짝 · 나쁜 짝 / goodSeed: 좋은 짝을 일부러 넣는 판의 몫
//   cross: 같은 빛깔 띠끼리 · 光끼리도 먹게 할지(false 면 같은 약군끼리만 먹고 족보는 점수로만 남는다)
YK.RULE = { hand: 10, floor: 8, total: 48, goMin: 8, full4: 3, full2: 1, three: 1, countFrom: 16,
  light: 1, chan: 2, danN: 3, dan: 3, good: 2, bad: 2, goodSeed: .4, cross: true };
// 사람 수마다 달라지는 숫자(나머지는 RULE 그대로). 손패 × 사람 + 바닥 + 더미 = 48 이고, 더미는 낸 패 수와 같다(한 차례에 한 장 내고 한 장 뒤집는다).
//   lean: 덜 이은 약재를 한 판에 몇 장까지 내 앞(손패 · 바닥)으로 옮겨 짝을 맞춰 두나(YK.lean)
YK.TABLE = { 2: { hand: 10, floor: 8, goMin: 8, countFrom: 16, lean: 3 }, 3: { hand: 7, floor: 6, goMin: 5, countFrom: 11, lean: 2 }, 4: { hand: 5, floor: 8, goMin: 4, countFrom: 9, lean: 2 } };
YK.ruleOf = n => Object.assign({}, YK.RULE, YK.TABLE[n] || YK.TABLE[2]);
// 자리마다의 거간. 1번은 맞고의 너구리(판의 솜씨 그대로)이고, 넷이 칠 때 앉는 둘은 아는 것이 조금씩 다르다(d: 약군 · d2: 光 띠 짝).
YK.SEAT = [{ d: 0, d2: 0 }, { d: 0, d2: 0 }, { d: -.1, d2: .15 }, { d: .1, d2: -.1 }];
// 자리: 가진 엽전이 open 냥이 되면 열리고, 모자라면 다시 닫힌다. unit = 점당 엽전.
//   k = 그 자리의 거간이 패를 얼마나 더 잘 아는가(0 이면 판의 솜씨 그대로, 1 이면 모든 패를 안다: 솜씨 + (1 − 솜씨) × k)
YK.ROOMS = [
  { name: '난전', unit: 1, open: 0, k: 0, note: '길가에 편 자리야. 누구나 앉을 수 있어.' },
  { name: '약전 골목', unit: 5, open: 300, k: .3, note: '약방이 늘어선 골목이야. 거간들이 패를 좀 더 알아.' },
  { name: '객주', unit: 20, open: 1500, k: .6, note: '큰 장사꾼이 묵는 집이야. 띠 · 光 · 짝까지 챙기는 거간이 많아.' },
  { name: '도가', unit: 100, open: 6000, k: .85, note: '약령시에서 가장 큰 판이야. 거간들이 거의 모든 패를 알아.' }
];
YK.roomFor = money => YK.ROOMS.reduce((best, r, i) => money >= r.open ? i : best, 0);      // 지금 엽전으로 앉을 수 있는 가장 큰 자리
// ---------- 약재 장부 → 얼마나 더 나와야 하나 ----------
// r = [혼자 이은 횟수, 틀리거나 놓친 횟수, 이름표를 보고 이은 횟수, 내 앞에 깔렸는데 못 이은 판 수, 마지막으로 혼자 이은 때(분)] · now 도 분.
// 돌려주는 값(need): 0 이 보통. 0 보다 크면 더 자주, 작으면 덜 나온다(YK.buildDeck 의 w, YK.lean 의 차례).
//   한 번도 안 깔린 약재 0 · 깔렸는데 못 이은 약재 .4 ~ .8(깔린 판이 늘수록) · 이름표를 보고서만 이은 약재 .6
//   혼자 이어 본 약재: 막 이었으면 −.35, 날이 지나면 0 을 지나 +.4 까지 돌아온다(잊을 만하면 다시). 이은 횟수가 늘수록 천천히 돌아온다(반감기 1.5일 → 3 → 6 … 60일)
//   틀리거나 놓친 것이 남아 있으면(틀림 − 혼자 이음 ÷ 2) 그 값이 위의 것보다 클 때 그 값(예전 셈 그대로)
YK.needOf = function (r, now) {
  if (!r) return 0;
  const d = r[0] || 0, w = r[1] || 0, h = r[2] || 0, s = r[3] || 0, t = r[4] || 0;
  let v;
  if (d > 0) {
    const days = t ? Math.max(0, (now - t) / 1440) : 30, half = Math.min(60, 1.5 * Math.pow(2, Math.min(6, d - 1))), keep = Math.pow(.5, days / half);
    v = keep >= .5 ? -.35 * (2 * keep - 1) : .4 * (1 - 2 * keep);
  } else v = Math.max(s ? Math.min(.8, .3 + .1 * s) : 0, h ? .6 : 0);
  return Math.max(v, w - d * .5);
};
YK.DAN = ['홍단', '청단', '초단'];                     // 띠의 빛깔. 자료의 갈래 차례(炒法 · 炙法 · 其他)와 같다
YK.TASTE = [
  { name: '이름표 판', label: true, skill: .6, skill2: .3, note: '바닥 패에는 약군 이름표와 띠 · 光이 보여. 손패가 무엇인지만 떠올리면 돼.' },
  { name: '덮은 판', label: false, skill: .8, skill2: .4, note: '이름표가 없어. 약재 이름만 보고 같은 약군 · 띠 · 光을 찾아야 해.' }
];

// ---------- 한 판에 쓸 마흔여덟 장 고르기 ----------
// 약군이 달이다. 큰 약군은 넉 장, 약재가 넷이 안 되는 약군은 두 장을 낸다.
// 이번 판의 經(六經 하나 = 손발 두 經)의 引經藥은 모두 넣고, 나쁜 짝 하나는 꼭, 좋은 짝은 goodSeed 의 몫으로 넣는다.
YK.buildDeck = function (D, rng, need, opt) {
  need = need || {}; opt = opt || {};
  const R = YK.RULE;
  // need: 약재 이름 → 얼마나 더 나와야 하나. 0 보다 크면 더 자주(틀렸거나 아직 못 이은 약재 · 4 에서 일곱 배), 0 보다 작으면 덜(혼자 이어 본 약재 · 가장 적게는 다섯에 한 번꼴)
  const w = h => { const v = need[D.herbs[h].h] || 0; return v >= 0 ? 1 + Math.min(4, v) * 1.5 : Math.max(.2, 1 + v); };
  const big = [], small = [];
  D.groups.forEach((g, i) => (g.herbs.length >= 4 ? big : small).push(i));
  const size = g => D.groups[g].herbs.length >= 4 ? 4 : 2;
  const chosen = [], force = {};
  const add = g => { if (!chosen.includes(g)) chosen.push(g); };
  const want = h => { const g = D.herbs[h].g[0]; add(g); const f = force[g] = force[g] || []; if (!f.includes(h)) f.push(h); };
  const fits = hs => {                                   // 이 약재들을 더 넣어도 약군마다 낼 장 수를 넘지 않는가
    const n = {};
    hs.forEach(h => { const g = D.herbs[h].g[0]; if (!(force[g] || []).includes(h)) n[g] = (n[g] || 0) + 1; });
    return Object.keys(n).every(g => (force[g] || []).length + n[g] <= size(+g));
  };
  const six = opt.six === undefined || opt.six === null ? Math.floor(rng() * D.six.length) : opt.six;
  const lights = [];
  D.six[six].ch.forEach(i => D.chans[i].herbs.forEach(h => { if (!lights.includes(h)) lights.push(h); }));
  lights.forEach(want);
  const badOk = D.bad.filter(b => fits([b.a, b.b]));
  const seedBad = pick(badOk.length ? badOk : D.bad, rng);
  [seedBad.a, seedBad.b].forEach(want);
  if (rng() < R.goodSeed) { const ok = D.good.filter(b => fits([b.a, b.b])); if (ok.length) { const s = pick(ok, rng); [s.a, s.b].forEach(want); } }
  let total = chosen.reduce((s, g) => s + size(g), 0);
  const smalls = rng() < .5 && total + 4 <= R.total ? YK.shuffle(small.filter(g => !chosen.includes(g)), rng).slice(0, 2) : [];
  total += smalls.length * 2;
  const pool = big.filter(g => !chosen.includes(g));
  const gw = g => D.groups[g].herbs.reduce((s, h) => s + w(h), 0) / D.groups[g].herbs.length;
  while (total < R.total && pool.length) {
    let sum = pool.reduce((s, g) => s + gw(g), 0), r = rng() * sum, k = 0;
    while (k < pool.length - 1 && (r -= gw(pool[k])) > 0) k++;
    add(pool.splice(k, 1)[0]); total += 4;
  }
  smalls.forEach(add);
  YK.shuffle(chosen, rng);
  const used = new Set(), sets = [], gOf = {};
  const paired = new Set(); D.bad.concat(D.good).forEach(b => { paired.add(b.a); paired.add(b.b); });
  chosen.forEach(g => {
    const n = size(g), cards = [];
    const take = h => { if (cards.length < n && !used.has(h) && !cards.includes(h)) cards.push(h); };
    (force[g] || []).forEach(take);
    const rest = YK.shuffle(D.groups[g].herbs.slice(), rng);
    rest.forEach(h => { if (paired.has(h) && rng() < .5) take(h); });
    const key = {}; rest.forEach(h => { key[h] = w(h) * rng(); });               // 틀린 약재일수록 앞에 오기 쉽게(값을 먼저 정해 두어야 어디서 돌려도 같은 패가 나온다)
    rest.sort((a, b) => key[b] - key[a]).forEach(take);
    cards.forEach(h => { used.add(h); gOf[h] = g; });
    sets.push({ g, cards });
  });
  // 어느 빛깔 띠가 danN 장이 안 되면 그 빛깔 족보를 아예 못 낸다. 약군은 그대로 두고, 그 약군 안에서 띠 없는 약재를 띠 있는 약재로 바꿔 채운다.
  const hasCat = (h, c) => (D.herbs[h].p || []).some(m => D.methods[m].c === c);
  const loose = st => st.cards.filter(h => !(force[st.g] || []).includes(h) && !D.herbs[h].p);
  D.cats.forEach((ct, c) => {
    let have = sets.reduce((n, st) => n + st.cards.filter(h => hasCat(h, c)).length, 0);
    if (have >= R.danN) return;
    const cand = [];
    sets.forEach(st => { if (loose(st).length) D.groups[st.g].herbs.forEach(h => { if (!used.has(h) && hasCat(h, c)) cand.push({ st, h }); }); });
    YK.shuffle(cand, rng).forEach(x => {
      const out = loose(x.st).sort((a, b) => w(a) - w(b))[0];
      if (have >= R.danN || used.has(x.h) || out === undefined) return;
      x.st.cards[x.st.cards.indexOf(out)] = x.h; used.delete(out); used.add(x.h); delete gOf[out]; gOf[x.h] = x.st.g; have++;
    });
  });
  return { cards: sets.reduce((a, s) => a.concat(s.cards), []), sets, gOf, six, lights };
};

// ---------- 판 ----------
YK.newRound = function (D, seed, opt) {
  opt = opt || {};
  const n = opt.players === 3 || opt.players === 4 ? opt.players : 2, each = () => Array.from({ length: n }, () => []), zero = () => Array.from({ length: n }, () => 0);
  const rng = YK.rng(seed), deck = YK.buildDeck(D, rng, opt.need, opt), R = YK.ruleOf(n);
  const taste = YK.TASTE[opt.taste || 0], room = YK.ROOMS[opt.room || 0] || YK.ROOMS[0], up = v => v + (1 - v) * room.k;
  const S = { D, seed, rng, opt, taste, n, R, room: YK.ROOMS.indexOf(room), unit: opt.unit || room.unit, skill: up(opt.skill === undefined ? taste.skill : opt.skill),
    skill2: up(opt.skill2 !== undefined ? opt.skill2 : taste.skill2 !== undefined ? taste.skill2 : opt.skill === undefined ? taste.skill : opt.skill), gOf: deck.gOf, sets: deck.sets, members: {},
    six: deck.six, lights: deck.lights, light: {},
    stock: [], floor: [], hands: each(), piles: each(), turn: (opt.first || 0) % n, phase: 'play', flip: null, goes: zero(), goAt: zero(),
    over: false, winner: -1, stake: opt.stake || 1, turnNo: 0, slips: [], focus: [] };
  deck.sets.forEach(s => S.members[s.g] = s.cards.slice());
  deck.lights.forEach(h => { S.light[h] = 1; });
  for (let tries = 0; tries < 50; tries++) {                       // 한 약군이 통째로 바닥에 깔리면 아무도 못 먹으니 다시 섞는다
    const c = YK.shuffle(deck.cards.slice(), rng);
    S.floor = c.slice(0, R.floor); S.hands = S.hands.map((h, i) => c.slice(R.floor + i * R.hand, R.floor + (i + 1) * R.hand)); S.stock = c.slice(R.floor + n * R.hand);
    S.focus = opt.need ? YK.lean(S, opt.need, opt.lean === undefined ? R.lean : opt.lean) : [];
    if (!deck.sets.some(s => s.cards.every(h => S.floor.includes(h)))) break;
  }
  return S;
};
// ---------- 덜 이은 패를 내 앞으로 ----------
// 섞어서 나눈 뒤에 부른다. need 가 0 보다 큰(틀렸거나 아직 못 이은) 약재를 큰 것부터 max 장까지 내 손패나 바닥으로 옮기고,
// 그 약재와 같은 약군인 패 한 장이 맞은편(손패 ↔ 바닥)에 놓이게 한다. 그래야 그 약재를 「이을」 기회가 그 판에 생긴다.
// 자리를 맞바꾸는 것이라 손패 · 바닥 · 더미의 장 수는 그대로다. need 가 0 보다 큰 약재가 판에 없으면 아무것도 하지 않는다(난수도 쓰지 않는다).
// 돌려주는 것: 그렇게 짝을 맞춰 둔 약재들.
YK.lean = function (S, need, max) {
  const D = S.D, val = c => need[D.herbs[c].h] || 0, all = S.sets.reduce((a, s) => a.concat(s.cards), []);
  const weak = all.filter(c => val(c) > 0); if (!weak.length || !max) return [];
  const key = {}; all.forEach(c => { key[c] = S.rng(); });                       // need 가 같은 것끼리의 차례(값을 먼저 정해 두어 어디서 돌려도 같다)
  const order = (a, b) => val(a) - val(b) || key[a] - key[b];
  weak.sort((a, b) => order(b, a));
  const home = c => [S.floor, S.stock].concat(S.hands).find(a => a.includes(c));
  const zone = c => S.floor.includes(c) ? 'f' : S.hands[0].includes(c) ? 'h' : 'x';
  const swap = (a, b) => { const A = home(a), B = home(b), i = A.indexOf(a), j = B.indexOf(b); A[i] = b; B[j] = a; };
  const lock = new Set(), out = [];
  const spare = z => (z === 'f' ? S.floor : S.hands[0]).filter(c => !lock.has(c)).sort(order)[0];      // 그 자리에서 내보낼 패: 가장 잘 아는 것
  for (const x of weak) {
    if (out.length >= max) break;
    if (lock.has(x)) continue;
    const mates = S.members[S.gOf[x]].filter(c => c !== x && !lock.has(c)); if (!mates.length) continue;
    let z = zone(x);
    if (z === 'x') { z = key[x] < .6 ? 'h' : 'f'; const v = spare(z); if (v === undefined) continue; swap(x, v); }
    lock.add(x);
    const o = z === 'h' ? 'f' : 'h';
    let m = mates.find(c => zone(c) === o);
    if (m === undefined) {
      m = mates.filter(c => zone(c) === 'x').sort((a, b) => order(b, a))[0];      // 짝도 덜 이은 약재면 더 좋다
      if (m === undefined) m = mates[0];                                          // 짝이 모두 같은 쪽에 있으면 한 장을 건너편으로
      const v = spare(o); if (v === undefined) continue;
      swap(m, v);
    }
    lock.add(m); out.push(x);
  }
  return out;
};
YK.count = (S, who, g) => S.piles[who].filter(c => S.gOf[c] === g).length;
// 패 하나의 표시: 이번 판의 光인가(어느 經) · 띠(제법 번호들 · 빛깔들)
YK.marks = function (S, c) {
  const D = S.D, h = D.herbs[c];
  return { light: !!S.light[c], chans: S.light[c] ? D.six[S.six].ch.filter(i => D.chans[i].herbs.includes(c)) : [],
    rib: h.p || [], cats: (h.p || []).map(m => D.methods[m].c).filter((x, i, a) => a.indexOf(x) === i) };
};
// 이 판에 섞여 있는 것: 光 · 빛깔마다의 띠 · 좋은 짝 · 나쁜 짝
YK.roundInfo = function (S) {
  const D = S.D, all = S.sets.reduce((a, s) => a.concat(s.cards), []), has = c => S.gOf[c] !== undefined;
  return { lights: S.lights.slice(), dan: D.cats.map((ct, c) => all.filter(h => (D.herbs[h].p || []).some(m => D.methods[m].c === c))),
    good: D.good.filter(b => has(b.a) && has(b.b)), bad: D.bad.filter(b => has(b.a) && has(b.b)) };
};

// 두 패가 짝이 되는 까닭. 같은 약군(g) · 같은 빛깔 띠(dan: 빛깔 번호들) · 이번 판의 光끼리(light). 아무것도 아니면 null.
YK.link = function (S, a, b) {
  const D = S.D, pa = D.herbs[a].p || [], pb = D.herbs[b].p || [];
  const ca = pa.map(m => D.methods[m].c), dan = pb.map(m => D.methods[m].c).filter((c, i, arr) => ca.includes(c) && arr.indexOf(c) === i);
  const X = YK.RULE.cross, w = { g: S.gOf[a] === S.gOf[b], dan: X ? dan : [], light: !!(X && S.light[a] && S.light[b]) };
  return w.g || w.dan.length || w.light ? w : null;
};
// 낸 패(또는 뒤집힌 패) card 로 바닥의 target 을 짚는다. target 이 null 이면 그냥 내려놓는다.
YK.tryTake = function (S, who, card, target) {
  const g = S.gOf[card];
  if (target === null || target === undefined) {
    const could = S.floor.filter(c => S.gOf[c] === g), also = S.floor.filter(c => S.gOf[c] !== g && YK.link(S, card, c));
    S.floor.push(card);
    return { took: [], put: true, could, also, card };
  }
  const why = YK.link(S, card, target);
  if (!why) { S.floor.push(card); return { took: [], wrong: [card, target], card }; }
  const same = S.floor.filter(c => S.gOf[c] === g), size = S.members[g].length;
  const take = why.g && same.length === size - 1 ? same : [target];      // 같은 약군의 남은 패가 모두 바닥에 있으면 한꺼번에
  S.floor = S.floor.filter(c => !take.includes(c));
  const took = [card].concat(take), before = YK.score(S, who);
  S.piles[who].push(...took);
  const after = YK.score(S, who);
  // 이번에 새로 났거나 달라진 점수
  const news = after.items.map(i => { const b = before.items.find(x => x.key === i.key); return b && b.pts === i.pts ? null : Object.assign({ d: i.pts - (b ? b.pts : 0) }, i); }).filter(Boolean);
  return { took, g: why.g ? g : undefined, why, card, full: why.g && YK.count(S, who, g) === size, sweep: take.length > 1, news };
};
YK.play = function (S, who, card, target) {
  if (S.over || S.phase !== 'play' || S.turn !== who) throw new Error('지금은 낼 수 없음');
  const i = S.hands[who].indexOf(card); if (i < 0) throw new Error('손에 없는 패');
  if (target !== null && target !== undefined && !S.floor.includes(target)) throw new Error('바닥에 없는 패');
  S.hands[who].splice(i, 1);
  const r = YK.tryTake(S, who, card, target);
  S.turnNo++;
  if (S.stock.length) { S.flip = S.stock.pop(); S.phase = 'flip'; } else YK.afterTurn(S, who);
  return r;
};
YK.resolve = function (S, who, target) {
  if (S.over || S.phase !== 'flip' || S.turn !== who) throw new Error('지금은 뒤집을 수 없음');
  if (target !== null && target !== undefined && !S.floor.includes(target)) throw new Error('바닥에 없는 패');
  const f = S.flip; S.flip = null;
  const r = YK.tryTake(S, who, f, target);
  YK.afterTurn(S, who);
  return r;
};
YK.afterTurn = function (S, who) {
  const sc = YK.score(S, who).total;
  if (sc >= S.R.goMin && sc > S.goAt[who]) { S.phase = 'go'; return; }
  YK.next(S, who);
};
YK.decide = function (S, who, go) {
  if (S.phase !== 'go' || S.turn !== who) throw new Error('고 · 스톱을 고를 때가 아님');
  if (!go) return YK.end(S, who);
  S.goes[who]++; S.goAt[who] = YK.score(S, who).total; YK.next(S, who);
};
YK.next = function (S, who) {
  if (S.hands.every(h => !h.length)) return YK.end(S, -1);
  S.turn = (who + 1) % S.n; S.phase = 'play';
};
YK.end = function (S, winner) { S.over = true; S.phase = 'over'; S.winner = winner; };

// ---------- 점수 ----------
// hide: 光 · 띠 · 짝을 모르는 것으로 칠 패(상대가 아직 모르는 패를 가늠할 때만 쓴다)
YK.score = function (S, who, hide) {
  const D = S.D, R = S.R, pile = S.piles[who], items = [];
  const sp = hide ? c => !hide.has(c) : () => true, has = c => pile.includes(c);
  let total = 0;
  const add = (kind, key, label, pts, cards) => { items.push({ kind, key, label, pts, cards }); total += pts; };
  S.sets.forEach(s => {
    const mine = s.cards.filter(has), G = D.groups[s.g];
    if (mine.length === s.cards.length) add('full', 'set' + s.g, G.h + ' 다 모음', s.cards.length === 4 ? R.full4 : R.full2, mine);
    else if (s.cards.length === 4 && mine.length === 3) add('three', 'set' + s.g, G.h + ' 석 장', R.three, mine);
  });
  const lights = pile.filter(c => S.light[c] && sp(c));
  if (lights.length) add('light', 'light', '光 ' + lights.length + '장', lights.length * R.light, lights);
  D.six[S.six].ch.forEach(i => { const ch = D.chans[i]; if (ch.herbs.every(h => has(h) && sp(h))) add('chan', 'chan' + i, ch.h + ' 光 다 모음', R.chan, ch.herbs.slice()); });
  const dan = D.cats.map((ct, c) => pile.filter(h => sp(h) && (D.herbs[h].p || []).some(m => D.methods[m].c === c)));
  dan.forEach((rb, c) => { if (rb.length >= R.danN) add('dan', 'dan' + c, YK.DAN[c] + ' · ' + D.cats[c].h + ' 띠 ' + rb.length + '장', R.dan + rb.length - R.danN, rb); });
  if (pile.length >= R.countFrom) add('count', 'count', '먹은 패 ' + pile.length + '장', 1 + pile.length - R.countFrom, []);
  const both = b => has(b.a) && has(b.b) && sp(b.a) && sp(b.b);
  const goods = D.good.filter(both), bads = D.bad.filter(both);
  const pl = b => b.kind + (b.kind.includes('·') ? ' (' + b.say + ')' : ' ' + b.say);          // 「相須 麻黃 · 桂枝」 · 「十八反 甘草 反 甘遂」
  goods.forEach(b => add('good', 'good' + D.good.indexOf(b), pl(b), R.good, [b.a, b.b]));
  bads.forEach(b => add('bad', 'bad' + D.bad.indexOf(b), pl(b), -R.bad, [b.a, b.b]));
  return { total, items, lights: lights.length, dan: dan.map(x => x.length), n: pile.length, bads, goods };
};
// 이긴 쪽이 받는 것: 점수 + 고 한 번에 1 · 세 번 고면 두 배 · 나가리 다음 판은 판돈 두 배. 진 사람마다 그만큼 물고, 고를 불렀던 사람은 두 배로 문다.
//   pts: 이긴 쪽이 받는 점수의 합(둘이 칠 때는 진 쪽이 무는 점수) · each: 사람마다 무는 점수 · coins: 사람마다 엽전이 얼마나 달라지나(점당 unit 냥)
YK.payout = function (S) {
  const unit = S.unit || 1, each = S.hands.map(() => 0);
  if (S.winner < 0) return { pts: 0, base: 0, each, coins: each.slice(), unit, lines: ['아무도 못 났어. 다음 판은 판돈이 두 배.'] };
  const w = S.winner, sc = YK.score(S, w).total, lines = ['점수 ' + sc];
  let base = sc;
  if (S.goes[w]) { base += S.goes[w]; lines.push('고 ' + S.goes[w] + '번 +' + S.goes[w]); }
  if (S.goes[w] >= 3) { base *= 2; lines.push('세 번 고 ×2'); }
  const caught = each.map((x, i) => i !== w && S.goes[i] > 0);
  if (S.n === 2 && caught.some(Boolean)) lines.push('고를 부른 상대를 잡음 ×2');
  if (S.stake > 1) { base *= S.stake; lines.push('판돈 ×' + S.stake); }
  base = Math.max(1, base);
  each.forEach((x, i) => { if (i !== w) each[i] = base * (caught[i] ? 2 : 1); });
  const pts = each.reduce((a, b) => a + b, 0);
  if (S.n > 2) lines.push('진 ' + (S.n - 1) + '명이 ' + base + '점씩' + (caught.some(Boolean) ? '(고를 불렀던 사람은 두 배)' : '') + ' = ' + pts + '점');
  if (unit > 1) lines.push('점당 ' + unit + '냥');
  return { pts, base, each, coins: each.map((x, i) => (i === w ? pts : -x) * unit), unit, lines };
};

// ---------- 상대 ----------
// knows: 이 패의 약군을 아는가 / knows2: 이 패의 光 · 띠 · 짝을 아는가. 패마다 정해진 확률로만 안다(판 안에서는 바뀌지 않는다).
//   가늠할 때만: opt.mind(card, 1 | 2) 를 주면 who 0 은 그 함수가 참인 패만 안다(아는 약재가 정해진 사람을 흉내 낸다).
const seat = (S, who, k) => { const st = YK.SEAT[who] || YK.SEAT[1]; return Math.max(0, Math.min(1, (k === 'know' ? S.skill + st.d : S.skill2 + st.d2))); };
const lvl = (S, who, a, b) => who === 0 ? (S.opt[a] === undefined ? (b && S.opt[b] !== undefined ? S.opt[b] : 1) : S.opt[a]) : seat(S, who, a);
YK.knows = (S, who, card) => who === 0 && S.opt.mind ? !!S.opt.mind(card, 1) : YK.hash(S.seed * 31 + who * 977 + 7, card) < lvl(S, who, 'know');
YK.knows2 = (S, who, card) => who === 0 && S.opt.mind ? !!S.opt.mind(card, 2) : YK.hash(S.seed * 37 + who * 613 + 11, card) < lvl(S, who, 'know2', 'know');
YK.gain = function (S, who, card, target) {          // 이 수를 두면 점수가 얼마나 달라지나(패 수 · 띠는 작은 덤으로)
  const g = S.gOf[card], same = S.floor.filter(c => S.gOf[c] === g), size = S.members[g].length;
  const take = S.gOf[target] === g && same.length === size - 1 ? same : [target], cand = [card].concat(take);
  const hide = new Set(cand.filter(c => !YK.knows2(S, who, c)));
  const before = YK.score(S, who).total;
  S.piles[who].push(...cand);
  const after = YK.score(S, who, hide).total;
  S.piles[who].length -= cand.length;
  return after - before + .1 * cand.length + cand.filter(c => !hide.has(c) && S.D.herbs[c].p).length * .3;
};
YK.bestTake = function (S, who, card) {
  const k1 = YK.knows(S, who, card), k2 = YK.knows2(S, who, card);
  let best = null;
  S.floor.forEach(t => {
    const why = YK.link(S, card, t); if (!why) return;
    const sure = (why.g && k1 && YK.knows(S, who, t)) || ((why.dan.length || why.light) && k2 && YK.knows2(S, who, t));
    if (sure) { const v = YK.gain(S, who, card, t); if (!best || v > best.v) best = { t, v }; }
  });
  return best;
};
YK.aiPlay = function (S, who) {
  const hand = S.hands[who]; let best = null;
  hand.forEach(c => { const b = YK.bestTake(S, who, c); if (b && (!best || b.v > best.v)) best = { card: c, target: b.t, v: b.v }; });
  if (best && best.v > 0) return { card: best.card, target: best.target };
  const unknown = hand.filter(c => !YK.knows(S, who, c));
  const lonely = hand.filter(c => !S.floor.some(t => YK.link(S, c, t)));
  return { card: pick(unknown.length ? unknown : lonely.length ? lonely : hand, S.rng), target: null };
};
YK.aiFlip = function (S, who) { const b = YK.bestTake(S, who, S.flip); return b && b.v > 0 ? b.t : null; };
YK.aiGo = function (S, who) {
  const opp = Math.max(...S.hands.map((h, i) => i === who ? -99 : YK.score(S, i).total)), left = S.hands[who].length;      // 가장 앞선 상대를 본다
  return left >= (S.n === 2 ? 3 : 2) && opp < S.R.goMin - 1 && S.rng() < .55;
};
// 검사 · 가늠용: 모두 같은 방식으로 두게 해서 한 판을 끝까지 돌린다(who 0 의 아는 정도는 opt.know · opt.know2).
YK.autoRound = function (D, seed, opt) {
  const S = YK.newRound(D, seed, opt); let guard = 0;
  while (!S.over && guard++ < 200) {
    const w = S.turn;
    if (S.phase === 'play') { const m = YK.aiPlay(S, w); YK.play(S, w, m.card, m.target); }
    else if (S.phase === 'flip') YK.resolve(S, w, YK.aiFlip(S, w));
    else if (S.phase === 'go') YK.decide(S, w, YK.aiGo(S, w));
  }
  return S;
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
