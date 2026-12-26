/* 진맥 스무고개 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
   환자 하나 = 서랍(처방) 하나. 환자는 증상을 숨기고 있고, 열두 칸 가운데 하나를 물을 때마다 그 칸의 증상을 모두 말한다.
   물음은 하루에 구슬 스무 알. 맞히면 약값을 받고, 남긴 구슬도 값을 쳐 준다. */
(function (root) {
  'use strict';
  const GG = root.GG = {};

  // 숫자는 여기 한 곳에만 둔다
  GG.RULE = {
    beads: 20,     // 하루에 쓸 수 있는 고개 구슬(스무고개). 한 칸 물을 때마다 하나
    ask: 1,        // 한 칸 묻는 데 드는 구슬
    why: 2,        // 스승께 병증 이름과 치법을 여쭙는 데 드는 구슬
    book: 4,       // 의서(그 장의 표 전부)를 펴 보는 데 드는 구슬. 그 장의 첫날은 거저
    fee: 8,        // 맞혔을 때 받는 약값(냥)
    again: 4,      // 덧나서 다시 온 환자를 맞혔을 때
    combo: 3,      // 혼자 힘으로 연달아 맞힌 덤의 한도(둘째부터 +1, +2, +3)
    left: 1,       // 하루가 끝났을 때 남은 구슬 하나의 값(냥)
    rep: 3,        // 평판. 틀릴 때마다 하나 깎이고, 다 깎이면 그날은 문을 닫는다
    day: 7,        // 하루에 오는 환자
    pass: 60,      // 하루 벌이가 이만큼이면 그 장을 뗀 것으로 친다
  };

  // 난이도 다섯 단. 다섯째 단이 본디 규칙이고, 아래 단일수록 약장에 서랍이 덜 나오고(cand · 0 = 그 장의 서랍 전부) 차트의 칸이 거저 열려 있으며(free)
  // 스승 · 의서가 싸고(why · book) 평판이 넉넉하다(rep). 구슬 수 · 약값 · 통과 기준은 어느 단이나 같다.
  GG.LEVELS = [
    { n: 1, name: '입문', cand: 3, free: 2, why: 0, book: 0, rep: 5 },
    { n: 2, name: '초급', cand: 5, free: 1, why: 1, book: 2, rep: 4 },
    { n: 3, name: '중급', cand: 8, free: 1, why: 1, book: 2, rep: 3 },
    { n: 4, name: '상급', cand: 0, free: 1, why: 2, book: 4, rep: 3 },
    { n: 5, name: '명의', cand: 0, free: 0, why: 2, book: 4, rep: 3 },
  ];
  GG.TOP = GG.LEVELS.length;
  GG.level = lv => GG.LEVELS[Math.max(1, Math.min(GG.TOP, Math.round(+lv) || GG.TOP)) - 1];
  // 맞춤 난이도: 하루 장부를 보고 다음 날의 단을 정한다. 통과하면 한 단 위로, 문을 닫았거나 통과 기준의 반도 못 벌었으면 한 단 아래로, 그 사이면 그대로
  GG.FIT = { down: .5 };
  GG.adapt = (lv, r) => { const n = GG.level(lv).n; return r.pass ? Math.min(GG.TOP, n + 1) : (r.closed || r.profit < GG.RULE.pass * GG.FIT.down) ? Math.max(1, n - 1) : n; };

  // 씨앗이 정해진 난수(같은 씨앗이면 같은 하루)
  GG.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------- 자료 ----------
  GG.load = data => {
    const D = GG.D = { buckets: data.buckets, ko: data.ko, signs: data.signs, chapters: [] };
    D.bi = {}; data.buckets.forEach((b, i) => { D.bi[b.id] = i; });
    data.chapters.forEach((ch, ci) => {
      const cases = ch.cases.map((c, i) => {
        const cells = {};
        data.buckets.forEach(b => { cells[b.id] = []; });
        c.signs.forEach(s => (data.signs[s] || ['etc']).forEach(b => cells[b].push(s)));
        return { i, rx: c.rx.concat(c.alt || []), main: c.rx[0], signs: c.signs.slice(), why: c.why || [], cure: c.cure || [], dis: c.dis || [], cells };
      });
      const common = {};                                  // 증상마다: 이 장의 서랍 몇 개에 나오는가
      cases.forEach(c => c.signs.forEach(s => { common[s] = (common[s] || 0) + 1; }));
      D.chapters.push({ i: ci, id: ch.id, title: ch.title, sub: ch.sub, tip: ch.tip, free: ch.free || null, cases, common });
    });
    return D;
  };
  const key = a => a.slice().sort().join('|');
  // 두 서랍이 갈리는 칸들
  GG.diff = (ch, a, b) => GG.D.buckets.filter(bk => key(ch.cases[a].cells[bk.id]) !== key(ch.cases[b].cells[bk.id])).map(bk => ({ b: bk.id, a: ch.cases[a].cells[bk.id], x: ch.cases[b].cells[bk.id] }));
  // ---------- 하루 ----------
  // stats.rx[처방] = [본 횟수, 맞힌 횟수]. 틀렸던 것 · 아직 못 본 것이 더 자주 온다
  GG.day = (ci, seed, stats, opt) => {
    const R = GG.RULE, ch = GG.D.chapters[ci], rnd = GG.rng(seed), rx = (stats && stats.rx) || {};
    const n = Math.min((opt && opt.day) || R.day, Math.max(4, ch.cases.length + 2));
    const L = GG.level(opt && opt.lv), all = !L.cand || L.cand >= ch.cases.length;
    const weight = c => { const s = rx[ch.id + '/' + c.main]; if (!s || !s[0]) return 2; return 1 + 2.5 * (1 - s[1] / s[0]); };
    const queue = []; let pool = [];
    while (queue.length < n) {
      if (!pool.length) pool = ch.cases.map(c => c.i);
      const last = queue.length ? queue[queue.length - 1].c : -1;
      let cand = pool.filter(i => i !== last); if (!cand.length) cand = pool;
      const w = cand.map(i => weight(ch.cases[i])), sum = w.reduce((x, y) => x + y, 0);
      let r = rnd() * sum, pick = cand[cand.length - 1];
      for (let k = 0; k < cand.length; k++) { r -= w[k]; if (r <= 0) { pick = cand[k]; break; } }
      pool.splice(pool.indexOf(pick), 1);
      queue.push({ c: pick, again: false, asked: {}, why: false, cand: null });
    }
    // 낮은 단의 손질은 환자 차례를 다 짠 뒤에 한다(같은 씨앗이면 어느 단이든 같은 환자가 같은 차례로 온다)
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    queue.forEach(q => {
      const t = ch.cases[q.c];
      if (!all) {                                         // 약장에 나올 서랍: 맞는 서랍 + 가장 닮은 서랍 하나(셋째 단부터 둘) + 나머지는 아무거나
        const others = ch.cases.filter(c => c.i !== q.c).map(c => ({ i: c.i, d: GG.diff(ch, q.c, c.i).length, r: rnd() }));
        const near = others.slice().sort((a, b) => a.d - b.d || a.r - b.r).slice(0, L.n >= 3 ? 2 : 1).map(o => o.i);
        const rest = shuffle(others.map(o => o.i).filter(i => near.indexOf(i) < 0));
        q.cand = [q.c].concat(near, rest).slice(0, L.cand).sort((a, b) => a - b);
      }
      if (L.free) shuffle(GG.D.buckets.map(b => b.id).filter(b => t.cells[b].length)).slice(0, L.free).forEach(b => { q.asked[b] = true; });   // 거저 열려 있는 칸(증상이 있는 칸 가운데서)
    });
    const S = { ci, seed, lv: L.n, L, queue, pos: 0, beads: R.beads, coins: 0, rep: L.rep, streak: 0, top: 0, freeBook: !!(opt && opt.freeBook), phase: 'ask', log: [], cur: null };
    seat(S);
    return S;
  };
  function seat(S) {
    const q = S.queue[S.pos];
    S.cur = { c: q.c, again: q.again, cand: q.cand, asked: Object.assign({}, q.asked), why: q.why, book: false, helped: q.again, spent: 0, picked: -1, ok: null, earn: 0, bonus: 0 };
    S.phase = 'ask';
  }
  GG.chapter = S => GG.D.chapters[S.ci];
  GG.truth = S => GG.chapter(S).cases[S.cur.c];
  // 지금 환자에게 약장에 나와 있는 서랍들
  GG.cands = S => { const ch = GG.chapter(S); return S.cur.cand ? S.cur.cand.map(i => ch.cases[i]) : ch.cases; };
  GG.whyCost = S => S.L.why;
  // 지금 차트에 보이는 것: 칸마다 { open: 물었는가, signs: 물은 칸의 증상 }
  GG.chart = S => {
    const t = GG.truth(S), out = {};
    GG.D.buckets.forEach(b => { const open = !!S.cur.asked[b.id]; out[b.id] = { open, signs: open ? t.cells[b.id].slice() : [] }; });
    return out;
  };
  GG.canAsk = (S, b) => S.phase === 'ask' && !S.cur.asked[b] && S.beads >= GG.RULE.ask;
  GG.ask = (S, b) => {
    if (!GG.canAsk(S, b)) return null;
    S.beads -= GG.RULE.ask; S.cur.spent += GG.RULE.ask; S.cur.asked[b] = true;
    return { b, signs: GG.truth(S).cells[b].slice(), cost: GG.RULE.ask };
  };
  GG.canWhy = S => S.phase === 'ask' && !S.cur.why && S.beads >= S.L.why;
  GG.why = S => {
    if (!GG.canWhy(S)) return null;
    const cost = S.L.why;
    S.beads -= cost; S.cur.spent += cost; S.cur.why = true; S.cur.helped = true;
    const t = GG.truth(S); return { why: t.why.slice(), cure: t.cure.slice(), cost };
  };
  GG.bookCost = S => (S.freeBook || S.cur.book) ? 0 : S.L.book;
  GG.canBook = S => S.phase === 'ask' && S.beads >= GG.bookCost(S);
  GG.book = S => {
    if (!GG.canBook(S)) return null;
    const cost = GG.bookCost(S);
    S.beads -= cost; S.cur.spent += cost; S.cur.book = true; S.cur.helped = true;
    return { cost };
  };
  // 서랍을 연다(처방을 낸다)
  GG.pick = (S, di) => {
    if (S.phase !== 'ask') return null;
    const R = GG.RULE, ch = GG.chapter(S), cur = S.cur, t = ch.cases[cur.c];
    if (!ch.cases[di] || (cur.cand && cur.cand.indexOf(di) < 0)) return null;
    cur.picked = di; cur.ok = di === cur.c; S.phase = 'verdict';
    const res = { ok: cur.ok, truth: t, picked: ch.cases[di], earn: 0, bonus: 0, again: cur.again, back: false, streak: S.streak, rep: S.rep, diff: [] };
    if (cur.ok) {
      if (!cur.helped) S.streak++;                           // 스승 · 의서 · 지난 기록에 기대지 않고 맞혀야 연속이 오른다
      res.bonus = cur.helped ? 0 : Math.min(R.combo, Math.max(0, S.streak - 1));
      res.earn = (cur.again ? R.again : R.fee) + res.bonus;
      S.coins += res.earn; S.top = Math.max(S.top, S.streak);
    } else {
      S.streak = 0; S.rep--;
      res.diff = GG.diff(ch, cur.c, di);
      if (!cur.again && S.rep > 0) {                         // 덧나서 하루 끝에 다시 온다. 물어 둔 칸은 기록에 남아 있다
        const asked = Object.assign({}, cur.asked);
        S.queue.push({ c: cur.c, again: true, asked, why: cur.why, cand: cur.cand });
        res.back = true;
      }
    }
    cur.earn = res.earn; cur.bonus = res.bonus; res.streak = S.streak; res.rep = S.rep;
    S.log.push({ rx: t.main, c: t.i, ok: cur.ok, again: cur.again, spent: cur.spent, earn: res.earn, bonus: res.bonus, asked: Object.keys(cur.asked).length, helped: cur.helped, picked: di });
    res.over = S.rep <= 0 || S.pos + 1 >= S.queue.length;
    return res;
  };
  GG.next = S => {
    if (S.phase !== 'verdict') return S.phase;
    if (S.rep <= 0 || S.pos + 1 >= S.queue.length) { S.phase = 'end'; S.cur = null; return 'end'; }
    S.pos++; seat(S); return 'ask';
  };
  GG.result = S => {
    const R = GG.RULE, L = S.log, first = L.filter(l => !l.again);
    const fees = L.reduce((a, l) => a + l.earn - l.bonus, 0), bonus = L.reduce((a, l) => a + l.bonus, 0), left = S.rep > 0 ? S.beads * R.left : 0;   // 문을 닫은 날은 남은 구슬을 안 쳐 준다
    const profit = fees + bonus + left;
    return {
      profit, fees, bonus, left, beads: S.beads, used: L.reduce((a, l) => a + l.spent, 0),
      seen: L.length, cured: L.filter(l => l.ok).length, wrong: L.filter(l => !l.ok).length,
      first: first.length, firstOk: first.filter(l => l.ok).length, solo: L.filter(l => l.ok && !l.helped).length,
      top: S.top, closed: S.rep <= 0, pass: S.rep > 0 && profit >= R.pass, lv: S.lv,
    };
  };
  // 기록에 더한다: stats.rx[장/처방] = [본 횟수, 맞힌 횟수](다시 온 환자는 안 센다)
  GG.note = (stats, S) => {
    stats.rx = stats.rx || {}; const ch = GG.chapter(S);
    S.log.forEach(l => { if (l.again) return; const k = ch.id + '/' + l.rx, s = stats.rx[k] || (stats.rx[k] = [0, 0]); s[0]++; if (l.ok) s[1]++; });
    return stats;
  };

  // ---------- 맥 소리 ----------
  // 脈 증상의 글자 뜻을 소리로 옮긴다(浮 얕게 · 沈 깊게 · 數 빠르게 · 遲 緩 느리게 · 緊 弦 팽팽하게 · 洪 大 크게 · 微 細 弱 虛 작게 · 滑 구르듯 · 結 代 거르며).
  // 놀이의 꾸밈일 뿐, 교재에 있는 내용이 아니다.
  GG.pulse = signs => {
    const s = (signs || []).filter(x => x.indexOf('脈') >= 0).join(''), has = ch => s.indexOf(ch) >= 0;
    const p = { bpm: 72, depth: .5, tight: .3, g: 1, string: false, roll: false, skip: 0, faint: false, plain: !s };
    if (!s) return p;
    if (has('浮')) p.depth = .08; if (has('沈')) p.depth = .95;
    if (has('數')) p.bpm = 108; if (has('遲')) p.bpm = 48; if (has('緩')) { p.bpm = 58; p.tight = 0; }
    if (has('緊')) p.tight = 1; if (has('弦')) { p.tight = .85; p.string = true; }
    if (has('洪') || has('大') || has('有力')) p.g = 1.55;
    if (has('微') || has('細') || has('弱') || has('虛')) p.g = .5;
    if (has('欲絶')) { p.g = .3; p.faint = true; }
    if (has('滑')) p.roll = true;
    if (has('代')) p.skip = 4; else if (has('結')) p.skip = 5;      // 몇 번에 한 번 거른다
    return p;
  };

  // ---------- 가상 의원(균형을 재는 데 쓴다) ----------
  // know: 이 의원이 아는 서랍 번호들. style: 'ask'(싸게 물어 가린다) · 'all'(다 묻는다) · 'why'(스승께 여쭙는다) · 'guess'(안 묻는다)
  GG.bot = (S, know, rnd, style) => {
    const ch = GG.chapter(S), B = GG.D.buckets.map(b => b.id);
    const fits = c => { const v = GG.chart(S); return B.every(b => !v[b].open || key(v[b].signs) === key(c.cells[b])) && (!ch.free || c.dis.some(d => GG.truth(S).dis.indexOf(d) >= 0)); };
    const known = () => GG.cands(S).filter(c => know.has(c.i) && fits(c));
    const unknown = () => GG.cands(S).filter(c => !know.has(c.i));
    const any = a => a[Math.floor(rnd() * a.length)];
    if (style === 'why') { GG.why(S); const t = GG.truth(S); return GG.pick(S, know.has(t.i) ? t.i : any(GG.cands(S)).i); }
    if (style === 'all') B.forEach(b => GG.ask(S, b));
    if (style === 'ask') {
      for (let n = 0; n < 12; n++) {
        const K = known(); if (K.length <= 1) break;
        let best = null, bestV = K.length - 1e-9;
        B.forEach(b => {
          if (!GG.canAsk(S, b)) return;
          const part = {}; K.forEach(c => { const k = key(c.cells[b]); part[k] = (part[k] || 0) + 1; });
          const v = Object.values(part).reduce((a, x) => a + x * x, 0) / K.length;
          if (v < bestV) { bestV = v; best = b; }
        });
        if (!best) break;
        GG.ask(S, best);
      }
    }
    const K = known(), U = unknown();
    return GG.pick(S, (K.length ? any(K) : U.length ? any(U) : any(GG.cands(S))).i);
  };
})(typeof window !== 'undefined' ? window : globalThis);
