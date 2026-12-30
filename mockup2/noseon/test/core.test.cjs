// 규칙과 자료 검사: node test/core.test.cjs
// 화면에 나오는 숫자(ATP · NADH · CO₂ 장부, 속도 비, 축적 방향)를 모두 계산으로 다시 낸다.
const fs = require('fs'), path = require('path'), vm = require('vm');      // 저장소가 ES 모듈이라 require 대신 그대로 읽어 돌린다(sinho 와 같다)
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const DATA = globalThis.DATA, CORE = globalThis.CORE, { MAPS, STAGES, RATE } = DATA;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
const nums = s => (String(s).replace(/<[^>]+>/g, '').match(/[−-]?\d+(\.\d+)?/g) || []).map(x => +x.replace('−', '-'));

// 1) 자료: 노선마다 역 · 구간 · 전원이 서로 맞는다
for (const id in MAPS) {
  const M = DATA.map(id);
  for (const e in M.e) { const E = M.e[e]; E.in.concat(E.out).forEach(m => ok(M.m[m], `${id}: ${e} 의 대사물 ${m} 가 없음`)); if (!E.auto) { ok(Array.isArray(E.at) && E.at[0] > 0 && E.at[0] < 1000 && E.at[1] > 0 && E.at[1] < M.h, `${id}: ${e} 자리`); ok(E.say && E.n, `${id}: ${e} 이름 · 설명`); } }
  for (const p in M.p || {}) M.p[p].to.forEach(e => ok(M.e[e] && !M.e[e].auto, `${id}: 전원 ${p} → ${e}`));
  M.ln.forEach(([m, pts]) => { ok(M.m[m], `${id}: 구간 ${m}`); ok(pts.length >= 2 && pts.every(([x, y]) => x >= 0 && x <= 1000 && y >= 0 && y <= M.h), `${id}: 구간 ${m} 의 점`); });
  Object.keys(M.m).forEach(m => ok(M.ln.some(l => l[0] === m) || Object.values(M.alt || {}).some(a => a.some(l => l[0] === m)), `${id}: ${m} 를 그리는 구간이 없음`));
  const st = CORE.stations(M); for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) { const a = M.e[st[i]].at, b = M.e[st[j]].at; ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 120, `${id}: 역 ${st[i]} · ${st[j]} 가 너무 가깝다`); }
}
// 2) 해당: 투자 −2 · PGK +2 · 피루브산 키네이스 +2 · NADH +2 · 순 +2. 알돌레이스 뒤로 3탄당 2
{ const L = CORE.ledger('gly');
  ok(L.n.g6p === 1 && L.n.fbp === 1 && L.n.g3p === 2 && L.n.bpg === 2 && L.n.pyr === 2, '해당: 알돌레이스 앞 1 · 뒤 2 ' + JSON.stringify(L.n));
  ok(L.inv === -2 && L.by.hk.tk.atp * L.by.hk.n === -1 && L.by.pfk.tk.atp * L.by.pfk.n === -1, '투자 −2 (헥소키네이스 −1 · PFK-1 −1)');
  ok(L.by.pgk.tk.atp * L.by.pgk.n === 2 && L.by.pk.tk.atp * L.by.pk.n === 2 && L.gain === 4, '회수 +4 (PGK +2 · 피루브산 키네이스 +2)');
  ok(L.net === 2 && L.tot.nadh === 2 && L.tot.co2 === 0, '순 ATP +2 · NADH +2 · CO₂ 0');
  const g4 = DATA.round('g4'); g4.ch.forEach((c, i) => { const hit = (c.v.inv === undefined || c.v.inv === L.inv) && (c.v.gain === undefined || c.v.gain === L.gain) && c.v.net === L.net; ok(i === g4.ans ? hit : !hit, `g4 보기 ${i + 1}: ${c.t}`); });
  ok(nums(g4.ch[g4.ans].t).slice(0, 3).join() === '4,2,2', 'g4 정답 글의 숫자 4 · 2 · 2');
  const one = CORE.ledger({ ...MAPS.gly, e: Object.fromEntries(Object.entries(MAPS.gly.e).filter(([k]) => k !== 'tpi')) });
  ok(one.gain === 2 && one.net === 0, '3탄당을 하나로 세면(×2 를 잊으면) 회수 +2 · 순 0 — g4 의 둘째 보기'); }
// 3) PGK 를 건너뛰는 두 길(2,3-BPG 우회로 · 비소산염): 순 0, NADH 는 그대로
{ const sk = CORE.ledger('gly', { skip: { pgk: 1 } }); ok(sk.net === 0 && sk.tot.nadh === 2, 'PGK 몫을 빼면 순 0 · NADH 2');
  const a4 = DATA.round('a4'); a4.ch.forEach((c, i) => { const v = CORE.ledger('gly', { skip: c.v.skip }).net; ok(v === nums(c.t)[0], `a4 보기 ${i + 1}: 글 ${nums(c.t)[0]} = 계산 ${v}`); ok((i === a4.ans) === (v === sk.net), `a4 보기 ${i + 1} 의 정오`); });
  const a5 = DATA.round('a5'); ok(a5.ch.filter(c => c.v.at === 'gly').length === 1 && a5.ch[a5.ans].v.at === 'gly', 'a5: 해당을 막는 독은 하나 · 그것이 답'); }
// 4) TCA: 아세틸-CoA 1분자 3 NADH · 1 FADH₂ · 1 GTP · 2 CO₂ = 10 ATP · 피루브산 1분자 4 · 1 · 1 · 3 = 12.5 · 포도당(두 바퀴) 6 · 2 · 2 · 4 = 20
{ const A = CORE.ledger('tca', { from: 'acoa' }).tot, P = CORE.ledger('tca', { from: 'pyr' }).tot, two = { nadh: A.nadh * 2, fadh: A.fadh * 2, gtp: A.gtp * 2, co2: A.co2 * 2, atp: 0 };
  ok(A.nadh === 3 && A.fadh === 1 && A.gtp === 1 && A.co2 === 2 && CORE.atpOf(A) === 10, 'TCA 한 바퀴: 3 · 1 · 1 · 2 · 10 ATP');
  ok(P.nadh === 4 && P.fadh === 1 && P.gtp === 1 && P.co2 === 3 && CORE.atpOf(P) === 12.5, '피루브산 1분자: 4 · 1 · 1 · 3 · 12.5 ATP');
  ok(two.nadh === 6 && two.fadh === 2 && two.gtp === 2 && two.co2 === 4 && CORE.atpOf(two) === 20, '포도당 1분자의 TCA 두 바퀴: 6 · 2 · 2 · 4 · 20 ATP');
  const per = { acoa: A, pyr: P, glc: two }, a2 = DATA.round('a2');
  a2.ch.forEach((c, i) => { const want = c.v.per ? per[c.v.per] : c.v, got = nums(c.t); ok(got.join() === [want.nadh, want.fadh, want.gtp, want.co2].join(), `a2 보기 ${i + 1} 의 숫자 ${got} = ${[want.nadh, want.fadh, want.gtp, want.co2]}`); ok((i === a2.ans) === (got.join() === [A.nadh, A.fadh, A.gtp, A.co2].join()), `a2 보기 ${i + 1} 의 정오`); });
  const card = DATA.round('a2').card.t; ok(+card[0][2] === CORE.atpOf(A) && +card[1][2] === CORE.atpOf(P) && +card[2][2] === CORE.atpOf(two), 'a2 카드의 ATP 10 · 12.5 · 20');
  const tk = DATA.round('a1'); ok(tk.ans.slice().sort().join() === CORE.cands(tk).filter(e => CORE.tkFits(tk, e)).sort().join(), 'a1: NADH 를 내는 역 = 답 셋'); }
// 5) 포도당 1분자: CO₂ 6(탄소 6) · 글리세롤-3-인산 셔틀 30 · 말산-아스파르트산 32 · 옛 관행 36 ~ 38
{ const g = CORE.glucose(); ok(g.co2 === 6 && g.pyr === 2, '포도당 1분자 → CO₂ 6 · 피루브산 2');
  ok(g.atp === 30 && CORE.glucose({ shuttle: 'cytoMA' }).atp === 32, `30 ATP (셔틀 1.5) · 32 ATP (셔틀 2.5): ${g.atp}`);
  ok(CORE.glucose({ old: 1 }).atp === 38 && 2 + 2 + 8 * 3 + 2 * 2 + 2 * 2 === 36, '옛 관행 38 (말산-아스파르트산) · 36 (글리세롤-3-인산)');
  ok(g.mito.nadh === 8 && g.mito.fadh === 2 && g.mito.gtp === 2 && g.cytoNadh === 2, '미토콘드리아 NADH 8 · FADH₂ 2 · GTP 2 · 세포질 NADH 2');
  const rows = g.rows.map(r => r[1]), sum = t => rows.reduce((a, r) => a + (r[t] || 0), 0); ok(sum('nadh') === 10 && sum('fadh') === 2 && sum('gtp') === 2 && sum('co2') === 6 && sum('atp') === 2, '장부 표의 합: NADH 10 · FADH₂ 2 · GTP 2 · CO₂ 6 · ATP 2');
  const a3 = DATA.round('a3'), val = c => c.v.per === 'pyr' ? CORE.atpOf(CORE.ledger('tca', { from: 'pyr' }).tot) : c.v.old ? CORE.glucose({ old: 1 }).atp : CORE.glucose({ shuttle: c.v.shuttle }).atp;
  a3.ch.forEach((c, i) => { ok(val(c) === nums(c.t)[0], `a3 보기 ${i + 1}: 글 ${nums(c.t)[0]} = 계산 ${val(c)}`); ok((i === a3.ans) === (val(c) === g.atp), `a3 보기 ${i + 1} 의 정오`); });
  const c3 = DATA.round('a3').card.t; ok(nums(c3[0][2])[0] === 30 && nums(c3[1][2])[0] === 32 && nums(c3[2][2]).join() === '36,38', 'a3 카드 30 · 32 · 36 ~ 38'); }
// 6) 고르는 역이 표와 맞는다(해당 판)
for (const id of ['g1', 'g2', 'g3']) { const r = DATA.round(id); ok(r.ans.slice().sort().join() === CORE.cands(r).filter(e => CORE.tkFits(r, e)).sort().join(), `${id}: 답 = 표가 맞는 역`); }
// 7) 막힌 역 찾기: 검사표에 맞는 닫힘은 답 하나뿐이다. 답으로 닫으면 앞이 쌓이고 뒤가 빈다
for (const s of STAGES) for (const r of s.rounds.filter(r => r.mk)) {
  const fit = CORE.cands(r).filter(c => !CORE.misfit(r, [c]).length);
  ok(fit.join() === r.ans.join(), `${r.id}: 검사표에 맞는 닫힘 ${fit} (답 ${r.ans})`);
  ok(CORE.cands(r).filter(c => !r.ans.includes(c)).every(c => CORE.misfit(r, [c]).length > 0), `${r.id}: 다른 후보는 모두 어긋남을 알려 준다`);
}
{ const lv = CORE.flow('ure', ['otc']); ok(lv.carb === 'up' && lv.oro === 'up' && lv.cit === 'down' && lv.urea === 'down', 'OTC 결손: 카바모일인산↑ · 오로트산↑ · 시트룰린↓ · 요소↓');
  const c = CORE.flow('ure', ['cps']); ok(c.carb === 'down' && c.oro === 'down' && c.cit === 'down', 'CPS-I 결손: 오로트산이 늘지 않는다');
  const a = CORE.flow('ure', ['ass']); ok(a.cit === 'up', '아르기니노숙신산 합성효소 결손: 시트룰린↑');
  const b = CORE.flow('b12', ['b12']), f = CORE.flow('b12', ['fol']), bi = CORE.flow('b12', ['bio']);
  ok(b.mma === 'up' && b.hcy === 'up' && f.hcy === 'up' && f.mma === 'norm' && bi.prop === 'up' && bi.mma === 'down', 'B₁₂: 메틸말론산↑ · 호모시스테인↑ / 엽산: 호모시스테인만 / 비오틴: 프로피오닐-CoA↑');
  const h = CORE.flow('bh4', ['bh4']), p = CORE.flow('bh4', ['pah']); ok(h.phe === 'up' && h.da === 'down' && h.ser === 'down' && p.phe === 'up' && p.da === 'norm' && p.ser === 'norm', 'BH₄: 세 길이 함께 / PAH: 페닐알라닌만 (티로신은 식이로)');
  const l = CORE.flow('tcaL', ['lip']), fa = CORE.flow('tcaL', ['aco']); ok(l.pyr === 'up' && l.akg === 'up' && fa.cit === 'up' && fa.akg === 'down', '리포산(아비산염): 피루브산 · α-KG↑ / 아코니테이스(플루오로아세트산): 시트르산↑'); }
// 8) 빛이 끊기면: 직후 모습 · 담관 막힘
{ const L = CORE.now('calv', ['light']), C = CORE.now('calv', ['co2']);
  ok(L.pga === 'up' && L.rubp === 'down', '빛 끔: 3-PGA↑ · RuBP↓'); ok(C.pga === 'down' && C.rubp === 'up', 'CO₂ 끊음: 3-PGA↓ · RuBP↑');
  for (const id of ['c1', 'c2', 'c3']) { const r = DATA.round(id), lv = CORE.after(r); r.ch.forEach((c, i) => { const hit = Object.keys(c.v).every(m => lv[m] === c.v[m]); ok((i === r.ans) === hit, `${id} 보기 ${i + 1}: ${c.t}`); }); }
  const B = CORE.flow('bil', ['duct']); ok(B.cb === 'up' && B.ubil === 'up' && B.gb === 'down' && B.uro === 'down' && B.stool === 'down' && B.uuro === 'down' && B.ub === 'norm', '담관 막힘: 포합 빌리루빈↑ · 소변 빌리루빈↑ · 유로빌리노겐↓ · 대변 색↓'); }
// 9) 효소 속도: 세 저해의 라인위버-버크 · [S] = Km 에서 ⅔ · 낮은 [S] 의 kcat/Km
{ const C = CORE.lb({ Vmax: 1, Km: 1 }), L = t => CORE.lb(CORE.inhib(t, 1));
  ok(near(L('comp').y, C.y) && L('comp').slope > C.slope && L('comp').x > C.x, '경쟁적: y 절편 같음(Vmax 그대로) · 기울기↑ · Km↑');
  ok(near(L('non').x, C.x) && L('non').y > C.y && L('non').slope > C.slope, '비경쟁적: x 절편 같음(Km 그대로) · y 절편↑(Vmax↓)');
  ok(near(L('unc').slope, C.slope) && L('unc').y > C.y && L('unc').x < C.x, '반경쟁적: 기울기 같음(평행) · Vmax↓ · Km↓');
  const meet = t => { const a = C, b = L(t), x = (b.y - a.y) / (a.slope - b.slope); return [x, a.slope * x + a.y]; };
  ok(near(meet('comp')[0], 0) && near(meet('non')[1], 0), '경쟁적은 y 축에서, 비경쟁적은 x 축에서 만난다');
  const k1 = DATA.round('k1'), want = { comp: 'y', non: 'x', unc: '평행' }; k1.ch.forEach(c => ok(c.t.includes(want[c.g]) || (want[c.g] === '평행' && c.t.includes('평행')), `k1 보기 글: ${c.g} → ${c.t}`)); ok(k1.ch[k1.ans].g === 'comp', 'k1 답은 경쟁적');
  ok(DATA.round('k2').ch[DATA.round('k2').ans].v === 'unc', 'k2 답은 반경쟁적(평행)');
  const r = CORE.mm(1, 1, 2) / CORE.mm(1, 1, 1); ok(near(r, 2 / 3) && near(CORE.mm(1, 1, 2), 1 / 3), `[S] = Km · Km 2배: ⅓ ÷ ½ = ${r}`);
  const k3 = DATA.round('k3'); k3.ch.forEach((c, i) => ok((i === k3.ans) === near(c.v, r), `k3 보기 ${i + 1}: ${c.t}`));
  const vA = CORE.mm(.01, 100, 1), vB = CORE.mm(.01, 1000, 50), q = vA / vB; ok(near(100 / 1 / (1000 / 50), 5) && near(q, 5, .1), `0.01 mM: kcat/Km 100 대 20 · 속도 비 ${q.toFixed(3)}`);
  const k4 = DATA.round('k4'); k4.ch.forEach((c, i) => ok((i === k4.ans) === near(c.v, q, .1), `k4 보기 ${i + 1}: ${c.t}`));
  ok(nums(k4.card.t[0][2])[0] === 100 && nums(k4.card.t[1][2])[0] === 20, 'k4 카드 kcat/Km 100 · 20'); }
// 10) 여분 수용체: 많으면 절반을 없애도 꼭대기는 거의 그대로이고 EC₅₀ 만 커진다. 없으면 꼭대기가 내려간다
{ const a = CORE.agon(30, 1), b = CORE.agon(15, 1), c = CORE.agon(.2, 1), d = CORE.agon(.1, 1);
  ok(b.Emax / a.Emax > .95 && b.EC50 / a.EC50 > 1.8, `여분 많음: Emax ${(b.Emax / a.Emax).toFixed(3)} 배 · EC₅₀ ${(b.EC50 / a.EC50).toFixed(2)} 배`);
  ok(d.Emax / c.Emax < .6 && d.EC50 / c.EC50 < 1.12, `여분 없음: Emax ${(d.Emax / c.Emax).toFixed(2)} 배 · EC₅₀ ${(d.EC50 / c.EC50).toFixed(2)} 배`);
  ok(near(CORE.resp(a.EC50, 30, 1), a.Emax / 2), 'EC₅₀ 에서 반응은 꼭대기의 절반');
  ok(DATA.round('k5').ch[DATA.round('k5').ans].g === 'right', 'k5 답은 오른쪽 이동'); }
// 11) 물음 · 카드의 꼴. 지름길은 20 ~ 30자 안팎의 「A면 ○, B면 ×」 대비형, 비교표는 2 ~ 4줄
let cards = 0;
for (const s of STAGES) {
  ok(s.rounds.length >= 3 && s.rounds.length <= 5 && s.par > 0, `${s.n}: 물음 ${s.rounds.length}`);
  for (const r of s.rounds) {
    cards++; const c = r.card, len = [...c.k].length;
    ok(len >= 18 && len <= 34, `${r.id}: 지름길 길이 ${len} 「${c.k}」`); ok(/면|이면/.test(c.k), `${r.id}: 대비형 지름길`);
    ok(c.t.length >= 2 && c.t.length <= 4 && c.t.every(row => row.length === c.h.length), `${r.id}: 비교표 ${c.t.length}줄`);
    ok(r.q && r.hint, `${r.id}: 물음 · 귀띔`);
    if (r.type === 'choose') { ok(Number.isInteger(r.ans) && r.ch[r.ans], `${r.id}: 답`); r.ch.forEach((x, i) => ok(i === r.ans || x.why, `${r.id}: 보기 ${i + 1} 에 틀린 까닭`)); ok(new Set(r.ch.map(x => x.t)).size === r.ch.length, `${r.id}: 보기가 겹침`); }
    else { ok(r.ans.length >= 1 && r.ans.every(a => CORE.cands(r).includes(a)), `${r.id}: 답이 누를 수 있는 것`); }
    if (r.type === 'pick') ok(CORE.pick(r, '없는역', []).none, `${r.id}: 없는 역은 무시`);
  }
}
ok(new Set(STAGES.flatMap(s => s.rounds.map(r => r.id))).size === cards, '물음 이름이 겹치지 않음');
// 12) 판정 · 별
{ const r = DATA.round('g1'); let p = CORE.pick(r, 'hk', []); ok(p.ok && !p.done, '한 곳 맞힘'); p = CORE.pick(r, 'pfk', ['hk']); ok(p.ok && p.done, '두 곳 다'); p = CORE.pick(r, 'ald', ['hk']); ok(!p.ok, '틀림');
  const d = DATA.round('d1'), m = CORE.pick(d, 'cps', []); ok(!m.ok && m.miss.some(([x, got, want]) => x === 'oro' && got === 'down' && want === 'up'), 'CPS-I 를 고르면 오로트산이 어긋난다고 알려 준다');
  const st = STAGES[0]; ok(CORE.stars(st, { wrong: 0, help: 0, ms: 1000 }).n === 3 && CORE.stars(st, { wrong: 2, help: 1, ms: 1e7 }).n === 0 && CORE.stars(st, { wrong: 1, help: 0, ms: st.par * 1000 + 1 }).n === 2, '별 셋'); }
// 13) ATP 환산 관행이 화면에 적힌 것과 같다
ok(RATE.nadh === 2.5 && RATE.fadh === 1.5 && RATE.cyto === 1.5 && RATE.cytoMA === 2.5, '환산 2.5 · 1.5 · 셔틀 1.5 / 2.5');
console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지 · 핵심직관 카드 ${cards}장`); process.exit(bad ? 1 : 0);
