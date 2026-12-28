/* 콩팥 물꼬지기 — 눈에 보이는 판. 규칙(core.js)이 쌓아 둔 일을 보고 수송체 · 떠내려오는 것 · 물길을 움직인다. 규칙에는 손대지 않는다.
   줄은 위에서 아래로 놓인다. 줄마다 뒤(−z)에 핏줄, 가운데에 여덟 칸, 앞(+z)에 물길이 있고, 흐름은 오른쪽(들어오는 쪽)에서 왼쪽으로 간다.
   판에 없는 줄도 제자리에 흐리게 깔아 둔다: 다섯 줄의 차례(근위 → 하행각 → 상행각 → 원위 → 집합관)가 늘 같은 자리에 보인다. */
const WORLD = (() => {
  'use strict';
  const TW = PROPS.T, CG = PROPS.cargo, PI = Math.PI, mk = S3.make, { lerp } = S3;
  const { COLS, HORM, ORDER } = DATA, { TP, LEN, sOf } = CORE, X0 = LEN / 2, LP = 2.45, ZV = -.8, ZT = -.03, ZW = .85, NR = ORDER.length;      // 줄 사이 · 핏줄 · 칸 · 물길의 자리(줄 가운데에서)
  // 줄의 생김새. 굵은 상행각 · 초기 원위세뇨관의 검은 벽은 물이 못 지나간다는 표시(역청), 근위세뇨관의 벽에는 솔(솔가장자리)이 달렸다
  const LOOK = { p: { floor: '#f7d09a', floor2: '#eeb377', wall: '#b9773c' }, dl: { floor: '#dcedf4', wall: '#e0b27a' }, tal: { floor: '#c3b2d6', wall: '#2c2733' }, dct: { floor: '#aadcc6', wall: '#2c2733' }, pc: { floor: '#f8db74', wall: '#7f55c7' } };
  // 함께 건너가는 것(그림으로만): SGLT2 1 : 1 · SGLT1 2 : 1 · NKCC2 1 : 1 : 2 · NCC 1 : 1
  const MATE = { sglt2: ['na'], sglt1: ['na', 'na'], nkcc2: ['cl', 'cl', 'k'], ncc: ['cl'], napi: ['na'] };
  const tint = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

  function soil() {
    const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 768, x = c.getContext('2d'), R = CORE.rng(31);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2a98a'); g.addColorStop(.55, '#ec997c'); g.addColorStop(1, '#d97c6c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) { const a = R() * w, b = R() * h, r = 16 + R() * 60; x.fillStyle = i % 2 ? 'rgba(255,214,186,.10)' : 'rgba(150,50,40,.05)'; x.beginPath(); x.ellipse(a, b, r, r * .7, R() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 360; i++) { const a = R() * w, b = R() * h, r = 2 + R() * 3; x.fillStyle = i % 3 ? 'rgba(190,80,64,.16)' : 'rgba(255,232,210,.28)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(80, 70), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.rotation.x = -PI / 2; m.receiveShadow = true; return m;
  }

  // xs = 가로로 늘이는 배(규칙의 길이는 그대로 두고 화면에서만 늘인다). 판이 놓일 자리의 가로 · 세로 비에 맞춰 app.js 가 고른다: 넓은 화면은 칸이 넓어지고 세운 휴대폰은 좁아진다
  const zRow = r => (r - (NR - 1) / 2) * LP, boxOf = xs => ({ x0: -X0 * xs - .3, x1: X0 * xs + .95, z0: zRow(0) - 1.1, z1: zRow(NR - 1) + 1.2, y0: 0, y1: .5 });
  // 바닥에 쓴 글자(근위세뇨관의 앞부분 · 뒷부분). 수송체를 세우면 그 밑에 깔린다. 글꼴은 늦게 오므로 다 온 뒤에 한 번 더 쓴다
  function floorText(text, w, d) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 384; c.height = Math.round(384 * d / w); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const paint = () => { x.clearRect(0, 0, c.width, c.height); x.font = `400 ${Math.round(c.height * .74)}px Jua, 'Noto Sans KR', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(122, 68, 28, .62)'; x.fillText(text, c.width / 2, c.height * .54); t.needsUpdate = true; };
    paint(); if (document.fonts && document.fonts.load) document.fonts.load('40px Jua', text).then(paint, () => {});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = 1; return m;
  }
  function build(st, G, o = {}) {
    const XS = o.xs || 1.4, XH = X0 * XS, SC = Math.min(1.62, 1.2 * XS), IS = Math.min(1, XS / 1.2), tileX = col => (X0 - sOf(col)) * XS;      // SC 수송체 · IS 떠내려오는 것의 크기
    const root = new THREE.Group(), n = G.lanes.length, W = { root, tiles: [], tags: [], ghosts: [], n, xs: XS }; st.scene.add(root);
    const add = m => { root.add(m); return m; }, zOf = li => zRow(ORDER.indexOf(G.lanes[li].seg)), len = COLS * TP * XS;
    const line = z => { const out = []; for (let x = XH + 15; x >= -XH - 15.01; x -= 1) out.push({ x, z, tx: -1, tz: 0 }); return out; };
    add(soil());
    // ---------- 줄: 칸 · 벽 · 물길 · 핏줄 ----------
    const flows = [], M = mk();
    G.lanes.forEach(L => {
      const z = zOf(L.i), k = LOOK[L.seg], thin = L.seg === 'dl';
      if (L.seg === 'p') M.box(len / 2 + .07, .14, 1, k.floor, { x: len / 4, y: .07, z: z + ZT, round: .04 }).box(len / 2 + .07, .14, 1, k.floor2, { x: -len / 4, y: .07, z: z + ZT, round: .04 });
      else M.box(len + .14, .14, 1, k.floor, { y: .07, z: z + ZT, round: .04 });
      for (let c = 0; c < COLS; c++) M.box(TP * XS - .1, .06, .86, tint(L.seg === 'p' && c >= COLS / 2 ? k.floor2 : k.floor, '#ffffff', c % 2 ? .5 : .24), { x: tileX(c), y: .16, z: z + ZT, round: .025 });
      M.box(len + .14, thin ? .14 : .26, .1, k.wall, { y: thin ? .07 : .13, z: z + ZT + .5, round: .03 });      // 물길 쪽 벽(관강막)
      if (L.seg === 'p') for (let x = -len / 2 + .1; x < len / 2; x += .17) M.cyl(.02, .028, .15, '#f3d9a6', { x, y: .33, z: z + ZT + .5, n: 6 });      // 솔가장자리
      if (L.seg === 'p') [['앞부분', 1.5], ['뒷부분', 5.5]].forEach(([tx, c]) => { const m = floorText(tx, 2.1, .62); m.position.set(tileX(c), .2, z + ZT); add(m); });
      if (L.seg === 'pc') for (let c = 0; c <= COLS; c++) M.ball(.07, '#ffd84a', { x: (X0 - CORE.HEAD - c * TP) * XS, y: .3, z: z + ZT + .5, n: 10, r: .3, m: .6 });      // 주세포: 금빛 징
      const WL = line(z + ZW), VL = line(z + ZV);
      add(S3.mesh(S3.sweep(WL, [[-.3, 0], [-.3, .2], [-.25, .2], [-.25, .03], [.25, .03], [.25, .2], [.3, .2], [.3, 0]], ['#8f5a2c', '#d79a58', '#a86c37', '#c98d68', '#a86c37', '#d79a58', '#8f5a2c'], { r: .8 }), { cast: false }));
      flows.push(add(S3.flow(WL, .25, .12, { speed: 1.15, a: '#1a78cf', b: '#46b8f7', c: '#eafaff' })));
      add(S3.mesh(S3.sweep(VL, [[-.25, 0], [-.25, .28], [-.2, .28], [-.2, .08], [.2, .08], [.2, .28], [.25, .28], [.25, 0]], ['#b02a28', '#e0544a', '#c4332e', '#a3121c', '#c4332e', '#e0544a', '#b02a28'], { r: .4 }), { cast: false }));
      flows.push(add(S3.flow(VL, .2, .19, { speed: .9, a: '#a3121c', b: '#e23a3a', c: '#ff9c8f', r: .3 })));
      for (let c = 0; c < COLS; c++) W.tiles.push({ li: L.i, col: c, x: tileX(c), z: z + ZT, tw: null });
      W.tags.push({ li: L.i, seg: L.seg, x: -XH - .12, z: z + ZT });
    });
    // 아직 안 열린 줄: 마른 바닥만
    ORDER.forEach((seg, r) => { if (G.lanes.some(L => L.seg === seg)) return; const z = zRow(r), c = tint(LOOK[seg].floor, '#d98f7c', .72);
      M.box(len + .14, .06, 1, c, { y: .03, z: z + ZT, round: .03 }).box(len + 2.4, .04, .5, tint(c, '#b86a5c', .35), { y: .02, z: z + ZW, round: .02 }).box(len + 2.4, .04, .4, tint(c, '#b86a5c', .35), { y: .02, z: z + ZV, round: .02 });
      W.ghosts.push({ seg, x: -XH - .12, z: z + ZT }); });
    add(S3.mesh(M.done({ shade: .14, h: .3 })));
    const tileOf = (li, col) => W.tiles[li * COLS + col];

    // ---------- 떠내려오는 것 ----------
    const swim = {}, bare = {}; for (const k of ['glu', 'hco3', 'pi', 'h2o', 'na', 'ca', 'k', 'cl']) { swim[k] = S3.swarm(CG[k].geo, 70); bare[k] = S3.swarm(CG[k].bare, 70, { cast: true }); add(swim[k].mesh); add(bare[k].mesh); }
    const drugM = S3.swarm(PROPS.drug, 4), chips = S3.swarm(MK.slope, 40, { cast: false }), rbc = S3.swarm(mk().spin([[0, .03], [.06, .034], [.1, .06], [.13, .05], [.14, 0], [.13, -.05], [.1, -.06], [.06, -.034], [0, -.03]], '#ff5a50', { n: 12, r: .4 }).done(), 60); [drugM, chips, rbc].forEach(s => add(s.mesh));
    const reds = []; for (let li = 0; li < n; li++) for (let i = 0; i < 7; i++) reds.push({ li, s: i * LEN / 7 + li * .7, off: ((i * 37 + li * 5) % 11 / 11 - .5) * .18, r: i + li });
    const sparks = S3.sparks(root), last = {}, flies = [], pops = [], marks = {};
    const fly = (k, pts, dur, done, s = .6) => { flies.push({ k, pts, dur, t: 0, i: 0, done, s: s * IS, r: Math.random() * 6 }); };
    const topOf = s => [s.x, 1.25, s.z], kick = s => { if (s && s.tw) s.tw.kick = 1; }, place = id => { const p = last[id]; return p ? [p.x, .2, p.z] : null; };

    // ---------- 수송체 ----------
    function raise(s, id) {
      const t = TW[id], g = new THREE.Group(), back = id === 'pump'; g.position.set(s.x, .19, s.z + (back ? -.1 : .06)); g.scale.setScalar(SC); if (back) g.rotation.y = PI; let mv = null;      // 펌프는 핏줄 쪽(기저외측막)을 본다
      if (t.base) g.add(S3.mesh(t.base)); if (t.move) { mv = S3.mesh(t.move, { x: t.pv[0], y: t.pv[1], z: t.pv[2] }); g.add(mv); }
      root.add(g); s.tw = { id, g, mv, t, kick: 0, ang: 0, up: id === 'aqp2' ? 0 : 1 }; return s.tw;
    }
    const drop = s => { if (!s.tw) return; root.remove(s.tw.g); if (s.tw.lock) root.remove(s.tw.lock); if (s.tw.dome) root.remove(s.tw.dome); s.tw = null; };
    const chain = s => { if (!s.tw || s.tw.lock) return; const L = S3.mesh(PROPS.lock); L.position.set(s.x, 2.4, s.z + .2); L.scale.setScalar(1.4); root.add(L); s.tw.lock = L; S3.tw(.34, k => { L.position.y = lerp(2.6, .8, k); }, { ease: S3.ease.bounce }); };
    const unchain = s => { const t = s.tw; if (!t || !t.lock) return; const L = t.lock; t.lock = null; S3.tw(.4, (k, q) => { L.position.y = .8 + Math.sin(q * PI) * 1.4; L.rotation.z = q * 5; L.scale.setScalar(1.4 * (1 - q * .8)); }, { ease: S3.ease.lin, done: () => root.remove(L) }); };
    const domeMat = new THREE.MeshStandardMaterial({ color: '#7fd4ff', transparent: true, opacity: .34, roughness: .1, emissive: '#2a8dff', emissiveIntensity: .25, depthWrite: false }), domeGeo = new THREE.SphereGeometry(.76, 20, 12);
    G.lanes.forEach(L => L.tiles.forEach((w, c) => { if (w) raise(tileOf(L.i, c), w.id); }));

    // 호르몬이 듣는 동안 그 줄의 들머리에 떠 있는 표시
    const mark = (li, h, pop) => { const key = li + h; if (marks[key]) root.remove(marks[key]); const g = new THREE.Group(); g.add(S3.mesh(PROPS.horm[h])); g.position.set(XH + .25 - Object.keys(marks).filter(q => q[0] === String(li) && q !== key).length * .62, 1.1, zOf(li) + ZT - .1); g.scale.setScalar(1.1); root.add(g); marks[key] = g; if (pop) S3.tw(.4, k => g.scale.setScalar(1.1 * k), { ease: S3.ease.back }); };
    G.lanes.forEach(L => { for (const h in L.buff) if (L.buff[h] > 0) mark(L.i, h); });

    // ---------- 규칙이 알려 준 일 ----------
    const red = (x, z, n = 5) => sparks.burst(x, .35, z, { n, color: '#ff8d80', speed: 1.6, up: 2.2, size: .055, life: .4 });
    W.on = e => {
      const s = e.col === undefined || e.li === undefined ? null : tileOf(e.li, e.col), z = e.li === undefined ? 0 : zOf(e.li);
      if (e.t === 'place') { raise(s, e.id); const g = s.tw.g; S3.tw(.42, k => g.scale.set(SC * (1.25 - .25 * k), SC * k, SC * (1.25 - .25 * k)), { ease: S3.ease.back }); sparks.burst(s.x, .3, s.z, { n: 14, colors: ['#fff', '#ffe7a8', '#ffd05a'], speed: 2.6, up: 2, size: .07 }); }
      else if (e.t === 'bounce') {
        const g = new THREE.Group(), t = TW[e.id]; if (t.base) g.add(S3.mesh(t.base)); if (t.move) g.add(S3.mesh(t.move, { x: t.pv[0], y: t.pv[1], z: t.pv[2] })); g.position.set(s.x, .19, s.z); root.add(g); const dx = (Math.random() < .5 ? -1 : 1) * 1.2;
        S3.tw(.62, (k, q) => { g.position.set(s.x + dx * q, .19 + Math.sin(q * PI) * 1.7, s.z + .5 * q); g.rotation.z = -dx * q * 4; g.scale.setScalar(SC * (1 - q * .75)); }, { ease: S3.ease.lin, done: () => root.remove(g) }); sparks.burst(s.x, .4, s.z, { n: 12, colors: ['#ff6a5a', '#ffb0a0'], chip: 1, speed: 3, up: 2.4, size: .07 });
      }
      else if (e.t === 'dig') { drop(s); sparks.burst(s.x, .3, s.z, { n: 12, color: '#fff', speed: 2, up: 1.6, size: .08 }); }
      else if (e.t === 'grab') {
        const from = place(e.it) || [s.x, .2, z + ZW];
        if (e.id === 'pth') { const to = [from[0], .3, z + ZV]; fly(e.k, [from, [from[0], .9, z + ZT], to], .3, () => sparks.burst(to[0], .4, to[2], { n: 8, colors: [HORM.pth.c, '#fff'], speed: 1.8, up: 2.4, size: .06, life: .5 })); return; }
        kick(s); const to = [s.x, .3, z + ZV], mid = topOf(s); fly(e.k, [from, mid, to], .2, () => red(to[0], to[2]));
        (MATE[e.id] || []).forEach((k, i) => { const d = (i + 1) * .17 * (i % 2 ? -1 : 1); fly(k, [[from[0] + d, .2, from[2]], [mid[0] + d, mid[1] - .1, mid[2]], [to[0] + d, .3, to[2]]], .2 + (i + 1) * .035, null, .42); });
      }
      else if (e.t === 'side') { kick(s); const from = place(e.it) || [s.x, .2, z + ZW], gx = s.x - TP * XS / 2, to = [gx, .3, z + ZV]; fly(e.k, [from, [gx, .5, z + ZT + .4], [gx, .5, z + ZT - .4], to], .2, () => red(to[0], to[2], 6)); fly('k', [topOf(s), [s.x, .16, z + ZW]], .3, null, .45); }      // K⁺ 은 관강으로 되돌아가고 Ca²⁺ 은 세포 사이로
      else if (e.t === 'spit') { kick(s); const from = place(e.it) || [s.x, .3, z + ZV], to = [s.x + (Math.random() - .5) * .5, .14, z + ZW]; fly(e.k, [[from[0], .3, z + ZV], topOf(s), to], .2, () => sparks.burst(to[0], .3, to[2], { n: 7, color: '#dff5ff', speed: 1.5, up: 2.2, size: .06, life: .4 }), .7); }
      else if (e.t === 'make') { for (let i = 0; i < 2; i++) pops.push({ x: s.x + (i - .5) * .3, z: s.z - .1, t: -i * .08, r: Math.random() * 3 }); kick(s); }
      else if (e.t === 'lock') { chain(s); sparks.burst(s.x, .8, s.z, { n: 14, colors: ['#ffd84a', '#fff'], chip: 1, speed: 3, up: 2.5, size: .06 }); st.shake = Math.max(st.shake, .1); }
      else if (e.t === 'pry') { const t = s.tw; if (t && t.lock) { if (e.left > 0) { const L = t.lock; S3.tw(.2, k => { L.rotation.z = Math.sin(k * PI * 3) * .3 * (1 - k); }, { ease: S3.ease.lin }); } else unchain(s); } sparks.burst(s.x, .9, s.z, { n: 6, color: '#ffe27a', chip: 1, speed: 2.6, up: 2, size: .05 }); }
      else if (e.t === 'free') unchain(s);
      else if (e.t === 'block') { sparks.burst(s.x, .8, s.z, { n: 26, colors: ['#9fe0ff', '#fff', '#ffd84a'], speed: 4, up: 3, size: .08, life: .7 }); st.shake = Math.max(st.shake, .1); }
      else if (e.t === 'cast') {
        for (let c = 0; c < COLS; c++) S3.tw(.01, () => sparks.burst(tileX(c), .6, z + ZT, { n: e.hit ? 9 : 3, colors: e.hit ? [HORM[e.h].c, '#fff'] : ['#8a8a8a'], speed: 2.6, up: 3, size: .08, life: .7 }), { delay: c * .03 });
        if (e.hit) mark(e.li, e.h, true);
      }
      else if (e.t === 'fade') { const key = e.li + e.h, g = marks[key]; if (g) { delete marks[key]; S3.tw(.3, (k, q) => g.scale.setScalar(1.1 * (1 - q)), { ease: S3.ease.lin, done: () => root.remove(g) }); } }
      else if (e.t === 'leak') sparks.burst(-XH - .1, .5, z + (e.v ? ZV : ZW), { n: 12, colors: ['#ff4a3d', '#ffb0a0'], speed: 3, up: 3, size: .09 });
      else if (e.t === 'exit') sparks.burst(-XH - .1, .4, z + ZW, { n: 5, colors: ['#dff5ff', '#fff'], speed: 1.6, up: 2, size: .06, life: .4 });
      else if (e.t === 'win') { for (let i = 0; i < 9; i++) S3.tw(.01, () => sparks.burst((i % 3 - 1) * 4, 1, zOf((i * 2) % n), { n: 22, colors: ['#ffe26a', '#ff8fb4', '#7fd4ff', '#9be58a', '#fff'], chip: 1, speed: 4, up: 5, size: .09, life: 1.3 }), { delay: i * .16 }); }
    };

    // ---------- 한 장면 ----------
    let clock = 0;
    W.step = (dt, real) => {                                  // dt 놀이 속 시간(느려지거나 멈춘다) · real 화면 시간
      clock += dt; flows.forEach(f => { f.userData.t.value += dt; });
      for (const k in swim) { swim[k].begin(); bare[k].begin(); } drugM.begin();
      for (const i of G.items) {
        const zl = zOf(i.li), x = (X0 - i.s) * XS, z = zl + ZW + i.off * .3, y = .1 + Math.sin(clock * 3 + i.bob) * .022, l = last[i.id] || (last[i.id] = {}); l.x = x; l.z = z;
        if (i.k === 'drug') { drugM.add(x, y + .04, zl + ZW, Math.sin(clock * 2) * .2, .8 * IS, 0, Math.sin(clock * 3) * .06); continue; }
        const w = Math.sin(clock * 2.1 + i.bob); swim[i.k].add(x, y, z, w * .35, (i.free ? .6 : .82) * IS, w * .05, Math.cos(clock * 2.6 + i.bob) * .06);
      }
      for (const i of G.vitems) { const x = (X0 - i.s) * XS, z = zOf(i.li) + ZV, l = last[i.id] || (last[i.id] = {}); l.x = x; l.z = z; swim[i.k].add(x, .2 + Math.sin(clock * 3 + i.bob) * .02, z, Math.sin(clock * 2 + i.bob) * .3, .66 * IS, 0, 0); }
      for (let i = flies.length - 1; i >= 0; i--) {
        const f = flies[i]; f.t += dt / f.dur; while (f.t >= 1 && f.i < f.pts.length - 2) { f.t -= 1; f.i++; } if (f.t >= 1) { flies.splice(i, 1); if (f.done) f.done(); continue; }
        const a = f.pts[f.i], b = f.pts[f.i + 1], k = f.t; bare[f.k].add(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * PI) * .3, lerp(a[2], b[2], k), f.r + clock * 4, f.s, 0, 0);
      }
      for (const k in swim) { swim[k].end(); bare[k].end(); } drugM.end();
      chips.begin(); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += real; if (p.t > .8) { pops.splice(i, 1); continue; } if (p.t < 0) continue; const k = p.t / .8; chips.add(p.x, .7 + S3.ease.out(k) * 1.1, p.z, p.r + clock * 5, (k > .7 ? (1 - k) / .3 : Math.min(1, k * 8)) * .7); } chips.end();
      rbc.begin(); for (const q of reds) { q.s += dt * .9; if (q.s > LEN + 2) q.s -= LEN + 4; rbc.add((X0 - q.s) * XS, .2, zOf(q.li) + ZV + q.off, q.r + clock * .7, .8, .3 + Math.sin(clock + q.r) * .3, 0); } rbc.end();
      for (const s of W.tiles) {
        const L = G.lanes[s.li], w = L.tiles[s.col], t = s.tw; if (!t) { if (w) raise(s, w.id); continue; } if (!w || w.id !== t.id) { drop(s); continue; }
        t.kick = Math.max(0, t.kick - dt * 3); const k = t.kick, h = Math.sin(k * PI), m = t.mv, pv = t.t.pv;
        if (m) switch (t.t.act) {
          case 'hop': m.position.y = pv[1] + h * .34; m.scale.set(1 - h * .06, 1 + h * .1, 1 - h * .06); m.rotation.y = Math.sin(clock * 1.7 + s.x) * .12 + h * .5; break;
          case 'crank': t.ang += dt * (k * 15 + (w.lock > 0 ? 0 : 1.2)); m.rotation.x = t.ang; break;
          case 'cog': t.ang += dt * (k * 9 + (w.lock > 0 ? 0 : .25)); m.rotation.y = t.ang; break;
          case 'door': m.rotation.y = -1.5 * Math.min(1, h * 1.6); break;
          case 'scoop': m.rotation.y = Math.sin(clock * 1.4 + s.x) * .1 - h * .8; m.position.y = pv[1] + h * .16; break;
          case 'push': m.position.z = pv[2] + h * .24; m.rotation.y = Math.sin(clock * 1.5 + s.x) * .1; break;
          case 'fire': m.position.z = pv[2] - h * .14; m.scale.set(1 + h * .12, 1 + h * .12, 1 - h * .2); break;
          case 'spit': m.position.z = pv[2] + h * .26; m.scale.setScalar(k > 0 ? 1 + h * .3 : 1); break;
          case 'turn': t.ang += dt * k * 7; m.rotation.y = t.ang; break;
          case 'flap': m.rotation.x = h * .9; break;
          case 'slot': t.up = Math.max(0, Math.min(1, t.up + (L.buff.adh > 0 ? dt * 3 : -dt * 2))); m.position.y = pv[1] - (1 - t.up) * .42; m.visible = t.up > .02; m.scale.y = .3 + t.up * .7 + h * .08; break;      // AQP2: ADH 가 와야 올라온다
        } else if (h > 0) t.g.scale.set(SC * (1 + h * .07), SC * (1 - h * .09), SC * (1 + h * .07)); else if (t.was) t.g.scale.setScalar(SC); t.was = h > 0;
        if (w.shield && !t.dome) { t.dome = new THREE.Mesh(domeGeo, domeMat); t.dome.position.set(s.x, .7, s.z + .06); t.dome.renderOrder = 4; root.add(t.dome); } else if (!w.shield && t.dome) { root.remove(t.dome); t.dome = null; }
        if (t.dome) t.dome.scale.setScalar(1.05 + Math.sin(clock * 4) * .04);
        if (w.lock > 0 && !t.lock) chain(s); else if (w.lock <= 0 && t.lock) unchain(s);
      }
      for (const key in marks) { const g = marks[key]; g.position.y = 1.1 + Math.sin(clock * 2.4 + g.position.z) * .08; g.rotation.y = Math.sin(clock * 1.3) * .4; }
      sparks.step(real);
    };
    [...Object.values(CG).flatMap(k => [k.geo, k.bare]), ...Object.values(TW).flatMap(t => [t.base, t.move]), ...Object.values(PROPS.horm), PROPS.lock, PROPS.drug, PROPS.shield, MK.slope, MK.spade, MK.gate].forEach(g => { if (g) g.userData.keep = 1; });
    W.free = () => { S3.stop(); domeGeo.dispose(); domeMat.dispose(); st.scene.remove(root); root.traverse(m => { if (m.isMesh || m.isInstancedMesh) { if (!m.geometry.userData.keep) m.geometry.dispose(); if (m.material && m.material !== S3.mat && m.material.dispose) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } if (m.isInstancedMesh) m.dispose(); } }); };
    W.zOf = zOf; W.half = { x: TP * XS / 2, z0: -1.05, z1: 1.15 };      // 칸 단추는 핏줄에서 물길까지 한 줄의 깊이를 다 덮는다(손가락으로 누르기 쉽게)
    W.sayAt = li => ({ x: tileX(2), z: zOf(li) + ZW });
    W.box = boxOf(XS);
    W.aim = li => ({ x0: -XH, x1: XH, z0: zOf(li) - 1.08, z1: zOf(li) + 1.17 });
    return W;
  }
  const towerParts = id => { const t = TW[id]; return [[t.base], [t.move, t.pv]]; };
  return { build, shots: S3.shots, towerParts, boxOf, LOOK, LP, ZW, ZV };
})();
