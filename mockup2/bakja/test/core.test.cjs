// 규칙과 자료 검사: node test/core.test.cjs   (숫자는 모두 여기서 계산으로 검산한다)
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const D = globalThis.DATA, C = globalThis.CORE, { TIME: T, MV, STAGES, CARDS, CHAIN, nernst } = D;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const near = (a, b, e = .01) => Math.abs(a - b) <= e;
const st = id => STAGES.find(s => s.id === id), stepK = (id, k) => st(id).steps.find(s => s.k === k);
const noteOf = (Cc, k) => Cc.notes.find(x => x.k === k);
const len = s => Array.from(s).length;
const strs = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(strs) : o && typeof o === 'object' ? Object.values(o).flatMap(strs) : [];
// 한 문장: 숫자 속의 점을 빼고 끝맺는 부호가 하나뿐이고 맨 끝에 있다
const oneSentence = s => { const t = s.replace(/\d\.\d/g, '0'), m = t.match(/[.?!]/g) || []; return m.length === 1 && /[.?!]$/.test(t.trim()); };

// 1) 판과 표의 꼴
ok(STAGES.length === 5 && STAGES.map(s => s.id).join() === '1,2,3,4,5', '판 다섯');
ok(st(5).extra && !st(1).extra, '5판은 선택');
for (const s of STAGES) {
  ok(s.steps.length >= 5 && s.steps.length <= 10, `${s.id}판: 표 ${s.steps.length}개`);
  ok(new Set(s.steps.map(x => x.k)).size >= 3, `${s.id}판: 표 이름`);
  for (const p of s.steps) {
    const ls = D.lanesOf(s, p), tag = `${s.id}판 ${p.k}`;
    ok(ls && ls.length === 3 && ls.every(l => l[0] && l[0].trim()), `${tag}: 단추 셋`);
    ok([0, 1, 2].includes(p.ok), `${tag}: 바른 단추 자리`);
    ok(p.q && p.say && p.tag && len(p.tag) <= 5, `${tag}: 물음 · 맞힌 뒤의 글 · 짧은 표 이름`);
    const wrongs = [0, 1, 2].filter(k => k !== p.ok);
    ok(wrongs.every(k => p.bad && p.bad[k] && p.bad[k].why), `${tag}: 틀린 단추마다 왜 틀렸는지`);
    ok(Object.keys(p.bad || {}).every(k => +k !== p.ok), `${tag}: 바른 단추에 틀린 글이 없음`);
    wrongs.forEach(k => p.bad[k] && ok(oneSentence(p.bad[k].why), `${tag}: 틀린 글은 한 문장 — ${p.bad[k].why}`));
    ok(new Set(ls.map(l => l[0])).size === 3, `${tag}: 단추 이름이 서로 다름`);
  }
}
// 바른 자리가 한쪽으로 쏠리지 않는다(판마다 세 자리를 다 쓴다)
for (const s of STAGES) ok(new Set(s.steps.map(p => p.ok)).size === 3, `${s.id}판: 세 단추가 모두 답으로 나옴`);

// 2) 박: 표 사이가 판정 창 둘보다 넓다(앞 표의 늦은 창과 뒤 표의 이른 창이 겹치지 않음) · 한 판 길이
for (const s of STAGES) for (const slow of [false, true]) {
  const Cc = C.chart(s.id, { slow }), tn = Cc.notes.map(x => x.tn);
  ok(tn.every((t, i) => t > 0 && (!i || t - tn[i - 1] >= T.early + T.late + 50)), `${s.id}판${slow ? '(느리게)' : ''}: 표 사이 ${tn.slice(1).map((t, i) => Math.round(t - tn[i])).join(' ')}`);
  ok(Cc.end - Cc.start >= 20000 && Cc.end - Cc.start <= 70000, `${s.id}판${slow ? '(느리게)' : ''}: 한 판 ${Math.round((Cc.end - Cc.start) / 1000)}초`);
  ok(Cc.par > Cc.end - Cc.start, `${s.id}판: 제한 시간이 곡보다 길다`);
}
{ const a = C.chart(1), b = C.chart(1, { slow: true }); ok(near(b.bm / a.bm, 1 / T.slow, 1e-9) && b.notes[3].tn > a.notes[3].tn, '느리게: 박이 1/0.8 배'); }

// 3) 활동전위의 숫자
ok(MV.EK < MV.under && MV.under < MV.rest && MV.rest < MV.thr && MV.thr < MV.peak && MV.peak < MV.ENa, `E_K ${MV.EK} < 과분극 ${MV.under} < 휴지 ${MV.rest} < 역치 ${MV.thr} < 꼭대기 ${MV.peak} < E_Na ${MV.ENa}`);
ok(near(nernst(1, 4.5, 144), -90.3, .05) && near(MV.EK, nernst(1, 4.5, 144), 1), `E_K = 60 × log(4.5 / 144) = ${nernst(1, 4.5, 144).toFixed(1)} ≈ ${MV.EK}`);
ok(near(nernst(1, 150, 15), 60) && MV.ENa === 60, 'E_Na = 60 × log(150 / 15) = +60');
const sample = (ps, a, b, f) => { const out = []; for (let t = a; t <= b; t += 10) out.push(f ? f(t) : C.at(ps, t, ps[0] ? ps[0].v0 : 0)); return out; };
for (const s of STAGES.filter(s => s.kind === 'mv')) {
  const Cc = C.chart(s.id), vs = sample(Cc.tl, Cc.start, Cc.end);
  ok(Math.min(...vs) >= MV.EK && Math.max(...vs) <= MV.ENa, `${s.id}판: 그래프가 E_K ~ E_Na 안 (${Math.min(...vs).toFixed(0)} ~ ${Math.max(...vs).toFixed(0)})`);
  for (const p of s.steps) for (const k in p.bad || {}) if (p.bad[k].shape) { const ps = []; C.lay(p.bad[k].shape, 0, Cc.notes.find(x => x.s === p).vn, Cc.bm, ps); const v = sample(ps, 0, ps[ps.length - 1].t1); ok(Math.min(...v) >= MV.EK && Math.max(...v) <= MV.ENa, `${s.id}판 ${p.k}: 틀린 꼴도 E_K ~ E_Na 안`); }
}
{ const Cc = C.chart(1);
  Cc.notes.filter(x => x.k === 'thr').forEach(x => ok(x.vn === MV.thr && C.at(Cc.tl, x.tn - 300, 0) < MV.thr, '1판: 역치 표는 −55 에서 · 올라오다가'));
  Cc.notes.filter(x => x.k === 'peak').forEach(x => ok(x.vn === MV.peak && x.s.ok === 1, '1판: 꼭대기 표는 +30 · K⁺ 통로'));
  Cc.notes.filter(x => x.k === 'refr').forEach(x => { const prev = Cc.notes[x.i - 1]; ok(prev.k === 'peak' && x.vn > MV.thr && x.vn < MV.peak && C.at(Cc.tl, x.tn - 200, 0) > x.vn, `1판: 불응기 표는 꼭대기 뒤 내려오는 중(${x.vn} mV) · 절대불응기`); ok(x.s.ok === 2, '1판: 불응기에는 쉼'); });
  const vs = sample(Cc.tl, 0, Cc.end); ok(Math.min(...vs) >= MV.under - .01 && Math.min(...vs) > MV.EK, `1판: 과분극 바닥 ${Math.min(...vs).toFixed(1)} 은 E_K 보다 위`);
  ok(near(C.at(Cc.tl, Cc.end, 0), MV.rest), '1판: 끝에는 휴지전위로');
  ok(Cc.notes.filter(x => x.guide).map(x => x.k).join() === 'thr,peak,refr', '1판: 처음 셋(역치 · 꼭대기 · 불응기)은 기다려 주는 연습'); }
// 독 판: 그래프 꼴로 검산
{ const Cc = C.chart(2), seg = x => [x.t0, x.t1], maxIn = (a, b) => Math.max(...sample(Cc.tl, a, b));
  for (const k of ['ttx', 'lido', 'ttx2']) { const x = noteOf(Cc, k), [a, b] = seg(x); ok(x.ok === 0 && maxIn(a, b) <= MV.thr + .01, `2판 ${k}: 역치를 넘지 못하고(최고 ${maxIn(a, b).toFixed(0)}) Na⁺ 통로`); }
  for (const k of ['tea', 'tea2']) { const x = noteOf(Cc, k), [a, b] = seg(x), vs = sample(Cc.tl, a, b), ip = vs.indexOf(Math.max(...vs)), down = vs.slice(ip).findIndex(v => v < MV.thr) * 10, g = Cc.ghosts.find(g => g[0].t0 >= a - 1 && g[0].t0 <= b), gv = sample(g, g[0].t0, g[g.length - 1].t1), gp = gv.indexOf(Math.max(...gv)), gdown = gv.slice(gp).findIndex(v => v < MV.thr) * 10;
    ok(x.ok === 1 && near(Math.max(...vs), MV.peak, .5) && down >= 2 * gdown, `2판 ${k}: 오르기는 +30 까지, 내려오기가 정상의 두 배 넘게 늦음(${down} ms · 정상 ${gdown} ms) · K⁺ 통로`); }
  { const x = noteOf(Cc, 'ouab'), vs = sample(Cc.tl, x.t0, x.tn), half = Math.floor(vs.length / 2), early = vs.slice(0, half), late = vs.slice(half);
    ok(x.ok === 2 && near(Math.max(...early), MV.peak, .5) && Math.max(...late) < MV.peak - 10 && late[late.length - 1] > MV.rest + 5, `2판 우아바인: 처음 꼭대기 ${Math.max(...early).toFixed(0)} · 나중 꼭대기 ${Math.max(...late).toFixed(0)} · 휴지 ${late[late.length - 1].toFixed(0)}(올라감) · 펌프`); }
  Cc.ghosts.forEach((g, i) => { const gv = sample(g, g[0].t0, g[g.length - 1].t1); ok(near(Math.max(...gv), MV.peak, .5) && near(Math.min(...gv), MV.under, .5), `2판 흐린 정상 선 ${i}: 꼭대기 +30 · 바닥 −80`); });
  ok(/재분극은 K⁺ 통로/.test(stepK(2, 'tea').bad[2].why), '2판: 「재분극 = 펌프」 함정(12-14-bio-11)에 답한다'); }

// 4) 평형전위 · 이온 방향(5판)
ok(near(nernst(-1, 120, 12), -60) && near(nernst(2, 1.5, .00015), 120), `E_Cl = −60 × log 10 = ${nernst(-1, 120, 12)} · E_Ca = 30 × log 10000 = ${nernst(2, 1.5, .00015).toFixed(2)}`);
const dirOf = ({ z, vm, e }) => vm === e ? 1 : (z > 0 ? (vm < e ? 0 : 2) : (vm > e ? 0 : 2));      // 0 들어옴 · 1 흐름 없음 · 2 나감
{ const s5 = st(5), Cc = C.chart(5);
  ok(s5.lanes.map(l => l[0]).join() === '들어옴,흐름 없음,나감', '5판 단추: 들어옴 · 흐름 없음 · 나감');
  for (const p of s5.steps.filter(p => p.flow)) {
    const x = Cc.notes.find(q => q.s === p), after = C.at(Cc.tl, x.t1, 0), d = after - x.vn, want = Math.sign(p.flow.e - p.flow.vm);
    ok(p.ok === dirOf(p.flow), `5판 ${p.k}: z ${p.flow.z} · 막전위 ${p.flow.vm} · E ${p.flow.e} → ${['들어옴', '흐름 없음', '나감'][dirOf(p.flow)]}`);
    ok(x.vn === p.flow.vm && (want === 0 ? Math.abs(d) < .01 : Math.sign(d) === want), `5판 ${p.k}: 그래프는 막전위 ${p.flow.vm} 에서 E 쪽으로 (${d.toFixed(0)})`);
  }
  for (const p of s5.steps.filter(p => p.calc)) {
    const E = nernst(p.calc.z, p.calc.out, p.calc.in), num = l => +l[0].replace('−', '-').replace(/[^\d+\-.]/g, ''), vals = p.lanes.map(num);
    ok(near(vals[p.ok], E, .01) && near(p.line, E, .01), `5판 ${p.k}: 계산 ${E.toFixed(1)} mV = 바른 단추 ${p.lanes[p.ok][0]}`);
    ok(vals.filter((v, i) => i !== p.ok).every(v => !near(v, E, 1)) && vals.some(v => near(v, -E, .01)), `5판 ${p.k}: 틀린 단추는 부호를 뒤집은 값 등(${vals.join(' · ')})`);
  }
  ok(near(stepK(5, 'ecl').lanes.map(l => +l[0].replace('−', '-').replace(/[^\d+\-.]/g, ''))[2], -nernst(-1, 120, 12) / 2), '5판: +30(반으로 나누고 부호를 놓침) 함정 — 12-12-bio-pm-03 의 고른 답');
  const hair = stepK(5, 'hair'), hx = noteOf(Cc, 'hair'); ok(hair.ok === 0 && C.at(Cc.tl, hx.t1, 0) > hx.vn && /내림프/.test(hair.q), '5판: 유모세포는 K⁺ 이 들어와 탈분극(예외)');
  ok(/아트로핀/.test(stepK(5, 'sweat').lanes[stepK(5, 'sweat').ok][0]), '5판: 땀샘 = 아트로핀(무스카린 차단)');
  ok(/심근만/.test(stepK(5, 'heart').lanes[stepK(5, 'heart').ok][0]), '5판: 세포외 Ca²⁺ 을 없애면 심근만 멈춤');
  ok(stepK(5, 'clzero').ok === 1 && /단락 억제/.test(stepK(5, 'clzero').say), '5판: 막전위 = E_Cl 이면 흐름 0 · 단락 억제'); }

// 5) 차례(4판) · 막는 곳(1 · 2 · 3판)
ok(CHAIN.join(' → ') === '종판 전위 → 근섬유막 활동전위 → T세관 → DHP 수용체 → 리아노딘 수용체 → 근소포체 Ca²⁺ 방출 → 트로포닌 → 교차결합', '흥분-수축 연결의 차례');
for (let i = 0; i < CHAIN.length - 1; i++) { const p = stepK(4, 'ch' + i); ok(p && p.lanes[p.ok][0] === CHAIN[i + 1] && p.lanes.filter((l, k) => k !== p.ok).every(l => l[0] !== CHAIN[i + 1] && l[0] !== CHAIN[i]), `4판 ${CHAIN[i]} 다음 = ${CHAIN[i + 1]}`); }
ok(/떨어진다/.test(stepK(4, 'atp').lanes[stepK(4, 'atp').ok][0]), '4판: ATP 는 미오신 머리를 떼어 낸다');
ok(/이완이 늦어진다/.test(stepK(4, 'serca').lanes[stepK(4, 'serca').ok][0]), '4판: SERCA 를 막으면 이완이 늦다(12-16-bio-pm-03)');
ok(stepK(4, 'band').lanes[stepK(4, 'band').ok][0] === 'A띠', '4판: 수축 때 A띠는 그대로');
{ const Cc = C.chart(4), x = noteOf(Cc, 'serca'), vs = sample(Cc.tl, x.tn, x.t1), ip = vs.indexOf(Math.max(...vs)), ch = noteOf(Cc, 'ch6'), cv = sample(Cc.tl, ch.tn, ch.t1);
  ok(Math.max(...cv) >= 80, '4판: 교차결합 뒤 힘이 오른다'); ok(Math.max(...vs) >= 80 && vs[vs.length - 1] > 30 && (vs.length - ip) * 10 > 2 * Cc.bm, '4판: SERCA 를 막으면 수축은 되고 힘이 천천히 빠진다'); }
const okLane = (id, k) => stepK(id, k).ok;
ok(['thr', 'peak', 'refr'].map(k => okLane(1, k)).join() === '0,1,2', '1판: 역치 → Na⁺ · 꼭대기 → K⁺ · 불응기 → 쉼');
ok(['ttx', 'tea', 'lido', 'ouab', 'tea2', 'ttx2'].map(k => okLane(2, k)).join() === '0,1,0,2,1,0', '2판: TTX · 리도카인 = Na⁺ 통로, TEA = K⁺ 통로, 우아바인 = 펌프');
ok(['botu', 'cura', 'sarin', 'teta', 'fasc', 'same'].map(k => okLane(3, k)).join() === '0,1,2,0,2,0', '3판: 보툴리눔 · 파상풍 = 분비, 쿠라레 = 수용체, 사린 = 분해');
ok(/운동신경 말단/.test(stepK(3, 'botu').say) && /억제성 뉴런/.test(stepK(3, 'teta').say) && /글리신/.test(stepK(3, 'teta').say), '3판: 같은 분비 차단 · 다른 뉴런(운동신경 말단 vs 척수 억제성 뉴런)');
ok(/쿠라레/.test(stepK(3, 'sarin').bad[1].why), '3판: 사린을 수용체 차단으로 고르는 함정(12-13-bio-14)');
ok(/종류/.test(stepK(3, 'same').bad[1].why), '3판: 「SNARE 종류가 달라서」 함정(12-18-bio-16)');
{ const Cc = C.chart(3), f = sample(Cc.tl, noteOf(Cc, 'sarin').tn, noteOf(Cc, 'sarin').t1), b = sample(Cc.tl, noteOf(Cc, 'botu').tn, noteOf(Cc, 'botu').t1), t = sample(Cc.tl, noteOf(Cc, 'teta').t0, noteOf(Cc, 'teta').tn);
  ok(Math.max(...f) >= 70 && f[f.length - 1] < 10, '3판: 사린은 떨림 · 수축 뒤 마비'); ok(Math.max(...b) <= .01, '3판: 보툴리눔은 처음부터 힘이 없다'); ok(t[t.length - 1] >= 85, '3판: 파상풍은 굳은 채(강직)'); }

// 6) 핵심직관 카드
const used = STAGES.flatMap(s => s.cards);
ok(Object.keys(CARDS).length === 6 && used.length === 6 && used.every(k => CARDS[k]) && Object.keys(CARDS).every(k => used.includes(k)), `카드 ${Object.keys(CARDS).length}장 · 판마다 붙음`);
for (const [k, c] of Object.entries(CARDS)) {
  ok(len(c.cut) >= 20 && len(c.cut) <= 30 && c.cut.includes(','), `${k}: 지름길 ${len(c.cut)}자 · 대비형 — ${c.cut}`);
  ok(c.rows.length >= 2 && c.rows.length <= 4 && c.rows.every(r => r.length === c.head.length && r.every(x => x)), `${k}: 비교표 ${c.rows.length}줄`);
}
ok(CARDS.c1.rows.some(r => /재분극/.test(r[0]) && /K⁺/.test(r[2])) && !/펌프/.test(CARDS.c1.rows.map(r => r.join()).join()), 'c1: 재분극은 K⁺ 이 나감(펌프 아님)');

// 7) 글: 한자 없음 · 영어 약어는 처음 나올 때 괄호로 뜻
const all = strs({ STAGES, CARDS }).join('\n');
ok(!/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/.test(all), '한자를 쓰지 않음');
{ const stream = STAGES.flatMap(s => [s.n, s.lead, s.intro, s.words].concat(strs(s.lanes || []), s.steps.flatMap(p => [p.q, p.guide || ''].concat(strs(p.lanes || []), [p.say], strs(p.bad || {}))))).join('\n') + '\n' + strs(CARDS).join('\n');
  for (const a of D.ABBR) {
    const re = new RegExp(a + (a === 'ACh' ? '(?!E)' : '')), m = re.exec(stream); if (!m) { ok(false, a + ' 가 없음'); continue; }
    const i = m.index, before = stream.slice(Math.max(0, i - 40), i), after = stream.slice(i + a.length, i + a.length + 8);
    const inside = before.lastIndexOf('(') > before.lastIndexOf(')'), next = /^[^.,)\n]{0,6}\(/.test(after);
    ok(inside || next, `약어 ${a}: 처음 나올 때 뜻이 붙음 — …${before.slice(-14)}[${a}]${after}`);
  } }

// 8) 판정 · 되감기 · 귀띔 · 별
const P = (S, lane, off) => { C.toNote(S, off || 0); return C.press(S, lane === undefined ? C.cur(S).ok : lane); };
for (const s of STAGES) { const S = C.start(s.id); let g = 0; while (S.phase !== 'done' && g++ < 300) { if (C.cur(S)) P(S); else C.tick(S, 1e5); }
  ok(S.phase === 'done' && S.stars.n === 3 && S.res.length === s.steps.length && S.res.every(r => r.grade === 'perfect' || r.grade === 'guide') && S.tries === 0, `${s.id}판: 박에 딱 맞추면 별 셋 (${S.res.map(r => r.grade[0]).join('')})`); }
{ const S = C.start(1); C.tick(S, 1e5); const x = C.cur(S); ok(S.phase === 'wait' && S.t === x.tn, '연습: 첫 표에서 시계가 서서 기다린다');
  const r = C.press(S, 2); ok(!r.ok && r.guide && S.tries === 0 && S.phase === 'wait' && /휴지전위/.test(r.why), '연습: 기다리는 동안 틀려도 시도로 안 세고 이유를 말한다');
  const r0 = S.real; C.tick(S, 60000); ok(S.real === r0 && S.t === x.tn, '연습: 기다려 주는 동안은 시간 별에 세지 않는다');
  const h = C.press(S, 0); ok(h.ok && h.grade === 'guide' && S.i === 1 && S.phase === 'play', '연습: 바른 단추로 넘어간다'); }
{ const S = C.start(2), x = C.cur(S); C.tick(S, x.tn - S.t - T.early - 20); ok(C.press(S, 0).ignored === 'early' && S.i === 0, '너무 이르면 받지 않는다(벌 없음)');
  C.tick(S, 40); const r = C.press(S, 0); ok(r.ok && r.grade === 'ok' && S.res[0].dt < 0, '판정 창 안의 이른 누름은 받는다(괜찮아요)'); }
{ const g = off => { const S = C.start(2); return P(S, 0, off).grade; }; ok(g(0) === 'perfect' && g(-120) === 'perfect' && g(200) === 'good' && g(-300) === 'good' && g(500) === 'ok' && g(T.late - 5) === 'ok', `판정: 0 딱 · 200 좋아요 · 500 괜찮아요 · ${T.late - 5} 괜찮아요`); }
{ const S = C.start(2), x = C.cur(S); C.tick(S, x.tn + T.late + 30 - S.t); const e = C.take(S);
  ok(S.phase === 'fail' && S.miss === 1 && S.tries === 1 && e.some(q => q.t === 'miss'), '늦게까지 안 누르면 놓침');
  ok(C.press(S, 0).ignored === 'busy', '되감는 동안의 누름은 받지 않는다');
  C.tick(S, T.missHold + 50); ok(S.phase === 'play' && S.t < x.tn - T.early && S.t >= S.C.start && C.take(S).some(q => q.t === 'retry'), '놓친 뒤 그 칸 앞으로 되감는다');
  const r = P(S, 0); ok(r.ok && S.res[0].fails === 1, '되감은 뒤 다시 맞힌다'); }
{ const S = C.start(1); C.tick(S, 1e5); C.press(S, 0); C.tick(S, 1e5); C.press(S, 1); C.toNote(S); const x = C.cur(S); ok(x.k === 'thr' && S.phase === 'play', '셋째 표는 기다리지 않는다');
  const r = C.press(S, 1), ev = C.take(S); ok(!r.ok && S.wrong === 1 && S.phase === 'fail' && ev.some(q => q.t === 'wrong' && /역치에서는 Na⁺/.test(q.why)), '틀린 단추: 왜 틀렸는지 한 문장');
  C.tick(S, 700); ok(C.vAt(S, S.t) < MV.thr - 5, `틀린 꼴이 그려진다(K⁺ 을 열면 내려감: ${C.vAt(S, S.t).toFixed(0)} mV)`);
  C.tick(S, T.fail); ok(S.phase === 'play' && S.t < x.tn && S.t > S.C.notes[x.i - 1].tn, '틀린 뒤 앞 표는 건드리지 않고 그 칸 앞으로 되감는다');
  ok(near(C.vAt(S, S.t), C.at(S.C.tl, S.t, 0)), '되감으면 바른 그래프로 다시 그린다');
  P(S, 1); ok(S.hint === x.ok && S.helped[x.i] && C.take(S).some(q => q.t === 'hint'), '같은 표에서 두 번 막히면 바른 단추가 빛난다(귀띔)');
  C.tick(S, T.fail + 50); const h = P(S); ok(h.ok && S.res[S.res.length - 1].help && S.hint === -1, '귀띔으로 맞힌 것은 도움 받은 것');
  let g = 0; while (S.phase !== 'done' && g++ < 200) { if (C.cur(S)) P(S); else C.tick(S, 1e5); }
  ok(S.stars && !S.stars.tries && !S.stars.help && S.stars.n <= 1, `별: 다시 ${S.tries}번 · 귀띔 → ${S.stars.n}개`); }
{ const S = C.start(3); let first = true, g = 0; while (S.phase !== 'done' && g++ < 200) { if (C.cur(S)) { if (first) { C.toNote(S); C.press(S, (C.cur(S).ok + 1) % 3); C.tick(S, T.fail + 10); first = false; } P(S); } else C.tick(S, 1e5); }
  ok(S.stars.tries && S.stars.help && S.stars.time && S.tries === 1, '한 번 틀린 것은 별을 잃지 않는다');
  const L = C.start(3); C.tick(L, L.C.par + 1000); let k = 0; while (L.phase !== 'done' && k++ < 300) { if (C.cur(L)) { C.toNote(L); C.press(L, C.cur(L) ? C.cur(L).ok : 0); } else C.tick(L, 1e5); }
  ok(L.phase === 'done' && !L.stars.time, '제한 시간을 넘기면 시간 별이 없다'); }
{ const S = C.start(2), x = C.cur(S); C.tick(S, x.tn - 300 - S.t); C.press(S, x.ok); ok(S.i === 1 && near(C.vAt(S, x.tn), x.vn) && near(C.vAt(S, x.tn + 400), C.at(S.C.tl, x.tn + 400, 0)), '일찍 맞혀도 그래프는 박대로 이어진다');
  C.tick(S, 10); ok(S.phase === 'play', '다음 표로'); }
{ const S = C.start(5); while (C.cur(S)) P(S); ok(S.phase === 'play', '마지막 표 뒤에는 꼬리를 그린 뒤 끝난다'); C.tick(S, S.C.end - S.t + 5); ok(S.phase === 'done' && C.take(S).some(q => q.t === 'done'), '꼬리가 지나면 끝'); }
// 같은 입력이면 같은 결과(?fast=1&lv=2 검사가 기대는 것)
{ const run = () => { const S = C.start(2, { slow: true }); let i = 0, g = 0; while (S.phase !== 'done' && g++ < 300) { if (C.cur(S)) { if (i === 1) { C.tick(S, 1e4); } else if (i === 3) { C.toNote(S); C.press(S, (C.cur(S).ok + 2) % 3); C.tick(S, 5000); } C.toNote(S, (i * 37) % 300 - 150); C.press(S, C.cur(S).ok); i++; } else C.tick(S, 1e5); } return JSON.stringify([S.res, S.tries, S.miss, S.wrong, Math.round(S.real), S.stars]); };
  const a = run(), b = run(); ok(a === b && JSON.parse(a)[1] === 2, '같은 입력이면 같은 결과 ' + a.slice(0, 80)); }
// 그림용 점(카드의 작은 그래프)
{ const p = C.path([[1, -55, 'out'], [1, 30, 'io']], -70, 100, 50, -100, 72, 10); ok(p.length === 11 && p[0][0] === 0 && p[10][0] === 100 && p[10][1] < p[0][1], '작은 그래프 점'); }

console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
