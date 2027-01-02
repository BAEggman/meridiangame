/* 족보 품평회 — 규칙. 화면 없이 돈다(node 에서 검사 · 가상 손이 그대로 쓴다).
   카드 한 장 = 자손 한 무리(눈금 n). 손패 여덟 장에서 다섯 장까지 골라 내면, 고른 눈금들이 이루는 비율(최대공약수로 나눈 것)이 족보가 된다.
   점수 = (족보 칩 + 카드 눈금 합) × 족보 배수 → 도우미 → 이름 부르기 덤(× RULE.bonus). 심사 셋(목표 점수)을 내기 넷 · 버리기 셋 안에 넘기면 판을 깬다.
   검정교배 · 집단 · 성별 무리는 꼴(배우자 · 유전자형 · 성)이 맞아야 그 족보가 되고, 꼴이 안 맞으면 보통 눈금으로 센다.
   GEN 은 족보마다의 교배를 칸마다 세어 비율을 다시 만든다(자료의 비율이 맞는지 검사가 이것과 견준다). */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const { HANDS, HELPERS, ANTES, BOSS, REWARD, PRICE, RULE } = D;

  // ---------- 난수(판에 상태를 적어 두어 저장 · 이어 하기가 된다) ----------
  const rnd = run => { let a = run.rs = (run.rs + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, run) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(run) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const reduce = vs => { const g = vs.reduce(gcd, 0) || 1; return vs.map(v => v / g); };
  const keyOf = vs => reduce(vs).slice().sort((a, b) => b - a).join(':');

  // ---------- 교배를 칸마다 센다 ----------
  const GEN = (() => {
    // 한 유전자: g = 우성 대립유전자 수(0 · 1 · 2). 돌려주는 값은 그 족보 cls 의 몇째 무리인가(null 이면 죽음)
    const ONE = { dom: g => g ? 0 : 1, inc: g => [2, 1, 0][g], lethal: g => g === 2 ? null : g ? 0 : 1, tc1: g => g ? 0 : 1 };
    // 두 유전자: a · b = A · B 의 우성 대립유전자 수
    const TWO = {
      di: (a, b) => a ? (b ? 0 : 1) : (b ? 2 : 3), tc4: (a, b) => a ? (b ? 0 : 1) : (b ? 2 : 3),
      comp: (a, b) => a && b ? 0 : 1, dup: (a, b) => a || b ? 0 : 1, rec: (a, b) => !a ? 2 : b ? 0 : 1,
      domep: (a, b) => a ? 0 : b ? 1 : 2, sup: (a, b) => a && !b ? 1 : 0, add: (a, b) => a && b ? 0 : a || b ? 1 : 2,
    };
    const tally = (cells, f, k) => { const out = new Array(k).fill(0); cells.forEach(c => { const i = f(...c); if (i !== null) out[i]++; }); return out; };
    const self1 = () => { const c = []; for (const x of [1, 0]) for (const y of [1, 0]) c.push([x + y]); return c; };      // Aa × Aa
    const test1 = () => [[1], [0]];                                                                                     // Aa × aa
    const self2 = () => { const gam = [[1, 1], [1, 0], [0, 1], [0, 0]], c = []; for (const p of gam) for (const q of gam) c.push([p[0] + q[0], p[1] + q[1]]); return c; };      // AaBb × AaBb (16칸)
    const test2 = () => [[1, 1], [1, 0], [0, 1], [0, 0]];                                                                // AaBb × aabb (4칸)
    // 족보 id → 칸마다 센 무리 수(cls 차례)
    function counts(id) {
      const h = HANDS[id], k = h.cls.length;
      if (h.model === 'one') return tally(self1(), ONE[id], k);
      if (h.model === 'tc1') return tally(test1(), ONE.tc1, k);
      if (h.model === 'two') return tally(self2(), TWO[id], k);
      if (h.model === 'tc2') return tally(test2(), TWO[id], k);
      if (id === 'criss' || id === 'morgan') {      // X 연관: 어머니 X 둘 × 아버지 X · Y
        const mom = id === 'criss' ? ['a', 'a'] : ['A', 'a'], out = new Array(k).fill(0);
        for (const m of mom) for (const f of ['A', 'Y']) {
          if (f === 'A') out[0]++;                                         // 딸: 아버지의 X^A 를 받아 모두 우성형
          else out[id === 'criss' ? 1 : m === 'A' ? 1 : 2]++;               // 아들: 어머니의 X 하나로 정해진다
        }
        return out;
      }
      if (id === 'sexinf') {      // Bb × Bb, B 는 남자에서 우성 · 여자에서 열성. 아들 칸 넷 · 딸 칸 넷
        const out = [0, 0, 0, 0];
        for (const x of [1, 0]) for (const y of [1, 0]) { const g = x + y; out[g >= 1 ? 0 : 1]++; out[g === 2 ? 2 : 3]++; }
        return out;
      }
      return null;
    }
    // 두 유전자 F₂ 족보를 aabb 와 검정교배하면(cls 차례)
    const testcross = id => HANDS[id].model === 'two' ? tally(test2(), TWO[id], HANDS[id].cls.length) : HANDS[id].model === 'one' && id !== 'lethal' ? tally(test1(), ONE[id === 'inc' ? 'inc' : 'tc1'], HANDS[id].cls.length) : null;
    // 연관: F₁ 의 배우자 빈도(재조합 빈도 r)
    const gametes = (conf, r) => conf === 'cis' ? { AB: (1 - r) / 2, ab: (1 - r) / 2, Ab: r / 2, aB: r / 2 } : { Ab: (1 - r) / 2, aB: (1 - r) / 2, AB: r / 2, ab: r / 2 };
    // 3점 검정교배: 무리 여덟 { '대립유전자 셋 글자': 수 } → 가운데 · 차례 · 구간 거리(cM) · 양 끝(이웃 구간의 합) · 양 끝만 센 값
    function three(groups, genes) {
      const ks = Object.keys(groups).sort((x, y) => groups[y] - groups[x]), N = ks.reduce((s, k) => s + groups[k], 0);
      const p0 = ks[0], p1 = ks[1], dco = ks[ks.length - 1], other = (i, ch) => ch === p0[i] ? p1[i] : p0[i];
      const flip = (k, i) => k.slice(0, i) + other(i, k[i]) + k.slice(i + 1);
      const mid = [0, 1, 2].find(i => flip(dco, i) === p0 || flip(dco, i) === p1), ends = [0, 1, 2].filter(i => i !== mid);
      const rec = (i, j) => ks.filter(k => (k[i] === p0[i]) !== (k[j] === p0[j])).reduce((s, k) => s + groups[k], 0) / N * 100;
      const d1 = rec(ends[0], mid), d2 = rec(mid, ends[1]);
      return { mid: genes ? genes[mid] : mid, order: [ends[0], mid, ends[1]].map(i => genes ? genes[i] : i), d1, d2, ends: d1 + d2, direct: rec(ends[0], ends[1]), parental: [p0, p1], dco: [ks[ks.length - 2], dco], N };
    }
    const coincidence = (obs, d1, d2, N) => obs / (d1 * d2 * N);
    const interference = (obs, d1, d2, N) => 1 - coincidence(obs, d1, d2, N);
    const outerNoInterference = (d1, d2) => d1 + d2 - 2 * d1 * d2;
    // 하디-바인베르크
    const hw = p => [p * p, 2 * p * (1 - p), (1 - p) * (1 - p)];
    const carrierFromAffected = q2 => { const q = Math.sqrt(q2); return 2 * q * (1 - q); };
    const recessiveLethal = (q, gen) => { for (let i = 0; i < gen; i++) q = q / (1 + q); return q; };
    // 확률
    const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
    return { ONE, TWO, counts, testcross, gametes, three, coincidence, interference, outerNoInterference, hw, carrierFromAffected, recessiveLethal, choose };
  })();

  // ---------- 카드 ----------
  const TL = ['AB', 'Ab', 'aB', 'ab'], PL = ['AA', 'Aa', 'aa'];
  const kindOf = c => c.g && TL.includes(c.g) ? 'T' : c.g && PL.includes(c.g) ? 'P' : c.s ? 'S' : 'N';
  function make(spec, u) {      // [눈금, 꼴] → 카드
    const [n, tag] = spec, c = { u, n };
    if (tag && (TL.includes(tag) || PL.includes(tag))) c.g = tag;
    else if (tag && /^[♀♂][01]$/.test(tag)) { c.s = tag[0]; c.p = +tag[1]; }
    return c;
  }
  const tagOf = c => c.g || (c.s ? c.s + c.p : '');
  // 눈금 비율 → 족보(보통 눈금으로 셀 때)
  const KEYS = {}; Object.keys(HANDS).forEach(id => { const h = HANDS[id]; if (h.r && h.r.length) KEYS[keyOf(h.r)] = id; });
  const opposite = { AB: 'ab', ab: 'AB', Ab: 'aB', aB: 'Ab' };

  // 고른 카드 → { id, cls: 카드 u → 무리 차례, r: 이 카드들의 비(보이는 차례), x: 덧붙는 값, locked: 아직 안 열린 족보 }
  function judge(cards, ante) {
    if (!cards || !cards.length) return null;
    const open = id => HANDS[id].ante <= (ante || 9), ks = cards.map(kindOf), all = k => ks.every(x => x === k);
    const out = (id, map, x) => ({ id, cls: map, r: HANDS[id].cls.map((_, i) => cards.filter(c => map[c.u] === i).reduce((s, c) => s + c.n, 0)), x: x || null });
    let lockedSpecial = null;
    // 같은 꼴(검정교배 · 집단 · 성별) 카드끼리 낼 때 꼴이 겹치면 한 무리를 둘로 센 것이라 족보가 안 된다
    if (ks[0] !== 'N' && all(ks[0]) && new Set(cards.map(tagOf)).size !== cards.length) return { id: 'none', cls: {}, r: [], x: null, locked: null, same: true };
    if (all('T') && cards.length === 4 && new Set(cards.map(c => c.g)).size === 4) {
      const s = cards.slice().sort((a, b) => b.n - a.n), [p1, p2, r1, r2] = s;
      if (p1.n === p2.n && r1.n === r2.n && p2.n > r1.n && opposite[p1.g] === p2.g) {
        const id = p1.g === 'AB' || p1.g === 'ab' ? 'cis' : 'trans', tot = s.reduce((t, c) => t + c.n, 0);
        if (open(id)) { const order = HANDS[id].cls.map(l => l.split(' ')[1]), map = {}; s.forEach(c => { map[c.u] = order.indexOf(c.g); }); return out(id, map, { cM: Math.round((r1.n + r2.n) / tot * 1000) / 10 }); }
        lockedSpecial = id;
      }
    }
    if (all('P') && cards.length === 3 && new Set(cards.map(c => c.g)).size === 3) {
      const by = {}; cards.forEach(c => { by[c.g] = c; });
      const x = by.AA.n, y = by.Aa.n, z = by.aa.n;
      if (y * y === 4 * x * z) {
        if (open('hw')) { const N = x + y + z, p = (2 * x + y) / (2 * N), map = {}; cards.forEach(c => { map[c.u] = PL.indexOf(c.g); }); return out('hw', map, { p, q: 1 - p }); }
        lockedSpecial = 'hw';
      }
    }
    if (all('S') && cards.some(c => c.s === '♀') && cards.some(c => c.s === '♂')) {
      const f = (s, p) => cards.filter(c => c.s === s && c.p === p), one = (s, p) => f(s, p).length === 1 ? f(s, p)[0] : null;
      let id = null, map = {};
      if (cards.length === 2 && one('♀', 1) && one('♂', 0) && one('♀', 1).n === one('♂', 0).n) { id = 'criss'; map[one('♀', 1).u] = 0; map[one('♂', 0).u] = 1; }
      else if (cards.length === 3 && one('♀', 1) && one('♂', 1) && one('♂', 0) && one('♂', 1).n === one('♂', 0).n && one('♀', 1).n === 2 * one('♂', 1).n) { id = 'morgan'; map[one('♀', 1).u] = 0; map[one('♂', 1).u] = 1; map[one('♂', 0).u] = 2; }
      else if (cards.length === 4 && one('♂', 1) && one('♂', 0) && one('♀', 1) && one('♀', 0)) {
        const k = one('♂', 0).n;
        if (one('♂', 1).n === 3 * k && one('♀', 1).n === k && one('♀', 0).n === 3 * k) { id = 'sexinf'; map[one('♂', 1).u] = 0; map[one('♂', 0).u] = 1; map[one('♀', 1).u] = 2; map[one('♀', 0).u] = 3; }
      }
      if (id && open(id)) return out(id, map);
      if (id) lockedSpecial = id;
    }
    const id = KEYS[keyOf(cards.map(c => c.n))];
    if (id && open(id)) {      // 큰 눈금부터 비율의 큰 칸에 짝짓는다
      const h = HANDS[id], slots = h.r.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v || a.i - b.i), map = {};
      cards.slice().sort((a, b) => b.n - a.n).forEach((c, j) => { map[c.u] = slots[j].i; });
      return out(id, map);
    }
    return { id: 'none', cls: {}, r: [], x: null, locked: id && !open(id) ? id : lockedSpecial };
  }

  // ---------- 점수 ----------
  const RATIO = { tc1: 1, tc4: 1, cis: 1, trans: 1 };
  // 도우미마다 하는 일: (족보, 판의 형편) → { c 칩 더함, m 배수 더함, x 배수 곱함 }
  const HELP = {
    small: (P) => ({ c: 15 * P.cards.filter(c => c.n === 1).length }),
    big: (P) => ({ m: P.cards.filter(c => c.n >= 9).length }),
    call: (P) => ({ m: P.named ? 3 : 0 }),
    fresh: (P) => ({ x: P.fresh ? 2 : 1 }),
    twice: (P) => ({ x: P.id !== 'none' && P.prev === P.id ? 2 : 1 }),
    lethal: (P) => P.id === 'lethal' ? { c: 50, m: 2 } : {},
    last: (P) => ({ x: P.last ? 2 : 1 }),
    sixteen: (P) => ({ m: P.cards.reduce((s, c) => s + c.n, 0) === 16 && P.id !== 'none' ? 4 : 0 }),
    tcbox: (P) => ({ c: RATIO[P.id] ? 40 : 0 }),
    shape: (P) => ({ m: ['comp', 'dup', 'add'].includes(P.id) ? 3 : 0 }),
    epi: (P) => ({ m: ['rec', 'domep'].includes(P.id) ? 3 : 0 }),
    link: (P) => ({ x: P.id === 'cis' || P.id === 'trans' ? 2 : 1 }),
    pop: (P) => ({ c: P.id === 'hw' ? 60 : 0 }),
    male: () => ({}), hand: () => ({}), toss: () => ({}), coin: () => ({}),      // 칩 · 손 · 버리기 · 돈에 붙는 것은 따로 센다
  };
  const level = (run, id) => (run.lv && run.lv[id]) || 0;
  const baseOf = (run, id) => { const h = HANDS[id], l = level(run, id); return { chips: h.chips + h.up[0] * l, mult: h.mult + h.up[1] * l }; };
  // P = { id, cards, call('first' | 'ok' | 'auto' | 'bad' | ''), prev, fresh, last, boss } → { total, chips, mult, steps }
  function score(run, P) {
    const id = P.id, b = baseOf(run, id), steps = [{ t: 'base', id, chips: b.chips, mult: b.mult }];
    let chips = b.chips, mult = b.mult;
    const scoring = id === 'none' ? [P.cards.slice().sort((a, c) => c.n - a.n)[0]] : P.cards, has = k => run.helpers.includes(k);
    for (const c of scoring) { const v = c.n * (has('male') && c.s === '♂' ? 2 : 1); chips += v; steps.push({ t: 'card', u: c.u, c: v }); }
    const named = P.call === 'ok' || P.call === 'auto' || P.call === 'first', ctx = Object.assign({}, P, { named, cards: scoring });      // 도우미는 점수에 드는 카드만 본다
    for (const k of run.helpers) {
      const e = HELP[k](ctx); if (!e) continue;
      if (e.c) { chips += e.c; steps.push({ t: 'help', k, c: e.c }); }
      if (e.m) { mult += e.m; steps.push({ t: 'help', k, m: e.m }); }
      if (e.x && e.x !== 1) { mult *= e.x; steps.push({ t: 'help', k, x: e.x }); }
    }
    if (named && id !== 'none') { mult *= RULE.bonus; steps.push({ t: 'call', x: RULE.bonus }); }
    if ((P.boss === 'pair' && id === 'tc1') || (P.boss === 'once' && P.again)) { mult = 1; steps.push({ t: 'boss', k: P.boss, m1: true }); }      // 으뜸 심사의 「배수 1」은 맨 끝에
    const total = Math.floor(chips * mult + 1e-9);
    return { total, chips, mult: Math.round(mult * 100) / 100, steps };
  }

  // ---------- 이름 부르기(간격 반복) ----------
  // mem: { 'id#i': { box, miss, seen } }. 처음 보는 족보는 이름을 보여 주고(first), 그다음은 줄마다 두 번 맞힐 때까지 부른다(ask). 다 익히면 부르지 않는다(auto)
  const lineKey = (id, i) => id + '#' + i;
  function callFor(id, mem, o) {
    const h = HANDS[id]; if (!h || !h.lines) return { kind: 'none' };
    const m = k => mem[k] || { box: 0, miss: 0, seen: false }, k0 = lineKey(id, 0);
    if (o && o.mask) return { kind: 'ask', i: 0 };      // 가림 심사관: 언제나 이름
    if (!m(k0).seen) return { kind: 'first', i: 0 };
    const nameDone = m(k0).box >= RULE.master;
    const cand = h.lines.map((_, i) => i).filter(i => (i === 0 || nameDone) && m(lineKey(id, i)).box < RULE.master);
    if (!cand.length) return { kind: 'auto' };
    const pri = i => { const e = m(lineKey(id, i)); return e.miss > 0 && !e.box ? 0 : 1; };      // 틀린 줄 먼저, 그다음 덜 익은 줄
    cand.sort((a, b) => pri(a) - pri(b) || m(lineKey(id, a)).box - m(lineKey(id, b)).box || a - b);
    return { kind: 'ask', i: cand[0] };
  }
  function answer(mem, id, i, right) {
    const k = lineKey(id, i), e = mem[k] = Object.assign({ box: 0, miss: 0, seen: false }, mem[k]); e.seen = true;
    if (right) e.box = Math.min(3, e.box + 1); else { e.box = 0; e.miss++; }
    return e;
  }
  const seeFirst = (mem, id) => { const k = lineKey(id, 0); mem[k] = Object.assign({ box: 0, miss: 0 }, mem[k], { seen: true }); };
  const mastered = (mem, id) => { const e = mem[lineKey(id, 0)]; return !!(e && e.box >= RULE.master); };
  // 보기 셋(답 하나 · 헷갈리는 둘)을 섞는다
  function options(run, id, i) { const L = HANDS[id].lines[i]; return shuffle([L.a].concat(L.d), run); }

  // ---------- 판 ----------
  function deckOf(ante) { const out = []; let u = 0; ANTES[ante - 1].deck.forEach(([n, k, tag]) => { for (let i = 0; i < k; i++) out.push(make([n, tag], ++u)); }); return out; }
  function newRun(ante, seed) {
    const A = ANTES[ante - 1], deck = deckOf(ante);
    const run = { ante, rs: seed >>> 0 || 1, deck, u: deck.length, money: A.money, helpers: [], lv: {}, blind: 0, phase: A.shop0 ? 'shop' : 'play', B: null, shop: null, seen: {}, prev: null, tally: { hands: 0, wrong: 0, right: 0, peek: 0, shown: 0 }, over: '' };
    if (run.phase === 'shop') openShop(run); else startBlind(run);
    return run;
  }
  const opens = ante => Object.keys(HANDS).filter(id => id !== 'none' && HANDS[id].ante <= ante);
  const sizeOf = run => RULE.size + (run.helpers.includes('hand') ? 1 : 0) - (run.blind === 2 && ANTES[run.ante - 1].boss === 'narrow' ? 1 : 0);
  function startBlind(run) {
    const A = ANTES[run.ante - 1], boss = run.blind === 2 ? A.boss : null;
    const B = { goal: A.goal[run.blind], score: 0, hands: RULE.hands, discards: boss === 'tight' ? 1 : RULE.discards + (run.helpers.includes('toss') ? 1 : 0), boss, draw: shuffle(run.deck.map(c => Object.assign({}, c)), run), hand: [], used: {}, plays: [], again: null, state: 'play' };
    run.B = B; run.phase = 'play'; run.shop = null; refill(run);
    return B;
  }
  function refill(run) {
    const B = run.B, want = sizeOf(run);
    if (B.again) { pull(run, B.again, want - B.hand.length); B.again = null; }
    while (B.hand.length < want && B.draw.length) B.hand.push(B.draw.shift());
  }
  // 그 족보를 이룰 수 있는 카드 묶음들(눈금 · 꼴의 조건). 다시 오기 · 귀띔 · 검사가 쓴다
  function needs(id) {
    const h = HANDS[id], out = [];
    if (h.r && h.r.length) { for (let s = 1; h.r.every(v => v * s <= 15); s++) out.push(h.r.map(v => ({ n: v * s }))); }
    else if (id === 'cis' || id === 'trans') { const big = id === 'cis' ? ['AB', 'ab'] : ['Ab', 'aB'], small = id === 'cis' ? ['Ab', 'aB'] : ['AB', 'ab']; for (let a = 2; a <= 15; a++) for (let b = 1; b < a; b++) out.push([{ n: a, g: big[0] }, { n: a, g: big[1] }, { n: b, g: small[0] }, { n: b, g: small[1] }]); }
    else if (id === 'hw') { for (let x = 1; x <= 15; x++) for (let z = 1; z <= 15; z++) { const y = 2 * Math.sqrt(x * z); if (Number.isInteger(y) && y <= 15) out.push([{ n: x, g: 'AA' }, { n: y, g: 'Aa' }, { n: z, g: 'aa' }]); } }
    else if (id === 'criss') { for (let k = 1; k <= 15; k++) out.push([{ n: k, s: '♀', p: 1 }, { n: k, s: '♂', p: 0 }]); }
    else if (id === 'morgan') { for (let k = 1; 2 * k <= 15; k++) out.push([{ n: 2 * k, s: '♀', p: 1 }, { n: k, s: '♂', p: 1 }, { n: k, s: '♂', p: 0 }]); }
    else if (id === 'sexinf') { for (let k = 1; 3 * k <= 15; k++) out.push([{ n: 3 * k, s: '♂', p: 1 }, { n: k, s: '♂', p: 0 }, { n: k, s: '♀', p: 1 }, { n: 3 * k, s: '♀', p: 0 }]); }
    return out;
  }
  const fits = (c, w) => c.n === w.n && (!w.g || c.g === w.g) && (!w.s || (c.s === w.s && c.p === w.p));
  // 손패 + 뽑을 더미에서 그 족보를 채울 수 있으면 모자란 카드를 더미 맨 위로 올린다(틀린 족보가 곧 다시 오게)
  function pull(run, id, room) {
    const B = run.B; let best = null;
    for (const need of needs(id)) {
      const inHand = B.hand.slice(), fromDraw = [], took = new Set();
      let okAll = true;
      for (const w of need) {
        const hi = inHand.findIndex(c => !took.has(c.u) && fits(c, w));
        if (hi >= 0) { took.add(inHand[hi].u); continue; }
        const di = B.draw.findIndex(c => !took.has(c.u) && fits(c, w));
        if (di >= 0) { took.add(B.draw[di].u); fromDraw.push(B.draw[di]); continue; }
        okAll = false; break;
      }
      if (okAll && fromDraw.length <= room && (!best || fromDraw.length < best.length)) best = fromDraw;
    }
    if (!best || !best.length) return !!best;
    const set = new Set(best.map(c => c.u)); B.draw = best.concat(B.draw.filter(c => !set.has(c.u)));
    return true;
  }
  const pick = (run, us) => us.map(u => run.B.hand.find(c => c.u === u)).filter(Boolean);
  // 내기: us 고른 카드 · call 부르기 결과('first' | 'ok' | 'bad' | 'auto' | '')
  function play(run, us, call) {
    const B = run.B; if (!B || B.state !== 'play' || !B.hands || !us.length || us.length > RULE.pick) return { ok: false };
    const cards = pick(run, us); if (cards.length !== us.length) return { ok: false };
    const j = judge(cards, run.ante), id = j.id;
    const P = { id, cards, call: call || '', prev: run.prev, fresh: id !== 'none' && !run.seen[id], last: B.hands === 1, boss: B.boss, again: id !== 'none' && !!B.used[id] };
    const s = score(run, P);
    B.score += s.total; B.hands--; B.plays.push({ id, total: s.total }); run.tally.hands++;
    if (call === 'ok') run.tally.right++; else if (call === 'bad') run.tally.wrong++;
    if (id !== 'none') { run.seen[id] = true; B.used[id] = true; }
    run.prev = id;
    if (call === 'bad' && id !== 'none') B.again = id;
    const set = new Set(us); B.hand = B.hand.filter(c => !set.has(c.u));
    if (B.score >= B.goal) { B.state = 'won'; run.phase = 'won'; }
    else if (!B.hands) { B.state = 'lost'; run.phase = 'lost'; run.over = 'lost'; }
    else refill(run);
    return { ok: true, j, s, state: B.state };
  }
  function discard(run, us) {
    const B = run.B; if (!B || B.state !== 'play' || !B.discards || !us.length || us.length > RULE.pick) return { ok: false };
    const set = new Set(us); if (B.hand.filter(c => set.has(c.u)).length !== us.length) return { ok: false };
    B.hand = B.hand.filter(c => !set.has(c.u)); B.discards--; refill(run);
    return { ok: true };
  }
  // 심사를 깼다: 상금 → 장터 또는 판 끝
  function cashOut(run) {
    const B = run.B, base = REWARD[run.blind], left = B.hands, coin = run.helpers.includes('coin') ? B.discards : 0, total = base + left + coin;
    run.money += total;
    const lines = [['상금', base], ['남은 내기', left]]; if (coin) lines.push(['저금통 · 남은 버리기', coin]);
    if (run.blind >= 2) { run.phase = 'clear'; run.over = 'clear'; } else { run.blind++; openShop(run); }
    return { total, lines };
  }
  function stars(run) { const A = ANTES[run.ante - 1]; return run.over !== 'clear' ? 0 : 1 + (!run.tally.wrong && !run.tally.peek ? 1 : 0) + (run.tally.hands <= A.stars3 ? 1 : 0); }

  // ---------- 장터 ----------
  function openShop(run) { run.phase = 'shop'; run.shop = { items: offers(run), rr: 0 }; run.B = null; return run.shop; }
  function offers(run) {
    const A = ANTES[run.ante - 1], out = [];
    const hs = shuffle(Object.keys(HELPERS).filter(k => HELPERS[k].ante <= run.ante && !run.helpers.includes(k)), run).slice(0, 2);
    hs.forEach(k => out.push({ t: 'help', k, cost: HELPERS[k].cost }));
    const sells = A.sell.map(s => Array.isArray(s) ? s : [s]);
    for (let i = 0; i < 2; i++) { const s = sells[Math.floor(rnd(run) * sells.length)]; out.push({ t: 'card', spec: s, cost: PRICE.card }); }
    const ids = opens(run.ante); out.push({ t: 'study', id: ids[Math.floor(rnd(run) * ids.length)], cost: PRICE.study });
    return out;
  }
  function buy(run, i) {
    const it = run.shop && run.shop.items[i]; if (!it || it.sold) return { ok: false, why: 'gone' };
    if (run.money < it.cost) return { ok: false, why: 'money' };
    if (it.t === 'help' && run.helpers.length >= RULE.slots) return { ok: false, why: 'full' };
    run.money -= it.cost; it.sold = true;
    if (it.t === 'help') run.helpers.push(it.k);
    else if (it.t === 'card') { const c = make(it.spec, ++run.u); run.deck.push(c); it.u = c.u; }
    else if (it.t === 'study') run.lv[it.id] = level(run, it.id) + 1;
    return { ok: true, it };
  }
  function trim(run, u) { if (run.money < PRICE.trim || run.deck.length <= 12) return { ok: false, why: run.money < PRICE.trim ? 'money' : 'small' }; const i = run.deck.findIndex(c => c.u === u); if (i < 0) return { ok: false }; run.money -= PRICE.trim; run.deck.splice(i, 1); return { ok: true }; }
  function drop(run, k) { const i = run.helpers.indexOf(k); if (i < 0) return false; run.helpers.splice(i, 1); return true; }
  const rerollCost = run => PRICE.reroll + run.shop.rr;
  function reroll(run) { const c = rerollCost(run); if (run.money < c) return { ok: false, why: 'money' }; run.money -= c; run.shop.rr++; run.shop.items = offers(run); return { ok: true }; }
  function leave(run) { if (run.phase !== 'shop') return null; return startBlind(run); }

  // ---------- 손패 훑기(가상 손 · 귀띔) ----------
  function subsets(hand, max) { const out = [], n = hand.length; for (let m = 1; m < (1 << n); m++) { let k = 0; for (let i = 0; i < n; i++) if (m >> i & 1) k++; if (k <= max) out.push(hand.filter((_, i) => m >> i & 1)); } return out; }
  // 지금 손패에서 가장 점수가 큰 내기(이름은 맞힌다고 본다)
  function best(run, o) {
    const B = run.B, all = subsets(B.hand, RULE.pick); let top = null;
    for (const cs of all) {
      const j = judge(cs, run.ante); if (o && o.named === false && j.id === 'none') continue;
      const s = score(run, { id: j.id, cards: cs, call: j.id === 'none' ? '' : 'ok', prev: run.prev, fresh: j.id !== 'none' && !run.seen[j.id], last: B.hands === 1, boss: B.boss, again: j.id !== 'none' && !!B.used[j.id] });
      if (!top || s.total > top.total || (s.total === top.total && cs.length < top.cards.length)) top = { id: j.id, cards: cs, total: s.total };
    }
    return top;
  }

  // ---------- 따라 풀기 ----------
  // 그 판에서 새로 열리는 족보를 하나씩 들인다. 족보마다 도움이 LHELP(3 = 이름과 도해를 보여 주고 묻지 않는다)에서 시작해,
  // 이름을 맞힐 때마다 한 칸 옅어지고(2 도해를 보면서 · 1 지름길 한 줄만 · 0 도움 없이) 틀리면 한 칸 돌아온다.
  // 보여 준 족보와 틀린 족보는 곧바로 다시, 맞힌 족보는 다른 족보를 LGAP 만큼 사이에 두고 다시 나온다(하나 → 둘).
  // 이름을 도움 없이 맞히면 그 족보의 다른 줄을 카드를 펴 놓고 한 번씩 푼다(틀린 줄은 곧바로 다시). 점수 · 내기 수 · 장터 · 별은 없다.
  const LHELP = 3, LGAP = [2, 1], LCAP = 9, LTRY = 3;      // LGAP[다음에 받을 도움] = 사이에 둘 차례 수: 도움 1 은 하나 뒤 · 도움 0 은 둘 뒤. LCAP · LTRY = 끝없이 돌지 않게 하는 마개(아래)
  function learnNew(ante) {
    const ids = opens(ante).filter(id => HANDS[id].ante === ante), it = {};
    ids.forEach(id => { it[id] = { id, help: LHELP, line: 0, due: 0, n: 0, tries: 0, hot: false, named: false, weak: false, done: false, right: 0, wrong: 0 }; });
    return { ante, ids, it, turn: 0, cur: null, last: null, toss: false, over: false, steps: ids.reduce((s, id) => s + 3 + HANDS[id].lines.length, 0), tally: { turns: 0, ask: 0, right: 0, wrong: 0, aim: 0 } };
  }
  // 그 족보가 밟은 걸음: 보여 줌 1 + 이름 셋(도움 2 · 1 · 0) + 다른 줄마다 1
  const learnAt = x => x.done ? 3 + HANDS[x.id].lines.length : x.named ? 3 + x.line : LHELP - x.help;
  const learnDone = L => L.ids.reduce((s, id) => s + learnAt(L.it[id]), 0);
  // 다음 차례의 족보: 곧바로 다시 나올 것 → 때가 된 이름(이른 것부터) → 새 족보 → 때가 된 다른 줄 → 때가 안 됐어도 가장 이른 것(남은 족보가 적을 때).
  // 다른 줄을 새 족보보다 뒤에 두어, 먼저 익힌 족보의 다른 줄이 나중 족보의 이름 사이사이에 끼게 한다
  function learnNext(L) {
    const live = L.ids.map(id => L.it[id]).filter(x => !x.done);
    if (!live.length) { L.cur = null; L.over = true; return null; }
    const met = live.filter(x => x.n > 0), by = (a, b) => a.due - b.due || b.help - a.help || L.ids.indexOf(a.id) - L.ids.indexOf(b.id), due = met.filter(x => x.due <= L.turn).sort(by);
    const x = met.find(x => x.hot) || due.find(x => !x.named) || live.find(x => !x.n) || due[0] || met.filter(x => x.id !== L.last).sort(by)[0] || met.sort(by)[0];
    L.toss = L.ante === 1 && !x.n && L.ids.indexOf(x.id) === 1;      // 1판의 둘째 족보를 보여 주는 차례에 버리기를 한 번 해 본다
    L.cur = x.id; return x;
  }
  // 차례가 끝났다. right: true 맞힘 · false 틀림 · null 보여 주기만 한 차례
  function learnMark(L, right) {
    const x = L.it[L.cur], n = HANDS[x.id].lines.length; x.n++; L.turn++; L.last = x.id; L.tally.turns++; x.hot = false;
    const next = () => { x.tries = 0; if (++x.line >= n) x.done = true; else x.due = L.turn + 1; };      // 다음 줄로(없으면 이 족보는 끝)
    if (x.help >= LHELP) { x.help = LHELP - 1; x.hot = true; x.due = L.turn; return x; }      // 보여 준 것은 곧바로 묻는다
    L.tally.ask++; L.tally[right ? 'right' : 'wrong']++; x[right ? 'right' : 'wrong']++;
    if (x.named) { if (right || ++x.tries >= LTRY) next(); else { x.hot = true; x.due = L.turn; } return x; }      // 다른 줄: 틀리면 곧바로 다시(세 번 틀리면 실전으로 넘긴다)
    if (right && !x.help) { x.named = true; x.line = 0; next(); return x; }      // 이름을 도움 없이 맞혔다 → 다음부터는 다른 줄
    if (!right && x.n >= LCAP) { x.named = true; x.weak = true; x.line = 0; next(); return x; }      // 아홉 번 나오도록 못 익힌 이름은 붙잡아 두지 않고 실전으로 넘긴다
    if (right) { x.help--; x.due = L.turn + LGAP[x.help]; } else { x.help = Math.min(LHELP, x.help + 1); x.hot = true; x.due = L.turn; }      // 맞히면 한 칸 옅어지고 사이를 두고 · 틀리면 한 칸 돌아오고 곧바로
    return x;
  }
  // 이 카드들로 그 족보를 만들 수 있는가
  function canMake(cards, id) {
    return needs(id).some(need => { const took = new Set(); return need.every(w => { const c = cards.find(c => !took.has(c.u) && fits(c, w)); if (c) took.add(c.u); return !!c; }); });
  }
  // 따라 풀기의 손패: 덱에서 그 족보를 이루는 카드 한 벌(나올 때마다 다른 배수)을 꼭 넣고 나머지를 섞어 채운다.
  // hold = 한 벌 중 한 장을 뽑을 더미 맨 위에 남기고, 손으로는 그 족보를 못 만들게 채운다(버리기를 해 보는 차례)
  function learnDeal(run, id, n, hold) {
    const B = run.B, pool = shuffle(run.deck.map(c => Object.assign({}, c)), run), sets = [];
    for (const need of needs(id)) { const took = new Set(), got = []; for (const w of need) { const c = pool.find(c => !took.has(c.u) && fits(c, w)); if (!c) break; took.add(c.u); got.push(c); } if (got.length === need.length) sets.push(got); }
    const want = sets[n % sets.length], ws = new Set(want.map(c => c.u)), size = sizeOf(run), held = hold ? want[want.length - 1] : null, inHand = want.filter(c => c !== held), fill = [], rest = [];
    for (const c of pool) { if (ws.has(c.u)) continue; if (fill.length < size - inHand.length && !(held && canMake(inHand.concat(fill, [c]), id))) fill.push(c); else rest.push(c); }
    B.hand = shuffle(inHand.concat(fill), run); B.draw = (held ? [held] : []).concat(rest);
    B.hands = RULE.hands; B.discards = held ? 1 : 0; B.score = 0; B.goal = 1e9; B.state = 'play'; B.again = null; B.used = {}; B.plays = [];
    const ns = new Set(want.map(c => c.n)), spare = fill.filter(c => !ns.has(c.n)).concat(fill.filter(c => ns.has(c.n)));      // 버려 볼 두 장: 이번 족보의 눈금과 다른 것부터
    return { id, want: want.map(c => c.u), cards: want.map(c => Object.assign({}, c)), held: held ? held.u : 0, out: held ? spare.slice(0, 2).map(c => c.u) : [] };
  }

  const CORE = { rnd, shuffle, gcd, reduce, keyOf, GEN, kindOf, make, tagOf, judge, HELP, baseOf, level, score, lineKey, callFor, answer, seeFirst, mastered, options, deckOf, newRun, opens, sizeOf, startBlind, refill, needs, pull, play, discard, cashOut, stars, openShop, offers, buy, trim, drop, rerollCost, reroll, leave, subsets, best, LHELP, LGAP, LCAP, LTRY, learnNew, learnAt, learnDone, learnNext, learnMark, canMake, learnDeal };
  root.CORE = CORE;
  if (typeof module !== 'undefined') module.exports = CORE;
})(typeof window !== 'undefined' ? window : globalThis);
