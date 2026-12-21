'use strict';
// 단로 — 규칙. 화면 없이 돈다(node 검사에서도 그대로 쓴다).
(function (root) {
const DR = root.DR = {};

DR.rng = function (seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
DR.hash = function (a, b) { let h = (2166136261 ^ a) >>> 0; h = Math.imul(h ^ b, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
DR.shuffle = function (arr, rng) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };

// 숫자는 여기 한 곳에서 바꾼다.
DR.RULE = {
  days: 5, hearts: 3,
  orders: [3, 3, 3, 4, 4],            // 날마다 주문서 수
  slack: [5, 4, 4, 4, 4],             // 꼭 필요한 불 수에 얹어 주는 장작
  clue: [0, 0, .5, 1, 1],             // 주문서가 이름 대신 단서로 올 확률
  peek: 1,                            // 도감 한 쪽을 펴 보는 값(장작) — 첫날은 거저
  clot: 3                             // 헛불(氣滯)이 이만큼 쌓이면 血瘀가 되어 장작 하나를 더 잃는다
};
// 날마다 주문이 나오는 산물(뒤로 갈수록 깊은 것) · must 는 그날 꼭 끼는 것
DR.POOL = [
  { from: ['營氣', '衛氣', '津液', '宗氣'], must: [] },
  { from: ['營氣', '衛氣', '津液', '宗氣', '後天之精', '血'], must: ['血'] },
  { from: ['宗氣', '血', '腎中精氣', '營氣', '衛氣', '津液'], must: ['腎中精氣'] },
  { from: ['元氣', '血', '宗氣', '天癸', '衛氣', '營氣', '津液'], must: ['元氣'] },
  { from: ['元氣', '血', '宗氣', '天癸', '衛氣', '營氣', '津液', '腎中精氣'], must: ['元氣', '血'] }
];

DR.ix = function (D) { if (!D._ix) { D._ix = {}; D.items.forEach((it, i) => D._ix[it.h] = i); D._rec = {}; D.rec.forEach(r => D._rec[r.out] = r); } return D._ix; };
DR.recOf = function (D, item) { DR.ix(D); return D._rec[item]; };
const key = (ins, at) => ins.slice().sort((a, b) => a - b).join('+') + '@' + at;

// 빈 선반에서 wants 를 차례로 다 지어내는 데 드는 불 수(밑재료는 하루에 한 번만 짓는다)
DR.steps = function (D, want, st) {
  const out = [];
  (function get(item) {
    const it = D.items[item];
    if (it.kind === 'raw') return;
    const r = DR.recOf(D, item);
    if (it.kind === 'base') { if (!st.base[item]) { r.ins.forEach(get); out.push(r); st.base[item] = true; } return; }
    if (st.stock[item] > 0) { st.stock[item]--; return; }
    r.ins.forEach(get); out.push(r);
  })(want);
  return out;
};
DR.need = function (D, wants) { const st = { base: {}, stock: {} }; return wants.reduce((n, w) => n + DR.steps(D, w, st).length, 0); };
DR.tier = function (D, item) { return DR.need(D, [item]); };

// 주문서 단서: 그 산물에만 이어진 말이 하나는 들어간다
const CLUE = [['funcs', '하는 일'], ['alias', '다른 이름'], ['attrs', '성질'], ['where', '도는 곳'], ['also', '딸린 말']];
DR.clue = function (D, item, rng) {
  const it = D.items[item], kinds = CLUE.filter(c => it[c[0]].some(x => x.u));
  if (!kinds.length) return null;
  const [field, label] = kinds[Math.floor(rng() * kinds.length)];
  const uniq = DR.shuffle(it[field].filter(x => x.u), rng), rest = DR.shuffle(it[field].filter(x => !x.u), rng);
  const toks = [uniq[0]];
  if (field !== 'alias') { const more = uniq.slice(1).concat(rest); if (more.length) toks.push(more[0]); }
  return { field, label, toks };
};

DR.newRun = function (D, seed, opt) {
  DR.ix(D);
  return { D, seed: seed >>> 0, rng: DR.rng(seed), opt: opt || {}, day: -1, hearts: DR.RULE.hearts, coins: 0, over: false, won: false, hist: [], T: null };
};
DR.newDay = function (R) {
  if (R.over) throw new Error('끝난 밤');
  const D = R.D, ix = DR.ix(D), U = DR.RULE, d = ++R.day, pool = DR.POOL[Math.min(d, DR.POOL.length - 1)];
  const n = U.orders[Math.min(d, U.orders.length - 1)];
  const names = pool.must.slice();
  DR.shuffle(pool.from.filter(h => !names.includes(h)), R.rng).forEach(h => { if (names.length < n) names.push(h); });
  DR.shuffle(names, R.rng);
  const orders = names.map((h, i) => {
    const want = ix[h], c = R.rng() < U.clue[Math.min(d, U.clue.length - 1)] ? DR.clue(D, want, R.rng) : null;
    return { id: i, want, clue: c, pay: DR.tier(D, want) + 1, done: false };
  });
  const min = DR.need(D, orders.map(o => o.want));
  const fuel = min + U.slack[Math.min(d, U.slack.length - 1)];
  R.T = { d, free: d === 0, fuel, fuel0: fuel, min, stock: {}, base: {}, orders, stag: 0, clots: 0, slips: [], peeks: {}, fires: 0, ended: false };
  return R.T;
};
DR.have = function (R, item) { const T = R.T, it = R.D.items[item]; return it.kind === 'raw' ? Infinity : it.kind === 'base' ? (T.base[item] ? Infinity : 0) : (T.stock[item] || 0); };

// 재료 ins(하나 또는 둘)를 화로 at 에 넣고 불을 땐다
DR.fire = function (R, ins, at) {
  const T = R.T, D = R.D;
  if (!T || T.ended) throw new Error('장사 중이 아님');
  if (T.fuel <= 0) throw new Error('장작이 없음');
  if (!ins.length || ins.length > 2) throw new Error('재료는 하나나 둘');
  const cnt = {}; ins.forEach(i => cnt[i] = (cnt[i] || 0) + 1);
  for (const i in cnt) if (DR.have(R, +i) < cnt[i]) throw new Error('선반에 없는 재료');
  T.fuel--; T.fires++;
  const r = D.rec.find(x => key(x.ins, x.at) === key(ins, at));
  if (r) {
    ins.forEach(i => { if (D.items[i].kind === 'made') T.stock[i]--; });
    if (D.items[r.out].kind === 'base') T.base[r.out] = true; else T.stock[r.out] = (T.stock[r.out] || 0) + 1;
    return { ok: true, out: r.out, rec: r };
  }
  // 헛불: 무엇이 틀렸는지 한 마디(재료는 맞고 자리가 다름 / 이 화로에서 그 재료 하나는 쓰임 / 아무것도 아님)
  const k = ins.slice().sort((a, b) => a - b).join('+');
  const place = D.rec.find(x => x.ins.slice().sort((a, b) => a - b).join('+') === k);
  const pair = D.rec.find(x => x.at === at && x.ins.some(i => ins.includes(i)));
  const why = place ? 'place' : pair ? 'pair' : 'none';
  T.stag++;
  let clot = false;
  if (T.stag >= DR.RULE.clot) { T.stag = 0; T.clots++; clot = true; T.fuel = Math.max(0, T.fuel - 1); }
  T.slips.push({ kind: 'fire', ins: ins.slice(), at, why });
  return { ok: false, why, clot };
};
// 산물 item 을 주문서 oid 에 내준다
DR.deliver = function (R, item, oid) {
  const T = R.T, o = T && T.orders.find(x => x.id === oid);
  if (!T || T.ended || !o || o.done) throw new Error('내줄 수 없음');
  if (R.D.items[item].kind !== 'made' || !(T.stock[item] > 0)) throw new Error('선반에 없는 산물');
  if (item !== o.want) { T.slips.push({ kind: 'deliver', item, want: o.want, oid }); return { ok: false }; }
  T.stock[item]--; o.done = true; R.coins += o.pay;
  return { ok: true, pay: o.pay };
};
// 도감에서 item 의 조합식을 펴 본다
DR.peek = function (R, item) {
  const T = R.T;
  if (T.free || T.peeks[item]) return { cost: 0 };
  if (T.fuel < DR.RULE.peek) return { cost: -1 };
  T.fuel -= DR.RULE.peek; T.peeks[item] = true;
  return { cost: DR.RULE.peek };
};
DR.open = (R, item) => R.T.free || !!R.T.peeks[item];
// 단서로 온 주문서가 무엇을 찾는지 본다
DR.reveal = function (R, oid) {
  const T = R.T, o = T.orders.find(x => x.id === oid);
  if (!o || !o.clue || o.shown) return { cost: 0 };
  if (T.fuel < DR.RULE.peek) return { cost: -1 };
  T.fuel -= DR.RULE.peek; o.shown = true;
  return { cost: DR.RULE.peek };
};
DR.allDone = R => R.T.orders.every(o => o.done);
// 더 할 수 있는 일이 없다: 장작이 없고, 선반의 산물로 내줄 주문도 없다
DR.stuck = R => R.T.fuel <= 0 && !R.T.orders.some(o => !o.done && R.T.stock[o.want] > 0);
DR.endDay = function (R) {
  const T = R.T; if (T.ended) throw new Error('이미 끝남');
  T.ended = true;
  const missed = T.orders.filter(o => !o.done).length, bonus = missed ? 0 : T.fuel;
  R.hearts -= missed; R.coins += bonus;
  const sum = { d: T.d, missed, bonus, fires: T.fires, min: T.min, slips: T.slips.length, clots: T.clots };
  R.hist.push(sum);
  if (R.hearts <= 0) { R.hearts = 0; R.over = true; R.won = false; }
  else if (T.d >= DR.RULE.days - 1) { R.over = true; R.won = true; }
  return sum;
};

// ---------- 검사 · 가늠용 가상 화공 ----------
// 조합식마다 know 의 확률로 안다(하루 동안은 같다). 모르면 엉뚱한 화로에 한 번 넣어 보고, 도감을 펴고 나서 짓는다.
DR.botDay = function (R, know) {
  const T = R.T, D = R.D;
  const knows = r => DR.hash(R.seed * 131 + T.d * 17 + 5, r.out) < know;
  for (const o of T.orders) {
    const plan = DR.steps(D, o.want, { base: Object.assign({}, T.base), stock: Object.assign({}, T.stock) });
    let fail = false;
    for (const r of plan) {
      if (T.fuel <= 0) { fail = true; break; }
      if (!knows(r) && !DR.open(R, r.out)) {
        if (R.rng() < .5) {                                       // 절반은 어림으로 한 번 넣어 본다
          DR.fire(R, r.ins, (r.at + 1 + Math.floor(R.rng() * (D.fur.length - 1))) % D.fur.length);
          if (T.fuel <= 0) { fail = true; break; }
        }
        if (DR.peek(R, r.out).cost < 0 || T.fuel <= 0) { fail = true; break; }
      }
      DR.fire(R, r.ins, r.at);
    }
    if (!fail && T.stock[o.want] > 0) DR.deliver(R, o.want, o.id);
    if (T.fuel <= 0 && DR.stuck(R)) break;
  }
  return DR.endDay(R);
};
DR.botRun = function (D, seed, know) { const R = DR.newRun(D, seed); while (!R.over) { DR.newDay(R); DR.botDay(R, know); } return R; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
