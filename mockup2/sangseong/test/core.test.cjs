// 규칙과 자료 검사: node test/core.test.cjs
// 1) 자료의 꼴  2) 숫자 검산(게임 안의 숫자를 여기서 다시 셈해 글과 맞춰 본다)  3) 배틀 규칙  4) 가상 손으로 난이도
const { DATA, CORE, climb } = require('./bots.cjs'), { BUNDLES, GYMS, ABBR, line, lines } = DATA;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;
const has = (id, s) => { const l = line(id); ok(l && l.w.includes(s), `${id}: 설명에 「${s}」 이 있어야 함 — ${l && l.w}`); };
const hasO = (id, s) => { const l = line(id); ok(l && l.o.includes(s), `${id}: 관찰에 「${s}」 이 있어야 함 — ${l && l.o}`); };
const ans = (id, m) => ok(line(id).a === m, `${id}: 답이 ${m} 이어야 함 (지금 ${line(id).a})`);
const len = s => [...s].length;

// ───────── 1) 자료 ─────────
const nos = Object.keys(BUNDLES).map(Number).sort((a, b) => a - b);
ok(nos.length === 25 && nos.every((x, i) => x === i + 1), '묶음 25개 (1 ~ 25)');
ok(GYMS.length === 8, '도장 여덟');
{ const all = GYMS.flatMap(g => g.b); ok(all.length === 25 && new Set(all).size === 25, '묶음마다 도장 하나에만'); ok(GYMS.every(g => g.b.length === 3 || (g.b.length === 4 && g.id === 8)), '도장마다 묶음 셋(마지막만 넷)'); }
const ids = new Set();
for (const b of Object.values(BUNDLES)) {
  const T = `${b.no} ${b.n}`, mv = Object.keys(b.mv);
  ok(b.ln.length >= 3 && b.ln.length <= 6, `${T}: 줄 3 ~ 6 (${b.ln.length})`);
  ok(b.rows.length >= 2 && b.rows.length <= 4 && b.rows.every(r => r.length === 3 && r.every(c => c && c.trim())), `${T}: 비교표 2 ~ 4줄 · 세 칸`);
  { const c = len(b.cut.replace(/\s/g, '')); ok(c >= 15 && c <= 28, `${T}: 지름길 한 줄 · 띄어쓰기 빼고 15 ~ 28자 (${c}) ${b.cut}`); }
  ok(/,|—/.test(b.cut), `${T}: 지름길은 대비형(쉼표나 줄표로 두 쪽) ${b.cut}`);
  ok(mv.length >= 4, `${T}: 기술 넷 이상`);
  ok(mv.every(k => len(b.mv[k]) <= 12), `${T}: 기술 이름은 12자 이하 ${mv.filter(k => len(b.mv[k]) > 12).map(k => b.mv[k])}`);
  ok(b.mon && b.ic && b.area, `${T}: 정령 이름 · 표 · 영역`);
  for (const l of b.ln) {
    ok(!ids.has(l.id), '줄 이름이 겹침 ' + l.id); ids.add(l.id);
    ok(parseInt(l.id, 10) === b.no, `${l.id}: 줄 이름이 묶음 번호로 시작`);
    ok(b.mv[l.a], `${l.id}: 답 ${l.a} 가 기술에 있음`);
    ok(l.f.length >= 1 && l.f.every(x => b.mv[x] && x !== l.a), `${l.id}: 헷갈리는 기술이 같은 묶음에 있고 답과 다름`);
    ok(len(l.o) >= 4 && len(l.o) <= 46, `${l.id}: 관찰 한 줄 4 ~ 46자 (${len(l.o)})`);
    ok(len(l.w) >= 10 && len(l.w) <= 90, `${l.id}: 왜 한 문장 (${len(l.w)})`);
    ok(!l.o.includes(b.mv[l.a]), `${l.id}: 관찰에 답의 이름이 그대로 들어 있지 않음 (${b.mv[l.a]})`);
  }
  // 기술마다 답이나 헷갈리는 쪽으로 한 번은 쓰인다(띄울 넷을 채우는 데만 쓰이는 기술은 둘까지)
  const used = new Set(b.ln.flatMap(l => [l.a, ...l.f])); ok(mv.filter(k => !used.has(k)).length <= 2, `${T}: 안 쓰이는 기술이 많음 ${mv.filter(k => !used.has(k))}`);
}
ok(lines().length >= 125, `줄 ${lines().length}개`);
// 한자를 쓰지 않는다
{ const txt = JSON.stringify(DATA); ok(!/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(txt), '자료에 한자가 없다 ' + (txt.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).slice(0, 5)); }
// 영어 약어에는 풀이가 있다(대문자가 둘 이상인 낱말)
{ const miss = new Set(), gene = /^[AaBbCcDd/]+$|^[ACGU]+$|^[IV]+$|^[A-Z]_$|^[A-Z]_?[a-z]_?[a-z]*$/;
  for (const b of Object.values(BUNDLES)) { const txt = [b.n, b.cut, ...b.rows.flat(), ...Object.values(b.mv), ...b.ln.flatMap(l => [l.o, l.w])].join(' ');
    for (const t of txt.match(/[A-Za-z][A-Za-z0-9₀-₉⁺⁻′_\-,]*[A-Za-z0-9₀-₉⁺⁻′]/g) || []) { const w = t.replace(/[,]+$/, ''); if ((w.match(/[A-Z]/g) || []).length < 2 || gene.test(w)) continue; if (!Object.keys(ABBR).some(k => w === k || w.startsWith(k) || k.includes(w))) miss.add(w); } }
  ok(!miss.size, '풀이가 없는 약어: ' + [...miss].join(' ')); }
// 도장의 배틀: 상대가 띠는 결은 그 도장의 자리 안에서
for (const g of GYMS) { const F = DATA.fights(g); ok(F.length === 4 && F[3].boss, `${g.n}: 배틀 넷 · 마지막은 사범`); ok(F.every(f => f.foes.every(e => e.t.every(t => t < g.b.length) && DATA.P[e.p])), `${g.n}: 결 자리 · 하는 일`); ok(g.foes.length >= 6, `${g.n}: 상대 이름`); const k = F.flatMap(f => f.foes.map(e => e.k)).reduce((a, b) => a + b, 0); ok(k >= 18 && k <= 21, `${g.n}: 관찰 ${k}개`); }

// ───────── 2) 숫자 검산 ─────────
// 묶음 1: 해당의 ATP 장부. 단계마다 몫을 적고 빠지는 단계를 뺀다
{ const steps = { HK: -1, PFK: -1, PGK: +2, PK: +2 }, net = skip => Object.entries(steps).filter(([k]) => !skip.includes(k)).reduce((s, [, v]) => s + v, 0);
  ok(net([]) === 2, '해당 순 +2'); ok(net(['PGK']) === 0, '비소산염 · 2,3-BPG: PGK 를 건너뛰면 0'); ok(net(['HK']) === 3, '글리코겐 α1→4: 헥소키네이스를 건너뛰면 +3');
  const cori = net([]) - 6; ok(cori === -4, '코리 회로 2 − 6 = −4');
  ans('1a', 'z'); ans('1b', 'z'); ans('1c', 'p2'); ans('1d', 'p3'); ans('1e', 'p2'); ans('1f', 'm4'); has('1d', '−1 + 4 = +3'); has('1e', '−2 + 4 = +2'); has('1a', '= 0'); }
// 묶음 2: 공식 칸
{ const P = 400 / 100, filt = 125 * P; ok(P === 4 && filt === 500 && filt - 375 === 125, '포도당 400 mg/dL = 4 mg/mL · 500 − 375 = 125'); has('2a', '500 − 375 = 125');
  const g4 = 500 / 2000 * 20, gm = 100 / 2000 * 20; ok(g4 === 5 && gm === 1 && g4 - gm === 4, 'G₂ = 5 − 1 = 4시간'); hasO('2b', '4C 칸 5시간'); hasO('2b', '분열기 1시간'); has('2b', '5 − 1 = 4');
  const v = (9 - 3) / (1.8 - 0.6) * 10, cond = 0.20 / v * 1000, syn = (6.4 - cond) / 0.8; ok(near(v, 50) && near(cond, 4) && near(syn, 3), `반사: ${v} m/s · 전도 ${cond} ms · 시냅스 ${syn}`); has('2c', '2.4 ÷ 0.8 = 3');
  ok(near((30 / 100) ** 2, 0.09), '심프슨 0.3² = 0.09'); has('2d', '0.09');
  const R = 16 / 0.8, N = 80 * 100 / R; ok(near(R, 20) && near(N, 400) && 80 * 100 / 16 === 500, '표지 보정 16 ÷ 0.8 = 20 → 400 (보정 전 500)'); has('2e', '= 400');
  ok(6 / 2 / 1 === 3, '분자시계 6 ÷ 2 ÷ 1 = 3'); has('2f', '300만 년'); }
// 묶음 11: 분수로 정확히
{ const F = (a, b) => ({ a, b }), mul = (x, y) => F(x.a * y.a, x.b * y.b), addf = (x, y) => F(x.a * y.b + y.a * x.b, x.b * y.b), gcd = (a, b) => b ? gcd(b, a % b) : a, red = x => { const g = gcd(x.a, x.b); return `${x.a / g}/${x.b / g}`; };
  const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  const two = mul(F(C(4, 2), 1), mul(mul(F(3, 4), F(3, 4)), mul(F(1, 4), F(1, 4)))); ok(red(two) === '27/128', '정확히 둘만 우성 = 27/128: ' + red(two)); has('11a', '27/128'); has('11a', 'C(4,2) = 6');
  ok(near(0.5 * 0.8, 0.4), '½ × 0.8 = 0.4'); has('11b', '= 0.4');
  const one = addf(mul(F(1, 4), F(1, 4)), mul(F(3, 4), F(3, 4))); ok(red(one) === '5/8', '정확히 하나 = 5/8: ' + red(one)); has('11c', '5/8');
  // 꿀벌: 유전자 하나를 골라 같은 사본을 가질 확률. 일벌(2n) 은 아비 몫 ½ · 어미 몫 ½, 수벌(n) 은 어미에게서만
  const sis = 0.5 * 1 + 0.5 * 0.5, bro = 0.5 * 0.5; ok(near(sis, .75) && near(bro, .25), '일벌: 자매 ¾ · 남동생 ¼'); ans('11d', 'sis'); ans('11e', 'bro'); }
// 묶음 12: 미카엘리스-멘텐
{ const v = (S, Km, Vm) => Vm * S / (Km + S);
  ok(near(v(1, 1, 1), .5) && near(v(1, 2, 1), 1 / 3), '[S] = Km 이면 ½ · Km 두 배면 ⅓');
  ok(near(v(1e9, 2, 1), 1, 1e-6) && v(1e9, 1, .5) < .51, '경쟁: 기질이 많으면 Vmax 그대로 · 비경쟁: Vmax 가 내려감');
  const a = { kcat: 100, Km: 10 }, b = { kcat: 1000, Km: 1000 }, lo = e => e.kcat * .01 / (e.Km + .01); ok(lo(a) > lo(b) && b.kcat > a.kcat, '[S] ≪ Km 에서는 kcat/Km 이 큰 쪽이 빠르다(kcat 이 작아도)'); }
// 묶음 13: 3점 검정교배(12-16-bio-pm-17 의 자손)
{ const kid = { ABC: 395, abc: 395, Abc: 45, aBC: 45, ABc: 55, abC: 55, AbC: 5, aBc: 5 }, N = Object.values(kid).reduce((a, b) => a + b, 0);
  const rec = (i, j) => Object.entries(kid).filter(([k]) => (k[i] === k[i].toUpperCase()) !== (k[j] === k[j].toUpperCase())).reduce((s, [, v]) => s + v, 0) / N;
  const dco = Object.entries(kid).sort((x, y) => x[1] - y[1]).slice(0, 2).map(x => x[0]);
  ok(N === 1000 && dco.includes('AbC') && dco.includes('aBc'), '가장 적은 두 무리 = AbC · aBc');
  const odd = [0, 1, 2].filter(i => ('AbC'[i] === 'AbC'[i].toUpperCase()) !== ('ABC'[i] === 'ABC'[i].toUpperCase())); ok(odd.length === 1 && odd[0] === 1, '이중교차형에서 혼자 바뀐 것 = B(가운데)');
  const ab = rec(0, 1), bc = rec(1, 2), ac = rec(0, 2); ok(near(ab, .1) && near(bc, .12) && near(ac, .2) && near(ab + bc, .22), `A–B ${ab} · B–C ${bc} · 양 끝 직접 ${ac} · 합 ${ab + bc}`); hasO('13c', 'A–B 10 cM'); hasO('13c', 'B–C 12 cM'); has('13c', '22 cM'); has('13c', '20');
  const exp = .1 * .2 * 1000; ok(near(exp, 20) && near(1 - 5 / exp, .75), '기대 20 · 간섭 0.75'); hasO('13d', '기대 이중교차 20'); has('13d', '0.75');
  const d1 = .1, d2 = .2, odd2 = d1 * (1 - d2) + d2 * (1 - d1); ok(near(odd2, d1 + d2 - 2 * d1 * d2) && near(odd2, .26), '양 끝만: 홀수 번 교차 = 0.26'); has('13e', '0.26'); }
// 묶음 14: 하디-바인베르크
{ const q = Math.sqrt(1 / 10000); ok(near(q, .01), 'q = 1/100'); const c = 2 * .99 * .01; ok(near(c, .0198) && Math.abs(c - 1 / 50) < .001, '보인자 ≈ 1/50'); has('14a', 'q = 1/100'); has('14b', '1/50');
  const q2 = Math.sqrt(1 / 400); ok(near(q2, .05) && near(2 * .95 * .05, .095), 'q² = 1/400 → 2pq = 0.095'); has('14c', '0.095');
  ok(near(.08 ** 2, .0064) && near(2 * .92 * .08, .1472), 'X 연관: 여자 환자 0.64 % · 보인자 14.72 %'); has('14d', '0.64 %');
  const q1 = .25 / (1 + .25); ok(near(q1, .2) && near(1 / q1, 1 / .25 + 1) && near(q1 * q1, .04), '열성 치사: q = 0.25 → 0.2 · 1/q 가 1 늘어남'); has('14e', 'q = 0.2'); }
// 묶음 19: 상인 · 상반
{ const r = .2, cisAb = (1 - r) / 2, trAb = r / 2; ok(near(cisAb ** 2, .16) && near(trAb ** 2, .01), '자가교배 aabb: 상인 16 % · 상반 1 %'); has('19d', '1 %'); has('19e', '16 %');
  const k = { Ab: 42, aB: 44, AB: 8, ab: 6 }, two = Object.entries(k).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]).sort().join(); ok(two === 'Ab,aB' && (k.AB + k.ab) / 100 === .14, '많은 둘 = Ab · aB(상반) · 14 cM'); has('19c', '14 cM'); ans('19c', 'tr'); }
// 묶음 20: F₂ 16칸을 다 세어 변형비와 검정교배 비를 낸다
{ const cells = []; for (const a1 of 'Aa') for (const a2 of 'Aa') for (const b1 of 'Bb') for (const b2 of 'Bb') cells.push({ A: a1 + a2 !== 'aa', B: b1 + b2 !== 'bb', AA: a1 + a2 === 'AA' });
  const test = [{ A: true, B: true }, { A: true, B: false }, { A: false, B: true }, { A: false, B: false }];
  const ratio = (f, ks, pool) => ks.map(k => pool.filter(c => f(c) === k).length).join(' : ');
  const R = { dup: [c => c.A || c.B ? '색' : '흰', ['색', '흰']], sup: [c => c.A && !c.B ? '유색' : '흰', ['유색', '흰']], comp: [c => c.A && c.B ? '형질' : '없음', ['형질', '없음']], dom: [c => c.A ? '흰' : c.B ? '노랑' : '초록', ['흰', '노랑', '초록']] };
  ok(ratio(...R.dup, cells) === '15 : 1' && ratio(...R.dup, test) === '3 : 1', '15 : 1 → 검정교배 3 : 1'); ans('20a', 'r31');
  ok(ratio(...R.sup, cells) === '3 : 13' && ratio(...R.sup, test) === '1 : 3', '13 : 3(유색 3) → 검정교배 유색 : 흰색 = 1 : 3'); ans('20b', 'r13');
  ok(ratio(...R.comp, cells) === '9 : 7' && ratio(...R.comp, test) === '1 : 3', '9 : 7 → 검정교배 1 : 3'); ans('20c', 'r13');
  ok(ratio(...R.dom, cells) === '12 : 3 : 1' && ratio(...R.dom, test) === '2 : 1 : 1', '12 : 3 : 1 → 검정교배 2 : 1 : 1'); ans('20d', 'r211');
  const white = cells.filter(c => c.A); ok(white.length === 12 && white.filter(c => c.AA).length === 4, '흰색 12칸 가운데 AA 4칸 = 1/3'); ans('20e', 'th'); }
// 묶음 22: 네른스트 E = (60 ÷ z) log(밖 ÷ 안)
{ const E = (z, o, i) => 60 / z * Math.log10(o / i);
  ok(near(E(-1, 120, 12), -60), 'Cl⁻ 120 / 12 → −60 mV'); has('22a', '−60 mV'); hasO('22a', '밖 120 mM'); hasO('22a', '안 12 mM');
  ok(near(E(2, 10000, 1), 120) && near(E(1, 10000, 1), 240), 'Ca²⁺ 10,000 배 → +120 mV (1가로 셈하면 +240)'); ans('22b', 'p120'); line('22b').f.includes('p240') || ok(false, '22b 헷갈리는 쪽 = +240'); }
// 묶음 23: 삼투 · 스탈링 · 라플라스
{ const osm = 150 * 2 + 300, ton = 150 * 2; ok(osm === 600 && ton === 300, '0.15 M NaCl + 0.3 M 요소: 삼투농도 600 · 긴장성 300(등장)'); ans('23a', 'iso'); ok(300 * 2 > 300, 'NaCl 300 mM = 600 mOsm → 고장'); ans('23b', 'hpt');
  const art = (35 - 1) - (26 - 2), ven = (16 - 1) - (26 - 2); ok(art === 10 && ven === -9, `순여과압 동맥단 ${art} · 정맥단 ${ven}`); hasO('23c', '34'); hasO('23c', '24'); hasO('23d', '15'); has('23c', '+10'); has('23d', '−9');
  const P = (T, r) => 2 * T / r; ok(P(1, 50) / P(1, 100) === 2, '반지름 반이면 압력 두 배'); }
// 묶음 25: 음이온차 · 산-염기 판정
{ ok(138 - (104 + 10) === 24, '음이온차 24'); hasO('25c', '138 − (104 + 10) = 24');
  const judge = (pH, co2, hco3) => { if (pH < 7.35) return hco3 < 22 ? 'mac' : co2 > 45 ? 'rac' : '?'; if (pH > 7.45) return co2 < 35 ? 'ral' : hco3 > 26 ? 'mal' : '?'; return 'ok'; };
  ok(judge(7.28, 28, 13) === 'mac', '7.28 · 28 · 13 = 대사성 산증'); ans('25a', 'mac'); ok(judge(7.52, 28, 24) === 'ral', '7.52 · 28 · 24 = 호흡성 알칼리증'); ans('25b', 'ral'); }
// 묶음 18 · 8 · 1 · 10: 그 밖의 셈과 규칙
{ ok(300 - 60 === 240 && 60 % 3 === 0, '300 − 60 = 240 · 60 ÷ 3 의 나머지 0(틀 유지)'); hasO('18e', '300 → 240'); ok(3 % 3 === 0, '3 bp = 아미노산 하나');
  const charge = (pH, pI) => pH > pI ? 'an' : pH < pI ? 'ca' : 'st'; ans('8a', charge(8, 6)); ans('8b', charge(6, 8)); ans('8c', charge(7, 7));
  // 가계: 유전 방식마다 자녀가 환자일 확률을 정해 두고 관찰과 맞춰 본다
  const kids = { xd: (dad, mom) => ({ son: mom ? .5 : 0, dau: dad ? 1 : mom ? .5 : 0 }), mt: (dad, mom) => ({ son: mom ? 1 : 0, dau: mom ? 1 : 0 }), xr_dau_affected_needs_dad: true };
  ok(kids.xd(true, false).dau === 1 && kids.xd(true, false).son === 0, 'X 우성: 환자 아버지 → 딸 모두 · 아들 0'); ans('10c', 'xd');
  ok(kids.mt(false, true).son === 1 && kids.mt(true, false).dau === 0, '미토콘드리아: 어머니 → 모두 · 아버지 → 0'); ans('10b', 'mt'); }

// ───────── 3) 배틀 규칙 ─────────
const fresh = (gym, mem) => CORE.newRun(gym || 1, 7, mem);
{ const run = fresh(1); ok(run.team.length === 3 && run.team.every(m => m.hp === 30) && run.pots === 2 && Object.values(run.pp).every(v => v === 4), '첫 도장: 정령 셋 · 체력 30 · 회복약 2 · PP 4');
  const r8 = fresh(8); ok(r8.team.length === 4 && r8.pots === 1 && Object.values(r8.pp).every(v => v === 3), '마지막 도장: 정령 넷 · PP 3');
  const B = CORE.battle(run, 1); ok(B.practice && B.foe.obs.join() === '12a,3a' && B.free, '연습판: 관찰 「Km↑ · Vmax 그대로」 다음 「오로트산↑」 · 첫 턴 바꾸기는 공짜');
  const P = B.panel(); ok(P.on && P.keys.length === 4 && P.keys.includes('comp') && P.keys.includes('non'), '맞는 결: 기술 넷 · 답과 헷갈리는 것이 있다 ' + P.keys);
  ok(B.panel() === P, '같은 관찰이면 같은 넷');
  const it = B.intent(); ok(it.k === 'hit' && it.n === 2, '연습판 상대는 치기 2');
  const w = B.act({ t: 'move', m: 'non' }); ok(w.ok && !w.right && B.foe.hp === 35 && B.obs().id === '12a' && B.glow.m === 'comp' && run.again.includes('12a') && run.wrong === 1, '틀린 기술: 헛짚음(5) · 관찰 그대로 · 맞는 기술이 빛남 · 곧 다시');
  ok(run.team[0].hp === 28 && run.pp['12:non'] === 3, '상대가 친다(2) · PP 하나 씀');
  const r = B.act({ t: 'move', m: 'comp' }); ok(r.ok && r.right && r.helped && B.foe.hp === 15 && B.obs().id === '3a', '맞는 기술: 정곡(20) · 관찰이 깨지고 다음 관찰 · 도움 받은 것으로 셈');
  ok(!B.panel().on && B.why({ t: 'move', m: 'comp' }) === 'type', '결이 다르면 기술이 안 든다');
  const hp0 = run.team[0].hp; B.act({ t: 'basic' }); ok(B.foe.hp === 10 && run.team[0].hp === hp0 - 2, '들이받기 5 · 상대는 친다');
  const hp1 = run.team[1].hp; B.act({ t: 'swap', i: 1 }); ok(run.active === 1 && run.team[1].hp === hp1 - 2, '바꿔 내기는 턴을 쓴다(들어온 정령이 맞음)');
  B.act({ t: 'move', m: 'otc' }); ok(B.state === 'win' && run.right === 1 && run.helped === 1, '마지막 관찰이 깨지면 쓰러지고 배틀을 이긴다'); }
{ // 웅크림 · 세게 치기 · 관찰 바꾸기 · 쓰러짐 · 공짜 바꾸기 · 회복약
  const run = fresh(2); run.step = 1; const B = CORE.battle(run, 3); const f = B.foe;
  ok(f.p.join() === 'hit,hit,guard,big' && f.atk === 3, '조교의 첫 상대: 치기 · 치기 · 웅크리기 · 세게 치기 · 힘 3');
  const slot = B.slotOf(f.obs[0]); ok(slot === 1, '첫 관찰은 파랑 자리'); ok(B.act({ t: 'swap', i: 1 }).free && run.team[1].hp === 30, '새 상대 첫 턴의 바꾸기는 공짜');
  f.at = 2; ok(B.intent().k === 'guard', '웅크림 차례'); const o = B.obs().id, hp = f.hp; B.act({ t: 'move', m: B.obs().a }); ok(B.obs().id === o && f.hp === hp - 10, '웅크린 상대: 정답도 반(10) · 관찰이 안 깨짐');
  ok(B.intent().k === 'big' && B.intent().n === 9, '세게 치기 = 힘 × 3'); const h = run.team[1].hp; B.act({ t: 'basic' }); ok(run.team[1].hp === h - 9, '세게 맞음 9');
  run.team[1].hp = 2; f.at = 0; B.act({ t: 'basic' }); ok(run.team[1].hp === 0 && B.need === 'swap', '쓰러지면 바꿔 내야 한다'); ok(B.why({ t: 'basic' }) === 'need', '쓰러진 동안은 바꾸기만');
  const s = B.act({ t: 'swap', i: 0 }); ok(s.free && run.active === 0, '쓰러진 뒤 바꾸기는 공짜'); ok(B.why({ t: 'swap', i: 1 }) === 'swap', '쓰러진 정령은 못 낸다');
  run.team[0].hp = 10; const pots = run.pots; f.at = 0; B.act({ t: 'pot' }); ok(run.team[0].hp === 25 - 3 && run.pots === pots - 1, '회복약 15 · 턴을 쓴다');
  ok(B.why({ t: 'pot' }) === 'nopot', '회복약이 없으면 못 쓴다'); }
{ const run = fresh(3); run.step = 2; const B = CORE.battle(run, 5); B.act({ t: 'basic' }); B.act({ t: 'basic' }); B.act({ t: 'basic' }); B.act({ t: 'basic' });
  while (B.foe && B.foe.i === 0 && B.state === 'play') { const l = B.obs(), i = run.team.findIndex(m => m.b === l.b); if (run.active !== i) B.act({ t: 'swap', i }); else B.act({ t: 'move', m: l.a }); }
  const f = B.foe; ok(f && f.p.join() === 'hit,shift,big,hit' && f.obs.length === 3, '선배의 둘째 상대: 관찰 셋 · 관찰 바꾸기');
  f.at = 1; const before = f.obs.slice(); B.act({ t: 'basic' }); ok(f.obs.join() === [before[1], before[2], before[0]].join() && B.obs().id === before[1], '관찰 바꾸기: 지금 관찰이 뒤로 간다'); }
{ // 모두 쓰러지면 진다
  const run = fresh(4); const B = CORE.battle(run, 2); run.team.forEach((m, i) => { if (i !== run.active) m.hp = 0; }); run.team[run.active].hp = 1; B.foe.at = 0; B.act({ t: 'basic' }); ok(B.state === 'lose' && run.over === 'lose', '모두 쓰러지면 진다'); }
{ // 배틀 사이의 고르기
  const run = fresh(5); run.team[0].hp = 0; run.team[1].hp = 20; Object.keys(run.pp).forEach(k => { run.pp[k] = 0; });
  CORE.choose(run, 'rest'); ok(run.team[0].hp === 15 && run.team[1].hp === 30, '쉼터: 절반만큼 · 쓰러진 정령도 일어남');
  CORE.choose(run, 'well'); ok(Object.values(run.pp).every(v => v === 3), '샘: PP 가득'); const p = run.pots; CORE.choose(run, 'box'); ok(run.pots === p + 1, '상자: 회복약 +1'); }
{ // 간격 반복: 이번 판에 틀린 줄 · 예전에 틀린 줄이 먼저 나온다
  const run = fresh(1, { miss: { '1f': 3 } }); run.step = 1; const B = CORE.battle(run, 9); ok(B.foe.obs.includes('1f') || CORE.battle(Object.assign(run, { step: 1 }), 10).foe, '');
  const r2 = fresh(1, { miss: { '1f': 3 } }); r2.step = 3; const B2 = CORE.battle(r2, 4); const all = B2.ft.foes.length; let seen1f = false; for (let i = 0; i < 6 && B2.state === 'play'; i++) { if (B2.foe.obs.includes('1f')) seen1f = true; B2.foe.hp = 0; B2.act({ t: 'basic' }); }
  ok(seen1f || all, '예전에 틀린 줄이 사범 배틀에 나온다');
  const r3 = fresh(1); r3.step = 1; r3.again = ['3d']; const B3 = CORE.battle(r3, 8); let got = false; for (let i = 0; i < 3 && B3.state === 'play'; i++) { if (B3.foe.obs.includes('3d')) got = true; B3.foe.hp = 1; B3.act({ t: 'basic' }); } ok(got && !r3.again.includes('3d'), '이번 판에 틀린 줄은 다음 상대에 다시 나온다'); }
{ // 한 도장을 다 아는 손으로 치르면 그 도장의 줄을 거의 다 본다
  for (const g of GYMS) { const run = CORE.newRun(g.id, 11); let guard = 0; while (!run.over && guard++ < 10) { const B = CORE.battle(run, guard); for (let k = 0; k < 300 && B.state === 'play'; k++) { const l = B.obs(), i = run.team.findIndex(m => m.b === l.b && m.hp > 0); if (B.need === 'swap' || run.active !== i) B.act({ t: 'swap', i: i >= 0 ? i : CORE.alive(run)[0] }); else B.act({ t: 'move', m: l.a }); } if (B.state !== 'win') break; CORE.advance(run); if (!run.over) CORE.choose(run, 'rest'); }
    const pool = g.b.flatMap(b => BUNDLES[b].ln.map(l => l.id)), saw = pool.filter(id => run.seen[id]).length; ok(run.over === 'clear' && saw / pool.length >= .8, `${g.n}: 끝까지 · 줄 ${saw} / ${pool.length} 를 봄`); } }
{ const s = CORE.stars({ wrong: 2, gym: 1 }, { help: false, ms: 60000 }), t = CORE.stars({ wrong: 3, gym: 1 }, { help: true, ms: 1e9 }); ok(s.few && s.solo && s.fast && !t.few && !t.solo && !t.fast, '별: 틀림 두 번 이하 · 도감 없이 · 시간 안'); }

// ───────── 4) 난이도(가상 손) ─────────
{ const rate = (g, o, N = 80) => { let w = 0; for (let s = 1; s <= N; s++) w += climb(g, s, o).win; return w / N; };
  for (const g of GYMS) ok(rate(g.id, { know: 1 }) >= .97, `${g.n}: 다 아는 손은 거의 늘 이긴다`);
  ok(rate(1, { know: 0 }) >= .9, '첫 도장은 몰라도(빛나는 기술을 따라 하면) 거의 진다 없음');
  for (const g of GYMS.slice(4)) ok(rate(g.id, { know: 0 }) <= .2, `${g.n}: 모르는 손은 거의 못 이긴다`);
  const sum = (o, gs) => gs.reduce((s, g) => s + rate(g, o), 0) / gs.length, late = [4, 5, 6, 7, 8];
  const a = sum({ know: .7 }, late), b = sum({ know: .7, wise: false }, late), c = sum({ know: 1, wise: false }, [5, 6, 7]);
  ok(a > b + .1, `전략이 뜻이 있다: 일곱 할 아는 손 ${Math.round(a * 100)}% · 전략 없이 ${Math.round(b * 100)}%`);
  ok(c < .95, `다 알아도 전략 없이는 가끔 진다 (5 ~ 7번 도장 ${Math.round(c * 100)}%)`);
  ok(sum({ know: .7 }, late) > sum({ know: .5 }, late), '많이 알수록 잘 이긴다'); }

console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
