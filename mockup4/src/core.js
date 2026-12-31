/* 사암 조각보 — 규칙(화면 없이 돈다). 자료는 DATA(games/kit/saam.json · 사암 표 그대로).
   판은 오수혈 표다. 줄(경)과 칸(혈의 오행)을 모두 木火土金水 로 놓고, 끝에 셋을 더 이어 여덟 × 여덟으로 깐다.
   그러면 음경의 정격은 모두 한 모양, 승격도 모두 한 모양이고, 어느 처방도 판 끝에서 끊기지 않는다(test/core.test.cjs 가 사암 표와 맞대 본다).
     정격  瀉 ·      위의 둘은 남의 本穴(금칸), 맨 아랫줄의 둘은 제 혈         승격  補 · · ·
           · 補      바로 앞 칸(어미)을 補, 두 칸 앞(관)을 瀉                        · · · ·
           瀉 補                                                                    補 · · 瀉     두 칸 앞(관)을 補, 바로 뒤(자식)를 瀉
                                                                                    · · · 瀉 */
'use strict';
const JB = (() => {
  const N = 8, ROWS = ['LR', 'HT', 'SP', 'LU', 'KI'];                       // 木火土金水 차례의 음경
  const MER = {}, PT = DATA.pts; DATA.mer.forEach(m => { MER[m.id] = m; });
  const RX = {}; DATA.rx.forEach(r => { RX[r.m + (r.g > 0 ? '+' : '-')] = r; });
  const own = (m, e) => MER[m].pts.find(i => PT[i].el === e);
  // 여섯째 화(火) 줄은 심 또는 심포다. 심포는 本穴을 안 빌려주므로 그 줄의 火 칸에는 심의 少府가 그대로 앉는다
  const rowM = (S, r) => r === 6 && S.six === 'PC' ? 'PC' : ROWS[r % 5];
  const ptAt = (S, r, c) => { const m = rowM(S, r), e = c % 5; return own(m === 'PC' && e === 1 ? 'HT' : m, e); };
  const gold = (r, c) => r % 5 === c % 5;

  // ---------- 조각 ----------
  // 처방 조각: [줄, 칸, 補 1 · 瀉 -1, 本穴인가]. 차례는 처방을 외우는 차례(補 남 · 補 제 · 瀉 남 · 瀉 제)
  const JG = { id: 'jg', g: 1, w: 2, h: 3, cells: [[1, 1, 1, 1], [2, 1, 1, 0], [0, 0, -1, 1], [2, 0, -1, 0]] };
  const SG = { id: 'sg', g: -1, w: 4, h: 4, cells: [[0, 0, 1, 1], [2, 0, 1, 0], [3, 3, -1, 1], [2, 3, -1, 0]] };
  const art = (id, s) => { const cells = []; s.split('/').forEach((l, r) => Array.from(l).forEach((x, c) => { if (x === '#') cells.push([r, c, 0, 0]); })); return { id, g: 0, n: cells.length, w: Math.max(...cells.map(c => c[1])) + 1, h: Math.max(...cells.map(c => c[0])) + 1, cells }; };
  const PLAIN = { 1: ['#'], 2: ['##', '#/#', '#./.#', '.#/#.'], 3: ['###', '#/#/#', '##/#.', '##/.#', '#./##', '.#/##'],
    4: ['####', '#/#/#/#', '##/##', '##/##', '###/#..', '###/..#', '#../###', '..#/###', '##/#./#.', '##/.#/.#', '#./#./##', '.#/.#/##', '###/.#.', '.#./###', '#./##/#.', '.#/##/.#', '##./.##', '.##/##.', '#./##/.#', '.#/##/#.'],
    5: ['#####', '#/#/#/#/#', '###/#../#..', '###/..#/..#', '#../#../###', '..#/..#/###'], 6: ['###/###', '##/##/##'], 9: ['###/###/###'] };
  const KIND = { jg: JG, sg: SG }, BYN = {}; Object.keys(PLAIN).forEach(n => { BYN[n] = PLAIN[n].map((s, i) => { const k = art('p' + n + '_' + i, s); KIND[k.id] = k; return k.id; }); });

  // ---------- 판(두 32비트 수) ----------
  const bit = (r, c) => r < 4 ? [1 << (r * 8 + c), 0] : [0, 1 << ((r - 4) * 8 + c)];
  const mask = cells => cells.reduce((m, [r, c]) => { const b = bit(r, c); return [m[0] | b[0], m[1] | b[1]]; }, [0, 0]);
  const count = v => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0xF0F0F0F) * 0x1010101) >>> 24; };
  const LINE = []; for (let i = 0; i < N; i++) LINE.push(Object.assign(mask(Array.from({ length: N }, (_, c) => [i, c])), { row: i })); for (let i = 0; i < N; i++) LINE.push(Object.assign(mask(Array.from({ length: N }, (_, r) => [r, i])), { col: i }));
  const twins = r => [r - 5, r, r + 5].filter(x => x >= 0 && x < N);        // 같은 경의 줄(간 · 심 · 비는 두 줄)
  const PUT = {};                                                           // 조각마다 놓을 수 있는 모든 자리
  Object.values(KIND).forEach(k => {
    PUT[k.id] = []; for (let r = 0; r + k.h <= N; r++) for (let c = 0; c + k.w <= N; c++) {
      const cs = k.cells.map(([a, b]) => [r + a, c + b]), m = mask(cs), home = !!k.g && gold(r, c), row = r + 2;
      PUT[k.id].push({ r, c, lo: m[0], hi: m[1], cs, home, row });
    }
  });
  const rowsOf = (S, row) => row === 6 && S.six === 'PC' ? [6] : S.six === 'PC' ? twins(row).filter(r => r !== 6) : twins(row);
  const rowMask = {}; const maskOf = rows => { const k = rows.join(); return rowMask[k] || (rowMask[k] = rows.reduce((m, r) => [m[0] | LINE[r][0], m[1] | LINE[r][1]], [0, 0])); };
  const free = (lo, hi, p) => !(lo & p.lo) && !(hi & p.hi);
  // 놓은 뒤의 판. 처방이면 그 경의 줄이 지워진다. 꽉 찬 가로줄 · 세로줄도 함께 지워진다
  function after(S, lo, hi, p) {
    lo |= p.lo; hi |= p.hi; let a = 0, b = 0, lines = 0;
    for (const L of LINE) if ((lo & L[0]) === L[0] && (hi & L[1]) === L[1]) { a |= L[0]; b |= L[1]; lines++; }
    if (p.home) { const m = maskOf(rowsOf(S, p.row)); a |= m[0] | p.lo; b |= m[1] | p.hi; }
    const gone = count(lo & a) + count(hi & b); return { lo: lo & ~a, hi: hi & ~b, lines, gone };
  }
  const bits = S => { let lo = 0, hi = 0; for (let i = 0; i < 64; i++) if (S.b[i]) { if (i < 32) lo |= 1 << i; else hi |= 1 << (i - 32); } return [lo, hi]; };

  // ---------- 처방 ----------
  // 조각을 그 자리에 놓으면 되는 처방. 금테 두 칸이 금칸에 올라야 한다
  function rxAt(S, kind, r, c) {
    const k = KIND[kind]; if (!k.g || !gold(r, c) || r < 0 || c < 0 || r + k.h > N || c + k.w > N) return null;
    const m = rowM(S, r + 2), key = m + (k.g > 0 ? '+' : '-'), cs = k.cells.map(([a, b]) => [r + a, c + b]);
    return { key, m, g: k.g, row: r + 2, cs, p: cs.map(([a, b]) => ptAt(S, a, b)), col: [cs[1][1], cs[3][1]] };      // col = [補하는 칸, 瀉하는 칸]
  }
  const homes = (S, kind) => { const [lo, hi] = bits(S); return PUT[kind].filter(p => p.home && free(lo, hi, p)); };
  // 글쇠 · 컨트롤러로 처방 조각을 제자리에서 제자리로 옮긴다(d 1 왼 · 2 오 · 3 위 · 4 아래). 위아래는 가장 가까운 다음 줄로, 좌우는 같은 줄의 다른 제자리로(없으면 가장 가까운 다음 칸으로)
  function hop(S, kind, s, d) {
    const up = d > 2, sg = d % 2 ? -1 : 1, main = p => (up ? p.r - s.r : p.c - s.c) * sg, side = p => Math.abs(up ? p.c - s.c : p.r - s.r);
    return homes(S, kind).filter(p => main(p) > 0).sort((a, b) => (up ? 0 : (side(a) > 0) - (side(b) > 0)) || main(a) - main(b) || side(a) - side(b))[0] || null;
  }
  const can = (S, kind, r, c) => { const p = PUT[kind].find(q => q.r === r && q.c === c); if (!p) return false; const [lo, hi] = bits(S); return free(lo, hi, p); };
  const fits = (S, kind) => { const [lo, hi] = bits(S); return PUT[kind].some(p => free(lo, hi, p)); };
  const name = key => MER[key.slice(0, -1)].ko + (key.endsWith('+') ? '정격' : '승격');

  // ---------- 단 ----------
  // size: 천 조각의 칸 수마다 나올 몫 · two: 처방 조각이 둘 나올 몫 · need: 모을 도장 · each: 도장 하나에 몇 번
  const five = (g, six) => ROWS.map(m => (m === 'HT' && six === 'PC' ? 'PC' : m) + g);
  const STAGE = {
    1: { name: '정격', kinds: ['jg'], need: six => five('+', six), six: 'HT', size: { 1: 1, 2: 4, 3: 6, 4: 3 }, two: .3, each: 2 },
    2: { name: '승격', kinds: ['sg'], need: six => five('-', six), six: 'HT', size: { 1: 1, 2: 4, 3: 6, 4: 3 }, two: .15, each: 2 },
    3: { name: '섞어서', kinds: ['jg', 'sg'], need: six => five('+', six).concat(five('-', six)), six: 'HT', size: { 2: 2, 3: 5, 4: 6, 5: 1 }, two: .3 },
    4: { name: '심포까지', kinds: ['jg', 'sg'], need: six => five('+', six).concat(five('-', six)), six: 'PC', size: { 2: 1, 3: 4, 4: 7, 5: 2, 6: 1 }, two: .25 },
    0: { name: '끝없이', kinds: ['jg', 'sg'], need: six => five('+', six).concat(five('-', six)), six: 'HT', size: { 2: 2, 3: 5, 4: 6, 5: 1 }, hard: { 2: 1, 3: 3, 4: 7, 5: 4, 6: 3, 9: 1 }, over: 40, two: .2 },
  };
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const draw = (S, w) => { const ks = Object.keys(w); let x = S.rnd() * ks.reduce((a, k) => a + w[k], 0); for (const k of ks) if ((x -= w[k]) < 0) return k; return ks[ks.length - 1]; };
  function make(stage, o = {}) {
    const T = STAGE[stage], S = { stage, T, six: o.six || T.six, rnd: rng(o.seed === undefined ? Math.floor(Math.random() * 1e9) : o.seed), b: Array(64).fill(null), hand: [null, null, null], score: 0, combo: 0, best: 0, idle: 0, hands: 0, puts: 0, made: 0, sheets: 0, swept: 0, asked: 0, missed: 0, got: {}, ask: null, over: false, won: false, uid: 0 };
    S.need = T.need(S.six); if (!o.bare) deal(S); return S;
  }
  // 하던 판을 적어 두기 · 되살리기(주사위의 자리는 안 적는다: 이어 하면 다음 조각이 새로 정해진다). 힌트는 이것으로 판을 베껴 두고 베낀 판에서 논다
  const KEEP = ['stage', 'six', 'b', 'hand', 'score', 'combo', 'best', 'idle', 'hands', 'puts', 'made', 'sheets', 'swept', 'asked', 'missed', 'got', 'need', 'uid'];
  const pack = S => JSON.parse(JSON.stringify(Object.fromEntries(KEEP.map(k => [k, S[k]]))));
  const wake = (o, seed) => { const T = STAGE[o.stage]; if (!T || !Array.isArray(o.b) || o.b.length !== 64 || !Array.isArray(o.hand) || !o.hand.some(Boolean) || o.hand.some(h => h && !KIND[h.k])) return null; return Object.assign({ T, rnd: rng(seed === undefined ? Math.floor(Math.random() * 1e9) : seed), ask: null, over: false, won: false }, pack(o)); };
  const left = S => S.need.filter(k => (S.got[k] || 0) < (S.T.each || 1));

  // ---------- 조각 나누기 ----------
  // 셋을 다 놓을 수 있는 차례가 하나는 있는 것만 준다
  function solvable(S, kinds, from) {
    const [lo, hi] = from || bits(S), go = (l, h, ks) => { if (!ks.length) return true; for (let i = 0; i < ks.length; i++) { if (ks.indexOf(ks[i]) !== i) continue; const rest = ks.filter((_, j) => j !== i); for (const p of PUT[ks[i]]) if (free(l, h, p)) { if (!rest.length) return true; const n = after(S, l, h, p); if (go(n.lo, n.hi, rest)) return true; } } return false; };
    return go(lo, hi, kinds);
  }
  function sizes(S) { const T = S.T; if (!T.hard) return T.size; const k = Math.min(1, S.hands / T.over), o = {}; [T.size, T.hard].forEach((w, i) => Object.keys(w).forEach(n => { o[n] = (o[n] || 0) + w[n] * (i ? k : 1 - k); })); return o; }
  const cloth = (S, w) => { const n = draw(S, w), ls = BYN[n]; return ls[Math.floor(S.rnd() * ls.length)]; };
  // 처방 조각은 아직 못 받은 도장이 있고 놓을 자리가 열린 쪽이 더 자주 나온다
  function shape(S) { const w = {}, todo = left(S); S.T.kinds.forEach(k => { const g = KIND[k].g > 0 ? '+' : '-', mine = todo.filter(x => x.endsWith(g)), open = homes(S, k).some(p => mine.includes(rowM(S, p.row) + g)); w[k] = mine.length ? open ? 6 : 2 : 1; }); return draw(S, w); }
  const give = (S, ks) => { S.hand = ks.map(k => k && { k, hue: Math.floor(S.rnd() * 4), id: ++S.uid }); S.hands++; };
  function deal(S) {
    if (S.script && S.script.length) return give(S, S.script.shift());       // 첫 길잡이가 정해 둔 조각
    const w = sizes(S); let ks = null;
    for (let t = 0; t < 40 && !ks; t++) { const small = t > 14 ? { 1: 2, 2: 3, 3: 1 } : w, c = [shape(S)]; c.push(S.rnd() < S.T.two && t < 20 ? shape(S) : cloth(S, small), cloth(S, small)); if (solvable(S, c)) ks = c; }
    if (!ks) ks = [shape(S), 'p1_0', 'p1_0'];
    for (let i = 2; i > 0; i--) { const j = Math.floor(S.rnd() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
    give(S, ks);
  }

  // ---------- 놓기 ----------
  // 돌려주는 것: { cs 놓은 칸들, rx 처방(있으면), rows · cols 꽉 찬 줄, gone 지워질 칸들, pt 점수, fresh 새 도장인가 }. 처방이고 물을 것이 있으면 S.ask 가 서고, answer() 를 부를 때까지 지우기를 미룬다
  function put(S, i, r, c, askOf) {
    const h = S.hand[i]; if (!h || S.ask || S.over || !can(S, h.k, r, c)) return null;
    const k = KIND[h.k], cs = k.cells.map(([a, b]) => [r + a, c + b]), rx = rxAt(S, h.k, r, c);
    cs.forEach(([a, b], j) => { S.b[a * 8 + b] = { sg: k.cells[j][2], gd: k.cells[j][3], hue: h.hue, id: h.id }; }); S.hand[i] = null; S.puts++; S.score += k.cells.length;
    const out = { cs, rx, i }; const q = rx && askOf ? askOf(rx) : null;
    if (q) { S.ask = { rx, out, q }; S.asked++; out.ask = q; return out; }
    return settle(S, out, false);
  }
  function answer(S, right) { const a = S.ask; if (!a) return null; S.ask = null; if (!right) S.missed++; return settle(S, a.out, right); }
  function settle(S, out, wide) {
    const rows = [], cols = [], rx = out.rx, dead = new Set(), full = f => { for (let i = 0; i < N; i++) if (!S.b[f(i)]) return false; return true; };
    for (let i = 0; i < N; i++) { if (full(j => i * 8 + j)) rows.push(i); if (full(j => j * 8 + i)) cols.push(i); }
    const mine = rx ? rowsOf(S, rx.row) : [], more = rx && wide ? rx.col : [];
    rows.concat(mine).forEach(r => { for (let c = 0; c < N; c++) dead.add(r * 8 + c); }); cols.concat(more).forEach(c => { for (let r = 0; r < N; r++) dead.add(r * 8 + c); }); if (rx) rx.cs.forEach(([r, c]) => dead.add(r * 8 + c));
    const gone = Array.from(dead).filter(i => S.b[i]).map(i => ({ i, v: S.b[i] })); gone.forEach(x => { S.b[x.i] = null; });
    const n = rows.length + cols.length; let pt = 0;
    if (rx || n) {
      S.combo++; S.idle = 0; S.best = Math.max(S.best, S.combo); const k = 1 + Math.min(8, S.combo - 1) * .25;
      pt = Math.round((gone.length * 10 + (rx ? 100 : 0) + (wide ? 100 : 0) + (n > 1 ? n * n * 40 : 0)) * k / 10) * 10;
      if (S.b.every(x => !x)) { out.empty = true; pt += 300; }
    } else if (++S.idle >= 3) S.combo = 0;                                  // 세 번 놓는 동안 하나도 못 지우면 잇던 것이 끊긴다
    if (rx) { S.made++; out.fresh = left(S).includes(rx.key); S.got[rx.key] = (S.got[rx.key] || 0) + 1; if (out.fresh) pt += 200; }
    S.score += pt; Object.assign(out, { rows, cols, mine, more, gone, pt, wide, combo: S.combo });
    if (rx && !left(S).length) { if (S.stage) { S.won = true; S.over = true; } else { S.sheets++; S.score += 1000; out.sheet = true; S.six = S.six === 'PC' ? 'HT' : 'PC'; S.got = {}; S.need = S.T.need(S.six); } }
    if (!S.over) { if (S.hand.every(h => !h)) { deal(S); out.dealt = true; } if (!S.hand.some(h => h && fits(S, h.k))) out.stuck = true; }
    return out;
  }
  // 놓으면 어떻게 되나(판은 안 바꾼다): 처방 · 지워질 줄과 칸
  function look(S, kind, r, c) {
    const cs = KIND[kind].cells.map(([a, b]) => [r + a, c + b]), on = i => S.b[i] || cs.some(([a, b]) => a * 8 + b === i), rx = rxAt(S, kind, r, c), rows = [], cols = [];
    for (let i = 0; i < N; i++) { let a = true, b = true; for (let j = 0; j < N; j++) { a = a && on(i * 8 + j); b = b && on(j * 8 + i); } if (a) rows.push(i); if (b) cols.push(i); }
    return { cs, rx, rows, cols, mine: rx ? rowsOf(S, rx.row) : [] };
  }
  // 막혔을 때: 단에서는 천을 모두 걷고 이어 간다(도장은 그대로). 「끝없이」는 끝난다
  function sweep(S) { if (!S.stage) { S.over = true; return false; } S.b.fill(null); S.combo = 0; S.idle = 0; S.swept++; return true; }

  // ---------- 다음 수 고르기(힌트 · 가상 놀이꾼) ----------
  const BIG = ['p9_0', 'p5_0', 'p5_1', 'p4_2', 'p3_0', 'p3_1'];
  function worth(S, lo, hi, w) {
    const n = count(lo) + count(hi); let rough = 0, v = 0; const at = (r, c) => r < 0 || c < 0 || r > 7 || c > 7 ? 1 : (r < 4 ? lo >>> (r * 8 + c) : hi >>> ((r - 4) * 8 + c)) & 1;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const a = at(r, c); if (a !== at(r, c + 1)) rough++; if (a !== at(r + 1, c)) rough++; }
    BIG.forEach((k, i) => { if (PUT[k].some(p => free(lo, hi, p))) v += [2, 1.5, 1.5, 3, 3, 3][i]; });
    if (w.home) { const todo = left(S); S.T.kinds.forEach(k => { const g = KIND[k].g > 0 ? '+' : '-', seen = {}; PUT[k].forEach(p => { if (p.home && free(lo, hi, p)) seen[rowM(S, p.row) + g] = 1; }); Object.keys(seen).forEach(x => { v += (todo.includes(x) ? 2.2 : .8) * w.home; }); }); }
    return v - n * .55 - rough * .32;
  }
  function best(S, w = { home: 1 }) {
    const [lo, hi] = bits(S), ids = S.hand.map((h, i) => h ? i : -1).filter(i => i >= 0), todo = left(S);
    let beam = [{ lo, hi, v: 0, rest: ids, first: null, done: [] }], end = null;
    while (beam.some(b => b.rest.length)) {
      const next = [];
      for (const b of beam) for (const i of b.rest) {
        const kind = S.hand[i].k; for (const p of PUT[kind]) {
          if (!free(b.lo, b.hi, p)) continue; const n = after(S, b.lo, b.hi, p), key = p.home ? rowM(S, p.row) + (KIND[kind].g > 0 ? '+' : '-') : '';
          let v = b.v + n.gone * .5 + n.lines * 4; if (w.home) { if (p.home) v += todo.includes(key) && !b.done.includes(key) ? 26 : 9; else if (KIND[kind].g) v -= 14; }
          next.push({ lo: n.lo, hi: n.hi, v, rest: b.rest.filter(x => x !== i), first: b.first || { i, r: p.r, c: p.c }, done: key ? b.done.concat(key) : b.done, s: v + worth(S, n.lo, n.hi, w) });
        }
      }
      if (!next.length) break; next.sort((x, y) => y.s - x.s); beam = next.slice(0, 14); end = beam[0];
    }
    return end ? end.first : null;
  }

  // 힌트가 보일 수: 지금 지을 수 있는 처방이 있으면 그것부터(남은 조각도 다 놓을 수 있을 때). 없으면 가장 좋은 수
  function tip(S) {
    const [lo, hi] = bits(S), todo = left(S); let top = null;
    S.hand.forEach((h, i) => { if (h && KIND[h.k].g) homes(S, h.k).forEach(p => { const n = after(S, lo, hi, p), rest = S.hand.filter((x, j) => x && j !== i).map(x => x.k); if (!solvable(S, rest, [n.lo, n.hi])) return; const key = rowM(S, p.row) + (KIND[h.k].g > 0 ? '+' : '-'), v = (todo.includes(key) ? 100 : 0) + worth(S, n.lo, n.hi, { home: 1 }); if (!top || v > top.v) top = { i, r: p.r, c: p.c, v }; }); });
    return top || best(S);
  }

  // ---------- 이름 가리기 ----------
  // 혈마다: n 처방에서 본 횟수 · lv 0 다 보임 · 1 첫 글자만 · 2 가림 · ok 가린 채 맞힌 횟수 · no 못 맞힌 횟수 · t 마지막으로 본 날. 세 번 보면 반이 가려지고, 맞히면 다 가려지고, 틀리면 한 단 돌아온다
  const SEE = 3, REST = [0, 6, 12], DAY = 864e5;
  function memory(store, mode, now = Date.now()) {
    const day = Math.floor(now / DAY), of = p => store[PT[p].han] || (store[PT[p].han] = { n: 0, lv: 0, ok: 0, no: 0, t: day });
    const raw = p => { const z = store[PT[p].han]; return z ? Math.max(0, z.lv - (z.lv && day - z.t > REST[z.lv] ? 1 : 0)) : 0; };      // 적혀 있는 단(오래 쉬면 한 단 돌아온다). 「다 보임」 · 「다 가림」으로 놀아도 이 단은 따로 쌓인다
    const lv = p => { const k = mode(); return k === 'all' ? 0 : k === 'none' ? 2 : raw(p); };
    const mark = (p, f) => { const z = of(p), was = raw(p); f(z, was); z.t = day; };
    return { of, lv, raw,
      see: p => mark(p, (z, was) => { z.n++; z.lv = was || (z.n >= SEE ? 1 : 0); }),
      hit: p => mark(p, z => { z.n++; z.ok++; z.lv = 2; }),
      miss: p => mark(p, (z, was) => { z.no++; z.ok = 0; z.n = 0; z.lv = Math.max(0, was - 1); }) };
  }
  const USED = Array.from(new Set(DATA.rx.filter(r => MER[r.m].yy === 0).flatMap(r => r.p)));      // 음경의 처방에 쓰이는 혈(心包까지 스물셋)
  // 물을 것 고르기: 가려진 혈 하나. 처음 가려진 것 · 덜 맞혀 본 것부터. 보기는 헷갈리는 것 둘(첫 글자가 같거나 · 같은 경이거나 · 같은 오행)
  function askFor(S, M, rx, last) {
    const ls = rx.p.map((p, j) => ({ p, j, lv: M.lv(p) })).filter(x => x.lv); if (!ls.length) return null;
    const score = x => (x.lv === 1 ? 3 : 0) - Math.min(4, M.of(x.p).ok) + (x.p === last ? -3 : 0) + S.rnd() * 1.5, a = ls.sort((x, y) => (y.v = y.v || score(y)) - (x.v = x.v || score(x)))[0], P = PT[a.p];
    const near = USED.filter(p => !rx.p.includes(p)).map(p => { const q = PT[p]; return { p, v: (q.ko[0] === P.ko[0] ? 3 : 0) + (q.m === P.m ? 2.5 : 0) + (q.el === P.el ? 1.5 : 0) + S.rnd() * 2.4 }; }).sort((x, y) => y.v - x.v).slice(0, 2).map(x => x.p);
    const list = near.concat(a.p); for (let i = 2; i > 0; i--) { const k = Math.floor(S.rnd() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; }
    return { p: a.p, j: a.j, lv: a.lv, list };
  }
  return { N, ROWS, MER, STAGES: [1, 2, 3, 4, 0], PT, RX, KIND, PUT, STAGE, USED, worth, free, make, pack, wake, deal, give, look, put, answer, sweep, can, fits, homes, hop, rxAt, rowM, rowsOf, ptAt, gold, left, name, best, tip, bits, after, solvable, memory, askFor, rng, own };
})();
