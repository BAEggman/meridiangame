/* 살아 있는 활자 — 규칙(HW). 화면을 모르는 순수한 셈이라 검사(test/core.test.cjs)와 풀이 찾기(test/solve.cjs)가 그대로 부른다.
   판은 활자를 심는 나무 틀이다. 나(氣)는 활자를 밀어 문장을 맞춘다. 교재에 있는 문장만 빛나고, 빛나는 동안 몸이 그 문장대로 움직인다.

   판 한 칸(map 의 낱말 하나): . 빈칸 · # 막대(못 지나감) · @ 나 · O 어혈 덩이(養이 있어야 밀린다) · ~ 고인 물(行津이 있으면 빠진다) · G 氣海(내가 닿을 곳)
     한자 = 밀 수 있는 나무 활자 · 한자* = 박힌 쇠 활자(안 밀린다)
   관(tubes): { k:'血'|'津'|'精', at:[x,y], go:'RRD…', pot:참이면 첫 칸이 솥, tear:[터진 칸], drop:[처음 방울], end:'心'|'膀胱'|'' , into:[관, 칸], need:n, stock:n }
     at 에서 go 를 따라간 칸들이 관이다. pot 이면 첫 칸이 솥, end 가 있으면 끝 칸이 그 장부. into 면 끝 칸이 다른 관의 그 칸에 맞닿는다(同源이라야 넘어간다).

   한 걸음의 차례: 내가 움직인다(막히면 아무 일도 없다: 氣滯則血瘀) → 문장을 다시 읽는다 → 관의 방울이 한 칸씩 간다(行) → 솥이 방울을 낸다(生). */
(function (root) {
  'use strict';
  const HW = root.HW = {};
  const DX = { L: -1, R: 1, U: 0, D: 0 }, DY = { L: 0, R: 0, U: -1, D: 1 };
  HW.DX = DX; HW.DY = DY;

  // ---------- 교재의 문장 ----------
  // f 가 그 문장이 하는 일. 生血 行血 攝血 / 生津 行津 攝津 / 載血(피를 탄다) 載津 / 養 / 化(津→血) 逆(血→津) 精(精→血) / 앞에 不 이 붙으면 그 일을 막는다
  const S = HW.SENT = {
    '氣爲我': { f: ['我氣'] }, '血爲我': { f: ['我血'] },
    '氣能生血': { f: ['生血'] }, '氣能行血': { f: ['行血'] }, '氣能攝血': { f: ['攝血'] },
    '氣爲血之帥': { f: ['生血', '行血', '攝血'] },
    '氣行則血行': { f: ['行血'] }, '氣滯則血瘀': { f: ['不行血'], ill: true }, '氣不攝血': { f: ['不攝血'], ill: true },
    '血能養氣': { f: ['養'] }, '血能載氣': { f: ['載血'] }, '血爲氣之母': { f: ['養', '載血'] }, '血爲氣之宅': { f: ['載血'] },
    '氣能生津': { f: ['生津'] }, '氣能行津': { f: ['行津'] }, '氣能攝津': { f: ['攝津'] }, '津能載氣': { f: ['載津'] },
    '水停則氣阻': { f: ['不行津'], ill: true },
    '津血同源': { f: ['化', '逆'] }, '津可化爲血': { f: ['化'] }, '血可化爲津': { f: ['逆'] },
    '精血同源': { f: ['精'] }, '乙癸同源': { f: ['精'] }, '肝腎同源': { f: ['精'] }, '汗血同源': { f: [] },
    '氣隨血脫': { f: [], ill: true }, '氣隨津脫': { f: [], ill: true },
  };
  const LEN = [...new Set(Object.keys(S).map(s => s.length))].sort();
  // 꼴은 문장인데 교재에 없는 것(빛나지 않는다. 화면이 까닭을 말해 준다)
  const FORM = [/^[氣血津精]能[生行攝養載][氣血津精]$/, /^[氣血津精]爲[氣血津精]之[帥母宅主]$/, /^[氣血津]不[生行攝養載][氣血津]$/, /^[氣血]行則[氣血]行$/, /^[氣血]滯則[氣血]瘀$/, /^[津血精汗乙癸肝腎]{2}同源$/, /^[氣血津精]可化爲[氣血津精]$/, /^[氣血津]隨[氣血津]脫$/, /^水停則[血津]阻$/];
  HW.isForm = s => FORM.some(r => r.test(s));

  // ---------- 판 읽기 ----------
  HW.parse = L => {
    if (L.W) return L;
    const rows = L.map.map(r => r.trim().split(/\s+/)), W = rows[0].length, H = rows.length, P = Object.assign({}, L, { W, H, wall: new Uint8Array(W * H), sea: -1, w: [], fix: [], t0: [], o0: [], p0: [], me0: -1, tube: new Int16Array(W * H).fill(-1), tubes: [], solid: new Uint8Array(W * H) });
    rows.forEach((r, y) => {
      if (r.length !== W) throw new Error(`${L.id}: ${y} 째 줄이 ${r.length}칸(폭은 ${W})`);
      r.forEach((c, x) => {
        const i = y * W + x;
        if (c === '.' || c === '=') return;
        if (c === '#') { P.wall[i] = 1; return; }
        if (c === '@') { P.me0 = i; return; }
        if (c === 'O') { P.o0.push(i); return; }
        if (c === '~') { P.p0.push(i); return; }
        if (c === 'G') { P.sea = i; return; }
        if (!/^[\u3400-\u9fff]\*?$/.test(c)) throw new Error(`${L.id}: 모르는 칸 ${c}`);
        P.w.push(c[0]); P.fix.push(c.length > 1); P.t0.push(i);
      });
    });
    (L.tubes || []).forEach((q, k) => {
      const cs = [q.at[1] * W + q.at[0]]; let x = q.at[0], y = q.at[1];
      for (const d of q.go) { x += DX[d]; y += DY[d]; if (x < 0 || y < 0 || x >= W || y >= H) throw new Error(`${L.id}: 관 ${k} 이 판 밖으로 나감`); cs.push(y * W + x); }
      const T = { k: q.k, pot: -1, end: -1, organ: q.end || '', need: q.need || 0, stock: q.stock === undefined ? 99 : q.stock, tear: [], drop: [], into: q.into || null, cells: cs, go: q.go, from: 0 };
      if (q.pot) { T.pot = cs[0]; T.cells = cs.slice(1); T.from = 1; }
      if (q.end) { T.end = T.cells[T.cells.length - 1]; T.cells = T.cells.slice(0, -1); }
      T.tear = T.cells.map((c, i) => (q.tear || []).indexOf(i) >= 0); T.d0 = T.cells.map((c, i) => (q.drop || []).indexOf(i) >= 0 ? 1 : 0);
      T.cells.forEach((c, i) => { if (P.wall[c] || P.tube[c] >= 0) throw new Error(`${L.id}: 관 ${k} 의 ${i} 째 칸이 겹침`); P.tube[c] = k * 100 + i; });
      [T.pot, T.end].forEach(c => { if (c >= 0) { if (P.wall[c]) throw new Error(`${L.id}: 관 ${k} 의 솥이나 장부가 막대와 겹침`); P.solid[c] = 1; } });
      P.tubes.push(T);
    });
    const used = P.t0.concat(P.o0, P.p0, P.me0 >= 0 ? [P.me0] : []);
    if (new Set(used).size !== used.length) throw new Error(L.id + ': 한 칸에 둘');
    used.forEach(c => { if (P.tube[c] >= 0 || P.solid[c]) throw new Error(`${L.id}: 관 위에 물건(${c % W},${Math.floor(c / W)})`); });
    return P;
  };
  HW.start = L => ({ me: L.me0, t: L.t0.slice(), o: L.o0.slice(), p: L.p0.slice(), d: L.tubes.map(T => T.d0.slice()), left: L.tubes.map(T => T.pot >= 0 ? T.stock : 0), got: L.tubes.map(() => 0), lost: 0, gone: '', n: 0 });

  // ---------- 문장 읽기 ----------
  // 가로 · 세로로 잇닿은 활자를 읽는다. on 빛나는 문장, bad 꼴만 문장인 것. E 는 지금 서 있는 일들
  HW.read = (L, t) => {
    const at = new Map(); t.forEach((c, i) => at.set(c, i));
    const on = [], bad = [];
    for (const [step, side] of [[1, 'h'], [L.W, 'v']]) for (const [c, i] of at) {
      const x = c % L.W;
      let s = '', cells = [], ids = [];
      for (let k = 0; k < 5; k++) {
        const q = c + step * k; if (step === 1 && x + k >= L.W) break;
        const j = at.get(q); if (j === undefined) break;
        s += L.w[j]; cells.push(q); ids.push(j);
        if (s.length < 3) continue;
        if (S[s]) on.push({ s, side, cells: cells.slice(), ids: ids.slice() }); else if (HW.isForm(s)) bad.push({ s, side, cells: cells.slice(), ids: ids.slice() });
      }
    }
    const key = r => r.cells[0] * 2 + (r.side === 'v' ? 1 : 0); on.sort((a, b) => key(a) - key(b)); bad.sort((a, b) => key(a) - key(b));
    return { on, bad, E: HW.effect(on.map(r => r.s)) };
  };
  HW.effect = (list, ban) => {
    const E = {}; list.forEach(s => { if (!ban || ban.indexOf(s) < 0) S[s].f.forEach(f => { E[f] = 1; }); });
    ['行血', '攝血', '生血', '行津', '攝津', '生津'].forEach(f => { if (E['不' + f]) E[f] = 0; });
    return E;
  };

  // ---------- 한 걸음 ----------
  // 움직였으면 { S 새 상태, ev 일어난 일 }, 막혔으면 null. E 는 지금 서 있는 일(없으면 다시 읽는다). reread(t) 는 활자를 민 뒤 다시 읽는 함수(풀이 찾기는 외워 둔 것을 쓴다)
  const nxt = (L, c, d) => { const x = c % L.W + DX[d], y = Math.floor(c / L.W) + DY[d]; return x < 0 || y < 0 || x >= L.W || y >= L.H ? -1 : y * L.W + x; };
  HW.next = nxt;
  const RIDE = { '血': '載血', '津': '載津' }, FLOW = { '血': '行血', '津': '行津', '精': '行血' }, HOLD = { '血': '攝血', '津': '攝津', '精': '攝血' }, MAKE = { '血': '生血', '津': '生津', '精': '生血' }, TURN = { '津': '化', '血': '逆', '精': '精' };
  HW.step = (L, s, d, E, reread) => {
    E = E || HW.read(L, s.t).E; reread = reread || (t => HW.read(L, t).E);
    if (s.gone) return null;
    const S2 = { me: s.me, t: s.t, o: s.o, p: s.p, d: s.d, left: s.left, got: s.got, lost: s.lost, gone: '', n: s.n + 1 }, ev = { d, push: [], clot: [], flow: [], leak: [], got: [], made: [], into: [], dry: [], log: [], ride: false };
    let own = -1;                                          // 이번에 내가 탄 채로 떠내려갈 방울의 자리(관 * 100 + 칸)
    if (E['我血']) {                                       // 내가 피다: 관 속의 피가 모두 내 말을 듣는다
      let any = false; const D2 = s.d.map(a => a.slice()), got = s.got.slice();
      L.tubes.forEach((T, k) => {
        if (T.k !== '血') return;
        const n = T.cells.length, dirTo = i => i + 1 < n ? nxt(L, T.cells[i], d) === T.cells[i + 1] : T.end >= 0 && nxt(L, T.cells[i], d) === T.end, dirBack = i => i > 0 && nxt(L, T.cells[i], d) === T.cells[i - 1];
        const moved = new Set();
        for (let i = n - 1; i >= 0; i--) if (D2[k][i] && !moved.has(i) && dirTo(i)) {
          if (i === n - 1) { D2[k][i] = 0; got[k]++; ev.got.push([k, i]); ev.log.push(['got', k, i]); any = true; } else if (!D2[k][i + 1]) { D2[k][i] = 0; D2[k][i + 1] = 1; moved.add(i + 1); ev.flow.push([k, i, i + 1]); ev.log.push(['flow', k, i, k, i + 1]); any = true; }
        }
        for (let i = 1; i < n; i++) if (D2[k][i] && !moved.has(i) && dirBack(i) && !D2[k][i - 1]) { D2[k][i] = 0; D2[k][i - 1] = 1; moved.add(i - 1); ev.flow.push([k, i, i - 1]); ev.log.push(['flow', k, i, k, i - 1]); any = true; }
      });
      if (!any) return null;
      S2.d = D2; S2.got = got;
      leak(L, S2, E, ev);
      ev.win = HW.won(L, S2); return { S: S2, ev, E };
    }
    if (!E['我氣']) return null;                           // 내가 누구인지 적힌 문장이 없으면 아무도 안 움직인다
    const on = L.tube[s.me], k0 = on >= 0 ? Math.floor(on / 100) : -1, i0 = on >= 0 ? on % 100 : -1, to = nxt(L, s.me, d);
    const T0 = k0 >= 0 ? L.tubes[k0] : null, riding = T0 && s.d[k0][i0] && E[RIDE[T0.k]];
    if (riding && E[FLOW[T0.k]] && to >= 0 && to === T0.cells[i0 + 1] && !s.d[k0][i0 + 1]) ev.ride = true;      // 흐르는 쪽으로 가면 탄 채로 떠내려간다
    else {
      if (to < 0 || L.wall[to] || L.solid[to] || s.p.indexOf(to) >= 0) return null;
      const q = L.tube[to];
      if (q >= 0) { const k = Math.floor(q / 100); if (!s.d[k][q % 100] || !E[RIDE[L.tubes[k].k]]) return null; }
      // 앞에 놓인 활자 · 어혈을 한 줄로 민다
      const line = []; let c = to;
      for (;;) {
        const ti = s.t.indexOf(c), oi = s.o.indexOf(c);
        if (ti < 0 && oi < 0) break;
        if (ti >= 0 ? L.fix[ti] : !E['養']) return null;
        line.push(ti >= 0 ? ['t', ti] : ['o', oi]);
        c = nxt(L, c, d);
        if (c < 0 || L.wall[c] || L.solid[c] || L.tube[c] >= 0 || s.p.indexOf(c) >= 0 || c === L.sea) return null;
      }
      if (line.length) {
        S2.t = s.t.slice(); S2.o = s.o.slice();
        line.forEach(([a, i]) => { S2[a][i] = nxt(L, S2[a][i], d); ev[a === 't' ? 'push' : 'clot'].push(i); });
      }
      S2.me = to;
    }
    const E2 = ev.push.length ? reread(S2.t) : E;
    // 고인 물은 行津이 있으면 한 걸음에 한 칸씩 마른다(앞엣것부터)
    if (S2.p.length && E2['行津']) { S2.p = S2.p.slice(1); ev.dry.push(s.p[0]); }
    // 관이 흐른다: 끝 칸부터 한 칸씩
    S2.d = s.d.map(a => a.slice()); S2.got = s.got.slice(); S2.left = s.left.slice();
    const my = L.tube[S2.me]; own = my >= 0 && S2.d[Math.floor(my / 100)][my % 100] && E2[RIDE[L.tubes[Math.floor(my / 100)].k]] ? my : -1;
    L.tubes.forEach((T, k) => {
      if (!E2[FLOW[T.k]]) return;
      const a = S2.d[k], n = T.cells.length;
      for (let i = n - 1; i >= 0; i--) {
        if (!a[i]) continue;
        const mine = own === k * 100 + i;
        if (i === n - 1) {
          if (mine) continue;                              // 내가 타고 있으면 장부로 안 들어간다. 내리면 들어간다
          if (T.end >= 0) { a[i] = 0; S2.got[k]++; ev.got.push([k, i]); ev.log.push(['got', k, i]); }
          else if (T.into && E2[TURN[T.k]] && !S2.d[T.into[0]][T.into[1]]) { a[i] = 0; S2.d[T.into[0]][T.into[1]] = 1; ev.into.push([k, i, T.into[0], T.into[1]]); ev.log.push(['into', k, i, T.into[0], T.into[1]]); }
        } else if (!a[i + 1]) { a[i] = 0; a[i + 1] = 1; ev.flow.push([k, i, i + 1]); ev.log.push(['flow', k, i, k, i + 1]); if (mine) { S2.me = T.cells[i + 1]; own = k * 100 + i + 1; ev.ride = true; } }
      }
    });
    leak(L, S2, E2, ev, own);
    L.tubes.forEach((T, k) => { if (T.pot >= 0 && E2[MAKE[T.k]] && S2.left[k] > 0 && !S2.d[k][0]) { S2.d[k][0] = 1; if (T.stock < 99) S2.left[k]--; ev.made.push([k, 0]); ev.log.push(['made', k, 0]); } });
    if (ev.ride && S2.me === s.me && !ev.flow.length) return null;
    ev.win = HW.won(L, S2);
    return { S: S2, ev, E: E2 };
  };
  // 터진 칸에 선 방울은 붙들지 못하면 샌다. 내가 타고 있었으면 함께 나간다(氣隨血脫)
  function leak(L, s, E, ev, own) {
    L.tubes.forEach((T, k) => { if (E[HOLD[T.k]]) return; T.tear.forEach((x, i) => { if (x && s.d[k][i]) { s.d[k][i] = 0; s.lost++; ev.leak.push([k, i]); ev.log.push(['leak', k, i]); if (own === k * 100 + i) { s.gone = T.k; ev.gone = T.k; } } }); });
  }
  HW.won = (L, s) => !s.gone && L.tubes.every((T, k) => s.got[k] >= T.need) && (L.sea < 0 || s.me === L.sea);

  // ---------- 풀이 찾기 ----------
  // 너비 우선. ban = 하는 일을 꺼 둘 문장들. 돌려주는 것 { path 걸음(없으면 null), seen 본 상태 수, full 다 뒤졌나 }
  HW.solve = (L, o = {}) => {
    const max = o.max || 2e6, ban = o.ban || null, memo = new Map(), first = o.from || HW.start(L);
    const eff = t => { const k = String.fromCharCode.apply(null, t); let e = memo.get(k); if (!e) { e = HW.effect(HW.read(L, t).on.map(r => r.s), ban); memo.set(k, e); } return e; };
    // 같은 글자의 활자는 서로 바꿔 놓아도 같은 판이다
    const groups = {}; L.w.forEach((w, i) => { (groups[w + (L.fix[i] ? '*' : '')] = groups[w + (L.fix[i] ? '*' : '')] || []).push(i); }); const gs = Object.values(groups).filter(g => !L.fix[g[0]]);
    const need = L.tubes.map(T => T.need);
    const key = s => { let k = String.fromCharCode(s.me + 1); for (const g of gs) { if (g.length === 1) k += String.fromCharCode(s.t[g[0]]); else k += String.fromCharCode.apply(null, g.map(i => s.t[i]).sort((a, b) => a - b)); } if (s.o.length) k += String.fromCharCode.apply(null, s.o.slice().sort((a, b) => a - b)); k += String.fromCharCode(s.p.length); s.d.forEach((a, i) => { let b = 0; for (let j = 0; j < a.length; j++) b |= a[j] << (j % 15), j % 15 === 14 && (k += String.fromCharCode(b), b = 0); k += String.fromCharCode(b, Math.min(s.got[i], need[i]), Math.min(s.left[i], 98)); }); return k; };
    // 남은 방울로는 모자라게 된 자리는 더 뒤지지 않는다(솥이 있거나 다른 관에서 넘어올 수 있으면 셈에 넣는다)
    const lack = s => { const can = L.tubes.map((T, k) => s.d[k].reduce((a, b) => a + b, 0) + s.left[k]); L.tubes.forEach((T, k) => { if (T.into) can[T.into[0]] += can[k]; }); return L.tubes.some((T, k) => T.need && s.got[k] + can[k] < T.need); };
    const seen = new Map(), k0 = key(first); seen.set(k0, null); let cur = [[first, k0]], depth = 0;
    const back = k => { let r = ''; for (;;) { const p = seen.get(k); if (!p) return r; r = p[1] + r; k = p[0]; } };
    if (HW.won(L, first)) return { path: '', seen: 1, full: false };
    while (cur.length) {
      const next = [];
      for (const [s, k] of cur) {
        const E = eff(s.t);
        for (const d of 'LRUD') {
          const r = HW.step(L, s, d, E, eff); if (!r || r.S.gone) continue;
          const k2 = key(r.S); if (seen.has(k2)) continue;
          seen.set(k2, [k, d]);
          if (r.ev.win) return { path: back(k2), seen: seen.size, full: false };
          if (lack(r.S)) continue;
          next.push([r.S, k2]);
        }
      }
      depth++;
      if (seen.size > max) return { path: null, seen: seen.size, full: false, depth };
      cur = next;
    }
    return { path: null, seen: seen.size, full: true, depth };
  };
  // 걸음 줄을 따라가며 켜진 문장들을 모은다
  HW.play = (L, path, s) => {
    s = s || HW.start(L); const lit = [], states = [s]; let R = HW.read(L, s.t); R.on.forEach(r => { if (lit.indexOf(r.s) < 0) lit.push(r.s); });
    const bad = R.bad.map(r => r.s);
    for (const d of path) { const r = HW.step(L, s, d); if (!r) return { ok: false, at: states.length - 1, s, lit, bad, states }; s = r.S; states.push(s); if (r.ev.push.length) { R = HW.read(L, s.t); R.on.forEach(q => { if (lit.indexOf(q.s) < 0) lit.push(q.s); }); R.bad.forEach(q => { if (bad.indexOf(q.s) < 0) bad.push(q.s); }); } }
    return { ok: true, win: HW.won(L, s), s, lit, bad, states };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
