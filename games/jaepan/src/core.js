/* 원님 재판 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
   사건 하나: ① 고변(증언 한두 마디)을 듣고 마당에 꿇어앉은 피고 가운데 범인을 지목한다
              ② 맞으면 피고가 닮은 상대에게 죄를 떠넘긴다 → 증언이 하나씩 나오고, 그것이 둘 가운데 누구의 것인지 가른다(대질)
   틀리게 지목하면 오판(셋이면 파직). 대질에서 헛짚으면 덤과 연승을 잃는다. */
(function (root) {
  'use strict';
  const JP = root.JP = {};

  // 숫자는 여기 한 곳에만 둔다
  JP.RULE = {
    cases: 8,         // 하루 사건 수
    base: 3,          // 범인을 바르게 지목한 값(냥)
    early: 2,         // 첫 마디만 듣고 지목한 덤(둘째 마디가 있는 사건에서 · 족보를 안 봤을 때)
    hit: 1,           // 대질에서 증언 하나를 바르게 가른 값
    win: 2,           // 대질을 끝까지 이긴 덤
    combo: 3,         // 연승 덤의 한도(둘째 사건부터 +1, +2, +3)
    anger: 3,         // 오판(원성). 다 차면 그날로 파직
    duel: 3,          // 대질에 나오는 증언 수(모자라면 있는 만큼)
    beats: { slow: 0, mid: 8, fast: 5 },   // 대질 증언 하나에 주는 북 박 수. slow 는 세지 않는다
    pass: 60,         // 하루 녹봉이 이만큼이고 파직되지 않았으면 그 날을 뗀 것
  };

  // 씨앗이 정해진 난수(같은 씨앗이면 같은 하루)
  JP.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pickW = (rnd, items, w) => {
    const ws = items.map(w), sum = ws.reduce((x, y) => x + y, 0); let r = rnd() * sum;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  };
  const shuffle = (rnd, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  // ---------- 자료 ----------
  // days[날] = { id, han, ko, sub, kind, cols, yard }. yard[피고] = { s, ko, grp, st 증언들, lead 고변들, riv 떠넘길 상대들, pair 덱의 감별 상대 }
  JP.load = data => {
    const D = JP.D = { lab: data.lab, days: data.days.map((d, di) => Object.assign({}, d, { i: di, yard: d.yard.map((y, i) => Object.assign({}, y, { i })) })) };
    return D;
  };
  // stats[열쇠] = [본 횟수, 깨끗이 맞힌 횟수]. 틀렸던 사건 · 아직 못 본 사건이 더 자주 나온다
  JP.weight = (stats, key) => { const s = stats && stats[key]; if (!s || !s[0]) return 2; return 1 + 2.5 * (1 - s[1] / s[0]); };

  // ---------- 사건 하나 ----------
  function makeCase(day, p, rnd, no) {
    const y = day.yard[p.x], L = y.lead[p.li];
    const rv = y.riv[Math.floor(rnd() * y.riv.length)];
    return { no, key: p.k, x: p.x, li: p.li, clues: L.c.map(c => y.st[c]), shown: 1, rival: rv, deck: y.pair.indexOf(rv) >= 0, flip: rnd() < .5, dseed: Math.floor(rnd() * 4294967296), duel: [], at: 0, left: 0,
      helped: false, picked: null, ok: null, early: false, hits: 0, won: null, miss: null, earn: 0, bonus: 0 };
  }
  // 대질 증언은 지목한 순간에 정한다: 둘 가운데 한쪽에만 있는 것. 양쪽에서 적어도 하나씩 나오고, 고변에서 이미 들은 마디(shown 개)는 안 들은 것이 떨어졌을 때만 다시 나온다
  function makeDuel(day, c, shown) {
    const R = JP.RULE, rnd = JP.rng(c.dseed), y = day.yard[c.x], z = day.yard[c.rival], tx = {}, tz = {}, seen = {};
    y.st.forEach(s => { tx[s.t] = 1; }); z.st.forEach(s => { tz[s.t] = 1; }); c.clues.slice(0, shown).forEach(s => { seen[s.t] = 1; });
    const ox = y.st.filter(s => !tz[s.t]), oz = z.st.filter(s => !tx[s.t]);
    const n = Math.min(R.duel, ox.length + oz.length);
    let kx = n <= 2 ? 1 : (rnd() < .5 ? 1 : 2);
    kx = Math.max(n - oz.length, Math.min(kx, ox.length, n - 1));
    const fresh = shuffle(rnd, ox.filter(s => !seen[s.t])), old = shuffle(rnd, ox.filter(s => seen[s.t]));
    return shuffle(rnd, fresh.concat(old).slice(0, kx).map(s => ({ t: s.t, ko: s.ko, r: s.r, own: 'x' }))
      .concat(shuffle(rnd, oz.slice()).slice(0, n - kx).map(s => ({ t: s.t, ko: s.ko, r: s.r, own: 'y' }))));
  }
  JP.makeDuel = makeDuel;
  JP.makeCase = makeCase;

  // ---------- 하루 ----------
  // di 날(0부터). opt.pace 는 slow · mid · fast, opt.n 은 사건 수
  JP.day = (di, seed, stats, opt) => {
    const R = JP.RULE, D = JP.D, day = D.days[di], rnd = JP.rng(seed), o = opt || {}, n = o.n || R.cases;
    const pool = []; day.yard.forEach(y => y.lead.forEach((L, li) => pool.push({ x: y.i, li, k: day.id + '|' + L.k })));
    const usedX = {}, usedK = {}, cases = []; let last = -1;
    const spread = day.kind !== 'jo';                    // 조문의 날은 같은 귀속(火 · 熱)이 여러 번 나와도 된다
    for (let c = 0; c < n; c++) {
      const tries = [p => !usedK[p.k] && (!spread || !usedX[p.x]) && p.x !== last, p => !usedK[p.k] && p.x !== last, p => !usedK[p.k], p => p.x !== last, () => true];
      let cand = [];
      for (const f of tries) { cand = pool.filter(f); if (cand.length) break; }
      const p = pickW(rnd, cand, q => JP.weight(stats, q.k));
      usedX[p.x] = 1; usedK[p.k] = 1; last = p.x;
      cases.push(makeCase(day, p, rnd, c + 1));
    }
    return { di, seed, pace: o.pace in R.beats ? o.pace : 'mid', cases, n: cases.length, pos: -1, cur: null, phase: 'idle',
      coins: 0, fees: 0, duels: 0, bonus: 0, anger: 0, streak: 0, top: 0, closed: false, log: [] };
  };
  const beatsOf = S => JP.RULE.beats[S.pace] || 0;

  // 다음 사건을 부른다
  JP.begin = S => {
    if (S.phase !== 'idle' || S.pos + 1 >= S.n) return null;
    S.pos++; S.cur = S.cases[S.pos]; S.phase = 'hear';
    return S.cur;
  };
  // 고변을 한 마디 더 듣는다
  JP.canMore = S => S.phase === 'hear' && S.cur.shown < S.cur.clues.length;
  JP.more = S => { if (!JP.canMore(S)) return null; return S.cur.clues[S.cur.shown++]; };
  // 족보를 편다(그 사건은 한마디 덤과 연승이 없다)
  JP.book = S => { if (S.phase !== 'hear') return false; S.cur.helped = true; return true; };
  // 범인을 지목한다
  JP.accuse = (S, i) => {
    if (S.phase !== 'hear') return null;
    const R = JP.RULE, c = S.cur, day = JP.D.days[S.di];
    if (!day.yard[i]) return null;
    c.picked = i; c.ok = i === c.x;
    if (!c.ok) { S.anger++; S.streak = 0; S.phase = 'review'; S.log.push(c); return { ok: false, x: c.x, picked: i, earn: 0, anger: S.anger }; }
    c.early = !c.helped && c.shown === 1 && c.clues.length > 1;
    const earn = R.base + (c.early ? R.early : 0);
    c.earn += earn; S.coins += earn; S.fees += earn;
    S.log.push(c);
    c.duel = makeDuel(day, c, c.shown);
    if (c.duel.length) { S.phase = 'duel'; c.at = 0; c.left = beatsOf(S); return { ok: true, x: c.x, early: c.early, earn, duel: true }; }
    const f = finish(S, true);
    return { ok: true, x: c.x, early: c.early, earn: earn + f.bonus, duel: false, bonus: f.bonus, streak: S.streak };
  };
  // 사건을 깨끗이 끝냈다: 연승(족보를 본 사건은 연승에 넣지 않는다)
  function finish(S, clean) {
    const R = JP.RULE, c = S.cur; let bonus = 0;
    if (clean && !c.helped) { S.streak++; S.top = Math.max(S.top, S.streak); bonus = Math.min(R.combo, S.streak - 1); c.bonus = bonus; c.earn += bonus; S.coins += bonus; S.bonus += bonus; }
    S.phase = 'done';
    return { bonus };
  }
  // 대질: 지금 증언이 누구의 것인가. side = 'x'(지목한 피고) · 'y'(떠넘긴 상대) · null(북이 다 울릴 때까지 못 가름)
  JP.sort = (S, side) => {
    if (S.phase !== 'duel') return null;
    const R = JP.RULE, c = S.cur, st = c.duel[c.at], ok = side === st.own;
    if (!ok) { c.won = false; c.miss = { at: c.at, side: side || null }; S.streak = 0; S.phase = 'review'; return { ok: false, st, own: st.own, side: side || null, timeout: !side, earn: 0 }; }
    c.hits++; c.at++; c.left = beatsOf(S);
    let earn = R.hit; c.earn += R.hit; S.coins += R.hit; S.duels += R.hit;
    if (c.at < c.duel.length) return { ok: true, st, own: st.own, earn, done: false, n: c.hits };
    c.won = true; earn += R.win; c.earn += R.win; S.coins += R.win; S.duels += R.win;
    const f = finish(S, true);
    return { ok: true, st, own: st.own, earn: earn + f.bonus, done: true, bonus: f.bonus, streak: S.streak, n: c.hits };
  };
  // 북 한 박. 대질 중에 박이 다하면 못 가른 것으로 친다. 돌려주는 것: 남은 박, 다했으면 JP.sort 의 결과
  JP.beat = S => {
    if (S.phase !== 'duel' || !beatsOf(S)) return null;
    const c = S.cur; c.left--;
    if (c.left > 0) return { left: c.left };
    return Object.assign({ left: 0 }, JP.sort(S, null));
  };
  JP.ack = S => { if (S.phase !== 'review') return false; S.phase = 'done'; return true; };
  // 사건을 닫는다. 하루가 끝났으면 'end'
  JP.next = S => {
    if (S.phase !== 'done') return null;
    S.cur = null;
    if (S.anger >= JP.RULE.anger) { S.closed = true; S.phase = 'end'; return 'end'; }
    if (S.pos + 1 >= S.n) { S.phase = 'end'; return 'end'; }
    S.phase = 'idle'; return 'idle';
  };
  JP.result = S => {
    const done = S.log, right = done.filter(c => c.ok).length, won = done.filter(c => c.won).length, clean = done.filter(c => c.ok && c.won !== false && !c.helped).length;
    return { n: S.n, tried: done.length, right, wrong: done.length - right, won, lostDuel: done.filter(c => c.won === false).length, early: done.filter(c => c.early).length, helped: done.filter(c => c.helped).length, clean,
      left: S.n - done.length, fees: S.fees, duels: S.duels, bonus: S.bonus, profit: S.coins, top: S.top, closed: S.closed, pass: !S.closed && S.coins >= JP.RULE.pass };
  };
  // 하루의 기록을 통계에 더한다. 깨끗이 끝낸 사건(바르게 지목 · 대질 이김 · 족보 안 봄)만 맞힌 것으로 친다
  JP.note = (stats, S) => {
    const f = stats.f || (stats.f = {});
    S.log.forEach(c => { const a = f[c.key] || (f[c.key] = [0, 0]); a[0]++; if (c.ok && c.won !== false && !c.helped) a[1]++; });
    return stats;
  };

  // ---------- 가상 원님(숫자를 맞추는 데 쓴다) ----------
  // o.p 피고 하나를 아는 확률 · o.early 아는 피고는 첫 마디에 지목한다 · o.book 모르면 족보를 편다 · o.slow 대질에서 박을 놓칠 확률 · o.salt 아는 피고를 정하는 씨앗
  JP.bot = (S, o, rnd) => {
    const day = JP.D.days[S.di], h = s => { let x = 2166136261 ^ (o.salt || 0); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
    const knows = i => o.p >= 1 || h(day.id + '|' + day.yard[i].s) < o.p;
    let guard = 0;
    while (S.phase !== 'end' && guard++ < 10000) {
      if (S.phase === 'idle') { JP.begin(S); continue; }
      if (S.phase === 'hear') {
        const c = S.cur; let pick = c.x;
        if (knows(c.x)) { if (!o.early) JP.more(S); }
        else if (o.book) { JP.more(S); JP.book(S); }
        else { JP.more(S); const unk = day.yard.map(y => y.i).filter(i => !knows(i)); pick = unk[Math.floor(rnd() * unk.length)]; }
        JP.accuse(S, pick); continue;
      }
      if (S.phase === 'duel') {
        const c = S.cur, st = c.duel[c.at];
        if (o.slow && rnd() < o.slow) { JP.sort(S, null); continue; }
        JP.sort(S, knows(c.x) || knows(c.rival) ? st.own : (rnd() < .5 ? 'x' : 'y')); continue;
      }
      if (S.phase === 'review') { JP.ack(S); continue; }
      if (S.phase === 'done') { JP.next(S); continue; }
    }
    return JP.result(S);
  };
})(typeof window !== 'undefined' ? window : globalThis);
