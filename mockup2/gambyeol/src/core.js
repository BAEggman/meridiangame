/* 유전 감별기 — 규칙. 화면을 모른다(node 에서 검사가 그대로 쓴다).
   한 판 = 문제 몇 개. 문제마다 숨은 답이 후보 가운데 하나 있고, 기계(시험)를 누르면 숨은 답이 내는 결과가 나온다.
   후보 c 는 「지금까지 누른 기계마다, c 가 답이라면 냈을 결과가 나온 결과와 같을 때」 남는다(fits).
   답을 고르면: 결과와 어긋난 후보 → 틀림 · 아직 다른 후보도 남음 → 「아직 정할 수 없음」 · 하나만 남은 그 후보 → 풂.
   계산 문제(calc)는 기계가 중간값만 알려 주고, 고른 값이 답이 아니면 틀림(함정 한 줄).
   시도 = 누른 기계 + 틀림 + 이른 답. 기준 = 문제마다 꼭 필요한 기계 수(need)의 합 + 여유(slack).
   따라 풀기(화면이 차례를 짠다)는 round 에 o.cands(후보 몇만) · o.hidden(숨은 답) · o.key(3점 자료) · o.open(답을 펴 놓은 패) · o.pre(기계를 미리 돌림)를 준다. */
(function (root) {
  'use strict';
  const D = root.DATA;

  // ---------- 분수 ----------
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const Q = s => { if (Array.isArray(s)) return fr(s[0], s[1]); s = String(s).trim(); if (s.endsWith('%')) return fr(Math.round(+s.slice(0, -1) * 1000), 100000); if (s.includes('/')) { const [a, b] = s.split('/'); return fr(+a, +b); } if (s.includes('.')) { const k = s.split('.')[1].length; return fr(Math.round(+s * 10 ** k), 10 ** k); } return fr(+s, 1); };
  const mul = (a, b) => fr(a[0] * b[0], a[1] * b[1]), add = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), sub = (a, b) => add(a, [-b[0], b[1]]), eq = (a, b) => a[0] === b[0] && a[1] === b[1];
  const str = a => a[1] === 1 ? String(a[0]) : a[0] + '/' + a[1];
  const dec = a => { const v = a[0] / a[1]; return String(Math.round(v * 1e6) / 1e6); };
  const F = { fr, Q, mul, add, sub, eq, str, dec };

  // ---------- 씨앗 있는 난수 ----------
  const rng = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickOne = (a, R) => a[Math.floor(R() * a.length)];

  // 받침(조사 고르기): 한글은 끝소리, 숫자 · 로마자는 읽는 소리로
  const BAT = { 0: 1, 1: 1, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 1, 9: 0, L: 1, M: 1, N: 1, R: 1 };
  const jo = (w, a, b) => { const s = String(w).replace(/[\s)\]」'’"%.]+$/, ''), c = s[s.length - 1] || ''; const k = c.charCodeAt(0); const has = k >= 0xAC00 && k <= 0xD7A3 ? (k - 0xAC00) % 28 > 0 : !!BAT[c.toUpperCase()]; return w + (has ? a : b); };

  // ---------- 3점 검정교배 ----------
  const GENES = ['A', 'B', 'C'];
  const diff = (x, y) => [0, 1, 2].filter(i => x[i] !== y[i]);
  // 무리 t 가 부모형에서 혼자 바뀐 유전자(맞짝 둘은 같은 유전자)
  function sepOf(ds, t) { for (const p of Object.keys(ds.par)) { const d = diff(t, p); if (d.length === 1) return GENES[d[0]]; } return null; }
  function crossInfo(ds) {
    const tiles = Object.keys(ds.tiles), sum = g => tiles.filter(t => sepOf(ds, t) === g).reduce((a, t) => a + ds.tiles[t], 0);
    const N = tiles.reduce((a, t) => a + ds.tiles[t], 0) + Object.values(ds.par).reduce((a, b) => a + b, 0);
    const s = {}; GENES.forEach(g => { s[g] = sum(g); });
    const mid = GENES.slice().sort((a, b) => s[a] - s[b])[0], ends = GENES.filter(g => g !== mid);
    const cM = g => fr(100 * (s[g] + s[mid]), N);      // 끝 유전자 g 와 가운데 사이: (그 구간의 단일교차 + 이중교차) ÷ N
    const d1 = cM(ends[0]), d2 = cM(ends[1]), dco = fr(100 * s[mid], N), all = add(d1, d2);
    return { N, s, mid, ends, order: [ends[0], mid, ends[1]], d1, d2, dco, all,
      choices: { ok: all, once: sub(all, dco), direct: sub(all, mul(dco, [2, 1])), one: d1[0] / d1[1] >= d2[0] / d2[1] ? d1 : d2 } };
  }
  const DIST_SAY = {
    ok: i => `${str(i.d1)} + ${str(i.d2)} = ${str(i.all)} cM. 양 끝 사이의 이중교차는 교차가 두 번이라 두 번 셈한다`,
    once: () => '이중교차를 한 번만 셌습니다. 양 끝 사이에서는 교차가 두 번 일어난 것이라 × 2',
    direct: () => '단일교차 무리만 셌습니다. 이중교차 무리도 양 끝 사이에서 교차가 두 번 일어났다',
    one: () => '한 구간만 셌습니다. 양 끝 거리는 두 구간의 합',
  };

  // ---------- 간섭 ----------
  function interfOut(def, m, I) {
    const d1 = fr(def.d1, 100), d2 = fr(def.d2, 100), N = [def.N, 1], exp = mul(mul(d1, d2), N), C = sub([1, 1], Q(I)), dco = mul(exp, C);
    if (m === 'dco') return dco;
    if (m === 'ends') return sub(mul(add(d1, d2), N), mul(dco, [2, 1]));
    if (m === 'ab') return mul(d1, N);
    if (m === 'bc') return mul(d2, N);
    return null;
  }
  const interfExp = def => mul(mul(fr(def.d1, 100), fr(def.d2, 100)), [def.N, 1]);

  // ---------- 문제 ----------
  function round(stageId, ri, o) {
    o = o || {};
    const st = D.STAGES[stageId - 1], def = st.rounds[ri], R = rng(o.seed || 1);
    const S = { st: stageId, ri, def, type: def.type, kind: def.type === 'calc' ? 'calc' : 'deduce', runs: {}, order: [], step: 'ask', tests: 0, wrong: 0, early: 0, hint: false, crossed: {}, guide: false };
    if (def.type === 'table') {
      const set = D.SETS[def.set]; S.set = set; S.cands = Object.keys(set.names).filter(c => !o.cands || o.cands.includes(c)); S.names = Object.assign({}, set.names);
      S.mach = set.mach.map(m => ({ id: m.id, n: m.n, q: m.q }));
      if (o.hidden) S.hidden = o.hidden; else if (o.guide && def.guide) { S.hidden = def.guide; S.guide = true; } else S.hidden = pickOne(S.cands.filter(c => c !== o.avoid), R);
      S.assume = set.assume;
    } else if (def.type === 'tiles') {
      const key = o.key || pickOne(def.pool, R), ds = D.CROSS[key]; S.ds = ds; S.dsKey = key; S.info = crossInfo(ds);
      S.cands = GENES.slice(); S.names = { A: '가운데 A', B: '가운데 B', C: '가운데 C' }; S.hidden = S.info.mid;
      S.mach = shuffle(Object.keys(ds.tiles), R).map(t => ({ id: t, n: t, q: '' }));
      S.dist = shuffle(Object.keys(S.info.choices), R).map(k => ({ id: k, v: S.info.choices[k] }));
      S.assume = `자손 ${S.info.N} · 부모형(가장 많은 두 무리)은 처음부터 열려 있다 · 알파벳 차례는 염색체 위 차례가 아니다`;
    } else if (def.type === 'interf') {
      S.cands = def.cands.slice(); S.names = {}; S.cands.forEach(c => { S.names[c] = '간섭 ' + dec(Q(c)); });
      S.mach = def.mach.map(m => ({ id: m, n: D.INTERF_MACH[m].n, q: D.INTERF_MACH[m].q })); S.broken = def.broken || null;
      S.hidden = o.hidden || pickOne(def.pool, R); S.assume = `차례 A–B–C · A–B ${def.d1} cM(센티모건) · B–C ${def.d2} cM · 자손 ${def.N}`;
    } else {
      S.cands = shuffle(Object.keys(def.cands), R); S.names = {}; S.cands.forEach(c => { S.names[c] = (def.shows && def.shows[c]) || c.replace('%', ' %'); });
      S.mach = (def.probes || []).map(p => ({ id: p.id, n: p.n, q: '' })); S.hidden = def.ans; S.assume = def.note || '';
    }
    if (o.open || o.pre) S.mach.forEach(m => { S.runs[m.id] = out(S, m.id, S.hidden); S.order.push(m.id); });      // 시도로 세지 않는다
    if (o.open) { S.open = true; S.step = 'done'; }
    return S;
  }

  // 기계 m 에서 후보 c 가 답이라면 나올 결과(열쇠 글자). tiles 는 무리 수(후보와 상관없음)
  function out(S, m, c) {
    if (S.type === 'table') return S.set.mach.find(x => x.id === m).out[c];
    if (S.type === 'interf') return str(interfOut(S.def, m, c));
    if (S.type === 'tiles') return String(S.ds.tiles[m]);
    const p = S.def.probes.find(x => x.id === m); return p ? p.v : null;
  }
  function label(S, m, k) {
    if (S.type === 'table') { const M = S.set.mach.find(x => x.id === m), lab = M.lab; return typeof lab === 'function' ? lab(k) : lab[k]; }
    if (S.type === 'interf' || S.type === 'tiles') return k + ' 마리';
    return k;
  }
  function run(S, m) {
    if (S.step !== 'ask' || !S.mach.some(x => x.id === m)) return { ok: false };
    if (m in S.runs) return { ok: true, fresh: false, out: S.runs[m] };
    S.runs[m] = out(S, m, S.hidden); S.order.push(m); S.tests++;
    return { ok: true, fresh: true, out: S.runs[m] };
  }
  // 후보 c 가 지금까지의 결과와 맞는가
  function fits(S, c, runs) {
    runs = runs || S.runs;
    if (S.kind === 'calc') return true;
    if (S.type === 'tiles') {
      const open = Object.keys(runs);
      return !open.some(t => sepOf(S.ds, t) === c && open.some(u => sepOf(S.ds, u) !== c && +runs[t] >= +runs[u]));
    }
    return Object.keys(runs).every(m => out(S, m, c) === runs[m]);
  }
  const left = (S, runs) => S.cands.filter(c => fits(S, c, runs));
  // c 가 왜 지워지는가(지금까지의 결과로)
  function why(S, c) {
    if (S.kind === 'calc') return S.def.cands[c];
    if (S.type === 'tiles') {
      const open = S.order;
      for (const t of open) if (sepOf(S.ds, t) === c) { const u = open.filter(u => sepOf(S.ds, u) !== c && +S.runs[t] >= +S.runs[u]).sort((a, b) => S.runs[a] - S.runs[b])[0]; if (u) return `가운데가 ${c}라면 ${c}만 바뀐 무리 ${t}(${S.runs[t]})가 가장 적어야 하는데, ${u}(${S.runs[u]})가 더 적다`; }
      return null;
    }
    const m = S.order.find(m => out(S, m, c) !== S.runs[m]); if (!m) return null;
    if (S.type === 'interf') {
      const C = sub([1, 1], Q(c)), E = interfExp(S.def), pd = interfOut(S.def, m, c), dco = interfOut(S.def, 'dco', c);
      if (m === 'dco') return `${jo('간섭 ' + dec(Q(c)), '이라면', '라면')} 일치계수 ${dec(C)}, 이중교차형 = 기대 ${str(E)} × ${dec(C)} = ${str(pd)} 마리여야 하는데 ${S.runs[m]} 마리`;
      if (m === 'ends') return `${jo('간섭 ' + dec(Q(c)), '이라면', '라면')} 이중교차 ${str(dco)} 마리, 양 끝 재조합형 = ${str(mul(add(fr(S.def.d1, 100), fr(S.def.d2, 100)), [S.def.N, 1]))} − 2 × ${str(dco)} = ${str(pd)} 마리여야 하는데 ${S.runs[m]} 마리`;
      return null;
    }
    const rule = S.set.rule[c] && S.set.rule[c][m];
    return `${rule ? rule + ' → ' : ''}${jo(S.names[c], '이라면', '라면')} 「${label(S, m, out(S, m, c))}」 · 나온 것은 「${label(S, m, S.runs[m])}」`;
  }
  // 숨은 답이 왜 답인가(풀고 나서 보인다)
  function because(S) {
    const h = S.hidden;
    if (S.kind === 'calc') return S.def.cands[h];
    if (S.type === 'tiles') { const dco = Object.keys(S.ds.tiles).filter(t => sepOf(S.ds, t) === h); return `가장 적은 두 무리 ${dco.map(t => `${t}(${S.ds.tiles[t]})`).join(' · ')}는 부모형 ${Object.keys(S.ds.par).join(' · ')}에서 ${h}만 바뀌었다 → 이중교차 → ${h}가 가운데`; }
    if (S.type === 'interf') { const E = interfExp(S.def), C = sub([1, 1], Q(h)), dco = interfOut(S.def, 'dco', h), sum = mul(add(fr(S.def.d1, 100), fr(S.def.d2, 100)), [S.def.N, 1]); return (!('dco' in S.runs) && 'ends' in S.runs ? `양 끝 재조합형 ${S.runs.ends} = ${str(sum)} − 2 × 이중교차 → 이중교차 ${str(dco)} · ` : '') + `기대 이중교차 ${S.def.d1 / 100} × ${S.def.d2 / 100} × ${S.def.N} = ${str(E)} · 관찰 ${str(dco)} → 일치계수 ${str(dco)} ÷ ${str(E)} = ${dec(C)} → 간섭 = 1 − ${dec(C)} = ${dec(Q(h))}`; }
    const ms = S.order.length ? S.order : S.mach.map(m => m.id);
    return ms.map(m => S.set.rule[h] && S.set.rule[h][m]).filter(Boolean).join(' · ');
  }
  // 답 고르기
  function answer(S, c) {
    if (S.step !== 'ask' || !S.cands.includes(c)) return { t: 'no' };
    if (S.kind === 'calc') {
      if (c === S.hidden) { S.step = 'done'; return { t: 'solved' }; }
      S.wrong++; S.crossed[c] = 1; return { t: 'wrong', why: S.def.cands[c] };
    }
    if (!fits(S, c)) { S.wrong++; S.crossed[c] = 1; return { t: 'wrong', why: why(S, c) }; }
    const L = left(S);
    if (L.length > 1) { S.early++; return { t: 'early', n: L.length - 1, others: L.filter(x => x !== c) }; }
    S.step = S.type === 'tiles' ? 'dist' : 'done';
    return { t: 'solved' };
  }
  // 2판: 양 끝 거리 고르기
  function pickDist(S, id) {
    if (S.step !== 'dist') return { t: 'no' };
    const ch = S.dist.find(d => d.id === id); if (!ch) return { t: 'no' };
    if (id === 'ok') { S.step = 'done'; return { t: 'solved', why: DIST_SAY.ok(S.info) }; }
    S.wrong++; S.crossed['d-' + id] = 1; return { t: 'wrong', why: DIST_SAY[id](S.info) };
  }
  // 숨은 답 하나만 남기는 데 드는 가장 적은 기계 수
  function need(S) {
    if (S.kind === 'calc') return 0;
    const ms = S.mach.map(m => m.id), n = ms.length;
    let best = Infinity;
    for (let mask = 0; mask < 1 << n; mask++) {
      const k = mask.toString(2).replace(/0/g, '').length; if (k >= best) continue;
      const runs = {}; ms.forEach((m, i) => { if (mask >> i & 1) runs[m] = out(S, m, S.hidden); });
      if (left(S, runs).length === 1) best = k;
    }
    return best;
  }
  // 귀띔: 남은 후보를 가장 잘 가르는 기계 · 계산 문제의 첫 걸음
  function hint(S) {
    S.hint = true;
    if (S.step === 'dist') return '양 끝 거리 = 두 구간의 합입니다. 구간마다 (그 구간의 단일교차 + 이중교차) ÷ 전체.';
    if (S.kind === 'calc') return S.def.hint;
    const L = left(S);
    if (S.type === 'tiles') {
      const seen = new Set(S.order.map(t => sepOf(S.ds, t))), t = S.mach.map(m => m.id).find(t => !seen.has(sepOf(S.ds, t)));
      if (t) return `부모형이 아닌 여섯 무리는 맞짝(서로 거꾸로인 무리) 셋입니다. 맞짝마다 하나씩 열어 가장 적은 무리를 찾으세요. 아직 안 연 맞짝: ${t}`;
      return '가장 적은 무리를 부모형과 견주어 보세요. 혼자 바뀐 유전자가 가운데입니다.';
    }
    if (L.length > 1) {
      const cand = S.mach.filter(m => !(m.id in S.runs)).map(m => ({ m, k: new Set(L.map(c => out(S, m.id, c))).size })).sort((a, b) => b.k - a.k)[0];
      if (cand && cand.k > 1) return `「${cand.m.n}」 기계가 남은 ${L.length} 가지를 가릅니다.`;
    }
    return '지금까지의 결과에 맞는 후보는 하나뿐입니다. 결과마다 「이 후보가 답이라면 무엇이 나왔을까」를 따져 보세요.';
  }

  // ---------- 판 ----------
  function stage(id, o) {
    o = o || {};
    const seed = o.seed || Math.floor(Math.random() * 2 ** 31), R = rng(seed);
    const T = { id, seed, R, ri: 0, rounds: D.STAGES[id - 1].rounds.length, tests: 0, wrong: 0, early: 0, hint: false, need: 0, t: 0, over: false, guide: !!o.guide, done: [] };
    T.S = round(id, 0, { seed: Math.floor(R() * 2 ** 31) + 1, guide: T.guide });
    return T;
  }
  // 지금 문제를 마치고 다음으로(마지막이면 판이 끝난다)
  function next(T) {
    const S = T.S; if (S.step !== 'done') return false;
    T.tests += S.tests; T.wrong += S.wrong; T.early += S.early; T.hint = T.hint || S.hint; T.need += need(S); T.done.push(S);
    if (T.ri + 1 >= T.rounds) { T.over = true; return true; }
    T.ri++; T.S = round(T.id, T.ri, { seed: Math.floor(T.R() * 2 ** 31) + 1, avoid: S.hidden });
    return true;
  }
  const tries = T => T.tests + T.wrong + T.early + (T.over ? 0 : T.S.tests + T.S.wrong + T.S.early);
  const par = T => T.need + D.STAGES[T.id - 1].slack + (T.over ? 0 : need(T.S));
  function stars(T) {
    const st = D.STAGES[T.id - 1], a = tries(T) <= par(T), b = !(T.hint || (!T.over && T.S.hint)), c = T.t <= st.time * 1000;
    return { a, b, c, n: a + b + c };
  }

  const CORE = { F, rng, shuffle, jo, GENES, sepOf, crossInfo, interfOut, interfExp, round, out, label, run, fits, left, why, because, answer, pickDist, need, hint, stage, next, tries, par, stars, DIST_SAY };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
