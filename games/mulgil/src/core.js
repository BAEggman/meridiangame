/* 열두 물길 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
   패 예순은 열두 경의 오수혈이다. 패 하나가 갈 데는 둘뿐이다: 제 경의 강에서 제 자리(井 滎 兪 經 合), 또는 제 오행의 못.
     · 강은 이어서 셋 이상, 못은 정해진 수(여섯 강이면 셋, 열두 강이면 넷) 이상이라야 물이 든다
     · 내 차례에는 내 패를 놓으면서, 이미 놓인 패도 강과 못 사이로 옮겨도 된다. 차례가 끝날 때 모든 강과 못에 물이 들어 있어야 한다
     · 못 놓으면 패를 하나 뜬다. 먼저 다 놓는 쪽이 이긴다
     · 수문이 있는 판에서는 정격 · 승격의 네 혈을 모아 수문에 넣을 수 있다. 넣은 넷은 지도에서 빠지고 상대가 패를 더 뜬다 */
(function (root) {
  'use strict';
  const MG = root.MG = {};

  // 숫자는 여기 한 곳에만 둔다
  MG.RULE = {
    run: 3,          // 강 하나에 이어 놓아야 하는 수
    gate: 2,         // 수문을 채우면 상대가 더 뜨는 패
  };
  // 판 넷: side 나오는 경(0 음경 · 1 양경 · -1 모두), hand 처음 드는 패, pond 못에 물이 드는 수, gate 수문이 있는가
  MG.MAPS = [
    { id: 'eum', side: 0, hand: 9, pond: 3, gate: false },
    { id: 'yang', side: 1, hand: 9, pond: 3, gate: false },
    { id: 'dul', side: -1, hand: 14, pond: 4, gate: false },
    { id: 'mun', side: -1, hand: 14, pond: 4, gate: true },
  ];
  // 상대 셋: see 지도의 패까지 옮겨 볼 확률 · miss 놓을 수 있는 묶음을 못 보고 지나칠 확률. 이기면 다음에는 한 급 위가 나오고, 거푸 지면 한 급 아래가 나온다
  MG.FOES = [{ id: 'sagong', see: 0, miss: .5 }, { id: 'japi', see: .12, miss: .15 }, { id: 'gwan', see: 1, miss: 0 }];

  // 씨앗이 정해진 난수(같은 씨앗이면 같은 판)
  MG.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  MG.mix = mix;

  // ---------- 자료 ----------
  // 강의 차례. 앞의 여섯이 음경, 뒤의 여섯이 양경이고 같은 줄끼리 표리다(간 담 · 심 소장 · 심포 삼초 · 비 위 · 폐 대장 · 신 방광)
  MG.ROWS = ['LR', 'HT', 'PC', 'SP', 'LU', 'KI', 'GB', 'SI', 'TE', 'ST', 'LI', 'BL'];
  // T[i] = 패: r 강(0 ~ 11) · c 자리(井 0 … 合 4) · e 오행 · yy 양경인가 · han · ko
  MG.load = data => {
    const mer = {}; data.mer.forEach(m => { mer[m.id] = m; });
    const D = MG.D = { el: data.el, elko: data.elko, pos: data.pos, posko: data.posko, mer, row: MG.ROWS.map(id => mer[id]), T: [], at: [], rx: [] };
    data.pts.forEach((p, i) => { D.T.push({ i, han: p.han, ko: p.ko, m: p.m, r: MG.ROWS.indexOf(p.m), c: mer[p.m].pts.indexOf(i), e: p.el, yy: mer[p.m].yy ? 1 : 0 }); });
    D.at = MG.ROWS.map(id => mer[id].pts.slice());
    D.rx = data.rx.filter(x => x.g === 1 || x.g === -1).map((x, k) => ({ k, m: x.m, g: x.g, p: x.p.slice(), say: x.say }));
    return D;
  };

  // ---------- 판 ----------
  // loc[i] = 패가 있는 데: '' 안 나오는 패 · 'D' 쌓인 패 · 'A' 내 손 · 'B' 상대 손 · 'R' 강 · 'P' 못 · 'G' 수문으로 나간 패
  MG.map = id => MG.MAPS.find(x => x.id === id);
  MG.deal = (id, seed) => {
    const M = MG.map(id), D = MG.D, rnd = MG.rng(seed), all = mix(D.T.filter(t => M.side < 0 || t.yy === M.side).map(t => t.i), rnd), loc = D.T.map(() => '');
    all.forEach(i => { loc[i] = 'D'; }); const S = { map: id, seed, loc, deck: all, t: 0, pass: 0, gates: [] };
    MG.draw(S, 'A', M.hand); MG.draw(S, 'B', M.hand); return S;
  };
  MG.draw = (S, who, n) => { const got = []; while (n-- > 0 && S.deck.length) { const i = S.deck.pop(); S.loc[i] = who; got.push(i); } return got; };
  MG.hand = (loc, who) => { const o = []; loc.forEach((v, i) => { if (v === who) o.push(i); }); return o; };

  // ---------- 물이 드는가 ----------
  // 강 하나: on 놓인 자리들. ok 비었거나 이어서 셋 이상. need 물이 들려면 더 놓아야 하는 가장 적은 수
  MG.river = on => {
    if (!on.length) return { ok: true, need: 0 }; const a = Math.min(...on), b = Math.max(...on), span = Math.max(b - a + 1, MG.RULE.run);
    return { ok: b - a + 1 === on.length && on.length >= MG.RULE.run, need: span - on.length };
  };
  MG.check = (loc, id) => {
    const D = MG.D, M = MG.map(id);
    const rivers = D.at.map((ls, r) => { const on = ls.map((i, c) => loc[i] === 'R' ? c : -1).filter(c => c >= 0); return Object.assign({ r, on }, MG.river(on)); });
    const ponds = [0, 1, 2, 3, 4].map(e => { const on = D.T.filter(t => t.e === e && loc[t.i] === 'P').map(t => t.i); return { e, on, ok: !on.length || on.length >= M.pond, need: on.length ? Math.max(0, M.pond - on.length) : 0 }; });
    return { rivers, ponds, ok: rivers.every(x => x.ok) && ponds.every(x => x.ok) };
  };

  // ---------- 가장 많이 놓는 길 ----------
  // 강마다 이어 놓을 구간을 하나 고르고, 남은 패를 못에 넣거나 손에 둔다. 못 다섯의 장수를 상태로 삼아 강을 하나씩 지나가며 가장 좋은 것만 남긴다
  const RUNS = [[0, 0]]; for (let a = 0; a < 5; a++) for (let b = a + 3; b <= 5; b++) RUNS.push([a, b]);
  // on[i] 이미 놓인 패, mine[i] 내 손의 패 → { n 놓는 수, to { 패: 'R' | 'P' } }. 놓인 패를 덜 옮기는 쪽을 고른다
  function solve(loc, who, id, gone) {
    const D = MG.D, M = MG.map(id), min = M.pond, base = min + 1, pw = [1, base, base * base, base ** 3, base ** 4], out = i => gone && gone.indexOf(i) >= 0;
    const on = i => (loc[i] === 'R' || loc[i] === 'P') && !out(i), mine = i => loc[i] === who && !out(i); let st = new Map([[0, { v: 0, n: 0, prev: null }]]);
    for (let r = 0; r < 12; r++) {
      const ls = D.at[r].filter(i => on(i) || mine(i)); if (!ls.length) continue; const nx = new Map();
      for (const [a, b] of RUNS) {
        const seg = D.at[r].slice(a, b); if (!seg.every(i => on(i) || mine(i))) continue;
        const rest = ls.filter(i => seg.indexOf(i) < 0), must = rest.filter(on), may = rest.filter(mine), n0 = seg.filter(mine).length, mv0 = seg.filter(i => loc[i] === 'P').length + must.filter(i => loc[i] === 'R').length;
        for (let m = 0; m < 1 << may.length; m++) {
          const put = must.concat(may.filter((_, k) => m >> k & 1)), n = n0 + put.length - must.length, v = n * 100 - mv0 * 3 + (b > a ? 1 : 0);
          for (const [s, x] of st) { let q = s; for (const i of put) { const k = D.T[i].e; if (Math.floor(q / pw[k]) % base < min) q += pw[k]; } const w = x.v + v, old = nx.get(q); if (!old || old.v < w) nx.set(q, { v: w, n: x.n + n, prev: x, seg, put }); }
        }
      }
      st = nx;
    }
    let best = null; for (const [s, x] of st) { let ok = true; for (let k = 0; k < 5; k++) { const d = Math.floor(s / pw[k]) % base; if (d && d < min) { ok = false; break; } } if (ok && (!best || x.v > best.v)) best = x; }
    if (!best) return null;
    const to = {}; for (let x = best; x && x.prev; x = x.prev) { x.seg.forEach(i => { to[i] = 'R'; }); x.put.forEach(i => { to[i] = 'P'; }); }
    return { n: best.n, v: best.v, to };
  }
  // 바뀌는 패만 추린다. 지도 안에서 옮기는 것이 먼저, 손에서 놓는 것이 나중
  const plan = (loc, who, x, rx) => {
    const T = MG.D.T, mv = Object.keys(x.to).map(Number).filter(i => loc[i] !== x.to[i]).map(i => ({ i, from: loc[i], to: x.to[i] }));
    const key = m => (m.from === who ? 1000 : 0) + (m.to === 'R' ? T[m.i].r * 10 + T[m.i].c : 200 + T[m.i].e * 20 + T[m.i].r); mv.sort((a, b) => key(a) - key(b));
    return { n: x.n + (rx ? rx.p.filter(i => loc[i] === who).length : 0), moves: mv, rx: rx || null };
  };
  // 놓을 수 있는 가장 좋은 길. gate 면 수문까지 따진다. 없으면 null
  MG.best = (loc, who, id, gate) => {
    const a = solve(loc, who, id); let b = a && a.n ? plan(loc, who, a) : null;
    if (gate && MG.map(id).gate) MG.D.rx.forEach(x => {
      if (!x.p.every(i => loc[i] === who || loc[i] === 'R' || loc[i] === 'P') || !x.p.some(i => loc[i] === who)) return;
      const y = solve(loc, who, id, x.p); if (!y) return; const p = plan(loc, who, y, x); if (!b || p.n + (b.rx ? 0 : MG.RULE.gate) > b.n) b = p;
    });
    return b;
  };
  // 지도의 패에 모두 물이 들게 옮기는 길(없으면 null). gone = 지도에서 빠질 패
  MG.fix = (loc, who, id, gone) => { const x = solve(loc, who, id, gone); return x ? plan(loc, who, x).moves : null; };
  // 놓인 패를 안 건드리고 제 손만으로 놓는 길(하수). miss = 묶음을 못 보고 지나칠 확률
  MG.plain = (loc, who, id, rnd, miss) => {
    const D = MG.D, M = MG.map(id), L = loc.slice(), to = {}; let n = 0; const put = (i, w) => { L[i] = w; to[i] = w; n++; }, blind = () => rnd && miss && rnd() < miss;
    const skip = {}; for (let more = true; more;) {
      more = false;
      for (let r = 0; r < 12; r++) {
        if (skip['r' + r]) continue; const ls = D.at[r], was = ls.map((i, c) => L[i] === 'R' ? c : -1).filter(c => c >= 0); let got = null;
        for (const [a, b] of RUNS) { if (b === a || was.some(c => c < a || c >= b)) continue; const seg = ls.slice(a, b), add = seg.filter(i => L[i] === who); if (!seg.every(i => L[i] === who || L[i] === 'R') || !add.length) continue; if (!got || add.length > got.length) got = add; }
        if (got) { if (blind()) { skip['r' + r] = 1; continue; } got.forEach(i => put(i, 'R')); more = true; }
      }
      for (let e = 0; e < 5; e++) {
        if (skip['p' + e]) continue; const add = D.T.filter(t => t.e === e && L[t.i] === who).map(t => t.i), there = D.T.filter(t => t.e === e && L[t.i] === 'P').length; if (!add.length || (!there && add.length < M.pond)) continue;
        if (blind()) { skip['p' + e] = 1; continue; } add.forEach(i => put(i, 'P')); more = true;
      }
    }
    return n ? plan(loc, who, { n, to }) : null;
  };
  // 상대가 이번 차례에 두는 길(없으면 null = 패를 뜬다). 같은 판 · 같은 차례면 늘 같다
  MG.think = (S, foe) => {
    const Z = MG.FOES[foe], rnd = MG.rng((S.seed ^ (S.t * 7919 + 131)) >>> 0), sees = rnd() < Z.see;
    return sees ? MG.best(S.loc, 'B', S.map, true) : MG.plain(S.loc, 'B', S.map, rnd, Z.miss);
  };

  // ---------- 차례 ----------
  // 길을 그대로 둔다. 수문이 있으면 상대가 뜬 패를 돌려준다
  MG.apply = (S, who, p) => { if (p.rx) MG.seal(S, who, p.rx); p.moves.forEach(m => { S.loc[m.i] = m.to; }); };
  MG.seal = (S, who, rx) => { rx.p.forEach(i => { S.loc[i] = 'G'; }); S.gates.push({ k: rx.k, who }); };
  // 네 패가 어느 처방인가. 앞의 둘은 보, 뒤의 둘은 사(짝 안의 차례는 상관없다)
  MG.formula = (bo, sa) => { const eq = (a, b) => a.length === 2 && b.length === 2 && a.every(i => b.indexOf(i) >= 0); return MG.D.rx.find(x => eq(x.p.slice(0, 2), bo) && eq(x.p.slice(2), sa)) || null; };
  // 끝났나: 다 놓은 쪽이 이긴다. 쌓인 패가 없고 둘 다 잇달아 못 놓으면 패가 적은 쪽이 이긴다
  MG.over = S => {
    const a = MG.hand(S.loc, 'A').length, b = MG.hand(S.loc, 'B').length; if (!a) return { win: 'A', why: 'out' }; if (!b) return { win: 'B', why: 'out' };
    return S.pass >= 2 ? { win: a < b ? 'A' : b < a ? 'B' : '', why: 'stuck' } : null;
  };
  // 눈에 보이는 묶음 하나를 따로 본다: 같은 경이면 강(R) · 같은 오행이면 못(P) · 한 장(1) · 섞였으면 X.
  // 판 전체의 셈(MG.check)은 못을 오행마다 더하므로 같은 오행이 두 장씩 두 묶음이어도 넉 장으로 친다. 바닥의 묶음은 이것으로 하나씩 본다: ok · need 모자란 장수 · gap 가운데가 끊김
  MG.kind = t => { const T = MG.D.T; return t.length < 2 ? (t.length ? '1' : '') : t.every(i => T[i].r === T[t[0]].r) ? 'R' : t.every(i => T[i].e === T[t[0]].e) ? 'P' : 'X'; };
  MG.group = (t, id) => {
    const T = MG.D.T, k = MG.kind(t), pond = MG.map(id).pond;
    if (k === 'R') { const cs = t.map(i => T[i].c), v = MG.river(cs); return { k, ok: v.ok, need: v.need, gap: Math.max(...cs) - Math.min(...cs) + 1 !== cs.length }; }
    if (k === 'P') return { k, ok: t.length >= pond, need: Math.max(0, pond - t.length), gap: false };
    return { k, ok: false, need: Math.max(0, MG.RULE.run - t.length), gap: false };
  };
  // ---------- 정해 둔 장면 ----------
  // 연습 1: 열두 강 1127109번. 내가 폐경 넉 장(少商 魚際 太淵 經渠)을 냈고 상대가 한 장 떴다. 손에는 金이 석 장뿐이라 그대로는 낼 것이 없다: 강 끝의 經渠를 빼 오면 金 넉 장이 된다
  // 연습 2: 상대가 金 다섯 장(經渠 商丘 關衝 商陽 中封)을 놓았다. 손의 太淵 · 尺澤은 폐경의 兪 · 合이라 가운데 經이 빈다: 못에서 經渠를 꺼내 오면 강이 이어진다
  MG.SCENES = [null, { seed: 1127109 }, { seed: 20261227, pond: ['經渠', '商丘', '關衝', '商陽', '中封'], hand: ['太淵', '尺澤', '少府', '大陵', '陰谷', '陽輔', '後谿'], foe: 9 }];
  MG.scene = n => {
    const D = MG.D, Z = MG.SCENES[n]; if (!Z) return null; const S = MG.deal('dul', Z.seed);
    if (n === 1) { MG.apply(S, 'A', MG.plain(S.loc, 'A', 'dul')); S.t++; MG.draw(S, 'B', 1); S.t++; return S; }
    const by = h => D.T.find(t => t.han === h).i, fix = {}; Z.pond.forEach(h => { fix[by(h)] = 'P'; }); Z.hand.forEach(h => { fix[by(h)] = 'A'; });
    S.loc = D.T.map(t => fix[t.i] || 'D'); S.deck = S.deck.concat(MG.hand(MG.deal('dul', Z.seed).loc, 'A'), MG.hand(MG.deal('dul', Z.seed).loc, 'B')).filter(i => !fix[i]).sort((a, b) => a - b);
    S.deck = mix(S.deck, MG.rng(Z.seed)); MG.draw(S, 'B', Z.foe); S.t = 4; return S;
  };
  // 도전판: 둘 다 제 손만으로 두다가(실수 없이), 내 차례에 「놓인 패를 안 건드리면 낼 것이 없고, 다시 짜면 둘 이상 낼 수 있는」 때가 오면 거기서 멈춘다. 같은 씨면 늘 같은 판
  MG.puzzle = (seed, tries) => {
    for (let k = 0; k < (tries || 60); k++) {
      const s = (seed + k * 7919) >>> 0, S = MG.deal('dul', s);
      for (let t = 0; t < 60 && !MG.over(S); t++) {
        const who = t % 2 ? 'B' : 'A', p = MG.plain(S.loc, who, 'dul');
        if (!p && who === 'A') { const b = MG.best(S.loc, 'A', 'dul', false); if (b && b.n >= 2) { S.seed = s; return { S, n: b.n, moves: b.moves }; } }
        S.t++; if (p) { MG.apply(S, who, p); S.pass = 0; } else { S.pass = MG.draw(S, who, 1).length ? 0 : S.pass + 1; }
      }
    }
    return null;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
if (typeof module !== 'undefined') module.exports = globalThis.MG;
