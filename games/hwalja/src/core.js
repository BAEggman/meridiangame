/* 살아 있는 활자 — 규칙(HW). 화면을 모르는 순수한 셈이라 검사(test/core.test.cjs)와 풀이 찾기(test/solve.cjs)가 그대로 부른다.
   판은 활자를 심는 나무 틀이다. 나(氣)는 활자를 밀어 문장을 맞춘다. 교재에 있는 문장만 빛나고, 빛나는 동안 몸이 그 문장대로 움직인다.

   판 한 칸(map 의 낱말 하나): . 빈칸 · # 막대(못 지나감) · @ 나 · O 어혈 덩이(養이 있어야 밀린다) · ~ 고인 물(行津이 있으면 빠진다) · G 氣海(내가 닿을 곳)
     한자 = 밀 수 있는 나무 활자 · 한자* = 박힌 쇠 활자(안 밀린다) · 한자? = 아직 안 찍힌 활자(그 글자가 들어가는 문장이 갖춰지면 그 자리에 찍혀 나온다)
     ⇒ 도 활자다(병 이름과 치법을 잇는 표의 화살표). 세로로 선 문장에서는 ⇓ 로 적는다(같은 글자이고 화면에서만 아래를 본다)
     영문 대문자(O · G 말고) = 문. 판의 door 에 { need:'일' } 이면 그 일이 서 있을 때만, { shut:'일' } 이면 그 일이 서 있지 않을 때만 지나간다. 활자는 문 칸에 못 들어간다
     영문 소문자 = 방. 판의 room 에 { w:'魂', han:'肝' }. 방마다 제 활자가 들어가 있어야 풀린다
   관(tubes): { k:'血'|'津'|'精'|…, at:[x,y], go:'RRD…', pot:참이면 첫 칸이 솥, tear:[터진 칸], drop:[처음 방울], end:'心'|'膀胱'|… , into:[관, 칸], need:n, stock:n,
                f:{ flow, hold, make, turn, ride } 그 관을 움직이는 일의 이름('*' 는 늘, '' 는 없음. 血 · 津 · 精 은 안 적어도 된다), lock:{ 칸:'일' } 그 일이 서야 방울이 그 칸에 든다(칸 수와 같은 번호는 끝의 장부),
                src:'솥 자리에 적을 이름', look:'vent'(바깥에서 들어오는 어귀) | 'organ'(장부) 솥 자리의 그림, marks:[{ i:칸, han:'거기 적을 이름' }],
                ring:참이면 끝 칸이 첫 칸에 맞닿은 고리(솥도 장부도 없다. 방울이 끝없이 돈다. lock 의 0 은 끝에서 첫 칸으로 넘어가는 이음매),
                bare:참이면 대롱 없이 길만 있다(脈 밖을 도는 衛氣. 그림만 다르다) }
     at 에서 go 를 따라간 칸들이 관이다. pot 이면 첫 칸이 솥, end 가 있으면 끝 칸이 그 장부. into 면 끝 칸이 다른 관의 그 칸에 맞닿는다(同源이라야 넘어간다).
   판에 더 적을 수 있는 것: auto:[늘 서 있는 일] · goal:[풀릴 때 서 있어야 하는 일] · run:'津'(묽은 활자: 한번 밀리면 막힐 때까지 흘러간다) · dry:'일'(고인 물을 빼는 일. 안 적으면 行津)
   일의 이름 가운데 규칙이 직접 아는 것: 我氣 我血 · 養 · 行津(고인 물) · 浮(아래로 못 감) 沈(위로 못 감) · 滑(미끄러진다: 한번 가면 막힐 때까지 간다). 나머지는 판의 문 · 관이 이름으로 가리킨다.
   self:'氣' 를 적은 판에는 그 글자의 활자가 없다. 내가 선 자리가 그 글자로 읽힌다(빈자리에 내가 서면 문장이 서고, 떠나면 꺼진다).

   한 걸음의 차례: 내가 움직인다(막히면 아무 일도 없다: 氣滯則血瘀) → 문장을 다시 읽는다(안 찍힌 활자가 찍혀 나온다) → 관의 방울이 한 칸씩 간다(行) → 솥이 방울을 낸다(生). */
(function (root) {
  'use strict';
  const HW = root.HW = {};
  const DX = { L: -1, R: 1, U: 0, D: 0 }, DY = { L: 0, R: 0, U: -1, D: 1 };
  HW.DX = DX; HW.DY = DY;
  let NEAR = null, MAXL = 0;                             // 아래 near 가 쓰는 찾아보기. 문장이 더해지면 다시 만든다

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
  // ---------- 넓힌 부분의 문장 ----------
  // 문장은 판과 함께 levels2.js … 에 적혀 있다(HW.add). p 가 부분: c 氣 · d 元宗營衛 · e 血 · f 津液 · g 精 · h 神. 하는 일의 이름은 그 판의 문 · 관 · 밸브가 가리킨다. 둘째 칸이 1 이면 병이 된 문장
  HW.add = (p, o) => { Object.keys(o).forEach(s => { const a = [].concat(o[s]); S[s] = { f: a[0] ? a[0].split(' ') : [], p }; if (a[1]) S[s].ill = true; }); NEAR = null; };
  // 꼴은 문장인데 교재에 없는 것(빛나지 않는다. 화면이 까닭을 말해 준다)
  const FORM = [/^[氣血津精]能[生行攝養載][氣血津精]$/, /^[氣血津精]爲[氣血津精]之[帥母宅主]$/, /^[氣血津]不[生行攝養載][氣血津]$/, /^[氣血]行則[氣血]行$/, /^[氣血]滯則[氣血]瘀$/, /^[津血精汗乙癸肝腎]{2}同源$/, /^[氣血津精]可化爲[氣血津精]$/, /^[氣血津]隨[氣血津]脫$/, /^水停則[血津]阻$/];
  HW.isForm = s => FORM.some(r => r.test(s));
  HW.form = r => { FORM.push(r); };
  // 넓힌 부분의 문장과 한 글자만 다른 줄(그 글자를 바꿔 내는 것이 시험의 틀린 보기다). 돌려주는 것 { s 교재의 문장, i 다른 자리 }
  const index = () => { NEAR = new Map(); MAXL = 0; Object.keys(S).forEach(s => { const a = Array.from(s); MAXL = Math.max(MAXL, a.length); if (!S[s].p) return; a.forEach((c, i) => { const k = a.slice(0, i).join('') + '\u0001' + a.slice(i + 1).join(''); if (!NEAR.has(k)) NEAR.set(k, []); NEAR.get(k).push(s); }); }); };
  HW.near = s => { if (!NEAR) index(); if (S[s]) return null; const a = Array.from(s); for (let i = 0; i < a.length; i++) { const m = NEAR.get(a.slice(0, i).join('') + '\u0001' + a.slice(i + 1).join('')); if (m) return { s: m[0], i, all: m }; } return null; };
  HW.maxLen = () => { if (!NEAR) index(); return MAXL; };

  // ---------- 판 읽기 ----------
  // 관을 움직이는 일의 이름. 血 · 津 · 精 은 처음 열여섯 판 그대로이고, 그 밖의 관은 적지 않으면 늘 흐르고 안 샌다
  const KIND = { '血': { flow: '行血', hold: '攝血', make: '生血', turn: '逆', ride: '載血' }, '津': { flow: '行津', hold: '攝津', make: '生津', turn: '化', ride: '載津' }, '精': { flow: '行血', hold: '攝血', make: '生血', turn: '精', ride: '' } }, FREE = { flow: '*', hold: '*', make: '*', turn: '', ride: '' };
  const lit = (E, f) => f === '*' || !!(f && E[f]);
  HW.lit = lit;
  HW.parse = L => {
    if (L.W) return L;
    const rows = L.map.map(r => r.trim().split(/\s+/)), W = rows[0].length, H = rows.length, P = Object.assign({}, L, { W, H, wall: new Uint8Array(W * H), sea: -1, w: [], fix: [], t0: [], o0: [], p0: [], me0: -1, tube: new Int16Array(W * H).fill(-1), tubes: [], solid: new Uint8Array(W * H), gate: new Int8Array(W * H).fill(-1), gates: [], homes: [], molds: 0, dn: [], nw: !/^[ab]\d$/.test(L.id) });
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
        if (/^[A-Z]$/.test(c)) { const g = (L.door || {})[c]; if (!g || !(g.need || g.shut)) throw new Error(`${L.id}: 문 ${c} 가 무엇으로 열리는지 없음`); P.gate[i] = P.gates.length; P.gates.push(Object.assign({ c: i, id: c }, g)); return; }
        if (/^[a-z]$/.test(c)) { const h = (L.room || {})[c]; if (!h || !h.w) throw new Error(`${L.id}: 방 ${c} 에 들일 글자가 없음`); P.homes.push(Object.assign({ c: i, id: c }, h)); return; }
        if (!/^[\u3400-\u9fff⇒⇓][*?]?$/.test(c)) throw new Error(`${L.id}: 모르는 칸 ${c}`);
        P.w.push(c[0] === '⇓' ? '⇒' : c[0]); P.dn.push(c[0] === '⇓'); P.fix.push(c[1] === '*'); P.t0.push(c[1] === '?' ? -1 - i : i); if (c[1] === '?') P.molds++;
      });
    });
    (L.tubes || []).forEach((q, k) => {
      const cs = [q.at[1] * W + q.at[0]]; let x = q.at[0], y = q.at[1];
      for (const d of q.go) { x += DX[d]; y += DY[d]; if (x < 0 || y < 0 || x >= W || y >= H) throw new Error(`${L.id}: 관 ${k} 이 판 밖으로 나감`); cs.push(y * W + x); }
      const T = { k: q.k, pot: -1, end: -1, organ: q.end || '', need: q.need || 0, stock: q.stock === undefined ? 99 : q.stock, tear: [], drop: [], into: q.into || null, cells: cs, go: q.go, from: 0, F: Object.assign({}, KIND[q.k] || FREE, q.f || {}), lock: q.lock || {}, src: q.src || '', look: q.look || '', marks: q.marks || [], ring: !!q.ring, bare: !!q.bare };
      if (q.pot) { T.pot = cs[0]; T.cells = cs.slice(1); T.from = 1; }
      if (q.end) { T.end = T.cells[T.cells.length - 1]; T.cells = T.cells.slice(0, -1); }
      T.tear = T.cells.map((c, i) => (q.tear || []).indexOf(i) >= 0); T.d0 = T.cells.map((c, i) => (q.drop || []).indexOf(i) >= 0 ? 1 : 0);
      T.cells.forEach((c, i) => { if (P.wall[c] || P.tube[c] >= 0 || P.gate[c] >= 0) throw new Error(`${L.id}: 관 ${k} 의 ${i} 째 칸이 겹침`); P.tube[c] = k * 100 + i; });
      [T.pot, T.end].forEach(c => { if (c >= 0) { if (P.wall[c]) throw new Error(`${L.id}: 관 ${k} 의 솥이나 장부가 막대와 겹침`); P.solid[c] = 1; } });
      if (T.ring && (T.pot >= 0 || T.end >= 0 || T.into || T.cells.length < 4 || !'LRUD'.split('').some(d => nxt(P, T.cells[T.cells.length - 1], d) === T.cells[0]))) throw new Error(`${L.id}: 관 ${k} 은 고리가 아님(끝 칸이 첫 칸에 맞닿아야 하고 솥 · 장부가 없어야 한다)`);
      Object.keys(T.lock).forEach(i => { if (T.ring ? !(+i >= 0 && +i < T.cells.length) : !(+i > 0 && +i <= T.cells.length) || (+i === T.cells.length && T.end < 0)) throw new Error(`${L.id}: 관 ${k} 의 밸브 ${i} 가 관 밖`); });
      P.tubes.push(T);
    });
    const used = P.t0.map(c => c < 0 ? -1 - c : c).concat(P.o0, P.p0, P.me0 >= 0 ? [P.me0] : []);
    if (new Set(used).size !== used.length) throw new Error(L.id + ': 한 칸에 둘');
    used.concat(P.homes.map(h => h.c)).forEach(c => { if (P.tube[c] >= 0 || P.solid[c]) throw new Error(`${L.id}: 관 위에 물건(${c % W},${Math.floor(c / W)})`); });
    // 내가 곧 글자(self:'氣'): 판에 그 글자가 없고, 내가 선 자리가 그 글자로 읽힌다. 활자 목록의 맨 끝에 보이지 않는 활자로 두고 걸음마다 내 자리에 맞춘다
    P.selfI = -1; if (L.self) { if (P.me0 < 0 || !/^[\u3400-\u9fff]$/.test(L.self)) throw new Error(L.id + ': self 는 한 글자, 내가 판에 있어야 한다'); P.selfI = P.w.length; P.w.push(L.self); P.dn.push(false); P.fix.push(false); P.t0.push(P.me0); }
    return P;
  };
  HW.start = L => ({ me: L.me0, t: L.t0.slice(), o: L.o0.slice(), p: L.p0.slice(), d: L.tubes.map(T => T.d0.slice()), left: L.tubes.map(T => T.pot >= 0 ? T.stock : 0), got: L.tubes.map(() => 0), lost: 0, gone: '', n: 0 });

  // ---------- 문장 읽기 ----------
  // 가로 · 세로로 잇닿은 활자를 읽는다. on 빛나는 문장, bad 꼴만 문장인 것. E 는 지금 서 있는 일들. 아직 안 찍힌 활자(자리가 음수)는 없는 것으로 친다
  const scan = (L, t, full) => {
    if (!NEAR) index();
    const at = new Map(); t.forEach((c, i) => { if (c >= 0) at.set(c, i); });
    const on = [], bad = [];
    for (const [step, side] of [[1, 'h'], [L.W, 'v']]) for (const [c] of at) {
      const x = c % L.W;
      let s = '', cells = [], ids = [], mov = false;
      for (let k = 0; k < MAXL; k++) {
        const q = c + step * k; if (step === 1 && x + k >= L.W) break;
        const j = at.get(q); if (j === undefined) break;
        s += L.w[j]; cells.push(q); ids.push(j); if (!L.fix[j] && j !== L.selfI) mov = true;
        if (k < 2) continue;
        if (S[s]) on.push({ s, side, cells: cells.slice(), ids: ids.slice() });
        else if (!full) continue;
        else if (HW.isForm(s)) bad.push({ s, side, cells: cells.slice(), ids: ids.slice() });
        else if (L.nw && mov) { const m = HW.near(s); if (m) bad.push({ s, side, cells: cells.slice(), ids: ids.slice(), near: m.s }); }      // 내가 놓은 활자가 든 줄만 따진다(쇠 활자끼리 이룬 줄은 판의 바탕이다)
      }
    }
    const key = r => r.cells[0] * 2 + (r.side === 'v' ? 1 : 0); on.sort((a, b) => key(a) - key(b)); bad.sort((a, b) => key(a) - key(b));
    return { on, bad };
  };
  // 한 글자만 다른 줄이 빛나는 문장 속이나 더 긴 헛문장 속에 들어 있으면 그것은 따로 말하지 않는다
  const inside = (a, b) => a.side === b.side && b.cells.indexOf(a.cells[0]) >= 0 && b.cells.indexOf(a.cells[a.cells.length - 1]) >= 0;
  HW.read = (L, t) => {
    const r = scan(L, t, true);
    if (r.bad.some(q => q.near)) r.bad = r.bad.filter(q => !q.near || !(r.on.some(o => inside(q, o)) || r.bad.some(o => o !== q && o.cells.length > q.cells.length && inside(q, o))));
    r.E = HW.effect(r.on.map(q => q.s), null, L.auto, L.must); return r;
  };
  // must: 어려운 판에서 풀릴 때 서 있어야 하는 문장들. 그 문장이 서 있으면 '文'+문장 도 켜 둔다(판의 goal 이 이것으로 본다)
  HW.effect = (list, ban, auto, must) => {
    const E = {}; list.forEach(s => { if (!ban || ban.indexOf(s) < 0) { S[s].f.forEach(f => { E[f] = 1; }); if (must && must.indexOf(s) >= 0) E['文' + s] = 1; } });
    if (auto) auto.forEach(f => { E[f] = 1; });
    Object.keys(E).forEach(f => { if (f[0] === '不') E[f.slice(1)] = 0; });
    return E;
  };
  // 안 찍힌 활자: 그 글자가 제자리에 있다고 치면 교재의 문장이 서는가. 서면 찍혀 나온다. 돌려주는 것 { t 새 자리들, ids 찍힌 활자 } 또는 null
  HW.cast = (L, t) => {
    if (!L.molds) return null; if (!NEAR) index();
    let out = null; const ids = [];
    for (let more = true; more;) {
      more = false; const cur = out || t, at = new Map(); cur.forEach((c, i) => { if (c >= 0) at.set(c, i); });
      for (let i = 0; i < cur.length; i++) {
        if (cur[i] >= 0) continue; const c = -1 - cur[i]; at.set(c, i); let hit = false;
        for (const step of [1, L.W]) {
          const same = q => step === L.W ? q >= 0 && q < L.W * L.H : Math.floor(q / L.W) === Math.floor(c / L.W);
          let a = c; while (same(a - step) && at.has(a - step)) a -= step; let line = '', n = 0, me = 0; for (let q = a; same(q) && at.has(q); q += step) { if (q === c) me = n; line += L.w[at.get(q)]; n++; }
          for (let from = Math.max(0, me - MAXL + 1); from <= me && !hit; from++) for (let len = Math.max(3, me - from + 1); from + len <= n && len <= MAXL; len++) if (S[line.slice(from, from + len)]) { hit = true; break; }
          if (hit) break;
        }
        if (hit) { out = out || t.slice(); out[i] = c; ids.push(i); more = true; } else at.delete(c);
      }
    }
    return out ? { t: out, ids } : null;
  };

  // ---------- 한 걸음 ----------
  // 움직였으면 { S 새 상태, ev 일어난 일 }, 막혔으면 null. E 는 지금 서 있는 일(없으면 다시 읽는다). reread(t) 는 활자를 민 뒤 다시 읽는 함수(풀이 찾기는 외워 둔 것을 쓴다)
  const nxt = (L, c, d) => { const x = c % L.W + DX[d], y = Math.floor(c / L.W) + DY[d]; return x < 0 || y < 0 || x >= L.W || y >= L.H ? -1 : y * L.W + x; };
  HW.next = nxt;
  // 문이 닫혔나
  const shut = (L, E, c) => { const g = L.gate[c]; if (g < 0) return false; const G = L.gates[g]; return G.need ? !E[G.need] : !!E[G.shut]; };
  HW.shut = shut;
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
      ev.win = HW.won(L, S2, E); return { S: S2, ev, E };
    }
    if (!E['我氣']) return null;                           // 내가 누구인지 적힌 문장이 없으면 아무도 안 움직인다
    if ((E['浮'] && d === 'D') || (E['沈'] && d === 'U')) return null;      // 氣가 치밀면(浮) 내려가지 못하고, 꺼지면(沈) 올라가지 못한다
    const on = L.tube[s.me], k0 = on >= 0 ? Math.floor(on / 100) : -1, i0 = on >= 0 ? on % 100 : -1, to = nxt(L, s.me, d);
    const T0 = k0 >= 0 ? L.tubes[k0] : null, riding = T0 && s.d[k0][i0] && lit(E, T0.F.ride);
    const j0 = T0 && T0.ring ? (i0 + 1) % T0.cells.length : i0 + 1;                                                // 고리는 끝 칸 다음이 첫 칸이다
    if (riding && lit(E, T0.F.flow) && to >= 0 && to === T0.cells[j0] && (T0.ring || !s.d[k0][j0])) ev.ride = true;      // 고리에서는 앞 방울도 함께 돈다      // 흐르는 쪽으로 가면 탄 채로 떠내려간다
    else {
      if (to < 0 || L.wall[to] || L.solid[to] || s.p.indexOf(to) >= 0 || shut(L, E, to) || (L.molds && s.t.indexOf(-1 - to) >= 0)) return null;
      const q = L.tube[to];
      if (q >= 0) { const k = Math.floor(q / 100); if (!s.d[k][q % 100] || !lit(E, L.tubes[k].F.ride)) return null; }
      // 앞에 놓인 활자 · 어혈을 한 줄로 민다
      const line = []; let c = to;
      for (;;) {
        const ti = s.t.indexOf(c), oi = s.o.indexOf(c);
        if (ti < 0 && oi < 0) break;
        if (ti >= 0 ? L.fix[ti] : !E['養']) return null;
        line.push(ti >= 0 ? ['t', ti] : ['o', oi]);
        c = nxt(L, c, d);
        if (c < 0 || L.wall[c] || L.solid[c] || L.tube[c] >= 0 || s.p.indexOf(c) >= 0 || c === L.sea || L.gate[c] >= 0 || (L.molds && s.t.indexOf(-1 - c) >= 0)) return null;
      }
      if (line.length) {
        S2.t = s.t.slice(); S2.o = s.o.slice();
        line.forEach(([a, i]) => { S2[a][i] = nxt(L, S2[a][i], d); ev[a === 't' ? 'push' : 'clot'].push(i); });
        // 묽은 활자(run:'津'): 밀리면 막힐 때까지 흘러간다. 줄의 앞엣것부터 보낸다(걸쭉한 활자는 민 만큼만 간다)
        if (L.run) for (let n = line.length - 1; n >= 0; n--) {
          const i = line[n][1]; if (line[n][0] !== 't' || L.run.indexOf(L.w[i]) < 0) continue;
          let c = S2.t[i], far = 0;
          for (;;) { const q = nxt(L, c, d); if (q < 0 || L.wall[q] || L.solid[q] || L.tube[q] >= 0 || S2.p.indexOf(q) >= 0 || q === L.sea || L.gate[q] >= 0 || S2.t.indexOf(q) >= 0 || S2.o.indexOf(q) >= 0 || (L.molds && S2.t.indexOf(-1 - q) >= 0)) break; c = q; far++; }
          if (far) { S2.t[i] = c; (ev.run = ev.run || []).push([i, far]); }
        }
      }
      S2.me = to;
    }
    // 민 활자로 문장이 갖춰졌으면 안 찍힌 활자가 찍혀 나온다
    const self = L.selfI >= 0, sync = () => { if (S2.t[L.selfI] === S2.me) return false; if (S2.t === s.t) S2.t = s.t.slice(); S2.t[L.selfI] = S2.me; return true; };      // 내가 글자인 판: 걸음마다 다시 읽는다
    if (self) sync();
    if (ev.push.length && L.molds) { const b = HW.cast(L, S2.t); if (b) { S2.t = b.t; ev.cast = b.ids; } }
    let E2 = ev.push.length || self ? reread(S2.t) : E;
    // 滑(慓疾滑利): 한번 가면 막힐 때까지 미끄러진다. 가는 길에 활자를 더 밀지는 않고, 관 위에 올라탔거나 氣海에 닿으면 선다
    if (E2['滑'] && !ev.ride) {
      let c = S2.me, far = 0;
      while (c !== L.sea && L.tube[c] < 0) { const q = nxt(L, c, d); if (q < 0 || L.wall[q] || L.solid[q] || L.tube[q] >= 0 || S2.p.indexOf(q) >= 0 || shut(L, E2, q) || S2.t.indexOf(q) >= 0 || S2.o.indexOf(q) >= 0 || (L.molds && S2.t.indexOf(-1 - q) >= 0)) break; c = q; far++; }
      if (far) { S2.me = c; ev.slide = far; if (self && sync()) E2 = reread(S2.t); }
    }
    // 고인 물은 行津(판이 dry 에 다른 일을 적었으면 그 일)이 있으면 한 걸음에 한 칸씩 마른다(앞엣것부터)
    if (S2.p.length && E2[L.dry || '行津']) { S2.p = S2.p.slice(1); ev.dry.push(s.p[0]); }
    // 관이 흐른다: 끝 칸부터 한 칸씩
    S2.d = s.d.map(a => a.slice()); S2.got = s.got.slice(); S2.left = s.left.slice();
    const my = L.tube[S2.me]; own = my >= 0 && S2.d[Math.floor(my / 100)][my % 100] && lit(E2, L.tubes[Math.floor(my / 100)].F.ride) ? my : -1;
    L.tubes.forEach((T, k) => {
      if (!lit(E2, T.F.flow)) return;
      const a = S2.d[k], n = T.cells.length, open = i => !T.lock[i] || !!E2[T.lock[i]];
      if (T.ring) {                                        // 고리: 모든 방울이 한꺼번에 한 칸씩 돈다. 앞이 비었거나 앞 방울도 가는 방울만 간다(닫힌 이음매 앞에서는 줄지어 선다)
        const can = new Uint8Array(n);
        for (let more = true; more;) { more = false; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (a[i] && !can[i] && open(j) && (!a[j] || can[j])) { can[i] = 1; more = true; } } }
        for (let left = n; left > 0;) {                    // 앞이 빈 방울부터 옮긴다(적힌 차례대로 그리면 서로 안 겹친다)
          let i = -1; for (let q = 0; q < n; q++) if (can[q] && !a[(q + 1) % n]) { i = q; break; }
          if (i < 0) break; const j = (i + 1) % n; can[i] = 0; a[i] = 0; a[j] = 2; left--; ev.flow.push([k, i, j]); ev.log.push(['flow', k, i, k, j]);
          if (own === k * 100 + i) { S2.me = T.cells[j]; own = k * 100 + j; ev.ride = true; }
        }
        for (let i = 0; i < n; i++) if (a[i]) a[i] = 1;
        return;
      }
      for (let i = n - 1; i >= 0; i--) {
        if (!a[i]) continue;
        const mine = own === k * 100 + i;
        if (i === n - 1) {
          if (mine) continue;                              // 내가 타고 있으면 장부로 안 들어간다. 내리면 들어간다
          if (T.end >= 0) { if (!open(n)) continue; a[i] = 0; S2.got[k]++; ev.got.push([k, i]); ev.log.push(['got', k, i]); }
          else if (T.into && lit(E2, T.F.turn) && !S2.d[T.into[0]][T.into[1]]) { a[i] = 0; S2.d[T.into[0]][T.into[1]] = 1; ev.into.push([k, i, T.into[0], T.into[1]]); ev.log.push(['into', k, i, T.into[0], T.into[1]]); }
        } else if (!a[i + 1] && open(i + 1)) { a[i] = 0; a[i + 1] = 1; ev.flow.push([k, i, i + 1]); ev.log.push(['flow', k, i, k, i + 1]); if (mine) { S2.me = T.cells[i + 1]; own = k * 100 + i + 1; ev.ride = true; } }
      }
    });
    leak(L, S2, E2, ev, own);
    L.tubes.forEach((T, k) => { if (T.pot >= 0 && lit(E2, T.F.make) && S2.left[k] > 0 && !S2.d[k][0]) { S2.d[k][0] = 1; if (T.stock < 99) S2.left[k]--; ev.made.push([k, 0]); ev.log.push(['made', k, 0]); } });
    if (ev.ride && S2.me === s.me && !ev.flow.length) return null;
    if (self && sync()) E2 = reread(S2.t);                // 방울을 타고 떠내려갔으면 그 자리에서 다시 읽는다
    ev.win = HW.won(L, S2, E2);
    return { S: S2, ev, E: E2 };
  };
  // 터진 칸에 선 방울은 붙들지 못하면 샌다. 내가 타고 있었으면 함께 나간다(氣隨血脫)
  function leak(L, s, E, ev, own) {
    L.tubes.forEach((T, k) => { if (lit(E, T.F.hold)) return; T.tear.forEach((x, i) => { if (x && s.d[k][i]) { s.d[k][i] = 0; s.lost++; ev.leak.push([k, i]); ev.log.push(['leak', k, i]); if (own === k * 100 + i) { s.gone = T.k; ev.gone = T.k; } } }); });
  }
  // 풀렸나: 장부마다 바라는 만큼 받았고, 氣海가 있으면 거기 닿았고, 방마다 제 활자가 들었고, 서 있어야 하는 일이 다 서 있다(E 를 안 주면 다시 읽는다)
  HW.won = (L, s, E) => !s.gone && L.tubes.every((T, k) => s.got[k] >= T.need) && (L.sea < 0 || s.me === L.sea) && L.homes.every(h => { const i = s.t.indexOf(h.c); return i >= 0 && L.w[i] === h.w; }) && (!L.goal || (E = E || HW.read(L, s.t).E, L.goal.every(f => E[f])));

  // ---------- 난이도 ----------
  // 1 쉬움 = levels*.js 의 판 그대로 · 2 보통 · 3 어려움 = hard.js(harden.cjs 가 지은 것). ink 는 먹: 틀린 줄을 세운 채 두면 한 방울씩 줄고, 다 마르면 처음 자리로 돌아간다(0 이면 먹을 안 센다)
  HW.TIERS = [null, { ko: '쉬움', ink: 0 }, { ko: '보통', ink: 5 }, { ko: '어려움', ink: 3 }];
  // 그 단의 판. 지은 판이 없으면 그 아래 단의 판을 쓴다
  HW.level = (L, tier) => { for (let t = tier; t > 1; t--) { const h = ((HW.HARD || {})[L.id] || {})[t]; if (h) return HW.parse(Object.assign({}, HW.LEVELS.find(q => q.id === L.id), { map: h.map, sol: h.sol, tier: t, best: !!h.opt, must: h.must, tubes: (HW.LEVELS.find(q => q.id === L.id).tubes || []).map((T, k) => Object.assign({}, T, { at: h.at[k] })), goal: (L.goal || []).concat(h.must.map(s => '文' + s)) })); } return L; };
  // 시험에서 서로 바꿔 내는 글자의 무리: 어려운 판에 섞는 활자와 통째로 찍을 때 섞는 활자를 여기서 고른다
  HW.KIN = '行生攝養載|帥母宅主|津血精氣液汗神|肝腎心肺脾胃|大小|上下中外|升降陷逆|濡煦溫|通滯閉開|疏提攝|營衛|淸濁|肥充溫|骨筋肉脈皮|幹剛墻營|盛實虛衰竭|七八二|任衝|昌亡|得失|魂魄意志思慮智心|藏瀉泄散|注輸歸受|環端|和利通|居去|先後|成形生身|腦髓骨|機立|根本|宗元原|水火|飮食入出|握攝視步|屬歸|沛盈利充|至竭通|往來出入|存憶任|化變|海源|四五|絶息止'.split('|');
  // 뜻이 없어 잘 안 뽑고 안 섞는 글자
  HW.DULL = new Set(Array.from('之者於于而也爲謂以其是故乃則曰命所⇒'));

  // ---------- 통째로 찍기 · 며칠 뒤에 다시 찍기 ----------
  // 한 번도 안 틀리고 찍으면 다음은 GAP 의 다음 칸만큼 뒤에, 틀리면 처음(하루 뒤)으로. 돌려주는 것 { b 칸, d 다시 찍을 날, ok, no }
  HW.GAP = [1, 3, 7, 16, 35, 70];
  HW.today = ms => Math.floor((ms - new Date(ms).getTimezoneOffset() * 6e4) / 864e5);
  HW.mark = (r, clean, day) => { const o = Object.assign({ b: -1, d: 0, ok: 0, no: 0 }, r); if (!clean) { o.b = 0; o.d = day + 1; o.no++; } else { if (o.b < 0 || o.d <= day) { o.b = Math.min(HW.GAP.length - 1, o.b + 1); o.d = day + HW.GAP[o.b]; } o.ok++; } return o; };
  // 찍을 활자들: 문장의 글자 + 헷갈리는 글자 more 개. r(n) 은 0 ~ n-1 을 내는 주사위
  HW.pool = (s, more, r) => {
    const cs = Array.from(s), have = new Set(cs), out = cs.slice(), mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const kin = mix([...new Set(cs.filter(c => !HW.DULL.has(c)).flatMap(c => HW.KIN.filter(g => g.indexOf(c) >= 0).join('').split('')))]), p = S[s].p, rest = mix([...new Set(Object.keys(S).filter(q => S[q].p === p && q !== s).join(''))]);
    for (const c of kin.concat(rest)) { if (out.length >= cs.length + more) break; if (c && !have.has(c) && !HW.DULL.has(c) && HW.RD[c]) { have.add(c); out.push(c); } }
    return mix(out);
  };

  // ---------- 풀이 찾기 ----------
  // 너비 우선. ban = 하는 일을 꺼 둘 문장들. 돌려주는 것 { path 걸음(없으면 null), seen 본 상태 수, full 다 뒤졌나 }
  HW.solve = (L, o = {}) => {
    const max = o.max || 2e6, ban = o.ban || null, memo = new Map(), first = o.from || HW.start(L);
    const eff = t => { const k = String.fromCharCode.apply(null, t); let e = memo.get(k); if (!e) { e = HW.effect(scan(L, t, false).on.map(r => r.s), ban, L.auto, L.must); memo.set(k, e); } return e; };
    // 같은 글자의 활자는 서로 바꿔 놓아도 같은 판이다
    const groups = {}; L.w.forEach((w, i) => { (groups[w + (L.fix[i] ? '*' : '')] = groups[w + (L.fix[i] ? '*' : '')] || []).push(i); }); const gs = Object.values(groups).filter(g => !L.fix[g[0]]);
    const need = L.tubes.map(T => T.need);
    const key = s => { let k = String.fromCharCode(s.me + 1); for (const g of gs) { if (g.length === 1) k += String.fromCharCode(s.t[g[0]]); else k += String.fromCharCode.apply(null, g.map(i => s.t[i]).sort((a, b) => a - b)); } if (s.o.length) k += String.fromCharCode.apply(null, s.o.slice().sort((a, b) => a - b)); k += String.fromCharCode(s.p.length); s.d.forEach((a, i) => { let b = 0; for (let j = 0; j < a.length; j++) b |= a[j] << (j % 15), j % 15 === 14 && (k += String.fromCharCode(b), b = 0); k += String.fromCharCode(b, Math.min(s.got[i], need[i]), Math.min(s.left[i], 98)); }); return k; };
    // 남은 방울로는 모자라게 된 자리는 더 뒤지지 않는다(솥이 있거나 다른 관에서 넘어올 수 있으면 셈에 넣는다)
    const lack = s => { const can = L.tubes.map((T, k) => s.d[k].reduce((a, b) => a + b, 0) + s.left[k]); L.tubes.forEach((T, k) => { if (T.into) can[T.into[0]] += can[k]; }); return L.tubes.some((T, k) => T.need && s.got[k] + can[k] < T.need); };
    const seen = new Map(), k0 = key(first); seen.set(k0, null); let cur = [[first, k0]], depth = 0;
    const back = k => { let r = ''; for (;;) { const p = seen.get(k); if (!p) return r; r = p[1] + r; k = p[0]; } };
    if (HW.won(L, first, eff(first.t))) return { path: '', seen: 1, full: false };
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
    for (const d of path) { const r = HW.step(L, s, d); if (!r) return { ok: false, at: states.length - 1, s, lit, bad, states }; s = r.S; states.push(s); if (r.ev.push.length || L.selfI >= 0) { R = HW.read(L, s.t); R.on.forEach(q => { if (lit.indexOf(q.s) < 0) lit.push(q.s); }); R.bad.forEach(q => { if (bad.indexOf(q.s) < 0) bad.push(q.s); }); } }
    return { ok: true, win: HW.won(L, s), s, lit, bad, states };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
