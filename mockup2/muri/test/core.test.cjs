// 규칙과 자료 검사: node test/core.test.cjs
// 물음마다 바른 값과 함정 값을 공식으로 다시 셈하고, 세대를 돌린 결과 · 씨앗 · 화면에 미리 답이 새지 않는지 · 핵심직관 카드를 본다.
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const DATA = globalThis.DATA, CORE = globalThis.CORE, { STAGES, CARDS, HERD, DRIFT, INBREED } = DATA;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e, strip = s => String(s).replace(/<[^>]+>/g, '');
const step = (id, k) => STAGES[id - 1].steps.find(s => s.k === k), vOf = (sp, i) => sp.ch[i].v, right = sp => sp.ch[sp.a];
const has = (sp, v, e = 1e-9) => sp.ch.some((c, i) => i !== sp.a && typeof c.v === 'number' && near(c.v, v, e));      // 함정 보기 가운데 그 값이 있는가

// 1) 자료의 꼴
ok(STAGES.length === 5 && STAGES.every((s, i) => s.id === i + 1), '판 다섯');
for (const st of STAGES) {
  ok(st.steps.length === (st.id === 1 ? 5 : 4), `${st.id}판: 물음 넷(연습판은 다섯)`); ok(st.par >= 60 && st.par <= 180, `${st.id}판: 별 시간 1 ~ 3분`); ok(Number.isInteger(st.seed) && st.seed > 0, `${st.id}판: 씨앗`);
  st.steps.forEach((sp, si) => {
    const w = `${st.id}판 ${si + 1}번(${sp.k})`;
    ok(sp.q && sp.done && sp.hint, w + ': 물음 · 맞힌 뒤의 셈 · 귀띔'); ok(sp.a >= 0 && sp.a < sp.ch.length && sp.ch.length >= 3 && sp.ch.length <= 4, w + ': 보기 3 ~ 4 · 바른 자리');
    ok(!right(sp).why, w + ': 바른 보기에는 틀린 까닭이 없다'); sp.ch.forEach((c, i) => { if (i !== sp.a) ok(c.why && /[.다]$/.test(strip(c.why).trim()) && strip(c.why).length >= 10, `${w}: 보기 ${i + 1} 의 틀린 까닭 한 문장`); });
    ok(new Set(sp.ch.map(c => strip(c.t))).size === sp.ch.length, w + ': 보기 글이 서로 다르다');
    const nums = sp.ch.filter(c => typeof c.v === 'number').map(c => c.v); ok(new Set(nums.map(v => v.toFixed(6))).size === nums.length, w + ': 숫자 보기 값이 서로 다르다');
    (sp.fx || []).forEach(f => ok(CORE.FX[f], `${w}: 없는 일 ${f}`));
    ok(['', '%', '마리', 'frac', '세대', 'text'].includes(sp.unit), w + ': 단위');
    if ((st.guide || []).includes(si)) ok(sp.guide && sp.guide.length > 20, w + ': 따라 하기 말');
    // 글과 값이 같은가: 「0.47」 ↔ √0.22, 「1/50」 ↔ 0.02, 「14.72%」 ↔ 14.72
    sp.ch.forEach(c => { if (typeof c.v !== 'number') return; const t = strip(c.t).replace(/,/g, ''), m = t.match(/^(\d+)\/(\d+)$/), x = m ? m[1] / m[2] : parseFloat(t); ok(Number.isFinite(x) && near(x, c.v, Math.max(.0051, Math.abs(c.v) * .006)), `${w}: 보기 글 「${c.t}」 과 값 ${c.v} 이 다르다`); });
  });
}

// 2) 1판 · 털색 세기: q² → q → 2pq. 처음 무리는 q = 0.4 의 하디-바인베르크 비율 그대로
{ const H = HERD[1], N = H.AA + H.Aa + H.aa, q2 = H.aa / N, q = Math.sqrt(q2), p = 1 - q, e = CORE.hw(q);
  ok(N === 100 && near(q, .4) && near(e.AA * N, H.AA, 1e-9) && near(e.Aa * N, H.Aa, 1e-9) && near(e.aa * N, H.aa, 1e-9), '1판 무리: 36 · 48 · 16 = q 0.4 의 HW');
  let s = step(1, 'q2'); ok(near(right(s).v, q2) && has(s, q) && has(s, 1 - q2), '1판 q²: 0.16 · 함정 q · 갈색 비율');
  s = step(1, 'q'); ok(near(right(s).v, q) && has(s, q2) && has(s, q2 / 2) && has(s, p), '1판 q: √0.16 = 0.4 · 함정 q² · q²/2 · p');
  s = step(1, '2pq'); ok(near(right(s).v, 2 * p * q * N) && has(s, q * N) && has(s, 2 * q2 * N) && has(s, p * q * N), '1판 보인자: 2pq × 100 = 48 · 함정 q · 2q² · pq');
  ok(/48마리/.test(s.done) && /36마리/.test(s.done) && near(p * p * N, 36), '1판: AA = p² → 36마리');
  s = step(1, 'rare'); const r2 = 1 / 10000, rq = Math.sqrt(r2), car = 2 * (1 - rq) * rq, best = s.ch.reduce((b, c, i) => Math.abs(c.v - car) < Math.abs(s.ch[b].v - car) ? i : b, 0);
  ok(best === s.a && near(car, .0198, 1e-12) && has(s, rq) && has(s, r2) && has(s, 4 * rq), '1판 드문 열성: 1/10,000 → 2pq = 0.0198 ≈ 1/50 · 함정 q · q² · 4q');
  s = step(1, 'rare400'); const t2 = 1 / 400, tq = Math.sqrt(t2), tc = 2 * (1 - tq) * tq;
  ok(near(tq, .05) && near(right(s).v, tc * 100) && near(tc, .095) && has(s, 2 * t2 * 100) && has(s, tq * 100) && has(s, t2 * 100), '1판 1/400: q = 0.05 → 2pq = 9.5% · 함정 2q²(0.5%) · q(5%) · q²(0.25%)');
  ok(/10%/.test(s.done) && near(2 * tq, .1), '1판 1/400: 어림 2q = 10%');
  s = step(1, 'rare');
  ok(Math.round(car / r2) === 198 && /약 200배/.test(s.done), '1판: 보인자는 환자보다 약 200배(198) 흔하다'); }

// 3) 2판 · 짝짓기: 평형이 아닌 무리는 대립유전자를 센다 · 한 번 무작위 교배하면 HW · q 는 그대로
{ const H = HERD[2], N = 100, q = (2 * H.aa + H.Aa) / (2 * N), e = CORE.hw(q);
  let s = step(2, 'count'); ok(near(q, .4) && near(right(s).v, q) && has(s, Math.sqrt(H.aa / N)) && has(s, H.aa / N) && has(s, (H.aa + H.Aa) / N), '2판 q: (2 × 22 + 36) ÷ 200 = 0.4 · 함정 √aa · aa · aa + Aa');
  ok(!near(Math.sqrt(H.aa / N), q, .05), '2판: √aa(0.47)는 세어 얻은 q(0.4)와 다르다');
  ok(near(e.AA, .36) && near(e.Aa, .48) && near(e.aa, .16) && H.Aa / N < e.Aa - .1, '2판: 기대 0.36 · 0.48 · 0.16 인데 실제 Aa 0.36 → 평형 아님');
  s = step(2, 'eq'); ok(/0\.48/.test(right(s).t) && /0\.36/.test(right(s).t) && /아니다/.test(right(s).t), '2판 평형: 「아니다 · Aa 기대 0.48 > 실제 0.36」');
  s = step(2, 'one'); ok(near(right(s).v, q * q * 100) && has(s, H.aa) && has(s, (H.aa + q * q * 100) / 2), '2판 한 세대: aa = q² = 16% · 함정 22% · 그 중간 19%');
  s = step(2, 'keep'); ok(/0\.4 그대로/.test(right(s).t), '2판: 무작위 교배로 q 는 그대로');
  // 무작위 교배 셈 자체: 유전자형 빈도 아무것에서나 한 세대 뒤 기대 = (p + q)²
  for (const [AA, Aa, aa] of [[.42, .36, .22], [.5, 0, .5], [.1, .8, .1]]) { const qq = aa + Aa / 2, pp = 1 - qq, nx = { AA: pp * pp, Aa: 2 * pp * qq, aa: qq * qq }, next = nx.aa + nx.Aa / 2; ok(near(next, qq) && near(nx.AA + nx.Aa + nx.aa, 1), `무작위 교배 한 번: (${AA}, ${Aa}, ${aa}) → q 그대로 ${qq.toFixed(2)}`); } }

// 4) 3판 · 올빼미(열성 치사): q′ = q / (1 + q), 1/q 가 세대마다 +1, 반이 되는 데 4세대
{ const H = HERD[3], N = 100, q0 = (2 * H.aa + H.Aa) / (2 * N), e = CORE.hw(q0);
  ok(near(q0, .25) && near(e.AA, .5625) && near(e.Aa, .375) && near(e.aa, .0625) && Math.abs(H.AA - e.AA * N) < 1 && Math.abs(H.Aa - e.Aa * N) < 1 && Math.abs(H.aa - e.aa * N) < 1, '3판 처음 무리: 56 · 38 · 6 · q = 0.25 (기대 56.25 · 37.5 · 6.25)');
  const q1 = e.Aa / 2 / (e.AA + e.Aa);      // 살아남은 무리에서 a 를 센다
  ok(near(q1, CORE.lethal(q0)) && near(q1, .2), '3판: 살아남은 무리의 q = pq ÷ (p² + 2pq) = q ÷ (1 + q) = 0.2');
  ok(near(e.Aa / (e.AA + e.Aa), .4) && !near(e.Aa / (e.AA + e.Aa), .375) && /40%/.test(step(3, 'sel').done), '3판: 살아남은 성체의 보인자 비율 40%(37.5% 는 죽기 전 새끼 기준)');
  let s = step(3, 'sel'); ok(near(right(s).v, q1) && has(s, q0 / 2) && has(s, 0) && has(s, q0), '3판 선택 뒤 q: 0.2 · 함정 반감 · 0 · 그대로');
  s = step(3, 'back'); ok(near(right(s).v, q1 * q1 * 100) && has(s, 0) && has(s, (q0 / 2) ** 2 * 100) && has(s, q0 * q0 * 100), '3판 다음 새끼의 aa: 0.2² = 4% · 함정 0% · 0.125² · 0.25²');
  const q2 = CORE.lethal(q1); s = step(3, 'inv'); ok(near(q2, 1 / 6) && near(right(s).v, q2) && has(s, q1 - .05) && has(s, q1 / 2) && has(s, q1 * q1), '3판 둘째 선택: 1/q 4 → 5 → 6, q = 1/6 · 함정 같은 폭 · 반감 · q²');
  let g = 0, q = q0; while (q > q0 / 2 + 1e-12) { q = CORE.lethal(q); g++; } s = step(3, 'half'); ok(g === 4 && right(s).v === 4 && has(s, 1) && has(s, 2) && has(s, 8), '3판: q 가 0.25 → 0.125 가 되는 데 4세대');
  // 공식의 성질: 1/q′ = 1/q + 1 · q 가 작을수록 한 세대에 주는 폭이 작다
  let prev = Infinity, okInv = true, okSlow = true; for (let x = .9; x > .001; x *= .8) { const y = CORE.lethal(x); if (!near(1 / y, 1 / x + 1, 1e-9)) okInv = false; const d = x - y; if (d > prev) okSlow = false; prev = d; }
  ok(okInv && okSlow, '열성 치사: 1/q 가 정확히 1 씩 늘고 감소 폭은 점점 작아진다');
  ok(/1\/q: 4 → 5 → 6 → 7 → 8/.test(step(3, 'half').done) && near(1 / CORE.lethal(CORE.lethal(CORE.lethal(CORE.lethal(.25)))), 8), '3판: 4 → 5 → 6 → 7 → 8');
  // 비교표의 「우성 표현형을 없애면 A 가 한 세대에 사라진다」: 남는 것이 aa 뿐
  ok([.1, .5, .9].every(x => { const h = CORE.hw(x), surv = { AA: 0, Aa: 0, aa: h.aa }; return (surv.aa * 2) / (2 * surv.aa) === 1; }), '우성 표현형을 모두 없애면 남는 대립유전자는 a 뿐(p → 0)'); }

// 5) 4판 · 작은 섬: 창시자 · 부동 · 근친교배
{ const F = HERD[4], qf = (2 * F.aa + F.Aa) / (2 * (F.AA + F.Aa + F.aa)), B = HERD.big, qb = (2 * B.aa + B.Aa) / 200, eb = CORE.hw(.1);
  ok(near(qf, .25) && near(qb, .1) && near(eb.AA * 100, B.AA) && near(eb.Aa * 100, B.Aa) && near(eb.aa * 100, B.aa), '4판: 큰 섬 81 · 18 · 1 = q 0.1 의 HW · 작은 섬 4마리 q = 2/8 = 0.25');
  let s = step(4, 'found'); ok(near(right(s).v, qf) && has(s, qb) && has(s, F.Aa / (F.AA + F.Aa)) && has(s, qf * qf), '4판 창시자: 0.25 · 함정 떠나온 섬 · 마리 수 · 제곱');
  ok(DRIFT.small * 2 * DRIFT.q0 === 2, '4판: 부동의 작은 섬도 4마리(대립유전자 8개 중 a 2개)에서 출발');
  const I = CORE.inbred(INBREED.q, INBREED.F), h = CORE.hw(INBREED.q), qi = I.aa + I.Aa / 2;
  ok(near(I.AA, .65) && near(I.Aa, .30) && near(I.aa, .05) && near(I.AA + I.Aa + I.aa, 1) && near(qi, .2), '사촌(F = 1/16), q = 0.2: AA 0.65 · Aa 0.30 · aa 0.05 · 합 1 · q 그대로');
  ok(I.AA > h.AA && I.aa > h.aa && I.Aa < h.Aa, '근친교배는 동형접합을 늘리고 이형접합을 줄인다');
  const IH = HERD.inbred; ok(near(IH.AA / 20, I.AA) && near(IH.Aa / 20, I.Aa) && near(IH.aa / 20, I.aa), '4판 그림: 20마리 13 · 6 · 1');
  ok(/aa 0\.04 → 0\.05/.test(step(4, 'inbred').done) && /Aa 0\.32 → 0\.30/.test(step(4, 'inbred').done) && /AA 0\.64 → 0\.65/.test(step(4, 'inbred').done), '4판 맞힌 뒤의 셈 글이 공식과 같다');
  // 부동: 씨앗을 고정하면 늘 같은 섬 · 작은 섬은 0 이나 1 에 닿고 큰 섬은 0.25 근처
  const S = CORE.newStage(4), S2 = CORE.newStage(4), S3 = CORE.newStage(4, 999);
  ok(JSON.stringify(S.drift) === JSON.stringify(S2.drift), '부동: 같은 씨앗이면 같은 선'); ok(JSON.stringify(S.drift) !== JSON.stringify(S3.drift), '부동: 다른 씨앗이면 다른 선');
  const fixed = S.drift.small.filter(p => p[p.length - 1] === 0 || p[p.length - 1] === 1).length;
  ok(fixed >= 3 && S.drift.small.some(p => p.includes(0)) && S.drift.small.some(p => p.includes(1)), `부동: 작은 섬 넷 가운데 ${fixed}곳이 12세대 안에 0 이나 1 에 닿고, 사라진 곳과 고정된 곳이 다 있다`);
  ok(S.drift.big.every(p => p.every(v => v >= .17 && v <= .33)), '부동: 큰 섬 넷은 0.17 ~ 0.33 안에 머문다');
  ok(S.drift.small.every(p => p.length === DRIFT.gens + 1 && p.every(v => Number.isInteger(v * 8))), '부동: 작은 섬의 q 는 늘 8분의 몇');
  // 많이 돌려 보면: 작은 무리의 분산이 크다(같은 공식, 여러 씨앗)
  let vs = 0, vb = 0; for (let k = 1; k <= 200; k++) { const R = CORE.rng(k); const a = CORE.wf(4, .25, 12, R), b = CORE.wf(200, .25, 12, R); vs += (a[12] - .25) ** 2; vb += (b[12] - .25) ** 2; }
  ok(vs / vb > 20, `부동: 12세대 뒤 q 의 퍼짐이 작은 섬에서 훨씬 크다(${(vs / vb).toFixed(0)}배)`);
  const st = step(4, 'chance'); ok(/해로운 대립유전자도 고정/.test(right(st).t), '4판: 부동은 우연 · 해로운 것도 고정될 수 있다'); }

// 6) 5판 · X 연관: 수컷 = q · 암컷 q² · 보인자 2pq · 전체 (q + q²) / 2
{ const H = HERD[5], qm = H.male.a / (H.male.A + H.male.a), X = CORE.xl(qm);
  ok(near(qm, .08) && near(X.fAff, .0064) && near(X.fCar, .1472) && near(X.all, .0432), '5판: q 0.08 → 암컷 0.64% · 보인자 14.72% · 전체 4.32%');
  let s = step(5, 'xq'); ok(near(right(s).v, qm) && has(s, Math.sqrt(qm)) && has(s, qm / 2) && has(s, 2 * qm), '5판 q: 수컷 빈도 그대로 · 함정 √ · ÷2 · 2q');
  s = step(5, 'xf'); ok(near(right(s).v, X.fAff * 100) && has(s, qm * 100) && has(s, qm / 2 * 100) && has(s, 2 * qm * 100), '5판 암컷 줄무늬: q² · 함정 q · q/2 · 2q');
  s = step(5, 'xc'); ok(near(right(s).v, X.fCar * 100) && has(s, 2 * qm * 100) && has(s, (1 - qm) * qm * 100) && has(s, qm * 100), '5판 암컷 보인자: 2pq · 함정 2q · pq · q');
  s = step(5, 'xall'); ok(near(right(s).v, X.all * 100) && has(s, (qm + X.fAff) * 100) && has(s, qm * 100) && has(s, X.fAff * 100), '5판 전체: (q + q²) ÷ 2 · 함정 ÷2 빠뜨림 · 수컷만 · 암컷만');
  ok(near(qm / X.fAff, 12.5) && /12\.5배/.test(step(5, 'xf').done), '5판: 암컷 줄무늬는 수컷보다 12.5배(= 1/q) 드물다');
  const f = H.female, fn = f.AA + f.Aa + f.aa; ok(fn === 50 && H.male.A + H.male.a === 50 && Math.abs(f.Aa / fn - X.fCar) < .01 && f.aa === 0 && X.fAff * fn < 1, '5판 그림: 암컷 50 가운데 보인자 7(14%) · 줄무늬 0(기대 0.32마리)'); }

// 7) 한 판의 흐름: 틀리면 그 보기가 꺼지고, 두 번째에 귀띔이 저절로 열리고, 남은 하나는 「도움」
{ const S = CORE.newStage(2), sp = S.cur(), w = [0, 1, 2, 3].filter(i => i !== sp.a);
  ok(!S.canHint() && !S.guided(), '2판: 처음에는 귀띔 단추가 없다'); let r = S.answer(w[0]); ok(!r.ok && r.wrong && r.why === sp.ch[w[0]].why && S.wrong === 1 && S.off.includes(w[0]), '틀리면 까닭 · 그 보기 꺼짐');
  ok(S.answer(w[0]).off && S.wrong === 1, '꺼진 보기는 다시 눌러도 세지 않는다'); ok(S.canHint(), '한 번 틀리면 귀띔을 열 수 있다');
  r = S.answer(w[1]); ok(r.auto && r.hint === sp.hint && S.hints === 1 && !S.canHint(), '두 번 틀리면 귀띔이 저절로 열린다'); r = S.answer(w[2]); ok(r.shown, '셋 틀리면 남은 하나'); r = S.answer(sp.a); ok(r.ok && r.helped && S.step === 1, '귀띔 뒤에 맞힌 것은 도움 받은 것');
  ok(S.stepWrong === 0 && !S.stepHint && !S.off.length, '다음 물음은 새로 시작'); while (!S.done) S.answer(S.cur().a); ok(S.done && S.stars(30).join() === 'false,false,true' && S.stars(200)[2] === false, `별: 틀림 ${S.wrong} · 귀띔 ${S.hints} → ${S.stars(30)}`); }
{ const S = CORE.newStage(1); ok(S.guided() && !S.canHint(), '1판: 따라 하기 물음에는 귀띔 단추가 없다'); const w = S.cur().a === 0 ? 1 : 0; const r = S.answer(w); ok(!r.auto && S.hints === 0 && S.wrong === 1, '따라 하기에서 틀려도 귀띔으로 세지 않는다'); S.answer(S.cur().a); S.answer(S.cur().a); S.answer(S.cur().a); ok(!S.guided() && S.step === 3, '넷째 물음부터는 혼자'); while (!S.done) S.answer(S.cur().a); ok(S.done && S.stars(100).every(Boolean), '1판: 한 번 틀리고 귀띔 없이 2분 안 = 별 셋'); }
for (const st of STAGES) { const S = CORE.newStage(st.id); let guard = 0; while (!S.done && guard++ < 9) { const r = S.answer(S.cur().a); ok(r.ok, `${st.id}판 ${S.step}번 맞힘`); } ok(S.done && S.wrong === 0 && S.stars(10).every(Boolean), `${st.id}판: 다 맞히면 별 셋`); }

// 8) 씨앗: 같은 판은 늘 같은 섬 · 100마리 표본이 기댓값에서 크게 벗어나지 않는 씨앗을 골라 두었다
const play = (id, seed) => { const S = CORE.newStage(id, seed); while (!S.done) S.answer(S.cur().a); return S; };
for (const id of [1, 2, 3, 4, 5]) { const a = play(id), b = play(id); ok(JSON.stringify(a.herd) === JSON.stringify(b.herd) && JSON.stringify(a.hist) === JSON.stringify(b.hist), `${id}판: 같은 씨앗 → 같은 무리`); }
{ const a = play(2), b = play(2, 7); ok(JSON.stringify(a.hist) !== JSON.stringify(b.hist), '2판: 다른 씨앗 → 다른 새끼');
  ok(a.hist.length === 3 && a.hist.slice(1).every(h => Math.abs(h.q - .4) <= .006 && h.n === 100), '2판 표본: 새끼 100마리의 q 가 0.4 ± 0.006 ' + a.hist.map(h => h.q).join(' '));
  ok(Math.abs(a.hist[1].act.aa - .16) <= .02 && Math.abs(a.hist[1].act.Aa - .48) <= .03, '2판 표본: 첫 새끼의 aa ≈ 0.16 · Aa ≈ 0.48');
  const c = play(3); let q = .25, good = true; c.hist.forEach((h, g) => { if (g && Math.abs(h.q - q) > .012) good = false; const s = CORE.lethal(q); if (Math.abs(h.qs - s) > .012) good = false; q = s; });
  ok(c.hist.length === 5 && good, '3판 표본: 세대마다 q 가 공식(1/q + 1)에서 0.012 안 ' + c.hist.map(h => h.q.toFixed(3) + '/' + h.qs.toFixed(3)).join(' '));
  ok(c.hist.every(h => h.n === 100 && CORE.count(c.herd).aa === 0), '3판: 새끼는 100마리씩 · 올빼미가 지나가면 흰 털이 남지 않는다');
  ok(near(c.hist[0].qs, 38 / 188), '3판: 첫 올빼미 뒤 실제 q = 38/188'); }
// 무작위 교배 셈: 큰 표본이면 HW 비율에 다가간다
{ const R = CORE.rng(5), h = CORE.herdOf({ AA: 420, Aa: 360, aa: 220 }, R), kids = CORE.mate(h, 20000, R), s = CORE.share(kids); ok(Math.abs(s.aa - .16) < .01 && Math.abs(s.Aa - .48) < .012 && Math.abs(CORE.qOf(kids) - .4) < .01, `무작위 교배 2만 마리: ${s.AA.toFixed(3)} · ${s.Aa.toFixed(3)} · ${s.aa.toFixed(3)}`); }
{ const R = CORE.rng(9); let s = 0; for (let i = 0; i < 4000; i++) s += R(); ok(Math.abs(s / 4000 - .5) < .02 && CORE.rng(3)() === CORE.rng(3)(), '난수: 고르게 · 같은 씨앗 같은 수'); }

// 9) 화면: 아직 묻는 값은 「?」로 가린다(답이 미리 보이지 않는다)
const at = (id, k) => { const S = CORE.newStage(id); for (let i = 0; i < k; i++) S.answer(S.cur().a); return CORE.view(S); };
{ let v = at(1, 0).chart; ok(v.groups.every(g => g.exp === null && g.act === null) && v.pq.q === null && !at(1, 0).herd.genes && v.pheno.every(p => Number.isInteger(p[1])) && v.pheno[1][1] === 16, '1판 1번: 비율 · q · 유전자는 가린다(겉모습 마리 수만)');
  v = at(1, 1).chart; ok(v.pq.q === null && v.groups[2].act === .16 && v.groups[2].exp === null, '1판 2번: q 는 가린다');
  v = at(1, 2).chart; ok(v.pq.q === .4 && v.groups[1].exp === null && v.groups[1].act === null && !at(1, 2).herd.genes, '1판 3번: 보인자(Aa)는 가린다');
  v = at(1, 3); ok(v.herd.genes && near(v.chart.groups[1].act, .48) && near(v.chart.groups[1].exp, .48), '1판: 셋째를 맞히면 유전자 아이콘이 드러난다');
  v = at(2, 0).chart; ok(v.pq.q === null && v.groups.every(g => g.exp === null) && near(v.groups[2].act, .22), '2판 1번: q 와 기댓값은 가린다');
  v = at(2, 1).chart; ok(near(v.pq.q, .4) && near(v.groups[1].exp, .48) && near(v.groups[1].act, .36), '2판 2번: 기대 0.48 대 실제 0.36 을 보여 준다');
  v = at(2, 3).chart; ok(v.pq.q === null && v.hist[v.hist.length - 1].q === null && v.hist[0].q === .4, '2판 4번: 새끼 세대의 q 는 가린다');
  v = at(3, 2).chart; ok(v.line.pts.every(p => p.g <= 1) && !v.line.half, '3판 3번: 둘째 선택 뒤의 q 는 선에 아직 없다');
  v = at(3, 3).chart; ok(v.line.pts.every(p => p.g <= 2) && v.line.pts.length === 3 && near(v.line.pts[2].exp, 1 / 6), '3판 4번: 넷째 세대는 아직 없다');
  v = at(3, 4).chart; ok(v.line.pts.length === 5 && near(v.line.pts[4].exp, .125) && v.line.half, '3판 끝: 1/q 4 → 8 · 반감 점선');
  v = at(4, 0).chart; ok(v.groups[1].act === null && near(v.groups[0].act, .1), '4판 1번: 작은 섬의 q 는 가린다');
  v = at(4, 1).chart; ok(v.drift && v.drift.small.length === 4, '4판 2번: 부동 그림');
  v = at(4, 3).chart; ok(v.groups.every(g => g.act === null) && near(v.groups[2].exp, .04), '4판 4번: 사촌 교배 결과는 가린다');
  v = at(4, 4).chart; ok(near(v.groups[2].act, .05) && near(v.groups[1].act, .3), '4판 끝: 사촌 교배 막대');
  v = at(5, 0).chart; ok(v.pq.q === null && v.groups.slice(2).every(g => g.exp === null && g.act === null), '5판 1번: q 와 암컷은 가린다');
  v = at(5, 1).chart; ok(v.groups[4].exp === null, '5판 2번: 암컷 줄무늬 기댓값은 가린다');
  v = at(5, 2).chart; ok(near(v.groups[4].exp, .0064) && v.groups[3].exp === null && v.groups[3].act === null, '5판 3번: 암컷 보인자는 가린다');
  v = at(5, 4).chart; ok(near(v.groups[3].exp, .1472) && near(v.groups[2].exp, .8464) && near(v.groups[3].act, .14) && v.groups[4].act === 0, '5판 끝: 암컷 막대 0.8464 · 0.1472 · 0.0064 대 실제'); }
for (const st of STAGES) for (let k = 0; k <= 4; k++) { const v = at(st.id, k); ok(v.herd.cells.length > 0 && v.chart.title && (v.chart.groups || v.chart.drift), `${st.id}판 ${k}: 무리와 그림이 있다`); }

// 10) 핵심직관 카드: 판마다 하나 · 지름길 한 줄(대비형 20 ~ 30자쯤) · 비교표 2 ~ 4줄
ok(CARDS.length === 5 && STAGES.every(st => CARDS.filter(c => c.stage === st.id).length === 1), '카드 다섯 · 판마다 하나');
for (const c of CARDS) { ok(c.short.length >= 18 && c.short.length <= 32 && /○/.test(c.short) && /×/.test(c.short), `카드 ${c.id}: 지름길 「${c.short}」 ${c.short.length}자 · ○ × 대비`); ok(c.head.length === 3 && c.rows.length >= 2 && c.rows.length <= 4 && c.rows.every(r => r.length === 3 && r.every(x => x)), `카드 ${c.id}: 비교표`); }
{ const C = id => CARDS.find(c => c.id === id).rows.map(r => r.join(' | ')).join('\n');
  ok(/q² \| .* \| 0\.16/.test(C('c1')) && /q \| .* \| 0\.4/.test(C('c1')) && /2pq \| .* \| 0\.48/.test(C('c1')) && /1\/10,000 → 1\/50/.test(C('c1')), '카드 c1 숫자');
  ok(/\(44 \+ 36\) ÷ 200 = 0\.4/.test(C('c2')) && 2 * 22 === 44 && /√0\.22 ≈ 0\.47/.test(C('c2')) && near(Math.round(Math.sqrt(.22) * 100) / 100, .47) && /0\.22 → 0\.16/.test(C('c2')), '카드 c2 숫자');
  ok(/0\.25 → 0\.2 → 1\/6/.test(C('c3')) && /4세대/.test(C('c3')) && /0\.125/.test(C('c3')), '카드 c3 숫자');
  ok(/0\.1 → 0\.25/.test(C('c4')), '카드 c4 숫자');
  const X = CORE.xl(.08), pct = x => Math.round(x * 10000) / 100 + '%'; ok(C('c5').includes(pct(X.male)) && C('c5').includes(pct(X.fAff)) && C('c5').includes(pct(X.fCar)) && C('c5').includes(pct(X.all)), '카드 c5 숫자 ' + [X.male, X.fAff, X.fCar, X.all].map(pct)); }

// 11) 틀린 문항(오답 묶음 14)을 모두 판에 옮겼다 · 글
{ const src = STAGES.flatMap(s => s.steps.map(x => x.src).filter(Boolean)); ok(['12-11-bio-14', '12-14-bio-10', '12-16-bio-13', '12-16-bio-pm-15'].every(id => src.includes(id)) && src.length === 4, '오답 묶음 14 의 문항 넷: ' + src.join(' · ')); }
{ const files = ['src/data.js', 'src/core.js', 'src/app.js', 'src/art.js', 'src/index.tpl.html', 'README.md'].filter(f => fs.existsSync(path.join(__dirname, '..', f)));
  for (const f of files) { const t = fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); ok(!/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/.test(t), `${f}: 한자를 쓰지 않는다`); }
  const all = JSON.stringify(STAGES), first = all.indexOf('HW'); ok(first > 0 && all.slice(first - 12, first + 3).includes('평형(HW)'), '영어 약어 HW 는 처음에 괄호로 뜻을 단다'); }

console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
