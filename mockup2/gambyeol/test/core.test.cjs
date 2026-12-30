// 규칙과 자료 검사: node test/core.test.cjs
// 유전 내용은 자료를 믿지 않고 따로 셈한다: 유전자형 · 배우자(생식세포)를 하나하나 늘어놓아 분수로 세고, 그 값이 data.js 의 결과 · 답 · 함정과 같은지 본다.
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const DATA = globalThis.DATA, CORE = globalThis.CORE, { STAGES, SETS, CROSS, CARDS } = DATA, Fq = CORE.F;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };

// ---------- 분수(검사 쪽에서 따로 짠다) ----------
const g = (a, b) => b ? g(b, a % b) : Math.abs(a);
const R = (a, b = 1) => { if (b < 0) { a = -a; b = -b; } const k = g(a, b) || 1; return [a / k, b / k]; };
const rmul = (x, y) => R(x[0] * y[0], x[1] * y[1]), radd = (x, y) => R(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), rsub = (x, y) => radd(x, [-y[0], y[1]]);
const req = (x, y) => x[0] === y[0] && x[1] === y[1], rs = x => x[1] === 1 ? String(x[0]) : x[0] + '/' + x[1];
const HALF = [1, 2], ONE = [1, 1], ZERO = [0, 1];
const parseV = s => { s = String(s); if (s.endsWith('%')) return R(+s.slice(0, -1), 100); if (s.includes('/')) { const [a, b] = s.split('/'); return R(+a, +b); } if (s.includes('.')) { const k = s.split('.')[1].length; return R(Math.round(+s * 10 ** k), 10 ** k); } return R(+s); };

// ---------- 1) 유전 방식 모형: 아이를 늘어놓아 아들 · 딸 가운데 환자의 비율을 센다 ----------
// 사람 = { sex, a: 상염색체 대립유전자 둘 · x: X 대립유전자(여자 둘 · 남자 하나) · y: Y 대립유전자 · mt: 미토콘드리아 }. D = 병(형질) 대립유전자 · N = 정상
const LOC = { AD: 'a', AR: 'a', SI: 'a', SL: 'a', XD: 'x', XR: 'x', YL: 'y', MT: 'mt' };
const AFF = {
  AD: p => p.a.includes('D'), AR: p => p.a.every(v => v === 'D'), XD: p => p.x.includes('D'), XR: p => p.sex === 'm' ? p.x[0] === 'D' : p.x.every(v => v === 'D'),
  YL: p => p.sex === 'm' && p.y === 'D', MT: p => p.mt === 'D',
  SI: p => p.sex === 'm' ? p.a.includes('D') : p.a.every(v => v === 'D'),      // 종성: 남자에서 우성 · 여자에서 열성
  SL: p => p.sex === 'm' && p.a.includes('D'),                                    // 한성: 남자에게서만 나타나는 우성
};
const kidsOf = (mode, fa, mo) => {      // [아이, 확률]: 아들과 딸 각각 따로(성별 조건부)
  const L = LOC[mode], out = { m: [], f: [] };
  for (const sex of ['m', 'f']) {
    if (L === 'a') for (const x of fa.a) for (const y of mo.a) out[sex].push([{ sex, a: [x, y] }, [1, 4]]);
    if (L === 'x') for (const y of mo.x) out[sex].push([{ sex, x: sex === 'm' ? [y] : [fa.x[0], y] }, [1, 2]]);
    if (L === 'y') out[sex].push([{ sex, y: sex === 'm' ? fa.y : null }, [1, 1]]);
    if (L === 'mt') out[sex].push([{ sex, mt: mo.mt }, [1, 1]]);
  }
  return out;
};
const frac = (mode, list) => list.reduce((s, [p, w]) => AFF[mode](p) ? radd(s, w) : s, ZERO);
// 그 방식에서 있을 수 있는 사람(성별마다)
const people = (mode, sex) => { const L = LOC[mode], al = ['D', 'N'], out = [];
  if (L === 'a') for (const x of al) for (const y of al) { if (x === 'N' && y === 'D') continue; out.push({ sex, a: [x, y] }); }
  if (L === 'x') { if (sex === 'm') al.forEach(x => out.push({ sex, x: [x] })); else for (const x of al) for (const y of al) { if (x === 'N' && y === 'D') continue; out.push({ sex, x: [x, y] }); } }
  if (L === 'y') sex === 'm' ? al.forEach(y => out.push({ sex, y })) : out.push({ sex, y: null });
  if (L === 'mt') al.forEach(mt => out.push({ sex, mt }));
  return out; };
// 「정상 배우자(보인자 아님)」 = 병 대립유전자가 하나도 없다
const clean = p => !JSON.stringify([p.a, p.x, p.y, p.mt]).includes('D');
const nD = p => [].concat(p.a || [], p.x || [], p.y ? [p.y] : [], p.mt ? [p.mt] : []).filter(v => v === 'D').length;
// 「환자」 = 드문 질환: 걸리는 사람 가운데 병 대립유전자가 가장 적은 사람(우성이면 이형접합)
const patient = (mode, sex) => { const ls = people(mode, sex).filter(AFF[mode]); if (!ls.length) return null; const k = Math.min(...ls.map(nD)); return ls.filter(p => nD(p) === k); };
const W = x => req(x, ONE) ? '1' : req(x, HALF) ? '1/2' : req(x, ZERO) ? '0' : rs(x);
function cross(mode, faSick, moSick) {      // 결과 열쇠 'S,D' 또는 'nomom'
  const fa = faSick ? patient(mode, 'm') : people(mode, 'm').filter(clean), mo = moSick ? patient(mode, 'f') : people(mode, 'f').filter(clean);
  if (!fa || !mo) return moSick ? 'nomom' : 'nofa';
  ok(fa.length === 1 && mo.length === 1, `${mode}: 환자 · 정상 배우자가 하나로 정해진다`);
  const k = kidsOf(mode, fa[0], mo[0]); return W(frac(mode, k.m)) + ',' + W(frac(mode, k.f));
}
function normals(mode) {      // 정상 부부(보인자 포함)에게서 환자 아들 · 딸이 나올 수 있나
  let s = false, d = false;
  for (const fa of people(mode, 'm').filter(p => !AFF[mode](p))) for (const mo of people(mode, 'f').filter(p => !AFF[mode](p))) { const k = kidsOf(mode, fa, mo); if (frac(mode, k.m)[0] > 0) s = true; if (frac(mode, k.f)[0] > 0) d = true; }
  return s && d ? 'both' : s ? 'son' : d ? 'dau' : 'none';
}
function ratio(mode) {      // 병 대립유전자 빈도 q = 1/100 일 때 환자 여자 ÷ 환자 남자(하디-바인베르크)
  const q = [1, 100], p = rsub(ONE, q), L = LOC[mode], hit = (pp, w) => AFF[mode](pp) ? w : ZERO;
  const two = (sex, key) => radd(hit({ sex, [key]: ['D', 'D'] }, rmul(q, q)), hit({ sex, [key]: ['D', 'N'] }, rmul([2, 1], rmul(p, q))));
  const pr = sex => L === 'a' ? two(sex, 'a') : L === 'x' ? (sex === 'm' ? hit({ sex, x: ['D'] }, q) : two(sex, 'x')) : L === 'y' ? (sex === 'm' ? q : ZERO) : q;
  const m = pr('m'), f = pr('f'); return { m, f, r: f[0] / f[1] / (m[0] / m[1]) };
}
const sexKey = mode => { const { r } = ratio(mode); return r === 0 ? 'mo' : Math.abs(r - 1) < .05 ? 'eq' : r > 1.5 && r < 2.5 ? 'f2' : r < .1 ? 'm' : '?' + r; };
{
  const set = SETS.mode, mach = id => set.mach.find(m => m.id === id);
  for (const mode of Object.keys(set.names)) {
    ok(mach('nn').out[mode] === normals(mode), `1판 정상 부부 · ${mode}: 자료 ${mach('nn').out[mode]} · 셈 ${normals(mode)}`);
    ok(mach('fa').out[mode] === cross(mode, true, false), `1판 환자 아버지 · ${mode}: 자료 ${mach('fa').out[mode]} · 셈 ${cross(mode, true, false)}`);
    ok(mach('mo').out[mode] === cross(mode, false, true), `1판 환자 어머니 · ${mode}: 자료 ${mach('mo').out[mode]} · 셈 ${cross(mode, false, true)}`);
    ok(mach('sx').out[mode] === sexKey(mode), `1판 성비 · ${mode}: 자료 ${mach('sx').out[mode]} · 셈 ${sexKey(mode)}`);
  }
  // 학생의 틀린 문항이 판 안에서 그대로 갈리는가
  ok(mach('nn').out.AR !== mach('nn').out.XR, '12-15-bio-17: 정상 부모 → 환자 딸이 나오면 X 연관 열성이 아니라 상염색체 열성');
  ok(mach('fa').out.XD === '0,1' && mach('fa').out.MT === '0,0' && mach('mo').out.MT === '1,1', '12-18-bio-10: 환자 아버지의 딸이 정상이면 X 우성 탈락 · 어머니 → 전부 = 미토콘드리아');
  ok(['XD', 'XR', 'MT'].every(m => mach('fa').out[m].split(',')[0] === '0') && mach('fa').out.AD.split(',')[0] !== '0', '아버지 → 아들 전달은 X 연관 · 미토콘드리아에서 없다');
}
// 5판 · 성과 관련된 유전
{
  const set = SETS.sex, mach = id => set.mach.find(m => m.id === id);
  for (const mode of Object.keys(set.names)) {
    const fs1 = cross(mode, true, false), mo1 = cross(mode, false, true), anyF = people(mode, 'f').some(AFF[mode]), rr = ratio(mode);
    ok(mach('fs').out[mode] === fs1.split(',')[0], `5판 아버지 → 아들 · ${mode}: 자료 ${mach('fs').out[mode]} · 셈 ${fs1}`);
    ok(mach('fd').out[mode] === fs1.split(',')[1], `5판 아버지 → 딸 · ${mode}: 자료 ${mach('fd').out[mode]} · 셈 ${fs1}`);
    ok(mach('mo').out[mode] === (mo1 === 'nomom' ? 'none' : mo1.split(',')[0]), `5판 형질 있는 어머니 → 아들 · ${mode}: 자료 ${mach('mo').out[mode]} · 셈 ${mo1}`);
    ok(mach('fem').out[mode] === (anyF ? 'rare' : 'no'), `5판 여자에게도 · ${mode}`);
    ok(rr.r < .1, `5판 전제: 남자에게 훨씬 많다 · ${mode} (여 ÷ 남 = ${rr.r.toFixed(3)})`);
  }
  ok(mach('fs').out.SI === '1/2' && mach('fs').out.XR === '0' && mach('mo').out.SI === '1', '12-13-bio-ev-06: 아버지 → 아들 절반 · 형질 있는 여자의 아들 모두 = 종성(상염색체)');
}
// 5판 · 정상 부모의 우성 질환: 사실 모형(부모 몸의 변이 수 · 생식선 · 아이의 벌 수)에서 결과를 다시 끌어낸다
{
  const MODEL = { GM: { soma: [0, 0], kid: 1, same: true }, IP: { soma: [1, 0], kid: 1, same: true }, AR: { soma: [1, 1], kid: 2, same: true }, DN: { soma: [0, 0], kid: 1, same: false } };
  const set = SETS.mos, mach = id => set.mach.find(m => m.id === id);
  for (const [c, m] of Object.entries(MODEL)) {
    const b = m.soma[0] + m.soma[1], blood = b === 0 ? 'none' : b === 1 ? 'one' : 'two', kids = m.kid === 2 ? 'two' : m.same ? 'same1' : 'diff';
    ok(mach('blood').out[c] === blood && mach('kids').out[c] === kids && mach('sex').out[c] === 'mix', `5판 모자이크 표 · ${c}`);
  }
  ok(MODEL.GM.soma.every(x => !x) && MODEL.GM.same, '12-19-bio-20: 혈액 정상 + 같은 변이 두 아이 = 생식선 모자이크');
}

// ---------- 2) 3점 검정교배: 무리 여덟을 직접 훑어 거리를 센다 ----------
for (const [key, ds] of Object.entries(CROSS)) {
  const all = Object.assign({}, ds.par, ds.tiles), cls = Object.keys(all), N = cls.reduce((a, t) => a + all[t], 0);
  ok(N === 1000 && cls.length === 8 && new Set(cls.map(t => t.toUpperCase())).size === 1, `${key}: 무리 여덟 · 자손 1000 (${N})`);
  const by = cls.slice().sort((a, b) => all[b] - all[a]), par = by.slice(0, 2), dco = by.slice(6);
  const comp = (x, y) => [...x].every((ch, i) => ch !== y[i]);
  ok(par.every(t => t in ds.par) && comp(par[0], par[1]), `${key}: 가장 많은 두 무리가 부모형이고 서로 맞짝`);
  ok(comp(dco[0], dco[1]), `${key}: 가장 적은 두 무리가 서로 맞짝`);
  ok(Math.max(...dco.map(t => all[t])) < Math.min(...by.slice(2, 6).map(t => all[t])), `${key}: 이중교차 무리는 단일교차 무리 하나하나보다 적다(타일 하나씩 견줘도 된다)`);
  // 두 유전자 i, j 의 재조합 비율 = 부모형의 짝(i, j)과 다른 무리의 비율
  const rf = (i, j) => R(cls.filter(t => !par.some(p => p[i] === t[i] && p[j] === t[j])).reduce((a, t) => a + all[t], 0) * 100, N);
  const midI = [0, 1, 2].find(i => par.some(p => [...p].every((ch, k) => (k === i) !== (ch === dco[0][k])))), mid = 'ABC'[midI], ends = [0, 1, 2].filter(i => i !== midI);
  const d1 = rf(ends[0], midI), d2 = rf(midI, ends[1]), direct = rf(ends[0], ends[1]), sum = radd(d1, d2), dcoF = R(dco.reduce((a, t) => a + all[t], 0) * 100, N);
  const I = CORE.crossInfo(ds);
  ok(I.mid === mid && I.order.join('') === 'ABC'[ends[0]] + mid + 'ABC'[ends[1]], `${key}: 가운데 ${mid} (규칙 ${I.mid})`);
  ok(req(I.d1, d1) && req(I.d2, d2) && req(I.all, sum), `${key}: 구간 ${rs(d1)} · ${rs(d2)} · 합 ${rs(sum)} cM`);
  ok(req(I.choices.direct, direct) && req(direct, rsub(sum, rmul([2, 1], dcoF))), `${key}: 양 끝을 직접 세면 ${rs(direct)} = 합 − 2 × 이중교차`);
  ok(req(I.choices.once, rsub(sum, dcoF)) && req(I.choices.one, d1[0] / d1[1] > d2[0] / d2[1] ? d1 : d2), `${key}: 함정 값(이중교차 한 번 · 한 구간)`);
  ok(new Set(Object.values(I.choices).map(rs)).size === 4 && Object.values(I.choices).every(v => v[1] === 1), `${key}: 고를 거리 넷은 서로 다른 정수 cM ${Object.values(I.choices).map(rs)}`);
  // 타일 규칙: 숨은 가운데는 어떤 타일을 열어도 지워지지 않고, 맞짝마다 하나씩 열면 하나만 남는다
  const S = CORE.round(2, key === 'D1' || key === 'D2' ? 0 : 1, { seed: 1 }); S.ds = ds; S.info = I; S.hidden = I.mid; S.mach = Object.keys(ds.tiles).map(t => ({ id: t }));
  const ts = Object.keys(ds.tiles); let sound = true;
  for (let mask = 0; mask < 64; mask++) { const runs = {}; ts.forEach((t, i) => { if (mask >> i & 1) runs[t] = String(ds.tiles[t]); }); if (!CORE.fits(S, I.mid, runs)) sound = false; }
  ok(sound, `${key}: 어떤 타일을 열어도 숨은 가운데는 남는다`); ok(CORE.need(S) === 3, `${key}: 꼭 필요한 타일 수 3 (${CORE.need(S)})`);
}
ok(['ABC', 'abc'].every(t => CORE.sepOf(CROSS.D3, t) === 'C' && CORE.crossInfo(CROSS.D3).mid === 'C'), 'D3: 부모형이 ABc · abC 이면 ABC · abc 가 이중교차(알파벳 함정)');
ok(CORE.crossInfo(CROSS.D4).mid === 'A' && CORE.sepOf(CROSS.D4, 'ABC') === 'C', 'D4: 같은 배치에서 ABC · abc 가 단일교차일 수도 있다');
ok(req(CORE.crossInfo(CROSS.D1).all, [22, 1]) && req(CORE.crossInfo(CROSS.D1).choices.direct, [20, 1]), '12-16-bio-pm-17 의 꼴: 22 cM · 직접 세면 20 cM 함정');
ok(req(CORE.crossInfo(CROSS.D2).d1, [14, 1]) || req(CORE.crossInfo(CROSS.D2).d2, [14, 1]), '12-14-bio-07 의 꼴: 한 구간 14 cM 함정');

// ---------- 3) 간섭: 교차 모형에서 무리 수를 다시 센다 ----------
STAGES[2].rounds.filter(r => r.type === 'interf').forEach((def, k) => {
  const d1 = R(def.d1, 100), d2 = R(def.d2, 100), N = [def.N, 1], S = CORE.round(3, k, { seed: 1 });
  const pred = {};
  for (const c of def.cands) {
    const C = rsub(ONE, parseV(c)), dco = rmul(C, rmul(d1, d2)), sco1 = rsub(d1, dco), sco2 = rsub(d2, dco), nco = rsub(rsub(rsub(ONE, sco1), sco2), dco);
    ok(nco[0] > 0 && sco1[0] > 0 && sco2[0] > 0, `3판: 간섭 ${c} 의 무리 비율이 모두 양수`);
    const want = { dco: rmul(dco, N), ends: rmul(radd(sco1, sco2), N), ab: rmul(radd(sco1, dco), N), bc: rmul(radd(sco2, dco), N) };
    for (const m of ['dco', 'ends', 'ab', 'bc']) { const got = CORE.interfOut(def, m, c); ok(req(got, want[m]) && got[1] === 1, `3판 ${def.d1}·${def.d2}: 간섭 ${c} · ${m} = ${rs(want[m])} (규칙 ${rs(got)})`); }
    // 거꾸로: 센 이중교차에서 간섭을 되찾는다
    const back = rsub(ONE, R(want.dco[0] * 100 * 100, def.d1 * def.d2 * def.N)); ok(req(back, parseV(c)), `3판: 이중교차 ${rs(want.dco)} → 간섭 ${rs(back)}`);
    pred[c] = want;
  }
  for (const m of def.mach) { const vs = def.cands.map(c => rs(pred[c][m])); ok(m === 'ab' || m === 'bc' ? new Set(vs).size === 1 : new Set(vs).size === vs.length, `3판: ${m} 기계는 ${m === 'ab' || m === 'bc' ? '간섭을 못 가른다(거리만 보인다)' : '후보를 모두 가른다'} ${vs}`); }
  ok(def.pool.every(c => def.cands.includes(c)) && CORE.need(S) === 1, '3판: 기계 하나면 된다');
});
{ const def = STAGES[2].rounds[0], c = '3/4'; ok(req(CORE.interfOut(def, 'dco', c), [5, 1]) && req(CORE.interfExp(def), [20, 1]), '12-19-bio-18: 기대 20 · 관찰 5 → 일치계수 0.25 → 간섭 0.75'); }

// ---------- 4) 계산 문제: 가계를 늘어놓아 센다 ----------
const calcs = {}; STAGES.forEach(st => st.rounds.forEach((r, i) => { if (r.type === 'calc') calcs[r.fig] = Object.assign({ st: st.id, ri: i }, r); }));
const PG = (p, q) => { const out = []; for (const x of p) for (const y of q) out.push([[x, y].sort().join(''), [1, 4]]); return out; };      // 'Aa' × 'Aa' → [유전자형, 확률]
const dist = list => { const m = {}; list.forEach(([k, w]) => { m[k] = m[k] ? radd(m[k], w) : w; }); return m; };
const pOf = (m, f) => Object.entries(m).filter(([k]) => f(k)).reduce((s, [, w]) => radd(s, w), ZERO);
// 사촌혼: 할아버지 Aa · 할머니 AA · 밖의 배우자 AA. 배우자(생식세포) 고르기를 모두 늘어놓는다
{
  let pAA = ZERO, pSon = ZERO, pC1 = ZERO, pC1give = ZERO;
  const gp = ['A', 'a'];
  for (const s1 of gp) for (const s2 of gp) {                   // 할아버지 → 아들, 할아버지 → 딸 (할머니는 늘 A)
    const son = 'A' + s1, dau = 'A' + s2;
    for (const t1 of son) for (const t2 of dau) {                // 아들 → 사촌1, 딸 → 사촌2 (밖의 배우자는 늘 A)
      const c1 = 'A' + t1, c2 = 'A' + t2;
      for (const u1 of c1) for (const u2 of c2) {                // 사촌1 → 아이, 사촌2 → 아이
        const w = [1, 64];
        if (u1 === 'a' && u2 === 'a') pAA = radd(pAA, w);
        if (s1 === 'a') pSon = radd(pSon, w); if (c1.includes('a')) pC1 = radd(pC1, w); if (u1 === 'a') pC1give = radd(pC1give, w);
      }
    }
  }
  const d = calcs.cousin, P = id => parseV(d.probes.find(p => p.id === id).v);
  ok(req(pAA, parseV(d.ans)) && req(pAA, [1, 64]), `사촌혼 aa = ${rs(pAA)} (자료 ${d.ans}) · 12-18-bio-18`);
  ok(req(P('p'), pSon) && req(P('c'), pC1) && req(P('g'), pC1give), `사촌혼 탐침 ${rs(pSon)} · ${rs(pC1)} · ${rs(pC1give)}`);
  ok(req(parseV('1/32'), R(1, 2 ** 5)) && req(parseV('1/16'), rmul(pC1, pC1)) && req(parseV('1/128'), R(1, 2 ** 7)), '사촌혼 함정: 1/2 하나 덜 · Aa × Aa 에서 멈춤 · 1/2 하나 더');
}
// 정상 형제: 부모 Aa × Aa · 오빠 aa · 나는 정상 · 배우자 Aa
{
  const me = dist(PG('Aa', 'Aa')), normal = rsub(ONE, me.aa), pCar = R(me.Aa[0] * normal[1], me.Aa[1] * normal[0]);
  let child = ZERO; for (const [gt, w] of Object.entries(me)) { if (gt === 'aa') continue; const wc = R(w[0] * normal[1], w[1] * normal[0]); child = radd(child, rmul(wc, pOf(dist(PG(gt, 'Aa')), k => k === 'aa'))); }
  const d = calcs.sib, P = id => parseV(d.probes.find(p => p.id === id).v);
  ok(req(pCar, [2, 3]) && req(P('x'), pCar), `정상 형제가 보인자일 확률 ${rs(pCar)} (2/3)`);
  ok(req(child, parseV(d.ans)) && req(child, [1, 6]), `정상 형제 × 보인자의 아이 aa = ${rs(child)} (자료 ${d.ans})`);
  ok(req(P('xg'), rmul(pCar, HALF)) && req(P('yg'), HALF), '정상 형제 탐침: 내가 a 를 줄 확률 1/3 · 배우자 1/2');
  ok(req(parseV('1/8'), rmul(HALF, [1, 4])) && req(parseV('1/9'), rmul(rmul(pCar, pCar), [1, 4])) && req(parseV('1/4'), rmul(ONE, [1, 4])), '정상 형제 함정: 1/2 로 셈 · 배우자도 2/3 · 보인자로 정함');
}
// 정확히 하나: P 열성(aa) · Q 우성(B_) · AaBb × AaBb
{
  const gam = ['AB', 'Ab', 'aB', 'ab']; let one = ZERO, pP = ZERO, pQ = ZERO, both = ZERO, wrongQ = ZERO;
  for (const x of gam) for (const y of gam) { const w = [1, 16], P = x[0] === 'a' && y[0] === 'a', Qd = x[1] === 'B' || y[1] === 'B', Qr = x[1] === 'b' && y[1] === 'b';
    if (P !== Qd) one = radd(one, w); if (P) pP = radd(pP, w); if (Qd) pQ = radd(pQ, w); if (P && Qd) both = radd(both, w); if (P !== Qr) wrongQ = radd(wrongQ, w); }
  const d = calcs.area, Pv = id => parseV(d.probes.find(p => p.id === id).v);
  ok(req(one, parseV(d.ans)) && req(one, [5, 8]), `정확히 하나 = ${rs(one)} (자료 ${d.ans}) · 12-19-bio-19`);
  ok(req(Pv('P'), pP) && req(Pv('Q'), pQ) && req(Pv('PQ'), both), '정확히 하나 탐침: 1/4 · 3/4 · 3/16');
  ok(req(parseV('9/16'), rmul(rsub(ONE, pP), pQ)) && req(parseV('1/16'), rmul(pP, rsub(ONE, pQ))) && req(parseV('3/8'), wrongQ), '정확히 하나 함정: Q 만 · P 만 · Q 의 아픈 칸을 bb 로');
}
// 넷 가운데 정확히 둘이 우성
{
  let two = ZERO; for (let m = 0; m < 16; m++) { const k = [0, 1, 2, 3].filter(i => m >> i & 1).length; if (k === 2) two = radd(two, [0, 1, 2, 3].reduce((w, i) => rmul(w, m >> i & 1 ? [3, 4] : [1, 4]), ONE)); }
  const d = calcs.four, Pv = id => parseV(d.probes.find(p => p.id === id).v);
  ok(req(two, parseV(d.ans)) && req(two, [27, 128]), `정확히 둘 우성 = ${rs(two)} (자료 ${d.ans}) · 12-16-bio-pm-19`);
  ok(req(Pv('fix'), [9, 256]) && Pv('ways')[0] === 6 && req(Pv('one'), [3, 4]), '정확히 둘 탐침: 3/4 · 6 · 9/256');
  ok(req(parseV('27/64'), rmul([12, 1], [9, 256])), '정확히 둘 함정: 차례까지 센 12');
}
// 종성 대머리: Bb × Bb · 아들 딸 1 : 1
{
  const kids = dist(PG('Bb', 'Bb')); const son = pOf(kids, k => k.includes('B')), dau = pOf(kids, k => k === 'BB'), all = radd(rmul(son, HALF), rmul(dau, HALF));
  const d = calcs.bald, Pv = id => parseV(d.probes.find(p => p.id === id).v);
  ok(req(all, parseV(d.ans)) && req(all, HALF), `종성 Bb × Bb 대머리 = ${rs(all)} (자료 ${d.ans}) · 12-19-bio-17`);
  ok(req(Pv('son'), son) && req(Pv('dau'), dau) && req(parseV('3/8'), rmul(son, HALF)), '종성 탐침 3/4 · 1/4 · 함정 3/8');
}
// 침투도 80 %: Aa × aa
{
  const kids = dist(PG('Aa', 'aa')), get = pOf(kids, k => k.includes('A')), show = rmul(get, [4, 5]), d = calcs.pen;
  ok(req(show, parseV(d.ans)) && req(show, [2, 5]) && d.shows[d.ans] === '0.4', `침투도 발병 = ${rs(show)} = 0.4 · 12-16-bio-pm-16`);
  ok(req(parseV(d.probes[0].v), get) && Object.entries(d.shows).every(([k, v]) => req(parseV(k), parseV(v))), '침투도 탐침 · 보이는 소수가 분수와 같다');
}
// 양 끝만 볼 때(간섭 없음)
{
  const d = calcs.map, d1 = [1, 10], d2 = [1, 5], dco = rmul(d1, d2), ends = rsub(radd(d1, d2), rmul([2, 1], dco));
  ok(req(ends, parseV(d.ans)) && req(parseV('30%'), radd(d1, d2)) && req(parseV('28%'), rsub(radd(d1, d2), dco)) && req(parseV('2%'), dco), `양 끝만: ${rs(ends)} = 26 % · 함정 30 · 28 · 2 % · 12-18-bio-01`);
  ok(req(parseV(d.probes[0].v), dco) && req(parseV(d.probes[1].v), rsub(d1, dco)), '양 끝 탐침: 이중교차 2 % · A–B 단일교차 8 %');
}
// 계산 문제 공통: 답 하나 · 함정마다 다른 값 · 글
Object.values(calcs).forEach(d => {
  const ks = Object.keys(d.cands); ok(ks.includes(d.ans) && ks.length === 4 && new Set(ks.map(k => rs(parseV(k)))).size === 4, `${d.fig}: 후보 넷 · 값이 서로 다름`);
  ok(ks.every(k => typeof d.cands[k] === 'string' && d.cands[k].length > 10) && d.hint && d.probes.length >= 1, `${d.fig}: 함정 · 귀띔 글`);
});

// ---------- 5) 규칙 ----------
// 표 문제: 숨은 답마다 기계를 다 누르면 하나만 남는다 · 결과 글 · 까닭 글이 모두 있다
for (const [name, set] of Object.entries(SETS)) {
  const cs = Object.keys(set.names);
  for (const m of set.mach) { ok(cs.every(c => m.out[c] !== undefined), `${name}.${m.id}: 후보마다 결과`); cs.forEach(c => { const lab = typeof m.lab === 'function' ? m.lab(m.out[c]) : m.lab[m.out[c]]; ok(typeof lab === 'string' && lab && !/undefined/.test(lab), `${name}.${m.id}.${c}: 결과 글 ${lab}`); ok(set.rule[c] && set.rule[c][m.id], `${name}.${c}.${m.id}: 까닭 글`); }); }
  const sig = c => set.mach.map(m => m.out[c]).join('|'); ok(new Set(cs.map(sig)).size === cs.length, `${name}: 기계를 다 누르면 후보가 모두 갈린다`);
}
// 판마다: 씨앗 여럿으로 가장 적게 눌러 풀고, 별과 시도를 본다
for (const st of STAGES) for (let seed = 1; seed <= 40; seed++) {
  const T = CORE.stage(st.id, { seed, guide: st.id === 1 && seed === 1 }); let guard = 0;
  while (!T.over && guard++ < 10) {
    const S = T.S, need = CORE.need(S);
    if (S.kind === 'deduce') {
      // 가장 적은 조합을 찾아 누른다
      const ms = S.mach.map(m => m.id); let best = null;
      for (let mask = 0; mask < 1 << ms.length && !best; mask++) { const pick = ms.filter((m, i) => mask >> i & 1); if (pick.length !== need) continue; const runs = {}; pick.forEach(m => { runs[m] = CORE.out(S, m, S.hidden); }); if (CORE.left(S, runs).length === 1) best = pick; }
      ok(best, `${st.id}판 ${T.ri + 1}: ${need} 개로 풀린다`);
      if (seed === 3) { const other = S.cands.find(c => c !== S.hidden); const r0 = CORE.answer(S, other); ok(r0.t === 'early' && S.early === 1, `${st.id}판: 아무것도 안 누르고 고르면 「아직」`); }
      best.forEach(m => CORE.run(S, m));
      if (seed === 5) { const other = S.cands.find(c => c !== S.hidden); const r1 = CORE.answer(S, other); ok(r1.t === 'wrong' && r1.why && !/undefined|null|NaN/.test(r1.why), `${st.id}판: 지워진 후보를 고르면 틀림 · ${String(r1.why).slice(0, 60)}`); }
      ok(CORE.answer(S, S.hidden).t === 'solved', `${st.id}판 ${T.ri + 1}: 숨은 답으로 푼다`);
      if (S.step === 'dist') { if (seed === 5) ok(CORE.pickDist(S, 'direct').t === 'wrong', '2판: 직접 센 거리는 틀림'); ok(CORE.pickDist(S, 'ok').t === 'solved', '2판: 두 구간의 합'); }
      S.cands.filter(c => c !== S.hidden).forEach(c => { const w = CORE.why(S, c); ok(w && !/undefined|null|NaN/.test(w), `${st.id}판: 까닭 글 ${c}`); });
      ok(!/undefined|null|NaN/.test(CORE.because(S)), `${st.id}판: 답의 까닭`);
    } else {
      ok(need === 0, `${st.id}판 계산 문제는 기계 없이`);
      if (seed === 5) ok(CORE.answer(S, S.cands.find(c => c !== S.hidden)).t === 'wrong', '계산 문제: 함정은 틀림');
      ok(CORE.answer(S, S.hidden).t === 'solved', '계산 문제: 답');
    }
    ok(typeof CORE.hint(Object.assign({}, S, { step: S.step === 'done' ? 'ask' : S.step })) === 'string', '귀띔 글');
    CORE.next(T);
  }
  ok(T.over, `${st.id}판 끝까지`);
  const s = CORE.stars(T); if (seed !== 3 && seed !== 5) ok(s.a && s.c && CORE.tries(T) === CORE.par(T) - st.slack, `${st.id}판 씨앗 ${seed}: 가장 적게 풀면 별 (시도 ${CORE.tries(T)} · 기준 ${CORE.par(T)})`);
  if (seed === 1) ok(T.done.length === st.rounds.length, `${st.id}판: 문제 ${st.rounds.length}`);
}
// 연습판: 숨은 답 X 연관 열성 · 환자 어머니 하나로 푼다 · 둘째 문제는 같은 답이 안 나온다
{ const T = CORE.stage(1, { seed: 9, guide: true }), S = T.S; ok(S.guide && S.hidden === 'XR' && CORE.need(S) === 1, '연습판: X 연관 열성 · 기계 하나'); CORE.run(S, 'mo'); ok(CORE.left(S).join() === 'XR', '연습판: 환자 어머니면 하나 남는다'); CORE.answer(S, 'XR'); CORE.next(T); ok(T.S.hidden !== 'XR', '둘째 문제는 다른 답'); }
// 문제 2 의 숨은 답이 고루 나오는가
{ const seen = {}; for (let seed = 1; seed <= 300; seed++) { const T = CORE.stage(1, { seed }); seen[T.S.hidden] = (seen[T.S.hidden] || 0) + 1; } ok(Object.keys(seen).length === 6 && Object.values(seen).every(v => v > 25), '1판: 여섯 방식이 고루 숨는다 ' + JSON.stringify(seen)); }
// 같은 기계를 다시 누르면 시도가 늘지 않는다 · 끝난 문제에서는 기계가 안 돈다
{ const T = CORE.stage(3, { seed: 2 }), S = T.S; CORE.run(S, 'dco'); CORE.run(S, 'dco'); ok(S.tests === 1, '같은 기계는 한 번만 센다'); CORE.answer(S, S.hidden); ok(!CORE.run(S, 'ends').ok, '푼 뒤에는 기계가 안 돈다'); }
// 귀띔: 남은 후보를 가르는 기계를 말한다 · 귀띔을 쓰면 둘째 별이 없다
{ const T = CORE.stage(1, { seed: 4 }), S = T.S; const h = CORE.hint(S); ok(/「.+」 기계가 남은 6 가지/.test(h), '귀띔: ' + h); ok(!CORE.stars(T).b, '귀띔을 쓰면 별 하나가 빠진다'); }
// 조사
ok(CORE.jo('간섭 0', '이라면', '라면') === '간섭 0이라면' && CORE.jo('간섭 0.25', '이라면', '라면') === '간섭 0.25라면' && CORE.jo('미토콘드리아', '이', '가') === '미토콘드리아가' && CORE.jo('X 연관 열성', '이', '가') === 'X 연관 열성이' && CORE.jo('종성 유전(상염색체)', '이라면', '라면').endsWith(')라면'), '조사: 받침');
// 분수 셈(규칙 쪽)
ok(Fq.str(Fq.Q('26%')) === '13/50' && Fq.dec(Fq.Q('3/4')) === '0.75' && Fq.str(Fq.add(Fq.Q('1/16'), Fq.Q('9/16'))) === '5/8', '분수 셈');

// ---------- 6) 글 ----------
const texts = JSON.stringify(DATA, (k, v) => typeof v === 'function' ? String(v) : v);
ok(!/[\u4E00-\u9FFF\u3400-\u4DBF]/.test(texts), '한자를 쓰지 않는다');
for (const [id, c] of Object.entries(CARDS)) {
  const L = [...c.cut.replace(/\s/g, '')].length; ok(L >= 15 && L <= 30, `카드 ${id}: 지름길 ${L}자(띄어쓰기 빼고) ${c.cut}`);
  ok(/면/.test(c.cut) && /[,·]/.test(c.cut), `카드 ${id}: 지름길이 「A면 ○, B면 ×」 꼴`);
  ok(c.head.length === 3 && c.rows.length >= 2 && c.rows.length <= 4 && c.rows.every(r => r.length === 3 && r.every(x => x.length > 1)), `카드 ${id}: 비교표 ${c.rows.length}줄`);
}
ok(Object.keys(CARDS).length === STAGES.length, `판마다 카드 하나 (${Object.keys(CARDS).length})`);
ok(STAGES.every(st => st.rounds.length >= 2 && st.rounds.length <= 4 && st.time >= 90), '판마다 문제 둘 ~ 넷');

console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
