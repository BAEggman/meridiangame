/* 정기호 — 규칙. 화면 없이 돈다. 배의 상태(S)는 그대로 저장할 수 있는 자료이고, CORE.step 이 시간을 흘리며 CORE.act 가 시킨 일을 한다.
   일어난 일은 S.f.ev 에 쌓이고 화면(app.js)이 가져가서 보여 준다. 가상 놀이꾼 · 길잡이 · 힌트가 모두 CORE.think 하나를 쓴다. */
const CORE = (() => {
  'use strict';
  const { ORDER, UNITS, PAIR, OWN, NEEDLE, GUNS, CREW, HOLES, WELLS, FOES, FIGHTS, MAP } = DATA, OWNS = Object.keys(OWN);
  const LEVEL = { easy: { n: '쉬움', foe: .8, t: '단서 하나가 함께 나오고, 맞는 침이 빛납니다' }, mid: { n: '보통', foe: 1, t: '증상만 보고 방을 찾습니다' }, hard: { n: '어려움', foe: 1.18, t: '방 이름이 가려집니다' } };
  // 고칠 숫자는 모두 여기
  const K = {
    hp: 40, gold: 3, pool: 4,            // 正氣 · 금침 · 처음 나눠 넣을 氣
    hit: 2, bone: .5, leak: 6, burn: 5, creep: 10, // 한 발의 피해 · 骨 한 칸이 덜어 주는 몫 · 臟이 앓을 때 正氣가 새는 간격(초) · 불이 태우는 간격 · 불이 번지는 데 걸리는 때
    hop: 1.7, need: 12, sap: 3,          // 經氣가 한 방을 가는 때 · 침 하나를 채우는 氣 · 逆氣而泄이 빼 가는 氣
    work: 6, fresh: 12, walk: 2.4,     // 병 하나를 고치는 때 · 郄이 급하다고 보는 때 · 걸음(칸/초)
    show: 16, spread: 30,                // 병든 방이 저절로 드러나는 때 · 表裏 짝으로 번지는 때
    guard: 22, blood: .4, cool: 7,        // 방패 한 겹이 차는 때 · 多血 방에서 낫는 正氣 · 津이 불 하나를 끄는 때
    crowd: .34,                          // 무기가 하나 늘 때마다 저마다 느려지는 몫
    fly: 1.3, dart: .55,                 // 병이 날아오는 때 · 침이 날아가는 때
    ease: .12,                           // 진 싸움을 다시 할 때마다 적이 느려지는 몫
    push: .35, nudge: .2, off: 2.5,      // 맞는 침 · 안 맞는 침이 무기를 늦추는 만큼(장전의 몫) · 맞는 침에 잠깐 멎는 때
  };
  // ---------- 배의 길 ----------
  const CX = [-3.6, -1.9, 0, 1.9, 3.6], RZ = [-1.7, 0, 1.7], EX = 4.8, EZ = 2.88, P = {}, NEAR = {};
  ORDER.forEach(id => { P[id] = { x: CX[UNITS[id].col], z: RZ[UNITS[id].row] }; }); [0, 1, 2].forEach(r => { P['h' + r] = { x: 0, z: RZ[r] }; P['a' + r] = { x: -EX, z: RZ[r] }; P['b' + r] = { x: EX, z: RZ[r] }; });
  Object.assign(P, { a3: { x: -EX, z: -EZ }, b3: { x: EX, z: -EZ }, a4: { x: -EX, z: EZ }, b4: { x: EX, z: EZ } }); const join = (a, b) => { const d = Math.hypot(P[a].x - P[b].x, P[a].z - P[b].z); (NEAR[a] = NEAR[a] || []).push([b, d]); (NEAR[b] = NEAR[b] || []).push([a, d]); };
  const at = (c, r) => ORDER.find(id => UNITS[id].col === c && UNITS[id].row === r);
  for (let r = 0; r < 3; r++) { join('a' + r, at(0, r)); join(at(0, r), at(1, r)); join(at(1, r), 'h' + r); join('h' + r, at(3, r)); join(at(3, r), at(4, r)); join(at(4, r), 'b' + r); if (r) { join('h' + r, 'h' + (r - 1)); join('a' + r, 'a' + (r - 1)); join('b' + r, 'b' + (r - 1)); } }
  join('a0', 'a3'); join('a3', 'b3'); join('b3', 'b0'); join('a2', 'a4'); join('a4', 'b4'); join('b4', 'b2');
  const memo = {};
  function route(a, b) {      // 가장 짧은 길(지나는 자리들)
    const key = a + b; if (memo[key]) return memo[key]; const D = { [a]: 0 }, from = {}, left = new Set(Object.keys(P));
    while (left.size) { let u = null; for (const n of left) if (D[n] !== undefined && (u === null || D[n] < D[u])) u = n; if (u === null || u === b) break; left.delete(u); for (const [v, d] of NEAR[u]) if (D[v] === undefined || D[u] + d < D[v] - 1e-9) { D[v] = D[u] + d; from[v] = u; } }
    const w = [b]; while (w[0] !== a) w.unshift(from[w[0]]); return memo[key] = { path: w, len: D[b] };
  }
  // 經氣가 지나는 길: 방 → 다음 방. 陰 → 陽 은 손끝, 陽 → 陽 은 머리(배 둘레), 陽 → 陰 은 발끝, 陰 → 陰 은 가슴
  const FLOW = {}; ORDER.forEach(id => {
    const u = UNITS[id], v = UNITS[u.next], a = P[id], b = P[u.next]; let pts;
    if (u.yin && !v.yin || !u.yin && v.yin) pts = [a, b]; else if (u.yin) pts = [a, { x: -.55, z: a.z }, { x: .55, z: b.z }, b]; else { const z = u.row === 2 ? EZ : -EZ - (u.row === 1 ? .2 : 0), o = u.row === 1 ? .16 : 0; pts = [a, { x: EX + o, z: a.z }, { x: EX + o, z }, { x: -EX - o, z }, { x: -EX - o, z: b.z }, b]; }
    let L = 0; const seg = [0]; for (let i = 1; i < pts.length; i++) seg.push(L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); FLOW[id] = { pts, seg, len: L, chest: u.yin && v.yin };
  });
  const along = (id, k) => { const f = FLOW[id], d = k * f.len; let i = 1; while (i < f.seg.length - 1 && f.seg[i] < d) i++; const a = f.pts[i - 1], b = f.pts[i], q = (d - f.seg[i - 1]) / (f.seg[i] - f.seg[i - 1] || 1); return { x: a.x + (b.x - a.x) * q, z: a.z + (b.z - a.z) * q }; };
  const BESIDE = {}; ORDER.forEach(id => { BESIDE[id] = ORDER.filter(o => PAIR[id] === o || (UNITS[o].col === UNITS[id].col && Math.abs(UNITS[o].row - UNITS[id].row) === 1)); });

  // ---------- 한 항해 ----------
  const rnd = S => (S.r = S.r * 48271 % 2147483647) / 2147483647, pick = (S, a) => a[Math.floor(rnd(S) * a.length)], clone = o => JSON.parse(JSON.stringify(o));
  // full 이면 처음부터 기능 일곱 · 八會穴 여덟을 모두 쓴다. 아니면 싸움마다 조금씩 연다
  function run(o = {}) {
    const S = { v: 1, level: LEVEL[o.level] ? o.level : 'mid', r: ((o.seed || 1) * 7919 % 2147483646) + 1, hp: K.hp, max: K.hp, gold: K.gold, pool: o.full ? K.pool + 3 : K.pool, pw: {}, full: !!o.full, col: 0, way: [], wells: [], mode: 'map', fights: 0, f: null, log: { room: {}, miss: 0, clue: 0, hole: {}, right: 0, wrong: 0, last: {} } };
    OWNS.forEach(k => { S.pw[k] = 0; }); Object.assign(S.pw, o.full ? { 氣: 2, 筋: 2, 血: 1, 津: 1, 脈: 1 } : { 氣: 2, 筋: 2 }); return S;
  }
  const stage = S => S.full ? 9 : S.fights, opens = S => stage(S) >= 2 ? OWNS : stage(S) >= 1 ? ['氣', '筋', '血', '津'] : ['氣', '筋'], holes = S => stage(S) >= 2 ? Object.keys(HOLES) : stage(S) >= 1 ? ['章門', '中脘', '膻中', '膈兪'] : [];
  const has = (S, w) => S.wells.includes(w), used = S => OWNS.reduce((a, k) => a + S.pw[k], 0), spare = S => S.pool - used(S);
  const eff = (S, k) => S.f && S.f.rooms[OWN[k].id].sick ? 0 : S.pw[k];      // 지금 살아 있는 칸 수
  function begin(S, kind, o = {}) {
    const F = FIGHTS[kind], q = LEVEL[S.level].foe * F.q / (1 + (S.again || 0) * K.ease); S.mode = 'fight';      // 다시 할 때마다 적이 조금씩 느려진다
    S.f = { kind, hp: F.hp, max: F.hp, t: 0, over: '', hp0: S.hp, only: o.only || null, script: o.script || [], hold: !!o.hold, guns: F.guns.map((k, i) => ({ k, cd: GUNS[k].cd / q * (1 + (F.guns.length - 2) * K.crowd), t: 0, off: 0, i })), shots: [], darts: [], rooms: {}, cards: [], crew: Object.keys(CREW).map((id, i) => ({ id, at: 'h' + i, x: 0, z: RZ[i], path: [], to: '', look: 0, job: '' })), bead: { i: 0, k: 0, stop: '' }, nd: {}, lay: 0, layT: 0, cool: 0, fx: { chest: 0, heavy: 0, calm: 0, rush: 0 }, ev: [], n: 0 };
    ORDER.forEach(id => { S.f.rooms[id] = { sick: 0, load: 0, age: 0, seen: 0, say: 0, clue: 0, done: -99, fire: 0, creep: 0, leak: 0, burn: 0, spread: 0 }; }); const first = F.guns.slice(0, S.pw.筋); NEEDLE.forEach(k => { S.f.nd[k] = { c: 0, on: first.includes(k) }; }); S.f.guns.forEach((g, i) => { g.t = g.cd * (.45 - i * .13); }); S.f.lay = eff(S, '氣'); return S.f;
  }
  const ev = (S, t, o) => { S.f.ev.push(Object.assign({ t }, o)); }, hurt = (S, n, why) => { if (n <= 0 || S.f.fx.calm > 0) return 0; S.hp = Math.max(0, S.hp - n); ev(S, 'hp', { n: -n, why }); return n; }, mend = (S, n) => { const a = S.hp; S.hp = Math.min(S.max, S.hp + n); if (Math.floor(S.hp) > Math.floor(a)) ev(S, 'hp', { n: Math.floor(S.hp) - Math.floor(a) }); };
  function fall(S, id, o = {}) {      // 방 하나가 병든다
    const f = S.f, r = f.rooms[id], u = UNITS[id], L = S.log; if (r.sick) return false; const say = o.say !== undefined ? o.say : ((L.last[id] === undefined ? Math.floor(rnd(S) * u.say.length) : L.last[id] + 1) % u.say.length); L.last[id] = say;
    Object.assign(r, { sick: 1, load: K.work, full: K.work, age: 0, seen: 0, say, clue: S.level === 'easy' ? 1 : 0, leak: 0, spread: 0 }); f.cards.push(id); f.n++; const g = L.room[id] || (L.room[id] = { n: 0, ok: 0, late: 0 }); g.n++; ev(S, 'card', { id, say, from: o.from }); return true;
  }
  const reveal = (S, id, how) => { const r = S.f.rooms[id]; if (!r.sick || r.seen) return; r.seen = 1; const g = S.log.room[id]; if (how === 'crew' && r.clue <= (S.level === 'easy' ? 1 : 0)) g.ok++; else if (how !== 'hole') g.late++; ev(S, 'show', { id, how }); };
  function cure(S, id, by) {
    const f = S.f, r = f.rooms[id]; if (!r.sick) return; r.sick = 0; r.load = 0; r.seen = 0; r.clue = 0; r.done = f.t; f.cards = f.cards.filter(c => c !== id); const pt = by && CREW[by] ? UNITS[id][CREW[by].f] : null; ev(S, 'cure', { id, by, pt });
    if (by === 'lak' && f.rooms[PAIR[id]].sick) { reveal(S, PAIR[id], 'hole'); cure(S, PAIR[id], 'pair'); } if (f.bead.stop === id) { f.bead.stop = ''; f.bead.k = 0; ev(S, 'free', { id }); flood(S, id); }
  }
  const live = S => { const n = eff(S, '筋'); return NEEDLE.filter(k => S.f.nd[k].on).slice(0, n); };      // 지금 차고 있는 침
  function flood(S, id) {      // 經氣가 방에 들어왔다: 침이 차고 血이 돈다
    const f = S.f, u = UNITS[id], got = []; for (const k of live(S)) { const n = f.nd[k], a = n.c; n.c = Math.min(K.need, n.c + u.gi); if (n.c > a) got.push(k); if (a < K.need && n.c >= K.need) ev(S, 'full', { k }); }
    const b = eff(S, '血'); if (b && u.hyeol > 1 && S.hp < S.max) mend(S, K.blood * b); ev(S, 'bead', { id, got });
  }
  function target(S) {
    const f = S.f; while (f.script.length) { const s = f.script.shift(); if (!f.rooms[s.id].sick) return s; } const aim = FOES[f.kind].aim, ls = ORDER.filter(id => !f.rooms[id].sick && !f.shots.some(s => s.id === id) && (!f.only || f.only.includes(id))); if (!ls.length) return null;
    const w = ls.map(id => (aim === 'any' ? 1 : (aim === 'yin') === UNITS[id].yin ? 4 : .8) * (f.last === id ? .15 : 1) * (S.log.room[id] ? 1 : 1.6)); let q = rnd(S) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < ls.length; i++) if ((q -= w[i]) <= 0) { f.last = ls[i]; return { id: ls[i] }; } return { id: ls[0] };
  }
  const shoot = (S, g, wait) => { const s = target(S); if (s) { S.f.shots.push({ k: g.k, g: g.i, id: s.id, say: s.say, t: -(wait || 0) }); ev(S, 'shot', { k: g.k, g: g.i, wait: wait || 0 }); } };
  function land(S, s) {      // 날아온 병이 닿았다
    const f = S.f; if (f.lay > 0) { f.lay--; f.layT = 0; return ev(S, 'block', { k: s.k }); } const id = f.rooms[s.id].sick ? (target(S) || {}).id : s.id; hurt(S, Math.max(0, K.hit - K.bone * eff(S, '骨')), 'hit'); ev(S, 'land', { k: s.k, id }); if (!id) return; fall(S, id, { say: s.say, from: s.k });
    if (s.k === '井') f.fx.chest = 8; else if (s.k === '滎') { f.rooms[id].fire = 1; f.rooms[id].creep = 0; ev(S, 'fire', { id }); } else if (s.k === '兪') f.fx.heavy = 10; else if (s.k === '合') NEEDLE.forEach(k => { f.nd[k].c = Math.max(0, f.nd[k].c - K.sap); });
  }
  const rate = (S, c, id) => { const u = UNITS[id], r = S.f.rooms[id]; return (c.id === 'won' && u.jang ? 2 : 1) * (c.id === 'geuk' && r.age < K.fresh ? 3 : 1) * (u.yin ? has(S, '列缺') ? 2 : 1 : has(S, '後谿') ? 2 : 1); };
  const speed = S => K.walk * (1 + .4 * eff(S, '液')) * (has(S, '申脈') ? 1.4 : 1) * (S.f.fx.heavy > 0 ? .5 : 1);

  function step(S, dt) {
    const f = S.f; if (!f || f.over) return; f.t += dt; for (const k in f.fx) if (f.fx[k] > 0) f.fx[k] = Math.max(0, f.fx[k] - dt);
    // 침의
    const v = speed(S); for (const c of f.crew) {
      let go = v * dt; while (c.path.length && go > 0) { const n = P[c.path[0]], d = Math.hypot(n.x - c.x, n.z - c.z); if (d <= go) { c.x = n.x; c.z = n.z; c.at = c.path.shift(); go -= d; if (!c.path.length) { c.look = 0; c.job = ''; } } else { c.x += (n.x - c.x) / d * go; c.z += (n.z - c.z) / d * go; go = 0; } }
      if (c.path.length || !UNITS[c.at]) { if (!c.path.length) c.job = ''; continue; } const id = c.at, r = f.rooms[id];
      if (r.fire > 0) { c.job = 'fire'; r.fire -= dt / 2.2; if (r.fire <= 0) { r.fire = 0; ev(S, 'out', { id }); } } else if (r.sick) { if (!r.seen) { c.look += dt; c.job = 'look'; if (c.look > .5) reveal(S, id, 'crew'); } else { c.job = 'cure'; c.miss = ''; r.load -= dt * rate(S, c, id); if (r.load <= 0) { c.job = ''; cure(S, id, c.id); } } } else if (c.to === id && c.look >= 0) { c.job = 'look'; c.look += dt; if (c.look > .7) { c.look = -1; c.job = ''; if (!c.fire && !(r.done > f.t - 6)) {      // 방금 나은 방에는 「멀쩡하다」고 하지 않는다
 if (f.cards.some(x => !f.rooms[x].seen)) S.log.miss++; ev(S, 'fine', { id, c: c.id }); } } } else c.job = '';
    }
    // 방
    let burn = 0; for (const id of ORDER) {
      const r = f.rooms[id]; if (r.sick) { r.age += dt; if (has(S, '內關') && UNITS[id].yin) { r.load -= dt * .22; if (r.load <= 0) { cure(S, id, 'well'); continue; } } if (r.age > K.show) reveal(S, id, 'late'); if (UNITS[id].jang && (r.leak += dt) > K.leak) { r.leak = 0; hurt(S, 1, 'leak'); ev(S, 'leak', { id }); } if (r.age > K.spread && !r.spread) { r.spread = 1; if (!has(S, '足臨泣') && !UNITS[id].yin && !f.rooms[PAIR[id]].sick && !f.only) { ev(S, 'spread', { id, to: PAIR[id] }); fall(S, PAIR[id]); } } }
      if (r.fire > 0) { burn++; if ((r.burn += dt) > K.burn) { r.burn = 0; hurt(S, 1, 'burn'); } if ((r.creep += dt) > K.creep) { r.creep = 0; if (!has(S, '足臨泣')) { const n = pick(S, BESIDE[id]); if (!f.rooms[n].fire) { f.rooms[n].fire = 1; f.rooms[n].creep = 0; ev(S, 'fire', { id: n, from: id }); } } } }
    }
    const jin = eff(S, '津'); if (burn && jin) { f.cool += dt * jin; if (f.cool > K.cool) { f.cool = 0; const id = ORDER.find(x => f.rooms[x].fire > 0); f.rooms[id].fire = 0; ev(S, 'out', { id, by: '津' }); } } else f.cool = 0;
    // 經氣
    const b = f.bead, rush = f.fx.rush > 0; if (b.stop && rush) { b.stop = ''; ev(S, 'free', {}); } if (b.stop && !f.rooms[b.stop].sick) b.stop = '';
    if (!b.stop) { const id = ORDER[b.i], dam = FLOW[id].chest && f.fx.chest > 0 && !rush; b.k += dt / K.hop * (1 + .35 * eff(S, '脈')) * (rush ? 2 : 1); if (dam && b.k > .4) { if (!b.dam) ev(S, 'dam', {}); b.dam = 1; b.k = .4; } else b.dam = 0; if (b.k >= 1) { b.k -= 1; b.i = (b.i + 1) % 12; const n = ORDER[b.i]; if (f.rooms[n].sick && !rush) { b.stop = n; b.k = 0; ev(S, 'stuck', { id: n }); reveal(S, n, 'bead'); } else flood(S, n); } }
    // 방패
    const top = eff(S, '氣'); if (f.lay > top) f.lay = top; if (f.lay < top) { f.layT += dt * (has(S, '外關') ? 2 : 1); if (f.layT > K.guard) { f.layT = 0; f.lay++; ev(S, 'lay', {}); } } else f.layT = 0;
    // 적의 무기
    if (!f.hold) for (const g of f.guns) { if (g.off > 0) { g.off = Math.max(0, g.off - dt); continue; } g.t += dt; if (g.t >= g.cd) { g.t = 0; shoot(S, g); if (g.k === '經') shoot(S, g, .7); } }
    for (const s of f.shots.slice()) { s.t += dt; if (s.t >= K.fly) { f.shots.splice(f.shots.indexOf(s), 1); land(S, s); } }
    for (const d of f.darts.slice()) { d.t += dt; if (d.t < K.dart) continue; f.darts.splice(f.darts.indexOf(d), 1); const g = f.guns[d.g], ok = g.k === d.k, n = ok ? 2 : 1; f.hp = Math.max(0, f.hp - n); g.t = Math.max(0, g.t - g.cd * (ok ? K.push : K.nudge)); if (ok) { g.off = K.off; S.log.right++; } else S.log.wrong++; ev(S, 'hit', { k: d.k, g: d.g, ok, n }); }
    if (S.hp <= 0) { f.over = 'lose'; ev(S, 'lose', {}); } else if (f.hp <= 0) { f.over = 'win'; f.shots = []; S.fights++; S.again = 0; if (has(S, '照海')) mend(S, 6); ev(S, 'win', {}); }
  }

  // ---------- 시키는 일 ----------
  const ACT = {
    go(S, a) { const c = S.f.crew.find(x => x.id === a.c); if (!c || !P[a.to]) return false; const from = c.path.length ? c.path[0] : c.at; c.to = a.to; c.look = 0; c.job = ''; c.fire = S.f.rooms[a.to] && S.f.rooms[a.to].fire > 0; if (!c.path.length && c.at === a.to) return true; const w = route(from, a.to).path.slice(); if (!c.path.length) w.shift(); c.path = w; return true; },
    load(S, a) { const n = S.f.nd[a.n], max = Math.max(1, S.pw.筋); if (n.on) { n.on = false; return true; } const on = NEEDLE.filter(k => S.f.nd[k].on); while (on.length >= max) { const w = on.sort((x, y) => (S.f.nd[x].c >= K.need ? -1 : S.f.nd[x].c) - (S.f.nd[y].c >= K.need ? -1 : S.f.nd[y].c)).shift(); S.f.nd[w].on = false; } n.on = true; return true; },
    fire(S, a) { const n = S.f.nd[a.n], g = S.f.guns[a.g]; if (!n || !g || n.c < K.need) return false; n.c = 0; const u = UNITS[ORDER[S.f.bead.i]], pt = u.five[NEEDLE.indexOf(a.n)]; S.f.darts.push({ k: a.n, g: a.g, t: 0 }); ev(S, 'dart', { k: a.n, g: a.g, id: u.id, pt }); return true; },
    pw(S, a) { if (!opens(S).includes(a.k)) return false; const was = S.pw[a.k], n = Math.max(0, Math.min(OWN[a.k].max, a.n)), to = Math.min(n, was + spare(S)); if (to === was) return false; S.pw[a.k] = to; if (S.f && a.k === '筋') { const on = NEEDLE.filter(k => S.f.nd[k].on); if (to > was) { const more = S.f.guns.map(g => g.k).concat(NEEDLE).filter(k => !S.f.nd[k].on); while (on.length < to && more.length) { const k = more.shift(); if (!on.includes(k)) { S.f.nd[k].on = true; on.push(k); } } } else on.slice(Math.max(1, to)).forEach(k => { S.f.nd[k].on = false; }); } return true; },
    hole(S, a) {
      const f = S.f; if (S.gold < 1 || !holes(S).includes(a.id)) return false; S.gold--; S.log.hole[a.id] = (S.log.hole[a.id] || 0) + 1; ev(S, 'hole', { id: a.id }); const all = yin => ORDER.filter(id => UNITS[id].yin === yin && f.rooms[id].sick).forEach(id => { reveal(S, id, 'hole'); cure(S, id, 'hole'); });
      if (a.id === '章門') all(true); else if (a.id === '中脘') all(false); else if (a.id === '膻中') { f.lay = Math.max(f.lay, Math.max(1, eff(S, '氣'))); f.layT = 0; } else if (a.id === '膈兪') mend(S, 12); else if (a.id === '陽陵泉') NEEDLE.forEach(k => { f.nd[k].c = K.need; }); else if (a.id === '太淵') f.fx.rush = 10; else if (a.id === '大杼') f.fx.calm = 10; else ORDER.forEach(id => { const r = f.rooms[id]; if (r.sick) { reveal(S, id, 'hole'); r.load = Math.min(r.load, r.full / 2); } }); return true;
    },
    clue(S, a) { const r = S.f.rooms[a.id]; if (!r || !r.sick || r.seen || r.clue >= 2) return false; r.clue++; S.log.clue++; if (r.clue > 1) reveal(S, a.id, 'clue'); return true; },
    // 지도
    next(S, a) { const n = MAP[S.col] && MAP[S.col][a.i]; if (!n || S.mode !== 'map') return false; S.way.push(a.i); if (n.k === 'fight') begin(S, n.foe, a.o || {}); else S.mode = n.k; return true; },
    prize(S, a) { if (S.mode !== 'fight' || !S.f || S.f.over !== 'win') return false; if (a.k === 'pool') S.pool++; else if (a.k === 'gold') S.gold += 2; else S.hp = Math.min(S.max, S.hp + 12); S.gold++; sail(S); return true; },
    well(S, a) { if (S.mode !== 'well' || !WELLS[a.id]) return false; S.wells.push(a.id); if (a.id === '公孫') { S.max += 10; S.hp += 10; } sail(S); return true; },
    rest(S) { if (S.mode !== 'rest') return false; S.hp = S.max; S.gold += 2; sail(S); return true; },
    again(S) { if (!S.f || S.f.over !== 'lose') return false; const k = S.f.kind; S.hp = Math.min(S.max, Math.max(S.f.hp0, 28)); S.gold = Math.max(S.gold, 2); S.lost = (S.lost || 0) + 1; S.again = (S.again || 0) + 1; begin(S, k); return true; },
  };
  const sail = S => { if (S.f && !S.full && S.fights < 3) S.pool++; S.f = null; S.col++; S.mode = S.col >= MAP.length ? 'end' : 'map'; };
  const force = (S, id, say) => { S.f.lay = 0; S.f.shots.push({ k: '', g: 0, id, say, t: 0 }); };      // 길잡이: 방패를 지나 정해 둔 방에 정해 둔 증상으로
  const act = (S, a) => !!ACT[a.t] && (['next', 'well', 'rest', 'prize', 'again', 'pw'].includes(a.t) || (S.f && !S.f.over)) && ACT[a.t](S, a);

  // ---------- 생각: 지금 할 일 하나 ----------
  // kn 이 아는 것: room(id) 카드 → 방(모르면 null) · fit(침) 그 침이 맞는 무기 이름 · hole 八會穴을 아는가
  const KNOW = { room: id => id, fit: k => k, hole: true };
  function think(S, kn = KNOW) {
    const f = S.f; if (!f || f.over) return null; const b = f.bead, dist = id => ((UNITS[id].i - b.i - 1 + 24) % 12), need = {};
    // 앓는 방으로 침의를. 經氣가 먼저 닿을 방 · 正氣가 새는 臟부터
    const jobs = f.cards.map(id => ({ card: id, id: f.rooms[id].seen ? id : kn.room(id, f) })).filter(j => j.id && !need[j.id] && (need[j.id] = 1)); for (const id of ORDER) if (f.rooms[id].fire > 0 && !need[id]) jobs.push({ id, fire: true });
    jobs.sort((x, y) => (b.stop === y.id) - (b.stop === x.id) || !!x.fire - !!y.fire || (dist(x.id) - (UNITS[x.id].jang ? 3 : 0)) - (dist(y.id) - (UNITS[y.id].jang ? 3 : 0)));
    const sick = f.cards.length, yin = f.cards.filter(id => UNITS[id].yin).length, open = holes(S); if (kn.hole && S.gold > 0) { const use = (id, why) => open.includes(id) ? { t: 'hole', id, why } : null, h = (S.hp <= 11 && use('膈兪', '正氣가 얼마 안 남았습니다')) || (yin >= 3 && use('章門', '陰의 방(臟)이 셋이나 앓습니다')) || (sick - yin >= 3 && use('中脘', '陽의 방(腑)이 셋이나 앓습니다')); if (h) return h; }
    for (const j of jobs) {
      if (f.crew.some(c => (c.path.length ? c.to === j.id : c.at === j.id))) continue; let best = null, bt = 1e9;
      for (const c of f.crew) { const r = f.rooms[c.at], busy = c.path.length ? f.rooms[c.to] && (f.rooms[c.to].sick || f.rooms[c.to].fire) && kn.room(c.to, f) !== null : r && (r.sick && r.seen || r.fire > 0 || c.job === 'look'); if (busy) continue; const w = route(c.path[0] || c.at, j.id).len / speed(S), t = w + (j.fire ? 2 : K.work / rate(S, c, j.id)) - (c.id === 'lak' && f.rooms[PAIR[j.id]].sick ? 5 : 0); if (t < bt) { bt = t; best = c; } }
      if (best) return { t: 'go', c: best.id, to: j.id, card: j.card, fire: j.fire };
    }
    // 찬 침은 맞는 무기에. 곧 쏠 무기부터
    const soon = f.guns.filter(g => !(g.off > 0)).sort((x, y) => y.t / y.cd - x.t / x.cd); for (const k of NEEDLE) { if (f.nd[k].c < K.need) continue; const w = kn.fit(k), g = soon.find(x => x.k === w && !f.darts.some(d => d.g === x.i)); if (g && (g.t / g.cd > .3 || f.hp <= 2)) return { t: 'fire', n: k, g: g.i, ok: true }; if (f.guns.some(x => x.k === w)) continue; const o = soon[0] || f.guns[0]; return { t: 'fire', n: k, g: o.i }; }
    // 채울 침 고르기
    const cap = Math.max(1, S.pw.筋), want = NEEDLE.filter(k => f.guns.some(g => g.k === kn.fit(k)) && f.nd[k].c < K.need).sort((x, y) => f.nd[y].c - f.nd[x].c).slice(0, cap); for (const k of want) if (!f.nd[k].on) return { t: 'load', n: k };
    // 氣 나누기
    const open2 = opens(S), hot = f.guns.some(g => g.k === '滎'), plan = [['氣', 1], ['筋', 2], ['氣', 2], ['津', hot ? 1 : 0], ['血', 1], ['脈', 1], ['骨', 1], ['氣', 3], ['筋', 3], ['液', 1], ['脈', 2], ['骨', 2], ['血', 2], ['液', 2], ['津', 1], ['津', 2]].filter(x => open2.includes(x[0])), to = {}; let n = S.pool; for (const [k, q] of plan) { const have = to[k] || 0; if (q > have && n >= q - have) { n -= q - have; to[k] = q; } } for (const k of open2) if (S.pw[k] > (to[k] || 0)) return { t: 'pw', k, n: to[k] || 0 }; for (const k of open2) if (S.pw[k] < (to[k] || 0) && spare(S) > 0) return { t: 'pw', k, n: S.pw[k] + 1 };
    return null;
  }
  return { LEVEL, K, P, NEAR, FLOW, BESIDE, EX, EZ, CX, RZ, OWNS, KNOW, run, begin, step, act, force, think, route, along, eff, live, opens, holes, stage, spare, has, rate, speed, clone, rnd, pick };
})();
