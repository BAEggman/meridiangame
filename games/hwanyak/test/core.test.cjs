// 규칙 검사(화면 없이).   node test/core.test.cjs
const { run, claims, D } = require('./sim.cjs');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } }, who = id => claims.find(c => c.id === id).w;
const make = (tier, seed, o) => CP.make(claims, tier, CP.rng(seed), Object.assign({ near: D.near }, o)), ev = (S, k) => S.ev.filter(e => e.k === k), wait = (S, s) => { for (let i = 0; i < s * 60; i++) CP.step(S, 1 / 60); };
// 원하는 환약을 원하는 자리에 놓는다
const put = (S, id, m, x, o = {}) => { const r = S.R[o.honey ? 1 : CP.bits(m)] * (o.honey ? .74 : 1), b = { u: S.uid++, id, m, honey: !!o.honey, r, tr: r, x, y: o.y === undefined ? S.H - r : o.y, vx: 0, vy: 0, born: S.t - 9, hi: 0, mine: false, sq: 0 }; S.balls.push(b); return b; };
const hold = (S, id, m) => { S.cur = id === '*' ? { id: '*', m: 0, honey: true } : { id, m }; }, clean = S => { S.balls.length = 0; S.ev.length = 0; };

// 크기와 난이도
for (let t = 1; t <= 4; t++) { const R = CP.sizes(t); ok(R[1] < R[2] && R[2] < R[3] && R[3] < R[4] && R[4] * 2 < CP.JAR.W / 2, t + '단 환약이 모일수록 크다'); ok(t === 1 || R[1] < CP.sizes(t - 1)[1], t + '단이 앞 단보다 작다'); ok(CP.sizes(t, CP.SMALL)[1] < R[1], t + '단 휴대폰 환약이 작다'); }
// 새 단지
for (let s = 0; s < 40; s++) for (let t = 1; t <= 4; t++) { const S = make(t, s * 13 + t); ok(S.act.length === CP.TIER[t].n0 && new Set(S.act.map(who)).size === S.act.length, '처음 도는 학설은 정한 수만큼, 한 사람에 하나'); ok(S.act.includes(S.cur.id) && S.act.includes(S.nxt.id) && S.act.includes(S.order), '든 것 · 다음 것 · 손님의 약이 도는 학설이다'); }
// 주머니: 한 학설에서 네 번 꺼내면 네 조각이 다 나온다
for (let s = 0; s < 30; s++) { const S = make(2, 700 + s), got = {}; [S.cur, S.nxt].forEach(p => (got[p.id] = got[p.id] || []).push(p.m)); for (let i = 0; i < 60; i++) { const p = CP.draw(S); (got[p.id] = got[p.id] || []).push(p.m); ok(S.act.includes(p.id) && [1, 2, 4, 8].includes(p.m), '도는 학설의 조각만 나온다'); } Object.values(got).forEach(l => { for (let i = 0; i + 4 <= l.length; i += 4) ok(new Set(l.slice(i, i + 4)).size === 4, '넷을 꺼내면 넷이 다르다 ' + l.slice(i, i + 4)); }); }
// 붙는다 · 안 붙는다
{ const S = make(1, 1), [a, b] = S.act; clean(S); put(S, a, 2, 250); hold(S, a, 1); CP.drop(S, 250); wait(S, 1); const m = ev(S, 'merge')[0]; ok(m && m.first && !m.dup && m.b.m === 3 && S.balls.length === 1, '같은 학설은 붙는다'); ok(S.score === 20 && m.n === 2, '두 조각이면 20점 ' + S.score); ok(Math.abs(S.balls[0].r - S.R[2]) < .1, '둘이 모인 크기로 자란다');
  S.ev.length = 0; hold(S, b, 1); CP.drop(S, S.balls[0].x); wait(S, 1.5); ok(!ev(S, 'merge').length && S.balls.length === 2, '다른 학설은 안 붙는다'); }
{ const S = make(1, 2), a = S.act[0]; clean(S); put(S, a, 2, 250); hold(S, a, 2); CP.drop(S, 250); wait(S, 1); const m = ev(S, 'merge')[0]; ok(m && m.dup && S.balls[0].m === 2 && S.score === 5, '같은 조각끼리는 크기가 그대로이고 5점'); }
// 넷이 모이면 터진다
{ const S = make(1, 3), a = S.act[0], keep = S.act.slice(1); S.order = keep[0]; clean(S); put(S, a, 7, 250); put(S, a, 1, 60); hold(S, a, 8); S.nxt = { id: a, m: 1 }; CP.drop(S, 250); wait(S, 1.4); const e = ev(S, 'burst'); ok(e.length === 1 && e[0].id === a && S.done[0] === a, '넷이 모이면 터진다'); ok(!S.balls.some(b => b.id === a) && ev(S, 'gone').length === 1, '남은 조각도 함께 사라진다'); ok(S.cur.id !== a || S.act.includes(a), '터진 학설은 더 나오지 않는다'); ok(S.act.length === CP.TIER[1].n0 + 1, '하나를 채우면 도는 학설이 하나 는다 ' + S.act.length); ok(S.score === 40 + 50, '넷 40점에 채움 50점 ' + S.score); ok(!ev(S, 'order').length, '손님의 약이 아니면 꿀환이 없다'); }
// 손님의 약 · 꿀환
{ const S = make(1, 4), a = S.act[0]; S.order = a; clean(S); put(S, a, 7, 250); hold(S, a, 8); CP.drop(S, 250); wait(S, 1.4); ok(ev(S, 'order').length === 1 && S.score === 40 + 50 + 100 && S.orders === 1, '손님의 약이면 100점을 더 ' + S.score); ok(S.nxt.honey, '꿀환이 다음에 온다'); ok(S.order && S.order !== a && S.act.includes(S.order), '손님이 다른 약을 찾는다');
  const b = S.act[0]; clean(S); put(S, b, 5, 250); S.cur = S.nxt; S.nxt = CP.draw(S); CP.drop(S, 250); wait(S, 1); ok(S.balls.length === 1 && S.balls[0].m === 7, '꿀환은 빈 조각 하나를 채운다 ' + S.balls.map(x => x.m)); const m = ev(S, 'merge')[0]; ok(m && m.honey && !m.first && m.add === 2, '꿀환은 스스로 맞힌 것으로 치지 않는다'); }
{ const S = make(1, 5); clean(S); put(S, '*', 0, 200, { honey: true }); put(S, '*', 0, 262, { honey: true }); wait(S, 1); ok(S.balls.length === 2, '꿀환끼리는 안 붙는다'); }
// 놓친 짝
{ const S = make(1, 6), [a, b] = S.act; clean(S); put(S, a, 2, 80); hold(S, a, 1); CP.drop(S, 420); wait(S, 1.4); ok(ev(S, 'miss').length === 1 && ev(S, 'miss')[0].mate.id === a, '바로 붙일 짝을 지나치면 놓친 짝'); clean(S); put(S, a, 2, 80); put(S, b, 2, 80, { y: 380 }); hold(S, a, 1); CP.drop(S, 420); wait(S, 1.4); ok(!ev(S, 'miss').length, '덮인 짝은 놓친 짝이 아니다'); clean(S); hold(S, a, 4); CP.drop(S, 420); wait(S, 1.4); ok(!ev(S, 'miss').length, '짝이 없으면 놓친 짝이 아니다'); }
// 바꿔 들기 · 흔들기
{ const S = make(1, 7), c = S.cur, x = S.nxt; ok(CP.swap(S) && S.cur === x && S.nxt === c, '바꿔 들기'); clean(S); ok(!CP.shake(S), '빈 단지는 안 흔든다'); put(S, S.act[0], 1, 90); put(S, S.act[1], 1, 300); const k = S.shakes; ok(CP.shake(S) && S.shakes === k - 1 && !CP.shake(S), '흔드는 동안은 다시 못 흔든다'); wait(S, 1); ok(S.shakeT <= 0 && S.balls.every(b => b.x >= b.r - 1 && b.x <= S.W - b.r + 1), '흔든 뒤에도 단지 안이다'); S.shakes = 0; ok(!CP.shake(S), '다 쓰면 못 흔든다'); }
{ const S = make(1, 8); S.shakes = 0; for (let i = 0; i < 3; i++) { const a = S.act[0]; clean(S); put(S, a, 7, 250); hold(S, a, 8); CP.drop(S, 250); wait(S, 1.4); } ok(S.done.length === 3 && S.shakes === 1, '셋을 채우면 흔들기가 한 번 는다 ' + S.shakes); }
// 넘침
for (const t of [1, 2, 3, 4]) { const S = make(t, 20 + t); S.act.length = 0; clean(S); for (let i = 0; i < 9 && S.act.length < 9; i++) CP.enter(S); clean(S); const ids = S.act.slice(); let u = 0; for (let y = S.H - 50; y > -260; y -= 90) for (let x = 60; x < S.W; x += 120) put(S, ids[u++ % ids.length], 1, x, { y }); S.balls.forEach((b, i) => { b.id = 'x' + i; }); wait(S, 6); const sw = ev(S, 'sweep').length; if (t === 1) ok(sw > 0 && !S.over && S.spare === 99, '입문은 덜어 내고 계속한다'); else if (t === 4) ok(S.over && !sw && ev(S, 'over').length === 1, '어려움은 넘치면 끝난다'); else ok(sw >= 1 && S.spare === CP.TIER[t].spare - Math.min(sw, CP.TIER[t].spare), t + '단은 정한 만큼 덜어 낸다 ' + sw); }
// 다 채우면 한 번만 알린다 · 그 뒤로도 이어진다
{ const x = run(1, 1, 5, { tools: true, on: true, max: 120 }); ok(x.S.clear && x.done > CP.TIER[1].goal, '다 채운 뒤에도 이어진다 ' + x.done); }
// 맞춤
{ const f = CP.fit; ok(f(1, 0, { clear: true, drops: 40, goal: 7 }).lv === 2, '적게 쓰고 채우면 바로 오른다'); ok(f(1, 0, { clear: true, drops: 80, goal: 7 }).lv === 1 && f(1, 1, { clear: true, drops: 80, goal: 7 }).lv === 2, '많이 썼으면 두 번에 오른다'); ok(f(3, 1, { over: true, done: 3, goal: 9 }).lv === 2 && f(3, 1, { over: true, done: 6, goal: 9 }).lv === 3, '반도 못 채우면 내려간다'); ok(f(4, 1, { clear: true, drops: 10, goal: 9 }).lv === 4 && f(1, 0, { over: true, done: 0, goal: 7 }).lv === 1, '끝 단에서는 그대로'); }
// 헷갈리는 학설을 함께
{ const pairs = (t, m) => { let k = 0; for (let s = 0; s < 260; s++) { const S = make(t, 4000 + s * 7); for (let i = 0; i < S.act.length; i++) for (let j = 0; j < i; j++) if (D.near.some(x => x.includes(S.act[i]) && x.includes(S.act[j]))) k++; } return k / 260 / (CP.TIER[t].n0 * (CP.TIER[t].n0 - 1) / 2); }; const a = pairs(3), b = pairs(4); ok(b > a * 1.25, `어려움에는 헷갈리는 짝이 더 자주 함께 돈다 ${a.toFixed(3)} → ${b.toFixed(3)}`); }
// 덜 아는 학설이 더 자주
{ const w = claims[3].id; let k = 0; for (let s = 0; s < 300; s++) if (make(1, 9000 + s, { need: id => id === w ? 3 : 1 }).act.includes(w)) k++; ok(k > 300 * 3 / claims.length * 1.5, '모자란 학설이 더 자주 든다 ' + k); }
// 아무렇게나 떨어뜨려도 셈이 어긋나지 않는다
for (let s = 0; s < 12; s++) { const r = CP.rng(s + 77), S = make(s % 4 + 1, s + 50, { jar: s % 3 ? null : CP.SMALL }); for (let i = 0; i < 70 && !S.over; i++) { if (r() < .1) CP.swap(S); if (r() < .05) CP.shake(S); CP.drop(S, r() * S.W); wait(S, .5); for (const b of S.balls) { ok(b.x > 0 && b.x < S.W && b.y <= S.H && isFinite(b.x + b.y + b.vx + b.vy), '환약이 단지 안에 있다'); ok(b.honey || (S.act.includes(b.id) && b.m > 0 && b.m <= 15), '도는 학설의 환약만 남는다 ' + b.id); } ok(new Set(S.act.map(who)).size === S.act.length, '한 사람에 하나'); } }
console.log(`규칙 ${n}가지 가운데 ${n - bad.length} 통과`); process.exit(bad.length ? 1 : 0);
