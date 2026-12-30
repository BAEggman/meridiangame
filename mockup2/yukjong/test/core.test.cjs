// 규칙 · 자료 검사: node test/core.test.cjs
// 숫자는 모두 여기서 다시 셈해 맞대 본다: 배우자를 짝지은 core 의 값 = 교과서 공식의 값 = 자료(카드 · 덤 문제)에 적은 값.
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/art.js'), 'utf8') + '\nglobalThis.ART = ART;', { filename: 'art.js' });
const D = globalThis.DATA, C = globalThis.CORE, A = globalThis.ART, { EPI, EPI_ORDER, SEX, STAGES, CARDS, CROSS } = D;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;
const P_ = (kind, truth, cross) => Object.fromEntries(C.dist(kind, truth, cross).map(x => [x.k, x.p]));
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

// 1) 한 유전자: 검정교배 · 자가수분
{ const t = P_('mono', 'Aa', 'test1'), s = P_('mono', 'Aa', 'self1'), u = P_('mono', 'AA', 'test1'), v = P_('mono', 'AA', 'self1');
  ok(near(t.A, .5) && near(t.a, .5), 'Aa × aa → 1 : 1'); ok(near(s.A, .75) && near(s.a, .25), 'Aa 자가수분 → 3 : 1'); ok(u.A === 1 && u.a === 0 && v.A === 1 && v.a === 0, 'AA 는 검정교배 · 자가수분 모두 우성뿐');
  ok(near(.5 ** 8, 1 / 256) && near(.75 ** 8, .1001, 1e-4), '카드 1: Aa 인데 8 마리가 모두 우성일 확률 검정 1/256 · 자가 약 0.10'); }

// 2) 두 유전자의 배우자: 상인 · 상반 · 독립. 검정교배 자손 = F₁ 배우자 그대로
for (const r of [.1, .14, .2, .3]) {
  const c = C.gam2('cis', r), t = C.gam2('trans', r);
  ok(near(c.AB, (1 - r) / 2) && near(c.ab, (1 - r) / 2) && near(c.Ab, r / 2) && near(c.aB, r / 2) && near(sum(c), 1), `상인 r=${r}: 부모형 (1−r)/2 · 재조합형 r/2`);
  ok(near(t.Ab, (1 - r) / 2) && near(t.aB, (1 - r) / 2) && near(t.AB, r / 2) && near(t.ab, r / 2), `상반 r=${r}: AB · ab 가 재조합형 r/2`);
  for (const arr of ['cis', 'trans']) { const g = C.gam2(arr, r), d = P_('two', { arr, r }, 'test2'); ok(['AB', 'Ab', 'aB', 'ab'].every(k => near(d[k], g[k])), `검정교배 자손 = 배우자 (${arr} ${r})`); }
  ok(near(C.aabbOf('trans', r), (r / 2) ** 2) && near(C.aabbOf('cis', r), ((1 - r) / 2) ** 2), `자가교배 aabb = (ab)² (r=${r})`);
  ok(near(P_('two', { arr: 'trans', r }, 'self2').ab, (r / 2) ** 2) && near(P_('two', { arr: 'cis', r }, 'self2').ab, ((1 - r) / 2) ** 2), `짝지어 센 F₂ 의 aabb 도 같다 (r=${r})`);
}
{ const g = C.gam2('ind', .2); ok(['AB', 'Ab', 'aB', 'ab'].every(k => near(g[k], .25)), '독립: 배우자 넷이 1/4'); ok(near(C.aabbOf('ind', 0), 1 / 16), '독립 aabb = 1/16');
  const s = P_('two', { arr: 'ind', r: .5 }, 'self2'); ok(near(s.AB, 9 / 16) && near(s.Ab, 3 / 16) && near(s.aB, 3 / 16) && near(s.ab, 1 / 16), '독립 F₂ = 9 : 3 : 3 : 1'); }
// 오답 문항 그대로: 12-16-bio-17 · 12-19-bio-16 · 12-15-bio-16
ok(near(P_('two', { arr: 'trans', r: .2 }, 'test2').ab, .1) && near(P_('two', { arr: 'cis', r: .2 }, 'test2').ab, .4), '12-16-bio-17: 20 cM 상반 F₁ 검정교배 ab = 10 % (상인이면 40 %)');
ok(near(C.aabbOf('trans', .2), .01) && near(C.aabbOf('cis', .2), .16) && C.pc(C.aabbOf('trans', .2)) === '1 %' && C.pc(C.aabbOf('cis', .2)) === '16 %' && C.pc(1 / 16) === '6.25 %', '12-19-bio-16: 상반 20 cM 자가교배 aabb = 1 % · 상인 16 % · 독립 6.25 %');
{ const P = { def: STAGES[2].puzzles[0], truth: { arr: 'trans', r: .14 }, res: { test2: { N: 100, cls: C.classes('map', 'test2'), counts: [8, 42, 44, 6] } }, order: ['test2'], phase: 'main', tried: [] };
  const m = C.measure(P), a = C.ask(P); ok(m.R === 14 && m.rec.join() === 'AB,ab', '12-15-bio-16: Ab 42 · aB 44 · AB 8 · ab 6 → 재조합형 AB · ab → 14 cM');
  ok(a.list.find(x => x[0] === 'R')[1] === '14 cM' && a.list.find(x => x[0] === 'rest')[1] === '86 cM' && a.list.length === 4, '고를 것: 14 cM(맞음) · 86 cM(다수 무리를 재조합으로 셈) …'); }

// 3) 두 유전자 상호작용: 16칸 · 검정교배 4칸 · 덤 문제의 답
const multiset = s => s.split(' : ').map(Number).sort((a, b) => b - a).join(',');
for (const t of EPI_ORDER) {
  const e = EPI[t], f2 = C.dist('epi', t, 'self2'), tc = C.dist('epi', t, 'test2');
  const k16 = f2.map(x => x.p * 16), k4 = tc.map(x => x.p * 4);
  ok(k16.every(x => near(x, Math.round(x))) && near(k16.reduce((a, b) => a + b), 16), `${e.ratio}: F₂ 가 16칸으로 나뉜다`);
  ok(k16.filter(x => x > .5).map(Math.round).sort((a, b) => b - a).join(',') === multiset(e.ratio), `${e.ratio} ${e.n}: 이름표와 16칸 셈이 같다 (${k16})`);
  ok(k4.every(x => near(x, Math.round(x))), `${e.ratio}: 검정교배가 4칸으로 나뉜다`);
  const [p1, p2] = e.pg, f1 = C.mate(C.gamG(p1), C.gamG(p2)); ok(Object.keys(f1).length === 1 && f1.AaBb === 1, `${e.ratio}: 순계 ${p1} × ${p2} → F₁ 은 모두 AaBb`);
  for (const p of e.pg) { const self = C.mate(C.gamG(p), C.gamG(p)), ph = C.PHEN.epi(t); ok(new Set(Object.keys(self).map(ph)).size === 1, `${e.ratio}: ${p} 는 순계(자가수분해도 같은 색)`); }
  const fo = e.follow; ok(fo.opts.includes(fo.ans) && new Set(fo.opts).size === fo.opts.length, `${e.ratio}: 덤 문제의 답이 고를 것에 있다`);
  if (fo.kind === 'tc') ok(C.tcRatio(t, fo.order) === fo.ans, `${e.ratio}: 검정교배 ${fo.order.join(':')} = ${C.tcRatio(t, fo.order)} (자료 ${fo.ans})`);
  else ok(C.frac(C.pureShare(t)) === fo.ans, `${e.ratio}: 흰 가운데 흰만 내는 것 = ${C.frac(C.pureShare(t))} (자료 ${fo.ans})`);
}
ok(C.tcRatio('dup', ['pur', 'wht']) === '3 : 1', '12-15-bio-18: 15 : 1 의 검정교배 = 3 : 1');
ok(C.tcRatio('sup', ['pur', 'wht']) === '1 : 3' && C.tcRatio('comp', ['pur', 'wht']) === '1 : 3', '12-18-bio-06: 13 : 3 의 검정교배 유색 : 흰 = 1 : 3 (9 : 7 도 1 : 3)');
ok(C.frac(C.pureShare('dom')) === '1/3', '12-16-bio-20: 12 : 3 : 1 의 흰 가운데 흰만 내는 것 = 4/12 = 1/3');
ok(C.tcRatio('dom', ['wht', 'pur', 'pnk']) === '2 : 1 : 1' && C.tcRatio('rec', ['pur', 'pnk', 'wht']) === '1 : 1 : 2' && C.tcRatio('cum', ['pur', 'pnk', 'wht']) === '1 : 2 : 1', '12 : 3 : 1 → 2 : 1 : 1 · 9 : 3 : 4 → 1 : 1 : 2 · 9 : 6 : 1 → 1 : 2 : 1');
// 13 : 3 과 9 : 7 은 검정교배로 못 가르고 F₂ 와 F₁ 의 색으로 가른다
{ const a = C.dist('epi', 'sup', 'test2').map(x => x.p).join(), b = C.dist('epi', 'comp', 'test2').map(x => x.p).join(); ok(a === b && C.PHEN.epi('sup')('AaBb') === 'wht' && C.PHEN.epi('comp')('AaBb') === 'pur', '13 : 3 과 9 : 7: 검정교배는 같고 F₁ 색이 다르다(억제 흰 · 보족 보라)'); }

// 4) 구름쥐: 반성 · 종성 · 미토콘드리아
{ const k = (m, d, mo) => C.kids(m, d, mo);
  const si = k('si', ['B', 'b'], ['B', 'b']); ok(near(si.m1 / (si.m1 + si.m0), 3 / 4) && near(si.f1 / (si.f1 + si.f0), 1 / 4) && near(si.m1 + si.f1, 1 / 2), '12-19-bio-17: 종성 Bb × Bb → 아들 3/4 · 딸 1/4 · 자식 전체 1/2');
  const xr = k('xr', ['A', 'Y'], ['a', 'a']); ok(xr.m1 === .5 && xr.f1 === 0 && xr.f0 === .5, 'X 열성: 은빛 어머니 × 보통 아버지 → 아들 모두 은빛 · 딸 모두 보통(보인자)');
  const xd = k('xd', ['A', 'Y'], ['a', 'a']); ok(xd.f1 === .5 && xd.m1 === 0, 'X 우성: 은빛 아버지의 딸은 모두 은빛 · 아들은 보통');
  ok(C.pat('si', 'ma') === 'sons', '12-13-bio-ev-06: 종성은 아버지 → 아들로 넘어간다(X 연관이면 안 넘어간다)'); ok(C.pat('xr', 'ma') === 'none' && C.pat('xd', 'ma') === 'daughters', 'X 연관이면 은빛 아버지의 아들은 보통');
  ok(C.pat('mt', 'ma') === 'none' && C.pat('mt', 'fe') === 'all', '12-18-bio-10: 미토콘드리아 — 아버지 쪽 0 · 어머니 쪽 자식 모두');
  ok(C.pat('ad', 'ma') === 'all' && C.pat('ar', 'ma') === 'none' && C.pat('ar', 'fe') === 'none', '상염색체 우성 · 열성(순계끼리)');
  for (const m of ['xr', 'xd', 'si', 'mt']) { const f = SEX[m].follow; ok(f.opts.includes(f.ans) && C.frac(C.followP(m)) === f.ans, `${SEX[m].n} 덤 문제: 셈 ${C.frac(C.followP(m))} = 자료 ${f.ans}`); }
  for (const m in SEX) for (const c of ['ma', 'fe']) { const o = C.kids(m, ...C.parents(m, c)); ok(near(o.m1 + o.m0, .5) && near(o.f1 + o.f0, .5), `${m} ${c}: 아들 : 딸 = 1 : 1`); } }

// 5) 핵심직관 카드: 지름길 20 ~ 30자 · 비교표 2 ~ 4줄 · 표의 칸 = 셈
for (const c of CARDS) { ok(c.short.length >= 20 && c.short.length <= 30, `카드 ${c.id}: 지름길 ${c.short.length}자 「${c.short}」`); ok(c.rows.length >= 2 && c.rows.length <= 4 && c.rows.every(r => r.length === c.head.length), `카드 ${c.id}: 비교표 ${c.rows.length}줄`); ok(STAGES.some(s => s.card === c.id), `카드 ${c.id}: 그 판이 있다`); }
{ const c3 = CARDS.find(c => c.id === 3), r = .2; ok(c3.rows[2][1] === C.pc(C.aabbOf('cis', r)) && c3.rows[2][2] === C.pc(C.aabbOf('trans', r)) && c3.rows[2][3] === C.pc(C.aabbOf('ind', r)), '카드 3: r = 0.2 의 aabb 16 % · 1 % · 6.25 %');
  const g = C.gam2('cis', r), h = C.gam2('trans', r); ok(near(g.ab, (1 - r) / 2) && near(h.ab, r / 2), '카드 3: ab 배우자 (1 − r)/2 · r/2'); }
{ const c4 = CARDS.find(c => c.id === 4); ok(c4.rows[0][2] === C.tcRatio('dup', ['pur', 'wht']) && c4.rows[1][2].endsWith(C.tcRatio('sup', ['pur', 'wht'])) && c4.rows[2][2].endsWith(C.tcRatio('comp', ['pur', 'wht'])) && c4.rows[3][2].endsWith(C.tcRatio('dom', ['wht', 'pur', 'pnk'])), '카드 4: 검정교배 칸 = 셈');
  ok(c4.rows.every((r, i) => r[0].startsWith(EPI[['dup', 'sup', 'comp', 'dom'][i]].ratio)), '카드 4: F₂ 칸 = 이름표'); }
{ const c5 = CARDS.find(c => c.id === 5), say = { none: '모두 정상', sons: '아들만 형질', daughters: '딸만 형질', all: '모두 형질' };
  c5.rowKeys.forEach((m, i) => ok(c5.rows[i][1] === say[C.pat(m, 'ma')] && c5.rows[i][2] === say[C.pat(m, 'fe')], `카드 5: ${SEX[m].n} 줄 = 셈 (${say[C.pat(m, 'ma')]} · ${say[C.pat(m, 'fe')]})`)); }

// 6) 표본: 같은 씨 → 같은 수 · 더 키워도 앞의 수는 그대로 · 많이 뽑으면 확률에 다가간다
{ const pr = C.dist('two', { arr: 'trans', r: .14 }, 'test2'), a = C.draw(pr, 50, 9), b = C.draw(pr, 50, 9); ok(a.join() === b.join(), '같은 씨면 같은 수');
  const S = C.newStage(2, 3), S2 = C.newStage(2, 3); C.cross(S, 'test2'); C.cross(S2, 'test2'); const first = S.P[0].res.test2.counts.slice(); C.more(S, 'test2');
  ok(S.P.map(p => JSON.stringify(p.truth)).join() === S2.P.map(p => JSON.stringify(p.truth)).join() && S2.P[0].res.test2.counts.join() === first.join(), '같은 판 · 같은 회차면 답과 수가 같다');
  const many = C.draw(pr, 200000, 4); ok(many.every((c, i) => Math.abs(c / 200000 - pr[i].p) < .005), '많이 뽑으면 확률에 다가간다 ' + many);
  const zero = C.draw(C.dist('mono', 'AA', 'test1'), 500, 7); ok(zero[1] === 0, '확률 0 인 무리는 나오지 않는다');
  // 더 키운 수 = 같은 줄을 이어 뽑은 수
  const p = S.P[0], seed = C.hash(p.seed, p.def.crosses.indexOf('test2') + 11), big = C.draw(C.dist('two', p.truth, 'test2'), p.res.test2.N, seed); ok(big.join() === p.res.test2.counts.join() && p.res.test2.N === p.def.first + p.def.more, '더 키우기: 같은 씨로 더 뽑은 것'); }

// 7) 판을 끝까지: 회차 40 개마다, 가려 주는 교배를 하고 끝까지 키우면 표본이 참 답을 가리킨다(작은 표본의 흔들림이 더 키워서 풀린다)
const ll = (pr, counts) => counts.reduce((a, c, i) => a + (c ? (pr[i].p > 0 ? c * Math.log(pr[i].p) : -Infinity) : 0), 0);
const DECIDE = { mono: ['test1'], two: ['test2'], map: null, epi: ['self2'], sex: ['ma', 'fe'] };
let checked = 0;
for (const st of STAGES) for (let run = 0; run < 40; run++) {
  const S = C.newStage(st.id, run);
  ok(S.P.length >= 2 && S.P.length <= 3, `${st.id}판: 수수께끼 ${S.P.length}`);
  for (const P of S.P) {
    const d = P.def, a0 = C.ask(P);
    ok(d.pool.some(x => JSON.stringify(x) === JSON.stringify(P.truth)), `${st.id}판: 답이 pool 에서`);
    ok(d.par === 0 ? a0.ready : !a0.ready, `${st.id}판: 교배 전에 고를 수 ${d.par === 0 ? '있다' : '없다'}`);
    const use = (DECIDE[d.kind] || d.crosses).filter(c => d.crosses.includes(c)) ;
    for (const c of use) { ok(C.cross(S, c), `${st.id}판: ${c} 교배`); while (C.more(S, c)); }
    // 표본이 가리키는 답
    const a = C.ask(P), ids = a.list.map(x => x[0]);
    if (d.kind === 'mono') { const r = P.res.test1; ok((r.counts[1] > 0) === (P.truth === 'Aa'), `${st.id}판 ${run}: 끝까지 키우면 AA · Aa 가 가려진다 (${r.counts})`); if (run === 0 && P.n === 0) ok(C.draw(C.dist('mono', P.truth, 'test1'), d.first, C.hash(P.seed, 11))[1] > 0, '연습판 첫 수수께끼: 처음 8 그루에 어두운 것이 있다(화살표가 Aa 로 간다)'); }
    else if (d.kind === 'two') { const r = P.res.test2, at = k => r.counts[['AB', 'Ab', 'aB', 'ab'].indexOf(k)], f = (at('Ab') + at('aB')) / r.N;
      const seen = Math.abs(f - .5) < .14 ? 'ind' : f < .5 ? 'cis' : 'trans'; ok(seen === P.truth.arr, `${st.id}판 ${run}: 끝까지 키운 검정교배가 ${P.truth.arr} 를 가리킨다 (${r.counts})`); }
    else if (d.kind === 'map' && d.ask === 'dist') { const m = C.measure(P), vals = a.list.map(x => x[1]); ok(new Set(vals).size === 4 && ids.includes('R'), `${st.id}판 ${run}: 거리 고를 것 넷이 다르다 ${vals}`); ok(Math.abs(m.R - P.truth.r * 100) < 8, `${st.id}판 ${run}: 잰 거리 ${m.R} ≈ 진짜 ${P.truth.r * 100}`);
      // 처음 50 그루일 때도 고를 것이 서로 달라야 한다
      const R0 = C.draw(C.dist('map', P.truth, 'test2'), d.first, C.hash(P.seed, 11)), tmp = { def: d, truth: P.truth, res: { test2: { N: d.first, cls: C.classes('map', 'test2'), counts: R0 } }, order: ['test2'], phase: 'main', tried: [] }; ok(new Set(C.ask(tmp).list.map(x => x[1])).size === 4, `${st.id}판 ${run}: 처음 표본에서도 고를 것 넷이 다르다`); }
    else if (d.kind === 'map' && d.ask === 'aabb') { ok(new Set(a.list.map(x => x[1])).size === 5, `${st.id}판 ${run}: aabb 고를 것 다섯이 다르다 ${a.list.map(x => x[1])}`); ok(near(C.AABB(P.truth.r)[a.ans], C.aabbOf(P.truth.arr, P.truth.r)), `${st.id}판: 답 = 짝지어 센 aabb`); }
    else if (d.kind === 'map') { const r = P.res.self2, l = arr => ll(C.dist('map', { arr, r: P.truth.r }, 'self2'), r.counts); ok((l('cis') > l('trans') ? 'cis' : 'trans') === P.truth.arr, `${st.id}판 ${run}: aabb 비율이 ${P.truth.arr} 를 가리킨다 (${r.counts})`); }
    else if (d.kind === 'epi') { const r = P.res.self2, best = EPI_ORDER.map(t => [t, ll(C.dist('epi', t, 'self2'), r.counts)]).sort((x, y) => y[1] - x[1])[0][0]; ok(best === P.truth, `${st.id}판 ${run}: F₂ 가 ${P.truth} 를 가리킨다 (${r.counts} → ${best})`); }
    else { const seen = c => { const r = P.res[c], at = k => r.counts[r.cls.findIndex(x => x.k === k)], m = at('m1') > 0, f = at('f1') > 0; return m && f ? 'all' : m ? 'sons' : f ? 'daughters' : 'none'; };
      ok(['ma', 'fe'].every(c => seen(c) === C.pat(P.truth, c)), `${st.id}판 ${run}: 아들 · 딸 무리가 ${P.truth} 의 꼴`);
      const fits = d.opts.filter(m => ['ma', 'fe'].every(c => C.pat(m, c) === seen(c))); ok(fits.length === 1 && fits[0] === P.truth, `${st.id}판 ${run}: 두 교배로 하나만 남는다 (${fits})`);
      const one = d.opts.filter(m => C.pat(m, 'ma') === C.pat(P.truth, 'ma') && (d.par > 1 || true)); if (d.par === 1) ok(one.length === 1, `${st.id}판 ${run}: 목표 계절 1 — 은빛 ♂ × 보통 ♀ 하나로 가려진다 (${one})`); }
    // 틀린 것마다 왜 틀렸는지 한 문장 · 귀띔 · 풀이 · 그림
    for (const id of ids.filter(x => x !== a.ans)) { const w = C.why(P, id); ok(typeof w === 'string' && w.length > 12 && !/undefined|NaN|null/.test(w), `${st.id}판 ${run}: 「${id}」 의 까닭 ${w}`); }
    ok(!/undefined|NaN/.test(C.hint(P)) && C.hint(P).length > 10, `${st.id}판: 귀띔`);
    const k = C.key(P, 'main'); ok(/^yj:/.test(k[0]) && k[1] && !/undefined/.test(k[1]), '통계 열쇠 ' + k);
    const w0 = S.wrong, wrongId = ids.find(x => x !== a.ans), r0 = C.answer(S, wrongId); ok(r0 && !r0.ok && S.wrong === w0 + 1 && P.phase === 'main', `${st.id}판: 틀린 답은 수를 올리고 그 자리에 머문다`);
    ok(C.answer(S, wrongId) === null, `${st.id}판: 같은 틀린 답은 다시 안 받는다`);
    const r1 = C.answer(S, a.ans); ok(r1 && r1.ok, `${st.id}판: 참 답`);
    if (P.phase === 'follow') { const f = C.ask(P); ok(f.follow && f.list.length >= 3, `${st.id}판: 덤 문제`); for (const id of f.list.map(x => x[0]).filter(x => x !== f.ans)) { const w = C.why(P, id); ok(typeof w === 'string' && w.length > 12 && !/undefined|NaN/.test(w), `${st.id}판 덤 「${id}」 의 까닭 ${w}`); } ok(!/undefined|NaN/.test(C.hint(P)), '덤 귀띔'); ok(C.answer(S, f.ans).ok && P.phase === 'done', `${st.id}판: 덤 문제를 맞힌다`); }
    ok(P.phase === 'done', `${st.id}판: 수수께끼가 끝난다`);
    const s = C.solve(P); ok(s.h && s.t.length && !/undefined|NaN/.test(s.h + s.t.join()), `${st.id}판 풀이: ${s.h}`);
    const figs = A.solve(P); ok(figs.length >= 1 && figs.every(([cap, svg]) => cap && svg.startsWith('<svg') && !/undefined|NaN/.test(svg)), `${st.id}판 ${run}: 풀이 그림 ${figs.length}`);
    if (d.kind === 'map' && d.intro) ok(!/undefined|NaN/.test(d.intro(P.truth.arr, P.truth.r)), '소개 글');
    ok(C.advance(S), '다음 수수께끼'); checked++;
  }
  ok(S.over && S.wrong === S.P.length, `${st.id}판 ${run}: 판이 끝난다`);
  const stars = C.stars(S); ok(!stars[0] && stars[1], '틀리면 첫 별이 꺼진다 · 도움 없음은 켜진 채');
  if (st.id !== 3) ok(stars[2] === (S.gens <= S.par), '계절 별');
}
ok(checked === 40 * STAGES.reduce((a, s) => a + s.puzzles.length, 0), `수수께끼 ${checked}개를 끝까지 풀었다`);
// 목표 계절 안에 끝내는 길이 있다: 판마다 par 의 교배만 하고 틀리지 않으면 별 셋
for (const st of STAGES) { const S = C.newStage(st.id, 0); for (const P of S.P) { const d = P.def, need = d.kind === 'sex' ? (d.par === 1 ? ['ma'] : ['ma', 'fe']) : d.par ? [d.crosses[0]] : []; need.forEach(c => C.cross(S, c)); const a = C.ask(P); C.answer(S, a.ans); if (P.phase === 'follow') C.answer(S, C.ask(P).ans); C.advance(S); }
  ok(C.stars(S).every(Boolean), `${st.id}판: 목표 계절(${S.par}) 안에 틀리지 않으면 별 셋`); }
{ const S = C.newStage(1, 0); S.help = true; ok(!C.stars(S)[1], '귀띔 · 도감을 쓰면 둘째 별이 꺼진다'); }

// 8) 자료의 짜임
ok(STAGES.length === 5 && STAGES.every((s, i) => s.id === i + 1), '판 다섯');
ok(STAGES[0].guide && STAGES.slice(1).every(s => !s.guide), '첫 판만 따라 하는 연습판');
for (const s of STAGES) for (const p of s.puzzles) { ok(p.crosses.every(c => CROSS[c]) && p.par <= p.crosses.length && p.first > 0 && p.more > 0 && p.max >= 1, `${s.id}판: 교배 · 계절 · 자손 수`); if (p.kind === 'sex') ok(p.pool.every(t => p.opts.includes(t)) && p.opts.every(t => SEX[t]), `${s.id}판: 고를 것에 답이 있다`); if (p.kind === 'epi') ok(p.pool.every(t => EPI[t]), '상호작용 이름'); }
ok(new Set(CARDS.map(c => c.id)).size === CARDS.length, '카드 번호');
console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
