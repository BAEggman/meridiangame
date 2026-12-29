/* 진단 스무고개 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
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
    // 아래는 「六經 한 판」 · 「總臨床 한 판」에서만 쓴다
    seat: 1,       // 經(병)을 잘못 짚었을 때 잃는 구슬(陰陽 · 溫熱 濕熱은 맞았을 때)
    seatFar: 2,    // 陰陽(溫病이면 溫熱 · 濕熱)부터 틀렸거나 傷寒 · 溫病부터 틀렸을 때 잃는 구슬
    peek: 1,       // 차트를 하나도 묻지 않고 病歷만으로 經을 한 번에 짚었을 때의 덤(냥)
    gang: 2,       // 提綱 가리기 · 衛氣營血 가리기를 다 맞혔을 때의 덤(냥)
    stage: 4,      // 衛氣營血 가리기에 나오는 그 단계의 증상 수
    stageFar: 5,   // 衛氣營血 가리기에 섞이는 다른 단계의 증상 수
  };

  // 「六經 한 판」에서는 seat = 六經 판에 나오는 자리 수(0 = 일곱 자리 전부) · note = 病歷 쪽지에 적히는 것('both' 까닭과 길 이름 둘 다 · 'one' 둘 가운데 하나).
  // 난이도 다섯 단. 다섯째 단이 본디 규칙이고, 아래 단일수록 약장에 서랍이 덜 나오고(cand · 0 = 그 장의 서랍 전부) 차트의 칸이 거저 열려 있으며(free)
  // 스승 · 의서가 싸고(why · book) 평판이 넉넉하다(rep). 구슬 수 · 약값 · 통과 기준은 어느 단이나 같다.
  GG.LEVELS = [
    { n: 1, name: '입문', cand: 3, free: 2, why: 0, book: 0, rep: 5, seat: 3, note: 'both' },
    { n: 2, name: '초급', cand: 5, free: 1, why: 1, book: 2, rep: 4, seat: 4, note: 'both' },
    { n: 3, name: '중급', cand: 8, free: 1, why: 1, book: 2, rep: 3, seat: 5, note: 'one' },
    { n: 4, name: '상급', cand: 0, free: 1, why: 2, book: 4, rep: 3, seat: 0, note: 'one' },
    { n: 5, name: '명의', cand: 0, free: 0, why: 2, book: 4, rep: 3, seat: 0, note: 'one' },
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
    const D = GG.D = { buckets: data.buckets, ko: data.ko, signs: data.signs, chapters: [], six: data.six || null, all: null };
    // 판(board): 시렁 · 길 · 잘못 다스림의 표. 六經 한 판은 D.six, 總臨床 한 판은 거기에 溫病 여덟 병의 시렁과 쪽지를 이어 붙인 D.all(앞쪽 번호는 六經 한 판과 같다)
    if (D.six && data.all) D.all = { shelves: D.six.shelves.concat(data.all.shelves), routes: D.six.routes.concat(data.all.routes), mis: D.six.mis, cause: Object.assign({}, D.six.cause, data.all.cause), ways: D.six.ways.concat(data.all.ways), stages: data.all.stages };
    [D.six, D.all].forEach(X => { if (X) { X.si = {}; X.shelves.forEach((s, i) => { X.si[s.id] = i; }); } });
    D.bi = {}; data.buckets.forEach((b, i) => { D.bi[b.id] = i; });
    data.chapters.forEach((ch, ci) => {
      const cases = ch.cases.map((c, i) => {
        const cells = {};
        data.buckets.forEach(b => { cells[b.id] = []; });
        c.signs.forEach(s => (data.signs[s] || ['etc']).forEach(b => cells[b].push(s)));
        return { i, rx: c.rx.concat(c.alt || []), main: c.rx[0], key: c.key || c.rx[0], shelf: c.shelf || '', signs: c.signs.slice(), why: c.why || [], cure: c.cure || [], dis: c.dis || [], cells };
      });
      const common = {};                                  // 증상마다: 이 장의 서랍 몇 개에 나오는가
      cases.forEach(c => c.signs.forEach(s => { common[s] = (common[s] || 0) + 1; }));
      D.chapters.push({ i: ci, id: ch.id, title: ch.title, sub: ch.sub, tip: ch.tip, free: ch.free || null, six: !!ch.six, all: !!ch.all, X: ch.all ? D.all : ch.six ? D.six : null, cases, common });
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
    const weight = c => { const s = rx[ch.id + '/' + c.key]; if (!s || !s[0]) return 2; return 1 + 2.5 * (1 - s[1] / s[0]); };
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
    const trim = q => {                                   // 약장에 나올 서랍: 맞는 서랍 + 가장 닮은 서랍 하나(셋째 단부터 둘) + 나머지는 아무거나. 六經 한 판에서는 그 환자의 시렁 안에서 고른다
      const t = ch.cases[q.c], pool = ch.cases.filter(c => c.i !== q.c && (!ch.six || c.shelf === t.shelf));
      if (!L.cand || L.cand > pool.length) return null;
      const others = pool.map(c => ({ i: c.i, d: GG.diff(ch, q.c, c.i).length, r: rnd() }));
      const near = others.slice().sort((a, b) => a.d - b.d || a.r - b.r).slice(0, L.n >= 3 ? 2 : 1).map(o => o.i);
      const rest = shuffle(others.map(o => o.i).filter(i => near.indexOf(i) < 0));
      return [q.c].concat(near, rest).slice(0, L.cand).sort((a, b) => a - b);
    };
    queue.forEach(q => {
      const t = ch.cases[q.c];
      if (!all || ch.six) q.cand = trim(q);
      if (ch.six) {                                       // 病歷 쪽지와 六經 판에 나올 자리
        const rs = ch.X.routes.map((r, i) => i).filter(i => ch.X.routes[i].c.indexOf(q.c) >= 0);
        q.note = { r: rs[Math.floor(rnd() * rs.length)], show: L.note === 'both' ? 'both' : rnd() < .5 ? 'way' : 'cause' };
        q.seats = seats(ch, q.c, q.note, L, rnd, shuffle);
      }
      if (L.free) shuffle(GG.D.buckets.map(b => b.id).filter(b => t.cells[b].length)).slice(0, L.free).forEach(b => { q.asked[b] = true; });   // 거저 열려 있는 칸(증상이 있는 칸 가운데서)
    });
    const S = { ci, seed, lv: L.n, L, queue, pos: 0, beads: R.beads, coins: 0, rep: L.rep, streak: 0, top: 0, freeBook: !!(opt && opt.freeBook), phase: 'ask', log: [], cur: null, six: ch.six, peek: 0, gang: 0, gangSeen: {}, trim, rnd };
    seat(S);
    return S;
  };
  function seat(S) {
    const q = S.queue[S.pos];
    S.cur = { c: q.c, again: q.again, cand: q.cand, asked: Object.assign({}, q.asked), why: q.why, book: false, helped: q.again, spent: 0, picked: -1, ok: null, earn: 0, bonus: 0,
      note: q.note || null, seats: q.seats || null, shelf: '', tried: {}, peek: false, gang: null };
    S.phase = 'ask';
  }

  // ---------- 六經 한 판 · 總臨床 한 판: 病歷 쪽지 · 짚는 판 ----------
  // 쪽지에 보이는 것만으로는 갈 곳이 여럿일 수 있다. 같은 쪽지(앞 經 + 보이는 까닭 · 길 이름)를 가진 길이 가는 시렁들
  // 溫病의 쪽지는 철(늘 보인다) + 유형(新感 · 伏邪 = 길 자리) + 성질(溫熱 · 濕熱 = 까닭 자리)이다
  const multi = r => r.from.length > 1;
  // 쪽지의 「앞」 칸에 무엇이 보이는가: 까닭만 보일 때 여러 經이 함께 든 길(合病 · 倂病 · 兩感)은 經 이름을 감춘다(이름이 곧 답이라서)
  GG.noteFrom = (r, show) => !r.from.length ? [] : multi(r) && show === 'cause' ? ['?'] : r.from.slice();
  GG.noteFits = (note, X) => {
    if (note.mis) return [note.mis];
    X = X || GG.D.six;
    const r = X.routes[note.r], k = o => GG.noteFrom(o, note.show).join('+') + '|' + (o.season || ''), f = k(r);
    return X.routes.filter(o => k(o) === f && (note.show === 'way' || o.cause === r.cause) && (note.show === 'cause' || o.way === r.way));
  };
  const side = s => s.side || 'h';                        // 'h' 傷寒 · 'w' 溫病
  function seats(ch, c, note, L, rnd, shuffle) {
    const X = ch.X, all = X.shelves.map(s => s.id), own = ch.cases[c].shelf, my = side(GG.shelf(own));
    if (!L.seat || L.seat >= all.length) return all;
    const fit = shuffle(GG.noteFits(note, X).map(r => r.to).filter((s, i, a) => s !== own && a.indexOf(s) === i));      // 쪽지로는 못 가르는 자리를 먼저 넣는다
    const left = all.filter(s => s !== own && fit.indexOf(s) < 0);
    const rest = shuffle(left.filter(s => side(GG.shelf(s)) === my)).concat(shuffle(left.filter(s => side(GG.shelf(s)) !== my)));      // 같은 쪽(傷寒끼리 · 溫病끼리)의 자리부터
    const pick = [own].concat(fit, rest).slice(0, L.seat);
    return all.filter(s => pick.indexOf(s) >= 0);
  }
  GG.shelf = id => { const X = GG.D.all || GG.D.six; return X.shelves[X.si[id]]; };
  // 지금 환자의 病歷 쪽지: 앞 經들 · 까닭 · 길 이름 · (맞힌 뒤에 보일) 속내와 근거. show = 쪽지에 적힌 것('both' · 'way' · 'cause'). 溫病이면 warm · season(철)이 붙는다
  GG.noteView = S => {
    const n = S.cur && S.cur.note; if (!n) return null;
    const X = GG.chapter(S).X, r = n.mis || X.routes[n.r];
    return { from: r.from, seen: GG.noteFrom(r, n.show), to: r.to, way: r.way, cause: n.mis ? r.text : X.cause[r.cause], more: r.more, src: r.src, show: n.show, mine: !!n.mis, by: n.mis ? r.by : '', warm: !!r.warm, season: r.season || '' };
  };
  GG.canSeat = (S, id) => !!S.six && S.phase === 'ask' && !S.cur.shelf && !S.cur.tried[id] && S.cur.seats.indexOf(id) >= 0;
  // 經(병)을 짚는다. 맞으면 그 시렁이 열린다. 틀리면 구슬을 잃는다(陰陽 · 溫熱 濕熱부터, 또는 傷寒 · 溫病부터 틀리면 더). 구슬이 없으면 평판을 잃는다
  GG.seat = (S, id) => {
    if (!GG.canSeat(S, id)) return null;
    const R = GG.RULE, cur = S.cur, t = GG.truth(S), mine = GG.shelf(t.shelf), you = GG.shelf(id);
    if (id === t.shelf) {
      cur.shelf = id;
      const peek = !cur.again && !cur.helped && !cur.spent && !Object.keys(cur.tried).length;      // 차트를 묻지 않고 病歷만으로 한 번에
      if (peek) { cur.peek = true; S.peek += R.peek; S.coins += R.peek; }
      return { ok: true, id, peek: peek ? R.peek : 0, cost: 0, yy: true, side: true, rep: S.rep };
    }
    const sd = side(mine) === side(you), yy = sd && mine.yy === you.yy, want = yy ? R.seat : R.seatFar, cost = Math.min(S.beads, want);
    cur.tried[id] = true; S.beads -= cost; cur.spent += cost;
    let lost = false;
    if (!cost) { S.rep--; lost = true; S.streak = 0; }
    const res = { ok: false, id, cost, yy, side: sd, rep: S.rep, lost, closed: false };
    if (S.rep <= 0) {                                      // 평판을 다 잃었다: 이 환자는 못 보고 문을 닫는다
      cur.ok = false; S.phase = 'verdict'; res.closed = true;
      S.log.push({ rx: t.key, c: t.i, ok: false, again: cur.again, spent: cur.spent, earn: 0, bonus: 0, asked: Object.keys(cur.asked).length, helped: cur.helped, picked: -1 });
    }
    return res;
  };
  // 提綱 가리기: 그날 그 經의 첫 환자를 본 뒤에 한 번. 그 經의 提綱 구절 + 이 환자의 증상(提綱 이 아닌 것) + 다른 經의 提綱 구절을 섞어 놓고 提綱 만 고르게 한다
  // 衛氣營血 가리기(總臨床 한 판의 溫病 환자): 답이 그 단계의 대표방이거나 병증 이름에 그 단계가 적힌(熱壅氣分 · 暑入血分) 환자 뒤에는 그 단계를, 그 밖에는 그날 溫病 첫 환자 뒤에 한 번 아무 단계나 낸다.
  // 그 단계의 증상 몇 + 다른 세 단계의 증상(단계마다 하나는 꼭)을 섞어 놓고 그 단계 것만 고르게 한다. 이 환자의 증상은 섞지 않는다: 덱에는 환자의 증상이 어느 단계의 것인지 적혀 있지 않아 「아닌 것」으로 칠 수 없다
  const same = (a, b) => a.replace(/饑/g, '飢') === b.replace(/饑/g, '飢');
  const gangOf = S => {
    if (!(S.six && S.phase === 'verdict' && S.rep > 0 && S.cur && !S.cur.gang)) return null;
    const X = GG.chapter(S).X, t = GG.truth(S), sh = GG.shelf(t.shelf);
    if (sh.gang.length) return S.gangSeen[sh.id] ? null : { kind: 'gang', o: sh };
    if (!X.stages || side(sh) !== 'w') return null;
    const by = X.stages.find(o => o.rx.indexOf(t.main) >= 0), named = by ? null : X.stages.find(o => t.why.some(w => w.indexOf(o.han) >= 0)), st = by || named;
    if (st) return S.gangSeen[st.id] ? null : { kind: 'stage', o: st, rx: by ? t.main : '', why: named ? t.why.find(w => w.indexOf(st.han) >= 0) : '' };
    if (S.gangSeen.stage) return null;
    const left = X.stages.filter(o => !S.gangSeen[o.id]);
    return left.length ? { kind: 'stage', o: left[Math.floor(GG.rng((S.seed ^ (S.pos * 7919 + 29)) >>> 0)() * left.length)], rx: '' } : null;
  };
  GG.gangDue = S => !!gangOf(S);
  GG.gangOpen = S => {
    const due = gangOf(S); if (!due) return null;
    const X = GG.chapter(S).X, t = GG.truth(S), sh = due.o, rnd = GG.rng((S.seed ^ (S.pos * 7919 + 13)) >>> 0);
    const pickN = (a, n) => { a = a.slice(); const o = []; while (a.length && o.length < n) o.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return o; };
    const stage = due.kind === 'stage', pool = stage ? X.stages : X.shelves;
    const yes = stage ? pickN(sh.gang, GG.RULE.stage) : sh.gang.slice();
    const mine = stage ? [] : pickN(t.signs.filter(s => !sh.gang.some(g => same(g, s))), 3);
    const others = pool.filter(o => o.id !== sh.id), rest = got => others.reduce((a, o) => a.concat(o.gang), []).filter((g, i, a) => a.indexOf(g) === i && got.indexOf(g) < 0 && !sh.gang.some(s => same(g, s)) && (stage || !t.signs.some(s => same(g, s))));
    const far = stage ? others.map(o => pickN(o.gang.filter(g => sh.gang.indexOf(g) < 0), 1)[0]) : [];      // 다른 단계마다 하나씩은 꼭 섞는다
    pickN(rest(far), (stage ? GG.RULE.stageFar : 2) - far.length).forEach(g => far.push(g));
    const items = pickN(yes.map(x => ({ t: x, yes: true, of: sh.id })).concat(mine.map(x => ({ t: x, yes: false, of: '' })), far.map(x => ({ t: x, yes: false, of: pool.find(o => o.gang.indexOf(x) >= 0).id }))), 99);
    S.gangSeen[sh.id] = true; if (stage) S.gangSeen.stage = true;
    S.cur.gang = { shelf: sh.id, kind: due.kind, han: sh.han, rx: due.rx || '', why: due.why || '', full: sh.gang.slice(), items, done: false, ok: false, earn: 0 };
    return S.cur.gang;
  };
  // 가리기에 섞인 조각이 어느 經 · 어느 단계의 것인가
  GG.gangFrom = (S, id) => { const X = GG.chapter(S).X; return (X.stages || []).find(o => o.id === id) || X.shelves[X.si[id]] || null; };
  GG.gangAnswer = (S, picks) => {
    const g = S.cur && S.cur.gang; if (!g || g.done) return null;
    g.done = true; g.picks = picks.slice();
    g.ok = g.items.every((it, i) => it.yes === (picks.indexOf(i) >= 0));
    if (g.ok) { g.earn = GG.RULE.gang; S.gang += g.earn; S.coins += g.earn; }
    return g;
  };
  GG.chapter = S => GG.D.chapters[S.ci];
  GG.truth = S => GG.chapter(S).cases[S.cur.c];
  // 지금 환자에게 약장에 나와 있는 서랍들
  GG.cands = S => {
    const ch = GG.chapter(S), cur = S.cur;
    if (S.six && !cur.shelf && S.phase === 'ask') return [];                      // 經을 짚기 전에는 서랍이 없다
    const sh = S.six ? GG.truth(S).shelf : '';
    return cur.cand ? cur.cand.map(i => ch.cases[i]) : S.six ? ch.cases.filter(c => c.shelf === sh) : ch.cases;
  };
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
    if (S.six && (!cur.shelf || ch.cases[di].shelf !== cur.shelf)) return null;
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
      const mis = S.six && !cur.again && S.rep > 0 ? ch.X.mis.find(m => m.shelf === t.shelf && m.truth.indexOf(t.i) >= 0 && m.picked.indexOf(di) >= 0) : null;
      if (mis) {                                             // 잘못 다스려 병이 옮아갔다: 다른 병이 되어 하루 끝에 다시 온다(차트는 새로 묻는다)
        const k = Math.floor(S.rnd() * mis.to.length), q = { c: mis.to[k], again: true, asked: {}, why: false, cand: null };
        q.cand = S.trim(q);
        q.note = { r: -1, show: 'both', mis: { id: mis.id, from: [t.shelf], to: ch.cases[q.c].shelf, way: mis.way[k], cause: mis.id, text: mis.cause, more: mis.more, src: mis.src, by: ch.cases[di].main } };
        q.seats = ch.X.shelves.map(s => s.id);
        S.queue.push(q); res.back = true; res.turn = q.note.mis;
      } else if (!cur.again && S.rep > 0) {                  // 덧나서 하루 끝에 다시 온다. 물어 둔 칸은 기록에 남아 있다
        const asked = Object.assign({}, cur.asked);
        S.queue.push({ c: cur.c, again: true, asked, why: cur.why, cand: cur.cand, note: cur.note, seats: cur.seats });
        res.back = true;
      }
    }
    cur.earn = res.earn; cur.bonus = res.bonus; res.streak = S.streak; res.rep = S.rep;
    S.log.push({ rx: t.key, c: t.i, ok: cur.ok, again: cur.again, spent: cur.spent, earn: res.earn, bonus: res.bonus, asked: Object.keys(cur.asked).length, helped: cur.helped, picked: di });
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
    const peek = S.peek || 0, gang = S.gang || 0, profit = fees + bonus + left + peek + gang;
    return {
      profit, fees, bonus, left, peek, gang, beads: S.beads, used: L.reduce((a, l) => a + l.spent, 0),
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
    if (S.six) return bot6(S, know, rnd, style);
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
  // 六經 한 판 · 總臨床 한 판의 가상 의원: 길(病歷)은 다 안다고 치고, 서랍은 know 에 든 것만 안다. 쪽지로 시렁을 좁히고, 갈리지 않으면 칸을 물어 가른 뒤 經을 짚는다
  function bot6(S, know, rnd, style) {
    const ch = GG.chapter(S), B = GG.D.buckets.map(b => b.id), cur = S.cur, any = a => a[Math.floor(rnd() * a.length)];
    const fitsChart = c => { const v = GG.chart(S); return B.every(b => !v[b].open || key(v[b].signs) === key(c.cells[b])); };
    const byNote = {}; GG.noteFits(cur.note, ch.X).forEach(r => { (r.c || [ch.cases.findIndex(c => c.shelf === r.to)]).forEach(i => { byNote[i] = true; }); });
    const live = () => ch.cases.filter(c => know.has(c.i) && !cur.tried[c.shelf] && cur.seats.indexOf(c.shelf) >= 0 && (cur.note.mis ? c.shelf === cur.note.mis.to : byNote[c.i]) && fitsChart(c) && (!cur.shelf || (c.shelf === cur.shelf && (!cur.cand || cur.cand.indexOf(c.i) >= 0))));
    const split = (K, f) => {                                // K 를 f 로 가장 잘게 나누는 칸을 하나 묻는다. 못 나누면 false
      let best = null, bestV = K.length - 1e-9;
      B.forEach(b => {
        if (!GG.canAsk(S, b)) return;
        const part = {}; K.forEach(c => { const k = f(c, b); part[k] = (part[k] || 0) + 1; });
        const v = Object.values(part).reduce((a, x) => a + x * x, 0) / K.length;
        if (v < bestV) { bestV = v; best = b; }
      });
      if (!best) return false; GG.ask(S, best); return true;
    };
    if (style === 'why') GG.why(S);
    if (style === 'all') B.forEach(b => GG.ask(S, b));
    while (!cur.shelf && S.phase === 'ask') {                // 經 짚기
      let K = live();
      if (style === 'ask') while (new Set(K.map(c => c.shelf)).size > 1 && split(K, (c, b) => key(c.cells[b]))) K = live();
      const left = cur.seats.filter(id => !cur.tried[id]);
      const id = style === 'why' && know.has(cur.c) ? GG.truth(S).shelf : K.length ? any(K).shelf : any(left);
      GG.seat(S, id);
    }
    if (S.phase !== 'ask') return null;                      // 짚다가 평판을 다 잃었다
    if (style === 'why') return GG.pick(S, know.has(cur.c) ? cur.c : any(GG.cands(S)).i);
    if (style === 'ask') { let K = live(); while (K.length > 1 && split(K, (c, b) => key(c.cells[b]))) K = live(); }
    const K = live(), U = GG.cands(S).filter(c => !know.has(c.i));
    return GG.pick(S, (K.length ? any(K) : U.length ? any(U) : any(GG.cands(S))).i);
  }
})(typeof window !== 'undefined' ? window : globalThis);
