// 천기 물레 — 엽전 놀이의 규칙 검사 + 가상 플레이어.  node test/yeop.cjs [가상 플레이어 판 수]
const path = require('path');
for (const f of ['core.js', 'yeop.js']) require(path.resolve(__dirname, '../src', f));
const D = require(path.resolve(__dirname, '../data.json')), ML = globalThis.ML, YJ = ML.YJ, U = YJ.RULE, N = +process.argv[2] || 60;
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); if (fails.length <= 20) console.log('  ✗ ' + m); } };
const Y = id => D.years.find(y => y.id === id), T = { A: 1, C: 1, B: 1 }, run = (seed, o) => ML.newRun(D, seed, Object.assign({ mode: 'coin', lv: 2, open: 6 }, o)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const has = (Z, ...ids) => { Z.charms = ids.map(id => ({ id, left: 1, g: 0 })); return Z; };
const gain = (Z, id, o) => YJ.score(D, Z, Y(id), Object.assign({ ok: T, call: true }, o)).gain;

// ---------- 배당표 ----------
{
  const Z = run(1).Z;
  ok(same(D.els.map((e, i) => e.h + U.val[i]), ['木3', '火2', '土5', '金4', '水1']), '오행의 값 = 河圖의 生數(水1 火2 木3 金4 土5)');
  ok(same([0, 1, 2, 3, 4, 5].map(i => D.els[YJ.season(D, i)].h), ['木', '火', '火', '土', '金', '水']), '제철: 主氣의 오행(初 木 · 二 君火 · 三 相火 · 四 土 · 五 金 · 終 水)');
  // 天刑: 司天이 大運을 克하는 해. 十干의 運과 十二支의 司天을 따로 적은 표로 맞춰 본다
  const run5 = { 甲: '土', 己: '土', 乙: '金', 庚: '金', 丙: '水', 辛: '水', 丁: '木', 壬: '木', 戊: '火', 癸: '火' }, sky = { 子: '火', 午: '火', 丑: '土', 未: '土', 寅: '火', 申: '火', 卯: '金', 酉: '金', 辰: '水', 戌: '水', 巳: '木', 亥: '木' }, ke = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  const by = D.years.filter(y => ke[sky[y.id[1]]] === run5[y.id[0]]).map(y => y.id).sort(), got = D.years.filter(y => YJ.isXing(D, y)).map(y => y.id).sort();
  ok(got.length === 12 && same(by, got), '天刑인 해 열둘: ' + got.join(' '));
  // 손으로 셈한 해
  ok(gain(Z, '己丑') === 15 * 12, '己丑: 土5 셋 × (天符 4 + 歲會 4 + 太乙 4) = 180'); ok(gain(Z, '己丑', { ok: { A: 1, C: 0, B: 1 } }) === 10 * 12, '한 칸이 틀리면 그 칸의 값만 빠짐'); ok(gain(Z, '己丑', { call: false }) === 15, '외침이 틀리면 곱이 없음'); ok(gain(Z, '己丑', { peek: true }) === 15, '표를 보면 곱이 없음');
  ok(gain(Z, '己丑', { ok: {}, call: true }) === 0, '세운 것이 없으면 0닢'); ok(gain(Z, '甲子') === 5 + 1 + 2, '甲子: 이름 없는 해는 세운 칸의 값만(土5 水1 火2)'); ok(gain(Z, '丁卯') === (6 + 6 + 4) * 4, '初之氣에는 木이 두 배: 丁卯 歲會 (6 + 6 + 4) × 4'); ok(gain(Z, '甲辰') === (5 + 5 + 1) * 7, '甲辰: 歲會 4 + 同天符 3');
  Z.step = 3; ok(gain(Z, '己丑') === 30 * 12, '四之氣에는 土가 두 배'); Z.step = 2; ok(gain(Z, '庚子') === (4 + 1 + 4) * 5, '三之氣부터 天刑의 곱이 더해짐: 庚子 同天符 3 + 天刑 2'); Z.step = 1; ok(gain(Z, '庚子') === (4 + 1 + 4) * 3, '二之氣에는 天刑을 세지 않음');
  const by60 = Object.fromEntries(D.years.map(y => [y.id, gain(Object.assign(run(1).Z, { step: 1 }), y.id)])), top = Object.entries(by60).sort((a, b) => b[1] - a[1]); ok(ML.group(Y(top[0][0])) === 'tai', '가장 큰 벌이는 太乙天符: ' + top[0].join(' ') + '닢');
}

// ---------- 노리개: 적힌 대로 일하나 ----------
{
  const base = step => { const Z = run(1).Z; Z.step = step || 0; return Z; }, E = { wood: '丁', fire: '戊', earth: '甲', metal: '乙', water: '丙' };
  ok(new Set(YJ.CHARMS.map(c => c.id)).size === YJ.CHARMS.length && new Set(YJ.CHARMS.map(c => c.name)).size === YJ.CHARMS.length && YJ.CHARMS.every(c => c.h.length === 1 && c.say.length > 4 && [1, 2, 3].includes(c.rank)), `노리개 ${YJ.CHARMS.length}가지: 이름이 겹치지 않고 글자 · 설명 · 값이 있음`);
  Object.keys(E).forEach((id, e) => { const Z = has(base(), id); ok(YJ.val(Z, e) === U.val[e] + 5 && [0, 1, 2, 3, 4].every(x => x === e || YJ.val(Z, x) === U.val[x]) && YJ.C[id].say === `${D.els[e].h}의 값 +5`, YJ.C[id].name + ': 제 오행만 +5'); });
  ok([0, 1, 2, 3, 4].every(e => YJ.val(has(base(), 'five'), e) === U.val[e] + 2), '오색실: 모두 +2');
  { const Z = has(base(), 'ring'); Z.charms[0].g = 9; ok(YJ.val(Z, 0) === U.val[0] + 2, '나이테: 아홉 번 맞혔으면 +2'); }
  for (const [id, ns, v] of [['tf', ['tf'], 5], ['sh', ['sh'], 5], ['co', ['dc', 'ds'], 5], ['tai', ['tai'], 20], ['xg', ['xg'], 5]]) ok(Object.keys(U.mul).every(k => YJ.mulOf(has(base(), id), k) === U.mul[k] + (ns.includes(k) ? v : 0)) && YJ.C[id].say.includes('+' + v), YJ.C[id].name + ': 제 이름의 곱만 +' + v);
  ok(gain(has(base(1), 'tai'), '戊午') === (4 + 4 + 4) * 32, '太乙 부적: 戊午 二之氣 (4 + 4 + 4) × (12 + 20)');
  ok(gain(has(base(), 'none'), '甲子') === 24 && gain(has(base(), 'none'), '甲子', { call: false }) === 8 && gain(has(base(), 'none'), '己丑') === 180, '빈 종이: 이름 없는 해를 맞게 외쳤을 때만 곱 3');
  { const Z = has(base(3), 'cake'); ok(gain(Z, '己丑') === 60 * 12, '제철 떡: 네 배'); }
  ok(gain(has(base(), 'fast'), '甲子', { frac: .5 }) === 12 && gain(has(base(), 'fast'), '甲子', { frac: .49 }) === 8 && gain(has(base(), 'fast'), '甲子', { frac: .9, ok: { A: 1, C: 1 } }) === 6, '빠른 손: 반 넘게 남고 다 맞았을 때만 1.5배');
  ok(gain(has(base(), 'link'), '甲子', { streak: 4 }) === Math.round(8 * 1.6) && gain(has(base(), 'link'), '甲子', { streak: 30 }) === 20, '이음매: +15%씩, 150%까지');
  ok(gain(has(base(), 'last'), '甲子', { last: true }) === 16 && gain(has(base(), 'last'), '甲子') === 8, '막차: 마지막 해만 두 배');
  ok(gain(has(base(), 'yang'), '甲子') === Math.round(8 * 1.7) && gain(has(base(), 'yang'), '己丑') === 180 && gain(has(base(), 'yin'), '己丑') === 306 && gain(has(base(), 'yin'), '甲子') === 8, '陽 깃털 · 陰 깃털');
  ok(gain(has(base(), 'three'), '甲子') === 24 && gain(has(base(), 'three'), '己丑') === 180, '삼색 매듭: 셋이 다 다를 때 세 배'); ok(gain(has(base(), 'pair'), '己丑') === 306 && gain(has(base(), 'pair'), '甲子') === 8, '쌍가락지: 大運과 司天이 같을 때'); ok(gain(has(base(), 'mono'), '己丑') === 540 && gain(has(base(), 'mono'), '戊寅') === (2 + 6 + 2) * 4, '한 빛깔: 셋이 다 같을 때 세 배');
  { const Z = has(base(), 'deed'); Z.paid = 3; ok(gain(Z, '甲子') === Math.round(8 * 1.9), '갚은 문서: 빚 셋이면 1.9배'); } { const Z = has(base(), 'aba'); Z.tare = 10; const a = gain(Z, '甲子'); Z.tare = 99; ok(a === Math.round(8 * 1.6) && gain(Z, '甲子') === Math.round(8 * 2.2), '주판: 타래 열이면 1.6배, 많아도 2.2배'); }
  ok(gain(base(), '甲子', { bet: true }) === 24 && gain(base(), '甲子', { bet: true, call: false }) === 0 && gain(base(), '甲子', { bet: true, ok: { A: 1, C: 1 } }) === 0, '곱돌: 다 맞으면 세 배, 하나라도 틀리면 0');
  for (const [id, f, k] of [['btf', y => y.tf, 3], ['bsh', y => y.sh, 3], ['bco', y => y.co, 3]]) { const w = YJ.odds(D, has(base(), id), D.years.map(() => 1)); ok(D.years.every((y, i) => w[i] === (f(y) ? k : 1)), YJ.C[id].name + ': 그 해만 세 배 자주'); }
  ok(YJ.spins(has(base(), 'long'), 0) === 4 && YJ.spins(has(base(), 'long'), 1) === 1 && YJ.tareOf(has(base(), 'bask'), 0) === 2 && YJ.tareOf(has(base(), 'bask'), 1) === 4 && Math.abs(YJ.rate(has(base(), 'box')) - .25) < 1e-9, '긴 하루 · 타래 바구니 · 불리는 궤짝');
  { const R = run(3); has(R.Z, 'oil', 'sand'); YJ.go(R, 0); const a = ML.newYear(R), R2 = run(3); YJ.go(R2, 0); const b = ML.newYear(R2); ok(Math.abs(a.dwell / b.dwell - 1.35) < 1e-9 && a.limit === b.limit + 8, '들기름 · 모래시계: 느려지고 시간이 늘어남'); }
}

// ---------- 한 절기 · 궤짝 · 빚 ----------
const right = R => { const q = R.Y.q, at = {}, said = {}; q.wheels.forEach(w => { at[w.slot] = w.want; }); q.calls.forEach(c => { said[c.id] = c.want.slice(); }); return { at, said }; };
const play = (R, f) => { ML.newYear(R); const r = right(R); if (f) f(r, R); ML.judgeWheels(R, r.at, .4); ML.judgeCall(R, r.said); ML.endYear(R); return R.Y; };
const fix = (R, id) => { R.M = Object.assign({}, R.M, { draw: () => ({ yi: D.years.findIndex(y => y.id === id) }) }); };
{
  const R = run(5), Z = R.Z; ok(Z.phase === 'room' && Z.tare === 4 && Z.shop.length === 4 && Z.slots === 4 && YJ.debtOf(Z, 0) === 200 && !Z.charms.length, '처음: 타래 넷 · 노리개 넷이 놓임 · 자리 넷 · 빚 200닢');
  ok(YJ.debtOf(Object.assign({}, Z, { lv: 1 }), 0) === 140 && YJ.debtOf(Object.assign({}, Z, { lv: 3 }), 0) === 300 && U.debt.every((d, i) => !i || d > U.debt[i - 1] * 1.4), '쉬움은 140 · 어려움은 300닢이고 빚은 갈수록 커짐');
  ok(!YJ.use(R, 'wind') && !YJ.choose(R, 0) && YJ.pay(R) === null, '때가 아닌 일은 안 됨'); YJ.go(R, 0); ok(Z.phase === 'spin' && Z.left === 3 && !YJ.go(R, 1) && !YJ.reroll(R) && !YJ.addSlot(R) && YJ.buy(R, 0) === '' && YJ.sell(R, 0) === 0, '도는 동안에는 가게가 닫힘');
  fix(R, '己丑'); let y = play(R); ok(y.gain === 180 && Z.coins === 180 && Z.left === 2 && Z.streak === 1 && !R.over && R.lives === R.U.lives, '한 해를 닫으면 엽전이 손에 들어오고 가닥은 그대로'); y = play(R, r => { r.at.A = (r.at.A + 1) % 5; }); ok(y.gain === 120 && Z.streak === 0 && R.lives === R.U.lives && y.pay.cells.filter(c => c.ok).length === 2, '물레를 틀려도 가닥은 안 끊어지고 이어짐만 끊김');
  y = play(R, r => { r.said.sm = []; }); ok(y.gain === 15 && Z.left === 0, '외침을 틀리면 곱이 없음'); Z.box = 100; const shop = Z.shop.slice(), o = YJ.endDay(R); ok(o.interest === 10 && o.coins === 315 && Z.box === 425 && Z.coins === 0 && Z.tare === 5 && Z.day === 1 && Z.phase === 'room' && Z.shop.every(id => !shop.includes(id)), '절기가 끝나면 궤짝에 들어가고(이자는 전에 있던 것에) 타래 +1 · 가게가 바뀜');
  const p = YJ.pay(R); ok(p.debt === 200 && p.left === 3 && p.tare === 9 && Z.box === 225 && Z.tare === 14 && Z.phase === 'letter' && Z.letters.length === 3 && Z.paid === 1, '일찍 갚으면 남은 절기마다 타래 셋 · 남은 엽전은 그대로');
  ok(!YJ.go(R, 0) && YJ.choose(R, 0) && Z.step === 1 && Z.day === 0 && Z.phase === 'room' && !Z.letters, '서찰을 고르면 다음 빚');
}
{
  const R = run(6), Z = R.Z; for (let d = 0; d < 4; d++) { YJ.go(R, 1); fix(R, '甲子'); play(R); YJ.endDay(R); } ok(Z.phase === 'over' && R.over && !R.won && Z.tare === 4 + 12, '절기 넷이 지나도 모자라면 끝 · 한 해만 돌리면 타래 +3씩');
  const Q = run(7); Q.Z.day = 3; YJ.go(Q, 1); fix(Q, '己丑'); play(Q); Q.Z.coins = 200; const o = YJ.endDay(Q); ok(o.due && o.due.tare === 0 && Q.Z.phase === 'letter' && Q.Z.box === 0, '넷째 절기에 꼭 맞게 모으면 저절로 갚음(타래 덤은 없음)');
  const W = run(8); W.Z.step = W.Z.paid = 5; W.Z.box = 1e6; YJ.pay(W); ok(W.Z.phase === 'won' && W.won && W.Z.won, '여섯째 빚을 갚으면 다 갚음'); YJ.goOn(W.Z); ok(W.Z.phase === 'letter' && YJ.choose(W, 0) && W.Z.step === 6 && YJ.debtOf(Object.assign({}, W.Z, { cut: 1 }), 6) === U.debt[5] * 2 && YJ.season(D, 6) === 0, '더 가면 빚이 두 배씩 · 다시 初之氣의 木');
}
// 天刑
{
  const go = (id, f, ...cs) => { const R = run(9), Z = R.Z; Z.step = 2; has(Z, ...cs); YJ.go(R, 0); Z.coins = 100; fix(R, id); const y = play(R, f); return { y, Z }; };
  let r = go('庚子'); ok(r.y.q.calls.length === 2 && r.y.q.calls[1].id === 'xg' && r.y.q.calls[1].want.length === 1 && r.y.q.calls[1].key[0] === 'xl/庚子' && r.Z.coins === 145 && !r.y.pay.lost, '天刑을 맞게 외치면 곱이 붙음'); r = go('庚子', x => { x.said.xg = []; }); ok(r.y.pay.lost === 109 && r.Z.coins === 0 && r.Z.hit, '못 알아보면 이 절기에 번 것을 다 잃음'); r = go('庚子', x => { x.said.xg = []; }, 'xg'); ok(r.y.pay.lost === 55 && r.Z.coins === 54, '天刑 부적: 반만 잃음');
  r = go('甲子', x => { x.said.xg = ['xg']; }); ok(!r.y.pay.lost && r.y.gain === 5 + 1 + 4 && !r.y.call.all, '天刑이 아닌데 외치면 틀린 외침일 뿐 잃지는 않음'); ok(go('甲子').y.q.calls[1].want.length === 0 && go('甲子').y.q.calls[1].key[0] === 'tx/甲子', '天刑이 아닌 해는 고르지 않는 것이 맞음');
  const R = run(9); YJ.go(R, 0); fix(R, '庚子'); ML.newYear(R); ok(R.Y.q.calls.length === 1 && R.Y.q.calls[0].id === 'sm', '처음 두 빚에는 이름 넷만 외침');
}
// 자라는 노리개 · 덧댄 실 · 누르는 것
{
  const R = run(10), Z = has(R.Z, 'ring', 'gtf', 'gsh', 'gco'); YJ.go(R, 0); fix(R, '己丑'); play(R); ok(same(Z.charms.map(c => c.g), [1, 1, 2, 0]), '자라는 노리개: 大運 · 天符 · 歲會를 맞힌 만큼'); fix(R, '庚子'); play(R, r => { r.at.A = (r.at.A + 1) % 5; r.said.sm = []; }); ok(same(Z.charms.map(c => c.g), [1, 1, 2, 0]), '틀리면 안 자람'); play(R); ok(same(Z.charms.map(c => c.g), [2, 1, 2, 1]), '同天符를 맞히면 同 새김이 자람'); ok(YJ.mulOf(Z, 'tf') === 5 && YJ.mulOf(Z, 'sh') === 6 && YJ.mulOf(Z, 'dc') === 4, '자란 만큼 곱이 커짐');
  const P = run(11), Q = has(P.Z, 'patch'); YJ.go(P, 0); fix(P, '己丑'); const bad = r => { r.at.C = (r.at.C + 1) % 5; }, a = play(P, bad), b = play(P, bad); ok(a.gain === 180 && a.pay.fixed === 'C' && b.gain === 120 && !a.perfect, '덧댄 실: 절기마다 한 번만 덮음'); Q.left = 0; YJ.endDay(P); YJ.go(P, 0); ok(Q.charms[0].left === 1, '다음 절기에 다시 쓸 수 있음');
  const S = run(12), V = has(S.Z, 'wind', 'bet', 'stick'); YJ.go(S, 0); ML.newYear(S); const id = S.Y.y.id, i = S.i; ok(YJ.use(S, 'wind') && !YJ.use(S, 'wind'), '바람개비는 한 번'); ML.newYear(S); ok(S.i === i && S.Y.y.id !== id && V.left === 3 && S.items.length === 1, '다른 해가 나오고 남은 해 수는 그대로'); ok(YJ.use(S, 'bet') && V.bet && YJ.use(S, 'stick') && !YJ.use(S, 'link'), '곱돌 · 물레채'); const r = right(S); ML.judgeWheels(S, r.at, .4); ok(!YJ.use(S, 'wind'), '다 세운 뒤에는 못 씀'); ML.judgeCall(S, r.said); ML.endYear(S); ok(S.Y.pay.xs.some(x => x.id === 'bet' && x.x === 3) && !V.bet, '곱돌은 그해에만');
}

// ---------- 가게 · 서찰: 마구 눌러도 어긋나지 않나 ----------
{
  let bought = 0, sold = 0, rolled = 0, slots = 0; const seen = new Set(), kinds = new Set();
  for (let s = 1; s <= 150; s++) {
    const R = run(s * 31, { lv: 1 + s % 3 }), Z = R.Z, rnd = ML.rng(s); let good = true;
    for (let k = 0; k < 60 && Z.phase !== 'over'; k++) {
      if (Z.phase === 'won') YJ.goOn(Z); if (Z.phase === 'letter') { Z.letters.forEach(a => { kinds.add(a.k); good = good && YJ.letterSay(Z, a).length > 4 && !!a.dark === !!Z.hit; }); good = good && Z.letters.length === 3; YJ.choose(R, Math.floor(rnd() * 3)); continue; }
      Z.shop.forEach(id => id && seen.add(id)); good = good && new Set(Z.shop.filter(Boolean)).size === Z.shop.filter(Boolean).length && Z.shop.every(id => !id || !YJ.has(Z, id));
      const x = rnd(), t = Z.tare; if (x < .4) { const i = Math.floor(rnd() * 4), id = Z.shop[i], c = Z.charms.length, r = YJ.buy(R, i); if (r === 'ok') { bought++; good = good && Z.tare === t - YJ.costOf(id) && Z.shop[i] === null && Z.charms.length === c + 1; } else good = good && Z.tare === t && (r !== 'tare' || t < YJ.costOf(id)) && (r !== 'slot' || c >= Z.slots); }
      else if (x < .5) { const c = Z.charms[0]; if (YJ.sell(R, 0)) { sold++; good = good && Z.tare === t + YJ.sellFor(c.id) && YJ.sellFor(c.id) < YJ.costOf(c.id); } } else if (x < .6) { const c = YJ.rollCost(Z); if (YJ.reroll(R)) { rolled++; good = good && Z.tare === t - c; } else good = good && t < c; } else if (x < .7) { const c = YJ.slotCost(Z), sl = Z.slots; if (YJ.addSlot(R)) { slots++; good = good && Z.tare === t - c && Z.slots === sl + 1; } }
      else { if (rnd() < .5) Z.box += YJ.debtOf(Z, Z.step); if (YJ.canPay(Z) && rnd() < .5) YJ.pay(R); else { YJ.go(R, rnd() < .5 ? 0 : 1); while (Z.left > 0) { ML.newYear(R); YJ.botPlay(R, rnd, .7, 0); } YJ.endDay(R); } }
      good = good && Z.tare >= 0 && Z.box >= 0 && Z.coins >= 0 && Z.charms.length <= Z.slots && Z.slots <= U.maxSlots + 1 && Number.isInteger(Z.box) && Number.isInteger(Z.tare) && new Set(Z.charms.map(c => c.id)).size === Z.charms.length;
    }
    ok(good, `마구 누른 판 ${s}: 셈이 어긋나지 않음`);
  }
  ok(bought > 300 && sold > 40 && rolled > 60 && slots > 60, `산 것 ${bought} · 판 것 ${sold} · 다시 놓기 ${rolled} · 자리 ${slots}`); ok(seen.size === YJ.CHARMS.length, `노리개가 모두 가게에 나옴 ${seen.size} / ${YJ.CHARMS.length}`); ok(kinds.size === Object.keys(YJ.LETTERS).length, `서찰이 모두 나옴 ${kinds.size} / ${Object.keys(YJ.LETTERS).length}`);
  const Z0 = run(1, { open: 0 }).Z, got = new Set(); for (let s = 1; s <= 300; s++) run(s, { open: 0 }).Z.shop.forEach(id => got.add(id)); ok([...got].every(id => YJ.C[id].open === 0) && got.size === YJ.CHARMS.filter(c => !c.open && !c.from).length && Z0.open === 0, `처음 하는 사람의 첫 가게에는 열린 것 ${got.size}가지만`);
}
// 서찰 하나씩
{
  const L = (k, a, f) => { const R = run(20), Z = R.Z; Z.paid = 1; Z.box = 300; if (f) f(Z); Z.phase = 'letter'; Z.letters = [Object.assign({ k }, a)]; const was = JSON.parse(JSON.stringify(Z)); YJ.choose(R, 0); return [Z, was]; };
  let [Z, w] = L('val', { e: 2 }); ok(Z.val[2] === w.val[2] + 5 && Z.val[1] === w.val[1], '서찰: 값 +(4 + 갚은 빚)'); [Z, w] = L('two', { e: 0, f: 4 }); ok(Z.val[0] === w.val[0] + 3 && Z.val[4] === w.val[4] + 3, '두 오행'); [Z, w] = L('mul', { n: 'co' }); ok(Z.mul.dc === w.mul.dc + 3 && Z.mul.ds === w.mul.ds + 3 && Z.mul.tf === w.mul.tf, '이름의 곱'); [Z, w] = L('slot'); ok(Z.slots === w.slots + 1, '자리 +1'); [Z, w] = L('tare'); ok(Z.tare === w.tare + 7, '타래 +7'); [Z, w] = L('rate'); ok(Math.abs(Z.rate - .2) < 1e-9, '이자 +10%');
  [Z, w] = L('cut'); ok(YJ.debtOf(Z, 1) === Math.round(480 * .8 / 10) * 10 && YJ.debtOf(Z, 2) === 900, '다음 빚만 20% 깎음'); YJ.choose({ Z: Object.assign(Z, { phase: 'letter', letters: [{ k: 'tare' }], paid: 2 }), rnd: Math.random }, 0); ok(YJ.debtOf(Z, 2) === 900, '그다음 빚은 그대로');
  [Z, w] = L('b1'); ok(Z.box === 600 && Z.tare === 0, '검은 서찰: 엽전 두 배 · 타래 0'); [Z, w] = L('b2'); ok(Z.tare === w.tare * 2 + 5 && Z.box === 0, '타래 두 배 + 5 · 엽전 0'); [Z, w] = L('b3'); ok(Z.val.every((v, i) => v === w.val[i] + 3) && Z.time === -3, '값 모두 + · 시간 −3초'); [Z, w] = L('b4', {}, Z => { has(Z, 'tf', 'sh', 'co', 'five'); }); ok(Z.slots === 3 && Z.charms.length === 3 && Z.mul.tf === w.mul.tf + 3, '곱 모두 + · 자리 −1'); [Z, w] = L('b5'); ok(Z.slots === w.slots + 2 && YJ.debtOf(Z, 1) === 600, '자리 +2 · 다음 빚 +25%');
}

// ---------- 나오는 해 ----------
{
  let named = 0, days = 0, again = 0; const cnt = {}, book = {}; ML.note(book, 'sm/丙午', 'x', 100); D.years.forEach(y => { if (y.id !== '丙午') { ML.note(book, 'sm/' + y.id, 'o', 100); ML.note(book, 'sm/' + y.id, 'o', 100); } });
  for (let s = 1; s <= 250; s++) { const R = run(s, { book, now: 100 }), Z = R.Z, last = []; for (let d = 0; d < 4; d++) { YJ.go(R, 0); let any = false; for (let i = 0; i < 3; i++) { ML.newYear(R); const y = R.Y.y; any = any || ML.isSpecial(y); if (last.slice(-8).includes(y.id)) again++; last.push(y.id); cnt[y.id] = (cnt[y.id] || 0) + 1; Z.left--; } days++; if (any) named++; Z.left = 0; Z.phase = 'room'; } }
  const avg = Object.values(cnt).reduce((a, b) => a + b, 0) / 60; ok(named === days, `세 해를 돌리는 절기 ${days}번에 이름이 서는 해가 늘 하나는 나옴`); ok(again === 0, '여덟 해 안에는 같은 해가 다시 안 나옴'); ok(cnt['丙午'] > avg * 1.8, `틀린 해(丙午)가 자주: ${cnt['丙午']}번, 평균 ${avg.toFixed(0)}번`); ok(Object.keys(cnt).length === 60, '예순 해가 다 나옴');
}

// ---------- 맞춤 ----------
ok(same([1, 2, 3].map(lv => [0, 1, 2, 5].map(paid => YJ.fit(lv, { won: false, paid }))), [[1, 1, 1, 1], [1, 1, 2, 2], [2, 2, 3, 3]]), '맞춤: 둘도 못 갚으면 한 단 아래, 둘부터는 그대로');
ok(same([1, 2, 3].map(lv => YJ.fit(lv, { won: true, paid: 6 })), [2, 3, 3]), '맞춤: 여섯을 다 갚으면 한 단 위');

// ---------- 가상 플레이어 ----------
if (N > 1) {
  const rate = (know, o) => { let win = 0, first = 0, asked = 0; for (let s = 1; s <= N; s++) { const r = YJ.bot(D, s * 7919 + 5, know, know ? .1 : 0, o); win += r.Z.won; first += r.Z.paid > 0; asked += r.asked; } return { win: win / N, first: first / N, asked: asked / N }; };
  const a = rate(1), b = rate(.8), c = rate(0), d = rate(1, { shop: false }), say = (t, x) => console.log(`  ${t}: 첫 빚 ${(x.first * 100).toFixed(0)}% · 여섯 다 ${(x.win * 100).toFixed(0)}% · 한 판에 ${x.asked.toFixed(0)}해`);
  say('다 앎', a); say('열에 여덟', b); say('찍기', c); say('다 앎 · 가게 안 씀', d);
  ok(a.win > .65 && a.first > .95, '다 알면 거의 갚음'); ok(b.win > .2 && b.win < a.win - .1, '덜 알면 덜 갚음'); ok(c.first < .06 && c.win === 0, '모르고 찍으면 첫 빚도 못 갚음'); ok(d.win < .15, '가게를 안 쓰면 끝까지는 못 감'); ok(a.asked > 14 && b.asked < 60, '한 판의 길이');
}
console.log(fails.length ? `틀림 ${fails.length} / ${n}` : `ok ${n}`); process.exit(fails.length ? 1 : 0);
