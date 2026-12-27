/* 캘빈 주방 — 규칙. 그림도 소리도 모른다. 화면은 G.ev 에 쌓이는 일을 보고 움직인다.
   A 집기 · 놓기(누르고 있으면 하나씩 이어서) · X 일하기 · B 달리기. 한 손에 한 가지를 아홉 개까지 든다. */
const CORE = (() => {
  'use strict';
  const D = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const { ITEM, MAKE, CHAIN, ORDER, KIND, WAGE } = D;
  const R0 = .33, WALK = 5, DASH = 11.5, MAX = 9;
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  function game(L, o = {}) {
    const R = rng(o.seed === undefined ? 5 : o.seed), H = L.map.length, W = L.map[0].length, wx = c => c - (W - 1) / 2, wz = r => r - (H - 1) / 2;
    const G = { L, W, H, t: 0, left: L.time, state: 'run', chefs: [], me: 0, st: [], grid: [], tix: [], score: 0, streak: 0, best: 0, made: 0, sent: 0, used: { co2: 0, atp: 0, nadph: 0 }, done: 0, late: 0, wrong: [], right: 0, light: true, night: false, air: true, broken: null, ev: [], next: 3, tid: 1, count: {}, blind: !!o.blind };
    const say = (t, d) => { G.ev.push(Object.assign({ t }, d)); };
    G.take = () => { const e = G.ev; G.ev = []; return e; };

    // ---------- 부엌 짓기 ----------
    const seen = {};
    for (let r = 0; r < H; r++) { G.grid.push([]); for (let c = 0; c < W; c++) {
      const ch = L.map[r][c]; if (ch === '.' || ch === 'A' || ch === 'B') { G.grid[r].push(null); if (ch !== '.') G.chefs[ch === 'A' ? 0 : 1] = { x: wx(c), z: wz(r), vx: 0, vz: 0, fx: 0, fz: 1, hold: null, dash: 0, cool: 0, busy: null, step: 0 }; continue; }
      const type = KIND[ch], was = type === 'shelf' || type === 'hatch' || type === 'wall' ? null : (seen[ch] || []).find(s => s.tiles.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) === 1));
      if (was) { was.tiles.push([c, r]); G.grid[r].push(was); continue; }
      const s = { i: G.st.length, ch, type, tiles: [[c, r]], put: null }; (seen[ch] = seen[ch] || []).push(s); G.st.push(s); G.grid[r].push(s);
    } }
    for (const s of G.st) {
      s.x = s.tiles.reduce((a, t) => a + wx(t[0]), 0) / s.tiles.length; s.z = s.tiles.reduce((a, t) => a + wz(t[1]), 0) / s.tiles.length; s.long = s.tiles.length > 1 ? (s.tiles[0][1] === s.tiles[1][1] ? 'x' : 'z') : '';
      // 요리사가 서는 쪽: 붙은 바닥이 많은 쪽을 본다
      const open = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => [a, b, s.tiles.filter(([c, r]) => { const q = G.grid[r + b]; return q && c + a >= 0 && c + a < W && q[c + a] === null; }).length]).sort((p, q) => q[2] - p[2])[0]; s.nx = open[2] ? open[0] : 0; s.nz = open[2] ? open[1] : 1;
      if (MAKE[s.type]) Object.assign(s, { make: MAKE[s.type], step: 0, in: {}, keep: [], out: [], back: [], run: 0, prog: 0, lock: 0, show: !G.blind, err: null });
      if (s.type === 'atp') Object.assign(s, { give: 'atp', from: 'adp', cap: 12, stock: 12, q: 0, qt: 0 }); if (s.type === 'nad') Object.assign(s, { give: 'nadph', from: 'nadp', cap: L.two ? 12 : 9, stock: L.two ? 12 : 9, q: 0, qt: 0 });
      if (s.type === 'air') s.give = 'co2'; if (s.type === 'starch') Object.assign(s, { give: 'pep', home: 'pyr' }); if (ITEM[s.type] && ITEM[s.type].part) s.give = s.type; if (s.type === 'vac') Object.assign(s, { store: 'mal', stock: 0, cap: 9 });
    }
    G.at = type => G.st.filter(s => s.type === type);
    // 어느 요리사가 닿는 조리대인가(방이 갈라져 있을 때)
    G.chefs.forEach((ch, i) => { const c0 = Math.round(ch.x + (W - 1) / 2), r0 = Math.round(ch.z + (H - 1) / 2), q = [[c0, r0]], was = new Set([c0 + ',' + r0]); while (q.length) { const [c, r] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + a, y = r + b, k = x + ',' + y; if (x < 0 || y < 0 || x >= W || y >= H || was.has(k)) continue; was.add(k); const s = G.grid[y][x]; if (s) (s.who = s.who || {})[i] = true; else q.push([x, y]); } } });
    const pot = G.at('pot')[0]; if (pot) for (let i = 0; i < (L.sets || 1); i++) pot.out.push({ k: 'rubp', n: 3 }); if (L.start && L.start.pep) G.at('ppdk')[0].out = [{ k: 'pep', n: L.start.pep }];
    if (L.night) { G.night = L.night.first === 'night'; G.light = !G.night; G.air = G.night; G.phase = L.night[G.night ? 'night' : 'day']; } else if (L.air) G.phase = L.air.first;
    if (L.two) G.at('atp').forEach(s => { if (s.who && s.who[0]) s.free = true; });      // PEP 를 되살릴 때는 AMP 가 나와 돌려놓을 ADP 가 없다. 엽육세포의 ATP 는 떨어지지 않게 둔다
    G.breaks = (L.breaks || []).map(b => ({ part: b[0], at: b[1] }));

    // ---------- 보는 것 ----------
    const solid = (c, r) => r < 0 || c < 0 || r >= H || c >= W || G.grid[r][c] !== null;
    G.solid = solid; G.wx = wx; G.wz = wz;
    // 요리사 앞에 있는 조리대: 바라보는 쪽 반 걸음 앞 점에 가장 가까운 칸. 모서리 건너 칸은 잡지 않는다
    G.aim = ch => {
      const px = ch.x + ch.fx * .62, pz = ch.z + ch.fz * .62, c0 = Math.round(ch.x + (W - 1) / 2), r0 = Math.round(ch.z + (H - 1) / 2); let best = null, bs = .4;
      for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
        const s = G.grid[r] && G.grid[r][c]; if (!s || s.type === 'wall') continue; const x = wx(c), z = wz(r), gap = (a, b) => Math.hypot(a - Math.max(x - .5, Math.min(x + .5, a)), b - Math.max(z - .5, Math.min(z + .5, b)));
        if (gap(ch.x, ch.z) > .7) continue; const d = gap(px, pz) + (c !== c0 && r !== r0 ? .12 : 0) + Math.hypot(x - px, z - pz) * .02; if (d < bs) { bs = d; best = s; }
      }
      return best;
    };
    const stepOf = s => s.make.steps[s.step];
    const open = () => G.tix.filter(t => t.got < ORDER[t.k].need).sort((a, b) => a.t - b.t);
    G.all = k => { let n = 0; for (const c of G.chefs) if (c.hold && c.hold.k === k) n += c.hold.n; for (const s of G.st) { if (s.put && s.put.k === k) n += s.put.n; if (s.make) { n += s.in[k] || 0; [...s.keep, ...s.out, ...s.back].forEach(q => { if (q.k === k) n += q.n; }); } if (s.store === k) n += s.stock; } return n; };

    // ---------- 틀림 ----------
    const slip = (s, key, k, want, text) => { G.streak = 0; G.wrong.push({ key, k, want, type: s ? s.type : '' }); if (s && s.make) { s.lock = 1.1; s.show = true; } say('oops', { st: s ? s.i : -1, key, k, want, text }); };
    const well = (key, text, pay, st, hint) => { G.right++; say('right', { key, text, pay: pay || 0, st, hint: !!hint, first: !(G.count[key] = (G.count[key] || 0) + 1, G.count[key] > 1) }); };

    // ---------- 집기 · 놓기 ----------
    const no = (s, why) => { say('no', { st: s ? s.i : -1, why }); return false; };
    const got = (ch, k, n, s, more) => { if (ch.hold) ch.hold.n += n; else ch.hold = { k, n }; say('pick', Object.assign({ k, n: ch.hold.n, st: s.i }, more)); return true; };
    const lose = (ch, n, s, more) => { const k = ch.hold.k; ch.hold.n -= n; const left = ch.hold.n; if (left <= 0) ch.hold = null; say('put', Object.assign({ k, n, left, st: s.i }, more)); return true; };
    // rep: 누르고 있어서 이어지는 것인가. 접시째 들고 놓는 일은 이어지지 않는다
    G.act = (ch, rep) => {
      const s = G.aim(ch), h = ch.hold; if (!s) return rep ? false : no(null, 'none');
      if (s.type === 'shelf' || s.type === 'hatch') {
        if (rep) return false; if (!h) { if (!s.put) return no(s, 'empty'); const p = s.put; s.put = null; ch.hold = p; say('pick', { k: p.k, n: p.n, st: s.i, tray: 1 }); return true; }
        if (!s.put) { s.put = h; ch.hold = null; say('put', { k: h.k, n: h.n, left: 0, st: s.i, tray: 1 }); return true; }
        if (s.put.k === h.k && s.put.n + h.n <= MAX) { s.put.n += h.n; ch.hold = null; say('put', { k: h.k, n: h.n, left: 0, st: s.i, tray: 1 }); return true; } return no(s, 'full');
      }
      if (s.give) {
        const k = s.type === 'air' ? (G.air ? 'co2' : L.night ? null : 'o2') : s.give;
        if (s.from && h && h.k === s.from) { s.q += 1; return lose(ch, 1, s, { back: 1 }); }                                   // 빈 것 돌려놓기
        if (s.home && h && h.k === s.home) return lose(ch, h.n, s, { back: 1 });                                                 // 피루브산은 녹말로 돌아간다
        if (h && h.k !== k) { if (!rep && h.k === s.give && s.type === 'air') return lose(ch, h.n, s, { back: 1 }); return rep ? false : no(s, ITEM[h.k].empty || ITEM[h.k].part ? 'home' : 'hand'); }
        if (!k) return rep ? false : no(s, 'shut'); if (h && h.n >= MAX) return rep ? false : no(s, 'max'); if (ITEM[k].part && h) return false;
        if (s.from && !G.light && L.night) return rep ? false : no(s, 'dark'); if (s.from && G.broken) return rep ? false : no(s, 'broken');
        if (s.stock !== undefined && !L.auto && !s.free) { if (s.stock < 1) return rep ? false : no(s, 'dry'); s.stock--; }
        return got(ch, k, 1, s);
      }
      if (s.store) {
        if (h) { if (h.k !== s.store) return rep ? false : no(s, 'home'); if (s.stock >= s.cap) return no(s, 'full'); s.stock++; return lose(ch, 1, s); }
        if (rep) return false; if (!s.stock) return no(s, 'empty'); if (G.night) return no(s, 'night'); const n = Math.min(3, s.stock); s.stock -= n; return got(ch, s.store, n, s, { tray: 1 });
      }
      if (s.type === 'serve') {
        if (!h || h.k !== 'g3p') return rep ? false : no(s, h ? 'home' : 'empty'); const t = open()[0]; if (!t) return rep ? false : no(s, 'order');
        if (!L.two && !L.night && Math.floor(G.made / 6) - G.sent < 1) { if (!rep) slip(null, 'one', 'g3p', 1, 'G3P 여섯 개 가운데 하나만 내보낸다. 다섯은 RuBP로 돌아간다'); return false; }
        G.sent++; t.got++; lose(ch, 1, s, { serve: 1 }); if (!L.two && !L.night) well('one', 'G3P 6 → 하나는 나가고 다섯은 RuBP로');
        if (t.got >= ORDER[t.k].need) { G.streak = Math.min(4, G.streak + 1); G.best = Math.max(G.best, G.streak); const q = ORDER[t.k], tip = Math.round(q.tip * Math.max(0, t.t / t.T)) * G.streak, pay = q.pay + tip; G.score += pay; G.done++; G.tix.splice(G.tix.indexOf(t), 1); say('paid', { id: t.id, k: t.k, pay, tip, streak: G.streak }); if (t.k === 'glc') well('glc', '포도당 1 = G3P 2'); if (!G.tix.length) G.next = Math.min(G.next, 2.5); } else say('half', { id: t.id });
        return true;
      }
      if (s.type === 'chain') {
        if (!h || !ITEM[h.k].part) return rep ? false : no(s, G.broken ? 'part' : 'fine'); if (!G.broken) return no(s, 'fine');
        const want = G.broken.part, k = h.k; lose(ch, 1, s); if (k !== want) { slip(null, 'chain-' + want, want, 1, CHAIN[want].say); return true; } G.broken = null; G.score += 15; well('chain-' + want, CHAIN[want].say); say('fix', { part: want, pay: 15 }); return true;
      }
      if (s.make) {
        const st = stepOf(s);
        if (h) {
          if (s.run || s.lock > 0) return rep ? false : no(s, 'busy');
          const k = h.k, slot = k === 'o2' && s.type === 'rub' ? 'co2' : k;
          if (!(slot in st.need)) { if (rep) return false; if (s.type === 'grill' && k === 'nadph' && s.step === 0) { slip(s, 'order', 'nadph', 0, 'NADPH는 1,3-BPG가 된 다음에 쓴다'); return false; } if (s.type === 'grill' && k === 'atp' && s.step === 1) { slip(s, 'order', 'atp', 0, 'ATP는 이미 썼다. 이제 NADPH 차례'); return false; } return no(s, 'home'); }
          if (s.out.length && s.type !== 'pot') return rep ? false : no(s, 'tray'); if ((s.in[k] || 0) + (k === 'co2' ? s.in.o2 || 0 : k === 'o2' ? s.in.co2 || 0 : 0) >= MAX) return no(s, 'full');
          s.in[k] = (s.in[k] || 0) + 1; return lose(ch, 1, s);
        }
        if (rep || s.run) return false;
        const q = s.out.shift() || (s.back.length ? s.back.shift() : null); if (q) { ch.hold = { k: q.k, n: q.n }; say('pick', { k: q.k, n: q.n, st: s.i, tray: 1 }); return true; }
        const ks = Object.keys(s.in).filter(k => s.in[k] > 0); if (ks.length && !(s.lock > 0)) { const k = ks[ks.length - 1], n = Math.min(MAX, s.in[k]); delete s.in[k]; ch.hold = { k, n }; say('pick', { k, n, st: s.i, tray: 1, undo: 1 }); return true; }
        return no(s, 'empty');
      }
      return false;
    };

    // ---------- 일하기 ----------
    G.work = ch => {
      const s = G.aim(ch); if (!s || !s.make) return false; if (s.run || s.lock > 0) return no(s, 'busy'); if (s.out.length && s.type !== 'pot') return no(s, 'tray'); const st = stepOf(s), has = Object.keys(s.in).some(k => s.in[k] > 0); if (!has) return no(s, 'nothing');
      if (s.in.o2 > 0) { s.in = { rubp: s.in.rubp || 0 }; slip(s, 'photo', 'o2', 0, '광호흡! 루비스코가 O₂를 붙였다. ATP만 쓰고 남는 것이 없다'); s.lock = 4; say('photo', { st: s.i }); return false; }
      for (const k in st.need) if ((s.in[k] || 0) !== st.need[k]) { slip(s, st.key, k, st.need[k], `${ITEM[k].n} ${st.need[k]}개`); return false; }
      s.run = st.t; s.prog = 0; s.hint = s.show; ch.busy = st.hold ? s.i : null; for (const k of ['co2', 'atp', 'nadph']) if (st.need[k] && s.type !== 'pepc' && s.type !== 'ppdk') G.used[k] += st.need[k]; say('start', { st: s.i, key: st.key }); return true;
    };
    const finish = s => {
      const st = stepOf(s); s.run = 0; s.in = {}; s.keep = (st.keep || []).map(([k, n]) => ({ k, n })); (st.out || []).forEach(([k, n]) => s.out.push({ k, n })); if (!L.auto) (st.back || []).forEach(([k, n]) => { const q = s.back.find(b => b.k === k && b.n + n <= MAX); if (q) q.n += n; else s.back.push({ k, n }); });
      if (st.out && st.out[0][0] === 'g3p') { G.made += 6; } s.step = (s.step + 1) % s.make.steps.length; const w = WAGE[st.key] || 0; G.score += w; well(st.key, st.say, w, s.i, s.hint); s.show = !G.blind && !(G.count[s.make.steps[s.step].key] > 0); say('done', { st: s.i, key: st.key });
    };

    // 밤과 낮 · 기공이 열리고 닫히는 때를 넘긴다
    G.turn = () => { if (L.night) { G.night = !G.night; G.light = !G.night; G.air = G.night; G.phase = L.night[G.night ? 'night' : 'day']; say(G.night ? 'dusk' : 'dawn', {}); } else if (L.air) { G.air = !G.air; G.phase = L.air[G.air ? 'open' : 'shut']; say('air', { open: G.air }); } };
    G.swap = () => { if (G.chefs.length < 2) return false; G.me = 1 - G.me; say('swap', { me: G.me }); return true; };
    G.dash = ch => { if (ch.cool > 0) return false; ch.dash = .17; ch.cool = .5; say('dash', {}); return true; };

    // ---------- 한 걸음 ----------
    // inp: x z 방향(길이 1 이하) · a 누르고 있음 · aHit 방금 누름 · w 일하기 누르고 있음 · wHit 방금
    G.step = (dt, inp = {}) => {
      if (G.state !== 'run') return; const ck = inp.calm ? 0 : dt; G.t += ck; G.left = Math.max(0, G.left - ck);      // calm: 연습하는 동안 시계와 손님이 멈춘다
      G.chefs.forEach((ch, i) => {
        const me = i === G.me, ix = me ? inp.x || 0 : 0, iz = me ? inp.z || 0 : 0, m = Math.hypot(ix, iz); ch.cool = Math.max(0, ch.cool - dt); ch.dash = Math.max(0, ch.dash - dt);
        if (m > .12) { ch.fx = ix / m; ch.fz = iz / m; if (me && ch.busy !== null) ch.busy = null; }
        const v = ch.dash > 0 ? DASH : WALK, tx = ch.dash > 0 ? ch.fx * v : ix * v, tz = ch.dash > 0 ? ch.fz * v : iz * v, k = 1 - Math.exp(-dt * (ch.dash > 0 ? 40 : 20)); ch.vx += (tx - ch.vx) * k; ch.vz += (tz - ch.vz) * k;
        ch.x += ch.vx * dt; ch.z += ch.vz * dt;
        for (let n = 0; n < 2; n++) { const c0 = Math.round(ch.x + (W - 1) / 2), r0 = Math.round(ch.z + (H - 1) / 2); for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) { if (!solid(c, r)) continue; const x = wx(c), z = wz(r), px = Math.max(x - .5, Math.min(x + .5, ch.x)), pz = Math.max(z - .5, Math.min(z + .5, ch.z)), dx = ch.x - px, dz = ch.z - pz, d = Math.hypot(dx, dz); if (d < R0 && d > 1e-6) { ch.x = px + dx / d * R0; ch.z = pz + dz / d * R0; } } }
        ch.step += Math.hypot(ch.vx, ch.vz) * dt;
      });
      const ch = G.chefs[G.me];
      if (inp.dash) G.dash(ch);
      if (inp.aHit) { ch.rep = .26; ch.can = G.act(ch, false); } else if (inp.a && ch.can) { ch.rep -= dt; let n = 0; while (ch.rep <= 0 && n++ < 3) { ch.rep += .085; if (!G.act(ch, true)) { ch.can = false; break; } } } else if (!inp.a) ch.can = false;
      if (inp.wHit) G.work(ch);
      // 붙어서 하는 일: 누르고 있는 동안만 나아간다. 다른 요리사로 바꾸면 하던 일은 이어서 한다
      G.chefs.forEach((c, i) => { if (i === G.me) { const s = inp.w ? G.aim(c) : null; c.busy = s && s.make && s.run && s.make.steps[s.step].hold ? s.i : null; } });
      for (const s of G.st) {
        if (s.make) { if (s.lock > 0) { s.lock -= dt; if (s.lock <= 0) say('free', { st: s.i }); } if (s.run) { const h = stepOf(s).hold; if (!h || G.chefs.some(c => c.busy === s.i)) { s.run -= dt; s.prog = 1 - s.run / stepOf(s).t; if (s.run <= 0) finish(s); } } }
        if (s.from && s.q > 0 && G.light && !G.broken) { s.qt += dt; if (s.qt >= .42) { s.qt = 0; s.q--; s.stock = Math.min(s.cap, s.stock + 1); say('charge', { st: s.i, k: s.give }); } }
      }
      // 주문
      for (const t of G.tix.slice()) { t.t -= ck; if (t.t <= 0) { G.tix.splice(G.tix.indexOf(t), 1); G.late++; G.streak = 0; G.score = Math.max(0, G.score - 10); say('late', { id: t.id, k: t.k }); } }
      G.next -= inp.calm && G.tix.length ? 0 : dt; if (G.next <= 0 && G.left > 18 && G.tix.length < 4) { const k = L.orders[(G.tid - 1) % L.orders.length], T = L.wait * (k === 'glc' ? 1.35 : 1); G.tix.push({ id: G.tid++, k, got: 0, t: T, T }); G.next = L.gap * (.9 + R() * .2) * (k === 'glc' ? 1.3 : 1); say('order', { id: G.tid - 1, k }); }
      // 사슬 고장
      if (G.breaks.length && G.t >= G.breaks[0].at && !G.broken) { G.broken = G.breaks.shift(); say('break', { part: G.broken.part }); }
      // 기공 · 밤낮
      if (G.phase) { G.phase -= ck; if (G.phase <= 0) G.turn(); }
      if (G.left <= 0) { G.state = 'end'; say('end', { stars: G.stars() }); }
    };
    G.stars = () => L.star.filter(s => G.score >= s).length;
    return G;
  }
  return { game, rng, R0, MAX };
})();
if (typeof module !== 'undefined') module.exports = CORE;
