/* 쿵덕 사암 — 규칙. 화면 없이 node 로도 돈다. 글자와 처방은 SAAM(build.py 가 games/kit/saam.json 에서 뽑은 음경 여섯)에서만 온다.
   한 마디 = 다섯 박 = 木火土金水 한 바퀴. 한 박에 여덟째 음 둘: 앞은 남의 本穴(대돈 소부 태백 경거 음곡), 뒤는 내 경의 같은 오행 혈.
   내 장부가 선 자리는 큰 음 하나다. 정격은 「두 칸 앞 사 · 바로 앞 보 · 나」, 승격은 「두 칸 앞 보 · 나 · 바로 뒤 사」라서 열두 처방이 장단 둘이다.
   음의 종류 kind:  L 왼손 쿵(補) · R 오른손 덕(瀉) · B 큰 음(아무 손) · A 아무 손(첫째 판) · - 보내는 음
   마디의 단계 lv:  0 색을 달고 · 1 이름만 · 2 이름도 가리고 · 3 차례를 섞고 */
const CORE = (() => {
  'use strict';
  const { line, mer, foreign } = SAAM;
  const EL = ['木', '火', '土', '金', '水'], ELK = ['목', '화', '토', '금', '수'];
  const WHO = ['LU', 'SP', 'KI', 'LR', 'HT', 'PC'];      // 익히는 차례: 한 마디 안에 장단이 다 들어가는 폐 · 비 · 신부터
  const GOOD = .125, FINE = .055, BOTH = .11;            // 맞은 것으로 치는 폭 · 득기 · 두 손이 같이 친 것(초)
  const mod = n => ((n % 5) + 5) % 5;
  const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- 처방 ----------
  // g 1 정격(어미를 보 · 관을 사) · -1 승격(관을 보 · 자식을 사)
  const rx = (m, g) => { const e = mer[m].el, bu = mod(g > 0 ? e - 1 : e - 2), sa = mod(g > 0 ? e - 2 : e + 1); return { key: m + (g > 0 ? '+' : '-'), m, g, e, bu, sa }; };
  const four = r => ({ bu: [line[r.bu], mer[r.m].pts[r.bu]], sa: [line[r.sa], mer[r.m].pts[r.sa]] });
  const RX = {}; for (const g of [1, -1]) for (const m of WHO) { const r = rx(m, g); RX[r.key] = r; }

  // ---------- 마디 ----------
  const note = (e8, kind, w, o) => Object.assign({ e8, kind, ko: w.ko, han: w.han }, o);
  // 처방 한 마디. ord = 박마다 오는 오행(섞지 않으면 木火土金水)
  function rxBar(key, lv, rep, r) {
    const x = RX[key], own = mer[x.m], ord = lv === 3 ? mixed(x, r) : [0, 1, 2, 3, 4], notes = [];
    ord.forEach((el, b) => {
      if (el === x.e) { notes.push(note(b * 2, 'B', own, { el, big: true })); return; }
      const kind = el === x.bu ? 'L' : el === x.sa ? 'R' : '-';
      notes.push(note(b * 2, kind, line[el], { el, lent: true }), note(b * 2 + 1, kind, own.pts[el], { el }));
    });
    return { type: 'rx', key, lv, rep, ord, notes };
  }
  // 차례 섞기: 처음 차례와 넷 이상 다르게
  function mixed(x, r) { for (;;) { const o = shuffle([0, 1, 2, 3, 4], r); if (o.filter((e, i) => e !== i).length > 3) return o; } }
  // 첫째 판 한 마디: 이름과 주인이 번갈아 온다. hide 는 가릴 쪽(name · own), fakes 는 끼어든 것의 수
  function lineBar(hide, fakes, r) {
    const notes = [], at = shuffle([0, 1, 2, 3, 4], r).slice(0, fakes);
    for (let b = 0; b < 5; b++) {
      const w = line[b], own = mer[w.m], bad = at.indexOf(b), n = note(b * 2, 'A', w, { el: b, lent: true, blank: hide === 'name' }), o = note(b * 2 + 1, 'A', own, { el: b, org: true, blank: hide === 'own' });
      if (bad >= 0) {
        const t = bad ? o : r() < .55 ? n : o, pool = t === o ? line.filter((_, i) => i !== b).map(l => mer[l.m]) : r() < .5 ? [foreign[b]] : line.filter((_, i) => i !== b);
        const f = pool[Math.floor(r() * pool.length)]; Object.assign(t, { kind: '-', want: { ko: t.ko, han: t.han }, ko: f.ko, han: f.han, fake: true });
      }
      notes.push(n, o);
    }
    return { type: 'line', key: 'line', lv: hide ? 1 : fakes ? 3 : 0, hide, fakes, notes };
  }
  // 손풀기 한 마디: 'L.L.L.R.R.' 같은 열 칸
  function warmBar(pat, say) { return { type: 'warm', key: 'warm', lv: 0, say, notes: Array.from(pat).map((c, i) => c === '.' ? null : note(i, c, c === 'L' ? { ko: '보', han: '補' } : c === 'R' ? { ko: '사', han: '瀉' } : { ko: '덩', han: '' }, { el: i >> 1, big: c === 'B' })).filter(Boolean) }; }

  // ---------- 판 ----------
  const STAGES = [
    { id: 'warm', name: '손풀기', bpm: 80 },
    { id: 'line', name: '다섯 이름', bpm: 88, toll: 5 },
    { id: 'jg', name: '정격', bpm: 86, g: 1 },
    { id: 'sg', name: '승격', bpm: 86, g: -1 },
    { id: 'mix', name: '섞어 치기', bpm: 94 },
  ];
  // 세 번 되풀이하는 동안의 단계. 이미 익힌 처방은 색 없이 시작한다
  const ladder = m => m >= 3 ? [2, 3, 3] : m === 2 ? [1, 2, 3] : [0, 1, 2];
  function bars(id, mem, r) {
    const lv = k => mem[k] || 0;
    if (id === 'warm') return [warmBar('L.L.L.L.L.', 'L'), warmBar('L.L.L.LLL.', 'L'), warmBar('R.R.R.R.R.', 'R'), warmBar('R.R.R.RRR.', 'R'), warmBar('RRLLB.....', 'jg'), warmBar('RRLLB.....', 'jg'), warmBar('LL..B.RR..', 'sg'), warmBar('LL..B.RR..', 'sg')];
    if (id === 'line') return [...[0, 0, 0].map(() => lineBar('', 0, r)), lineBar('own', 0, r), lineBar('own', 0, r), lineBar('name', 0, r), lineBar('name', 0, r), ...[1, 1, 1, 2, 2, 2].map(n => lineBar('', n, r))];
    if (id === 'mix') {
      const ks = Object.keys(RX), turn = () => { for (;;) { const a = shuffle(ks, r); if (a.every((k, i) => !i || k.slice(0, 2) !== a[i - 1].slice(0, 2))) return a; } };
      return [...turn().map(k => rxBar(k, Math.min(2, Math.max(1, lv(k))), 0, r)), ...turn().map(k => rxBar(k, 3, 0, r))];
    }
    const g = STAGES.find(s => s.id === id).g > 0 ? '+' : '-', out = [];
    for (const m of WHO) ladder(lv(m + g)).forEach((l, i) => out.push(rxBar(m + g, l, i + 1, r)));
    let last = 'PC'; const rest = shuffle(WHO, r); if (rest[0] === last) rest.push(rest.shift());
    return out.concat(rest.map(m => rxBar(m + g, 2, 0, r)));
  }

  // ---------- 한 판 ----------
  // 때(t)는 첫 마디가 시작하는 때를 0 으로 하는 초. hit(손, 때) 와 tick(때) 만 부르면 된다
  function Game(id, o = {}) {
    const st = STAGES.find(s => s.id === id), r = rnd(o.seed || 1), bpm = st.bpm * (o.speed || 1), beat = 60 / bpm, mem = Object.assign({}, o.mem);
    const G = { id, st, bpm, beat, len: 0, bars: bars(id, mem, r), notes: [], mem, combo: 0, best: 0, right: 0, fine: 0, stray: 0, wrong: 0, miss: 0, passed: 0, total: 0, shown: 0, over: false, log: [], auto: false };
    let seq = 0;
    const lay = (b, i) => { b.i = i; b.t = i * 5 * beat; b.bad = 0; b.state = 0; b.notes.forEach(n => { n.id = seq++; n.bar = b; n.t = b.t + n.e8 * beat / 2; n.done = ''; }); };
    G.bars.forEach(lay); G.len = G.bars.length * 5 * beat;
    const relist = () => { G.notes = G.bars.flatMap(b => b.notes); G.total = G.notes.filter(n => n.kind !== '-').length; }; relist();
    let head = 0; const out = [], emit = (type, x) => out.push(Object.assign({ type }, x));
    G.take = () => out.splice(0);
    // 아직 안 온 같은 처방의 다음 마디에 색을 도로 단다(섞인 차례도 푼다)
    function help(b) {
      const k = G.bars.findIndex(x => x.i > b.i && x.key === b.key && x.type === 'rx'); if (k < 0) return; const x = G.bars[k]; if (!x.lv) return;
      const n = rxBar(x.key, 0, x.rep, r); if (x.lv === 3 && x.i - b.i < 2) { x.lv = 0; emit('help', { bar: x }); return; }      // 벌써 보이는 마디는 차례를 그대로 두고 색만
      G.bars[k] = n; lay(n, x.i); relist(); emit('help', { bar: n });
    }
    function err(n, how, hand) { G[how]++; G.combo = 0; if (!n.bar.bad++) help(n.bar); G.log.push({ key: n.bar.key, how, ko: n.ko, han: n.han, el: n.el, kind: n.kind, want: n.want, hand }); emit(how, { note: n, hand }); }
    G.hit = (hand, t) => {
      G.tick(t);
      if (G.big && G.big.hand !== hand && t - G.big.t < BOTH) { G.big = null; emit('both', {}); return 'both'; }
      let best = null, d = GOOD;
      for (let i = head; i < G.notes.length; i++) { const n = G.notes[i]; if (n.t - t > GOOD) break; if (n.done) continue; const x = Math.abs(n.t - t); if (x <= d) { d = x; best = n; } }
      if (!best) { emit('empty', { hand }); return 'empty'; }
      const n = best; n.at = t - n.t;
      if (n.kind === '-') { n.done = 'stray'; err(n, 'stray', hand); return 'stray'; }
      if ((n.kind === 'L' || n.kind === 'R') && n.kind !== hand) { n.done = 'wrong'; err(n, 'wrong', hand); return 'wrong'; }
      n.done = d <= FINE ? 'fine' : 'good'; if (n.kind === 'B') G.big = { hand, t };
      if (G.auto) { G.shown++; n.bar.auto = true; } else { G.right++; if (n.done === 'fine') G.fine++; G.combo++; G.best = Math.max(G.best, G.combo); }
      emit('right', { note: n, hand, fine: n.done === 'fine' }); return n.done;
    };
    G.now = -1;
    G.tick = t => {
      while (G.now + 1 < G.bars.length && t >= G.bars[G.now + 1].t - beat * .3) { const b = G.bars[++G.now]; b.state = 1; b.auto = G.auto; emit('start', { bar: b }); }      // 푯말은 첫 박보다 조금 먼저 바뀐다
      while (head < G.notes.length) {
        const n = G.notes[head]; if (!n.done && n.t + GOOD >= t) break; head++;
        if (!n.done) { if (n.kind === '-') { n.done = 'pass'; G.passed++; emit('pass', { note: n }); } else { n.done = 'miss'; err(n, 'miss'); } }
        if (n === n.bar.notes[n.bar.notes.length - 1]) close(n.bar);
      }
      if (!G.over && t > G.len + .4) { G.over = true; emit('over', {}); }
    };
    function close(b) {
      b.state = 2; b.clean = !b.bad; if (b.type === 'rx' && !b.auto) { const was = mem[b.key] || 0; mem[b.key] = b.clean ? Math.max(was, b.lv + 1) : Math.min(was, b.lv); }
      emit('bar', { bar: b, clean: b.clean });
    }
    // 0 ~ 1. 맞게 친 것에서 헛친 것을 뺀 몫(첫째 판은 끼어든 이름이 드물어서 하나에 다섯을 뺀다). 보여 준 것은 셈에서 뺀다
    G.rate = () => { const n = G.total - G.shown; return n > 0 ? Math.max(0, (G.right - G.stray * (st.toll || 1)) / n) : 0; };
    G.stars = () => { const n = G.rate(); return n < PASS ? 0 : n < .9 ? 1 : G.miss + G.wrong + G.stray ? 2 : 3; };
    return G;
  }
  const PASS = .7;
  // 틀린 까닭 한 줄에 쓸 조각: 이 오행이 이 처방에서 무엇인가
  const role = (key, el) => { const x = RX[key]; return el === x.e ? 'me' : el === mod(x.e - 1) ? 'mo' : el === mod(x.e - 2) ? 'gwan' : el === mod(x.e + 1) ? 'ja' : 'jae'; };
  return { EL, ELK, WHO, GOOD, FINE, BOTH, PASS, STAGES, RX, rx, four, rnd, shuffle, rxBar, lineBar, ladder, Game, role };
})();
if (typeof module !== 'undefined') module.exports = CORE;
