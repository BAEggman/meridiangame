// 규칙 검사(화면 없이): node test/core.test.cjs
const c = require('./load.cjs')(), { DATA, CORE } = c, { MER, POST, SET, COND, KIND } = DATA; let n = 0; const bad = [], ok = (x, m) => { n++; if (!x) { bad.push(m); if (bad.length < 25) console.log('  ✗ ' + m); } };
const clone = x => JSON.parse(JSON.stringify(x));
ok(CORE.pp('폐', '은', '는') === '는' && CORE.pp('신', '은', '는') === '은' && CORE.pp('간', '으로', '로') === '으로' && CORE.pp('폐', '으로', '로') === '로', '조사');
for (const k of CORE.KEYS) for (let lv = 1; lv <= 4; lv++) for (let seed = 1; seed <= 400; seed++) {
  const B = CORE.bomb({ mods: [[k, lv]], time: 300, seed }), D = B.mods[0], tag = `${k}${lv}#${seed}`; ok(JSON.stringify(clone(B)) === JSON.stringify(B), tag + ' 베낄 수 있다');
  if (k === 'thread') { ok(new Set(D.cords.map(w => w.m)).size === D.cords.length, tag + ' 같은 실이 둘'); if (lv === 1) ok(new Set(D.cords.map(w => w.m % 4)).size === 3, tag + ' 1단은 세 실의 자리가 서로 다른 데'); }
  if (k === 'lever') { ok(D.qs.length === [2, 2, 3, 3][lv - 1], tag + ' 조건 수 ' + D.qs.length); D.qs.forEach(q => { const s = CORE.condOf(q).set; ok(s.length > 0 && s.length < 9, tag + ' 조건 크기 ' + s.length); }); }
  if (k === 'dial') D.wheels.forEach(w => { ok(new Set(w.faces.map(f => f[0])).size === w.faces.length && w.faces.length >= 4, tag + ' 바퀴 이름이 겹침'); ok(w.at !== w.right, tag + ' 처음부터 맞아 있음'); ok(w.faces[w.right][0] === KIND[D.kind].t[D.m][w.k][0], tag + ' 맞는 이름'); });
  if (k === 'pin') D.rounds.forEach(r => ok(new Set(r.seq).size === r.seq.length, tag + ' 한 차례에 같은 글자'));
  // 힌트대로 하면 실수 없이 풀린다
  let g = 0, r; while (!D.done && g++ < 120) { const s = CORE.next(B, 0); r = CORE.act(B, 0, s.a); ok(r && r.ok, tag + ' 힌트가 틀림 ' + JSON.stringify(s)); if (!r || !r.ok) break; }
  ok(D.done && B.won && B.miss === 0 && r.won, tag + ' 끝까지 풀린다 ' + g); ok(CORE.act(B, 0, { t: 'open' }) === null, tag + ' 푼 장치는 안 움직인다');
}
// 틀린 일 셋이면 터진다. 심지는 그만큼 빨라진다
for (let seed = 1; seed <= 200; seed++) {
  const B = CORE.bomb({ mods: CORE.KEYS.map(k => [k, 1 + seed % 4]), time: 300, seed }), wrong = { thread: D => ({ t: 'plug', c: 0, p: (CORE.wantPost(D.cords[0]) + 1) % 12 }), pin: D => { const r = D.rounds[D.r], o = D.order[r.set]; return { t: 'press', h: (o.indexOf(r.seq[0]) + 1) % o.length }; }, lever: () => ({ t: 'pull' }), dial: () => ({ t: 'open' }) };
  let i = seed % 4; for (let m = 1; m <= 3; m++) { const D = B.mods[i], r = CORE.act(B, i, wrong[D.k](D)); ok(r && !r.ok && r.why.length > 4 && r.facts.length, '틀리면 까닭 ' + D.k); ok(B.miss === m && !!r.boom === (m === 3), '실수 수 ' + m); i = (i + 1) % 4; } ok(B.boom && B.why === 'miss' && B.wrongs.length === 3, '셋이면 터짐'); ok(CORE.act(B, 0, { t: 'pull' }) === null, '터진 뒤에는 안 됨');
}
{ const B = CORE.bomb({ mods: [['pin', 1]], time: 100, seed: 3 }); CORE.tick(B, 10); ok(Math.abs(B.left - 90) < 1e-9, '시간이 간다'); B.miss = 2; CORE.tick(B, 10); ok(Math.abs(B.left - 75) < 1e-9, '실수 둘이면 1.5배'); ok(CORE.tick(B, 60) && B.boom && B.why === 'time' && B.left === 0, '다 타면 터진다'); }
{ const B = CORE.bomb({ mods: [['pin', 2]], time: 0, seed: 3 }); for (let i = 0; i < 9; i++) { const D = B.mods[0], r = D.rounds[0], o = D.order[r.set]; CORE.act(B, 0, { t: 'press', h: (o.indexOf(r.seq[0]) + 1) % o.length }); } ok(!B.boom && B.miss === 9 && !CORE.tick(B, 999), '연습은 안 터진다'); }
// 설명서를 편 채 맞힌 것은 seen 으로 돌려준다
{ const B = CORE.bomb({ mods: [['thread', 1]], time: 0, seed: 9 }); CORE.open(B, 0); let r = CORE.act(B, 0, CORE.next(B, 0).a); ok(r.seen === true, '보고 맞힘'); r = CORE.act(B, 0, CORE.next(B, 0).a); ok(r.seen === false, '다음 것은 안 보고 맞힘'); }
// 맞춤: 하나 풀 때마다 장치가 하나씩 늘고, 잘하면 단이 오르고 시간이 준다
{ const db = { mode: 'fit', done: 0, xp: {}, pace: CORE.K.pace.first }, log = []; for (let g = 0; g < 14; g++) { const p = CORE.plan(db), B = CORE.bomb(Object.assign({ seed: g + 1 }, p)); B.mods.forEach((_, i) => { let s; while ((s = CORE.next(B, i))) CORE.act(B, i, s.a); }); B.left = B.time * .5; CORE.grade(db, B); log.push(p.mods.map(m => m[1]).join('') + ':' + p.time); } console.log('  늘 잘하면 ' + log.join(' ')); ok(log[0] === '1:0' && log[3].startsWith('4321'.slice(0, 1)) && /^4444/.test(log[13]), '단이 오른다'); }
{ const db = { mode: 'fit', done: 5, xp: { thread: 1, pin: 1, lever: 0, dial: 2 }, pace: 1.2 }, log = []; for (let g = 0; g < 6; g++) { const p = CORE.plan(db), B = CORE.bomb(Object.assign({ seed: g + 1 }, p)); CORE.tick(B, 9999); B.mods[3].miss = 2; CORE.grade(db, B); log.push(p.mods.map(m => m[1]).join('') + ':' + p.time); } console.log('  늘 시간이 모자라면 ' + log.join(' ')); ok(db.pace > 1.8 && CORE.lvOf(db, 'dial') === 1, '못하면 시간이 늘고 단이 내린다'); }
// 지운 칸은 덜 나온다
{ const know = { hui0: 2, hui1: 2, hui2: 2, hui3: 2, t0: 2, t4: 2, t8: 2, chu: 2, csul: 2 }, count = (o, f) => { let a = 0, b = 0; for (let g = 0; g < 400; g++) f(CORE.bomb(Object.assign({ seed: g + 1, mods: [['pin', 2], ['thread', 1], ['lever', 3]], time: 0 }, o)), (hit, all) => { a += hit; b += all; }); return a / b; };
  const pin = (B, add) => B.mods[0].rounds.forEach(r => add(r.seq.filter(x => x < 4).length, r.seq.length)), lap = (B, add) => B.mods[1].cords.filter(w => w.m % 4 < 1).forEach(() => add(1, 1)), lev = (B, add) => B.mods[2].qs.forEach(q => add(+['hu', 'sul'].includes(q.id), 1)); void lap; for (const [nm, f] of [['침', pin], ['스위치', lev]]) { const a = count({}, f), b = count({ know }, f); console.log(`  ${nm}: 지운 칸이 나오는 몫 ${(a * 100).toFixed(0)}% → ${(b * 100).toFixed(0)}%`); ok(b < a * .75, nm + ' 지운 칸이 덜 나온다'); } }
for (const mode of ['easy', 'mid', 'hard']) console.log(`  ${CORE.MODE[mode]} ${CORE.plan({ mode, xp: {}, done: 0 }).time}초`);
console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ 규칙 ${n}가지 맞음`); process.exit(bad.length ? 1 : 0);
