// 단로 — 규칙 검사 + 가상 화공.  node test/core.test.cjs [밤 수]
const fs = require('fs'), path = require('path');
require('../src/core.js');
const DR = globalThis.DR, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); if (fails.length < 30) console.log('  ✗ ' + m); } };
const ix = DR.ix(D), N = +process.argv[2] || 300;
const nm = i => D.items[i].h;

// 1. 자료의 꼴
ok(D.items.length === 15 && D.fur.length === 8 && D.rec.length === 12, '재료 15 · 화로 8 · 조합식 12');
D.rec.forEach(r => { ok(r.ins.length >= 1 && r.ins.length <= 2, nm(r.out) + ' 재료는 하나나 둘'); ok(r.proof.length >= 1, nm(r.out) + ' 근거 있음'); ok(r.ins.every(i => i !== r.out), nm(r.out) + ' 제 자신을 재료로 쓰지 않음'); });
D.items.forEach((it, i) => { ok(/^[가-힣]+$/.test(it.k), it.h + ' 읽기는 한글'); if (it.kind === 'raw') ok(!DR.recOf(D, i), it.h + ' 날것은 조합식 없음'); else ok(!!DR.recOf(D, i), it.h + ' 조합식 있음'); });
D.items.filter(it => it.kind === 'base').forEach(it => ok(DR.recOf(D, ix[it.h]).ins.every(i => D.items[i].kind === 'raw'), it.h + ' 밑재료는 날것만으로 지음'));
// 2. 드는 불 수
const tier = h => DR.tier(D, ix[h]);
ok(tier('營氣') === 2 && tier('衛氣') === 2 && tier('津液') === 2 && tier('宗氣') === 3 && tier('血') === 4 && tier('腎中精氣') === 4 && tier('元氣') === 5 && tier('天癸') === 5, '산물마다 드는 불 수');
ok(DR.need(D, [ix['營氣'], ix['衛氣'], ix['宗氣']]) === 5, '밑재료는 하루 한 번: 營氣 · 衛氣 · 宗氣 = 다섯 불');
ok(DR.need(D, [ix['血'], ix['營氣']]) === 5, '血 다음 營氣는 한 불 더');
// 3. 불 때기
let R = DR.newRun(D, 1); DR.newDay(R); let T = R.T;
const f0 = T.fuel;
let r;
try { R = DR.newRun(D, 1); DR.newDay(R); DR.fire(R, [ix['水穀精氣']], 3); ok(false, '없는 밑재료로는 못 땜'); } catch (e) { ok(/없는 재료/.test(e.message), '없는 밑재료로는 못 땜'); }
R = DR.newRun(D, 1); DR.newDay(R); T = R.T;
const F = h => D.fur.findIndex(f => f.h === h);
r = DR.fire(R, [ix['飮食物']], F('脾胃')); ok(r.ok && r.out === ix['水穀精氣'] && T.base[ix['水穀精氣']] && T.fuel === T.fuel0 - 1, '飮食物 @ 脾胃 → 水穀精氣(밑재료)');
r = DR.fire(R, [ix['水穀精氣']], F('中焦')); ok(r.ok && r.out === ix['營氣'] && T.stock[ix['營氣']] === 1, '水穀精氣 @ 中焦 → 營氣');
r = DR.fire(R, [ix['水穀精氣']], F('下焦')); ok(r.ok && r.out === ix['衛氣'], '水穀精氣 @ 下焦 → 衛氣');
r = DR.fire(R, [ix['水穀精氣']], F('脾胃')); ok(r.ok && r.out === ix['津液'], '水穀精氣 @ 脾胃 → 津液');
ok(DR.have(R, ix['水穀精氣']) === Infinity, '밑재료는 써도 안 줄어듦');
r = DR.fire(R, [ix['津液'], ix['營氣']], F('脈中')); ok(r.ok && r.out === ix['血'] && T.stock[ix['營氣']] === 0 && T.stock[ix['津液']] === 0 && T.stock[ix['血']] === 1, '營氣 + 津液 @ 脈中 → 血(재료는 줄어듦 · 순서 무관)');
const fuelB = T.fuel;
r = DR.fire(R, [ix['水穀精氣']], F('肺')); ok(!r.ok && r.why === 'place' && T.fuel === fuelB - 1 && T.stag === 1, '헛불: 재료는 맞고 자리가 다름');
r = DR.fire(R, [ix['水穀精氣'], ix['飮食物']], F('胸中')); ok(!r.ok && r.why === 'pair', '헛불: 이 화로에서 재료 하나는 쓰임');
const fuelC = T.fuel;
r = DR.fire(R, [ix['父母']], F('脈中')); ok(!r.ok && r.clot && T.fuel === fuelC - 2 && T.stag === 0 && T.clots === 1, '헛불 셋이면 血瘀: 장작 하나 더');
ok(T.slips.length === 3, '헛불이 적힘');
// 4. 내주기 · 도감
R = DR.newRun(D, 7); DR.newDay(R); T = R.T;
ok(T.free && DR.peek(R, ix['宗氣']).cost === 0 && DR.open(R, ix['元氣']), '첫날은 도감이 거저');
const o0 = T.orders[0];
DR.steps(D, o0.want, { base: {}, stock: {} }).forEach(x => DR.fire(R, x.ins, x.at));
const other = T.orders.find(o => o.want !== o0.want);
ok(DR.deliver(R, o0.want, other.id).ok === false && T.stock[o0.want] === 1 && !other.done, '다른 주문에 내주면 퇴짜(산물은 그대로)');
const c0 = R.coins; r = DR.deliver(R, o0.want, o0.id); ok(r.ok && o0.done && R.coins === c0 + o0.pay && !T.stock[o0.want], '맞게 내주면 값을 받음');
R = DR.newRun(D, 7); DR.newDay(R); DR.botDay(R, 1); DR.newDay(R); T = R.T;
ok(!T.free && !DR.open(R, ix['宗氣']), '둘째 날부터 도감은 덮여 있음');
const fp = T.fuel; ok(DR.peek(R, ix['宗氣']).cost === 1 && T.fuel === fp - 1 && DR.open(R, ix['宗氣']) && DR.peek(R, ix['宗氣']).cost === 0, '펴 보면 장작 하나 · 그날은 다시 안 듦');
// 5. 많은 밤: 다 아는 화공은 늘 끝까지, 장작이 남는다
const stat = {};
for (const know of [1, .8, .6, .4, .2]) {
  let win = 0, days = 0, coins = 0, miss = 0;
  for (let s = 0; s < N; s++) {
    const R = DR.botRun(D, 9000 + s * 7919, know);
    win += R.won ? 1 : 0; days += R.hist.length; coins += R.coins; miss += R.hist.reduce((a, h) => a + h.missed, 0);
    if (know === 1) {
      ok(R.won && R.hearts === DR.RULE.hearts, '다 알면 끝까지: ' + s);
      R.hist.forEach(h => { ok(h.missed === 0 && h.fires === h.min && h.bonus === DR.RULE.slack[h.d], `다 알면 딱 필요한 불만: ${s}/${h.d}`); });
    }
    R.hist.forEach(h => ok(h.fires <= h.min + DR.RULE.slack[h.d] + 0 && h.bonus >= 0, '불 수는 장작을 넘지 않음'));
  }
  stat[know] = `끝까지 ${(win / N * 100).toFixed(0)}% · 버틴 날 ${(days / N).toFixed(1)} · 엽전 ${(coins / N).toFixed(0)} · 못 낸 주문 ${(miss / N).toFixed(1)}`;
}
// 6. 날마다 주문의 꼴
for (let s = 0; s < 200; s++) {
  const R = DR.newRun(D, 31 + s);
  for (let d = 0; d < DR.RULE.days; d++) {
    const T = DR.newDay(R);
    ok(T.orders.length === DR.RULE.orders[d] && new Set(T.orders.map(o => o.want)).size === T.orders.length, '주문 수 · 서로 다른 산물');
    ok(DR.POOL[d].must.every(h => T.orders.some(o => o.want === ix[h])), '그날 꼭 끼는 산물');
    ok(T.fuel === T.min + DR.RULE.slack[d] && T.min >= 4, '장작 = 꼭 필요한 불 + 덤');
    T.orders.forEach(o => { if (o.clue) { ok(o.clue.toks.length >= 1 && o.clue.toks[0].u === 1, '단서에는 그 산물만의 말이 듦'); ok(d >= 2, '단서 주문은 셋째 날부터'); } });
    DR.botDay(R, 1); if (R.over) break;
  }
}
console.log(fails.length ? `core 실패 ${fails.length} / ${n}` : `core ok · 확인 ${n}개`);
for (const k in stat) console.log(`아는 정도 ${k}`.padEnd(12), stat[k]);
process.exit(fails.length ? 1 : 0);
