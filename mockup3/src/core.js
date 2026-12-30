/* 장부 장기 — 규칙. 화면을 모른다. 판(run)은 가게 · 배치 · 돈을, 싸움(fight)은 서른 분의 일 초씩 저절로 도는 전투를 맡고, 일어난 일은 ev 에 쌓아 화면에 넘긴다. */
const CORE = (() => {
  'use strict';
  const { UNITS, ORDER, COL, SIX, PAIRS, FOES, ROUNDS } = DATA;
  const W = 7, H = 6, BENCH = 7, ROW = Math.sqrt(3) / 2;      // 가로 일곱 · 세로 여섯(위 셋은 적, 아래 셋은 우리)
  // 숫자는 모두 여기. 난이도는 LEVEL 의 foe(적의 세기)와 gold(처음 돈)로만 다르다
  const K = {
    hp: 500, blood: [0, 1, 1.34], foot: 1.22, hand: .88, atk: 50, spd: .8, gain: [0, 10, 15], first: [0, 14, 28], full: 60, hurtGain: 2.5, reach: 3,
    cost: [0, 1, 1.24, 1.52], starHp: [0, 1, 1.8, 3.3], starAtk: [0, 1, 1.6, 2.6], starArt: [0, 1, 1.65, 2.8],
    step: .34, wind: .28, chainGive: 30, chainUp: .18, chainHold: 3.2, late: 16,
    art: [0, 1.2, 1.45], fast: [0, 1.15, 1.35], guard: [0, .88, .75], mend: [0, .012, .028],
    pairAtk: 1.3, pairHp: 1.22, pairGain: 1.3,
    start: 6, income: 5, win: 1, bank: 3, roll: 1, size: 3, top: 8, widen: { 3: 5, 4: 7, 5: 9, 6: 10, 7: 11 }, hp0: 20,
    odds: { 3: [80, 20, 0], 4: [62, 33, 5], 5: [46, 38, 16], 6: [34, 38, 28], 7: [27, 36, 37], 8: [22, 34, 44] },
    grow: [.75, 1, 1.3, 2.45, 2.85, 2.85, 3.6, 4, 3.75], bigHp: { seup: 2.7, han: 3.9, hwa: 4.4 }, bigAtk: 1.5, bigEvery: 5.5,
  };
  const LEVEL = { easy: { n: '쉬움', foe: .8, gold: 2 }, mid: { n: '보통', foe: 1, gold: 0 }, hard: { n: '어려움', foe: 1.2, gold: 0 } };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const key = (c, r) => r * W + c, inside = (c, r) => c >= 0 && c < W && r >= 0 && r < H;
  const dist = (a, b) => { const d = (a.c - (a.r - (a.r & 1)) / 2) - (b.c - (b.r - (b.r & 1)) / 2), e = a.r - b.r; return Math.max(Math.abs(d), Math.abs(e), Math.abs(d + e)); };
  const around = (c, r) => (r & 1 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]]).map(([x, y]) => [c + x, r + y]).filter(p => inside(p[0], p[1]));
  const at = (c, r) => ({ x: c + (r & 1 ? .5 : 0), z: r * ROW });      // 땅의 자리
  const pickOf = (R, a) => a[Math.floor(R() * a.length)], shuffle = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- 시너지: 표에서 바로 읽는다 ----------
  // team [{id, …}] → col[무리] 몇 종 · on 무리의 단(0 · 1 · 2) · pairs 맞은 짝
  function synergy(team) {
    const has = new Set(team.map(u => u.id)), col = [0, 1, 2, 3].map(c => ORDER.filter(id => UNITS[id].col === c && has.has(id)).length);
    return { has, col, on: col.map(n => Math.max(0, n - 1)), pairs: PAIRS.filter(p => has.has(p.a) && has.has(p.b)) };
  }
  // 유주 잇기: 다음 경이 바로 곁(붙은 칸)에 있으면 이어진다. team 은 {uid, id, c, r}
  const links = team => team.flatMap(a => team.filter(b => b.id === UNITS[a.id].next && dist(a, b) === 1).map(b => ({ a: a.uid, b: b.uid, from: a.id, to: b.id })));
  // 가장 길게 이어진 줄의 길이(말의 수). 한 바퀴를 다 돌면 12
  function longest(team, ls = links(team)) { const to = {}; ls.forEach(l => (to[l.a] = to[l.a] || []).push(l.b)); const go = (u, seen) => 1 + Math.max(0, ...(to[u] || []).filter(v => !seen.has(v)).map(v => go(v, new Set([...seen, v])))); return ls.length ? Math.max(...team.map(u => go(u.uid, new Set([u.uid])))) : 0; }
  // 말 하나의 힘(짝까지)
  function stats(id, star, S) {
    const u = UNITS[id], s = SIX[u.six], ps = S ? S.pairs.filter(p => p.a === id || p.b === id) : [], six = ps.some(p => p.k === 'six'), k = K.cost[u.cost];
    return { hp: Math.round(K.hp * K.blood[s.hyeol] * (u.hand ? K.hand : K.foot) * k * K.starHp[star] * (six && s.hyeol > 1 ? K.pairHp : 1)), atk: K.atk * k * K.starAtk[star] * (ps.some(p => p.k === 'in') ? K.pairAtk : 1), gain: K.gain[s.gi] * (six && s.gi > 1 ? K.pairGain : 1), first: K.first[s.gi], art: k * K.starArt[star], spd: u.hand ? K.spd : K.spd * .92, range: u.hand ? K.reach : 1 };
  }

  // ---------- 싸움 ----------
  const TICK = 1 / 30;
  function fight(mine, foes, o = {}) {
    const R = rng(o.seed || 1), S = synergy(mine), F = { t: 0, units: [], ev: [], over: false, win: false, S, best: 0, casts: 0 }, on = new Map(), by = {}, later = []; let left = 0;
    const say = e => { if (!o.quiet) F.ev.push(e); }, art = [1, ...K.art.slice(1)][S.on[0]], fast = [1, ...K.fast.slice(1)][S.on[1]], guard = [1, ...K.guard.slice(1)][S.on[2]], mend = K.mend[S.on[3]] || 0;
    const base = { dead: false, shield: 0, shT: 0, stun: 0, slow: 0, haste: 0, dry: 0, taunt: 0, tough: 0, cd: 0, busy: 0, cast: 0, tgt: null, depth: 1, depthT: 0 };
    mine.forEach(m => { const s = stats(m.id, m.star, S); F.units.push(Object.assign({}, base, { uid: m.uid, id: m.id, star: m.star, side: 0, c: m.c, r: m.r, hp: s.hp, max: s.hp, atk: s.atk, spd: s.spd * fast, range: s.range, gain: s.gain, mp: s.first, full: K.full, art: s.art * art, dr: guard, cd: R() * .5 })); });
    foes.forEach(f => { const d = FOES[f.kind], g = f.k; F.units.push(Object.assign({}, base, { uid: f.uid, kind: f.kind, big: f.big, side: 1, c: f.c, r: f.r, hp: Math.round(d.hp * g * (f.big ? K.bigHp[f.kind] : 1)), max: Math.round(d.hp * g * (f.big ? K.bigHp[f.kind] : 1)), atk: d.atk * g * (f.big ? K.bigAtk : 1), spd: d.spd, range: f.big ? Math.max(1, d.range) : d.range, gain: 0, mp: 0, full: 0, art: g, dr: 1, cd: .3 + R() * .5, roar: K.bigEvery * .6, leap: f.kind === 'pung' && !f.big ? .45 + R() * .3 : 0 })); });
    F.units.forEach(u => { u.next = []; by[u.uid] = u; on.set(key(u.c, u.r), u); });
    F.links = links(mine); F.links.forEach(l => by[l.a].next.push(l.b)); F.by = by;
    const foe = u => F.units.filter(v => !v.dead && v.side !== u.side), pal = u => F.units.filter(v => !v.dead && v.side === u.side), near = (u, a) => a.reduce((b, v) => { const d = dist(u, v); return !b || d < b.d ? { v, d } : b; }, null);
    const wait = (t, f) => later.push({ t: F.t + t, f });

    function hurt(b, n, a, how) {
      if (b.dead || F.over) return 0; n *= b.dr * (b.tough > 0 ? .55 : 1) * (F.t > K.late ? 1 + (F.t - K.late) * .16 : 1); let full = n;
      if (b.shield > 0) { const s = Math.min(b.shield, n); b.shield -= s; n -= s; }
      b.hp -= n; if (b.full) b.mp = Math.min(b.full, b.mp + K.hurtGain); say({ t: 'hit', a: a && a.uid, b: b.uid, n: Math.round(full), how, soak: n <= 0 });
      if (b.hp <= 0) { b.hp = 0; b.dead = true; on.delete(key(b.c, b.r)); say({ t: 'die', u: b.uid, side: b.side }); const L = foe(b), M = pal(b); if (!M.length) { F.over = true; F.win = b.side === 1; F.left = L.length; say({ t: 'end', win: F.win }); } }
      return full;
    }
    const heal = (b, n) => { if (b.dead) return; if (b.dry > 0) n *= .5; const h = Math.min(n, b.max - b.hp); b.hp += h; if (h > 4) say({ t: 'heal', u: b.uid, n: Math.round(h) }); }, stun = (b, t) => { if (b.dead) return; if (b.big) t *= .5; b.stun = Math.max(b.stun, t); say({ t: 'stun', u: b.uid, d: t }); }, cover = (b, n) => { if (b.dead) return; b.shield = Math.max(b.shield, n); b.shT = 5; say({ t: 'cover', u: b.uid, n: Math.round(n) }); };
    const walk = (u, c, r, how) => { on.delete(key(u.c, u.r)); u.c = c; u.r = r; on.set(key(c, r), u); u.busy = how === 'leap' ? .42 : K.step * (u.slow > 0 ? 1.4 : 1); say({ t: 'move', u: u.uid, c, r, d: u.busy, leap: how === 'leap' }); };
    // tgt 를 칠 수 있는 가장 가까운 빈칸까지의 첫걸음
    function toward(u, tgt) {
      const seen = new Map([[key(u.c, u.r), null]]), q = [[u.c, u.r]];
      for (let i = 0; i < q.length; i++) { const [c, r] = q[i]; if (i && dist({ c, r }, tgt) <= u.range) { let k = key(c, r); while (seen.get(k) !== key(u.c, u.r)) k = seen.get(k); return [k % W, Math.floor(k / W)]; } for (const [x, y] of around(c, r)) { const k = key(x, y); if (seen.has(k) || on.has(k)) continue; seen.set(k, key(c, r)); q.push([x, y]); } }
      return null;
    }
    const beside = (v, u) => shuffle(around(v.c, v.r), R).filter(p => !on.has(key(p[0], p[1]))).sort((a, b) => dist({ c: b[0], r: b[1] }, u) - dist({ c: a[0], r: a[1] }, u))[0];
    // a 에서 b 쪽으로 그은 줄 위의 적(far 칸까지)
    const inLine = (a, b, far) => { const p = at(a.c, a.r), q = at(b.c, b.r), dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1; return foe(a).filter(v => { const w = at(v.c, v.r), k = ((w.x - p.x) * dx + (w.z - p.z) * dz) / L; return k > .2 && k < far + .3 && Math.abs((w.x - p.x) * dz - (w.z - p.z) * dx) / L < .62; }); };

    // 기술. m 은 별 · 값 · 手三陰 · 이어 쓴 차례를 모두 곱한 힘
    const ART = {
      lu: (u, t, m) => { say({ t: 'art', id: 'lu', u: u.uid, b: t.uid }); inLine(u, t, 5).forEach(v => { hurt(v, 105 * m, u, 'lu'); stun(v, .7); }); },
      li: (u, t, m) => { say({ t: 'art', id: 'li', u: u.uid, b: t.uid, d: .35 }); wait(.35, () => foe(u).filter(v => dist(v, t) <= 1).forEach(v => { hurt(v, 92 * m, u, 'li'); v.slow = 3; })); },
      st: (u, t, m) => { say({ t: 'art', id: 'st', u: u.uid }); heal(u, u.max * .2 + 90 * m); u.tough = 3; foe(u).filter(v => dist(v, u) <= 2).forEach(v => { v.tgt = u; v.taunt = 3; }); },
      sp: (u, t, m) => { const w = pal(u).sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 2); say({ t: 'art', id: 'sp', u: u.uid, to: w.map(v => v.uid), d: .3 }); wait(.3, () => w.forEach(v => heal(v, 165 * m))); },
      ht: (u, t, m) => { say({ t: 'art', id: 'ht', u: u.uid, b: t.uid, d: .3 }); wait(.3, () => hurt(t, 170 * m, u, 'ht')); pal(u).forEach(v => { v.haste = 4; }); },
      si: (u, t, m) => { say({ t: 'art', id: 'si', u: u.uid, b: t.uid, d: .4 }); wait(.4, () => foe(u).filter(v => dist(v, t) <= 1).forEach(v => { hurt(v, 88 * m, u, 'si'); stun(v, 1.2); })); },
      bl: (u, t, m) => { const f = foe(u).reduce((a, b) => dist(u, b) > dist(u, a) ? b : a, t); say({ t: 'art', id: 'bl', u: u.uid, b: f.uid }); inLine(u, f, 9).forEach(v => hurt(v, 165 * m, u, 'bl')); },
      ki: (u, t, m) => { say({ t: 'art', id: 'ki', u: u.uid }); foe(u).filter(v => dist(v, u) <= 1).forEach(v => { hurt(v, 95 * m, u, 'ki'); stun(v, .6); }); cover(u, 190 * m); },
      pc: (u, t, m) => { const w = pal(u).filter(v => dist(v, u) <= 2 || v.id === 'ht'); say({ t: 'art', id: 'pc', u: u.uid, to: w.map(v => v.uid) }); w.forEach(v => cover(v, (v.id === 'ht' ? 230 : 115) * m)); hurt(t, 70 * m, u, 'pc'); },
      sj: (u, t, m) => { const w = pal(u).filter(v => v !== u); say({ t: 'art', id: 'sj', u: u.uid, to: w.map(v => v.uid) }); w.forEach(v => { v.mp = Math.min(v.full, v.mp + 13 + 2 * m); }); foe(u).sort((a, b) => dist(u, a) - dist(u, b)).slice(0, 3).forEach(v => hurt(v, 72 * m, u, 'sj')); },
      gb: (u, t, m) => { const s = foe(u).reduce((a, b) => b.hp > a.hp ? b : a, t); say({ t: 'art', id: 'gb', u: u.uid, b: s.uid, d: .45 }); wait(.45, () => { hurt(s, 235 * m, u, 'gb'); stun(s, 1.8); }); },
      lv: (u, t, m) => { const s = foe(u).reduce((a, b) => b.hp < a.hp ? b : a, t); if (dist(u, s) > 1) { const p = beside(s, u); if (p) walk(u, p[0], p[1], 'leap'); } say({ t: 'art', id: 'lv', u: u.uid, b: s.uid, d: .3 }); wait(.3, () => { if (u.dead) return; let sum = 0; foe(u).filter(v => v === s || dist(v, s) <= 1).forEach(v => { sum += hurt(v, (v === s ? 190 : 95) * m, u, 'lv'); }); heal(u, sum * .5); u.tgt = null; }); },
    };
    const ROAR = {
      seup: u => { say({ t: 'roar', kind: 'seup', u: u.uid }); foe(u).filter(v => dist(v, u) <= 2).forEach(v => { hurt(v, 62 * u.art, u, 'roar'); stun(v, .6); }); },
      han: u => { const w = shuffle(foe(u), R).slice(0, 2); say({ t: 'roar', kind: 'han', u: u.uid, to: w.map(v => v.uid) }); w.forEach(v => { hurt(v, 40 * u.art, u, 'roar'); stun(v, 1.7); }); },
      hwa: u => { say({ t: 'roar', kind: 'hwa', u: u.uid }); foe(u).forEach(v => hurt(v, 46 * u.art, u, 'roar')); },
    };
    function blow(u, t) {
      const fly = u.range > 1 ? .12 + dist(u, t) * .055 : .1; u.cd = 1 / (u.spd * (u.slow > 0 ? .68 : 1) * (u.haste > 0 ? 1.3 : 1)); if (u.full) u.mp = Math.min(u.full, u.mp + u.gain); say({ t: 'blow', a: u.uid, b: t.uid, d: fly, far: u.range > 1 });
      wait(fly, () => {
        if (t.dead) return; hurt(t, u.atk * (.92 + R() * .16), u, 'blow'); if (!u.kind) return;
        if (u.kind === 'han') t.slow = 2.4; else if (u.kind === 'seo' && t.full) { t.mp = Math.max(0, t.mp - 7); say({ t: 'drain', u: t.uid }); } else if (u.kind === 'jo') t.dry = 3.5; else if (u.kind === 'hwa') foe(u).filter(v => v !== t && dist(v, t) <= 1).forEach(v => hurt(v, u.atk * .4, u, 'burn'));
      });
    }
    function begin(u, t) {
      if (u.depthT <= 0) u.depth = 1; const d = u.depth; u.mp = 0; u.busy = u.cast = K.wind + .14; F.casts++; F.best = Math.max(F.best, d); say({ t: 'cast', u: u.uid, id: u.id, n: d }); const m = u.art * (1 + K.chainUp * (Math.min(d, 8) - 1));
      wait(K.wind, () => {
        if (u.dead || F.over) return; let g = t; if (g.dead) { const n = near(u, foe(u)); if (!n) return; g = n.v; } ART[u.id](u, g, m); u.depthT = 0;
        u.next.map(id => by[id]).filter(v => !v.dead).forEach(v => { v.mp = Math.min(v.full, v.mp + K.chainGive); v.depth = d + 1; v.depthT = K.chainHold; say({ t: 'flow', a: u.uid, b: v.uid, n: d + 1 }); });
      });
    }
    function turn(u, dt) {
      for (const k of ['stun', 'slow', 'haste', 'dry', 'taunt', 'tough', 'shT', 'cast', 'depthT', 'leap']) if (u[k] > 0) u[k] -= dt; if (u.shT <= 0) u.shield = 0;
      if (mend && !u.side) { u.hp = Math.min(u.max, u.hp + u.max * mend * dt * (u.dry > 0 ? .5 : 1)); }
      if (u.stun > 0) return; if (u.cd > 0) u.cd -= dt; if (u.busy > 0) { u.busy -= dt; return; }
      if (u.kind === 'pung' && u.leap !== 0 && u.leap <= 0) { u.leap = 0; const f = foe(u).reduce((a, b) => !a || dist(u, b) > dist(u, a) ? b : a, null), p = f && beside(f, u); if (p) { walk(u, p[0], p[1], 'leap'); u.tgt = f; return; } }
      if (u.big) { u.roar -= dt; if (u.roar <= 0) { u.roar = K.bigEvery; u.busy = .5; ROAR[u.kind](u); return; } }
      if (!u.tgt || u.tgt.dead || (u.taunt <= 0 && dist(u, u.tgt) > u.range)) { const n = near(u, foe(u)); if (!n) return; u.tgt = n.v; }
      const t = u.tgt, d = dist(u, t); if (u.full && u.mp >= u.full && (d <= u.range || u.range > 1 || ['sp', 'bl', 'st', 'gb', 'lv'].includes(u.id))) return begin(u, t);
      if (d <= u.range) { if (u.cd <= 0) blow(u, t); return; }
      const p = toward(u, t); if (p) walk(u, p[0], p[1]); else { const n = foe(u).find(v => dist(u, v) <= u.range); if (n) u.tgt = n; }
    }
    function tick() { F.t += TICK; for (let i = later.length - 1; i >= 0; i--) if (later[i].t <= F.t) { const f = later.splice(i, 1)[0].f; if (!F.over) f(); } if (!F.over) for (const u of F.units) if (!u.dead && !F.over) turn(u, TICK); if (F.t > 60 && !F.over) { F.over = true; F.win = false; F.left = foe({ side: 0 }).length; say({ t: 'end', win: false }); } }
    F.step = dt => { left += dt; let n = 0; while (left >= TICK && n++ < 30 && !F.over) { left -= TICK; tick(); } }; F.take = () => F.ev.splice(0); F.run = () => { while (!F.over) tick(); return F; };
    return F;
  }

  // ---------- 적의 자리 ----------
  function wave(i, seed, k) {
    const R = rng(seed + i * 97), list = [], used = new Set(), g = K.grow[i] * k; let n = 0; const mid = [3, 2, 4, 1, 5, 0, 6];
    ROUNDS[i].forEach(([name, many]) => { const big = name[0] === '!', kind = big ? name.slice(1) : name, far = FOES[kind].range > 1 && !big; for (let j = 0; j < many; j++) { const rows = far ? [0, 1] : kind === 'pung' ? [1, 0] : [2, 1]; let p = null; for (const r of rows) { const cs = big ? [3] : shuffle(mid.slice(0, 5), R); p = cs.map(c => [c, r]).find(q => !used.has(key(q[0], q[1]))); if (p) break; } p = p || [0, 0]; used.add(key(p[0], p[1])); list.push({ uid: 'f' + n++, kind, big, c: p[0], r: p[1], k: g }); } });
    return list;
  }

  // ---------- 한 판(아홉 번 싸움) ----------
  function run(o = {}) {
    const seed = o.seed || 1, R = rng(seed), L = LEVEL[o.level || 'mid'], S = { level: o.level || 'mid', seed, round: 0, rounds: ROUNDS.length, gold: K.start + L.gold, hp: K.hp0, size: K.size, price: K.widen[K.size], shop: [], units: [], ev: [], over: false, won: false, fights: 0, wins: 0, best: 0, seen: {}, streak: 0 }; let uid = 1;
    const say = e => S.ev.push(e), here = u => u.at === 'b' ? S.units.find(v => v !== u && v.at === 'b' && v.slot === u.slot) : S.units.find(v => v !== u && v.at === 'g' && v.c === u.c && v.r === u.r);
    S.board = () => S.units.filter(u => u.at === 'g'); S.bench = () => S.units.filter(u => u.at === 'b'); S.room = () => S.size - S.board().length; S.take = () => S.ev.splice(0);
    S.syn = () => synergy(S.board()); S.links = () => links(S.board()); S.longest = () => longest(S.board()); S.foes = () => wave(Math.min(S.round, S.rounds - 1), seed, L.foe * (1 + Math.max(0, S.round - S.rounds + 1) * 0)); S.last = () => S.round >= S.rounds - 1;
    const slot = () => { const used = new Set(S.bench().map(u => u.slot)); for (let i = 0; i < BENCH; i++) if (!used.has(i)) return i; return -1; };
    const roll1 = () => { const p = K.odds[S.size]; let x = R() * 100, t = 1; while (t < 3 && x >= p[t - 1]) { x -= p[t - 1]; t++; } return pickOf(R, ORDER.filter(id => UNITS[id].cost === t)); };
    S.stock = list => { S.shop = (list || [0, 0, 0, 0, 0].map(roll1)).map(id => id ? { id, sold: false } : null); };
    S.copies = (id, star = 1) => S.units.filter(u => u.id === id && u.star === star).length;
    // 같은 말 셋이 모이면 하나로 합쳐 별이 오른다. 판에 있던 자리를 지킨다
    function merge() { for (;;) { const g = {}; for (const u of S.units) if (u.star < 3) (g[u.id + u.star] = g[u.id + u.star] || []).push(u); const s = Object.values(g).find(a => a.length >= 3); if (!s) return; const three = s.sort((a, b) => (a.at === 'g' ? 0 : 1) - (b.at === 'g' ? 0 : 1) || a.uid - b.uid).slice(0, 3), keep = three[0]; S.units = S.units.filter(u => u === keep || !three.includes(u)); keep.star++; say({ t: 'merge', u: keep.uid, id: keep.id, star: keep.star, gone: three.slice(1).map(u => u.uid) }); } }
    S.give = (id, star = 1) => { const n = slot(), u = { uid: uid++, id, star, at: 'b', slot: n }; if (n < 0) { if (S.copies(id, star) < 2) return null; u.slot = 99; } S.units.push(u); say({ t: 'new', u: u.uid, id }); merge(); return u; };
    S.buy = i => { const it = S.shop[i]; if (!it || it.sold) return 'none'; const c = UNITS[it.id].cost; if (S.gold < c) return 'poor'; if (slot() < 0 && S.copies(it.id) < 2) return 'full'; S.gold -= c; it.sold = true; S.give(it.id); return 'ok'; };
    S.worth = u => UNITS[u.id].cost * [0, 1, 3, 9][u.star];
    S.sell = id => { const u = S.units.find(v => v.uid === id); if (!u) return 0; const g = S.worth(u); S.units = S.units.filter(v => v !== u); S.gold += g; say({ t: 'sell', u: id, g }); return g; };
    S.roll = () => { if (S.gold < K.roll) return false; S.gold -= K.roll; S.stock(); return true; };
    S.widen = () => { if (S.size >= K.top) return 'top'; if (S.gold < S.price) return 'poor'; S.gold -= S.price; S.size++; S.price = K.widen[S.size] || 0; say({ t: 'widen', n: S.size }); return 'ok'; };
    // 옮기기: 자리에 다른 말이 있으면 맞바꾼다. 판이 꽉 찼으면 대기석에서 못 올린다
    S.move = (id, to) => {
      const u = S.units.find(v => v.uid === id); if (!u) return 'none'; const was = { at: u.at, slot: u.slot, c: u.c, r: u.r }, dst = to.at === 'b' ? { at: 'b', slot: to.slot, c: undefined, r: undefined } : { at: 'g', slot: undefined, c: to.c, r: to.r }; if (to.at === 'g' && (to.r < 3 || !inside(to.c, to.r))) return 'none';
      const o2 = here(Object.assign({ uid: -1 }, dst)); if (o2 === u) return 'same'; if (to.at === 'g' && was.at === 'b' && !o2 && S.room() <= 0) return 'full'; Object.assign(u, dst); if (o2) Object.assign(o2, was); say({ t: 'put', u: u.uid, at: u.at, swap: o2 ? o2.uid : 0 }); return 'ok';
    };
    // 어디에 두면 좋은가: 손 경락은 뒤, 발 경락은 앞. 유주로 이어지는 빈칸이 있으면 그리로
    S.spot = id => { const u = UNITS[id], B = S.board(), free = []; for (let r = 3; r < 6; r++) for (let c = 0; c < W; c++) if (!B.some(v => v.c === c && v.r === r)) free.push({ c, r }); const val = p => { const lk = B.filter(v => dist(v, p) === 1 && (UNITS[v.id].next === id || u.next === v.id)).length; return (u.hand ? (p.r === 5 ? 3 : p.r === 4 ? 1.5 : 0) : (p.r === 3 ? 3 : p.r === 4 ? 2 : 0)) + lk * 2 - Math.abs(p.c - 3) * .3; }; return free.sort((a, b) => val(b) - val(a))[0]; };
    S.fill = () => { const put = []; for (const u of S.bench().sort((a, b) => S.worth(b) - S.worth(a) || a.slot - b.slot)) { if (S.room() <= 0) break; if (S.board().some(v => v.id === u.id) && S.bench().some(v => !S.board().some(w => w.id === v.id) && v !== u)) continue; const p = S.spot(u.id); if (!p) break; S.move(u.uid, { at: 'g', c: p.c, r: p.r }); put.push(u.uid); } return put; };
    S.fight = q => { S.fills = S.fill(); S.F = fight(S.board().map(u => ({ uid: u.uid, id: u.id, star: u.star, c: u.c, r: u.r })), S.foes(), { seed: seed + S.fights * 31 + S.round, quiet: q }); return S.F; };
    // 싸움 뒤 셈: 지면 1 + 남은 적의 수(큰 것은 셋)만큼 正氣가 준다. 마지막 판은 이길 때까지 다시
    S.settle = () => {
      const F = S.F, win = F.win; S.fights++; S.best = Math.max(S.best, F.best); let lost = 0; if (win) { S.wins++; S.streak = Math.max(1, S.streak + 1); } else { S.streak = Math.min(-1, S.streak - 1); lost = 1 + F.units.filter(u => u.side && !u.dead).reduce((a, u) => a + (u.big ? 3 : 1), 0); S.hp = Math.max(0, S.hp - lost); }
      const done = S.round, bank = Math.min(K.bank, Math.floor(S.gold / 10)), pay = K.income + bank + (win ? K.win : 0), out = { win, lost, round: done, income: K.income, bank, bonus: win ? K.win : 0, pay };
      if (S.hp <= 0) { S.over = true; } else if (win && S.last()) { S.over = S.won = true; } else { if (win || !S.last()) S.round++; S.gold += pay; if (S.size < K.top) S.price = Math.max(1, S.price - 1); S.stock(); }
      S.F = null; say(Object.assign({ t: 'settle' }, out)); return out;
    };
    // 덤: 3 · 6번째 싸움 뒤에 셋 가운데 하나. 맞히면 그 말을 별 둘로, 틀려도 맞는 말을 별 하나로 받는다
    S.gift = () => {
      const G = rng(seed + S.round * 313 + 7), top = S.round > 4 ? 3 : 2, mine = [...new Set(S.units.map(u => u.id))], kinds = shuffle(S.round > 4 ? ['own', 'six', 'next', 'in'] : ['next', 'in', 'own'], G);
      for (const k of [...kinds, 'next']) {
        const from = shuffle(k === 'own' ? ORDER.filter(id => UNITS[id].own) : mine.length ? mine : ORDER, G), ans = id => k === 'own' ? id : k === 'next' ? UNITS[id].next : PAIRS.filter(p => p.k === k && (p.a === id || p.b === id)).map(p => p.a === id ? p.b : p.a)[0];
        const id = from.find(f => ans(f) && UNITS[ans(f)].cost <= top && (k === 'own' || !mine.includes(ans(f)))) || from.find(f => ans(f) && UNITS[ans(f)].cost <= top); if (!id) continue;
        const a = ans(id), u = UNITS[a], near = shuffle(ORDER.filter(x => x !== a && x !== id && (UNITS[x].row === u.row || UNITS[x].col === u.col || (k === 'own' && UNITS[x].own))), G).slice(0, 2); return { k, of: k === 'own' ? '' : id, own: k === 'own' ? u.own : '', a, opts: shuffle([a, ...near], G) };
      }
    };
    S.open = (g, pick) => { const ok = pick === g.a; let u = S.give(g.a, ok ? 2 : 1); if (!u) { S.gold += UNITS[g.a].cost * (ok ? 3 : 1); } say({ t: 'gift', ok, id: g.a, full: !u }); return ok; };
    S.due = () => !S.over && (S.fights === 3 || S.fights === 6);
    S.stock(o.first); return S;
  }
  return { K, W, H, BENCH, ROW, LEVEL, rng, key, dist, around, at, inside, synergy, links, longest, stats, fight, wave, run, shuffle, pickOf };
})();
