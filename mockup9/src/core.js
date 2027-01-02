/* 사기꾼 — 규칙(화면을 모른다). 틀은 Plague Inc.: 점수(邪氣)를 모아 병을 키우고, 치료약(처방)이 다 되기 전에 正氣를 바닥낸다.
     나라 = 경락 열둘 · 번지는 길 = 유주 · 表裏 · 同名 · 奇經 · 증상 = 是動病 · 치료 = 의원의 처방과 침
   한 경락은 마디 스물넷(N)이고 붉은 기운은 순행 방향으로 빨리, 거슬러서는 느리게 번진다. */
const CORE = (() => {
  const { ORDER, M, LUO, INN, SIXX, EIGHT, P, GROW, AT } = DATA, N = 24;
  const K = {
    hour: 10,                 // 한 시진(초)
    down: 1.15, up: .32,       // 번지는 빠르기(마디/초의 몇 갑절): 순행 · 거스름
    wind: 1.6,                // 風
    dna0: 5,                  // 처음 邪氣
    gain: { flow: 2, in: 3, six: 3, eight: 4, seep: 1 },      // 새 경락에 번질 때 얻는 邪氣
    sym: [4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9],      // 병증 값(몇 번째냐에 따라)
    hurt: .045, deep: [1, 1.35, 1.75, 2.3, 3], fire: 1.3, base: .0035,      // 正氣를 깎는 힘
    susp: { call: 20, sym: 6, deep: 5, wrong: 2.5, inf: .055, late: .05, lateAt: 130 },      // 눈치
    cure: [.15, .0066], dodge: 2, stuck: 4,      // 처방: 바탕 + 눈치 · 침을 피하면 줄고 맞으면 는다
    wash: [.12, .55],         // 침을 맞고 남는 붉은 기운: 보통 · 濕
    first: 7, gap: [19, 11],  // 침 사이(초): 처음 · 처방이 다 되어 갈 때
    slow: .22,                // 침이 내려오는 동안의 시간
  };
  // tag 이름표 · way 번질 길을 보여 줌 · see 邪氣 방울이 보이기까지(초) · aim 침에 답할 시간 · name 침을 부르는 꼴 · seep 저절로 넘어가기까지 · cure 처방의 빠르기 · set 병증 말
  const LEVEL = {
    easy: { n: '쉬움', tag: true, way: true, see: 0, aim: 14, call: 0, seep: 9, cure: .85, set: 'easy', symName: true },
    mid: { n: '보통', tag: true, way: false, see: 4, aim: 10, call: 0, seep: 24, cure: 1, set: 'easy' },
    hard: { n: '어려움', tag: false, way: false, see: 7.5, aim: 9, call: .7, seep: 0, cure: 1.32, set: 'hard' },
  };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const node = f => Math.max(0, Math.min(N - 1, Math.round(f * (N - 1))));
  const pt = n => node(AT[n]);

  // 두 경락 사이의 길 모두: [{ k 종류, a 떠나는 마디, b 들어가는 마디, via [혈, 혈] | 만나는 곳 }]
  function roads(a, b) {
    const out = [];
    if (M[a].next === b) out.push({ k: 'flow', a: N - 1, b: 0, via: M[a].meet[0] });
    if (INN[a] === b) out.push({ k: 'in', a: pt(LUO[a]), b: pt(LUO[b]), via: [LUO[a], LUO[b]] });
    if (SIXX[a] === b) out.push({ k: 'six', a: M[a].yin ? (M[a].hand ? 0 : N - 1) : (M[a].hand ? N - 1 : 0), b: M[b].yin ? (M[b].hand ? 0 : N - 1) : (M[b].hand ? N - 1 : 0), via: M[a].six });
    for (const e of EIGHT) { if (e[0] === a && e[3] === b) out.push({ k: 'eight', a: pt(e[1]), b: pt(e[4]), via: [e[1], e[4]] }); if (e[3] === a && e[0] === b) out.push({ k: 'eight', a: pt(e[4]), b: pt(e[1]), via: [e[4], e[1]] }); }
    return out;
  }

  function run(o = {}) {
    const L = LEVEL[o.level || 'mid'], R = rng(o.seed || 1), miss = o.miss || {};
    const S = {
      level: o.level || 'mid', L, seed: o.seed || 1, t: 0, hour: o.hour === undefined ? Math.floor(R() * 12) : o.hour, day: 1, started: false, over: '',
      gi: 100, cure: 0, susp: 0, doc: false, dna: K.dna0, inf: {}, grown: {}, sym: {}, shown: {}, deep: 0, bub: null, needle: null, nextNeedle: 0, needles: 0,
      full: {}, hist: [], log: [], stat: { route: 0, routeNo: 0, needle: 0, needleNo: 0, sym: 0, symNo: 0, bub: 0, early: 0, seep: 0 }, ev: [], calm: false,
    };
    ORDER.forEach(id => { S.inf[id] = new Float32Array(N); });
    S.start0 = S.hour;
    const say = (t, x) => S.ev.push(Object.assign({ t }, x));
    S.take = () => S.ev.splice(0);
    const lv = S.lv = id => { let s = 0; const v = S.inf[id]; for (let i = 0; i < N; i++) s += v[i]; return s / N; };
    const has = S.has = id => { const v = S.inf[id]; for (let i = 0; i < N; i++) if (v[i] >= .5) return true; return false; };
    S.count = () => ORDER.filter(has).length;
    S.syms = () => Object.keys(S.sym).length;
    S.symCost = () => K.sym[Math.min(K.sym.length - 1, S.syms())];
    const wrong = (k, x) => { S.log.push(Object.assign({ k, at: S.t }, x)); };
    const sus = n => { S.susp = Math.min(100, S.susp + n); if (!S.doc && S.susp >= K.susp.call) { S.doc = true; S.nextNeedle = K.first; say('doctor'); } };

    // 몸에 들어가기
    S.enter = id => { if (S.started) return false; S.started = true; S.inf[id][0] = 1; S.inf[id][1] = 1; S.from = id; say('enter', { id }); hourTurn(); return true; };

    // ---------- 번지기 ----------
    const open = k => k === 'flow' || !!S.grown[k];
    // 지금 갈 수 있는 길. 못 가면 까닭: none 길이 없음 · shut 아직 안 연 길 · far 붉은 기운이 거기까지 못 감 · has 벌써 번짐
    S.can = (a, b) => {
      if (a === b || !has(a)) return { no: 'self' }; if (has(b)) return { no: 'has' };
      const rs = roads(a, b); if (!rs.length) return { no: 'none' };
      const op = rs.filter(r => open(r.k)); if (!op.length) return { no: 'shut', road: rs[0] };
      const ok = op.find(r => S.inf[a][r.a] >= .5); return ok ? { road: ok } : { no: 'far', road: op[0] };
    };
    const land = (a, b, r, seep) => { const v = S.inf[b]; v[r.b] = 1; if (r.b + 1 < N) v[r.b + 1] = Math.max(v[r.b + 1], .6); const g = K.gain[seep ? 'seep' : r.k]; S.dna += g; say('spread', { a, b, k: r.k, road: r, via: r.via, gain: g, seep: !!seep }); if (S.hourId() === b) hourTurn(true); };
    S.spread = (a, b) => {
      const c = S.can(a, b); if (c.road && !c.no) { S.stat.route++; land(a, b, c.road); return { ok: true, road: c.road }; }
      if (c.no === 'none') { S.stat.routeNo++; if (S.dna > 0) S.dna--; sus(K.susp.wrong); wrong('route', { a, b }); say('nospread', { a, b }); }
      return c;
    };
    S.options = () => { const out = []; for (const a of ORDER) if (has(a)) for (const b of ORDER) { const c = S.can(a, b); if (c.road && !c.no) out.push({ a, b, road: c.road }); } return out; };

    // ---------- 시진과 邪氣 방울 ----------
    S.hourId = () => ORDER[S.hour];
    function hourTurn(same) { const m = S.hourId(); if (!same) { S.hourT = 0; S.bub = null; } if (!S.bub && !S.bubDone && has(m)) { S.bub = { m, v: M[m].pay, at: S.hourT }; say('bubble', { m }); } }
    S.bubSeen = () => !!S.bub && S.hourT - S.bub.at >= L.see;
    S.collect = m => { if (!S.bub || S.bub.m !== m) return 0; const early = L.see > 0 && !S.bubSeen(), v = S.bub.v + (early ? 1 : 0); S.dna += v; S.stat.bub++; if (early) S.stat.early++; S.bub = null; S.bubDone = true; say('collect', { m, v, early }); return v; };

    // ---------- 키우기 ----------
    S.canGrow = id => { const g = GROW[id]; return !S.grown[id] && !(g.deep && g.deep !== S.deep + 1); };
    S.grow = id => {
      const g = GROW[id]; if (S.grown[id]) return 'have'; if (g.deep && g.deep !== S.deep + 1) return 'order'; if (S.dna < g.cost) return 'poor';
      S.dna -= g.cost; S.grown[id] = true; if (g.deep) { S.deep = g.deep; sus(K.susp.deep); } say('grow', { id }); return 'ok';
    };
    // 병증 s(제 경락의 이름)를 경락 m 에 놓는다
    S.place = (s, m) => {
      if (S.sym[s]) return 'have'; if (S.dna < S.symCost()) return 'poor';
      if (s !== m) { S.dna = Math.max(0, S.dna - 1); S.stat.symNo++; S.shown[s] = true; sus(K.susp.wrong); wrong('sym', { s, m }); say('nosym', { s, m }); return 'wrong'; }
      if (lv(m) < .3) return 'far';
      S.dna -= S.symCost(); S.sym[s] = S.t; S.stat.sym++; sus(K.susp.sym); say('sym', { s }); return 'ok';
    };

    // ---------- 침 ----------
    function aim() {
      const c = ORDER.filter(id => lv(id) > .3); if (!c.length) return;
      const pool = [];
      for (const m of c) { const ps = Object.values(P).filter(p => p.m === m), hot = (S.sym[m] ? 2.6 : 1) / ps.length; for (const p of ps) { const w = hot * (1 + 2.5 * Math.min(3, miss['n:' + p.n] || 0)) * (p.n === S.lastN || p.m === S.lastM ? .15 : 1); if (p.call.length && L.call) pool.push({ p, call: true, w: w * 2.4 * L.call }); pool.push({ p, call: false, w: w * (1 - L.call) }); } }
      let s = pool.reduce((a, x) => a + x.w, 0) * R(), pick = pool[0]; for (const x of pool) { s -= x.w; if (s <= 0) { pick = x; break; } }
      const p = pick.p; S.lastN = p.n; S.lastM = p.m; S.needles++; S.needle = { p: p.n, m: p.m, call: pick.call ? p.call[Math.floor(R() * p.call.length)] : '', T: L.aim, t: L.aim }; say('needle', { p: p.n, m: p.m });
    }
    S.needleAt = n => { const p = P[n]; S.lastN = n; S.lastM = p.m; S.needles++; S.needle = { p: n, m: p.m, call: '', T: L.aim, t: L.aim }; say('needle', { p: n, m: p.m }); };      // 길잡이가 부른다
    const after = () => { S.needle = null; S.nextNeedle = K.gap[0] + (K.gap[1] - K.gap[0]) * Math.min(1, S.cure / 80); };
    S.answer = m => {
      const d = S.needle; if (!d) return null;
      if (m === d.m) { S.stat.needle++; S.cure = Math.max(0, S.cure - K.dodge); S.dna += 1; say('dodge', { p: d.p, m: d.m }); after(); return true; }
      strike(m); return false;
    };
    function strike(said) {
      const d = S.needle, keep = K.wash[S.grown.damp ? 1 : 0], v = S.inf[d.m], at = pt(d.p); S.stat.needleNo++;
      for (let i = 0; i < N; i++) { const far = Math.abs(i - at) / N; v[i] = far > .42 && keep > .3 ? v[i] : Math.min(v[i], keep > .3 ? (far < .3 ? 0 : v[i]) : 0); }
      S.full[d.m] = 0; S.cure = Math.min(100, S.cure + K.stuck); wrong('needle', { p: d.p, m: d.m, said, call: d.call }); say('strike', { p: d.p, m: d.m, said }); after();
      if (!S.count()) end('lose', 'clean');
    }

    // ---------- 때 ----------
    const end = (r, why) => { if (S.over) return; S.over = r; S.why = why; S.needle = null; S.bub = null; hist(true); say('over', { r, why }); };
    let hT = 0; const hist = f => { if (!f && S.t - hT < 2) return; hT = S.t; S.hist.push([S.t, ORDER.reduce((a, id) => a + lv(id), 0) / 12 * 100, S.gi, S.cure]); };
    S.power = () => { let h = 0; for (const s in S.sym) h += lv(s); return h * K.hurt * K.deep[S.deep] * (S.grown.fire ? K.fire : 1) + S.count() * K.base * K.deep[S.deep]; };
    S.cureRate = () => S.doc ? (K.cure[0] + K.cure[1] * S.susp) * L.cure : 0;
    // real 진짜 흐른 초 · speed 빠르기
    S.tick = (real, speed = 1) => {
      if (!S.started || S.over) return; const d = S.needle; let dt = real * (d ? K.slow : speed);
      if (d) { d.t -= real; if (d.t <= 0) strike(null); if (S.over) return; }
      S.t += dt; S.hourT += dt;
      // 붉은 기운이 흐른다
      const k = K.down * (S.grown.wind ? K.wind : 1) * dt, u = K.up * (S.grown.wind ? K.wind : 1) * dt;
      for (const id of ORDER) {
        const v = S.inf[id]; for (let i = N - 2; i >= 0; i--) if (v[i] >= .6 && v[i + 1] < 1) v[i + 1] = Math.min(1, v[i + 1] + k); for (let i = 1; i < N; i++) if (v[i] >= .6 && v[i - 1] < 1) v[i - 1] = Math.min(1, v[i - 1] + u); for (let i = 0; i < N; i++) if (v[i] >= .5 && v[i] < 1) v[i] = Math.min(1, v[i] + k);
        if (v[N - 1] >= .5) { if (!S.full[id]) { S.full[id] = S.t || .01; say('end', { id }); } else if (L.seep && S.full[id] > 0 && S.t - S.full[id] > L.seep && !has(M[id].next) && !S.calm) { S.stat.seep++; land(id, M[id].next, roads(id, M[id].next)[0], true); S.full[id] = -1; } } else S.full[id] = 0;
      }
      if (S.hourT >= K.hour) { S.hour = (S.hour + 1) % 12; if (S.hour === S.start0) S.day++; S.bubDone = false; say('hour', { h: S.hour }); hourTurn(); } else if (!S.bub && !S.bubDone) hourTurn(true);
      if (S.bub && !S.bub.told && S.bubSeen()) { S.bub.told = true; say('see', { m: S.bub.m }); }
      if (S.calm) return;      // 첫 연습: 의원도 正氣도 가만히 있는다
      sus((K.susp.inf * S.count() / 12 + (S.t > K.susp.lateAt ? K.susp.late : 0)) * dt);
      if (S.doc) { S.cure = Math.min(100, S.cure + S.cureRate() * dt); if (!S.needle) { S.nextNeedle -= dt; if (S.nextNeedle <= 0) aim(); } }
      S.gi = Math.max(0, S.gi - S.power() * dt); hist();
      if (S.gi <= 0) end('win'); else if (S.cure >= 100) end('lose', 'cure');
    };
    S.stars = () => S.over !== 'win' ? 0 : S.cure < 45 ? 3 : S.cure < 75 ? 2 : 1;

    // ---------- 다음에 둘 만한 수(힌트 · 가상 놀이꾼이 함께 쓴다) ----------
    // skip(종류) 가 참이면 그 갈래는 모르는 것으로 치고 건너뛴다
    S.advise = () => {
      if (!S.started) return { do: 'enter', m: S.hourId() };
      if (S.needle) return { do: 'answer', m: S.needle.m };
      if (S.bub) return { do: 'collect', m: S.bub.m };
      const op = S.options(), n = S.count(); if (op.length) { const near = o => { const h = (M[o.b].i - S.hour + 12) % 12; return h - (o.road.b < 6 ? .5 : 0); }; op.sort((x, y) => near(x) - near(y)); return { do: 'spread', a: op[0].a, b: op[0].b, road: op[0].road }; }
      const want = n < 10 && !S.doc ? ['in', 'wind', 'eight', 'six'] : [], late = ['d1', 'd2', 'fire', 'd3', 'damp', 'd4'], first = want.find(id => !S.grown[id]);
      if (first && S.t < 100) return S.dna >= GROW[first].cost ? { do: 'grow', id: first } : { do: 'wait', id: first };
      const ready = ORDER.filter(id => !S.sym[id] && lv(id) >= .55).sort((x, y) => lv(y) - lv(x)), go = S.doc || n >= 9 || S.t > 150, ns = S.syms(), dp = late.find(id => !S.grown[id]);
      if (!go) return { do: 'wait' };
      const deepNow = dp && (ns >= 3 + S.deep * 2 || !ready.length); if (deepNow) return S.dna >= GROW[dp].cost ? { do: 'grow', id: dp } : { do: 'wait', id: dp };
      if (ready.length) return S.dna >= S.symCost() ? { do: 'sym', s: ready[0], m: ready[0] } : { do: 'wait', s: ready[0] };
      return { do: 'wait' };
    };
    return S;
  }
  return { K, LEVEL, N, run, rng, roads, node };
})();
