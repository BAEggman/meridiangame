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
//   events: 고스톱의 사건(쪽 · 따닥 · 쓸 · 뻑 · 흔들기 · 폭탄 · 총통)을 켤지. 판을 만들 때 opt.events 를 false 로 주면 그 판만 끈다(2026-12-27 이전의 규칙)
//   rob: 쪽 · 따닥 · 쓸 · 뻑 먹기 · 폭탄으로 상대마다 뺏는 맨 패 수(제 뻑을 제가 먹으면 두 배) / shakeX: 흔들기 · 폭탄 한 번의 배수 / fine: 헛흔들기 감점 / chong: 총통으로 나는 점수
//   bak: 박(光박 · 피박)과 고 배수(세 번 ×2 · 네 번 ×4 …)를 켤지. 光박 = 이긴 사람이 한 經의 光을 다 모았는데 진 사람은 光이 한 장도 없음 / bakPile: 이긴 사람이 장 수 점수를 냈고 진 사람의 먹은 패가 이보다 적으면 피박
//   chen: 六陳(묵을수록 좋은 여섯 약) chenN 장을 모으면 주는 점수(그 뒤 한 장에 1) / chenRate: 六陳이 드는 판의 몫 / meth: 같은 제법 띠 methN 장의 덤 / top: 같은 대분류의 약군 둘을 저마다 석 장 넘게 먹으면 주는 덤
//   mission: 판을 시작할 때의 문답(氣味 총론)을 맞히고 그 판을 이기면 곱하는 수
YK.RULE = { hand: 10, floor: 8, total: 48, goMin: 8, full4: 3, full2: 1, three: 1, countFrom: 16,
  light: 1, chan: 2, danN: 3, dan: 3, good: 2, bad: 2, goodSeed: .4, cross: true, events: true, rob: 1, shakeX: 2, fine: 1, chong: 10,
  bak: true, bakPile: 6, chen: 5, chenN: 3, chenRate: .34, meth: 2, methN: 3, top: 2, mission: 2 };
// 사람 수마다 달라지는 숫자(나머지는 RULE 그대로). 손패 × 사람 + 바닥 + 더미 = 48 이고, 더미는 낸 패 수와 같다(한 차례에 한 장 내고 한 장 뒤집는다).
//   lean: 덜 이은 약재를 한 판에 몇 장까지 내 앞(손패 · 바닥)으로 옮겨 짝을 맞춰 두나(YK.lean)
YK.TABLE = { 2: { hand: 10, floor: 8, goMin: 8, countFrom: 16, lean: 3, chong: 10, bakPile: 6 }, 3: { hand: 7, floor: 6, goMin: 5, countFrom: 11, lean: 2, chong: 7, bakPile: 4 }, 4: { hand: 5, floor: 8, goMin: 4, countFrom: 9, lean: 2, chong: 5, bakPile: 2 } };
YK.ruleOf = n => Object.assign({}, YK.RULE, YK.TABLE[n] || YK.TABLE[2]);
// 자리마다의 거간. 1번은 맞고의 너구리(판의 솜씨 그대로)이고, 넷이 칠 때 앉는 둘은 아는 것이 조금씩 다르다(d: 약군 · d2: 光 띠 짝).
YK.SEAT = [{ d: 0, d2: 0 }, { d: 0, d2: 0 }, { d: -.1, d2: .15 }, { d: .1, d2: -.1 }];
// 자리: 가진 엽전이 open 냥이 되면 열리고, 모자라면 다시 닫힌다. unit = 점당 엽전.
//   k = 그 자리의 거간이 패를 얼마나 더 잘 아는가(0 이면 판의 솜씨 그대로, 1 이면 모든 패를 안다: 솜씨 + (1 − 솜씨) × k)
//   w = 꾀: 차례마다 수를 읽을 확률(0 이면 예전 그대로 가장 큰 것을 먹고 아무 패나 버린다, 1 이면 늘 읽는다 — 아래 「꾀」)
//   k · w 는 로그 곡선이다: log₅(자리 번호) = 0 · .43 · .68 · .86 · 1. 오르는 폭이 .43 · .25 · .18 · .14 로 점점 줄고, 다섯째 자리에서 모든 패를 알고 늘 수를 읽는다.
//   그래서 「반을 이기려면 약재를 얼마나 알아야 하나」도 자리마다 로그 곡선으로 오른다(README 의 표 · node test/rooms.cjs 로 다시 잰다)
YK.ROOMS = [
  { name: '난전', unit: 1, open: 0, k: 0, w: 0, note: '길가에 편 자리야. 누구나 앉을 수 있어.' },
  { name: '약전 골목', unit: 5, open: 300, k: .43, w: .43, note: '약방이 늘어선 골목이야. 거간들이 패를 좀 더 알고, 버릴 패도 가려.' },
  { name: '객주', unit: 20, open: 1500, k: .68, w: .68, note: '큰 장사꾼이 묵는 집이야. 띠 · 光 · 짝까지 챙기고 네 족보를 끊으러 와.' },
  { name: '도가', unit: 100, open: 6000, k: .86, w: .86, note: '약령시의 큰 판이야. 거간들이 거의 모든 패를 알고 수를 읽어.' },
  { name: '감영', unit: 500, open: 30000, k: 1, w: 1, note: '약령시를 연 감영이야. 나라에 올릴 약재를 가리는 자리라 거간이 모든 패를 알아. 거의 다 알아야 이겨.' }
];
YK.roomFor = money => YK.ROOMS.reduce((best, r, i) => money >= r.open ? i : best, 0);      // 지금 엽전으로 앉을 수 있는 가장 큰 자리
// ---------- 약재 장부 → 얼마나 더 나와야 하나 ----------
// r = [혼자 이은 횟수, 틀리거나 놓친 횟수, 이름표를 보고 이은 횟수, 내 앞에 깔렸는데 못 이은 판 수, 마지막으로 혼자 이은 때(분)] · now 도 분.
// 돌려주는 값(need): 0 이 보통. 0 보다 크면 더 자주, 작으면 덜 나온다(YK.buildDeck 의 w, YK.lean 의 차례).
//   한 번도 안 깔린 약재 0 · 깔렸는데 못 이은 약재 .4 ~ .8(깔린 판이 늘수록) · 이름표를 보고서만 이은 약재 .6
//   혼자 이어 본 약재: 이은 횟수가 많을수록 덜 나온다 — 막 이었을 때 −횟수 ÷ (횟수 + 1): 한 번 −.5 · 두 번 −.67 · 세 번 −.75 · 다섯 번 −.83 · 열 번 −.91
//     (buildDeck 의 무게로는 1 ÷ (1 + 횟수): 한 번 이은 약재는 반, 세 번은 넷에 한 번, 열 번은 열하나에 한 번꼴)
//     날이 지나면 잊는 만큼 0(보통)으로 돌아온다. 이은 횟수가 늘수록 천천히 돌아온다(반감기 1.5일 → 3 → 6 … 60일). 0 을 넘어 더 자주 나오지는 않는다
//     (2026-12-27 까지는 횟수와 상관없이 −.35 였고 며칠 뒤에는 +.4 까지 올라가, 이어 본 약재가 안 본 약재보다 더 자주 돌아왔다)
//   틀리거나 놓친 것이 남아 있으면(틀림 − 혼자 이음 ÷ 2) 그 값이 위의 것보다 클 때 그 값
YK.needOf = function (r, now) {
  if (!r) return 0;
  const d = r[0] || 0, w = r[1] || 0, h = r[2] || 0, s = r[3] || 0, t = r[4] || 0;
  let v;
  if (d > 0) {
    const days = t ? Math.max(0, (now - t) / 1440) : 30, half = Math.min(60, 1.5 * Math.pow(2, Math.min(6, d - 1))), keep = Math.pow(.5, days / half);
    v = -(d / (d + 1)) * keep;
    if (v > -.02) v = 0;                                   // 다 잊은 것은 장부에 없는 것과 같게
  } else v = Math.max(s ? Math.min(.8, .3 + .1 * s) : 0, h ? .6 : 0);
  return Math.max(v, w - d * .5);
};
// need → 패를 고를 때의 무게(1 이 보통)
YK.weight = v => !v ? 1 : v >= 0 ? 1 + Math.min(4, v) * 1.5 : Math.max(.06, 1 + v);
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
  // need: 약재 이름 → 얼마나 더 나와야 하나. 0 보다 크면 더 자주(틀렸거나 아직 못 이은 약재 · 4 에서 일곱 배), 0 보다 작으면 덜(혼자 이어 본 약재 · 가장 적게는 열여섯에 한 번꼴)
  const w = h => YK.weight(need[D.herbs[h].h]), led = Object.keys(need).length > 0;
  const pickW = (arr, wt) => {                           // 무게대로 하나 고른다(무게가 모두 1 이면 pick 과 같은 것을 고르고, 무작위 수도 한 번만 쓴다)
    const ws = arr.map(wt); if (ws.every(x => x === 1)) return pick(arr, rng);
    let r = rng() * ws.reduce((a, b) => a + b, 0), k = 0; while (k < arr.length - 1 && (r -= ws[k]) > 0) k++;
    return arr[k];
  };
  // 짝의 무게: 둘 가운데 더 많이 이어 본 쪽. 장부가 있으면 그 약재가 낀 짝의 수로 나눈다
  //   (나쁜 짝 23쌍 가운데 川烏頭 · 草烏가 일곱 쌍씩이라, 고르게 뽑으면 그 둘이 세 판에 한 번씩 꼭 들어왔다)
  const inPairs = {}; if (led) D.bad.concat(D.good).forEach(b => { inPairs[b.a] = (inPairs[b.a] || 0) + 1; inPairs[b.b] = (inPairs[b.b] || 0) + 1; });
  const pw = b => led ? Math.min(w(b.a) / inPairs[b.a], w(b.b) / inPairs[b.b]) : 1;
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
  if (opt.chen && D.chen) D.chen.forEach(h => { if (fits([h])) want(h); });      // 六陳이 드는 판: 패가 있는 다섯을 모두 넣는다(무작위 수는 쓰지 않는다)
  const badOk = D.bad.filter(b => fits([b.a, b.b]));
  const seedBad = pickW(badOk.length ? badOk : D.bad, pw);                        // 꼭 넣는 나쁜 짝 · 좋은 짝도 덜 이어 본 것부터
  [seedBad.a, seedBad.b].forEach(want);
  const goodLean = led ? Math.max(.25, Math.min(1, Math.max(...D.good.map(b => Math.min(w(b.a), w(b.b)))))) : 1;      // 좋은 짝을 모두 많이 이어 보았으면 일부러 넣는 판도 줄인다
  if (rng() < R.goodSeed * goodLean) { const ok = D.good.filter(b => fits([b.a, b.b])); if (ok.length) { const s = pickW(ok, pw); [s.a, s.b].forEach(want); } }
  let total = chosen.reduce((s, g) => s + size(g), 0);
  const smalls = rng() < .5 && total + 4 <= R.total ? YK.shuffle(small.filter(g => !chosen.includes(g)), rng).slice(0, 2) : [];
  total += smalls.length * 2;
  const pool = big.filter(g => !chosen.includes(g));
  // 약군을 고르는 무게. 장부가 없으면 약군마다 같게(약재 무게의 평균 = 1). 장부가 있으면 약재 무게의 합:
  //   약재가 많은 약군이 그만큼 자주 뽑혀야 약재 하나하나가 고르게 나온다(평균으로 고르면 약재 넷뿐인 약군의 약재가 스물일곱인 약군의 약재보다 일곱 배 자주 나왔다)
  const gw = g => D.groups[g].herbs.reduce((s, h) => s + w(h), 0) / (led ? 1 : D.groups[g].herbs.length);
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
    rest.forEach(h => { if (paired.has(h) && rng() < .5 * Math.min(1, w(h))) take(h); });      // 짝이 있는 약재를 먼저 넣되, 많이 이어 본 것은 그만큼 덜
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
  const R = YK.ruleOf(n);
  if (opt.events === false) { R.events = false; R.bak = false; R.chen = R.meth = R.top = 0; R.mission = 1; }
  // 六陳이 드는 판인가: 씨앗으로 정한다(패를 고르는 무작위 수는 건드리지 않아, 六陳이 안 드는 판의 나눔은 예전과 같다)
  //   六陳 다섯을 이미 많이 이어 보았으면 그만큼 드물게 든다(장부의 무게 평균 · 넷에 한 번꼴까지만 줄인다)
  const chenLean = opt.need && D.chen ? Math.max(.25, Math.min(1, D.chen.reduce((a, h) => a + YK.weight(opt.need[D.herbs[h].h]), 0) / D.chen.length)) : 1;
  const chenOn = !!(R.chen && D.chen && (opt.chen === undefined || opt.chen === null ? YK.hash(seed, 60606) < R.chenRate * chenLean : opt.chen));
  const rng = YK.rng(seed), deck = YK.buildDeck(D, rng, opt.need, Object.assign({}, opt, { chen: chenOn }));
  const taste = YK.TASTE[opt.taste || 0], room = YK.ROOMS[opt.room || 0] || YK.ROOMS[0], up = v => v + (1 - v) * room.k;
  const S = { D, seed, rng, opt, taste, n, R, room: YK.ROOMS.indexOf(room), unit: opt.unit || room.unit, skill: up(opt.skill === undefined ? taste.skill : opt.skill),
    skill2: up(opt.skill2 !== undefined ? opt.skill2 : taste.skill2 !== undefined ? taste.skill2 : opt.skill === undefined ? taste.skill : opt.skill), gOf: deck.gOf, sets: deck.sets, members: {},
    six: deck.six, lights: deck.lights, light: {}, wit: opt.oppWit !== undefined ? opt.oppWit : room.w || 0,
    stock: [], floor: [], hands: each(), piles: each(), turn: (opt.first || 0) % n, phase: 'play', flip: null, goes: zero(), goAt: zero(),
    over: false, winner: -1, stake: opt.stake || 1, turnNo: 0, slips: [], focus: [],
    lock: {}, stuck: {}, tm: { took: [] }, shakes: zero(), shook: each(), fines: zero(), chong: -1, pair: {}, chenOn, chen: {}, mission: zero() };
  deck.sets.forEach(s => S.members[s.g] = s.cards.slice());
  deck.lights.forEach(h => { S.light[h] = 1; });
  if (chenOn) D.chen.forEach(h => { if (deck.gOf[h] !== undefined) S.chen[h] = 1; });      // 이 판에 든 六陳(맨 패로 치지 않는다)
  D.good.concat(D.bad).forEach(b => { if (deck.gOf[b.a] !== undefined && deck.gOf[b.b] !== undefined) S.pair[b.a] = S.pair[b.b] = 1; });      // 이 판에 짝이 함께 든 패(뺏는 패에서 뺀다)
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
  if ((S.lock[a] || S.lock[b]) && S.gOf[a] !== S.gOf[b]) return null;            // 뻑으로 묶인 패는 같은 약군의 넷째 장으로만 먹는다
  const D = S.D, pa = D.herbs[a].p || [], pb = D.herbs[b].p || [];
  const ca = pa.map(m => D.methods[m].c), dan = pb.map(m => D.methods[m].c).filter((c, i, arr) => ca.includes(c) && arr.indexOf(c) === i);
  const X = YK.RULE.cross, w = { g: S.gOf[a] === S.gOf[b], dan: X ? dan : [], light: !!(X && S.light[a] && S.light[b]) };
  return w.g || w.dan.length || w.light ? w : null;
};
// 이번에 새로 났거나 달라진 점수
const diff = (before, after) => after.items.map(i => { const b = before.items.find(x => x.key === i.key); return b && b.pts === i.pts ? null : Object.assign({ d: i.pts - (b ? b.pts : 0) }, i); }).filter(Boolean);
// ---------- 고스톱의 사건: 쪽 · 따닥 · 쓸 · 뻑 ----------
// 맨 패: 띠도 光도 없고 이 판에 짝(七情)도 없는 패. 화투의 피 자리다. 사건이 나면 상대마다 가장 나중에 먹은 맨 패를 n 장씩 뺏는다(없으면 못 뺏는다).
YK.plain = (S, c) => !S.D.herbs[c].p && !S.light[c] && !S.pair[c] && !S.chen[c];
YK.rob = function (S, who, n) {
  const out = [];
  S.piles.forEach((p, i) => {
    if (i === who) return;
    for (let k = 0; k < n; k++) {
      let j = p.length - 1; while (j >= 0 && !YK.plain(S, p[j])) j--;
      if (j < 0) break;
      const c = p.splice(j, 1)[0]; S.piles[who].push(c); out.push({ from: i, card: c });
    }
  });
  return out;
};
const event = (S, who, r, kind, n) => { if (S.R.events) r.ev.push({ kind, robbed: YK.rob(S, who, n === undefined ? S.R.rob : n) }); };
// 뻑으로 묶인 석 장을 넷째 장으로 먹었는가(제가 낸 뻑이면 두 배로 뺏는다)
const eat = function (S, who, r) {
  if (!S.R.events || !r.took.length || !r.why.g || S.stuck[r.g] === undefined || !r.sweep) return;
  const mine = S.stuck[r.g] === who; delete S.stuck[r.g]; r.took.forEach(c => { delete S.lock[c]; });
  event(S, who, r, mine ? 'eatOwn' : 'eat', S.R.rob * (mine ? 2 : 1));
};
const lastTurn = S => S.hands.every(h => !h.length) && !S.stock.length;
// 지금 뒤집힌 패가 뻑인가: 이번 차례에 손패로 같은 약군 두 장을 먹었고, 그 약군의 넷째 장이 바닥에 없다. 뻑은 짚을 것 없이 난다
YK.forced = function (S) {
  if (!S.R.events || S.phase !== 'flip' || S.flip === null) return false;
  const g = S.gOf[S.flip], tm = S.tm;
  return tm.g === g && tm.took.length === 2 && S.members[g].length === 4 && !S.floor.some(c => S.gOf[c] === g);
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
  const news = diff(before, after);
  return { took, g: why.g ? g : undefined, why, card, full: why.g && YK.count(S, who, g) === size, sweep: take.length > 1, news };
};
YK.play = function (S, who, card, target) {
  if (S.over || S.phase !== 'play' || S.turn !== who) throw new Error('지금은 낼 수 없음');
  const i = S.hands[who].indexOf(card); if (i < 0) throw new Error('손에 없는 패');
  if (target !== null && target !== undefined && !S.floor.includes(target)) throw new Error('바닥에 없는 패');
  S.hands[who].splice(i, 1);
  const before = YK.score(S, who), r = YK.tryTake(S, who, card, target);
  S.turnNo++; r.ev = [];
  S.tm = { laid: r.took.length ? null : card, g: r.took.length && r.why.g ? r.g : undefined, took: r.took.slice() };      // 이번 차례에 손패로 한 일(뒤집은 패와 맞물려 쪽 · 따닥 · 뻑이 난다)
  eat(S, who, r);
  if (r.ev.length) r.news = diff(before, YK.score(S, who));
  if (S.stock.length) { S.flip = S.stock.pop(); S.phase = 'flip'; } else YK.afterTurn(S, who);
  return r;
};
YK.resolve = function (S, who, target) {
  if (S.over || S.phase !== 'flip' || S.turn !== who) throw new Error('지금은 뒤집을 수 없음');
  if (target !== null && target !== undefined && !S.floor.includes(target)) throw new Error('바닥에 없는 패');
  const f = S.flip, tm = S.tm, before = YK.score(S, who);
  let r;
  if (YK.forced(S)) {                                    // 뻑: 먹었던 두 장을 도로 내놓고 석 장이 바닥에 묶인다
    const g = S.gOf[f], cards = tm.took.concat([f]);
    S.flip = null;
    S.piles[who] = S.piles[who].filter(c => !tm.took.includes(c)); S.floor.push(...cards); cards.forEach(c => { S.lock[c] = 1; }); S.stuck[g] = who;
    r = { took: [], card: f, ppeok: { g, cards }, could: [], also: [], ev: [{ kind: 'ppeok', robbed: [] }] };
  } else {
    S.flip = null;
    r = YK.tryTake(S, who, f, target); r.ev = [];
    if (r.took.length) {
      if (tm.laid !== null && tm.laid !== undefined && r.took.includes(tm.laid)) event(S, who, r, 'jjok');                              // 쪽: 방금 내려놓은 패를 뒤집은 패로 바로 먹음
      else if (r.why.g && tm.g === r.g && tm.took.length === 2 && r.took.length === 2 && S.members[r.g].length === 4) event(S, who, r, 'ttadak');   // 따닥: 손패로 둘, 뒤집은 패로 둘, 한 차례에 넉 장
      eat(S, who, r);
    }
    if (!S.floor.length && (r.took.length || tm.took.length) && !lastTurn(S)) event(S, who, r, 'sseul');                                 // 쓸: 바닥을 비움(마지막 차례는 치지 않는다)
  }
  if (r.ev.length) r.news = diff(before, YK.score(S, who));
  S.tm = { took: [] }; S.solo = 0;
  YK.afterTurn(S, who);
  return r;
};
// ---------- 흔들기 · 폭탄 · 총통 ----------
// 손패의 같은 약군(넉 장짜리) 석 장을 스스로 짚어 보인다. cards 석 장 = 흔들기, 석 장 + 바닥의 넷째 장(target) = 폭탄, 넉 장 = 총통.
//   흔들기: 이기면 shakeX 배(약군마다 한 번). 그 차례는 이어서 패를 낸다.
//   폭탄: 석 장을 한꺼번에 내고 넉 장을 다 먹는다 · 맨 패를 뺏는다 · 흔들기와 같은 배수(이미 흔든 약군이면 배수는 그대로). 손패가 두 장 모자라게 되므로 끝에 두 번은 뒤집기만 한다.
//   총통: 그 자리에서 chong 점으로 난다.
//   틀리면(같은 약군이 아니거나 넷째 장이 아니면) 아무 일도 없고 fine 점이 깎인다.
YK.shake = function (S, who, cards, target) {
  if (!S.R.events || S.over || S.phase !== 'play' || S.turn !== who) throw new Error('지금은 흔들 수 없음');
  const hand = S.hands[who], bomb = target !== null && target !== undefined;
  if (!(cards.length === 3 || (cards.length === 4 && !bomb)) || new Set(cards).size !== cards.length || !cards.every(c => hand.includes(c))) throw new Error('손패 석 장(총통은 넉 장)을 골라야 함');
  if (bomb && !S.floor.includes(target)) throw new Error('바닥에 없는 패');
  const g = S.gOf[cards[0]], kind = cards.length === 4 ? 'chong' : bomb ? 'bomb' : 'shake';
  const same = cards.every(c => S.gOf[c] === g) && S.members[g].length === 4, done = S.shook[who].includes(g);
  if (same && kind === 'shake' && done) return { ok: false, again: true, kind, g, cards };            // 이미 흔든 약군: 벌은 없다
  if (!same || (bomb && S.gOf[target] !== g)) { S.fines[who]++; return { ok: false, kind, cards, target: bomb ? target : null }; }
  if (kind === 'chong') { S.chong = who; YK.end(S, who); return { ok: true, kind, g, cards }; }
  if (!done) { S.shook[who].push(g); S.shakes[who]++; }
  if (kind === 'shake') return { ok: true, kind, g, cards };
  const before = YK.score(S, who), took = cards.concat([target]);
  S.hands[who] = hand.filter(c => !cards.includes(c)); S.floor = S.floor.filter(c => c !== target); S.piles[who].push(...took);
  const r = { ok: true, kind, g, cards, target, took, ev: [], full: true };
  event(S, who, r, 'bomb');
  r.news = diff(before, YK.score(S, who));
  S.turnNo++; S.tm = { took: took.slice() };
  if (S.stock.length) { S.flip = S.stock.pop(); S.phase = 'flip'; } else YK.afterTurn(S, who);
  return r;
};
// 손패에서 흔들 수 있는 묶음(검사 · 상대가 쓴다): [{ g, cards, target }] — target 은 바닥에 있는 넷째 장(없으면 null)
YK.shakeable = function (S, who) {
  const by = {}; S.hands[who].forEach(c => { (by[S.gOf[c]] = by[S.gOf[c]] || []).push(c); });
  return Object.keys(by).map(Number).filter(g => by[g].length >= 3 && S.members[g].length === 4).map(g => { const t = S.floor.find(c => S.gOf[c] === g); return { g, cards: by[g], target: t === undefined ? null : t }; });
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
  if (lastTurn(S)) return YK.end(S, -1);
  S.turn = (who + 1) % S.n;
  if (S.hands[S.turn].length) { S.phase = 'play'; return; }
  if (!S.stock.length) return YK.end(S, -1);
  S.tm = { took: [] }; S.flip = S.stock.pop(); S.phase = 'flip'; S.turnNo++; S.solo = 1;            // 폭탄으로 손패가 먼저 떨어진 사람은 뒤집기만 한다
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
  if (R.meth) D.methods.forEach((m, mi) => { const hs = pile.filter(h => sp(h) && (D.herbs[h].p || []).includes(mi)); if (hs.length >= R.methN) add('meth', 'meth' + mi, m.h + ' ' + hs.length + '장', R.meth, hs); });      // 같은 제법 석 장
  if (R.chen && S.chenOn) { const cs = pile.filter(h => S.chen[h] && sp(h)); if (cs.length >= R.chenN) add('chen', 'chen', '六陳 ' + cs.length + '장', R.chen + cs.length - R.chenN, cs); }
  if (R.top) {                                                    // 같은 대분류의 약군 둘을 저마다 석 장 넘게
    const tops = {};
    S.sets.forEach(s => { const t = D.groups[s.g].top; if (t && s.cards.length === 4 && s.cards.filter(has).length >= 3) (tops[t] = tops[t] || []).push(s); });
    Object.keys(tops).forEach(t => { if (tops[t].length >= 2) add('top', 'top' + t, t + ' 약군 ' + tops[t].length + '개', R.top * (tops[t].length - 1), tops[t].reduce((a, x) => a.concat(x.cards.filter(has)), [])); });
  }
  if (pile.length >= R.countFrom) add('count', 'count', '먹은 패 ' + pile.length + '장', 1 + pile.length - R.countFrom, []);
  const both = b => has(b.a) && has(b.b) && sp(b.a) && sp(b.b);
  const goods = D.good.filter(both), bads = D.bad.filter(both);
  const pl = b => b.kind + (b.kind.includes('·') ? ' (' + b.say + ')' : ' ' + b.say);          // 「相須 麻黃 · 桂枝」 · 「十八反 甘草 反 甘遂」
  goods.forEach(b => add('good', 'good' + D.good.indexOf(b), pl(b), R.good, [b.a, b.b]));
  bads.forEach(b => add('bad', 'bad' + D.bad.indexOf(b), pl(b), -R.bad, [b.a, b.b]));
  if (S.fines[who]) add('fine', 'fine', '헛흔들기 ' + S.fines[who] + '번', -S.fines[who] * R.fine, []);
  return { total, items, lights: lights.length, dan: dan.map(x => x.length), n: pile.length, bads, goods };
};
// 이긴 쪽이 받는 것: 점수 + 고 한 번에 1 · 세 번 고면 두 배 · 나가리 다음 판은 판돈 두 배. 진 사람마다 그만큼 물고, 고를 불렀던 사람은 두 배로 문다.
//   pts: 이긴 쪽이 받는 점수의 합(둘이 칠 때는 진 쪽이 무는 점수) · each: 사람마다 무는 점수 · coins: 사람마다 엽전이 얼마나 달라지나(점당 unit 냥)
YK.payout = function (S) {
  const unit = S.unit || 1, each = S.hands.map(() => 0);
  if (S.winner < 0) return { pts: 0, base: 0, each, coins: each.slice(), unit, lines: ['아무도 못 났어. 다음 판은 판돈이 두 배.'] };
  const w = S.winner, chong = S.chong === w, sc = chong ? S.R.chong : YK.score(S, w).total, lines = [chong ? '총통 ' + sc + '점' : '점수 ' + sc];
  let base = sc;
  if (S.goes[w]) { base += S.goes[w]; lines.push('고 ' + S.goes[w] + '번 +' + S.goes[w]); }
  if (S.goes[w] >= 3) { const k = S.R.bak ? Math.pow(2, S.goes[w] - 2) : 2; base *= k; lines.push((['세', '네', '다섯', '여섯'][S.goes[w] - 3] || S.goes[w]) + ' 번 고 ×' + k); }
  if (S.shakes[w]) { const k = Math.pow(S.R.shakeX, S.shakes[w]); base *= k; lines.push('흔들기 ×' + k); }
  if (S.mission[w] && S.R.mission > 1) { base *= S.R.mission; lines.push('미션 ×' + S.R.mission); }
  const caught = each.map((x, i) => i !== w && S.goes[i] > 0);
  if (S.n === 2 && caught.some(Boolean)) lines.push('고를 부른 상대를 잡음 ×2');
  // 박: 이긴 사람이 한 經의 光을 다 모았는데 光을 한 장도 못 먹은 사람(光박), 이긴 사람이 장 수 점수를 냈는데 먹은 패가 bakPile 장이 안 되는 사람(피박)은 저마다 두 배로 문다. 총통에는 없다
  const ws = chong || !S.R.bak ? null : YK.score(S, w), bak = each.map(() => ({ light: false, pile: false }));
  if (ws) each.forEach((x, i) => { if (i === w) return; bak[i].light = ws.items.some(it => it.kind === 'chan') && YK.score(S, i).lights === 0; bak[i].pile = ws.items.some(it => it.kind === 'count') && S.piles[i].length < S.R.bakPile; });
  if (S.n === 2) bak.forEach(b => { if (b.light) lines.push('光박 ×2'); if (b.pile) lines.push('피박 ×2'); });
  if (S.stake > 1) { base *= S.stake; lines.push('판돈 ×' + S.stake); }
  base = Math.max(1, base);
  each.forEach((x, i) => { if (i !== w) each[i] = base * (caught[i] ? 2 : 1) * (bak[i].light ? 2 : 1) * (bak[i].pile ? 2 : 1); });
  const pts = each.reduce((a, b) => a + b, 0);
  if (S.n > 2) lines.push('진 ' + (S.n - 1) + '명이 ' + base + '점씩' + (caught.some(Boolean) ? '(고를 불렀던 사람은 두 배)' : '') + (bak.some(b => b.light || b.pile) ? '(박은 두 배)' : '') + ' = ' + pts + '점');
  if (unit > 1) lines.push('점당 ' + unit + '냥');
  return { pts, base, each, coins: each.map((x, i) => (i === w ? pts : -x) * unit), unit, lines, bak };
};

// ---------- 상대 ----------
// knows: 이 패의 약군을 아는가 / knows2: 이 패의 光 · 띠 · 짝을 아는가. 패마다 정해진 확률로만 안다(판 안에서는 바뀌지 않는다).
//   가늠할 때만: opt.mind(card, 1 | 2) 를 주면 who 0 은 그 함수가 참인 패만 안다(아는 약재가 정해진 사람을 흉내 낸다).
const seat = (S, who, k) => { const st = YK.SEAT[who] || YK.SEAT[1]; return Math.max(0, Math.min(1, (k === 'know' ? S.skill + st.d : S.skill2 + st.d2))); };
const lvl = (S, who, a, b) => who === 0 ? (S.opt[a] === undefined ? (b && S.opt[b] !== undefined ? S.opt[b] : 1) : S.opt[a]) : seat(S, who, a);
YK.knows = (S, who, card) => S.lock[card] ? true : who === 0 && S.opt.mind ? !!S.opt.mind(card, 1) : YK.hash(S.seed * 31 + who * 977 + 7, card) < lvl(S, who, 'know');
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
// ---------- 꾀(수읽기) ----------
// 자리가 오를수록 거간은 패를 더 알 뿐 아니라 더 잘 둔다(YK.ROOMS 의 w). 꾀가 0 이면 예전 그대로다: 가장 점수가 큰 것을 먹고, 먹을 것이 없으면 아무 패나 버리고, 고는 동전 던지듯 부른다.
// 꾀가 있으면 차례마다 그 확률로 수를 읽는다:
//   ① 먹을 때: 지금 나는 점수 + 족보에 다가서는 만큼(hope) + 그 패를 상대가 먹었다면 얻었을 만큼(끊기)
//   ② 버릴 때: 상대가 받아먹기 쉽고 값진 패는 쥐고, 아무도 못 먹을 패 · 손에 짝이 있어 다음 차례에 도로 먹을 패부터 내려놓는다
//   ③ 고 · 스톱: 상대가 나기까지 얼마나 남았는지, 내가 점수를 더 낼 수 있는지를 보고 정한다
// 보이는 것만 쓴다: 바닥 · 먹은 패 · 제 손패. 더미와 남의 손패는 들여다보지 않는다. 약군 · 족보를 모르는 패는 모르는 채로 가늠한다.
// 가늠할 때만: opt.wit 는 who 0(가상 플레이어)의 꾀, opt.oppWit 는 거간들의 꾀를 자리와 달리 줄 때.
//   goMax: 거간이 부르는 고는 이만큼까지(고 배수가 끝없이 불어나 한 판에 자리에서 쫓겨나는 일을 막는다) · goSafe · goTurns: 고를 부를 만큼 상대가 멀고 내 차례가 넉넉한가
YK.WIT = { hope: 1, deny: .5, deny4: .35, tempo: .25, mine: .5, pair: .7, keep: .12, blind: .2, jjok: 1, goSafe: 3.4, goTurns: 1.6, goMax: 3 };
const witOf = (S, who) => who === 0 ? S.opt.wit || 0 : S.wit || 0;
const keen = (S, who) => { const w = witOf(S, who); return w >= 1 || (w > 0 && S.rng() < w); };      // 이번 차례에 수를 읽는가(꾀 0 · 1 은 무작위 수를 쓰지 않는다)
const kept = new WeakMap();
const deckInfo = function (S) {                        // 이 판의 패를 족보별로 묶은 것(판마다 한 번만 센다)
  let x = kept.get(S); if (x) return x;
  const D = S.D, all = S.sets.reduce((a, s) => a.concat(s.cards), []), inDeck = c => S.gOf[c] !== undefined;
  x = { all, cat: D.cats.map((ct, c) => all.filter(h => (D.herbs[h].p || []).some(m => D.methods[m].c === c))), meth: {},
    chan: D.six[S.six].ch.map(i => D.chans[i].herbs.slice()), chen: all.filter(h => S.chen[h]), good: D.good.filter(b => inDeck(b.a) && inDeck(b.b)) };
  all.forEach(h => (D.herbs[h].p || []).forEach(m => (x.meth[m] = x.meth[m] || []).push(h)));
  kept.set(S, x); return x;
};
// 아직 점수는 아니지만 족보에 다가선 만큼. 남이 먹어 버려 못 채울 족보는 치지 않는다. hide: 띠 · 光을 모르는 것으로 칠 패
YK.hope = function (S, who, hide) {
  const X = deckInfo(S), R = S.R, pile = S.piles[who], mine = new Set(pile), gone = new Set(), sp = c => !hide || !hide.has(c);
  S.piles.forEach((p, i) => { if (i !== who) p.forEach(c => gone.add(c)); });
  const cnt = cards => { let m = 0, free = 0; cards.forEach(c => { if (mine.has(c)) { if (sp(c)) m++; } else if (!gone.has(c)) free++; }); return [m, free]; };
  let v = 0;
  S.sets.forEach(s => {                                   // 약군 두 장: 석 장(1점) · 넉 장(3점)이 보인다
    if (s.cards.length !== 4) return;
    let m = 0, lost = 0; s.cards.forEach(c => { if (mine.has(c)) m++; else if (gone.has(c)) lost++; });
    if (m === 2) v += lost === 0 ? .55 : lost === 1 ? .25 : 0; else if (m === 3 && !lost) v += .8;
  });
  X.cat.forEach(cards => { const [m, free] = cnt(cards); if (m && m < R.danN) { if (m + free >= R.danN) v += m === R.danN - 1 ? 1.1 : .3; } else if (m >= R.danN && free) v += .3; });      // 띠
  if (R.meth) for (const k in X.meth) { const [m, free] = cnt(X.meth[k]); if (m === R.methN - 1 && free) v += .6; }
  X.chan.forEach(cards => {                              // 한 經의 光을 다 모으는 덤
    if (cards.some(c => S.gOf[c] === undefined || gone.has(c))) return;
    const m = cnt(cards)[0]; if (m && m < cards.length) v += R.chan * .8 * Math.pow(m / cards.length, 2);
  });
  if (R.chen && S.chenOn) { const [m, free] = cnt(X.chen); if (m && m < R.chenN) { if (m + free >= R.chenN) v += m === R.chenN - 1 ? 1.8 : .5; } else if (m >= R.chenN && free) v += .4; }
  if (pile.length < R.countFrom) v += Math.max(0, pile.length - (R.countFrom - 6)) * .12;      // 장 수 점수가 가까워진다
  X.good.forEach(b => { const ha = mine.has(b.a) && sp(b.a), hb = mine.has(b.b) && sp(b.b); if (ha !== hb && !gone.has(ha ? b.b : b.a)) v += R.good * .35; });
  return v;
};
const stand = (S, who, hide) => YK.score(S, who, hide).total + YK.WIT.hope * YK.hope(S, who, hide);
// owner 가 cards 를 먹으면 얼마나 나아지나(지금 점수 + 족보에 다가서는 만큼). viewer 가 띠 · 光을 모르는 패는 모르는 채로 센다
const worth = function (S, owner, viewer, cards) {
  const hide = new Set(cards.filter(c => !YK.knows2(S, viewer, c))), before = stand(S, owner);
  S.piles[owner].push(...cards);
  const after = stand(S, owner, hide);
  S.piles[owner].length -= cards.length;
  return after - before;
};
// 수를 읽는 거간의 셈: 내가 나아지는 만큼 + 바닥에서 걷어 가는 패가 가장 앞선 상대에게 주었을 만큼(끊기)
YK.gain2 = function (S, who, card, target) {
  const g = S.gOf[card], same = S.floor.filter(c => S.gOf[c] === g), take = S.gOf[target] === g && same.length === S.members[g].length - 1 ? same : [target];
  let deny = 0; S.piles.forEach((p, i) => { if (i !== who) deny = Math.max(deny, worth(S, i, who, take)); });
  return worth(S, who, who, [card].concat(take)) + .1 * (take.length + 1) + deny * (S.n === 2 ? YK.WIT.deny : YK.WIT.deny4);
};
YK.bestTake = function (S, who, card, sharp) {
  const k1 = YK.knows(S, who, card), k2 = YK.knows2(S, who, card);
  let best = null;
  S.floor.forEach(t => {
    const why = YK.link(S, card, t); if (!why) return;
    const sure = (why.g && k1 && YK.knows(S, who, t)) || ((why.dan.length || why.light) && k2 && YK.knows2(S, who, t));
    if (sure) { const v = sharp ? YK.gain2(S, who, card, t) : YK.gain(S, who, card, t); if (!best || v > best.v) best = { t, v }; }
  });
  return best;
};
// 먹을 것이 없을 때 내려놓을 패를 고른다: 값이 가장 작은 패(상대가 받아먹을 만큼 − 내가 도로 먹을 만큼)
YK.layCost = function (S, who, c, V) {
  const W = YK.WIT, g = S.gOf[c], k1 = YK.knows(S, who, c), k2 = YK.knows2(S, who, c);
  let links = 0, mates = 0;
  V.unseen.forEach(x => { const w = YK.link(S, c, x); if (!w) return; if (w.g) { if (k1) { links++; mates++; } else if ((w.dan.length || w.light) && k2) links++; } else if (k2) links++; });
  if (!k1) { links += 1.5; mates = 1.5; }                  // 약군을 모르는 패: 짝이 한두 장 숨어 있다고 본다
  const pHand = 1 - Math.pow(1 - V.hf, links), pFlip = Math.min(1, links / V.n), pOpp = 1 - (1 - pHand) * Math.pow(1 - pFlip, S.n - 1);      // 내 다음 차례 전에 남이 받아먹을 확률
  const mineW = Math.max(0, worth(S, who, who, [c]));
  let oppW = 0; S.piles.forEach((p, i) => { if (i !== who) oppW = Math.max(oppW, worth(S, i, who, [c])); });
  let cost = pOpp * (oppW + W.tempo + W.mine * mineW);
  cost += W.keep * Math.min(3, mates) * (.4 + mineW);      // 쥐고 있으면 뒤에 깔릴 짝을 먹을 수 있다
  cost -= pFlip * (W.jjok + mineW);                        // 내려놓자마자 뒤집은 패로 도로 먹을 수도 있다(쪽)
  if (k1) {
    const size = S.members[g].length, onFloor = S.floor.filter(x => S.gOf[x] === g && YK.knows(S, who, x)).length;
    if (size === 4 && onFloor === 2 && mates && !S.hands[who].some(x => x !== c && S.gOf[x] === g)) cost += V.hf * (S.R.full4 + .4);      // 바닥에 석 장이 모이면 넷째 장을 쥔 사람이 통째로 쓴다
  } else cost -= W.blind;                                  // 모르는 패는 쥐고 있어도 쓸 데가 없다
  let back = null;                                         // 손에 이 패와 짝이 되는 패(같은 약군 · 같은 빛깔 띠 · 光끼리)가 있으면 다음 차례에 도로 먹는다
  S.hands[who].forEach(x => {
    if (x === c) return; const w = YK.link(S, c, x); if (!w) return;
    if (!((w.g && k1 && YK.knows(S, who, x)) || ((w.dan.length || w.light) && k2 && YK.knows2(S, who, x)))) return;
    const v = worth(S, who, who, [c, x]) + .2; if (back === null || v > back) back = v;
  });
  if (back !== null) cost -= (1 - pOpp) * W.pair * back;
  return cost;
};
YK.layBest = function (S, who) {
  const hand = S.hands[who], seen = new Set(hand.concat(S.floor)); S.piles.forEach(p => p.forEach(c => seen.add(c)));
  const unseen = deckInfo(S).all.filter(c => !seen.has(c)), others = S.hands.reduce((a, h, i) => a + (i === who ? 0 : h.length), 0);
  const V = { unseen, n: Math.max(1, unseen.length), hf: unseen.length ? Math.min(1, others / unseen.length) : 0 };
  let best = null;
  hand.forEach(c => { const v = YK.layCost(S, who, c, V) + S.rng() * 1e-6; if (!best || v < best.v) best = { c, v }; });
  return best.c;
};
YK.aiPlay = function (S, who) {
  const hand = S.hands[who], sharp = keen(S, who); let best = null;
  hand.forEach(c => { const b = YK.bestTake(S, who, c, sharp); if (b && (!best || b.v > best.v)) best = { card: c, target: b.t, v: b.v }; });
  if (best && best.v > 0) return { card: best.card, target: best.target };
  if (sharp) return { card: YK.layBest(S, who), target: null };
  const unknown = hand.filter(c => !YK.knows(S, who, c));
  const lonely = hand.filter(c => !S.floor.some(t => YK.link(S, c, t)));
  return { card: pick(unknown.length ? unknown : lonely.length ? lonely : hand, S.rng), target: null };
};
// 흔들 것이 있고 그 석 장(넉 장)을 모두 알면 흔든다. 바닥의 넷째 장도 알면 폭탄. 모르는 것을 찍어서 흔들지는 않는다.
YK.aiShake = function (S, who) {
  if (!S.R.events) return null;
  for (const x of YK.shakeable(S, who)) {
    const cs = x.cards.filter(c => YK.knows(S, who, c));
    if (cs.length === 4) return { cards: cs, target: null };
    if (cs.length < 3) continue;
    if (x.target !== null && YK.knows(S, who, x.target)) return { cards: cs.slice(0, 3), target: x.target };
    if (!S.shook[who].includes(x.g)) return { cards: cs.slice(0, 3), target: null };
  }
  return null;
};
// 한 차례의 「내기」를 상대처럼 둔다(흔들기 · 폭탄 · 총통까지). 돌려주는 것: [흔든 결과 또는 null, 낸 결과 또는 null]
YK.aiTurn = function (S, who) {
  const sh = YK.aiShake(S, who), a = sh ? YK.shake(S, who, sh.cards, sh.target) : null;
  if (a && a.ok && a.kind !== 'shake') return [a, null];
  const m = YK.aiPlay(S, who);
  return [a, YK.play(S, who, m.card, m.target)];
};
YK.aiFlip = function (S, who) { const b = YK.bestTake(S, who, S.flip, keen(S, who)); return b && b.v > 0 ? b.t : null; };
// 고 · 스톱. 꾀가 없으면: 상대가 나기 두 점 전이 아니고 손패가 남았으면 반쯤 고.
// 수를 읽으면: 고를 부른 상대가 있으면 바로 스톱(잡으면 두 배) · 내가 한 차례에 점수를 더 낼 확률 q 를 가늠해, 그 사이 가장 앞선 상대가 못 날 만큼 멀고 내 차례가 넉넉할 때만 고
YK.aiGo = function (S, who) {
  const left = S.hands[who].length;
  if (keen(S, who)) {
    const W = YK.WIT, R = S.R; let need = 99, caught = false;
    S.hands.forEach((h, i) => { if (i === who) return; if (S.goes[i] > 0) caught = true; need = Math.min(need, R.goMin - YK.score(S, i).total - Math.min(1.5, YK.hope(S, i) * .4)); });
    if (caught || !left || S.goes[who] >= W.goMax) return false;
    const q = (S.piles[who].length >= R.countFrom - 1 ? .8 : Math.min(.75, .3 + .12 * YK.hope(S, who))) * (.35 + .65 * lvl(S, who, 'know'));      // 아는 패가 적으면 점수도 더디게 난다
    return left >= Math.ceil(W.goTurns / q) && need >= W.goSafe + 1 / q - (S.goes[who] >= 2 ? .5 : 0);
  }
  const opp = Math.max(...S.hands.map((h, i) => i === who ? -99 : YK.score(S, i).total));      // 가장 앞선 상대를 본다
  return left >= (S.n === 2 ? 3 : 2) && opp < S.R.goMin - 1 && S.rng() < .55;
};
// 검사 · 가늠용: 모두 같은 방식으로 두게 해서 한 판을 끝까지 돌린다(who 0 의 아는 정도는 opt.know · opt.know2).
YK.autoRound = function (D, seed, opt) {
  const S = YK.newRound(D, seed, opt); let guard = 0;
  while (!S.over && guard++ < 200) {
    const w = S.turn;
    if (S.phase === 'play') YK.aiTurn(S, w);
    else if (S.phase === 'flip') YK.resolve(S, w, YK.aiFlip(S, w));
    else if (S.phase === 'go') YK.decide(S, w, YK.aiGo(S, w));
  }
  return S;
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
