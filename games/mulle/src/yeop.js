// 천기 물레 — 엽전 놀이의 규칙(빚 · 절기 · 궤짝 · 가게 · 노리개 · 서찰). core.js 뒤에 온다. 화면 없이 node 에서도 돈다(test/yeop.cjs)
// 맞게 세운 칸마다 그 오행의 값을 받고, 이름을 맞게 외치면 곱이 붙는다. 번 엽전으로 절기 넷 안에 빚을 갚는다. 빚은 初之氣부터 終之氣까지 여섯이고 점점 커진다
(function (root) {
'use strict';
const ML = root.ML, YJ = ML.YJ = {};

YJ.RULE = {
  steps: 6, days: 4,                                       // 빚 여섯(初之氣 ~ 終之氣) · 빚 하나에 절기 넷(大寒부터)
  spins: [[3, 1], [1, 3]],                                 // 한 절기에 고르는 것: [돌릴 해, 절기가 끝날 때 받는 타래]
  debt: [200, 480, 900, 1600, 2700, 4300], more: 2,       // 빚(닢) · 여섯을 다 갚고 더 갈 때마다 앞 빚의 몇 배
  val: [3, 2, 5, 4, 1],                                    // 木 火 土 金 水 의 값: 河圖의 生數
  season: 2,                                               // 제철: 그 걸음 主氣의 오행은 값이 두 배
  mul: { tf: 4, sh: 4, dc: 3, ds: 3, xg: 2, tai: 4 },      // 이름의 곱(더한다). tai 天符와 歲會가 함께 설 때 더 붙는 몫 · xg 天刑
  xing: 2,                                                 // 몇째 빚부터 天刑을 묻나(0부터 세어 2 = 三之氣). 못 알아보면 그 절기에 번 엽전을 잃는다
  rate: 0.1,                                               // 궤짝의 이자(절기마다)
  tare: 4, early: 3, shop: 4,                              // 처음에 가진 타래 · 일찍 갚으면 남은 절기마다 받는 타래 · 가게에 놓이는 노리개
  cost: [0, 2, 3, 5], slots: 4, maxSlots: 8, slot: [5, 8, 11, 14]      // 노리개의 값(흔함 · 드묾 · 귀함) · 처음 자리 · 자리를 늘리는 값
};
YJ.LEVEL = [null, { debt: 0.7 }, { debt: 1 }, { debt: 1.5 }];
YJ.NAME = Object.assign({ xg: '天刑', tai: '太乙天符' }, ML.NAME);
YJ.EL = ['木', '火', '土', '金', '水'];
YJ.season = (D, step) => D.qi[ML.HOST[step % 6]].el;       // 그 걸음 主氣의 오행
YJ.isXing = (D, y) => ML.lin(D, y) === 'xing';             // 司天이 大運을 克하는 해
YJ.elOf = (D, y) => ({ A: y.d, C: D.branches[y.b].el, B: D.qi[y.u].el });      // 세 물레에 서는 오행
YJ.debtOf = (Z, step) => { const U = YJ.RULE, b = step < U.steps ? U.debt[step] : U.debt[U.steps - 1] * Math.pow(U.more, step - U.steps + 1); return Math.round(b * YJ.LEVEL[Z.lv].debt * (step === Z.step ? Z.cut : 1) / 10) * 10; };

// ---------- 노리개 ----------
// h 도장에 새길 글자 · c 도장의 빛깔(오행 번호 · g 금 · k 먹) · rank 1 흔함 2 드묾 3 귀함 · say 하는 일 · open 빚을 이만큼 갚아 본 뒤부터 가게에 나온다
// 하는 일(c 는 그 노리개 { id, left 이번 절기에 쓸 수 있나, g 자란 수 }):
//   add(오행, c) 칸의 값에 더함 · mul(이름, c) 이름의 곱에 더함 · none 이름 없는 해의 곱 · x(x, c) 벌이에 곱함 · grow(x) 맞혔을 때 자라는 수 · odds(해, D, Z) 나오는 무게 · slow 물레가 느려지는 배 · time 더 받는 초
//   season 제철의 배 · rate 이자 · tare 절기마다 타래 · spins 여러 해를 고를 때 더 도는 해 · free 거저 다시 놓기 · act 절기마다 한 번 눌러 쓰는 것 · patch 절기마다 한 번 틀린 물레를 덮음 · half 天刑의 손해를 반으로
const ch = (id, h, c, name, rank, say, fx) => Object.assign({ id, h, c, name, rank, say, open: 0 }, fx);
YJ.CHARMS = [
  ...[['wood', '木', '초록 실'], ['fire', '火', '붉은 실'], ['earth', '土', '누른 실'], ['metal', '金', '흰 실'], ['water', '水', '검은 실']].map(([id, h, name], e) => ch(id, h, e, name, 1, `${h}의 값 +5`, { add: el => el === e ? 5 : 0 })),
  ch('five', '五', 'g', '오색실', 2, '모든 오행의 값 +2', { add: () => 2 }),
  ch('ring', '輪', 0, '나이테', 3, '大運을 맞게 세울 때마다 모든 오행의 값이 조금씩 자라(네 번에 +1)', { add: (el, c) => Math.floor(c.g / 4), grow: x => x.ok.A ? 1 : 0 }),
  ch('tf', '天', 'g', '天符 부적', 2, '天符의 곱 +5', { mul: n => n === 'tf' ? 5 : 0 }),
  ch('sh', '歲', 'g', '歲會 부적', 2, '歲會의 곱 +5', { mul: n => n === 'sh' ? 5 : 0 }),
  ch('co', '同', 'g', '同 부적', 2, '同天符와 同歲會의 곱 +5', { mul: n => n === 'dc' || n === 'ds' ? 5 : 0 }),
  ch('tai', '乙', 'g', '太乙 부적', 3, '太乙天符의 곱 +20', { mul: n => n === 'tai' ? 20 : 0, open: 2 }),
  ch('xg', '刑', 'k', '天刑 부적', 2, '天刑의 곱 +5. 못 알아봐도 반만 잃어', { mul: n => n === 'xg' ? 5 : 0, half: true, from: 1 }),
  ch('gtf', '天', 1, '天符 새김', 2, '天符를 맞게 외칠 때마다 天符의 곱 +1', { mul: (n, c) => n === 'tf' ? c.g : 0, grow: x => x.names.indexOf('tf') >= 0 ? 1 : 0, open: 1 }),
  ch('gsh', '歲', 1, '歲會 새김', 2, '歲會를 맞게 외칠 때마다 歲會의 곱 +2', { mul: (n, c) => n === 'sh' ? c.g : 0, grow: x => x.names.indexOf('sh') >= 0 ? 2 : 0, open: 1 }),
  ch('gco', '同', 1, '同 새김', 2, '同天符 · 同歲會를 맞게 외칠 때마다 그 곱 +1', { mul: (n, c) => n === 'dc' || n === 'ds' ? c.g : 0, grow: x => x.names.some(n => n === 'dc' || n === 'ds') ? 1 : 0, open: 1 }),
  ch('none', '空', 'k', '빈 종이', 2, '이름 없는 해를 맞게 외치면 곱 3', { none: 3 }),
  ch('btf', '天', 'k', '天符 방울', 2, '天符인 해가 세 배 자주', { odds: y => y.tf ? 3 : 1 }),
  ch('bsh', '歲', 'k', '歲會 방울', 2, '歲會인 해가 세 배 자주', { odds: y => y.sh ? 3 : 1 }),
  ch('bco', '同', 'k', '同 방울', 1, '同天符 · 同歲會인 해가 세 배 자주', { odds: y => y.co ? 3 : 1 }),
  ch('cake', '餠', 2, '제철 떡', 2, '제철의 값이 두 배가 아니라 네 배', { season: 4 }),
  ch('oil', '油', 'k', '들기름', 1, '물레가 삼분의 일쯤 느리게 돌아', { slow: 1.35 }),
  ch('sand', '漏', 'k', '모래시계', 1, '물레를 세울 시간 +8초', { time: 8 }),
  ch('fast', '速', 'g', '빠른 손', 2, '시간이 반 넘게 남았을 때 다 맞게 세우면 벌이 1.5배', { x: x => x.all && x.frac >= .5 ? 1.5 : 1 }),
  ch('patch', '補', 'k', '덧댄 실', 2, '절기마다 한 번, 틀리게 세운 물레도 값을 받아', { patch: true }),
  ch('link', '連', 'g', '이음매', 2, '다 맞힌 해가 이어질 때마다 벌이 +15%(150%까지)', { x: x => 1 + .15 * Math.min(10, x.streak) }),
  ch('last', '末', 'g', '막차', 2, '절기의 마지막 해는 벌이 두 배', { x: x => x.last ? 2 : 1 }),
  ch('yang', '陽', 1, '陽 깃털', 2, '太過인 해(陽干)는 벌이 1.7배', { x: x => x.y.yang ? 1.7 : 1 }),
  ch('yin', '陰', 4, '陰 깃털', 2, '不及인 해(陰干)는 벌이 1.7배', { x: x => x.y.yang ? 1 : 1.7 }),
  ch('three', '三', 0, '삼색 매듭', 2, '세 물레의 오행이 다 다르면 벌이 세 배', { x: x => x.kinds === 3 ? 3 : 1 }),
  ch('pair', '雙', 3, '쌍가락지', 2, '大運과 司天의 오행이 같으면 벌이 1.7배', { x: x => x.el.A === x.el.B ? 1.7 : 1, open: 1 }),
  ch('mono', '純', 'g', '한 빛깔', 3, '세 물레의 오행이 다 같으면 벌이 세 배', { x: x => x.kinds === 1 ? 3 : 1, open: 3 }),
  ch('deed', '債', 'g', '갚은 문서', 3, '갚은 빚 하나마다 벌이 +30%', { x: x => 1 + .3 * x.paid, open: 2 }),
  ch('aba', '算', 3, '주판', 2, '남겨 둔 타래 하나마다 벌이 +6%(120%까지)', { x: x => 1 + .06 * Math.min(20, x.tare), open: 1 }),
  ch('box', '利', 'g', '불리는 궤짝', 2, '궤짝의 이자 +15%', { rate: .15 }),
  ch('bask', '絲', 0, '타래 바구니', 2, '절기가 끝날 때마다 타래 +1', { tare: 1 }),
  ch('ped', '商', 'k', '장돌뱅이', 1, '가게를 절기마다 두 번 거저 다시 놓아', { free: 2 }),
  ch('long', '長', 'g', '긴 하루', 3, '세 해를 돌리는 절기에 네 해를 돌려', { spins: 1, open: 1 }),
  ch('wind', '風', 0, '바람개비', 1, '절기마다 한 번, 이번 해를 다른 해로 바꿔', { act: 'swap' }),
  ch('stick', '棒', 2, '물레채', 2, '절기마다 한 번, 도는 물레 하나를 맞는 칸에 세워', { act: 'stop', open: 2 }),
  ch('bet', '倍', 1, '곱돌', 2, '절기마다 한 번, 이번 해 벌이 세 배. 하나라도 틀리면 벌이가 없어', { act: 'bet', open: 1 })
];
const CH = YJ.C = Object.fromEntries(YJ.CHARMS.map(c => [c.id, c])), sum = xs => xs.reduce((a, b) => a + b, 0), own = Z => Z.charms.map(c => CH[c.id]);
YJ.has = (Z, id) => Z.charms.find(c => c.id === id) || null;
YJ.rate = Z => Z.rate + sum(own(Z).map(c => c.rate || 0));
YJ.seasonMul = Z => Math.max(YJ.RULE.season, ...own(Z).map(c => c.season || 0));
YJ.spins = (Z, k) => YJ.RULE.spins[k][0] + (k === 0 ? sum(own(Z).map(c => c.spins || 0)) : 0);
YJ.tareOf = (Z, k) => YJ.RULE.spins[k][1] + sum(own(Z).map(c => c.tare || 0));
YJ.val = (Z, e) => Z.val[e] + sum(Z.charms.map(c => CH[c.id].add ? CH[c.id].add(e, c) : 0));      // 노리개까지 더한 값 · 곱(배당표에 적는다)
YJ.mulOf = (Z, n) => Z.mul[n] + sum(Z.charms.map(c => CH[c.id].mul ? CH[c.id].mul(n, c) : 0));
YJ.none = Z => Math.max(1, ...own(Z).map(c => c.none || 0));
YJ.costOf = id => YJ.RULE.cost[CH[id].rank];
YJ.sellFor = id => Math.max(1, Math.floor(YJ.costOf(id) / 2));
YJ.slotCost = Z => Z.slots < YJ.RULE.maxSlots ? YJ.RULE.slot[Z.grown] || YJ.RULE.slot[YJ.RULE.slot.length - 1] : 0;      // 자리를 하나 더 다는 값(더 못 달면 0)
YJ.rollCost = Z => Math.max(0, Z.rolls + 1 - sum(own(Z).map(c => c.free || 0)));                      // 가게를 다시 놓는 값: 한 절기에 1, 2, 3 …

// ---------- 벌이 ----------
// c { ok { A C B } 맞게 선 물레, call 외침이 맞았나, peek 표를 봤나(값만 받고 곱은 없다), last 절기의 마지막 해인가, streak 앞서 다 맞힌 해의 수, frac 남은 시간의 몫, bet 곱돌을 걸었나 }
YJ.score = function (D, Z, y, c) {
  const el = YJ.elOf(D, y), se = YJ.season(D, Z.step), sm = YJ.seasonMul(Z), all = !!(c.ok.A && c.ok.C && c.ok.B), names = ML.truth(y).concat(Z.step >= YJ.RULE.xing && YJ.isXing(D, y) ? ['xg'] : []);
  if (y.tf && y.sh) names.push('tai');
  const x = { y, el, kinds: new Set([el.A, el.C, el.B]).size, all, ok: c.ok, last: c.last, streak: c.streak || 0, frac: c.frac || 0, paid: Z.paid, tare: Z.tare, names: c.call ? names : [] };
  const cells = ['A', 'C', 'B'].map(k => { const base = YJ.val(Z, el[k]), s = el[k] === se ? sm : 1; return { k, el: el[k], base, s, v: base * s, ok: !!c.ok[k] }; });
  const good = c.call && !c.peek, parts = good ? names.map(n => ({ n, v: YJ.mulOf(Z, n) })) : [], total = sum(cells.map(v => v.ok ? v.v : 0)), mul = parts.length ? sum(parts.map(p => p.v)) : good && !names.length ? YJ.none(Z) : 1;
  const xs = Z.charms.map(h => ({ id: h.id, x: CH[h.id].x ? CH[h.id].x(x, h) : 1 })).filter(v => v.x !== 1); if (c.bet) xs.push({ id: 'bet', x: all && good ? 3 : 0 });
  return { x, cells, total, parts, mul, xs, gain: Math.round(xs.reduce((a, v) => a * v.x, total * mul)) };
};
// 다 맞힌다고 칠 때 한 해의 평균 벌이. 가게의 카드에 「한 해에 +8닢쯤」으로 보여 준다
YJ.mean = function (D, Z, charms) {
  const T = charms ? Object.assign({}, Z, { charms }) : Z, n = YJ.spins(T, 0), w = YJ.odds(D, T, D.years.map(() => 1)), ok = { A: 1, C: 1, B: 1 }; let a = 0;
  D.years.forEach((y, i) => { const s = l => YJ.score(D, T, y, { ok, call: true, last: l, streak: 3, frac: .55 }).gain; a += w[i] * (s(true) + s(false) * (n - 1)) / n; });
  return a / sum(w) * n / YJ.RULE.spins[0][0];             // 하루에 도는 해가 늘면 그만큼 더 번 것으로 친다
};
YJ.worth = (D, Z, id) => Math.round(YJ.mean(D, Z, Z.charms.concat({ id, g: 0 })) - YJ.mean(D, Z));

// ---------- 나올 해 ----------
YJ.odds = (D, Z, w) => { const hs = own(Z).filter(h => h.odds); return D.years.map((y, i) => hs.reduce((a, h) => a * h.odds(y, D, Z), w[i])); };
YJ.draw = function (R) {                                   // 장부의 무게(틀린 해는 자주)와 방울의 무게로 뽑는다. 세 해를 돌리는 절기에는 이름이 서는 해가 하나는 나온다
  const Z = R.Z, D = R.D, w = YJ.odds(D, Z, ML.yearNeed(D, R.book, R.now).map(Math.sqrt)), fresh = D.years.map((y, i) => i).filter(i => Z.recent.indexOf(i) < 0);
  const yi = ML.pickW(R.rnd, Z.left <= 1 && Z.today >= 3 && !Z.named ? fresh.filter(i => ML.isSpecial(D.years[i])) : fresh, i => w[i]);
  Z.recent.push(yi); if (Z.recent.length > 8) Z.recent.shift(); if (ML.isSpecial(D.years[yi])) Z.named = true;
  return { yi };
};

// ---------- 한 판 ----------
// Z { step 몇째 빚, day 몇째 절기, pick 고른 것, today 이 절기에 돌릴 해, left 남은 해, coins 이 절기에 번 엽전, box 궤짝, tare 타래, charms [{ id, left, g }], shop [id | null], rolls 다시 놓은 수, val, mul, rate, slots, grown 산 자리,
//     time 더 받는 초, cut 이번 빚의 몫, next 다음 빚의 몫, streak 이어서 다 맞힌 해, paid 갚은 빚, total 모두 번 엽전, top 가장 큰 벌이, hit 이번 빚에서 天刑에 당했나, letters, won 여섯을 다 갚았나, open 노리개가 열린 만큼, bet, phase }
// phase: room 가게(절기를 고른다) → spin 돌리는 중 → room … → letter 서찰을 고른다 → room … → won 여섯을 다 갚음 · over 못 갚음
YJ.begin = function (R, opt) {
  const U = YJ.RULE;
  R.Z = { lv: R.lv, step: 0, day: 0, pick: 0, today: 0, left: 0, coins: 0, box: 0, tare: U.tare, charms: [], shop: [], rolls: 0, val: U.val.slice(), mul: Object.assign({}, U.mul), rate: U.rate, slots: U.slots, grown: 0, time: 0, cut: 1, next: 1,
    streak: 0, paid: 0, total: 0, top: 0, hit: false, letters: null, recent: [], named: false, won: false, open: opt && opt.open || 0, bet: false, phase: 'room' };
  YJ.stock(R);
};
YJ.stock = function (R) {                                  // 가게에 새로 놓는다: 가지지 않은 것 가운데서. 흔한 것일수록 자주. 방금 놓였던 것은 뺀다
  const Z = R.Z, was = Z.shop, pool = YJ.CHARMS.filter(c => c.open <= Z.open + Z.paid && !YJ.has(Z, c.id) && !(c.from > Z.step) && was.indexOf(c.id) < 0); Z.shop = [];
  while (Z.shop.length < YJ.RULE.shop && pool.length) { const c = ML.pickW(R.rnd, pool, v => [0, 1, .9, .4][v.rank]); pool.splice(pool.indexOf(c), 1); Z.shop.push(c.id); }
};
YJ.reroll = function (R) { const Z = R.Z, c = YJ.rollCost(Z); if (Z.phase !== 'room' || Z.tare < c) return false; Z.tare -= c; Z.rolls++; YJ.stock(R); return true; };
YJ.buy = function (R, i) {                                 // ok 샀다 · tare 타래가 모자람 · slot 자리가 없음
  const Z = R.Z, id = Z.shop[i]; if (Z.phase !== 'room' || !id) return '';
  if (Z.tare < YJ.costOf(id)) return 'tare'; if (Z.charms.length >= Z.slots) return 'slot';
  Z.tare -= YJ.costOf(id); Z.shop[i] = null; Z.charms.push({ id, left: 1, g: 0 }); return 'ok';
};
YJ.sell = function (R, j) { const Z = R.Z, c = Z.charms[j]; if (Z.phase !== 'room' || !c) return 0; Z.charms.splice(j, 1); Z.tare += YJ.sellFor(c.id); return YJ.sellFor(c.id); };
YJ.addSlot = function (R) { const Z = R.Z, c = YJ.slotCost(Z); if (Z.phase !== 'room' || !c || Z.tare < c) return false; Z.tare -= c; Z.slots++; Z.grown++; return true; };
YJ.go = function (R, k) {                                  // 절기를 연다. k 0 여러 해 · 1 한 해
  const Z = R.Z; if (Z.phase !== 'room') return false;
  Z.pick = k; Z.today = Z.left = YJ.spins(Z, k); Z.coins = 0; Z.named = false; Z.phase = 'spin'; Z.charms.forEach(c => { c.left = 1; }); return true;
};
YJ.use = function (R, id) {                                // 노리개를 쓴다(절기마다 한 번). 바람개비면 이번 해를 물린다: 이어서 ML.newYear 를 부르면 다른 해가 나온다
  const c = YJ.has(R.Z, id); if (!c || !c.left || !CH[id].act || !R.Y || R.Y.phase !== 'spin') return false;
  c.left = 0; if (id === 'wind') { R.i--; R.items.pop(); } if (id === 'bet') R.Z.bet = true; return true;
};
// 해를 닫는다(ML.endYear 가 부른다). 天刑을 못 알아봤으면 이 절기에 번 것을 잃는다
YJ.settle = function (R) {
  const Z = R.Z, Y = R.Y, D = R.D, ok = Object.assign({}, Y.wheels.ok), patch = Z.charms.find(c => CH[c.id].patch && c.left), bad = ['A', 'C', 'B'].filter(k => !ok[k]), fixed = bad.length && patch ? bad[0] : '';
  if (fixed) { ok[fixed] = true; patch.left = 0; }
  const s = YJ.score(D, Z, Y.y, { ok, call: !!(Y.call && Y.call.all), peek: Y.peek, last: Z.left === 1, streak: Z.streak, frac: Y.frac, bet: Z.bet });
  s.fixed = fixed; s.lost = 0; s.grew = [];
  Z.coins += s.gain; Z.total += s.gain; Z.top = Math.max(Z.top, s.gain);
  if (Z.step >= YJ.RULE.xing && YJ.isXing(D, Y.y) && !(Y.call && (Y.call.said.xg || []).length)) { s.lost = Math.ceil(Z.coins * (own(Z).some(c => c.half) ? .5 : 1)); Z.coins -= s.lost; Z.hit = true; s.xing = true; }
  if (!Y.peek) Z.charms.forEach(c => { const g = CH[c.id].grow ? CH[c.id].grow(s.x) : 0; if (g) { c.g += g; s.grew.push(c.id); } });
  Z.streak = Y.perfect ? Z.streak + 1 : 0; Z.left--; Z.bet = false; Y.mult = 1; Y.gain = s.gain; Y.pay = s;
};
YJ.endDay = function (R) {                                 // 절기가 끝났다: 궤짝에 넣고 이자 · 타래 · 가게를 새로. 넷째 절기면 빚을 셈한다
  const Z = R.Z, out = { step: Z.step, day: Z.day, coins: Z.coins, interest: Math.floor(Z.box * YJ.rate(Z)), tare: YJ.tareOf(Z, Z.pick), due: null };
  Z.box += Z.coins + out.interest; Z.coins = 0; Z.tare += out.tare; Z.day++; Z.rolls = 0; Z.phase = 'room'; YJ.stock(R);
  if (Z.day >= YJ.RULE.days) { if (YJ.canPay(Z)) out.due = YJ.pay(R); else { Z.phase = 'over'; R.over = true; } }
  return out;
};
YJ.canPay = Z => Z.box >= YJ.debtOf(Z, Z.step);
YJ.pay = function (R) {                                    // 빚을 갚는다. 일찍 갚으면 남은 절기마다 타래. 남은 엽전은 그대로 가진다
  const Z = R.Z, debt = YJ.debtOf(Z, Z.step); if (Z.phase !== 'room' || !YJ.canPay(Z)) return null;
  const left = YJ.RULE.days - Z.day, tare = left * YJ.RULE.early; Z.box -= debt; Z.tare += tare; Z.paid++;
  Z.letters = YJ.letters(R); Z.phase = 'letter'; if (Z.paid === YJ.RULE.steps) { Z.won = R.won = true; Z.phase = 'won'; }
  return { debt, left, tare };
};
YJ.goOn = Z => { if (Z.phase === 'won') Z.phase = 'letter'; };      // 여섯을 다 갚고도 더 간다

// ---------- 서찰 ----------
// 빚을 갚을 때마다 셋 가운데 하나. 天刑에 당한 빚 뒤에는 얻는 만큼 내주는 검은 서찰이 온다
const NM = { tf: '天符', sh: '歲會', co: '同天符와 同歲會' }, two = rnd => { const e = Math.floor(rnd() * 5); return { e, f: (e + 1 + Math.floor(rnd() * 4)) % 5 }; }, all5 = (Z, v) => { Z.val = Z.val.map(x => x + v); };
YJ.LETTERS = {
  val: { w: 3, make: rnd => ({ e: Math.floor(rnd() * 5) }), say: (a, Z) => `${YJ.EL[a.e]}의 값 +${4 + Z.paid}`, run: (a, Z) => { Z.val[a.e] += 4 + Z.paid; } },
  two: { w: 2, make: two, say: (a, Z) => `${YJ.EL[a.e]}와 ${YJ.EL[a.f]}의 값 +${2 + Z.paid}`, run: (a, Z) => { Z.val[a.e] += 2 + Z.paid; Z.val[a.f] += 2 + Z.paid; } },
  mul: { w: 3, make: rnd => ({ n: ['tf', 'sh', 'co'][Math.floor(rnd() * 3)] }), say: (a, Z) => `${NM[a.n]}의 곱 +${2 + Z.paid}`, run: (a, Z) => { (a.n === 'co' ? ['dc', 'ds'] : [a.n]).forEach(n => { Z.mul[n] += 2 + Z.paid; }); } },
  slot: { w: 2, ok: Z => Z.slots < YJ.RULE.maxSlots, say: () => '노리개 자리 +1', run: (a, Z) => { Z.slots++; } },
  tare: { w: 2, say: () => '타래 +7', run: (a, Z) => { Z.tare += 7; } },
  rate: { w: 1, say: () => '궤짝의 이자 +10%', run: (a, Z) => { Z.rate += .1; } },
  cut: { w: 1, say: () => '다음 빚을 20% 깎음', run: (a, Z) => { Z.next = .8; } },
  // 검은 서찰
  b1: { dark: true, say: () => '궤짝의 엽전이 두 배. 타래는 모두 내놓기', run: (a, Z) => { Z.box *= 2; Z.tare = 0; } },
  b2: { dark: true, say: () => '타래가 두 배에 다섯 더. 궤짝의 엽전은 모두 내놓기', run: (a, Z) => { Z.tare = Z.tare * 2 + 5; Z.box = 0; } },
  b3: { dark: true, say: (a, Z) => `모든 오행의 값 +${2 + Z.paid}. 세울 시간 −3초`, run: (a, Z) => { all5(Z, 2 + Z.paid); Z.time -= 3; } },
  b4: { dark: true, ok: Z => Z.slots > 3, say: (a, Z) => `모든 이름의 곱 +${2 + Z.paid}. 노리개 자리 −1`, run: (a, Z) => { ['tf', 'sh', 'dc', 'ds', 'xg'].forEach(n => { Z.mul[n] += 2 + Z.paid; }); Z.slots--; while (Z.charms.length > Z.slots) Z.charms.pop(); } },
  b5: { dark: true, ok: Z => Z.slots < YJ.RULE.maxSlots, say: () => '노리개 자리 +2. 다음 빚 +25%', run: (a, Z) => { Z.slots = Math.min(YJ.RULE.maxSlots, Z.slots + 2); Z.next = 1.25; } }
};
YJ.letters = function (R) {
  const Z = R.Z, pool = Object.keys(YJ.LETTERS).filter(k => { const L = YJ.LETTERS[k]; return !!L.dark === !!Z.hit && (!L.ok || L.ok(Z)); }), out = [];
  while (out.length < 3 && pool.length) { const k = ML.pickW(R.rnd, pool, v => YJ.LETTERS[v].w || 1), L = YJ.LETTERS[k]; pool.splice(pool.indexOf(k), 1); out.push(Object.assign({ k, dark: !!L.dark }, L.make ? L.make(R.rnd) : {})); }
  return out;
};
YJ.letterSay = (Z, a) => YJ.LETTERS[a.k].say(a, Z);
YJ.choose = function (R, i) {                              // 서찰을 고르면 다음 빚의 첫 절기
  const Z = R.Z, a = Z.letters && Z.letters[i]; if (Z.phase !== 'letter' || !a) return false;
  Z.next = 1; YJ.LETTERS[a.k].run(a, Z); Z.step++; Z.cut = Z.next; Z.day = 0; Z.rolls = 0; Z.hit = false; Z.letters = null; Z.phase = 'room'; YJ.stock(R); return true;
};

// ---------- 판 ----------
// 물레 셋은 「세 물레」 그대로다. 외칠 것은 이름 넷만이고, 셋째 빚부터 天刑도 외친다. 빚이 커질수록 물레가 빨라진다
const same = ML.MODES.same;
YJ.pace = R => Math.min(1, (R.Z.step * YJ.RULE.days + R.Z.day) / (YJ.RULE.steps * YJ.RULE.days - 1));      // 0 처음 ~ 1 終之氣의 끝
YJ.make = function (D, it, rnd, lv, R) {
  const q = same.make(D, it), y = q.y, e = D.els, x = YJ.isXing(D, y); q.calls = q.calls.filter(c => c.id === 'sm'); q.cloudy = false;
  if (R && R.Z.step >= YJ.RULE.xing) {
    q.calls.push({ id: 'xg', name: '天刑', many: true, opts: [{ v: 'xg', h: '天刑', k: '천형' }], want: x ? ['xg'] : [], text: x ? '天刑' : '天刑 아님', pts: 0, key: [(x ? 'xl/' : 'tx/') + y.id, `${y.id} → ${x ? '天刑' : '天刑 아님'}`] });
    if (x) q.why.push({ t: 'trap', text: `司天 ${D.qi[y.u].h}(${e[D.qi[y.u].el].h})가 大運 ${e[y.d].h}${ML.josa(e[y.d].k, '을')} 克함 → 天刑` });
  }
  return q;
};
YJ.tune = function (R) { const Y = R.Y, Z = R.Z; Y.dwell *= own(Z).reduce((a, c) => a * (c.slow || 1), 1); Y.limit = Math.max(8, Y.limit + Z.time + sum(own(Z).map(c => c.time || 0))); };
ML.MODES.coin = { name: '엽전 놀이', sub: '빚 갚기 · 가게', line: '맞게 세운 칸마다 엽전을 받고, 이름을 맞게 외치면 몇 배가 돼. 절기 넷 안에 빚을 갚아.', keys: same.keys, plan: () => [], begin: YJ.begin, draw: YJ.draw, pace: YJ.pace, make: YJ.make, tune: YJ.tune, settle: YJ.settle };
YJ.fit = (lv, Z) => Z.won ? Math.min(ML.TOP, lv + 1) : Z.paid < 2 ? Math.max(1, lv - 1) : lv;      // 맞춤: 다 갚으면 한 단 위 · 둘도 못 갚으면 한 단 아래

// ---------- 가상 플레이어 ----------
// know 사실 하나를 아는 몫 · slip 가장 빠를 때 알고도 손이 어긋날 몫 · shop 가게를 쓰나 · pick 늘 고를 것(0 여러 해 · 1 한 해)
YJ.botPlay = function (R, rnd, know, slip) {               // 한 해를 세우고 외친다
  const D = R.D, q = R.Y.q, fast = YJ.pace(R), at = {}, said = {};
  q.wheels.forEach(w => { const n = ML.cells(D, w.kind).length; at[w.slot] = rnd() >= know ? Math.floor(rnd() * n) : rnd() < slip * fast ? (w.want + 1) % n : w.want; });
  ML.judgeWheels(R, at, .3 + rnd() * .5);
  q.calls.forEach(c => { said[c.id] = rnd() < know ? c.want.slice() : rnd() < .5 ? [] : [c.opts[Math.floor(rnd() * c.opts.length)].v]; });      // 이름을 모르면 반은 「해당 없음」, 반은 하나를 찍는다
  ML.judgeCall(R, said); ML.endYear(R);
};
YJ.guess = function (R, id) {                              // 노리개 하나의 쓸모: 한 해 벌이가 느는 만큼. 자라는 것은 남은 빚의 반쯤 자란 때로, 벌이로 못 재는 것은 어림한 몫으로
  const Z = R.Z, D = R.D, now = YJ.mean(D, Z), more = Math.max(1, (YJ.RULE.steps - Z.step) * 9), g = { ring: more * .5, gtf: more * .1, gsh: more * .13, gco: more * .1 }[id] || 0;
  return (g ? YJ.mean(D, Z, Z.charms.concat({ id, g })) - now : YJ.worth(D, Z, id)) + now * ({ bask: Z.step < 3 ? .3 : 0, box: .1, patch: .08, xg: Z.step > 1 ? .1 : 0, wind: .06, bet: .2, stick: .05, oil: .04, sand: .02 }[id] || 0);
};
YJ.botShop = function (R) {                                // 타래 하나에 가장 쓸모 있는 것부터 산다
  const Z = R.Z, D = R.D;
  for (let k = 0; k < 14; k++) {
    const now = YJ.mean(D, Z), v = Z.shop.map((id, i) => ({ i, id, w: id ? YJ.guess(R, id) : -1 })).filter(x => x.id && YJ.costOf(x.id) <= Z.tare && x.w > now * .05).sort((a, b) => b.w / YJ.costOf(b.id) - a.w / YJ.costOf(a.id))[0];
    if (Z.charms.length >= Z.slots && YJ.slotCost(Z) && Z.tare >= YJ.slotCost(Z) + 3) { YJ.addSlot(R); continue; }
    if (v && Z.charms.length >= Z.slots) {                 // 자리가 없으면 가장 못한 것을 팔고
      const ls = Z.charms.map((c, j) => ({ j, w: now - YJ.mean(D, Z, Z.charms.filter(o => o !== c)) + now * ({ bask: .1, box: .1, xg: .1 }[c.id] || 0) })).sort((a, b) => a.w - b.w)[0];
      if (ls.w * 1.2 < v.w) { YJ.sell(R, ls.j); YJ.buy(R, v.i); continue; }
    } else if (v) { YJ.buy(R, v.i); continue; }
    if (Z.tare >= YJ.rollCost(Z) + 5 && Z.rolls < 4) { YJ.reroll(R); continue; }
    return;
  }
};
YJ.botLetter = function (R) {                              // 서찰은 한 해 벌이로 견준다. 벌이로 못 재는 것은 어림한 몫
  const Z = R.Z, D = R.D, now = YJ.mean(D, Z), more = { slot: .25, b5: .25, tare: .2, cut: .15, rate: .04, b1: .1 }; let best = 0, bw = -1e9;
  Z.letters.forEach((a, i) => { const T = Object.assign({}, Z, { val: Z.val.slice(), mul: Object.assign({}, Z.mul), charms: Z.charms.slice() }); YJ.LETTERS[a.k].run(a, T); const w = YJ.mean(D, T) + (more[a.k] || 0) * now - (a.k === 'b2' ? now * Z.box / YJ.debtOf(Z, Z.step + 1) * 2 : 0); if (w > bw) { bw = w; best = i; } });
  YJ.choose(R, best);
};
YJ.bot = function (D, seed, know, slip, opt) {
  opt = opt || {}; const U = YJ.RULE, R = ML.newRun(D, seed, { mode: 'coin', lv: opt.lv || 2, open: opt.open === undefined ? U.steps : opt.open }), Z = R.Z, rnd = ML.rng(seed ^ 0x51ED270B), cap = opt.cap || U.steps, days = []; let got = Math.max(.1, know * know);
  while (Z.phase !== 'over' && Z.paid < cap) {
    if (Z.phase === 'letter' || Z.phase === 'won') { YJ.goOn(Z); YJ.botLetter(R); continue; }
    if (opt.shop !== false) YJ.botShop(R);
    const need = YJ.debtOf(Z, Z.step) - Z.box, left = U.days - Z.day; if (need <= 0) { YJ.pay(R); continue; }
    const m = YJ.mean(D, Z) * got * .6, k = opt.pick === undefined ? (m * (1 + 3 * (left - 1)) > need * 1.5 ? 1 : 0) : opt.pick, was = Z.total, mm = YJ.mean(D, Z); YJ.go(R, k);      // 넉넉할 때만 한 해로 타래를 모은다
    while (Z.left > 0) { ML.newYear(R); YJ.botPlay(R, rnd, know, slip); }
    got = got * .8 + .2 * Math.min(1.5, (Z.total - was) / (mm * Z.today)); days.push([Z.step, k, Z.total - was]); YJ.endDay(R);
  }
  return { R, Z, days, asked: R.log.length };
};
})(typeof globalThis !== 'undefined' ? globalThis : this);
