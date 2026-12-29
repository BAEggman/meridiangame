// 규칙 검사(화면 없이).   node test/core.test.cjs
//  1. 五運六氣: 예순 해의 大運 · 司天 · 在泉 · 客氣 · 客運 · 平氣를 여기 따로 적은 표와 맞대고, 천기 물레(../mulle)의 셈과도 맞댄다.
//  2. 본보기 기계: 주문 스물둘과 해마다 주문 45해가 그 주문에서 쓸 수 있는 부품만으로 끝까지 풀린다. 되풀이해도 어긋나지 않는다.
//  3. 틀 · 팔의 규칙과, 멈춰야 할 때 멈추는가.
const assert = require('assert'), path = require('path'), vm = require('vm'), fs = require('fs');
for (const f of ['core', 'levels', 'sols']) require('../src/' + f + '.js');
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

// ---------- 1. 표 ----------
const RUN = { 甲: '土', 己: '土', 乙: '金', 庚: '金', 丙: '水', 辛: '水', 丁: '木', 壬: '木', 戊: '火', 癸: '火' }, YANG = '甲丙戊庚壬';
const SI = { 子: '少陰', 午: '少陰', 丑: '太陰', 未: '太陰', 寅: '少陽', 申: '少陽', 卯: '陽明', 酉: '陽明', 辰: '太陽', 戌: '太陽', 巳: '厥陰', 亥: '厥陰' };
const RING = ['厥陰', '少陰', '太陰', '少陽', '陽明', '太陽'], SELF = { 厥陰: '木', 少陰: '火', 太陰: '土', 少陽: '火', 陽明: '金', 太陽: '水' }, EL = '木火土金水', BEL = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
const liu = k => QI.LIU[+k[1]][0], after = (x, k) => RING[(RING.indexOf(x) + k + 6) % 6], el = (x, k) => EL[(EL.indexOf(x) + k) % 5];
const mctx = {}; vm.createContext(mctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../../mulle/src/core.js'), 'utf8') + ';globalThis.ML = ML;', mctx);
let pg = 0;
for (let i = 0; i < 60; i++) {
  const s = i % 10, b = i % 12, S = QI.STEM[s], B = QI.BR[b], u = QI.da(s), yang = YANG.includes(S), si = SI[B], Y = S + B;
  eq(EL[+u[1]], RUN[S], Y + ' 大運'); eq(u[2], yang ? 't' : 's', Y + ' 太過 · 不及');
  eq(liu('q' + QI.si(b)), si, Y + ' 司天'); eq(liu('q' + QI.zai(b)), after(si, 3), Y + ' 在泉');
  for (let k = 0; k < 6; k++) eq(liu('q' + QI.ke(b, k)), after(si, k - 2), Y + ' 客氣 ' + (k + 1)); eq(QI.ke(b, 5), QI.zai(b), Y + ' 終之氣 = 在泉');
  for (let k = 0; k < 5; k++) { const y = QI.yun(s, k); if (EL.indexOf(RUN[S]) + k > 4) { eq(y, null, Y + ' 넘어간 客運은 쓰지 않는다'); continue; } eq(EL[+y[1]], el(RUN[S], k), Y + ' 客運 ' + (k + 1)); eq(y[2], (k % 2 === 0) === yang ? 't' : 's', Y + ' 太少 ' + (k + 1)); if (k) eq(QI.child(QI.yun(s, k - 1)), y, Y + ' 生 틀이 낸 것'); }
  const pressed = yang && el(SELF[si], 2) === RUN[S], helped = !yang && (SELF[si] === RUN[S] || BEL[B] === RUN[S]); eq(QI.mid(s, b)[2], pressed || helped ? 'p' : u[2], Y + ' 平氣'); pg += pressed || helped;
}
eq(QI.HOST.map(k => QI.LIU[k][0]), ['厥陰', '少陰', '少陽', '太陰', '陽明', '太陽'], '主氣'); eq(pg + YEARS.length, 60, '平氣가 아닌 해');
const M = mctx.ML; for (let i = 0; i < 60; i++) { const s = i % 10, b = i % 12; for (let k = 0; k < 6; k++) eq(M.guest(QI.si(b), k), QI.ke(b, k), '물레와 같은 客氣'); for (let k = 0; k < 5; k++) { const t = M.taiGuest({ d: QI.run(s), yang: s % 2 ? 0 : 1 }, k), y = QI.yun(s, k); eq(t < 0 ? null : t ? 't' : 's', y && y[2], '물레와 같은 太少'); } } eq([...M.HOST], QI.HOST, '물레와 같은 主氣');

// ---------- 2. 주문 ----------
const build = ps => ps.map((p, i) => ({ id: i, ...p })), solve = (L, ps, m) => {
  const P = build(ps); for (const p of P) { ok(GB.fits(p, P, L), m + ' 겹침 ' + p.t); ok(p.t === 'well' ? L.wells.includes(p.w) : p.t === 'goal' || L.tools.includes(p.t) || (L.lock || []).some(x => x.t === p.t), m + ' 못 쓰는 부품 ' + p.t); }
  for (const t of Object.keys(L.max || {})) ok(P.filter(p => p.t === t).length <= L.max[t], m + ' 개수 ' + t);
  const S = GB.run(L, P); ok(S.won && !S.fail, m + ' ' + JSON.stringify(S.fail)); for (const p of P) if (GB.isArm(p.t)) { const d = GB.drift(p); ok(!d.a && !d.l, m + ' 팔이 제자리로 온다'); }
  return S.score();
};
eq(LV.length, 22, '주문 수'); eq(new Set(LV.map(l => l.id)).size, 22);
for (const L of LV) {
  const s = solve(L, SOL[L.id], L.id); ok(s.cost > 0 && s.beat > 0 && s.area > 0, L.id);
  for (const k of L.goal.seq || L.goal.beads) ok(typeof k === 'string' && !/null|undefined/.test(QI.name(k).h), L.id + ' 구슬');
  eq((L.goal.seq ? L.goal.seqn : L.goal.names).length, (L.goal.seq || L.goal.beads).length, L.id + ' 이름'); ok(L.why.length && L.hint && L.facts.length, L.id + ' 풀이');
  ok(!/undefined|null|NaN/.test(JSON.stringify([L.order, L.short || '', L.why, L.hint, L.facts])), L.id + ' 글');
}
for (const [s, b] of YEARS) solve(yearLevel([s, b]), PLATE('s' + s, 's' + (s + 5) % 10, 'b' + b, 'b' + (b + 6) % 12), QI.year(s, b));

// ---------- 3. 규칙 ----------
const A1 = LV[0], wreck = prog => { const P = build(A1.lock); P.find(p => p.t === 'arm').prog = prog; return GB.run(A1, P); };
ok(wreck('g<<d>>').won, '첫 주문의 길잡이대로 하면 풀린다'); ok(!wreck('g<d>').won, '제단에 닿지 않으면 안 풀린다'); ok(!wreck('').won, '빈 줄은 안 풀린다'); { const d = GB.drift({ ...A1.lock[2], prog: 'g<<d' }); ok(d.a || d.l, '한 바퀴 뒤 제자리가 아니면 알려 준다'); }
{ const L = LV.find(l => l.id === 'a2'), P = SOL.a2.map(p => p.t === 'well' ? { ...p, w: 'u2t' } : p), S = GB.run(L, build(P)); eq(S.fail && S.fail.wrong, 'goal', '己年에 土太過를 내면 제단이 안 받는다'); }
{ const L = LV.find(l => l.id === 'a3'), P = SOL.a3.map(p => p.t === 'well' && p.w === 's6' ? { ...p, w: 's7' } : p), S = GB.run(L, build(P)); eq(S.fail && S.fail.wrong, 'he', '乙과 辛은 合하지 않는다'); }
{ const L = LV.find(l => l.id === 'c1'), P = SOL.c1.map(p => p.t === 'well' && p.w === 'b8' ? { ...p, w: 'b5' } : p), S = GB.run(L, build(P)); eq(S.fail && S.fail.wrong, 'dui', '寅과 巳는 마주 보지 않는다'); }
{ const y = yearLevel([0, 0]), S = GB.run(y, build(PLATE('s5', 's0', 'b0', 'b6'))); eq(S.fail && S.fail.wrong, 'goal', '年 칸에 짝을 놓으면 太過 · 不及이 뒤집힌다'); }
console.log(`core ok · 확인 ${n}개`);
