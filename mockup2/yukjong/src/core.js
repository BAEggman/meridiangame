/* 육종가의 추리 — 규칙. 화면을 모른다(node 로 돈다).
   한 판 = 수수께끼 두셋. 수수께끼마다 숨은 답(유전자형 · 배치 · 상호작용 · 유전 방식)이 있다. 교배를 하나 고르면 한 계절이 지나고 자손 수가 나온다.
   자손 수는 정해진 씨로 뽑은 표본이다: 같은 판 · 같은 회차면 늘 같은 수가 나오고, 「더 키우기」는 같은 줄을 이어 뽑으므로 앞의 수는 그대로다.
   확률은 공식을 쓰지 않고 배우자를 하나하나 짝지어 센다. 그래서 검사가 공식 값(r/2 · (r/2)² · 9 : 7 · 1/2 …)과 맞대 볼 수 있다. */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const { TWO, MONO, EPI, EPI_ORDER, FLOWER, SEX, CROSS, STAGES, CARDS } = D;

  const rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (...xs) => { let h = 0x811c9dc5; for (const x of xs) { h = Math.imul(h ^ (x >>> 0), 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; } return (h >>> 0) || 1; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).split('').map(d => SUP[+d]).join('');
  const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
  const pc = x => r2(x * 100) + ' %';                     // 0.0625 → '6.25 %'
  const frac = x => { for (let d = 1; d <= 64; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-9) return n === 0 ? '0' : n === d ? '1' : n + '/' + d; } return String(r2(x)); };
  const ratio = ps => { const k = ps.map(p => Math.round(p * 64)), g = k.reduce((a, b) => gcd(a, b), 0) || 1; return k.map(x => x / g).join(' : '); };      // 64 분의 몇으로 바꿔 줄인 비

  // ---------- 배우자와 짝짓기 ----------
  // 한 유전자의 배우자: 'Aa' → { A: .5, a: .5 }
  const gam1 = g => { const o = {}; for (const x of g) o[x] = (o[x] || 0) + 1 / g.length; return o; };
  // 두 유전자 F₁ 의 배우자: 배치(ind 독립 · cis 상인 AB/ab · trans 상반 Ab/aB)와 재조합 빈도 r. 재조합 배우자 둘이 r 을 나눠 갖는다
  const gam2 = (arr, r) => { if (arr === 'ind') r = .5; const p = (1 - r) / 2, q = r / 2; return arr === 'trans' ? { AB: q, Ab: p, aB: p, ab: q } : { AB: p, Ab: q, aB: q, ab: p }; };
  // 두 유전자 유전자형('AaBb')의 배우자(두 유전자가 독립일 때)
  const gamG = g => { const a = gam1(g.slice(0, 2)), b = gam1(g.slice(2, 4)), o = {}; for (const x in a) for (const y in b) o[x + y] = (o[x + y] || 0) + a[x] * b[y]; return o; };
  const pair = (x, y) => x < y ? x + y : y + x;            // 큰 글자를 앞에: a + A → 'Aa'
  // 두 배우자 묶음을 짝지어 자손 유전자형 { 'AaBb': 확률 }
  const mate = (g1, g2) => { const o = {}; for (const x in g1) for (const y in g2) { let k = ''; for (let i = 0; i < x.length; i++) k += pair(x[i], y[i]); o[k] = (o[k] || 0) + g1[x] * g2[y]; } return o; };
  const hasA = k => k.slice(0, 2).includes('A'), hasB = k => k.slice(2, 4).includes('B');
  const PHEN = { mono: k => k.includes('A') ? 'A' : 'a', two: k => (hasA(k) ? 'A' : 'a') + (hasB(k) ? 'B' : 'b'), epi: t => k => EPI[t].rule(hasA(k), hasB(k)) };

  // 구름쥐의 자식: 아버지 · 어머니 유전자형 → { m1 아들 은빛 · m0 아들 보통 · f1 딸 은빛 · f0 딸 보통 }
  function kids(mode, dad, mom) {
    const M = SEX[mode], out = { m1: 0, m0: 0, f1: 0, f0: 0 }, add = (s, g, p) => { out[s + (M.ph(s, g) ? 1 : 0)] += p; };
    if (M.link === 'X') { for (const x of mom) for (const y of dad) add(y === 'Y' ? 'm' : 'f', y === 'Y' ? [x] : [x, y].sort(), 1 / mom.length / dad.length); }      // 아버지의 Y 를 받으면 아들, X 를 받으면 딸
    else if (M.link === 'auto') { for (const s of ['m', 'f']) for (const x of dad) for (const y of mom) add(s, [x, y].sort(), .5 / dad.length / mom.length); }
    else for (const s of ['m', 'f']) add(s, [mom[0]], .5);                                   // 미토콘드리아는 어머니(난자의 세포질)에게서만
    return out;
  }
  const parents = (mode, c) => { const M = SEX[mode]; return c === 'ma' ? [M.trait.m, M.norm.f] : [M.norm.m, M.trait.f]; };
  const SEXCLS = [['m1', 'm', 1], ['m0', 'm', 0], ['f1', 'f', 1], ['f0', 'f', 0]];

  // ---------- 무리(표현형)와 그 확률 ----------
  function classes(kind, cross) {
    if (kind === 'mono') return ['A', 'a'].map(k => ({ k, n: MONO[k].n, art: MONO[k].art }));
    if (kind === 'two' || kind === 'map') { const self = cross === 'self2'; return ['AB', 'Ab', 'aB', 'ab'].map(k => ({ k, code: self ? (k[0] === 'A' ? 'A_' : 'aa') + (k[1] === 'B' ? 'B_' : 'bb') : k, n: TWO[k].n, art: TWO[k].art })); }
    if (kind === 'epi') return FLOWER.map(([k, n]) => ({ k, n, art: { flower: k } }));
    return SEXCLS.map(([k, sex, t]) => ({ k, sex, t, n: t ? '은빛 꼬리' : '보통 꼬리' }));
  }
  function dist(kind, truth, cross) {
    let pr, ph;
    if (kind === 'sex') { const [d, m] = parents(truth, cross), o = kids(truth, d, m); return SEXCLS.map(([k]) => ({ k, p: o[k] })); }
    if (kind === 'mono') { const g = gam1(truth); pr = mate(g, cross === 'test1' ? gam1('aa') : g); ph = PHEN.mono; }
    else if (kind === 'epi') { const g = gamG('AaBb'); pr = mate(g, cross === 'test2' ? { ab: 1 } : g); ph = PHEN.epi(truth); }
    else { const g = gam2(truth.arr, truth.r); pr = mate(g, cross === 'test2' ? { ab: 1 } : g); ph = PHEN.two; }
    const cls = classes(kind, cross), p = {}; cls.forEach(c => { p[c.k] = 0; });
    for (const k in pr) p[ph(k)] += pr[k];
    return cls.map(c => ({ k: c.k, p: p[c.k] }));
  }
  // 정해진 씨로 N 마리를 뽑는다. 같은 씨면 N 이 커져도 앞의 N 마리는 같다
  function draw(probs, N, seed) {
    const R = rng(seed), c = probs.map(() => 0), cum = []; let s = 0;
    for (const x of probs) cum.push(s += x.p);
    for (let i = 0; i < N; i++) { const u = R() * s; let j = 0; while (j < cum.length - 1 && u >= cum[j]) j++; c[j]++; }
    return c;
  }

  // ---------- 판 ----------
  const ARR = { ind: '독립', cis: '상인 AB/ab', trans: '상반 Ab/aB' };
  const PARENTAL = { cis: ['AB', 'ab'], trans: ['Ab', 'aB'] }, RECOMB = { cis: ['Ab', 'aB'], trans: ['AB', 'ab'] };
  function newStage(id, run, o) {
    const st = STAGES[id - 1], seed = hash(id, run, 77);
    const S = { id, run, seed, i: 0, gens: 0, wrong: 0, help: false, over: false, par: st.puzzles.reduce((a, p) => a + p.par, 0) };
    if (o && o.plan) {      // 따라 풀기: 정해 준 차례대로. open = 패를 펴 놓음(답이 보인다 · 덤 문제 없음) · cover = 예상표를 덮어 둠
      S.learn = true;
      S.P = o.plan.map((x, i) => { const def = Object.assign({}, st.puzzles[x.i], x.open ? { follow: false } : {}); return { def, truth: x.truth, seed: hash(seed, i, 5), n: i, src: x.i, res: {}, order: [], phase: 'main', wrong: 0, tried: [], open: !!x.open, cover: !!x.cover, peek: {} }; });
      return S;
    }
    S.P = st.puzzles.map((def, i) => { const ps = hash(seed, i, 5), truth = run === 0 ? def.pool[0] : def.pool[Math.floor(rng(hash(ps, 3))() * def.pool.length)]; return { def, truth, seed: ps, n: i, res: {}, order: [], phase: 'main', wrong: 0, tried: [] }; });
    return S;
  }
  // 따라 풀기의 차례: 수수께끼마다 「펴 놓은 패」(그 꼴의 첫 답을 보여 준다) → 「덮은 패」(같은 꼴에서 숨긴 답 · 예상표를 곁에). 마지막 덮은 패는 예상표를 덮어 둔다
  function learnPlan(id, seed) {
    const st = STAGES[id - 1], R = rng(hash(id, seed, 991)), out = [];
    st.puzzles.forEach((def, i) => {
      const calc = def.kind === 'map' && def.ask !== 'arr', pool = calc && def.pool.length > 1 ? def.pool.slice(1) : def.pool;      // 답이 숫자인 꼴은 방금 풀어 보인 것과 다른 수로 낸다(고르는 꼴은 같은 답도 나온다 — 「아까와 다른 것」으로 찍지 못하게)
      out.push({ i, truth: def.pool[0], open: true }); out.push({ i, truth: pool[Math.floor(R() * pool.length)], open: false, cover: i === st.puzzles.length - 1 });
    });
    return out;
  }
  const cur = S => S.P[S.i];
  function fill(P, c) { const r = P.res[c]; r.cls = classes(P.def.kind, c); r.counts = draw(dist(P.def.kind, P.truth, c), r.N, hash(P.seed, P.def.crosses.indexOf(c) + 11)); return r; }
  function cross(S, c) { const P = cur(S); if (!P || P.phase === 'done' || !P.def.crosses.includes(c) || P.res[c]) return null; S.gens++; P.order.push(c); P.res[c] = { c, N: P.def.first, k: 0 }; return fill(P, c); }
  function more(S, c) { const P = cur(S), r = P && P.res[c]; if (!r || r.k >= P.def.max) return null; r.k++; r.N += P.def.more; return fill(P, c); }
  function advance(S) { if (cur(S).phase !== 'done') return false; S.i++; if (S.i >= S.P.length) S.over = true; return true; }
  const stars = S => [S.wrong === 0, !S.help, S.gens <= S.par];
  const followOf = P => P.def.follow ? (P.def.kind === 'epi' ? EPI[P.truth].follow : P.def.kind === 'sex' ? SEX[P.truth].follow : null) : null;

  // 지도 거리를 이 자손으로 잰다: 재조합형 두 무리 ÷ 전체 × 100
  function measure(P) {
    const r = P.res.test2; if (!r) return null; const at = k => r.counts[r.cls.findIndex(c => c.k === k)], [x, y] = RECOMB[P.truth.arr];
    return { rec: [x, y], par: PARENTAL[P.truth.arr], cx: at(x), cy: at(y), N: r.N, R: r1(100 * (at(x) + at(y)) / r.N) };
  }
  // 자가교배 aabb 의 몫: 상인 · 상반 · 독립과 틀리기 쉬운 셈
  const aabbOf = (arr, r) => { const g = gam2(arr, r); return g.ab * g.ab; };
  const AABB = (r) => ({ trans2: (r / 2) ** 2, cis2: ((1 - r) / 2) ** 2, ind: 1 / 16, half: r / 2, sq: r * r });

  // 지금 물음과 고를 것. ready 가 거짓이면 아직 고를 수 없다(교배부터)
  function ask(P) {
    const d = P.def, t = P.truth, fo = followOf(P);
    if (P.phase === 'follow' && fo) return { q: fo.q, list: fo.opts.map(o => [o, o]), ans: fo.ans, ready: true, follow: true };
    const ready = d.par === 0 || P.order.length > 0;
    if (d.kind === 'mono') return { q: '수수께끼 빛풀의 유전자형은?', list: [['AA', 'AA'], ['Aa', 'Aa']], ans: t, ready };
    if (d.kind === 'two') return { q: '두 유전자는 어떻게 놓여 있을까요?', list: [['ind', '독립 · 다른 염색체'], ['cis', '상인 AB/ab'], ['trans', '상반 Ab/aB']], ans: t.arr, ready };
    if (d.kind === 'map' && d.ask === 'dist') {
      const m = measure(P); if (!m) return { q: '이 자손으로 잰 A–B 거리는?', list: [], ans: 'R', ready: false };
      const cand = [['R', m.R], ['rest', r1(100 - m.R)], ['half', r1(m.R / 2)], ['twice', r1(m.R * 2)], ['one', r1(100 * Math.max(m.cx, m.cy) / m.N)]], got = [];
      for (const c of cand) if (got.length < 4 && !got.some(g => g[1] === c[1])) got.push(c);
      return { q: '이 자손으로 잰 A–B 거리는?', list: got.sort((a, b) => a[1] - b[1]).map(([k, v]) => [k, v + ' cM']), ans: 'R', ready };
    }
    if (d.kind === 'map' && d.ask === 'aabb') { const v = AABB(t.r); return { q: '자가수분하면 자손 가운데 aabb 는 몇 %?', list: Object.keys(v).sort((a, b) => v[a] - v[b]).map(k => [k, pc(v[k])]), ans: t.arr === 'trans' ? 'trans2' : 'cis2', ready }; }
    if (d.kind === 'map') return { q: 'F₁ 의 배치는?', list: [['cis', '상인 AB/ab'], ['trans', '상반 Ab/aB']], ans: t.arr, ready };
    if (d.kind === 'epi') return { q: '두 유전자는 어떻게 함께 일할까요?', list: EPI_ORDER.map(k => [k, EPI[k].ratio + ' · ' + EPI[k].n]), ans: t, ready };
    return { q: '은빛 꼬리는 어떻게 유전될까요?', list: d.opts.map(k => [k, SEX[k].n + (SEX[k].more ? ' (' + SEX[k].more + ')' : '')]), ans: t, ready };
  }
  // 고른다. 틀리면 왜 틀렸는지 한 문장. 맞으면 덤 문제로 넘어가거나 끝
  function answer(S, id) {
    const P = cur(S); if (!P || S.over || P.phase === 'done') return null;
    const a = ask(P), tag = P.phase + ':' + id; if (!a.ready || !a.list.some(x => x[0] === id) || P.tried.includes(tag)) return null;
    const was = P.phase, k = key(P, was);
    if (id !== a.ans) { P.wrong++; S.wrong++; P.tried.push(tag); return { ok: false, was, why: why(P, id), key: k, pick: a.list.find(x => x[0] === id)[1], q: a.q }; }
    P.phase = was === 'main' && followOf(P) ? 'follow' : 'done';
    return { ok: true, was, next: P.phase, key: k, pick: a.list.find(x => x[0] === id)[1], q: a.q };
  }

  // 통계 · 자주 틀린 것의 열쇠(늘 같은 글자로 같은 사실을 가리킨다)
  function key(P, phase) {
    const d = P.def, t = P.truth;
    if (d.kind === 'mono') return ['yj:mono:' + t, `검정교배로 ${t} 가리기`];
    if (d.kind === 'two') return ['yj:two:' + t.arr, `검정교배 자손으로 ${ARR[t.arr]} 가리기`];
    if (d.kind === 'map') return ['yj:map:' + d.ask, { dist: '재조합형 두 무리로 지도 거리 재기', aabb: '자가교배 aabb = (ab 배우자)²', arr: 'aabb 비율로 상인 · 상반 가리기' }[d.ask]];
    if (d.kind === 'epi') return phase === 'follow' ? ['yj:epi-f:' + t, `${EPI[t].ratio} ${EPI[t].n}: ${EPI[t].follow.kind === 'pure' ? '흰 가운데 흰만 내는 것' : '검정교배 비'}`] : ['yj:epi:' + t, `F₂ ${EPI[t].ratio} = ${EPI[t].n}`];
    return phase === 'follow' ? ['yj:sex-f:' + t, `${SEX[t].n}: 자손 확률`] : ['yj:sex:' + t, `${SEX[t].n} 가리기`];
  }

  // ---------- 왜 틀렸나(한 문장) · 귀띔 · 풀이 ----------
  const sixteen = r => r.cls.map((c, i) => [c.n.replace(' 꽃', ''), r1(16 * r.counts[i] / r.N)]).filter((x, i) => r.counts[i] > 0).map(([a, b]) => a + ' ' + b).join(' : ');      // 보라 12.1 : 흰 3.9
  const pat = (mode, c) => { const d = kids(mode, ...parents(mode, c)), m = d.m1 > 1e-9, f = d.f1 > 1e-9; return m && f ? 'all' : m ? 'sons' : f ? 'daughters' : 'none'; };
  const PAT = { none: '모두 보통', sons: '아들만 은빛', daughters: '딸만 은빛', all: '모두 은빛' };
  const followP = (mode) => { const f = SEX[mode].follow, o = kids(mode, f.dad, f.mom); return f.of === 'm' ? o.m1 / (o.m1 + o.m0) : o.m1 + o.f1; };
  function pureShare(type) {       // F₂ 의 그 색 가운데 자가수분해도 그 색만 내는 것의 몫
    const f2 = mate(gamG('AaBb'), gamG('AaBb')), ph = PHEN.epi(type), of = EPI[type].follow.of; let all = 0, pure = 0;
    for (const g in f2) { if (ph(g) !== of) continue; all += f2[g]; const kid = mate(gamG(g), gamG(g)); if (Object.keys(kid).every(x => ph(x) === of)) pure += f2[g]; }
    return pure / all;
  }
  const tcRatio = (type, order) => { const d = dist('epi', type, 'test2'), p = k => d.find(x => x.k === k).p; return ratio(order.map(p)); };

  // 예상표(따라 풀기): 이 교배에서 후보마다 기대되는 자손. 줄 = { id(보기의 id), name, probs(무리마다의 몫), say(짧은 말) }. 셈은 모두 dist 가 한다
  // 거리 재기 · aabb 셈처럼 후보가 숫자인 수수께끼는 null(대신 work 의 풀어 둔 셈)
  function expect(P, c) {
    const d = P.def, t = P.truth, kind = d.kind;
    if (kind === 'map' && d.ask !== 'arr') return null;
    const a = ask(Object.assign({}, P, { phase: 'main' })), name = id => a.list.find(x => x[0] === id)[1];
    let ids, truthOf, say, note = '';
    if (kind === 'mono') { ids = ['AA', 'Aa']; truthOf = id => id; say = (id, pr) => pr[1].p < 1e-9 ? '모두 빛남' : '빛남 : 어두움 = ' + ratio(pr.map(x => x.p)); note = `${c === 'test1' ? '검정교배' : '자가수분'} 자손이 모두 빛나도 Aa 일 수 있습니다(한 그루마다 ${c === 'test1' ? '1/2' : '3/4'}). 어두운 것이 하나라도 나오면 Aa, 더 키워도 안 나오면 AA 쪽입니다.`; }
    else if (kind === 'two') {
      const r = t.arr === 'ind' ? .15 : t.r; ids = ['ind', 'cis', 'trans']; truthOf = id => ({ arr: id, r: id === 'ind' ? .5 : r });
      say = c === 'test2' ? id => ({ ind: '넷이 1 : 1 : 1 : 1', cis: 'AB · ab 많고 Ab · aB 적다', trans: 'Ab · aB 많고 AB · ab 적다' }[id]) : id => ({ ind: '9 : 3 : 3 : 1 · aabb 는 1/16', cis: 'aabb 가 1/16(6.25 %)보다 많다', trans: 'aabb 가 1/16(6.25 %)보다 드물다' }[id]);
      note = c === 'test2' ? '검정교배 자손의 비가 곧 F₁ 배우자의 비입니다. 많은 두 무리가 부모형 — 이름이 아니라 개수로 정합니다.' : '자가수분으로는 aabb 의 몫을 봅니다. 검정교배가 더 또렷합니다.';
    }
    else if (kind === 'map') { ids = ['cis', 'trans']; truthOf = id => ({ arr: id, r: t.r }); say = id => `aabb = ${id === 'cis' ? '((1 − r)/2)²' : '(r/2)²'} = ${pc(aabbOf(id, t.r))}`; note = 'aabb 는 양쪽에서 ab 배우자를 하나씩 받아야 나옵니다. 상인이면 ab 가 부모형 배우자(많다), 상반이면 재조합 배우자(적다).'; }
    else if (kind === 'epi') {
      const n = c === 'self2' ? 16 : 4; ids = EPI_ORDER.slice(); truthOf = id => id;
      say = (id, pr) => pr.map((x, i) => [FLOWER[i][1].replace(' 꽃', ''), Math.round(x.p * n)]).filter(x => x[1] > 0).map(x => x[0] + ' ' + x[1]).join(' : ');
      note = c === 'self2' ? 'F₂ 는 16칸입니다. 자손 수를 (전체 ÷ 16)으로 나눠 16칸 비로 바꿔 견줍니다.' : '검정교배는 4칸(AaBb · Aabb · aaBb · aabb)입니다. 여러 방식이 같은 비를 내기도 합니다 — 자가수분 F₂ 가 더 잘 가립니다.';
    }
    else { ids = d.opts.slice(); truthOf = id => id; say = id => PAT[pat(id, c)]; note = '아들은 아버지의 Y 를, 딸은 아버지의 X 를 받습니다. 아들과 딸을 따로 봅니다.'; }
    const k2 = kind === 'map' ? 'two' : kind;
    return { c, truth: kind === 'mono' || kind === 'epi' || kind === 'sex' ? t : t.arr, note, rows: ids.map(id => { const pr = dist(k2, truthOf(id), c); return { id, name: name(id), probs: pr, say: say(id, pr) }; }) };
  }
  // 풀어 둔 셈(따라 풀기 · 후보가 숫자인 지도 거리 수수께끼): full = 다 적은 줄(펴 놓은 패) · blank = 빈칸(□)을 남긴 줄(덮은 패). 없으면 null
  function work(P) {
    const d = P.def, t = P.truth; if (d.kind !== 'map' || d.ask === 'arr') return null;
    if (d.ask === 'dist') {
      const m = measure(P); if (!m) return { full: '검정교배 자손의 비가 곧 F₁ 배우자의 비입니다. 적은 두 무리가 재조합형 — 둘을 더해 전체로 나눕니다(교배부터).', blank: '검정교배 자손의 비가 곧 F₁ 배우자의 비입니다. 적은 두 무리가 재조합형 — 둘을 더해 전체로 나눕니다(교배부터).' };
      return { full: `재조합형 = 적은 두 무리 ${m.rec[0]} ${m.cx} + ${m.rec[1]} ${m.cy} = ${m.cx + m.cy} → ${m.cx + m.cy} ÷ ${m.N} × 100 = ${m.R} cM`, blank: `재조합형 = 적은 두 무리 □ + □ = □ → □ ÷ ${m.N} × 100 = □ cM` };
    }
    const g = gam2(t.arr, t.r), tr = t.arr === 'trans';
    return { full: `${tr ? '상반(Ab/aB)' : '상인(AB/ab)'}에서 ab 는 ${tr ? '재조합' : '부모형'} 배우자 → ab = ${tr ? 'r/2' : '(1 − r)/2'} = ${r2(g.ab)} → aabb = ${r2(g.ab)} × ${r2(g.ab)} = ${pc(g.ab * g.ab)}`, blank: `ab 배우자 = □ (상인이면 (1 − r)/2 · 상반이면 r/2) → aabb = □ × □ = □ %` };
  }

  function why(P, id) {
    const d = P.def, t = P.truth;
    if (d.kind === 'mono') {
      const r = P.res.test1 || P.res.self1, rec = r ? r.counts[1] : 0, N = r ? r.N : 0, test = !!P.res.test1;
      if (id === 'AA') return rec ? `어두운(aa) 자손이 ${rec} 그루 나왔습니다. aa 는 양쪽 부모에게서 a 를 하나씩 받아야 하니, 수수께끼 빛풀도 a 를 가졌습니다.` : `모두 빛나도 Aa 일 수 있습니다. Aa 인데 ${N} 그루가 모두 빛날 확률은 (${test ? '1/2' : '3/4'})${sup(N)} 입니다. 더 키워 보세요.`;
      return `AA 는 A 만 주므로 자손이 모두 빛납니다. 어두운 자손이 하나도 없으면 AA 쪽입니다.`;
    }
    if (d.kind === 'two') {
      if (t.arr === 'ind') return `두 유전자가 따로 다니면(독립) 배우자 넷이 1/4 씩이라 검정교배 자손이 1 : 1 : 1 : 1 입니다. 차이가 작으면 작은 표본의 흔들림일 수 있으니 더 키워 봅니다.`;
      const [x, y] = PARENTAL[t.arr];
      if (!P.res.test2) return `자가수분 F₂ 의 aabb 는 독립이면 1/16, 상인이면 그보다 많고, 상반이면 아주 드뭅니다. 검정교배를 하면 바로 보입니다.`;
      if (id === 'ind') return `네 무리가 같지 않고 ${x} · ${y} 가 많습니다. 한 염색체에 함께 있어(연관) 부모형이 많이 나온 것입니다.`;
      return `가장 많은 두 무리 ${x} · ${y} 가 부모형입니다. ${t.arr === 'cis' ? 'A 와 B 가 한 염색체에 함께 있는 상인' : 'A 와 b 가 한 염색체에 있는 상반'}입니다. 이름이 아니라 개수로 정합니다.`;
    }
    if (d.kind === 'map' && d.ask === 'dist') {
      const m = measure(P), rec = m.rec.join(' · '), par = m.par.join(' · ');
      return { rest: `많은 두 무리(${par})는 부모형입니다. 재조합형은 적은 두 무리(${rec})이고, 재조합 빈도는 50 % 를 넘지 않습니다.`,
        half: `검정교배 자손의 비가 곧 F₁ 배우자의 비입니다. 재조합형 두 무리(${rec})를 더한 비율이 거리이고, 2 로 나누지 않습니다.`,
        twice: `재조합형 두 무리(${rec})의 합을 한 번만 셉니다: 합 ÷ 전체 × 100.`,
        one: `재조합형은 두 무리(${rec})입니다. 한 무리만 세면 거리가 모자랍니다.` }[id];
    }
    if (d.kind === 'map' && d.ask === 'aabb') {
      const tr = t.arr === 'trans';
      return { cis2: `상반(Ab/aB)에서 ab 는 교차해야 생기는 재조합 배우자라 r/2 입니다. (1 − r)/2 는 상인일 때입니다.`,
        trans2: `상인(AB/ab)에서 ab 는 부모형 배우자라 (1 − r)/2 입니다. r/2 는 상반일 때입니다.`,
        ind: `6.25 %(1/16)는 독립일 때입니다. 연관이면 배우자가 1/4 씩이 아닙니다.`,
        half: `ab 배우자의 몫만 셌습니다. aabb 는 양쪽 부모에게서 ab 를 하나씩 받아야 하니 제곱합니다.`,
        sq: tr ? `재조합 빈도 r 은 재조합 배우자 둘(AB · ab)의 합이라, ab 하나는 r/2 입니다. 그다음에 제곱합니다.` : `상인에서 ab 는 부모형 배우자라 (1 − r)/2 입니다. r 은 재조합형의 몫입니다.` }[id];
    }
    if (d.kind === 'map') {
      const r = P.res.self2, got = r ? pc(r.counts[3] / r.N) : '?';
      return id === 'cis' ? `aabb 가 ${got} 로 드뭅니다. 상인이면 ab 가 부모형 배우자라 aabb = ((1 − r)/2)² = ${pc(aabbOf('cis', t.r))} 쯤 나옵니다. 드물면 ab 가 재조합 배우자인 상반입니다.`
        : `aabb 가 ${got} 로 많습니다. 상반이면 ab 가 재조합 배우자라 aabb = (r/2)² = ${pc(aabbOf('trans', t.r))} 밖에 안 됩니다. 많으면 상인입니다.`;
    }
    if (d.kind === 'epi' && P.phase === 'follow') {
      const fo = EPI[t].follow;
      if (fo.kind === 'pure') return { '1/4': '분모는 F₂ 전체(16칸)가 아니라 흰 꽃 12칸입니다. 흰만 내는 것은 AA 4칸 → 4/12.', '1/12': 'AABB 하나만 셌습니다. A 가 AA 이면 B 가 무엇이든 자손이 모두 흰 꽃입니다 → AA 4칸.', '1/2': 'Aa 를 자가수분하면 aa 자손(흰 꽃이 아님)이 나옵니다. AA 만 셉니다.' }[id];
      return id === EPI[t].ratio ? `F₂ 비를 그대로 썼습니다. F₂ 16칸에서 칸마다의 색을 찾아 검정교배 4칸(AaBb · Aabb · aaBb · aabb)에 옮깁니다.` : `검정교배 자손은 AaBb · Aabb · aaBb · aabb 넷이 1 : 1 : 1 : 1 입니다. ${EPI[t].say} — 넷의 색을 세면 ${fo.ans} 입니다.`;
    }
    if (d.kind === 'epi') {
      const r = P.res.self2;
      if (r) return `F₂ 를 16칸으로 바꾸면 ≈ ${sixteen(r)} 입니다. ${EPI[id].n} 방식이면 ${EPI[id].ratio} — ${EPI[id].say}.`;
      return `검정교배 비는 여러 방식이 같을 수 있습니다(9 : 7 과 13 : 3 은 둘 다 1 : 3). 자가수분 F₂ 를 16칸 비로 봅니다.`;
    }
    // 구름쥐
    if (P.phase === 'follow') {
      const f = SEX[t].follow;
      if (t === 'si') return { '3/4': '아들만 셌습니다(BB · Bb = 3/4). 딸은 BB 만 은빛(1/4) → (3/4 + 1/4) ÷ 2.', '1/4': '딸만 셌습니다(BB = 1/4). 아들은 BB · Bb 가 은빛(3/4) → 평균합니다.', '3/8': '아들 몫(3/4 × 1/2)만 더했습니다. 딸 몫(1/4 × 1/2)도 더합니다.' }[id] || '아들과 딸을 따로 세고 평균합니다.';
      if (t === 'xr') return { '0': '보인자 어머니(XᴬXᵃ)는 아들에게 Xᵃ 를 반의 확률로 줍니다. 아들은 X 를 어머니에게서만 받습니다.', '1/4': '자식 전체가 아니라 아들 가운데를 물었습니다. 아들만 → 1/2.', '1': '어머니는 Xᴬ 와 Xᵃ 를 반씩 줍니다.' }[id];
      if (t === 'xd') return '아버지(XᵃY)는 Xᴬ 를 주지 않습니다. 은빛은 어머니(XᴬXᵃ)의 Xᴬ 에서만 오고, 그 확률이 아들 · 딸 모두 1/2 입니다.';
      return '자식의 미토콘드리아는 난자의 세포질에서 옵니다. 아버지가 은빛이어도 자식에게 가지 않습니다.';
    }
    const done = P.order, cs = ['ma', 'fe'].filter(c => pat(t, c) !== pat(id, c)), c = cs.find(x => done.includes(x)) || cs[0];
    if (!c) return `${SEX[id].n}과는 맞지 않습니다.`;
    const seen = done.includes(c), extra = (id === 'xr' || id === 'xd') && ['sons', 'all'].includes(pat(t, 'ma')) && SEX[t].link !== 'X' ? ' 아들은 아버지의 Y 를 받으니, 아버지 → 아들 전달이 있으면 X 연관이 아닙니다.'
      : id === 'mt' ? ' 미토콘드리아는 아버지에게서 오지 않습니다.' : t === 'mt' ? ' 아버지 쪽 0, 어머니 쪽 전부면 미토콘드리아입니다.' : '';
    return seen ? `${CROSS[c].n} 의 자식이 ${PAT[pat(t, c)]}입니다. ${SEX[id].short}이면 ${PAT[pat(id, c)]}이어야 합니다.${extra}` : `${SEX[id].short}이면 ${CROSS[c].n} 의 자식이 ${PAT[pat(id, c)]}이어야 합니다. 그 교배를 해 보면 가려집니다.`;
  }
  function hint(P) {
    const d = P.def;
    if (P.phase === 'follow') return d.kind === 'epi' ? (EPI[P.truth].follow.kind === 'pure' ? '흰 꽃은 F₂ 16칸 가운데 12칸. 그 가운데 자가수분해도 aa 가 안 나오는 칸만 셉니다.' : 'F₂ 16칸에서 칸마다의 색을 찾아 검정교배 4칸(AaBb · Aabb · aaBb · aabb)에 옮깁니다.') : '아들과 딸을 따로 세고, 물은 것이 아들 가운데인지 자식 전체인지 봅니다.';
    if (d.kind === 'mono') return '검정교배 자손에 어두운 것이 하나라도 있으면 Aa. 모두 빛나면 더 키워 봅니다.';
    if (d.kind === 'two') return '검정교배 자손에서 가장 많은 두 무리가 부모형입니다. 넷이 비슷하면 독립.';
    if (d.kind === 'map' && d.ask === 'dist') return '재조합형 = 적은 두 무리. 거리(cM) = 재조합형 두 무리 ÷ 전체 × 100.';
    if (d.kind === 'map' && d.ask === 'aabb') return 'aabb = (ab 배우자)². 상반이면 ab 는 재조합 배우자라 r/2.';
    if (d.kind === 'map') return 'aabb 비율 = (ab 배우자)². 상인이면 ((1 − r)/2)², 상반이면 (r/2)².';
    if (d.kind === 'epi') { const r = P.res.self2; return r ? `F₂ 를 16칸으로 바꾸면 ≈ ${sixteen(r)}.` : '자가수분 F₂ 의 수를 16칸 비로 바꿔 봅니다(전체 ÷ 16 으로 나눈다).'; }
    return '은빛 아버지의 아들 · 딸을 따로 봅니다. 아들은 아버지의 Y 를, 딸은 아버지의 X 를 받습니다.' + (d.opts.includes('mt') ? ' 미토콘드리아는 어머니에게서만 옵니다.' : '');
  }
  // 풀이: 머리 한 줄과 설명 줄들(그림은 화면이 core 의 셈으로 그린다)
  function solve(P) {
    const d = P.def, t = P.truth;
    if (d.kind === 'mono') return t === 'Aa' ? { h: 'Aa 였습니다', t: ['Aa × aa → Aa : aa = 1 : 1. 어두운 자손은 수수께끼 빛풀이 a 를 줘야만 나옵니다.', 'Aa 를 자가수분하면 빛남 : 어두움 = 3 : 1.'] }
      : { h: 'AA 였습니다', t: ['AA × aa → 모두 Aa 라 빛납니다.', '모두 빛나도 Aa 일 수는 있지만, 많이 키울수록 그 확률이 줄어듭니다: Aa 인데 n 그루가 모두 빛날 확률 (1/2)ⁿ.'] };
    if (d.kind === 'two') return t.arr === 'ind' ? { h: '독립이었습니다', t: ['A 와 B 가 다른 염색체에 있어 배우자 넷이 1/4 씩 → 검정교배 1 : 1 : 1 : 1.'] }
      : { h: `${ARR[t.arr]} · ${Math.round(t.r * 100)} cM`, t: [`많은 ${PARENTAL[t.arr].join(' · ')} 가 부모형(각 ${pc((1 - t.r) / 2)}), 적은 ${RECOMB[t.arr].join(' · ')} 가 교차로 생긴 재조합형(각 ${pc(t.r / 2)}).`, t.arr === 'cis' ? 'A 와 B 가 한 염색체에 함께 있습니다.' : 'A 와 b 가 한 염색체에, a 와 B 가 다른 쪽 염색체에 있습니다.'] };
    if (d.kind === 'map' && d.ask === 'dist') { const m = measure(P); return { h: `${m.R} cM`, t: [`재조합형 ${m.rec[0]} ${m.cx} + ${m.rec[1]} ${m.cy} = ${m.cx + m.cy} · ${m.cx + m.cy} ÷ ${m.N} × 100 = ${m.R} cM.`, `이 빛풀의 진짜 거리는 ${Math.round(t.r * 100)} cM 입니다. 많이 키울수록 잰 값이 진짜에 가까워집니다.`] }; }
    if (d.kind === 'map') {
      const g = gam2(t.arr, t.r), r = P.res.self2;
      return { h: d.ask === 'aabb' ? `aabb = ${pc(g.ab * g.ab)}` : `${ARR[t.arr]} 였습니다`, t: [`${ARR[t.arr]} 의 ab 배우자 = ${t.arr === 'cis' ? '(1 − r)/2' : 'r/2'} = ${r2(g.ab)}. aabb = ab × ab = ${pc(g.ab * g.ab)}.`, r ? `키운 ${r.N} 그루 가운데 aabb 는 ${r.counts[3]} 그루(${pc(r.counts[3] / r.N)}).` : '독립이었다면 1/16 = 6.25 %.'] };
    }
    if (d.kind === 'epi') { const e = EPI[t]; return { h: `${e.ratio} · ${e.n}`, t: [e.say + '.', `F₁ AaBb 를 aabb 와 검정교배하면 ${e.follow.kind === 'tc' ? e.follow.order.map(k => FLOWER.find(f => f[0] === k)[1].replace(' 꽃', '')).join(' : ') + ' = ' + tcRatio(t, e.follow.order) : '흰 : 보라 : 분홍 = ' + tcRatio(t, ['wht', 'pur', 'pnk'])}.`] }; }
    const s = SEX[t];
    return { h: s.n + (s.more ? ` (${s.more})` : ''), t: [`은빛 ♂ × 보통 ♀ → ${PAT[pat(t, 'ma')]} · 은빛 ♀ × 보통 ♂ → ${PAT[pat(t, 'fe')]}.`, { xr: '아버지의 X 는 딸에게만 갑니다. 아들은 어머니의 X 를 받으니, 은빛 어머니(XᵃXᵃ)의 아들은 모두 은빛.', xd: '은빛 아버지(XᴬY)의 X 는 딸에게만 가서 딸이 모두 은빛, 아들은 아버지의 Y 를 받아 보통.', si: '상염색체 유전자라 아버지 → 아들로 넘어갑니다. Bb 는 수컷에서 은빛, 암컷에서 보통.', mt: '자식의 미토콘드리아는 난자에서 옵니다. 아버지 쪽 0, 어머니 쪽 전부.' }[t]] };
  }

  const CORE = { rng, hash, gam1, gam2, gamG, mate, PHEN, kids, parents, classes, dist, draw, newStage, learnPlan, expect, work, cur, cross, more, advance, stars, ask, answer, key, why, hint, solve, measure, aabbOf, AABB, pureShare, tcRatio, followP, followOf, pat, PAT, frac, ratio, pc, r1, r2, sup, sixteen, ARR, PARENTAL, RECOMB };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
