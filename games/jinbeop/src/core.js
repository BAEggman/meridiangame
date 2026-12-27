/* 사암진법 — 규칙(화면 없이 돈다. node 에서 그대로 검사한다)
   판 = 오수혈 표. 줄은 경(五行 차례), 칸은 혈의 오행(木火土金水). 사기(邪氣)가 혈에 서서 제 줄의 장부를 친다.
     · 장부는 虛 · 平 · 實 세 꼴뿐이다. 허깨비는 虛 쪽으로, 실뭉치는 實 쪽으로 한 칸 기울인다. 한 장부에 온 것은 한꺼번에 셈한다
     · 虛한데 더 비거나(虛虛) 實한데 더 차면(實實) 원기가 하나 꺼진다
     · 한 경(更)에 처방 둘. 정격은 제 장부를 實 쪽으로, 승격은 虛 쪽으로 한 칸. 네 침이 다 맞아야 장부가 움직인다
     · 보(補) 침이 꽂힌 혈의 사기는 자식 장부로 한 줄 밀려난다(傳其子). 막는 것이 있으면 부딪쳐 둘 다 한 눈씩 잃는다. 솟을 자리에 꽂으면 못 솟는다
     · 사(瀉) 침이 꽂힌 혈의 사기는 한 눈 뽑힌다. 먼저 보, 다음에 사(當先補之 然後瀉之)
     · 경이 끝나면 사기가 치고, 저마다 다음 장부로 건너간다. 보통은 이기는 장부로(傳其所勝), 발 달린 것은 자식 장부로(傳其子)
     · 다섯 경(五更)을 버티면 날이 샌다 */
(function (root) {
  'use strict';
  const SJ = root.SJ = {};

  // 숫자는 여기 한 곳에만 둔다
  SJ.RULE = {
    turns: 5,        // 하룻밤 = 다섯 경
    acts: 2,         // 한 경에 놓는 처방
    lamps: 3,        // 원기(등불)
    hp: 3,           // 사기 하나의 기운은 셋까지
    undo: 1,         // 하룻밤에 무를 수 있는 횟수(이번 경의 처음으로)
  };
  // 밤마다: 줄(경), 처음 서 있는 사기, 경이 끝날 때마다 새로 솟는 수(다섯째 경 뒤에는 없다), 기운이 둘인 것의 비율, 자식 장부로 건너가는 것의 비율
  SJ.NIGHTS = [
    { id: 'yin', rows: ['LR', 'HT', 'SP', 'LU', 'KI'], start: 3, waves: [2, 2, 2, 1], hp2: .25, kid: 0 },
    { id: 'yang', rows: ['GB', 'SI', 'ST', 'LI', 'BL'], start: 3, waves: [2, 3, 2, 2], hp2: .35, kid: 0 },
    { id: 'pc', rows: ['LR', 'HT', 'PC', 'SP', 'LU', 'KI'], start: 4, waves: [3, 2, 3, 2], hp2: .4, kid: .25 },
    { id: 'te', rows: ['GB', 'SI', 'TE', 'ST', 'LI', 'BL'], start: 4, waves: [3, 3, 3, 2], hp2: .45, kid: .35 },
  ];

  const mod = (a, n) => ((a % n) + n) % n;
  // 씨앗이 정해진 난수(같은 씨앗이면 같은 밤)
  SJ.rng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------- 자료 ----------
  SJ.load = data => {
    const D = SJ.D = { el: data.el, elko: data.elko, pos: data.pos, posko: data.posko, pts: data.pts.map((p, i) => Object.assign({ i }, p)), mer: {}, rx: {} };
    data.mer.forEach(m => { D.mer[m.id] = m; });
    data.rx.forEach(r => { D.rx[r.m + (r.g > 0 ? '+' : '-')] = r; });
    return D;
  };
  SJ.rxOf = (S, row, g) => SJ.D.rx[S.rows[row] + (g > 0 ? '+' : '-')];

  // ---------- 판의 짜임 ----------
  // S = { night, rows[경], el[줄의 오행], main[오행 → 본줄], side(心包 · 三焦 줄 또는 -1), at[혈 번호 → [줄, 칸]], pt[줄][칸] = 혈 번호,
  //       g[줄] = -1 虛 · 0 平 · 1 實, foes[{ id, kind -1 허깨비 · 1 실뭉치, hp, r, c, go 2 이기는 장부 · 1 자식 장부 }], marks[솟을 것], plan[경마다 솟을 것], turn, acts, lamps, ... }
  function frame(nightId) {
    const N = SJ.NIGHTS.find(x => x.id === nightId), D = SJ.D, rows = N.rows, el = rows.map(m => D.mer[m].el), main = [], at = {}, pt = [];
    let side = -1;
    rows.forEach((m, r) => { if (D.mer[m].lend) main[el[r]] = r; else side = r; });
    rows.forEach((m, r) => { pt[r] = []; D.mer[m].pts.forEach(i => { const c = D.pts[i].el; pt[r][c] = i; at[i] = [r, c]; }); });
    return { night: N.id, rows, el, main, side, at, pt };
  }
  // 그 줄에서 이 칸은 무슨 자리인가: 0 제 오행(본줄이면 本穴) · 1 자식 · 2 안 쓰는 자리(숲) · 3 관 · 4 어미
  SJ.spot = (S, r, c) => mod(c - S.el[r], 5);
  SJ.wood = (S, r, c) => SJ.spot(S, r, c) === 2 || (r === S.side && c === S.el[r]);      // 정격 · 승격 어디에도 안 쓰는 혈. 여기 선 사기는 침이 안 닿는다
  // 자식 장부의 줄(밀려나는 쪽). 이기는 장부의 줄(건너가는 쪽)
  SJ.kid = (S, r) => S.main[mod(S.el[r] + 1, 5)];
  // 心으로 가는 사기는 心包가 대신 받는다(諸邪之在於心者 皆在於心之包絡). 三焦는 외딴 府라 건너오는 것이 없고 솟기만 한다
  SJ.goal = (S, r, go) => { const e = mod(S.el[r] + go, 5); return S.night === 'pc' && e === S.el[S.side] ? S.side : S.main[e]; };
  // 처방의 네 자리 [본혈 보, 제 혈 보, 본혈 사, 제 혈 사]
  SJ.cells = (S, row, g) => SJ.rxOf(S, row, g).p.map((i, k) => ({ r: S.at[i][0], c: S.at[i][1], pt: i, bu: k < 2 }));
  SJ.foeAt = (S, r, c) => S.foes.find(f => f.r === r && f.c === c) || null;
  SJ.markAt = (S, r, c) => S.marks.find(f => f.r === r && f.c === c) || null;
  const clone = S => Object.assign({}, S, { g: S.g.slice(), foes: S.foes.map(f => Object.assign({}, f)), marks: S.marks.map(m => Object.assign({}, m)) });
  SJ.clone = clone;

  // 이대로 경을 끝내면: 줄마다 { from, net, to, loss }
  SJ.forecast = S => S.rows.map((_, r) => {
    const net = S.foes.reduce((a, f) => a + (f.r === r ? f.kind : 0), 0), v = S.g[r] + net, to = Math.max(-1, Math.min(1, v));
    return { from: S.g[r], net, to, loss: Math.abs(v - to) };
  });

  function tilt(S, r, d, ev) {
    const from = S.g[r], v = from + d, to = Math.max(-1, Math.min(1, v)), loss = Math.abs(v - to);
    S.g[r] = to;
    if (loss) { S.lost += loss; S.lamps = Math.max(0, S.lamps - loss); }
    if (ev) ev.push({ t: 'tilt', r, d, from, to, loss, lamps: S.lamps });
    return loss;
  }
  function hurt(S, f, ev, by) {
    f.hp--; const dead = f.hp <= 0;
    if (dead) { S.foes.splice(S.foes.indexOf(f), 1); S.kills++; }
    if (ev) ev.push({ t: 'hurt', id: f.id, by, hp: f.hp, dead, r: f.r, c: f.c });
  }
  // 처방 하나를 놓는다. hit = 네 침이 저마다 맞았는가([본혈 보, 제 혈 보, 본혈 사, 제 혈 사]). 일어난 일을 차례로 돌려준다
  SJ.strike = (S, row, g, hit) => {
    if (S.over || S.acts <= 0) return null;
    const ok = hit || [1, 1, 1, 1], cs = SJ.cells(S, row, g), ev = [];
    S.acts--; S.used++;
    // 보: 솟을 자리를 막고, 선 것을 함께 민다. 앞이 비어 있는 것부터 간다
    let wait = [];
    [0, 1].forEach(k => {
      if (!ok[k]) return;
      const { r, c } = cs[k], m = SJ.markAt(S, r, c), f = SJ.foeAt(S, r, c);
      if (m) { S.marks.splice(S.marks.indexOf(m), 1); S.blocked++; ev.push({ t: 'block', id: m.id, r, c }); }
      if (f) wait.push(f);
    });
    for (let go = true; wait.length && go;) {
      go = false;
      for (const f of wait.slice()) {
        const nr = SJ.kid(S, f.r), o = SJ.foeAt(S, nr, f.c);
        if (o && wait.indexOf(o) >= 0) continue;
        wait.splice(wait.indexOf(f), 1); go = true;
        if (!o) { ev.push({ t: 'push', id: f.id, from: f.r, to: nr, c: f.c, go: f.go }); f.r = nr; }
        else { ev.push({ t: 'bump', id: f.id, other: o.id, from: f.r, to: nr, c: f.c }); hurt(S, f, ev, 'bump'); hurt(S, o, ev, 'bump'); }
      }
    }
    [2, 3].forEach(k => { if (!ok[k]) return; const f = SJ.foeAt(S, cs[k].r, cs[k].c); if (f) hurt(S, f, ev, 'xie'); });
    if (ok.every(Boolean)) tilt(S, row, g, ev);
    if (S.lamps <= 0) { S.over = 'lose'; ev.push({ t: 'lose' }); }
    return ev;
  };
  // 경을 끝낸다: 친다 → 건너간다 → 솟는다
  SJ.end = S => {
    if (S.over) return null;
    const ev = [];
    S.rows.forEach((_, r) => { const fs = S.foes.filter(f => f.r === r); if (!fs.length) return; const net = fs.reduce((a, f) => a + f.kind, 0); ev.push({ t: 'hit', r, ids: fs.map(f => f.id), net }); tilt(S, r, net, ev); });
    if (S.lamps <= 0) { S.over = 'lose'; ev.push({ t: 'lose' }); return ev; }
    S.turn++;
    if (S.turn >= SJ.RULE.turns) { S.over = 'win'; ev.push({ t: 'dawn' }); return ev; }
    S.foes.forEach(f => { const to = SJ.goal(S, f.r, f.go), o = SJ.foeAt(S, to, f.c); if (o && o !== f) ev.push({ t: 'stay', id: f.id, r: f.r, c: f.c }); else { ev.push({ t: 'move', id: f.id, from: f.r, to, c: f.c }); f.r = to; } });
    S.marks.forEach(m => {
      const o = SJ.foeAt(S, m.r, m.c);
      if (o) { o.hp = Math.min(SJ.RULE.hp, o.hp + 1); ev.push({ t: 'merge', id: o.id, from: m.id, hp: o.hp, r: m.r, c: m.c }); }
      else { S.foes.push({ id: m.id, kind: m.kind, hp: m.hp, go: m.go, r: m.r, c: m.c }); ev.push({ t: 'rise', id: m.id, r: m.r, c: m.c }); }
    });
    S.marks = (S.plan[S.turn] || []).map(m => Object.assign({}, m));
    S.acts = SJ.RULE.acts;
    return ev;
  };

  // ---------- 밤 하나 ----------
  function roll(F, seed) {
    const N = SJ.NIGHTS.find(x => x.id === F.night), rnd = SJ.rng(seed), n = F.rows.length; let id = 0;
    const one = taken => {
      for (;;) {
        const r = Math.floor(rnd() * n), c = Math.floor(rnd() * 5);
        if (SJ.wood(F, r, c) || taken.some(t => t.r === r && t.c === c)) continue;
        return { id: id++, kind: rnd() < .5 ? -1 : 1, hp: rnd() < N.hp2 ? 2 : 1, go: rnd() < N.kid ? 1 : 2, r, c };
      }
    };
    const many = k => { const out = []; for (let i = 0; i < k; i++) out.push(one(out)); return out; };
    const foes = many(N.start), plan = N.waves.map(many);
    return Object.assign({}, F, { seed, g: F.rows.map(() => 0), foes, plan, marks: plan[0].map(m => Object.assign({}, m)), turn: 0, acts: SJ.RULE.acts, lamps: SJ.RULE.lamps, lost: 0, kills: 0, blocked: 0, used: 0, over: '' });
  }
  // 판의 좋고 나쁨(내다보기에 쓴다)
  SJ.value = S => { let v = -S.lost * 100; for (const x of S.g) v -= x * x * 5; for (const f of S.foes) v -= 3 * f.hp + 2; return v; };
  SJ.moves = S => { const a = []; S.rows.forEach((_, r) => { a.push([r, 1], [r, -1]); }); const out = [[]].concat(a.map(x => [x])); if (S.acts > 1) a.forEach(x => a.forEach(y => out.push([x, y]))); return out; };
  SJ.after = (S, mv) => { const T = clone(S); T.lamps = 99; for (const m of mv) SJ.strike(T, m[0], m[1]); SJ.end(T); return T; };
  // 예고: 이 처방을 놓고 경을 끝내면 벌어질 일. 진짜 판은 안 건드리고 베낀 판에서 진짜 판정(strike → end)을 그대로 돌린다.
  //   row 를 안 주면 그냥 끝낼 때. hit 를 안 주면 네 침이 다 맞을 때. 이미 한 수를 놓았으면 그 뒤의 판에서 셈한다
  //   { ev 처방이 일으킬 일, endEv 경이 끝나며 벌어질 일, rows[줄] = { from 지금, now 처방 뒤, net 칠 것, to 경 끝, pre 처방으로 잃는 원기, loss 모두 },
  //     now 처방으로 잃는 원기, end 경이 끝나며 잃는 원기, loss 모두, foes 처방 뒤의 사기, marks 처방 뒤의 솟을 자리, next 다음 경에 서 있을 사기 수 }
  SJ.preview = (S, row, g, hit) => {
    const T = clone(S); T.lamps = 99; T.lost = 0; T.over = '';
    const ev = row === undefined || row === null || T.acts <= 0 ? [] : SJ.strike(T, row, g, hit);
    const now = T.lost, foes = T.foes.map(f => Object.assign({}, f)), marks = T.marks.map(m => Object.assign({}, m));
    const rows = SJ.forecast(T).map((f, r) => ({ from: S.g[r], now: f.from, net: f.net, to: f.to, pre: 0, loss: f.loss }));
    ev.forEach(x => { if (x.t === 'tilt' && x.loss) { rows[x.r].pre += x.loss; rows[x.r].loss += x.loss; } });
    const endEv = SJ.end(T) || [];
    return { ev, endEv, rows, now, end: T.lost - now, loss: T.lost, foes, marks, last: T.over === 'win', next: T.foes.length };
  };
  // 내다보기: 남은 경을 다 내다보고 원기를 가장 적게 잃는 길 하나. { lost, path[경마다 처방들] }
  SJ.best = (S, width) => {
    let pool = [{ S, path: [] }];
    for (let t = S.turn; t < SJ.RULE.turns; t++) {
      const next = [];
      for (const p of pool) for (const mv of SJ.moves(p.S)) { const T = SJ.after(p.S, mv); next.push({ S: T, v: SJ.value(T), path: p.path.concat([mv]) }); }
      next.sort((a, b) => b.v - a.v);
      const seen = {}; pool = [];
      for (const x of next) { const k = x.S.g.join() + x.S.lost + x.S.foes.map(f => f.r + '' + f.c + f.kind + f.hp + f.go).sort().join('/'); if (seen[k]) continue; seen[k] = 1; pool.push(x); if (pool.length >= (width || 10)) break; }
    }
    return { lost: pool[0].S.lost - S.lost, path: pool[0].path };
  };
  // 밤을 연다. 원기를 하나도 안 잃고 버티는 길이 있는 밤만 낸다
  SJ.open = (nightId, seed) => {
    const F = frame(nightId);
    for (let k = 0; k < 40; k++) {
      const S = roll(F, (seed + k * 7919) >>> 0), idle = SJ.forecast(S).filter(x => x.to).length;
      if (idle < 2) continue;                                       // 첫 경부터 할 일이 있어야 한다
      const b = SJ.best(S, 8);
      if (b.lost === 0) { S.path = b.path; return S; }       // 버티는 길 하나를 남겨 둔다(진 뒤에 보여 준다)
    }
    return roll(F, seed);
  };
  // 별: 버텼다 · 원기를 하나도 안 잃었다 · 헛침이 없었다(도움도 안 씀)
  SJ.stars = (S, clean) => S.over !== 'win' ? [false, false, false] : [true, S.lost === 0, !!clean];
})(typeof window !== 'undefined' ? window : globalThis);
