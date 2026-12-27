/* 처방전 검수대 — 규칙 검사.  node test/core.test.cjs [씨앗 수]      가상 손님맞이 표: node test/core.test.cjs sim [날 수] */
'use strict';
const fs = require('fs'), path = require('path');
const here = p => path.join(__dirname, '..', p);
globalThis.window = globalThis;
eval(fs.readFileSync(here('src/core.js'), 'utf8'));
const GS = globalThis.GS, DATA = JSON.parse(fs.readFileSync(here('data.json'), 'utf8')), D = GS.load(DATA), R = GS.RULE;
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length <= 30) console.log('  ✗ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} · 나온 것 ${JSON.stringify(a)} · 바란 것 ${JSON.stringify(b)}`);

if (process.argv[2] === 'sim') { sim(+process.argv[3] || 300); process.exit(0); }
const SEEDS = +process.argv[2] || 60;

// ---------- 자료 ----------
eq([D.regs.length, D.subs.length, D.rows.length], [6, 258, 371], '규정 · 대상 · 줄의 수');
D.rows.forEach(r => {
  ok(r.v.length > 0 && r.x.length > 0, `${r.key} 값과 바꿔 넣을 값이 있다`);
  ok(!r.x.some(v => r.v.indexOf(v) >= 0), `${r.key} 맞는 값이 틀린 값 후보에 없다`);
  ok(r.x.indexOf(r.s) < 0 && new Set(r.x).size === r.x.length, `${r.key} 틀린 값 후보에 대상 자신 · 겹친 것이 없다`);
  ok(!!D.lab[r.rel], `${r.key} 항목 이름이 있다`);
  r.v.forEach(v => ok(GS.homeOf(r.rel, v).indexOf(r.s) >= 0, `${r.key} ${v} 의 임자를 거꾸로 찾을 수 있다`));
});
// 같은 대상 · 같은 항목이 두 줄로 갈려 있으면 한쪽의 맞는 값이 다른 쪽에서 틀린 값으로 쓰일 수 있다
{ const seen = {}; D.rows.forEach(r => { const k = r.s + '|' + r.rel; ok(!seen[k], `${k} 같은 대상 · 항목은 한 줄뿐`); seen[k] = 1; }); }
eq([GS.weight(null, D.rows[0]), GS.weight({ [D.rows[0].key]: [4, 4] }, D.rows[0]), GS.weight({ [D.rows[0].key]: [4, 0] }, D.rows[0]), GS.weight({ [D.rows[0].key]: [4, 2] }, D.rows[0])], [2, 1, 3.5, 2.25], '줄의 무게: 못 본 것 2 · 다 맞힌 것 1 · 다 틀린 것 3.5');

// ---------- 처방전 ----------
const shape = { one: 0, list: 0, bad: 0, nofix: 0, lines: {}, repeat: {}, slips: 0, newSeed: 0, mixed: 0 };
for (let di = 0; di < 6; di++) for (const solo of [false, true]) for (let s = 1; s <= SEEDS; s++) {
  const S = GS.day(di, s * 7919 + di, null, { solo }), tag = `날 ${di}${solo ? ' 혼자' : ''} 씨앗 ${s}`;
  eq(S.all.length, R.day, `${tag} 처방전 수`);
  eq(S.act, solo ? [di] : Array.from({ length: di + 1 }, (_, i) => i), `${tag} 쓰는 규정`);
  const used = {};
  S.all.forEach((sl, k) => {
    const t = `${tag} ${k + 1}번`;
    shape.slips++; shape[sl.one ? 'one' : 'list']++; shape.lines[sl.lines.length] = (shape.lines[sl.lines.length] || 0) + 1;
    ok(sl.no === k + 1, `${t} 번호`);
    ok(sl.lines.length >= 2 && sl.lines.length <= R.lines[1], `${t} 줄 수 ${sl.lines.length}`);
    const subs = new Set(sl.lines.map(l => l.s));
    if (sl.one) { ok(subs.size === 1 && sl.head.s === sl.lines[0].s, `${t} 한 대상 처방전은 줄이 모두 그 대상`); ok(new Set(sl.lines.map(l => l.row)).size === sl.lines.length, `${t} 같은 줄이 두 번 없다`); }
    else { ok(subs.size === sl.lines.length, `${t} 묶음 처방전은 대상이 줄마다 다르다`); ok(new Set(sl.lines.map(l => l.reg)).size === 1 && sl.lines[0].reg === sl.head.reg, `${t} 묶음 처방전은 한 규정`); if (!sl.head.rel) shape.mixed++; else ok(sl.lines.every(l => l.rel === sl.head.rel), `${t} 머리의 항목이 줄과 같다`); }
    subs.forEach(x => { if (used[x]) { const rk = di + (solo ? 's' : ''); shape.repeat[rk] = (shape.repeat[rk] || 0) + 1; } used[x] = 1; });
    if (S.act.length > 1 && sl.lines[sl.seedLine].reg === di) shape.newSeed++;
    sl.lines.forEach((l, li) => {
      const row = D.rows[l.row];
      ok(S.act.indexOf(l.reg) >= 0 && row.reg === l.reg && row.s === l.s && row.rel === l.rel, `${t} 줄 ${li} 가 쓰는 규정의 줄`);
      ok(l.vals.length >= 1 && l.vals.length <= R.show && new Set(l.vals).size === l.vals.length, `${t} 줄 ${li} 값 ${l.vals.length}개 · 겹치지 않음`);
      eq(l.isNew, !solo && di > 0 && l.reg === di, `${t} 줄 ${li} 새 규정 표시`);
      l.vals.forEach((v, ti) => {
        const isBad = !!sl.bad && sl.bad.k === li + '-' + ti;
        if (isBad) ok(row.v.indexOf(v) < 0 && row.x.indexOf(v) >= 0 && v === sl.bad.now, `${t} 틀린 값 ${v} 는 후보에서 온 것이고 맞는 값이 아니다`);
        else ok(row.v.indexOf(v) >= 0, `${t} 줄 ${li} 값 ${v} 는 맞는 값`);
      });
    });
    if (sl.bad) {
      shape.bad++;
      const l = sl.lines[sl.bad.l], row = D.rows[l.row];
      ok(sl.bad.k === sl.bad.l + '-' + sl.bad.t && l.vals[sl.bad.t] === sl.bad.now && row.v.indexOf(sl.bad.was) >= 0 && l.vals.indexOf(sl.bad.was) < 0, `${t} 틀린 자리 기록`);
      if (sl.one) ok(sl.lines.every((x, i) => x.vals.every((v, j) => (i === sl.bad.l && j === sl.bad.t) || v !== sl.bad.now)) && sl.bad.now !== sl.head.s, `${t} 틀린 값이 같은 장의 다른 자리에 또 나오지 않는다`);
      if (sl.fix) {
        ok(sl.fix.length >= 2 && sl.fix.length <= 3 && new Set(sl.fix).size === sl.fix.length, `${t} 고칠 값 후보 ${sl.fix.length}개`);
        ok(sl.fix.filter(v => v === sl.bad.was).length === 1 && sl.fix.indexOf(sl.bad.now) < 0, `${t} 고칠 값 후보에 바른 값이 하나 · 방금 틀린 값은 없다`);
        ok(sl.fix.every(v => v === sl.bad.was || (row.x.indexOf(v) >= 0 && row.v.indexOf(v) < 0 && l.vals.indexOf(v) < 0)), `${t} 고칠 값 후보의 나머지는 틀린 값`);
      } else { shape.nofix++; ok(row.x.length <= 1 || row.x.filter(v => l.vals.indexOf(v) < 0 && v !== sl.bad.now).length === 0 || sl.one, `${t} 후보가 모자랄 때만 고쳐 적기가 없다`); }
    } else ok(sl.fix === null, `${t} 틀린 데가 없으면 고칠 것도 없다`);
  });
  const nb = S.all.filter(x => x.bad).length; ok(nb >= R.day * R.bad - 1 - 1 && nb <= R.day * R.bad + 1, `${tag} 틀린 값이 든 장이 ${nb}장(5 ~ 7장, 바꿔 넣을 값이 없으면 하나 적을 수 있다)`); if (nb < R.day * R.bad - 1) shape.short = (shape.short || 0) + 1;
  const again = GS.day(di, s * 7919 + di, null, { solo });
  ok(JSON.stringify(again.all) === JSON.stringify(S.all), `${tag} 같은 씨앗이면 같은 하루`);
}
const share = (a, b) => Math.round(a / b * 1000) / 10;
console.log(`  처방전 ${shape.slips}장: 한 대상 ${share(shape.one, shape.slips)}% · 묶음 ${share(shape.list, shape.slips)}% (항목이 섞인 묶음 ${share(shape.mixed, shape.slips)}%) · 틀린 값 있음 ${share(shape.bad, shape.slips)}% · 고쳐 적기 없음 ${shape.nofix} · 줄 수 ${JSON.stringify(shape.lines)} · 하루 안에 다시 나온 대상(날별) ${JSON.stringify(shape.repeat)}`);
ok(!shape.repeat['0'] && !shape.repeat['3'] && !shape.repeat['4'] && !shape.repeat['5'] && !shape.repeat['3s'] && !shape.repeat['5s'], '규정이 넉넉한 날에는 하루 안에 같은 대상이 다시 나오지 않는다');
ok(Math.abs(shape.bad / shape.slips - R.bad) < .02 && (shape.short || 0) < 5, `틀린 값이 있는 처방전이 절반쯤(모자란 날 ${shape.short || 0})`);
ok(shape.one > shape.slips * .15 && shape.list > shape.slips * .3, '두 가지 꼴이 다 나온다');
// 통계가 있으면 틀렸던 줄이 더 자주 씨앗이 된다
{ const st = {}, weak = D.rows.filter(r => r.reg === 0).slice(0, 12); D.rows.forEach(r => { st[r.key] = [6, 6]; }); weak.forEach(r => { st[r.key] = [6, 0]; });
  let hit = 0, tot = 0; for (let s = 1; s <= 200; s++) GS.day(0, s, st).all.forEach(sl => { tot++; if (weak.some(r => r.i === sl.lines[sl.seedLine].row)) hit++; });
  let hit0 = 0; for (let s = 1; s <= 200; s++) GS.day(0, s, null).all.forEach(sl => { if (weak.some(r => r.i === sl.lines[sl.seedLine].row)) hit0++; });
  ok(hit > hit0 * 1.3, `틀렸던 줄이 씨앗으로 더 자주 나온다(${hit} > ${hit0} × 1.3)`); }

// ---------- 도장 ----------
const fresh = (seedv, opt) => GS.day(0, seedv, null, Object.assign({ pace: 'slow' }, opt));
const toDesk = S => { let g = 0; while (S.phase === 'idle' && g++ < 400) GS.tick(S, .1); return S.desk; };
const findDay = (want, opt) => { for (let s = 1; s < 4000; s++) { const S = fresh(s, opt); if (want(S)) return S; } throw new Error('맞는 하루를 못 찾음'); };
const otherTok = sl => { for (let i = 0; i < sl.lines.length; i++) for (let j = 0; j < sl.lines[i].vals.length; j++) if (!sl.bad || sl.bad.k !== i + '-' + j) return i + '-' + j; };
{ // 틀린 데 없는 장에 合
  const S = findDay(x => !x.all[0].bad); const sl = toDesk(S);
  ok(sl === S.all[0] && S.phase === 'check', '첫 손님이 검수대에 온다');
  eq(GS.stamp(S, 'reject'), null, '짚지 않고는 退를 못 찍는다');
  eq(GS.mark(S, '9-9'), null, '없는 값은 못 짚는다');
  eq(GS.mark(S, '0-0'), '0-0', '값을 짚는다'); eq(GS.mark(S, '0-0'), null, '다시 누르면 뗀다');
  const r = GS.stamp(S, 'pass');
  eq([r.ok, r.type, r.earn, r.bonus, S.coins, S.streak, S.strikes, S.phase, S.served], [true, 'pass-ok', R.fee, 0, R.fee, 1, 0, 'done', 1], '맞는 장에 合 = 삯');
  eq(GS.stamp(S, 'pass'), null, '한 장에 도장은 한 번'); eq(GS.mark(S, '0-0'), null, '찍은 뒤에는 못 짚는다');
  eq(GS.next(S), 'idle', '다음 손님을 부른다'); ok(S.desk === null && S.mark === null, '검수대가 빈다');
}
{ // 틀린 데 없는 장에 退
  const S = findDay(x => !x.all[0].bad); toDesk(S); GS.mark(S, '0-0'); const r = GS.stamp(S, 'reject');
  eq([r.ok, r.type, r.earn, S.coins, S.streak, S.strikes, S.phase], [false, 'clean-rejected', 0, 0, 0, 1, 'review'], '맞는 장에 退 = 벌점');
  const v = GS.review(r); ok(v.bad === null && v.mark && v.mark.k === '0-0' && v.mark.v === S.desk.lines[0].vals[0], '되짚기: 짚은 값은 맞는 값이었다');
  eq(GS.next(S), null, '되짚기를 확인해야 넘어간다'); ok(GS.ack(S) && S.phase === 'done', '확인'); eq(GS.next(S), 'idle', '다음');
}
{ // 틀린 장에 合
  const S = findDay(x => x.all[0].bad); toDesk(S); const r = GS.stamp(S, 'pass');
  eq([r.ok, r.type, S.strikes, S.streak, S.phase], [false, 'missed', 1, 0, 'review'], '틀린 장에 合 = 벌점');
  const v = GS.review(r), b = S.desk.bad, row = D.rows[S.desk.lines[b.l].row];
  ok(v.bad.k === b.k && v.bad.was === b.was && v.bad.now === b.now && v.mark === null, '되짚기: 틀린 자리와 바른 값');
  eq(v.bad.all, row.v, '되짚기: 그 줄의 맞는 값 모두');
  ok(v.bad.home.length > 0 ? v.bad.home.indexOf(row.s) < 0 : true, '되짚기: 틀린 값의 임자는 다른 대상');
}
{ // 틀린 장에 退 — 다른 값을 짚음
  const S = findDay(x => x.all[0].bad && otherTok(x.all[0])); toDesk(S); const k = otherTok(S.desk); GS.mark(S, k); const r = GS.stamp(S, 'reject');
  eq([r.ok, r.type, S.strikes, S.phase], [false, 'wrongspot', 1, 'review'], '틀린 곳이 아닌 값을 짚어 退 = 벌점');
  const v = GS.review(r); ok(v.bad && v.mark && v.mark.k === k && v.bad.k !== k, '되짚기: 짚은 값과 진짜 틀린 값이 따로 나온다');
}
{ // 틀린 장에 退 — 잡았다 → 고쳐 적기
  const S = findDay(x => x.all[0].bad && x.all[0].fix); toDesk(S); const sl = S.desk; GS.mark(S, sl.bad.k); const r = GS.stamp(S, 'reject');
  eq([r.ok, r.type, r.earn, S.coins, S.streak, S.phase], [true, 'caught', R.fee, R.fee, 1, 'fix'], '틀린 값을 짚어 退 = 삯 · 고쳐 적기로');
  eq(GS.next(S), null, '고쳐 적기 전에는 못 넘어간다'); eq(GS.fix(S, 9), null, '없는 후보');
  const f = GS.fix(S, sl.fix.indexOf(sl.bad.was));
  eq([f.ok, f.earn, S.coins, S.fixed, S.fixes, S.phase], [true, R.fix, R.fee + R.fix, 1, R.fix, 'done'], '바르게 고쳐 적으면 덤');
  eq(GS.fix(S, 0), null, '고쳐 적기는 한 번');
  const S2 = findDay(x => x.all[0].bad && x.all[0].fix); toDesk(S2); GS.mark(S2, S2.desk.bad.k); GS.stamp(S2, 'reject');
  const f2 = GS.fix(S2, S2.desk.fix.findIndex(v => v !== S2.desk.bad.was));
  eq([f2.ok, f2.earn, S2.coins, S2.strikes, S2.streak, S2.phase], [false, 0, R.fee, 0, 1, 'done'], '틀리게 고쳐도 벌은 없다');
}
{ // 연속 덤 · 벌점 셋이면 문 닫음 · 하루 끝
  const S = fresh(77); let coins = 0, streak = 0;
  for (let k = 0; k < R.day; k++) {
    const sl = toDesk(S); ok(sl === S.all[k], `차례대로 온다 ${k}`);
    let r; if (sl.bad) { GS.mark(S, sl.bad.k); r = GS.stamp(S, 'reject'); } else r = GS.stamp(S, 'pass');
    streak++; const bonus = Math.min(R.combo, streak - 1); coins += R.fee + bonus;
    eq([r.ok, r.bonus, r.earn, r.streak], [true, bonus, R.fee + bonus, streak], `연속 ${streak}의 덤`);
    if (S.phase === 'fix') { GS.fix(S, sl.fix.indexOf(sl.bad.was)); coins += R.fix; }
    eq(S.coins, coins, `벌이 ${k}`);
    eq(GS.next(S), k === R.day - 1 ? 'end' : 'idle', `다음 ${k}`);
  }
  const res = GS.result(S);
  eq([res.served, res.ok, res.miss, res.lost, res.left, res.profit, res.top, res.closed, res.pass], [R.day, R.day, 0, 0, 0, coins, R.day, false, false], '다 맞힌 하루(시계 없는 연습은 통과로 안 친다)');
  ok(res.practice === true && coins >= R.pass, '연습 표시 · 벌이는 통과 금액을 넘는다');
  eq(res.fees + res.bonus + res.fixes, res.profit, '삯 + 덤 + 고침 덤 = 벌이');
  eq(res.bonus, 0 + 1 + 2 + 3 * (R.day - 3), '연속 덤의 합');
  eq(GS.tick(S, 1), [], '끝난 하루는 더 가지 않는다');
  const S2 = fresh(78); let k = 0;
  while (S2.phase !== 'end') { const sl = toDesk(S2); if (sl.bad) GS.stamp(S2, 'pass'); else { GS.mark(S2, '0-0'); GS.stamp(S2, 'reject'); } GS.ack(S2); k++; const nx = GS.next(S2); eq(nx, k >= R.strikes ? 'end' : 'idle', `벌점 ${k}`); }
  const r2 = GS.result(S2);
  eq([r2.served, r2.miss, r2.closed, r2.pass, r2.left, S2.strikes], [R.strikes, R.strikes, true, false, R.day - R.strikes, R.strikes], '벌점이 다 차면 문을 닫는다');
  const S3 = fresh(79); let c3 = 0;      // 틀린 뒤에는 연속이 처음부터
  for (let i = 0; i < 4; i++) { const sl = toDesk(S3); let r; if (i === 1) { if (sl.bad) r = GS.stamp(S3, 'pass'); else { GS.mark(S3, '0-0'); r = GS.stamp(S3, 'reject'); } GS.ack(S3); eq(r.streak, 0, '틀리면 연속이 끊긴다'); } else { if (sl.bad) { GS.mark(S3, sl.bad.k); r = GS.stamp(S3, 'reject'); if (S3.phase === 'fix') GS.fix(S3, sl.fix.findIndex(v => v !== sl.bad.was)); } else r = GS.stamp(S3, 'pass'); c3++; } GS.next(S3); }
  eq([S3.streak, S3.top, S3.strikes], [2, 2, 1], '끊긴 뒤 다시 센다');
}
{ // 닫힌 날은 넘겨도 통과가 아니다
  const S = GS.day(0, 80, null, { pace: 'mid' }); S.coins = R.pass + 10; S.closed = true; eq(GS.result(S).pass, false, '문을 닫은 날은 통과가 아니다');
  const S2 = GS.day(0, 80, null, { pace: 'fast' }); S2.coins = R.pass; eq([GS.result(S2).pass, GS.result(S2).practice], [true, false], '딱 그만큼이면 통과');
  const S3 = GS.day(2, 80, null, { pace: 'mid', solo: true }); S3.coins = R.pass + 5; eq([GS.result(S3).pass, GS.result(S3).practice], [false, true], '그날 규정만 본 날은 연습');
  const S4 = GS.day(0, 80, null, { pace: 'mid', solo: true }); S4.coins = R.pass + 5; eq([GS.result(S4).pass, GS.result(S4).practice], [true, false], '첫째 날은 그날 규정만이어도 같다');
  const S5 = GS.day(2, 80, null, { pace: 'mid' }); S5.coins = R.pass + 5; eq([GS.result(S5).pass, GS.result(S5).practice], [true, false], '지난 규정을 섞은 날은 통과'); S2.coins = R.pass - 1; eq(GS.result(S2).pass, false, '한 냥 모자라면 아니다');
}

// ---------- 손님 줄(시계) ----------
for (const pace of ['mid', 'fast']) {
  const g = R.pace[pace], S = GS.day(0, 5, null, { pace }), log = [];
  let t = 0; const run = sec => { const end = t + sec; while (t < end - 1e-9) { GS.tick(S, .05).forEach(e => log.push([Math.round(S.t * 100) / 100, e.type, e.slip && e.slip.no])); t += .05; } };
  run(R.idle + .1);
  eq(log.map(e => [e[1], e[2]]), [['arrive', 1], ['desk', 1]], `[${pace}] 첫 손님은 문을 열자마자 와서 검수대로`);
  run(g[0] * 3 + 1);                                         // 아무것도 안 하면 뒤 손님 셋이 자리에 앉는다
  eq([S.wait.length, S.arrived, S.lost], [R.seats, 4, 0], `[${pace}] 자리 ${R.seats}개가 찬다`);
  const at = log.filter(e => e[1] === 'arrive').map(e => e[0]);
  ok(at.slice(1).every((x, i) => x - at[i] <= g[0] + .06 && x - at[i] >= g[1] - .06), `[${pace}] 손님 사이 간격이 ${g[1]} ~ ${g[0]}초 (${at.join(' ')})`);
  ok(at[2] - at[1] > at[3] - at[2] - .06, `[${pace}] 간격이 차츰 줄어든다`);
  ok(GS.due(S) >= 0 && GS.due(S) <= 1, `[${pace}] 다음 손님까지 남은 몫`);
  run(g[0] + 1);                                             // 자리가 찼는데 또 오면 가장 오래 기다린 손님이 간다
  const lv = log.filter(e => e[1] === 'leave');
  eq([lv.length, lv[0] && lv[0][2], S.lost, S.wait.map(x => x.no)], [1, 2, 1, [3, 4, 5]], `[${pace}] 넘치면 가장 오래 기다린 손님이 간다`);
  ok(S.desk.no === 1, `[${pace}] 검수대의 처방전은 안 없어진다`);
  // 되짚는 동안 · 고쳐 적는 동안은 시계가 선다
  const sl = S.desk; if (sl.bad) GS.stamp(S, 'pass'); else { GS.mark(S, '0-0'); GS.stamp(S, 'reject'); }
  const t0 = S.t, a0 = S.arrived; run(60);
  eq([S.t, S.arrived, S.phase], [t0, a0, 'review'], `[${pace}] 되짚는 동안은 시계가 선다`);
  GS.ack(S); GS.next(S); const ev = GS.tick(S, .05);
  ok(ev.some(e => e.type === 'desk' && e.slip.no === 3) && S.desk.no === 3, `[${pace}] 기다리던 손님이 바로 올라온다`);
  // 다 비면 다음 손님이 곧 온다
  const S2 = GS.day(0, 6, null, { pace }); let g2 = 0; while (S2.phase === 'idle' && g2++ < 100) GS.tick(S2, .05);
  const s1 = S2.desk; if (s1.bad) { GS.mark(S2, s1.bad.k); GS.stamp(S2, 'reject'); if (S2.phase === 'fix') { const tf = S2.t; GS.tick(S2, 30); eq(S2.t, tf, `[${pace}] 고쳐 적는 동안은 시계가 선다`); GS.fix(S2, 0); } } else GS.stamp(S2, 'pass');
  GS.next(S2); const tb = S2.t; let waited = 0; while (S2.phase === 'idle' && waited < 100) { GS.tick(S2, .05); waited += .05; }
  ok(S2.desk && S2.desk.no === 2 && S2.t - tb <= R.idle + .11, `[${pace}] 검수대와 자리가 비면 다음 손님이 ${R.idle}초 안에 온다 (${(S2.t - tb).toFixed(2)})`);
}
{ // 시계 없는 하루: 아무도 가지 않고, 자리가 날 때만 들어온다
  const S = GS.day(0, 5, null, { pace: 'slow' }); for (let i = 0; i < 4000; i++) GS.tick(S, .05);
  eq([S.lost, S.wait.length, S.arrived, S.desk.no, GS.due(S)], [0, R.seats, R.seats + 1, 1, 0], '[slow] 기다려도 아무도 가지 않는다');
  GS.stamp(S, 'pass'); if (S.phase === 'review') GS.ack(S); GS.next(S); for (let i = 0; i < 40; i++) GS.tick(S, .05);
  eq([S.desk.no, S.wait.length, S.arrived], [2, R.seats, R.seats + 2], '[slow] 자리가 나면 다음 손님이 들어온다');
  eq(GS.day(0, 5, null, { pace: 'nope' }).pace, 'mid', '모르는 빠르기는 보통으로');
}
{ // 한 번에 긴 시간을 돌려도 같다(탭이 가려졌다 돌아온 때)
  const S = GS.day(0, 9, null, { pace: 'fast' }); const ev = GS.tick(S, 500);
  eq([S.arrived, S.lost, S.wait.length, S.desk.no, ev.filter(e => e.type === 'leave').length], [R.day, R.day - 1 - R.seats, R.seats, 1, R.day - 1 - R.seats], '긴 시간을 한 번에 돌려도 줄이 맞다');
  let guard = 0; while (S.phase !== 'end' && guard++ < 50) { if (S.phase === 'check') { GS.stamp(S, 'pass'); if (S.phase === 'review') GS.ack(S); if (GS.next(S) === 'end') break; } GS.tick(S, .05); }
  const r = GS.result(S); ok(S.phase === 'end' && r.served + r.lost + r.left === R.day, '끝까지 간다(본 손님 + 간 손님 + 못 본 손님 = 온 손님)');
}
{ // 끝나는 때: 마지막 손님까지 보면 next 가 알려 준다 · 기다리던 손님이 다 가 버리면 tick 이 알려 준다
  const S = GS.day(0, 11, null, { pace: 'mid' }); let ended = 0, g = 0;
  while (S.phase !== 'end' && g++ < 100000) { const ev = GS.tick(S, .1); ended += ev.filter(e => e.type === 'end').length; if (S.phase === 'check') { const sl = S.desk; if (sl.bad) { GS.mark(S, sl.bad.k); GS.stamp(S, 'reject'); if (S.phase === 'fix') GS.fix(S, 0); } else GS.stamp(S, 'pass'); if (GS.next(S) === 'end') ended++; } }
  eq([ended, S.served, S.lost], [1, R.day, 0], '바로바로 보면 아무도 안 가고 하루가 한 번 끝난다');
}

// ---------- 통계 ----------
{ const S = fresh(123), st = {}; const exp = {};
  const bump = (row, good) => { const a = exp[row.key] || (exp[row.key] = [0, 0]); a[0]++; if (good) a[1]++; };
  for (let k = 0; k < 6; k++) { const sl = toDesk(S); let r;
    if (k % 2 === 0) { if (sl.bad) { GS.mark(S, sl.bad.k); r = GS.stamp(S, 'reject'); if (S.phase === 'fix') GS.fix(S, 0); } else r = GS.stamp(S, 'pass'); sl.lines.forEach(l => bump(D.rows[l.row], true)); }
    else if (sl.bad) { r = GS.stamp(S, 'pass'); GS.ack(S); bump(D.rows[sl.lines[sl.bad.l].row], false); }
    else { GS.mark(S, '1-0'); r = GS.stamp(S, 'reject'); GS.ack(S); bump(D.rows[sl.lines[1].row], false); }
    if (GS.next(S) === 'end') break; }
  GS.note(st, S); eq(st.f, exp, '통계: 맞게 본 장은 모든 줄 · 틀리게 본 장은 문제가 된 줄만');
  GS.note(st, S); ok(Object.keys(exp).every(k => st.f[k][0] === exp[k][0] * 2), '통계는 쌓인다');
}

// ---------- 가상 손님맞이 ----------
{ const rnd = GS.rng(1); let pass = 0, miss = 0;
  for (let s = 1; s <= 40; s++) { const r = GS.bot(GS.day(s % 6, s, null, { pace: 'mid' }), { p: 1 }, rnd); miss += r.miss; if (r.pass) pass++; ok(r.served + r.lost + r.left === R.day, '가상 손님맞이: 수가 맞다'); }
  eq([miss, pass], [0, 40], '다 아는 손님맞이는 하나도 안 틀리고 늘 통과한다(보통 빠르기)');
  let p0 = 0; for (let s = 1; s <= 40; s++) if (GS.bot(GS.day(s % 6, s, null, { pace: 'mid' }), { p: 0, q: 0 }, rnd).pass) p0++;
  eq(p0, 0, '모르면서 다 통과시키면 한 번도 못 넘긴다');
}

// ---------- 난이도 다섯 단 · 맞춤 난이도 ----------
{
  ok(GS.LEVELS.length === 5 && GS.TOP === 5 && GS.LEVELS.every((L, i) => L.n === i + 1), '난이도는 다섯 단');
  { const T = GS.level(5); ok(!T.tell && !T.lines && T.gap === 1 && !T.pause && T.strikes === R.strikes, '맨 윗단은 본디 규칙'); }
  ok(GS.level(undefined).n === 5 && GS.level(0).n === 5 && GS.level(9).n === 5 && GS.level('2').n === 2 && GS.level(-3).n === 1, '단을 안 주면 맨 윗단 · 범위 밖은 끝 단으로');
  for (let i = 1; i < 5; i++) { const a = GS.LEVELS[i - 1], b = GS.LEVELS[i]; ok((a.tell || !b.tell) && (a.lines || 9) <= (b.lines || 9) && a.gap >= b.gap && (a.pause || !b.pause) && a.strikes >= b.strikes, `${a.n}단은 ${b.n}단보다 어렵지 않다`); }
  for (let lv = 1; lv <= 5; lv++) for (let di = 0; di < 6; di++) for (let s = 1; s <= 25; s++) {
    const L = GS.level(lv), S = GS.day(di, s * 17 + di, null, { pace: 'mid', lv }), T5 = GS.day(di, s * 17 + di, null, { pace: 'mid' });
    ok(S.lv === lv && S.L === L && S.n === R.day, `${lv}단: 손님 수는 그대로`);
    if (lv === 5) ok(JSON.stringify(S.all) === JSON.stringify(T5.all), '5단은 단을 안 준 날과 같은 처방전');
    const nb = S.all.filter(x => x.bad).length;
    S.all.forEach(sl => {
      ok(sl.lines.length >= 2 && sl.lines.length <= (L.lines || R.lines[1]), `${lv}단: 줄 수 ${sl.lines.length}`);
      if (sl.bad) ok(sl.lines[sl.bad.l].vals[sl.bad.t] === sl.bad.now && GS.D.rows[sl.lines[sl.bad.l].row].v.indexOf(sl.bad.now) < 0, `${lv}단: 틀린 값은 정말 틀린 값`);
    });
    ok(nb >= Math.round(R.day * R.bad) - 2 && nb <= Math.round(R.day * R.bad) + 1, `${lv}단: 틀린 장의 수 ${nb}`);
    const g0 = GS.gap(S), g5 = GS.gap(T5); ok(Math.abs(g0 - g5 * L.gap) < 1e-9, `${lv}단: 손님 간격 ${L.gap}배`);
    // 벌점: 그 단의 수만큼 차야 문을 닫는다
    let k = 0, guard = 0;
    while (S.phase !== 'end' && guard++ < 5000) {
      if (S.phase === 'idle') { GS.tick(S, .25); continue; }
      if (S.phase === 'check') { const sl = S.desk; if (sl.bad) GS.stamp(S, 'pass'); else { GS.mark(S, '0-0'); GS.stamp(S, 'reject'); } k++; continue; }
      if (S.phase === 'review') { GS.ack(S); continue; }
      if (S.phase === 'done') { const nx = GS.next(S); ok((nx === 'end') === (k >= L.strikes), `${lv}단: 벌점 ${L.strikes}에서 문을 닫는다`); }
    }
    const r = GS.result(S); ok(r.closed && r.lv === lv && S.strikes === L.strikes, `${lv}단: 장부에 단이 남는다`);
  }
  // 다 아는 사람은 어느 단에서나 통과한다 · 덜 아는 사람은 아랫단에서 더 번다
  const avg = (lv, o) => { let p = 0, c = 0; for (let di = 0; di < 6; di++) { const rnd = GS.rng(50 + di); for (let s = 1; s <= 40; s++) { const r = GS.bot(GS.day(di, s * 31 + di, null, { pace: 'mid', lv }), Object.assign({ salt: s }, o), rnd); if (o.p >= 1) ok(r.pass, `${lv}단: 다 아는 사람은 통과한다`); p += r.profit; c++; } } return p / c; };
  for (let lv = 1; lv <= 5; lv++) avg(lv, { p: 1 });
  const a = [1, 2, 3, 4, 5].map(lv => avg(lv, { p: .5, q: .1 }));
  ok(a[0] >= a[1] && a[1] > a[2] + 5 && a[2] >= a[3] && a[3] >= a[4] - 1 && a[0] > a[4] + 15, `반쯤 아는 사람: 아랫단일수록 벌이가 는다 (${a.map(x => x.toFixed(0)).join(' · ')})`);
  const half = R.pass * GS.FIT.down;
  ok(GS.adapt(1, { pass: true, profit: 80 }) === 2 && GS.adapt(4, { pass: true, profit: 70 }) === 5 && GS.adapt(5, { pass: true, profit: 99 }) === 5, '맞춤: 통과하면 한 단 오른다(맨 윗단에서 멈춤)');
  ok(GS.adapt(3, { pass: false, closed: true, profit: 60 }) === 2 && GS.adapt(3, { pass: false, closed: false, profit: half - 1 }) === 2 && GS.adapt(1, { pass: false, closed: true, profit: 0 }) === 1, '맞춤: 문을 닫거나 반을 못 벌면 한 단 내린다(1단에서 멈춤)');
  ok(GS.adapt(3, { pass: false, closed: false, profit: half }) === 3 && GS.adapt(3, { pass: false, closed: false, profit: R.pass - 1 }) === 3, '맞춤: 그 사이면 그대로');
  ok(GS.adapt(2, { practice: true, pass: false, closed: true, profit: 0 }) === 2 && GS.adapt(2, { practice: true, pass: false, profit: 99 }) === 2, '맞춤: 연습 날은 안 움직인다');
}
console.log(bad.length ? `core 실패 ${bad.length} / ${n}` : `core ok · 확인 ${n}개`);
process.exit(bad.length ? 1 : 0);

// ---------- 표 ----------
function sim(days) {
  const rows = [['다 앎', { p: 1 }], ['다 앎 · 느림(값 하나 2초)', { p: 1, read: 2 }], ['90% 앎', { p: .9, q: .1 }], ['80% 앎', { p: .8, q: .1 }], ['80% 앎 · 모르면 찾아봄', { p: .8, q: 0, look: 1 }], ['60% 앎', { p: .6, q: .1 }], ['60% 앎 · 모르면 찾아봄', { p: .6, q: 0, look: 1 }], ['40% 앎 · 모르면 찾아봄', { p: .4, q: 0, look: 1 }], ['40% 앎', { p: .4, q: .1 }], ['모름 · 다 통과', { p: 0, q: 0 }], ['모름 · 다 찾아봄', { p: 0, q: 0, look: 1 }]];
  for (const pace of ['slow', 'mid', 'fast']) {
    console.log(`\n== 빠르기 ${pace} (${JSON.stringify(R.pace[pace])}) · 날마다 ${days}일 · 벌이 평균 / 통과 % / 간 손님 평균 / 문 닫음 % ==`);
    for (const [name, o] of rows) {
      const out = [];
      for (let di = 0; di < 6; di++) {
        const rnd = GS.rng(1000 + di); let sum = 0, pass = 0, lost = 0, closed = 0;
        for (let s = 1; s <= days; s++) { const r = GS.bot(GS.day(di, s * 31 + di, null, { pace }), Object.assign({ salt: s }, o), rnd); sum += r.profit; lost += r.lost; if (r.pass) pass++; if (r.closed) closed++; }
        out.push(`${(sum / days).toFixed(0).padStart(3)} ${String(Math.round(pass / days * 100)).padStart(3)}% ${(lost / days).toFixed(1)} ${String(Math.round(closed / days * 100)).padStart(2)}%`);
      }
      console.log(name.padEnd(22) + out.join(' | '));
    }
  }
}
