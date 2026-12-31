/* 장부 장기 — 입체 판. 규칙(core.js)이 알려 준 일을 보여 주기만 한다. 말 위의 이름표 · 피 · 숫자는 얇은 2D 종이(#ink)에 그린다. */
const WORLD = (() => {
  'use strict';
  const T = THREE, { UNITS, FOES } = DATA, { W, H, BENCH, ROW } = CORE, PI = Math.PI, mk = S3.make, E = S3.ease;
  const cell = (c, r) => ({ x: c + (r & 1 ? .5 : 0), z: r * ROW }), slot = i => ({ x: .25 + i, z: 5 * ROW + 1.42 });
  const BOX = { x0: -.62, x1: 7.12, z0: -.75, z1: slot(0).z + .52, y0: 0, y1: .8 }, LEAN = -.24;
  const JU_ = () => JU.unit();

  function make(st, cv) {
    const Wd = { st, box: BOX }, root = new T.Group(), units = new Map(), ctx = cv.getContext('2d'); st.scene.add(root); let t = 0, F = null, links = [], tags = true, hot = [], sel = 0, over = null, words = [], flat = [], swing = [], dem = false;
    // ---------- 바닥 · 판 · 대기석 ----------
    const M = mk(); M.box(40, .1, 40, '#28496f', { y: -.62, round: 0, r: 1 });
    M.box(8.1, .34, 5.75, '#7d4d2b', { x: 3.25, y: -.23, z: 2.5 * ROW, round: .14, r: .7 }).box(7.86, .06, 5.5, '#5d3820', { x: 3.25, y: -.05, z: 2.5 * ROW, round: .02, r: .9 });
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const p = cell(c, r), me = r > 2; M.cyl(.545, .555, .1, me ? ((c + r) % 2 ? '#efcf97' : '#e8c485') : ((c + r) % 2 ? '#c99a7c' : '#c08f71'), { x: p.x, y: -.05, z: p.z, n: 6, r: .75 }); }
    root.add(S3.mesh(M.done(), { cast: true })); const B = mk(); B.box(7.5, .22, 1.02, '#5a3a5c', { x: 3.25, y: -.25, z: slot(0).z, round: .1, r: .8 }); for (let i = 0; i < BENCH; i++) { const p = slot(i); B.cyl(.44, .45, .06, '#7b5480', { x: p.x, y: -.13, z: p.z, ry: PI / 8, n: 8, r: .85 }); } const bench = S3.mesh(B.done()); root.add(bench);
    const BY = -.1;      // 대기석은 판보다 조금 낮다
    st.shade(-1, 7.5, -1, slot(0).z + .6, [-.55, 1, .42]);

    // 여럿이 함께 쓰는 것
    const sw = (g, n, o) => { const s = S3.swarm(g, n, o); root.add(s.mesh); return s; }, bead = sw(PROPS.th('bead'), 160, { cast: false }), stars = sw(PROPS.th('star'), 60, { cast: false });
    const glow = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, toneMapped: false, depthWrite: false }), hexG = new T.RingGeometry(.44, .54, 6, 1, PI / 6); hexG.rotateX(-PI / 2);
    const hexes = {}; const hexRing = (k, color, op) => { const m = glow.clone(); m.color.set(color); m.opacity = op; hexes[k] = S3.swarm(hexG, 40, { mat: m, cast: false }); hexes[k].mesh.renderOrder = 2; root.add(hexes[k].mesh); }; hexRing('free', '#fff3c9', .55); hexRing('link', '#38e07b', .95); hexRing('over', '#ffffff', 1); hexRing('sel', '#ffcf33', 1); hexRing('hint', '#ff5a3c', 1);
    const bubble = S3.swarm(new T.SphereGeometry(.52, 22, 16), 24, { cast: false, mat: new T.MeshStandardMaterial({ color: '#bfe4ff', transparent: true, opacity: .34, roughness: .08, metalness: 0, emissive: '#4aa6ff', emissiveIntensity: .25, depthWrite: false }) }); bubble.mesh.renderOrder = 3; root.add(bubble.mesh);
    const shock = S3.swarm(PROPS.th('wave'), 12, { cast: false }); root.add(shock.mesh);
    const disc = S3.swarm(new T.CylinderGeometry(1, 1, .02, 30), 8, { cast: false, mat: new T.MeshStandardMaterial({ color: '#fffbe9', transparent: true, opacity: .8, roughness: .15 }) }); root.add(disc.mesh);
    const spark = S3.sparks(root, 420); const fly = [], waves = [], pools = [];
    const pools3 = {}; const model = (k, g) => { const p = pools3[k] || (pools3[k] = { free: [], g }); const m = p.free.pop() || S3.mesh(p.g(), { recv: false }); m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0); if (!m.parent) root.add(m); m.userData.k = k; return m; }, back = m => { m.visible = false; pools3[m.userData.k].free.push(m); };
    // 던지기: k 물건 · a → b(자리나 말) · d 초 · arc 높이 · spin 돌기 · end 닿으면
    const toss = (k, g, a, b, d, o = {}) => { const m = model(k, g); m.scale.setScalar(o.s || 1); fly.push({ m, a: Object.assign({ y: .55 }, a), b, d: Math.max(.05, d), t: -(o.wait || 0), arc: o.arc === undefined ? .35 : o.arc, spin: o.spin || 0, face: o.face, end: o.end, grow: o.grow, s: o.s || 1, ty: o.ty === undefined ? .45 : o.ty }); m.visible = !o.wait; };
    const wave = (x, z, r, d = .5) => waves.push({ x, z, r, d, t: 0 });

    // ---------- 말 ----------
    function put(uid, spec) {
      let v = units.get(uid); if (v && v.key !== spec.key) { root.remove(v.g); units.delete(uid); const old = v; v = null; spec.from = old; }
      if (!v) {
        const g = new T.Group(), foe = !!spec.kind; let h = 0; if (foe) { const m = S3.mesh(PROPS.foe(spec.kind)); g.add(m); v = { fig: m }; } else { const s = PROPS.seat(UNITS[spec.id].hue, spec.star); h = s.h; const b = S3.mesh(s.g), m = S3.mesh(PROPS.folk(spec.id)); m.position.y = h; m.rotation.x = LEAN; g.add(b, m); v = { fig: m, seat: b }; }
        const s = foe ? (spec.big ? 1.85 : 1.02) : [0, 1.08, 1.18, 1.3][spec.star]; Object.assign(v, spec, { uid, g, h, foe, s, x: 0, z: 0, y: 0, ry: 0, tr: 0, hit: 0, lunge: 0, lx: 0, lz: 0, castT: 0, pop: 0, fall: 0, bob: (uid + '').length + Math.random() * 6 }); g.scale.setScalar(s); root.add(g); units.set(uid, v); if (spec.from) { v.x = spec.from.x; v.z = spec.from.z; v.y = spec.from.y; } else v.fresh = true;
      }
      return v;
    }
    const drop = v => { root.remove(v.g); units.delete(v.uid); }, go = (v, p, y, d = .22) => { if (v.fresh || JU.fast) { v.fresh = false; v.mv = null; v.x = p.x; v.z = p.z; v.y = v.y0 = y; if (!JU.fast) v.pop = .3; return; } if (Math.abs(v.x - p.x) + Math.abs(v.z - p.z) < .01 && !v.drag) { v.y0 = y; return; } v.mv = { x0: v.x, z0: v.z, x1: p.x, z1: p.z, t: 0, d, y0: v.y, y1: y, hop: .3 }; v.y0 = y; };
    // 준비 시간: 규칙의 말들과 맞춘다
    Wd.sync = S => {
      F = null; bench.visible = true; const seen = new Set(); for (const u of S.units) { if (u.slot === 99) continue; const v = put(u.uid, { key: u.id + u.star, id: u.id, star: u.star }); seen.add(u.uid); v.f = null; v.dead = v.off = false; v.fall = 0; v.g.visible = true; v.tr = 0; v.bench = u.at === 'b'; if (v.drag) continue; go(v, u.at === 'b' ? slot(u.slot) : cell(u.c, u.r), u.at === 'b' ? BY : 0); }
      for (const f of S.foes()) { const v = put(f.uid, { key: 'f' + S.round + f.kind + (f.big ? 1 : 0) + S.fights, kind: f.kind, big: f.big }); seen.add(f.uid); v.tr = 0; go(v, cell(f.c, f.r), 0); }
      for (const v of [...units.values()]) if (!seen.has(v.uid)) drop(v); links = S.links();
    };
    // 첫 화면 · 도감: 표 그대로 세 줄 네 칸에 열둘을 세운다
    Wd.table = () => { Wd.clear(); dem = true; bench.visible = false; DATA.ORDER.forEach((id, i) => { const v = put('d' + i, { key: id, id, star: 1 }); v.fresh = true; go(v, cell(1 + (i % 4) * 1.5 - .25, 0).x ? { x: 1 + (i % 4) * 1.5, z: .45 + Math.floor(i / 4) * 1.75 } : 0, 0); }); links = DATA.ORDER.map((id, i) => ({ a: 'd' + i, b: 'd' + (i + 1) % 12, from: id, to: UNITS[id].next })); };
    Wd.clear = () => { for (const v of [...units.values()]) drop(v); links = []; F = null; words = []; dem = false; bench.visible = true; fly.splice(0).forEach(f => back(f.m)); waves.length = pools.length = 0; spark.clear(); hot = []; sel = 0; over = null; };
    Wd.begin = f => { F = f; words = []; bench.visible = false; for (const v of units.values()) { v.f = null; v.off = true; v.g.visible = false; } for (const u of f.units) { const v = units.get(u.uid); if (v) { v.f = u; v.bench = v.off = false; v.g.visible = true; } } links = f.links; };
    Wd.tags = on => { tags = on; }; Wd.mark = (list, s, o) => { hot = list || []; sel = s || 0; over = o || null; };
    Wd.at = uid => units.get(uid); Wd.pos = p => p.at === 'b' ? slot(p.slot) : cell(p.c, p.r);
    Wd.drag = (uid, x, y) => { const v = units.get(uid); if (!v) return; const n = new T.Vector3(x / st.w * 2 - 1, 1 - y / st.h * 2, .5).unproject(st.cam), o = st.cam.position, k = (o.y - .35) / (o.y - n.y); v.drag = true; v.mv = null; v.x = o.x + (n.x - o.x) * k; v.z = o.z + (n.z - o.z) * k + .3; v.y = .38; };
    Wd.drop = uid => { const v = units.get(uid); if (v) v.drag = false; };
    Wd.poof = (uid, color) => { const v = units.get(uid); if (v) spark.burst(v.x, .4, v.z, { n: 16, colors: [color || '#ffd34d', '#fff'], speed: 2.2, up: 2.6, size: .09, life: .7 }); };
    Wd.clearFx = () => { fly.splice(0).forEach(f => back(f.m)); waves.length = pools.length = 0; };
    Wd.word = (uid, text, o = {}) => { const v = units.get(uid); if (v && !JU.fast) words.push(Object.assign({ v, text, t: 0, d: 1, y: 1.15, size: 15, color: '#fff', edge: '#241d22', up: .5 }, o)); };

    // ---------- 싸움에서 일어난 일 ----------
    const P = uid => { const v = units.get(uid); return v ? { x: v.x, z: v.z, y: .5 } : { x: 3, z: 2 }; }, turnTo = (v, b) => { if (!v || !b) return; const a = Math.atan2(b.x - v.x, b.z - v.z); v.tr = v.foe ? Math.max(-1.1, Math.min(1.1, a)) : Math.max(-1.15, Math.min(1.15, Math.abs(a) > PI / 2 ? Math.sign(a || 1) * (PI - Math.abs(a)) * .5 + Math.sign(a || 1) * .55 : a)); }, hue = id => UNITS[id] ? UNITS[id].hue : '#fff', own = k => () => PROPS.own(k), th = (k, c) => () => PROPS.th(k, c);
    Wd.on = e => {
      const a = units.get(e.a || e.u), b = units.get(e.b);
      if (e.t === 'move') { const p = cell(e.c, e.r); a.mv = { x0: a.x, z0: a.z, x1: p.x, z1: p.z, t: 0, d: e.d, y0: 0, y1: 0, hop: e.leap ? 1.2 : .13 }; turnTo(a, p); if (e.leap && !a.foe) a.castT = .3; }
      else if (e.t === 'blow' && a && b) { turnTo(a, b); if (e.far) { const c = a.foe ? FOES[a.kind].hue : hue(a.id); toss('chip' + c, th('chip', c), P(a.uid), b, e.d, { arc: .12, s: a.big ? 1.8 : 1 }); a.castT = Math.max(a.castT, .12); } else { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1; a.lunge = .22; a.lx = (b.x - a.x) / L * .34; a.lz = (b.z - a.z) / L * .34; } }
      else if (e.t === 'hit' && b) { b.hit = .16; const big = !['blow', 'burn'].includes(e.how); if (e.n > 3) words.push({ v: b, text: String(e.n), t: 0, d: big ? .85 : .55, y: .75 + Math.random() * .2, dx: (Math.random() - .5) * .5, size: big ? 20 : 12, color: b.foe ? (big ? '#ffe14a' : '#fff') : '#ff9b8a', edge: '#241d22', up: .55 }); if (big) spark.burst(b.x, .5, b.z, { n: 6, colors: ['#fff', a ? (a.foe ? FOES[a.kind].hue : hue(a.id)) : '#fff'], speed: 2, up: 1.6, size: .07, life: .4 }); }
      else if (e.t === 'cast') { a.castT = .42; const u = UNITS[e.id], used = words.filter(w => w.row !== undefined && w.t < w.d * .8 && Math.abs(w.v.x - a.x) < 2.6 && Math.abs(w.v.z - a.z) < 1.5).map(w => w.row); let row = 0; while (used.includes(row)) row++; words.push({ v: a, row, text: e.n > 1 ? `${u.skill} ${e.n}연속` : u.skill, t: 0, d: 1.05, y: 1.12 * a.s + (a.star > 1 ? .62 : .42), size: e.n > 1 ? 18 : 14, color: e.n > 1 ? '#ffe14a' : '#fff', edge: '#241d22', up: .28 }); wave(a.x, a.z, e.n > 1 ? .85 : .55, .4); }
      else if (e.t === 'flow') { const c = hue(a.id); for (let i = 0; i < 5; i++) toss('chip' + c, th('chip', c), P(e.a), b, .32, { arc: .5, wait: i * .05, s: 1.5 - i * .2, end: i ? null : () => { spark.burst(b.x, .5, b.z, { n: 12, colors: [c, '#fff'], speed: 1.8, up: 2.2, size: .08, life: .5 }); b.pop = .3; } }); }
      else if (e.t === 'art') ART[e.id] && ART[e.id](e, a, b);
      else if (e.t === 'roar') ROAR[e.kind](e, a);
      else if (e.t === 'heal') { words.push({ v: a, text: '+' + e.n, t: 0, d: .7, y: .9, size: 15, color: '#8df2a0', edge: '#1c4a26', up: .5 }); }
      else if (e.t === 'cover') a.pop = .3;
      else if (e.t === 'die') { a.dead = true; a.fall = .001; spark.burst(a.x, .4, a.z, { n: 14, colors: a.foe ? [FOES[a.kind].hue, '#fff'] : ['#e6b974', '#fff'], speed: 2.4, up: 2.4, size: .09, life: .6, chip: !a.foe }); if (a.big) { st.shake = .3; wave(a.x, a.z, 2.4, .7); } }
    };
    const ART = {
      lu(e, a, b) { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, end = { x: a.x + dx / L * 5, z: a.z + dz / L * 5 }; for (let i = 0; i < 9; i++) toss('puff', th('puff'), P(a.uid), { x: end.x + (i % 3 - 1) * .35, z: end.z }, .5, { arc: 0, wait: i * .035, s: .8 + i * .1, grow: 1.4 }); },
      li(e, a, b) { toss('津', own('津'), P(a.uid), { x: b.x, z: b.z }, e.d, { arc: 1.1, s: 1.7, end: () => { spark.burst(b.x, .3, b.z, { n: 26, colors: ['#a5e2ff', '#e8f8ff', '#6cc7ff'], speed: 3, up: 2.6, size: .1, life: .6 }); wave(b.x, b.z, 1.3, .45); } }); },
      st(e, a) { toss('血', own('血'), { x: a.x, z: a.z, y: 2 }, a, .34, { arc: 0, s: 1.3, end: () => { spark.burst(a.x, .7, a.z, { n: 16, colors: ['#ff5a4a', '#ffd0c8'], speed: 1.6, up: 2.2, size: .09, life: .6 }); a.pop = .3; } }); wave(a.x, a.z, 2, .5); },
      sp(e, a) { (e.to || []).forEach((id, i) => { const v = units.get(id); if (v) toss('bowl', th('bowl'), P(a.uid), v, e.d, { arc: .9, s: 1.2, wait: i * .06, end: () => spark.burst(v.x, .6, v.z, { n: 12, colors: ['#fffdf4', '#8df2a0'], speed: 1.4, up: 2, size: .08, life: .6 }) }); }); },
      ht(e, a, b) { toss('seal', th('seal'), { x: b.x, z: b.z, y: 3.2 }, { x: b.x, z: b.z }, e.d, { arc: 0, s: 1.7, ty: .1, end: () => { wave(b.x, b.z, 1.3, .45); st.shake = Math.max(st.shake, .14); spark.burst(b.x, .3, b.z, { n: 20, colors: ['#e2402f', '#ffd34d'], speed: 3, up: 2.2, size: .1, life: .5 }); } }); units.forEach(v => { if (!v.foe && !v.dead && v.f) { v.pop = .3; spark.burst(v.x, .9, v.z, { n: 4, colors: ['#ffd34d'], speed: .8, up: 1.8, size: .07, life: .6 }); } }); },
      si(e, a, b) { toss('液', own('液'), P(a.uid), { x: b.x, z: b.z }, e.d, { arc: 1.2, s: 1.5, spin: 9, end: () => { pools.push({ x: b.x, z: b.z, t: 0, d: 1.4 }); spark.burst(b.x, .3, b.z, { n: 20, colors: ['#fffdf4', '#fff3d0'], speed: 2.4, up: 2, size: .1, life: .6 }); } }); },
      bl(e, a, b) { const m = 'arrow'; toss(m, th('arrow'), P(a.uid), { x: b.x + (b.x - a.x) * .25, z: b.z + (b.z - a.z) * .25 }, .24, { arc: 0, s: 1.7, face: true, end: () => spark.burst(b.x, .5, b.z, { n: 14, colors: ['#fff', '#e9d7a8'], speed: 2.6, up: 1.6, size: .08, life: .4 }) }); swing.push({ x0: a.x, z0: a.z, x1: b.x, z1: b.z, t: 0, d: .3 }); },
      ki(e, a) { a.mv = { x0: a.x, z0: a.z, x1: a.x, z1: a.z, t: 0, d: .2, y0: .5, y1: 0, hop: 0 }; wave(a.x, a.z, 1.6, .5); wave(a.x, a.z, 1.1, .4); st.shake = Math.max(st.shake, .2); spark.burst(a.x, .1, a.z, { n: 22, colors: ['#e6b974', '#b9793d'], speed: 3.2, up: 2, size: .1, life: .5, chip: true }); },
      pc(e, a) { (e.to || []).forEach((id, i) => { const v = units.get(id); if (v && v !== a) toss('脈', own('脈'), P(a.uid), v, .3, { arc: .5, s: 1.2, spin: 7, wait: i * .03 }); }); wave(a.x, a.z, 2, .5); },
      sj(e, a) { (e.to || []).forEach((id, i) => { const v = units.get(id); if (v) toss('氣', own('氣'), P(a.uid), v, .42, { arc: 1.1, s: 1, wait: i * .03, end: () => spark.burst(v.x, .8, v.z, { n: 7, colors: ['#6ec3ff', '#fff'], speed: 1.2, up: 1.6, size: .07, life: .5 }) }); }); },
      gb(e, a, b) { toss('骨', own('骨'), P(a.uid), { x: b.x, z: b.z }, e.d, { arc: 1.5, s: 2.1, spin: 14, end: () => { wave(b.x, b.z, 1.1, .4); st.shake = Math.max(st.shake, .16); spark.burst(b.x, .5, b.z, { n: 18, colors: ['#fff8e4', '#ffe14a'], speed: 3, up: 2.6, size: .1, life: .5 }); } }); },
      lv(e, a, b) { for (let i = 0; i < 2; i++) toss('slash', th('slash'), { x: b.x, z: b.z, y: .4 + i * .2 }, { x: b.x, z: b.z }, .3, { arc: 0, spin: i ? -16 : 16, s: 1.15, wait: .16 + i * .06, ty: .4 + i * .2 }); setTimeout(() => spark.burst(b.x, .5, b.z, { n: 16, colors: ['#9df2a8', '#fff'], speed: 3, up: 2, size: .09, life: .4 }), JU.fast ? 0 : 200); },
    };
    const ROAR = {
      seup(e, a) { a.mv = { x0: a.x, z0: a.z, x1: a.x, z1: a.z, t: 0, d: .3, y0: 1, y1: 0, hop: 0 }; wave(a.x, a.z, 2.6, .6); st.shake = .3; spark.burst(a.x, .1, a.z, { n: 30, colors: ['#8a8f56', '#c3c98a'], speed: 3.6, up: 2.6, size: .13, life: .7 }); },
      han(e, a) { (e.to || []).forEach(id => { const v = units.get(id); if (v) toss('ice', th('ice'), { x: v.x, z: v.z, y: 2.4 }, { x: v.x, z: v.z }, .2, { arc: 0, s: 1.6, ty: .5, end: () => spark.burst(v.x, .5, v.z, { n: 18, colors: ['#dff5ff', '#8fcdf5'], speed: 2.4, up: 2, size: .1, life: .7 }) }); }); },
      hwa(e, a) { st.shake = .24; units.forEach(v => { if (!v.foe && !v.dead && v.f) for (let i = 0; i < 3; i++) toss('chip#ff5a2a', th('chip', '#ff5a2a'), { x: a.x, z: a.z, y: 1 }, v, .3, { arc: .7, wait: i * .05, s: 2 - i * .4, end: () => spark.burst(v.x, .3, v.z, { n: 8, colors: ['#ff5a2a', '#ffd84a'], speed: 1.8, up: 2.4, size: .1, life: .5 }) }); }); },
    };

    // ---------- 한 장면 ----------
    Wd.step = (d, dt) => {
      t += dt; const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      for (const v of units.values()) {
        if (v.mv) { const m = v.mv; m.t += v.f && F ? d : dt; const k = Math.min(1, m.t / m.d), q = ease(k); v.x = m.x0 + (m.x1 - m.x0) * q; v.z = m.z0 + (m.z1 - m.z0) * q; v.y = m.y0 + (m.y1 - m.y0) * q + Math.sin(k * PI) * m.hop; if (k >= 1) { v.mv = null; v.y = m.y1; } }
        for (const k of ['hit', 'lunge', 'castT', 'pop']) if (v[k] > 0) v[k] = Math.max(0, v[k] - (F ? d : dt));
        if (v.fall > 0) { v.fall += (F ? d : dt) * 2.2; const k = Math.min(1, v.fall); v.g.rotation.z = E.in(k) * (v.foe ? 0 : 1.6); v.g.position.set(v.x, (v.foe ? 0 : .12) * k, v.z); v.g.scale.setScalar(v.s * (v.foe ? Math.max(.01, 1 - k) : k > .8 ? Math.max(.01, (1 - k) * 5) : 1)); if (v.fall > 1.05) v.g.visible = false; continue; }
        v.ry += (v.tr - v.ry) * Math.min(1, dt * 12); const lg = v.lunge > 0 ? Math.sin((1 - v.lunge / .22) * PI) : 0, bob = Math.sin(t * 2.4 + v.bob), pop = v.pop > 0 ? 1 + Math.sin(v.pop / .3 * PI) * .18 : 1, cs = v.castT > 0 ? 1 + Math.sin(Math.min(1, v.castT / .42) * PI) * .16 : 1, sq = v.hit > 0 ? 1 - v.hit * .9 : 1;
        v.g.rotation.z = 0; v.g.position.set(v.x + v.lx * lg, v.y, v.z + v.lz * lg); v.g.rotation.y = v.ry; v.g.scale.set(v.s * pop / Math.sqrt(sq), v.s * pop * cs * sq * (1 + bob * .012), v.s * pop / Math.sqrt(sq)); if (v.foe) v.fig.position.y = v.kind === 'pung' || v.kind === 'hwa' || v.kind === 'seo' ? .06 + bob * .05 : 0; if (v.kind === 'pung') v.fig.rotation.y = Math.sin(t * 3 + v.bob) * .35; if (!v.foe) { v.fig.rotation.z = Math.sin(t * 1.9 + v.bob) * .025; v.fig.rotation.x = LEAN - (v.castT > 0 ? .22 : 0) + lg * .35; }
      }
      // 유주 줄기: 앞 경락에서 다음 경락으로 빛 구슬이 흐른다
      bead.begin(); for (const l of links) { const a = units.get(l.a), b = units.get(l.b); if (!a || !b || a.dead || b.dead) continue; const n = dem ? 9 : 5, L = Math.hypot(b.x - a.x, b.z - a.z); for (let i = 0; i < n; i++) { const k = ((t * (dem ? .5 : .9) + i) / n) % 1, far = L > 3 ? .5 : 0; bead.add(a.x + (b.x - a.x) * k, .2 + Math.sin(k * PI) * (.22 + far), a.z + (b.z - a.z) * k + (dem && far ? .1 : 0), 0, (.65 + Math.sin(k * PI) * .55) * (F ? .8 : 1.1)); } } bead.end();
      stars.begin(); bubble.begin(); if (F) for (const v of units.values()) { if (!v.f || v.dead) continue; if (v.f.stun > 0) for (let i = 0; i < 4; i++) { const a = t * 5 + i * PI / 2; stars.add(v.x + Math.cos(a) * .32 * v.s, (v.big ? 1.6 : 1.12) + Math.sin(t * 9 + i) * .03, v.z + Math.sin(a) * .32 * v.s, 0, v.big ? 1.7 : 1.1); } if (v.f.shield > 0) bubble.add(v.x, .5, v.z, 0, 1 + Math.sin(t * 6) * .02); } stars.end(); bubble.end();
      for (const k in hexes) hexes[k].begin(); const pulse = 1 + Math.sin(t * 5) * .03; for (const h of hot) { const p = Wd.pos(h); hexes[h.k || 'free'].add(p.x, (h.at === 'b' ? BY : 0) + .025, p.z, 0, (h.k === 'free' ? .92 : 1) * pulse); } if (sel && units.get(sel) && !units.get(sel).drag) { const v = units.get(sel); hexes.sel.add(v.x, (v.bench ? BY : 0) + .03, v.z, 0, 1.04 * pulse); } if (over) { const p = Wd.pos(over); hexes.over.add(p.x, (over.at === 'b' ? BY : 0) + .035, p.z, 0, 1.02); } for (const k in hexes) hexes[k].end();
      const fd = F ? d : dt; for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += fd; if (f.t < 0) continue; f.m.visible = true; const k = Math.min(1, f.t / f.d), bx = f.b.x, bz = f.b.z, x = f.a.x + (bx - f.a.x) * k, z = f.a.z + (bz - f.a.z) * k; f.m.position.set(x, f.a.y + (f.ty - f.a.y) * k + Math.sin(k * PI) * f.arc, z); if (f.spin) { f.m.rotation.y = f.t * f.spin; f.m.rotation.z = f.m.userData.k === 'slash' ? 0 : f.t * f.spin; } if (f.face) f.m.rotation.y = Math.atan2(bx - f.a.x, bz - f.a.z); if (f.grow) f.m.scale.setScalar(f.s * (1 + k * f.grow)); if (k >= 1) { fly.splice(i, 1); back(f.m); if (f.end) f.end(); } }
      shock.begin(); for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const k = w.t / w.d; if (k >= 1) { waves.splice(i, 1); continue; } shock.add(w.x, .05, w.z, 0, w.r * E.out(k), 0, 0, Math.max(.05, 1 - k)); } shock.end();
      disc.begin(); for (let i = pools.length - 1; i >= 0; i--) { const w = pools[i]; w.t += fd; const k = w.t / w.d; if (k >= 1) { pools.splice(i, 1); continue; } disc.add(w.x, .02, w.z, 0, 1.35 * Math.min(1, k * 6) * (k > .8 ? (1 - k) * 5 : 1), 0, 0, 1); } disc.end();
      for (let i = swing.length - 1; i >= 0; i--) { swing[i].t += dt; if (swing[i].t > swing[i].d) swing.splice(i, 1); } spark.step(dt); for (let i = words.length - 1; i >= 0; i--) { words[i].t += dt; if (words[i].t > words[i].d) words.splice(i, 1); }
    };

    // ---------- 이름표 · 피 · 숫자 ----------
    const SER = '"Noto Serif KR","Nanum Myeongjo","AppleMyungjo",serif', JUA = 'Jua,"Noto Sans KR",sans-serif', rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
    const star = (x, y, r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); };
    Wd.ink = () => {
      const k = st.dpr, w = Math.round(st.w * k), h = Math.round(st.h * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, st.w, st.h); if (Wd.hide) return; const e0 = st.px(0, 0, 3), e1 = st.px(1, 0, 3), u = Math.max(.62, Math.min(2.2, (e1.x - e0.x) / 74)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (const s of swing) { const a = st.px(s.x0, .5, s.z0), b = st.px(s.x1, .5, s.z1); ctx.globalAlpha = 1 - s.t / s.d; ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 7 * u; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.globalAlpha = 1; }
      if (!F) for (const l of links) { const a = units.get(l.a), b = units.get(l.b); if (!a || !b || a.drag || b.drag) continue; const p = st.px((a.x + b.x) / 2, .12, (a.z + b.z) / 2 + .1), s = UNITS[l.from].meet[0]; if (dem && l.from === 'lv') continue; ctx.font = `400 ${11.5 * u}px ${JUA}`; const tw = ctx.measureText(s).width + 10 * u; ctx.fillStyle = 'rgba(24,60,38,.92)'; rr(p.x - tw / 2, p.y - 8 * u, tw, 16 * u, 8 * u); ctx.fill(); ctx.fillStyle = '#bff7cf'; ctx.fillText(s, p.x, p.y + .8 * u); }
      const vs = [...units.values()].filter(v => !v.dead && !v.off).sort((a, b) => a.z - b.z);
      for (const v of vs) {
        const fight = F && v.f, top = v.foe ? (v.big ? 1.8 : v.kind === 'seup' ? .8 : 1) : 1.12 * v.s, p = st.px(v.g.position.x, v.y + top + .1, v.g.position.z), han = v.foe ? FOES[v.kind].n : UNITS[v.id].han, two = han.length > 1, sh = 18 * u, sw = two ? 31 * u : 19 * u, bw = (v.big ? 78 : 42) * u, bars = !!fight, tag = !fight && !v.foe && tags && !dem ? UNITS[v.id].name : '', tw = tag ? (ctx.font = `700 ${11.5 * u}px ${SER}`, ctx.measureText(tag).width + 6 * u) : 0, all = sw + (bars ? bw + 2 * u : tw), x = p.x - all / 2, y = p.y - sh * .85;
        if (bars) { ctx.fillStyle = 'rgba(22,17,22,.82)'; rr(x + sw - 3 * u, y + (v.foe ? 4 * u : 1.5 * u), bw + 5 * u, v.foe ? 10 * u : 15 * u, 3 * u); ctx.fill(); const hx = x + sw + u, hw = bw - u, q = v.f.hp / v.f.max; ctx.fillStyle = '#4a2a2c'; ctx.fillRect(hx, y + (v.foe ? 6 : 3.5) * u, hw, 6 * u); ctx.fillStyle = v.foe ? '#ff7a3c' : '#ff4d4d'; ctx.fillRect(hx, y + (v.foe ? 6 : 3.5) * u, hw * q, 6 * u); if (v.f.shield > 0) { ctx.fillStyle = '#d6efff'; const sq = Math.min(1, v.f.shield / v.f.max); ctx.fillRect(hx, y + 3.5 * u, hw * sq, 2 * u); } if (!v.foe) { const full = v.f.mp >= v.f.full; ctx.fillStyle = '#23324c'; ctx.fillRect(hx, y + 11 * u, hw, 3.6 * u); ctx.fillStyle = full ? '#e8faff' : '#4fb4ff'; ctx.fillRect(hx, y + 11 * u, hw * Math.min(1, v.f.mp / v.f.full), 3.6 * u); } }
        if (tag) { ctx.fillStyle = 'rgba(24,18,24,.86)'; rr(x + sw - 4 * u, y + 1.5 * u, tw + 4 * u, sh - 3 * u, 4 * u); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(tag, x + sw + tw / 2 - u, y + sh / 2 + .3 * u); }
        const bg = v.foe ? '#3a1712' : UNITS[v.id].hue, fg = v.foe ? '#ffd9a0' : UNITS[v.id].dark ? '#241d22' : '#fff'; ctx.fillStyle = bg; rr(x, y, sw, sh, v.foe ? sh / 2 : 5 * u); ctx.fill(); ctx.strokeStyle = v.foe ? '#ff9a5a' : '#241d22'; ctx.lineWidth = 1.6 * u; ctx.stroke(); ctx.fillStyle = fg; ctx.font = `900 ${(two ? 13 : 14) * u}px ${SER}`; ctx.fillText(han, x + sw / 2, y + sh / 2 + .3 * u);
        if (!v.foe && v.star > 1) for (let i = 0; i < v.star; i++) { star(p.x + (i - (v.star - 1) / 2) * 11 * u, y - 5 * u, 6 * u); ctx.fillStyle = '#ffcf33'; ctx.fill(); ctx.strokeStyle = '#5a3a00'; ctx.lineWidth = 1.2 * u; ctx.stroke(); }
      }
      for (const s of words) { const q = s.t / s.d, p = st.px(s.v.x + (s.dx || 0), s.y + s.up * E.out(q) + (s.v.big ? .5 : 0), s.v.z), z = q < .15 ? .6 + q / .15 * .4 : 1; ctx.globalAlpha = q > .7 ? (1 - q) / .3 : 1; ctx.font = `400 ${s.size * u * z}px ${JUA}`; ctx.strokeStyle = s.edge; ctx.lineWidth = s.size * .24 * u; p.y -= (s.row || 0) * s.size * 1.2 * u; ctx.strokeText(s.text, p.x, p.y); ctx.fillStyle = s.color; ctx.fillText(s.text, p.x, p.y); ctx.globalAlpha = 1; }
    };
    Wd.pick = (x, y) => { let best = null, bd = 1e9; for (const v of units.values()) { if (v.dead) continue; const p = st.px(v.x, .45, v.z), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = v; } } const e0 = st.px(0, 0, 3), e1 = st.px(1, 0, 3); return best && bd < (e1.x - e0.x) * .55 ? best : null; };
    return Wd;
  }
  return { make, BOX, cell, slot };
})();
