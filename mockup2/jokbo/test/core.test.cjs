// 규칙과 자료 검사: node test/core.test.cjs
// 족보마다 비율을 교배를 칸마다 세어 다시 만들고, 부르는 줄의 숫자 답(검정교배 비 · 연관 · 3점 · 하디-바인베르크 · 확률)을 계산으로 검산한다. 점수표 · 판의 흐름 · 간격 반복 · 가상 손의 난이도도 본다.
const { DATA, CORE, rate } = require('./bots.cjs'), { HANDS, FAM, HELPERS, ANTES, BOSS, RULE, PRICE, REWARD } = DATA, G = CORE.GEN;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);
const ids = Object.keys(HANDS).filter(id => id !== 'none');
const C = (specs) => specs.map((s, i) => CORE.make(Array.isArray(s) ? s : [s], 500 + i));      // [눈금, 꼴] → 카드
const ratioOf = s => (String(s).match(/\d+(?:\.\d+)?/g) || []).map(Number);

// 1) 자료
ok(ids.length === 18, '족보 열여덟: ' + ids.length);
const GRPS = [10, 11, 13, 14, 19, 20];
for (const id of ids) {
  const h = HANDS[id];
  ok(h.n && h.cls && h.cross && h.model && h.ante >= 1 && h.ante <= 5 && h.chips > 0 && h.mult > 0 && h.up[0] > 0 && h.up[1] > 0 && 'NTPS'.includes(h.kind), id + ': 이름 · 무리 · 교배 · 판 · 점수 · 꼴');
  ok(h.grp && h.grp.length && h.grp.every(g => GRPS.includes(g)), id + ': 오답 묶음 번호가 10 · 11 · 13 · 14 · 19 · 20 안');
  ok(h.lines.length >= 2 && h.lines.every(L => L.q && L.a && L.why && L.d.length === 2 && new Set([L.a, ...L.d]).size === 3), id + ': 부르는 줄 둘 이상 · 보기 셋이 서로 다름');
  h.lines.forEach((L, i) => { const par = x => /\([^)]*[가-힣][^)]*\)/.test(x), lens = [L.a, ...L.d].map(x => x.length); ok(!par(L.a) || L.d.every(par), `${id}#${i}: 답에만 괄호 설명이 붙어 답이 드러나지 않는다 「${L.a}」`); ok(L.a.length <= Math.max(...L.d.map(x => x.length)) * 1.6 + 2, `${id}#${i}: 답이 보기보다 눈에 띄게 길지 않다 ${lens}`); });
  ok(h.lines[0].a.length <= 14, id + ': 이름 줄의 답은 짧은 이름 「' + h.lines[0].a + '」');
  ok(h.card.short.length >= 14 && h.card.short.length <= 40 && /,/.test(h.card.short), `${id}: 지름길 한 줄은 「A 면 ○, B 면 ×」 꼴 14 ~ 40자 (${h.card.short.length}자)`);
  ok(h.card.rows.length >= 2 && h.card.rows.length <= 4 && h.card.rows.every(r => r.length === 3 && r.every(x => x && x.length < 40)), id + ': 비교표 2 ~ 4줄 · 세 칸');
  ok(Object.values(FAM).flat().filter(x => x === id).length === 1, id + ': 묶음(FAM) 하나에만');
}
Object.entries({ one: 1, two: 2, epi: 3, link: 4, sex: 5 }).forEach(([f, a]) => ok(FAM[f].every(id => HANDS[id].ante === a), `${f} 묶음은 ${a}판에서 열림`));
// 보통 눈금 족보는 비율(최대공약수로 나눈 것)이 서로 겹치지 않는다
const keys = ids.filter(id => HANDS[id].r).map(id => CORE.keyOf(HANDS[id].r)); ok(new Set(keys).size === keys.length, '비율이 겹치는 족보 없음 ' + keys.join(' '));
ids.filter(id => HANDS[id].r).forEach(id => ok(CORE.reduce(HANDS[id].r).join(':') === HANDS[id].r.join(':'), id + ': 비율이 이미 가장 작은 정수비'));
for (const [k, h] of Object.entries(HELPERS)) ok(CORE.HELP[k] && h.cost >= 3 && h.cost <= 6 && h.ante >= 1 && h.ante <= 5 && h.text.length > 4, '도우미 ' + k);
ok(ANTES.length === 5, '판 다섯');
ANTES.forEach((a, i) => {
  ok(a.id === i + 1 && a.goal.length === 3 && a.goal[0] < a.goal[1] && a.goal[1] < a.goal[2] && BOSS[a.boss] && a.stars3 >= 6 && a.stars3 <= 12, a.n + ': 목표가 오름 · 으뜸 심사 · 별');
  const deck = CORE.deckOf(a.id); ok(deck.length >= 28 && deck.length <= 40, `${a.n}: 덱 ${deck.length}장`);
  ok(deck.every(c => c.n >= 1 && c.n <= 15), a.n + ': 눈금 1 ~ 15');
  // 이 판에서 새로 열리는 족보는 덱에서 이룰 수 있다
  CORE.opens(a.id).filter(id => HANDS[id].ante === a.id).forEach(id => ok(CORE.needs(id).some(need => { const took = new Set(); return need.every(w => { const c = deck.find(c => !took.has(c.u) && c.n === w.n && (!w.g || c.g === w.g) && (!w.s || (c.s === w.s && c.p === w.p))); if (c) took.add(c.u); return !!c; }); }), `${a.n}: ${id} 를 덱으로 이룰 수 있음`));
  ok(a.sell.length >= 5, a.n + ': 장터에 팔 카드');
  ok(CORE.opens(a.id).length === ids.filter(id => HANDS[id].ante <= a.id).length, a.n + ': 열린 족보 수');
});
ok(ANTES[0].goal[2] < ANTES[1].goal[0], '1판(연습판)의 목표가 가장 낮다');

// 2) 교배를 칸마다 세면 족보의 비율이 나온다
const SUM = { one: 4, tc1: 2, two: 16, tc2: 4 };
for (const id of ids.filter(id => HANDS[id].r)) {
  const h = HANDS[id], c = G.counts(id);
  ok(c && CORE.reduce(c).join(':') === h.r.join(':'), `${id}: ${h.cross} 를 칸마다 세면 ${c && c.join(':')} = ${h.r.join(' : ')}`);
  if (SUM[h.model]) ok(c.reduce((a, b) => a + b, 0) === SUM[h.model] - (id === 'lethal' ? 1 : 0), `${id}: 칸 수 ${SUM[h.model]}${id === 'lethal' ? ' − 죽은 칸 1' : ''}`);
}
ok(G.counts('criss').join(':') === '2:2', 'X^aX^a × X^AY: 딸 둘 모두 우성형 · 아들 둘 모두 열성형 = 1 : 1');
ok(G.counts('morgan').join(':') === '2:1:1', 'X^AX^a × X^AY: 딸 2(모두 우성형) : 아들 우성형 1 : 아들 열성형 1');
ok(G.counts('sexinf').join(':') === '3:1:1:3', 'Bb × Bb 종성: 아들 대머리 3 : 정상 1 · 딸 대머리 1 : 정상 3');
{ const s = G.counts('sexinf'), sons = s[0] / (s[0] + s[1]), dau = s[2] / (s[2] + s[3]); ok(near(sons, .75) && near(dau, .25) && near((sons + dau) / 2, .5), '종성 자녀 중 대머리 = 아들 ¾ · 딸 ¼ 의 평균 ½ (아들 칸만 세면 3/8)'); ok(HANDS.sexinf.lines[1].a === '½' && HANDS.sexinf.lines[1].d.includes('3/8'), '종성 줄: 답 ½ · 함정 3/8'); }
// 검정교배 줄의 답 = AaBb × aabb 를 칸마다 센 비
const TC = { dom: [1, 1], di: [1, 1, 1, 1], comp: [1, 3], dup: [3, 1], rec: [1, 1, 2], domep: [2, 1, 1], add: [1, 2, 1] };
for (const [id, want] of Object.entries(TC)) {
  ok(G.testcross(id).join(':') === want.join(':'), `${id}: 검정교배를 세면 ${G.testcross(id).join(' : ')}`);
  const L = HANDS[id].lines.find(L => /검정교배/.test(L.q)); ok(L && ratioOf(L.a).join(':') === want.join(':'), `${id}: 검정교배 줄의 답 「${L && L.a}」 = ${want.join(' : ')}`);
}
{ const t = G.testcross('sup'), L = HANDS.sup.lines[1]; ok(t.join(':') === '3:1' && /유색 : 흰/.test(L.q) && ratioOf(L.a).join(':') === `${t[1]}:${t[0]}`, '13 : 3 검정교배: 흰 3 · 유색 1 → 줄은 「유색 : 흰 = 1 : 3」'); }
ok(G.testcross('dup').join(':') !== G.testcross('comp').join(':') && G.testcross('comp').join(':') === '1:3' && ratioOf(HANDS.dup.lines[1].d[0]).join(':') === '1:3', '15 : 1 → 3 : 1 과 9 : 7 → 1 : 3 이 갈린다(학생이 15 : 1 검정교배에 9 : 7 을 고름)');
// 우성 상위: 흰 12칸 중 자가수분해도 흰색만 나는 것(AA) = 4 → 1/3
{ let white = 0, AA = 0; for (const p of [[1, 1], [1, 0], [0, 1], [0, 0]]) for (const q of [[1, 1], [1, 0], [0, 1], [0, 0]]) { const a = p[0] + q[0], b = p[1] + q[1]; if (G.TWO.domep(a, b) === 0) { white++; if (a === 2) AA++; } } ok(white === 12 && AA === 4 && HANDS.domep.lines[2].a === '1/3', `12 : 3 : 1 흰 ${white}칸 중 AA ${AA}칸 = 1/3 (분모는 흰 12)`); }
// 우성 치사: 살아 태어난 것 중 노랑 2/3
{ const c = G.counts('lethal'); ok(c[0] / (c[0] + c[1]) === 2 / 3 && HANDS.lethal.lines[1].a === '2/3', '노랑 생쥐 A^ya × A^ya: 살아난 것 중 노랑 2/3'); }
// 연관: 배우자 빈도
{ const t = G.gametes('trans', .2), c = G.gametes('cis', .2), c4 = G.gametes('cis', .2);
  ok(near(t.ab, .1) && near(t.Ab, .4) && near(c.ab, .4) && near(c.AB + c.ab + c.Ab + c.aB, 1), '20 cM: 상반 ab = r/2 = 10 % · 상인 ab = (1 − r)/2 = 40 %');
  ok(near(t.ab * t.ab, .01) && near(c4.ab * c4.ab, .16) && near(.25 * .25, 1 / 16), '자가교배 aabb = (ab)²: 상반 1 % · 상인 16 % · 독립 1/16');
  ok(ratioOf(HANDS.trans.lines[1].a)[0] === 10 && ratioOf(HANDS.trans.lines[2].a)[0] === 1 && HANDS.trans.lines[2].d.includes('16 %'), '상반 줄: 10 % · 1 % (함정 16 % = 상인 값)'); }
// 검정교배 자손 Ab 42 · aB 44 · AB 8 · ab 6 → 많은 둘이 Ab · aB = 상반, 재조합 14 cM(12-15-bio-16)
{ const g = { Ab: 42, aB: 44, AB: 8, ab: 6 }, s = Object.keys(g).sort((a, b) => g[b] - g[a]), par = s.slice(0, 2).sort().join(','), r = (g[s[2]] + g[s[3]]) / 100; ok(par === 'Ab,aB' && near(r, .14), `많은 두 무리 ${par} → 상반 · 재조합 ${r * 100} cM`); }
// 3점 검정교배(12-14-bio-07 · 12-16-bio-pm-17): 가운데 · 거리
{ const t = G.three({ abc: 400, '+++': 390, 'a++': 70, '+bc': 60, 'ab+': 40, '++c': 30, 'a+c': 6, '+b+': 4 }, ['a', 'b', 'c']);
  ok(t.mid === 'b' && t.order.join('') === 'abc' && near(t.d1, 14) && near(t.d2, 8) && near(t.ends, 22) && near(t.direct, 20), `3점: 가운데 b · a–b ${t.d1} · b–c ${t.d2} · 양 끝 ${t.ends} cM (직접 세면 ${t.direct})`);
  ok(t.dco.sort().join(',') === '+b+,a+c', '가장 적은 두 무리(a+c · +b+)가 이중교차형'); }
{ const t = G.three({ ABC: 395, abc: 395, Abc: 45, aBC: 45, ABc: 55, abC: 55, AbC: 5, aBc: 5 }, ['A', 'B', 'C']); ok(t.mid === 'B' && near(t.d1, 10) && near(t.d2, 12) && near(t.ends, 22), `3점: A–B–C · 10 + 12 = ${t.ends} cM`); }
ok(near(G.interference(5, .1, .2, 1000), .75) && near(G.coincidence(5, .1, .2, 1000), .25), '간섭: 기대 이중교차 0.1 × 0.2 × 1000 = 20 · 일치계수 5/20 = 0.25 · 간섭 0.75(12-19-bio-18)');
ok(near(G.outerNoInterference(.1, .2), .26), '간섭이 없을 때 양 끝만 보면 0.1 + 0.2 − 2(0.02) = 26 %(12-18-bio-01)');
// 하디-바인베르크
ok(near(G.carrierFromAffected(1 / 10000), .0198) && Math.abs(G.carrierFromAffected(1 / 10000) - 1 / 50) < .001, 'q² = 1/10,000 → q = 1/100 → 보인자 2pq ≈ 1/50(12-16-bio-13)');
ok(near(G.carrierFromAffected(1 / 400), .095), 'q² = 1/400 → 2pq = 0.095(12-16-bio-pm-15)');
{ const q = .08; ok(near(q * q, .0064) && near(2 * (1 - q) * q, .1472), 'X 연관: 남자 8 % = q → 여자 환자 0.64 % · 보인자 14.72 %(12-14-bio-10)'); }
{ const q1 = G.recessiveLethal(.25, 1); ok(near(q1, .2) && near(q1 * q1, .04), 'aa 가 모두 죽으면 q 0.25 → 0.2, aa 4 %(12-11-bio-14)'); let q = .25, okp = true; for (let g = 1; g <= 6; g++) { const nq = G.recessiveLethal(q, 1); okp = okp && near(1 / nq, 1 / q + 1, 1e-9); q = nq; } ok(okp, '열성 치사: 1/q 가 세대마다 1 씩 커진다(반으로 줄지 않는다)'); }
{ const [a, b, c] = G.hw(.75); ok(near(a * 16, 9) && near(b * 16, 6) && near(c * 16, 1) && near(b * b, 4 * a * c), 'p = 0.75: p² : 2pq : q² = 9 : 6 : 1 · (2pq)² = 4p²q²'); }
// 확률(11 묶음)
ok(near(G.choose(4, 2) * (3 / 4) ** 2 * (1 / 4) ** 2, 27 / 128), '정확히 두 형질만 우성(4쌍): C(4,2) × (¾)² × (¼)² = 27/128(12-16-bio-pm-19)');
ok(near(.5 * .8, .4) && HANDS.tc4.lines[2].a === '0.4', '침투도 80 %: ½ × 0.8 = 0.4(12-16-bio-pm-16)');
ok(near(.25 * .25 + .75 * .75, 5 / 8), '열성 P · 우성 Q 중 정확히 하나: ¼ × ¼ + ¾ × ¾ = 5/8(12-19-bio-19)');
ok(near((.5 * .5) * (.5 * .5) * .25, 1 / 64), '사촌혼 aa: 사촌 각각 보인자 ¼ × ¼ × ¼ = 1/64(12-18-bio-18)');
{ const L = HANDS.di.lines[2]; ok(L.a === 'aa ¼ · B_ ¾', '우성 질환 아픈 칸 ¾ · 열성 질환 ¼'); }

// 3) 족보 판정
for (const id of ids.filter(id => HANDS[id].r)) {
  const h = HANDS[id]; let scales = 0;
  for (let s = 1; h.r.every(v => v * s <= 15); s++) { const cs = C(h.r.map(v => v * s)), j = CORE.judge(CORE.shuffle(cs.slice(), { rs: s + 3 }), 5); scales++; ok(j.id === id && j.r.join(':') === h.r.map(v => v * s).join(':'), `${id} × ${s}: ${h.r.map(v => v * s).join(' · ')} → ${j.id} (${j.r.join(':')})`); }
  ok(scales >= 1, id + ': 눈금 15 안에서 이룰 수 있음');
}
// 눈금 1 ~ 5장 모든 조합: 족보는 하나뿐이고, 비율이 같다
{ let combos = 0, wrong = 0; const rec = (start, arr) => { if (arr.length) { combos++; const j = CORE.judge(C(arr), 5); if (j.id !== 'none' && CORE.keyOf(arr) !== CORE.keyOf(HANDS[j.id].r)) wrong++; } if (arr.length === 5) return; for (let v = start; v <= 15; v++) rec(v, arr.concat(v)); }; rec(1, []); ok(wrong === 0 && combos > 10000, `눈금 조합 ${combos}가지: 판정이 비율과 어긋난 것 ${wrong}`); }
ok(CORE.judge(C([9, 3, 4]), 1).id === 'none' && CORE.judge(C([9, 3, 4]), 1).locked === 'rec', '1판에서 9 : 3 : 4 는 아직 안 열림(locked)');
ok(CORE.judge(C([12, 4]), 1).id === 'dom' && CORE.judge(C([6, 3]), 1).id === 'lethal' && CORE.judge(C([2, 4, 2]), 1).id === 'inc' && CORE.judge(C([7, 7]), 1).id === 'tc1', '눈금을 키워도 같은 비(12 · 4 = 3 : 1 · 6 · 3 = 2 : 1)');
ok(CORE.judge(C([[3], [1, 'AB']]), 5).id === 'dom', '꼴이 다른 카드를 섞으면 눈금만 센다');
const L4 = (a, b, c, d) => C([[a[0], a[1]], [b[0], b[1]], [c[0], c[1]], [d[0], d[1]]]);
{ const j = CORE.judge(L4([4, 'AB'], [4, 'ab'], [1, 'Ab'], [1, 'aB']), 4); ok(j.id === 'cis' && j.x.cM === 20, '많은 둘 AB · ab → 상인 · 재조합 2/10 = 20 cM'); }
{ const j = CORE.judge(L4([1, 'AB'], [9, 'Ab'], [9, 'aB'], [1, 'ab']), 4); ok(j.id === 'trans' && j.x.cM === 10, '많은 둘 Ab · aB → 상반 · 2/20 = 10 cM'); }
ok(CORE.judge(L4([4, 'AB'], [4, 'Ab'], [1, 'aB'], [1, 'ab']), 4).id === 'none', '많은 둘이 맞선 짝(AB · ab 또는 Ab · aB)이 아니면 연관 아님');
ok(CORE.judge(L4([4, 'AB'], [4, 'ab'], [4, 'Ab'], [4, 'aB']), 4).id === 'tc4', '넷이 같으면 독립 검정교배 1 : 1 : 1 : 1');
ok(CORE.judge(L4([9, 'AB'], [4, 'ab'], [1, 'Ab'], [1, 'aB']), 4).id === 'none', '부모형 둘의 수가 다르면(9 · 4) 연관으로 치지 않는다');
ok(CORE.judge(L4([4, 'AB'], [4, 'ab'], [1, 'Ab'], [1, 'aB']), 3).id === 'none', '3판에서는 연관이 아직 안 열림');
ok(CORE.judge(C([[4, 'AB'], [4, 'AB']]), 4).same && CORE.judge(C([[4, 'AB'], [4, 'AB']]), 4).id === 'none', '같은 꼴 두 장은 한 무리라 족보가 안 됨');
for (const [x, y, z, p] of [[9, 6, 1, .75], [1, 2, 1, .5], [4, 4, 1, 2 / 3], [1, 6, 9, .25], [9, 12, 4, .6]]) { const j = CORE.judge(C([[x, 'AA'], [y, 'Aa'], [z, 'aa']]), 4); ok(j.id === 'hw' && near(j.x.p, p) && near(y * y, 4 * x * z), `집단 AA ${x} · Aa ${y} · aa ${z} → 하디-바인베르크 p = ${Math.round(p * 100) / 100}`); }
ok(CORE.judge(C([[4, 'AA'], [4, 'Aa'], [4, 'aa']]), 4).id !== 'hw', '(Aa)² ≠ 4 × AA × aa 이면 평형이 아님');
ok(CORE.judge(C([[9, 'AA'], [6, 'Aa'], [1, 'aa']]), 3).id === 'add', '3판에서 집단 9 · 6 · 1 은 눈금만 세어 9 : 6 : 1');
ok(CORE.judge(C([[3, '♀1'], [3, '♂0']]), 5).id === 'criss' && CORE.judge(C([[3, '♀1'], [3, '♂1']]), 5).id === 'tc1', '♀ 우성형 · ♂ 열성형 1 : 1 = 엇갈림 (♂ 도 우성형이면 그냥 1 : 1)');
ok(CORE.judge(C([[2, '♀1'], [1, '♂1'], [1, '♂0']]), 5).id === 'morgan', '♀ 우성형 2 : ♂ 우성형 1 : ♂ 열성형 1 = X 연관 수컷만');
ok(CORE.judge(C([[3, '♂1'], [1, '♂0'], [1, '♀1'], [3, '♀0']]), 5).id === 'sexinf' && CORE.judge(C([[3, '♂1'], [1, '♂0'], [3, '♀1'], [1, '♀0']]), 5).id !== 'sexinf', '♂ 3 : 1 · ♀ 1 : 3 = 종성 (딸도 3 : 1 이면 아님)');

// 4) 점수표
const run0 = (helpers, lv) => ({ helpers: helpers || [], lv: lv || {} });
const sc = (id, ns, o, run) => CORE.score(run || run0(), Object.assign({ id, cards: C(ns), call: 'ok' }, o)).total;
ok(sc('dom', [12, 4]) === (15 + 16) * 2 * RULE.bonus, '3 : 1 (12 · 4): (칩 15 + 눈금 16) × 배수 2 × 이름 덤 2 = 124');
ok(sc('dom', [12, 4], { call: 'bad' }) === (15 + 16) * 2, '이름을 틀리면 덤 없이 62');
ok(sc('none', [12, 3], { call: '' }) === 5 + 12, '족보 없음: 가장 큰 카드 하나만 (5 + 12) × 1');
ok(sc('di', [9, 3, 3, 1], { call: 'auto' }) === (50 + 16) * 5 * 2, '익힌 족보는 부르지 않아도 덤: 9 : 3 : 3 : 1 = 66 × 5 × 2 = 660');
ok(sc('rec', [9, 3, 4], {}, run0(['epi'])) === (45 + 16) * (4 + 3) * 2, '가림막: 9 : 3 : 4 배수 +3 → 61 × 7 × 2 = 854');
ok(sc('di', [9, 3, 3, 1], {}, run0(['sixteen'])) === 66 * 9 * 2 && sc('dom', [3, 1], {}, run0(['sixteen'])) === (15 + 4) * 2 * 2, '열여섯 칸: 눈금 합 16 이면 배수 +4 (3 · 1 은 아님)');
ok(sc('criss', [[3, '♀1'], [3, '♂0']], {}, run0(['male'])) === (40 + 3 + 6) * 4 * 2, '수컷 무리: ♂ 카드 칩 ×2 → (40 + 3 + 6) × 4 × 2 = 392');
ok(sc('dom', [3, 1], {}, run0(['small'])) === (15 + 4 + 15) * 2 * 2 && sc('dom', [12, 4], {}, run0(['big'])) === 31 * 3 * 2, '작은 무리(눈금 1 마다 칩 +15) · 큰 무리(9 이상마다 배수 +1)');
ok(sc('dom', [3, 1], {}, run0(['call'])) === 19 * 5 * 2 && sc('dom', [3, 1], { call: 'bad' }, run0(['call'])) === 19 * 2, '또렷한 이름: 맞히면 배수 +3, 틀리면 없음');
ok(sc('dom', [3, 1], { fresh: true }, run0(['fresh'])) === 19 * 4 * 2 && sc('dom', [3, 1], { fresh: false }, run0(['fresh'])) === 19 * 2 * 2, '첫 만남: 처음 내는 족보 배수 ×2');
ok(sc('dom', [3, 1], { prev: 'dom' }, run0(['twice'])) === 19 * 4 * 2 && sc('dom', [3, 1], { prev: 'inc' }, run0(['twice'])) === 76, '한 우물: 바로 앞과 같으면 배수 ×2');
ok(sc('dom', [3, 1], { last: true }, run0(['last'])) === 152, '마지막 한 수: 배수 ×2');
ok(sc('lethal', [2, 1], {}, run0(['lethal'])) === (20 + 3 + 50) * 4 * 2, '노란 쥐: 2 : 1 이면 칩 +50 · 배수 +2');
ok(sc('tc1', [4, 4], {}, run0(['tcbox'])) === (10 + 8 + 40) * 2 * 2 && sc('cis', [[4, 'AB'], [4, 'ab'], [1, 'Ab'], [1, 'aB']], {}, run0(['tcbox', 'link'])) === (60 + 10 + 40) * 12 * 2, '검정교배 상자 칩 +40 · 붙은 짝 연관 배수 ×2');
ok(sc('comp', [9, 7], {}, run0(['shape'])) === (30 + 16) * 6 * 2 && sc('hw', [[9, 'AA'], [6, 'Aa'], [1, 'aa']], {}, run0(['pop'])) === (55 + 16 + 60) * 5 * 2, '모양 셈(9 : 7 배수 +3) · 집단 조사(칩 +60)');
ok(sc('tc1', [4, 4], { boss: 'pair' }) === 18 && sc('dom', [3, 1], { boss: 'once', again: true }) === 19, '짝 심사관 · 한 번 심사관: 배수 1(이름 덤까지 지운다)');
ok(sc('dom', [12, 4], {}, run0([], { dom: 2 })) === (15 + 20 + 16) * (2 + 2) * 2, '연구 2단계: 칩 +10 × 2 · 배수 +1 × 2');
// 드문 족보일수록 기본 점수가 크다: 장 수가 같은 묶음끼리 비교
const val = id => HANDS[id].chips * HANDS[id].mult; ok(val('di') > val('tc4') && val('di') > val('dup') && val('rec') > val('sup') && val('sexinf') > val('morgan') && val('morgan') > val('criss') && val('cis') >= val('hw') && val('inc') > val('dom') && val('dom') > val('tc1'), '네 장 > 세 장 > 두 장 족보');

// 5) 판의 흐름
{ const r = CORE.newRun(1, 11); ok(r.phase === 'play' && r.B.hand.length === 8 && r.B.hands === 4 && r.B.discards === 3 && r.money === 0, '1판: 바로 첫 심사 · 손 8 · 내기 4 · 버리기 3');
  const h0 = r.B.hand.map(c => c.u), d = CORE.discard(r, h0.slice(0, 3)); ok(d.ok && r.B.discards === 2 && r.B.hand.length === 8 && h0.slice(0, 3).every(u => !r.B.hand.some(c => c.u === u)), '버리기: 셋을 버리고 셋을 받는다');
  ok(!CORE.discard(r, r.B.hand.slice(0, 6).map(c => c.u)).ok, '여섯 장은 못 버린다');
  const p = CORE.play(r, [r.B.hand[0].u]); ok(p.ok && r.B.hands === 3 && r.B.hand.length === 8 && r.tally.hands === 1, '내기: 내기 하나를 쓰고 손을 채운다');
  r.B.score = r.B.goal; r.B.state = 'won'; r.phase = 'won'; const pay = CORE.cashOut(r); ok(pay.total === REWARD[0] + 3 && r.money === pay.total && r.phase === 'shop' && r.blind === 1, `상금 ${REWARD[0]} + 남은 내기 3 = ${pay.total} → 장터`);
  ok(r.shop.items.length === 5 && r.shop.items.filter(i => i.t === 'help').length === 2 && r.shop.items.filter(i => i.t === 'card').length === 2 && r.shop.items.filter(i => i.t === 'study').length === 1, '장터: 도우미 둘 · 무리 카드 둘 · 연구 하나');
  r.money = 20; const hi = r.shop.items.findIndex(i => i.t === 'help'), cost = r.shop.items[hi].cost, b1 = CORE.buy(r, hi); ok(b1.ok && r.helpers.length === 1 && r.money === 20 - cost && !CORE.buy(r, hi).ok, '도우미를 사면 돈이 줄고 다시는 못 산다');
  const ci = r.shop.items.findIndex(i => i.t === 'card'), n0 = r.deck.length; CORE.buy(r, ci); ok(r.deck.length === n0 + 1, '무리 카드를 사면 덱에 더해진다');
  const si = r.shop.items.findIndex(i => i.t === 'study'), sid = r.shop.items[si].id; CORE.buy(r, si); ok(CORE.level(r, sid) === 1, '연구: 그 족보가 한 단계 오른다');
  const m0 = r.money, rc = CORE.rerollCost(r); CORE.reroll(r); ok(r.money === m0 - rc && CORE.rerollCost(r) === rc + 1, '다시 뽑기는 할 때마다 1 씩 비싸진다');
  const t0 = r.deck.length, m1 = r.money; ok(CORE.trim(r, r.deck[0].u).ok && r.deck.length === t0 - 1 && r.money === m1 - PRICE.trim, '다듬기: 한 장을 빼고 돈 2');
  r.money = 0; ok(CORE.reroll(r).why === 'money' && CORE.trim(r, r.deck[0].u).why === 'money', '돈이 없으면 못 한다');
  r.helpers = ['small', 'big', 'call', 'fresh']; r.money = 99; r.shop.items = [{ t: 'help', k: 'last', cost: 5 }]; ok(CORE.buy(r, 0).why === 'full', '도우미는 넷까지');
  ok(CORE.drop(r, 'small') && r.helpers.length === 3, '도우미 내보내기'); }
{ const r = CORE.newRun(2, 5); ok(r.phase === 'shop' && r.money === 5 && !r.B, '2판: 장터부터 · 돈 5'); CORE.leave(r); ok(r.phase === 'play' && r.B.goal === ANTES[1].goal[0], '장터를 나가면 첫 심사'); r.blind = 2; CORE.startBlind(r); ok(r.B.boss === 'narrow' && r.B.hand.length === 7, '좁은 손 심사관: 손 7장'); r.helpers = ['hand']; CORE.startBlind(r); ok(r.B.hand.length === 8, '넓은 손이 있으면 7 + 1'); }
{ const r = CORE.newRun(5, 5); CORE.leave(r); r.blind = 2; CORE.startBlind(r); ok(r.B.boss === 'tight' && r.B.discards === 1, '빠듯한 심사관: 버리기 1번'); }
{ const r = CORE.newRun(4, 9); CORE.leave(r); r.blind = 2; CORE.startBlind(r); r.B.goal = 1e9; r.B.hand = C([3, 1, 3, 1, 9, 9, 9, 9]); const a = CORE.play(r, [500, 501], 'ok'); r.B.hand = C([3, 1, 2, 2, 9, 9, 9, 9]); const b = CORE.play(r, [500, 501], 'ok'); ok(r.B.boss === 'once' && a.s.total === 19 * 2 * 2 && b.s.total === 19, '한 번 심사관: 두 번째 3 : 1 은 배수 1'); }
// 틀린 족보는 곧 다시 온다: 다음 손에 그 비를 이룰 카드를 더미 위로 올린다
const again = call => { const r = CORE.newRun(1, 21); r.B.goal = 1e9; r.B.hand = C([12, 4, 2, 2, 2, 2, 2, 2]); r.B.draw = [5, 5, 5, 5, 5, 5, 5, 5, 9, 3].map((n, i) => ({ u: 700 + i, n })); CORE.play(r, [500, 501], call); return r; };
{ const r = again('bad'), j = CORE.best(r); ok(j.id === 'dom' && r.B.hand.some(c => c.n === 9) && r.B.hand.some(c => c.n === 3), '이름을 틀린 3 : 1 은 다음 손에 다시 온다(더미 깊이 있던 9 · 3 을 올림): ' + r.B.hand.map(c => c.n).join(',')); }
{ const r = again('ok'), j = CORE.best(r); ok(j.id !== 'dom' && !r.B.hand.some(c => c.n === 9), '맞히면 더미 차례 그대로(손에 3 : 1 없음): ' + r.B.hand.map(c => c.n).join(',')); }
ok(CORE.stars({ ante: 1, over: 'clear', tally: { wrong: 0, peek: 0, hands: 6 } }) === 3 && CORE.stars({ ante: 1, over: 'clear', tally: { wrong: 1, peek: 0, hands: 9 } }) === 1 && CORE.stars({ ante: 1, over: 'lost', tally: {} }) === 0, '별: 깸 · 도움 없이 · 내기 7번 안에');

// 6) 이름 부르기(간격 반복)
{ const mem = {};
  ok(CORE.callFor('rec', mem).kind === 'first', '처음 보는 족보는 이름을 보여 준다');
  CORE.seeFirst(mem, 'rec'); ok(JSON.stringify(CORE.callFor('rec', mem)) === '{"kind":"ask","i":0}', '그다음은 이름(0번 줄)을 부른다');
  CORE.answer(mem, 'rec', 0, true); ok(CORE.callFor('rec', mem).i === 0, '한 번 맞혀서는 아직 이름');
  CORE.answer(mem, 'rec', 0, true); ok(CORE.mastered(mem, 'rec') && CORE.callFor('rec', mem).i === 1, '두 번 맞히면 익힘 → 다음 줄(검정교배)');
  CORE.answer(mem, 'rec', 1, false); ok(mem['rec#1'].miss === 1 && mem['rec#1'].box === 0 && CORE.callFor('rec', mem).i === 1, '틀린 줄은 그대로 다시');
  CORE.answer(mem, 'rec', 1, true); CORE.answer(mem, 'rec', 1, true); ok(CORE.callFor('rec', mem).kind === 'auto', '줄을 다 익히면 부르지 않는다(덤은 그대로)');
  ok(JSON.stringify(CORE.callFor('rec', mem, { mask: true })) === '{"kind":"ask","i":0}' && CORE.callFor('dup', {}, { mask: true }).kind === 'ask', '가림 심사관: 익힌 것 · 처음 보는 것도 이름을 부른다');
  const m2 = {}; CORE.seeFirst(m2, 'trans'); CORE.answer(m2, 'trans', 0, true); CORE.answer(m2, 'trans', 0, true); CORE.answer(m2, 'trans', 1, true); CORE.answer(m2, 'trans', 2, false); ok(CORE.callFor('trans', m2).i === 2, '틀린 줄이 덜 익은 줄보다 먼저');
  const run = { rs: 3 }; for (const id of ids) HANDS[id].lines.forEach((L, i) => { const o = CORE.options(run, id, i); ok(o.length === 3 && o.includes(L.a) && L.d.every(d => o.includes(d)), `${id}#${i}: 보기 셋`); }); }

// 7) 가상 손: 족보를 알면 깨고, 모르면 못 깬다. 장터의 고르기가 판을 가른다
for (const a of ANTES) {
  const k = rate(a.id, 120, 'know'), g = rate(a.id, 120, 'guess'), b = rate(a.id, 60, 'blind'), s = a.id > 1 ? rate(a.id, 120, 'noshop') : null;
  ok(k.win >= (a.id <= 3 ? .93 : .78), `${a.id}판: 족보 · 이름을 다 아는 손이 깬다 ${Math.round(k.win * 100)}%`);
  ok(b.win <= .05, `${a.id}판: 족보를 모르고 막 내면 못 깬다 ${Math.round(b.win * 100)}%`);
  ok(g.win <= k.win && (a.id === 1 ? g.win >= .9 : true), `${a.id}판: 이름을 찍으면 덜 깬다 ${Math.round(g.win * 100)}%${a.id === 1 ? ' (연습판은 거의 다 깬다)' : ''}`);
  if (s) ok(s.win < k.win - .2, `${a.id}판: 장터에서 안 사면 훨씬 덜 깬다 ${Math.round(s.win * 100)}% < ${Math.round(k.win * 100)}%`);
  ok(k.hands >= 5 && k.hands <= 10.5, `${a.id}판: 아는 손이 쓰는 내기 ${k.hands.toFixed(1)}번(심사마다 2 ~ 3번)`);
}

console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
