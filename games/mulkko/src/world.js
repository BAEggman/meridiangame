/* 콩팥 물꼬지기 — 눈에 보이는 판. 규칙(core.js)이 쌓아 둔 일을 보고 수송체 · 떠내려오는 것 · 물길을 움직인다. 규칙에는 손대지 않는다.
   구간은 위에서 아래로 놓인다. 구간 하나는 뒤(−z)에서 앞으로 핏줄(v) · 기저외측막 줄(b) · 세포 속(c) · 관강막 줄(f) · 물길(l) 다섯 띠이고, 흐름은 오른쪽(들어오는 쪽)에서 왼쪽으로 간다. */
const WORLD = (() => {
  'use strict';
  const TW = PROPS.T, CG = PROPS.cargo, PI = Math.PI, mk = S3.make, { lerp } = S3;
  const { COLS, HORM } = DATA, { TP, LEN, sOf } = CORE, X0 = LEN / 2;
  // 띠마다 깊이 · 구간 가운데에서 띠 가운데까지
  const D = { v: .5, r: 1, c: .6, l: .62 }, DEEP = D.v + D.r * 2 + D.c + D.l, GAP = .26, A = -DEEP / 2;
  const Z = { v: A + D.v / 2, b: A + D.v + D.r / 2, c: A + D.v + D.r + D.c / 2, f: A + D.v + D.r + D.c + D.r / 2, l: DEEP / 2 - D.l / 2 };
  // 구간의 생김새: cell 세포 바탕 · wall 관강막 쪽 벽. 굵은 상행각 · 초기 원위세뇨관의 검은 벽은 물이 못 지나간다는 표시(역청), 근위세뇨관의 벽에는 솔(솔가장자리)이 달렸다
  const LOOK = { p1: { cell: '#f3b878', wall: '#b9773c' }, p2: { cell: '#e6a063', wall: '#b9773c' }, dl: { cell: '#dfe9ee', wall: '#e0b27a' }, tal: { cell: '#b9a4d2', wall: '#2c2733' }, dct: { cell: '#97d3ba', wall: '#2c2733' }, pc: { cell: '#f5d25c', wall: '#7f55c7' }, ia: { cell: '#efe2bd', wall: '#c9a04a' }, ib: { cell: '#b9c993', wall: '#7d8f4c' } };
  const SIDE = { b: ['#f7beb4', '#fbd6cf'], f: ['#b5def6', '#d3edfb'] };      // 칸의 색: 기저외측막 줄은 핏빛, 관강막 줄은 물빛
  const tint = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

  const SOIL = { cortex: ['#f2a98a', '#ec997c', '#d97c6c'], medulla: ['#c8736c', '#b75d5f', '#9a4753'], duct: ['#dea3a6', '#cc8894', '#b06f86'], whole: ['#ecbd8e', '#e2a677', '#cb8864'] };      // 겉질 · 속질 · 집합관 · 콩팥 전체
  function soil(tone) {
    const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 768, x = c.getContext('2d'), R = CORE.rng(31);
    const g = x.createLinearGradient(0, 0, 0, h); SOIL[tone].forEach((c, i) => g.addColorStop([0, .55, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) { const a = R() * w, b = R() * h, r = 16 + R() * 60; x.fillStyle = i % 2 ? 'rgba(255,214,186,.10)' : 'rgba(150,50,40,.05)'; x.beginPath(); x.ellipse(a, b, r, r * .7, R() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 360; i++) { const a = R() * w, b = R() * h, r = 2 + R() * 3; x.fillStyle = i % 3 ? 'rgba(190,80,64,.16)' : 'rgba(255,232,210,.28)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 80), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.rotation.x = -PI / 2; m.receiveShadow = true; return m;
  }

  // xs = 가로로 늘이는 배(규칙의 길이는 그대로 두고 화면에서만 늘인다). 판이 놓일 자리의 가로 · 세로 비에 맞춰 app.js 가 고른다: 넓은 화면은 칸이 넓어지고 세운 휴대폰은 좁아진다. n 은 구간 수 · gap 은 구간 사이(세운 화면에서는 벌려서 구간 이름을 그 틈에 놓는다)
  const zBlock = (i, n, gap) => (i - (n - 1) / 2) * (DEEP + gap), boxOf = (xs, n, gap = GAP) => ({ x0: -X0 * xs - .25, x1: X0 * xs + .25, z0: zBlock(0, n, gap) - DEEP / 2 - (gap > .3 ? gap : .05), z1: zBlock(n - 1, n, gap) + DEEP / 2 + .05, y0: 0, y1: .5 });
  function build(st, G, o = {}) {
    const n = G.blocks.length, gap = o.gap || GAP, XS = o.xs || 1.4, XH = X0 * XS, SC = Math.min(1.62, 1.2 * XS), IS = Math.min(1.16, XS / 1.15), xOf = s => (X0 - s) * XS, tileX = col => xOf(sOf(col));      // SC 수송체 · IS 떠내려오는 것의 크기
    const root = new THREE.Group(), W = { root, tiles: [], tags: [], n, xs: XS, gap }; st.scene.add(root);
    const add = m => { root.add(m); return m; }, zOf = bi => zBlock(bi, n, gap), len = COLS * TP * XS;
    const line = z => { const out = []; for (let x = XH + 15; x >= -XH - 15.01; x -= 1) out.push({ x, z, tx: -1, tz: 0 }); return out; };
    add(soil(SOIL[o.tone] ? o.tone : 'cortex'));
    // ---------- 구간: 세포 한 덩이 · 두 막의 칸 · 벽 · 물길 · 핏줄 ----------
    const flows = [], M = mk(), gates = [], gateAt = bi => { const g = new THREE.Group(); g.add(S3.mesh(MK.gate)); g.position.set(-XH + .42 + gates[bi].length * .5, 0, zOf(bi) + Z.l); root.add(g); gates[bi].push(g); return g; };
    G.blocks.forEach(B => {
      const z = zOf(B.i), k = LOOK[B.seg], thin = B.seg === 'dl', pt = B.seg === 'p1' || B.seg === 'p2', x0 = tileX(0) + TP * XS / 2, xl = tileX(COLS - 1) - TP * XS / 2;
      M.box(len + .3, .16, D.r * 2 + D.c + .06, k.cell, { y: .08, z: z + Z.c, round: .06 });      // 세포
      M.box(len + .1, .03, D.c - .1, tint(k.cell, '#ffffff', .5), { y: .168, z: z + Z.c, round: .012 });      // 세포 속(들어온 것이 지나가는 길)
      for (const [side, zz] of [['b', Z.b], ['f', Z.f]]) for (let c = 0; c < COLS; c++) M.box(TP * XS - .09, .07, D.r - .13, SIDE[side][c % 2], { x: tileX(c), y: .17, z: z + zz, round: .03 });
      M.box(len + .3, thin ? .2 : .3, .1, k.wall, { y: thin ? .1 : .15, z: z + Z.f + D.r / 2, round: .03 });      // 관강막 쪽 벽
      M.box(len + .3, .24, .08, '#c4544a', { y: .12, z: z + Z.b - D.r / 2, round: .03 });      // 기저외측막 쪽 벽
      if (pt) for (let x = xl + .1; x < x0; x += .17) M.cyl(.02, .028, .15, '#f3d9a6', { x, y: .36, z: z + Z.f + D.r / 2, n: 6 });      // 솔가장자리
      if (B.seg === 'pc') for (let c = 0; c <= COLS; c++) M.ball(.07, '#ffd84a', { x: x0 - c * TP * XS, y: .33, z: z + Z.f + D.r / 2, n: 10, r: .3, m: .6 });      // 주세포: 금빛 징
      const WL = line(z + Z.l), VL = line(z + Z.v), wl = D.l / 2, vl = D.v / 2;
      add(S3.mesh(S3.sweep(WL, [[-wl, 0], [-wl, .1], [-wl + .05, .1], [-wl + .05, .03], [wl - .05, .03], [wl - .05, .2], [wl, .2], [wl, 0]], ['#8f5a2c', '#d79a58', '#a86c37', '#c98d68', '#a86c37', '#d79a58', '#8f5a2c'], { r: .8 }), { cast: false }));
      flows.push(add(S3.flow(WL, wl - .05, .12, { speed: 1.15, a: '#1a78cf', b: '#46b8f7', c: '#eafaff' })));
      add(S3.mesh(S3.sweep(VL, [[-vl, 0], [-vl, .28], [-vl + .05, .28], [-vl + .05, .08], [vl - .05, .08], [vl - .05, .16], [vl, .16], [vl, 0]], ['#b02a28', '#e0544a', '#c4332e', '#a3121c', '#c4332e', '#e0544a', '#b02a28'], { r: .4 }), { cast: false }));
      flows.push(add(S3.flow(VL, vl - .05, .17, { speed: .9, a: '#a3121c', b: '#e23a3a', c: '#ff9c8f', r: .3 })));
      for (const [j, zz] of [[0, Z.b], [1, Z.f]]) for (let c = 0; c < COLS; c++) W.tiles.push({ li: B.i * 2 + j, bi: B.i, col: c, x: tileX(c), z: z + zz, tw: null });
      gates.push([]); for (let i = 0; i < B.gate; i++) gateAt(B.i);      // 새기 직전에 한 번 닫히는 물꼬
      W.tags.push({ bi: B.i, seg: B.seg, x: -XH - .1, z, zb: z + Z.b, zf: z + Z.f, z0: z - DEEP / 2 - gap / 2, z1: z + DEEP / 2 });
    });
    add(S3.mesh(M.done({ shade: .14, h: .3 })));
    const tileOf = (li, col) => W.tiles[li * COLS + col];

    // ---------- 떠내려오는 것 ----------
    const KINDS = ['glu', 'hco3', 'h2o', 'na', 'cl', 'ca', 'k', 'h', 'pah'], swim = {}, bare = {}; for (const k of KINDS) { swim[k] = S3.swarm(CG[k].geo, 150); bare[k] = S3.swarm(CG[k].bare, 190, { cast: true }); add(swim[k].mesh); add(bare[k].mesh); }
    const sails = S3.swarm(MK.sail, 60), pipes = S3.swarm(MK.pipe, 50), hulls = S3.swarm(MK.ship, 8); [sails, pipes, hulls].forEach(s => add(s.mesh));
    const drugM = S3.swarm(PROPS.drug, 4), chips = S3.swarm(MK.slope, 40, { cast: false }), rbc = S3.swarm(mk().spin([[0, .03], [.06, .034], [.1, .06], [.13, .05], [.14, 0], [.13, -.05], [.1, -.06], [.06, -.034], [0, -.03]], '#ff5a50', { n: 12, r: .4 }).done(), 60); [drugM, chips, rbc].forEach(s => add(s.mesh));
    const reds = []; for (let bi = 0; bi < n; bi++) for (let i = 0; i < 7; i++) reds.push({ bi, s: i * LEN / 7 + bi * .7, off: ((i * 37 + bi * 5) % 11 / 11 - .5) * .2, r: i + bi });
    const sparks = S3.sparks(root), last = {}, flies = [], pops = [], ebb = [], marks = {};
    const fly = (k, pts, dur, done, s = .62) => { flies.push({ k, pts, dur, t: 0, done, s: s * IS, r: Math.random() * 6 }); }, drift = (k, x, z, wet) => ebb.push({ k, x, z, t: 0, wet });      // drift 핏줄이나 물길에 닿은 뒤 떠내려가며 사라진다
    const topOf = s => [s.x, 1, s.z], kick = s => { if (s && s.tw) s.tw.kick = 1; }, place = id => { const p = last[id]; return p ? [p.x, .3, p.z] : null; };
    const RAFT = [[[0, 0]], [[-.2, 0], [.2, 0]], [[-.22, .06], [.22, .06], [0, -.1]], [[-.22, .1], [.22, .1], [-.2, -.12], [.2, -.12]]];      // 한데 묶인 뗏목
    const SHIP = Array.from({ length: 12 }, (_, i) => [(i >> 1) * .33 - .92, (i % 2 ? .11 : -.11)]), spread = i => i.full >= 7 ? SHIP.slice(0, i.n) : RAFT[Math.min(i.n, RAFT.length) - 1];

    // ---------- 수송체 ----------
    const BIG = [0, 1, 1.12, 1.25];      // 단계마다 크기
    function raise(s, id, lv = 1) {
      const t = TW[id], g = new THREE.Group(), back = s.li % 2 === 0; g.position.set(s.x, .2, s.z + (back ? -.06 : .1)); g.scale.setScalar(SC * BIG[lv]); if (back) g.rotation.y = PI; let mv = null;      // 앞은 세포 바깥쪽이다: 기저외측막 줄은 핏줄을, 관강막 줄은 물길을 본다
      if (t.base) g.add(S3.mesh(t.base)); if (t.move) { mv = S3.mesh(t.move, { x: t.pv[0], y: t.pv[1], z: t.pv[2] }); g.add(mv); }
      root.add(g); s.tw = { id, g, mv, t, kick: 0, ang: 0, up: id === 'aqp2' ? 0 : 1, lv: 0, sc: SC }; rankUp(s, lv); return s.tw;
    }
    // 키운 단계만큼 커지고 앞에 별이 놓인다
    function rankUp(s, lv) { const t = s.tw; if (!t || t.lv === lv) return; t.lv = lv; t.sc = SC * BIG[lv]; if (t.rank) root.remove(t.rank); t.rank = null; if (MK.rank[lv]) { t.rank = S3.mesh(MK.rank[lv]); t.rank.position.set(s.x, .2, s.z + .4); t.rank.scale.setScalar(Math.min(1.25, XS * .95)); root.add(t.rank); } t.g.scale.setScalar(t.sc); }
    const drop = s => { if (!s.tw) return; root.remove(s.tw.g); if (s.tw.rank) root.remove(s.tw.rank); if (s.tw.lock) root.remove(s.tw.lock); if (s.tw.dome) root.remove(s.tw.dome); s.tw = null; };
    const chain = s => { if (!s.tw || s.tw.lock) return; const L = S3.mesh(PROPS.lock); L.position.set(s.x, 2.2, s.z + .2); L.scale.setScalar(1.25); root.add(L); s.tw.lock = L; S3.tw(.34, k => { L.position.y = lerp(2.4, .7, k); }, { ease: S3.ease.bounce }); };
    const unchain = s => { const t = s.tw; if (!t || !t.lock) return; const L = t.lock; t.lock = null; S3.tw(.4, (k, q) => { L.position.y = .7 + Math.sin(q * PI) * 1.4; L.rotation.z = q * 5; L.scale.setScalar(1.25 * (1 - q * .8)); }, { ease: S3.ease.lin, done: () => root.remove(L) }); };
    const domeMat = new THREE.MeshStandardMaterial({ color: '#7fd4ff', transparent: true, opacity: .34, roughness: .1, emissive: '#2a8dff', emissiveIntensity: .25, depthWrite: false }), domeGeo = new THREE.SphereGeometry(.64, 20, 12);
    G.lanes.forEach(L => L.tiles.forEach((w, c) => { if (w) raise(tileOf(L.i, c), w.id, w.lv); }));

    // 호르몬이 듣는 동안 그 구간의 들머리에 떠 있는 표시
    const mark = (bi, h, pop) => { const key = bi + h; if (marks[key]) root.remove(marks[key]); const g = new THREE.Group(); g.add(S3.mesh(PROPS.horm[h])); g.position.set(XH - .1 - Object.keys(marks).filter(q => q[0] === String(bi) && q !== key).length * .62, 1, zOf(bi) + Z.c); g.scale.setScalar(1.05); root.add(g); marks[key] = g; if (pop) S3.tw(.4, k => g.scale.setScalar(1.05 * k), { ease: S3.ease.back }); };
    G.blocks.forEach(B => { for (const h in B.buff) if (B.buff[h] > 0) mark(B.i, h); });

    // ---------- 규칙이 알려 준 일 ----------
    const red = (x, z, n = 5) => sparks.burst(x, .35, z, { n, color: '#ff8d80', speed: 1.6, up: 2.2, size: .055, life: .4 }), wet = (x, z, n = 7) => sparks.burst(x, .3, z, { n, color: '#dff5ff', speed: 1.5, up: 2.2, size: .06, life: .4 });
    const land = (k, x, zz, to) => () => { (to === 'v' ? red : wet)(x, zz); drift(k, x, zz, to === 'l'); };
    W.on = e => {
      const s = e.col === undefined || e.li === undefined ? null : tileOf(e.li, e.col), bi = e.bi !== undefined ? e.bi : e.li !== undefined ? e.li >> 1 : 0, z = zOf(bi);
      if (e.t === 'place') { raise(s, e.id); const g = s.tw.g; S3.tw(.42, k => g.scale.set(SC * (1.25 - .25 * k), SC * k, SC * (1.25 - .25 * k)), { ease: S3.ease.back }); sparks.burst(s.x, .3, s.z, { n: 14, colors: ['#fff', '#ffe7a8', '#ffd05a'], speed: 2.6, up: 2, size: .07 }); }
      else if (e.t === 'bounce') {
        const g = new THREE.Group(), t = TW[e.id]; if (t.base) g.add(S3.mesh(t.base)); if (t.move) g.add(S3.mesh(t.move, { x: t.pv[0], y: t.pv[1], z: t.pv[2] })); g.position.set(s.x, .19, s.z); root.add(g); const dx = (Math.random() < .5 ? -1 : 1) * 1.2;
        S3.tw(.62, (k, q) => { g.position.set(s.x + dx * q, .19 + Math.sin(q * PI) * 1.7, s.z + .5 * q); g.rotation.z = -dx * q * 4; g.scale.setScalar(SC * (1 - q * .75)); }, { ease: S3.ease.lin, done: () => root.remove(g) }); sparks.burst(s.x, .4, s.z, { n: 12, colors: ['#ff6a5a', '#ffb0a0'], chip: 1, speed: 3, up: 2.4, size: .07 });
      }
      else if (e.t === 'grow') { if (!s.tw) raise(s, e.id, e.lv); else rankUp(s, e.lv); const t = s.tw, g = t.g; S3.tw(.5, (k, q) => { const u = t.sc * (1 + Math.sin(q * PI) * .35); g.scale.set(u, u, u); }, { ease: S3.ease.lin, done: () => g.scale.setScalar(t.sc) }); sparks.burst(s.x, .7, s.z, { n: 22, colors: ['#ffd12e', '#fff', '#ffe99a'], speed: 3, up: 3.4, size: .08, life: .8 }); }
      else if (e.t === 'rise') { const p = place(e.it); if (p) wet(p[0], z + Z.l, 12); }
      else if (e.t === 'ship') st.shake = Math.max(st.shake, .16);
      else if (e.t === 'regate') { const g = gateAt(bi); S3.tw(.5, k => { g.position.y = 1.6 * (1 - k); }, { ease: S3.ease.bounce }); }
      else if (e.t === 'dig') { drop(s); sparks.burst(s.x, .3, s.z, { n: 12, color: '#fff', speed: 2, up: 1.6, size: .08 }); }
      else if (e.t === 'carry') {
        const from = place(e.it) || [s.x, .3, z + Z[e.from]], zt = z + Z[e.to];
        if (e.id === 'pth') return fly(e.k, [from, [from[0], .9, z + Z.c], [from[0], .3, zt]], .3, () => { sparks.burst(from[0], .4, zt, { n: 8, colors: [HORM.pth.c, '#fff'], speed: 1.8, up: 2.4, size: .06, life: .5 }); drift(e.k, from[0], zt); });
        kick(s); const up = topOf(s), jx = s.x + (Math.random() - .5) * .5;
        if (e.gap) { const gx = s.x - TP * XS / 2; fly(e.k, [from, [gx, .55, z + Z.f], [gx, .55, z + Z.b], [gx, .3, zt]], .13, land(e.k, gx, zt, 'v')); fly('k', [up, [s.x, .16, z + Z.l]], .3, () => drift('k', s.x, z + Z.l, true), .5); return; }      // 굵은 상행각: K⁺ 은 관강으로 되돌아가고 Ca²⁺ 은 세포 사이로
        if (e.to === 'c') for (const [id, k] of e.born) { const c = G.citems.find(i => i.id === id), at = c ? [xOf(c.s), .3, z + Z.c + c.off * .4] : [jx, .3, z + Z.c]; last[id] = { x: at[0], z: at[2] }; fly(k, [from, up, at], CORE.K.hop / 2 + .02, null); }
        else { fly(e.k, [from, up, [jx, e.to === 'l' ? .16 : .3, zt]], .17, land(e.k, jx, zt, e.to)); for (const [id, k] of e.born) { const c = G.citems.find(i => i.id === id); if (c) fly(k, [from, up, [xOf(c.s), .3, z + Z.c]], CORE.K.hop / 2 + .02, null); } }
      }
      else if (e.t === 'gate') { const g = gates[bi].pop() || gateAt(bi); if (gates[bi].includes(g)) gates[bi].pop(); S3.tw(.5, (k, q) => { g.rotation.y = 0; g.scale.setScalar(1 + Math.sin(q * PI) * .5); g.children[0].rotation.y = q * 6; }, { ease: S3.ease.lin, done: () => S3.tw(.4, (k, q) => { g.position.y = q * 1.6; g.scale.setScalar(1 - q); }, { ease: S3.ease.lin, delay: .5, done: () => root.remove(g) }) }); st.shake = Math.max(st.shake, .14); sparks.burst(-XH + .3, .6, z + Z.l, { n: 20, colors: ['#fff', '#9fe0ff', '#ffd84a'], speed: 3.4, up: 3, size: .08, life: .7 });
        e.its.forEach(([id, k], i) => { const p = place(id) || [0, .3, z + Z.l]; S3.tw(.01, () => fly(k, [p, [p[0], 1.6, z + Z.c], [p[0], .3, z + Z.v]], .22, land(k, p[0], z + Z.v, 'v')), { delay: .1 + i * .04 }); }); }
      else if (e.t === 'make') { for (let i = 0; i < 2; i++) pops.push({ x: s.x + (i - .5) * .3, z: s.z - .1, t: -i * .08, r: Math.random() * 3 }); kick(s); }
      else if (e.t === 'lock') { chain(s); sparks.burst(s.x, .8, s.z, { n: 14, colors: ['#ffd84a', '#fff'], chip: 1, speed: 3, up: 2.5, size: .06 }); st.shake = Math.max(st.shake, .1); }
      else if (e.t === 'pry') { const t = s.tw; if (t && t.lock) { if (e.left > 0) { const L = t.lock; S3.tw(.2, k => { L.rotation.z = Math.sin(k * PI * 3) * .3 * (1 - k); }, { ease: S3.ease.lin }); } else unchain(s); } sparks.burst(s.x, .9, s.z, { n: 6, color: '#ffe27a', chip: 1, speed: 2.6, up: 2, size: .05 }); }
      else if (e.t === 'free') unchain(s);
      else if (e.t === 'block') { sparks.burst(s.x, .8, s.z, { n: 26, colors: ['#9fe0ff', '#fff', '#ffd84a'], speed: 4, up: 3, size: .08, life: .7 }); st.shake = Math.max(st.shake, .1); }
      else if (e.t === 'cast') {
        for (let c = 0; c < COLS; c++) S3.tw(.01, () => sparks.burst(tileX(c), .6, z + (c % 2 ? Z.b : Z.f), { n: e.hit ? 11 : 3, colors: e.hit ? [HORM[e.h].c, '#fff'] : ['#8a8a8a'], speed: 2.6, up: 3, size: .08, life: .7 }), { delay: c * .03 });
        if (e.hit) mark(bi, e.h, true);
      }
      else if (e.t === 'fade') { const key = bi + e.h, g = marks[key]; if (g) { delete marks[key]; S3.tw(.3, (k, q) => g.scale.setScalar(1.05 * (1 - q)), { ease: S3.ease.lin, done: () => root.remove(g) }); } }
      else if (e.t === 'leak') sparks.burst(-XH - .1, .5, z + (e.v ? Z.v : Z.l), { n: 12, colors: ['#ff4a3d', '#ffb0a0'], speed: 3, up: 3, size: .09 });
      else if (e.t === 'exit') sparks.burst(-XH - .1, .4, z + Z.l, { n: 5, colors: ['#dff5ff', '#fff'], speed: 1.6, up: 2, size: .06, life: .4 });
      else if (e.t === 'win') { for (let i = 0; i < 9; i++) S3.tw(.01, () => sparks.burst((i % 3 - 1) * 4, 1, zOf((i * 2) % n), { n: 22, colors: ['#ffe26a', '#ff8fb4', '#7fd4ff', '#9be58a', '#fff'], chip: 1, speed: 4, up: 5, size: .09, life: 1.3 }), { delay: i * .16 }); }
    };

    // ---------- 한 장면 ----------
    let clock = 0;
    W.step = (dt, real) => {                                  // dt 놀이 속 시간(느려지거나 멈춘다) · real 화면 시간
      clock += dt; flows.forEach(f => { f.userData.t.value += dt; });
      for (const k in swim) { swim[k].begin(); bare[k].begin(); } [drugM, sails, pipes, hulls].forEach(s => s.begin());
      for (const i of G.items) {
        const x = xOf(i.s), zl = zOf(i.bi) + Z.l, l = last[i.id] || (last[i.id] = {}); l.x = x; l.z = zl;
        if (i.k === 'drug') { drugM.add(x, .14, zl, Math.sin(clock * 2) * .2, .74 * IS, 0, Math.sin(clock * 3) * .06); continue; }
        if (i.dive > i.s) { pipes.add(x, .1 + Math.sin(clock * 3 + i.bob) * .02, zl + i.off * .3, .4, 1.05 * IS, 0, Math.sin(clock * 2.4 + i.bob) * .1); continue; }      // 숨은 것: 대롱만 보인다
        if (i.full >= 7) { const w = Math.sin(clock * 1.6 + i.bob) * .02; hulls.add(x, .08 + w, zl, PI, IS, 0, w); spread(i).forEach(([dx, dz], j) => bare[i.k].add(x - dx * IS, .26 + w + (j % 3) * .015, zl + dz, .3 + j, .56 * IS)); continue; }
        const raft = spread(i); raft.forEach(([dx, dz], j) => { const w = Math.sin(clock * 2.6 + i.bob + j); swim[i.k].add(x + dx * 1.3, .1 + Math.sin(clock * 3 + i.bob + j) * .022, zl + (raft.length > 1 ? dz : i.off * .3), .25 + w * .12, .74 * IS, w * .07, Math.cos(clock * 2.2 + i.bob) * .07); });
        if (i.fast) sails.add(x + .12, .16, zl + i.off * .3 - .1, .3, 1.05 * IS, 0, Math.sin(clock * 5 + i.bob) * .08);
      }
      for (const i of G.vitems) { const x = xOf(i.s), z = zOf(i.bi) + Z.v + i.off * .2, l = last[i.id] || (last[i.id] = {}); l.x = x; l.z = z; if (i.full >= 7) { const w = Math.sin(clock * 1.6 + i.bob) * .02; hulls.add(x, .16 + w, z, PI, IS * .9, 0, w); spread(i).forEach(([dx, dz], j) => bare[i.k].add(x - dx * IS * .9, .34 + w + (j % 3) * .015, z + dz * .9, .3 + j, .52 * IS)); continue; } if (i.fast) sails.add(x + .1, .3, z - .08, .3, .95 * IS, 0, Math.sin(clock * 5 + i.bob) * .08); spread(i).forEach(([dx, dz], j) => bare[i.k].add(x + dx * 1.2, .24 + Math.sin(clock * 3 + i.bob + j) * .03, z + dz * .8, .3 + Math.sin(clock * 2 + i.bob + j) * .3, .72 * IS)); }
      for (const i of G.citems) { if (i.hold > 0) continue; const x = xOf(i.s), z = zOf(i.bi) + Z.c + i.off * .4, l = last[i.id] || (last[i.id] = {}), go = l.x !== undefined && Math.abs(l.x - x) > .002; l.x = x; l.z = z; bare[i.k].add(x, .2 + (go ? Math.abs(Math.sin(clock * 9 + i.bob)) * .1 : 0), z, .3 + (go ? 0 : Math.sin(clock * 3 + i.bob) * .15), .62 * IS); }
      for (let i = flies.length - 1; i >= 0; i--) {
        const f = flies[i], m = f.pts.length - 1; f.t += dt / f.dur; const u = Math.min(m - 1e-6, f.t), j = Math.floor(u), q = u - j, a = f.pts[j], b = f.pts[j + 1], h = Math.sin(q * PI) * (m > 1 ? .3 : .8);
        if (f.t >= m) { flies.splice(i, 1); if (f.done) f.done(); continue; } bare[f.k].add(lerp(a[0], b[0], q), lerp(a[1], b[1], q) + h, lerp(a[2], b[2], q), f.r + clock * 5, f.s);
      }
      for (let i = ebb.length - 1; i >= 0; i--) { const b = ebb[i]; b.t += dt; if (b.t > 1.5) { ebb.splice(i, 1); continue; } const x = b.x - b.t * 1.5 * XS, s = .6 * IS * Math.min(1, (1.5 - b.t) * 2); (b.wet ? swim : bare)[b.k].add(x, (b.wet ? .1 : .22) + Math.sin(clock * 3 + b.x) * .02, b.z, .3, s); }
      for (const k in swim) { swim[k].end(); bare[k].end(); } [drugM, sails, pipes, hulls].forEach(s => s.end());
      rbc.begin(); for (const r of reds) { r.s = (r.s + dt * .8) % LEN; rbc.add(xOf(r.s), .2, zOf(r.bi) + Z.v + r.off, r.r + clock * .6, .8, .5 + Math.sin(clock + r.r) * .3); } rbc.end();
      chips.begin(); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.t > .95) { pops.splice(i, 1); continue; } if (p.t > 0) chips.add(p.x, .8 + Math.sin(Math.min(1, p.t * 1.5) * PI / 2) * 1, p.z, p.r + p.t * 3, .7 * Math.min(1, p.t * 7, (.95 - p.t) * 5)); } chips.end();
      // 수송체의 움직임
      for (const s of W.tiles) {
        const L = G.lanes[s.li], B = G.blocks[s.bi], w = L.tiles[s.col], t = s.tw; if (!t) { if (w) raise(s, w.id, w.lv); continue; } if (!w || w.id !== t.id) { drop(s); continue; } if (w.lv !== t.lv) rankUp(s, w.lv);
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
          case 'slot': t.up = Math.max(0, Math.min(1, t.up + (B.buff.adh > 0 ? dt * 3 : -dt * 2))); m.position.y = pv[1] - (1 - t.up) * .42; m.visible = t.up > .02; m.scale.y = .3 + t.up * .7 + h * .08; break;      // AQP2: ADH 가 와야 올라온다
        } else if (h > 0) t.g.scale.set(t.sc * (1 + h * .07), t.sc * (1 - h * .09), t.sc * (1 + h * .07)); else if (t.was) t.g.scale.setScalar(t.sc); t.was = h > 0;
        if (w.shield && !t.dome) { t.dome = new THREE.Mesh(domeGeo, domeMat); t.dome.position.set(s.x, .6, s.z + .06); t.dome.renderOrder = 4; root.add(t.dome); } else if (!w.shield && t.dome) { root.remove(t.dome); t.dome = null; }
        if (t.dome) t.dome.scale.setScalar(1.05 + Math.sin(clock * 4) * .04);
        if (w.lock > 0 && !t.lock) chain(s); else if (w.lock <= 0 && t.lock) unchain(s);
      }
      for (const key in marks) { const g = marks[key]; g.position.y = 1 + Math.sin(clock * 2.4 + g.position.z) * .08; g.rotation.y = Math.sin(clock * 1.3) * .4; }
      sparks.step(real);
    };
    [...Object.values(CG).flatMap(k => [k.geo, k.bare]), ...Object.values(TW).flatMap(t => [t.base, t.move]), ...Object.values(PROPS.horm), PROPS.lock, PROPS.drug, PROPS.shield, ...Object.values(MK).flat()].forEach(g => { if (g) g.userData.keep = 1; });
    W.free = () => { S3.stop(); domeGeo.dispose(); domeMat.dispose(); st.scene.remove(root); root.traverse(m => { if (m.isMesh || m.isInstancedMesh) { if (!m.geometry.userData.keep) m.geometry.dispose(); if (m.material && m.material !== S3.mat && m.material.dispose) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } if (m.isInstancedMesh) m.dispose(); } }); };
    // 칸 단추는 제 줄에 딸린 띠까지 덮는다: 기저외측막 줄은 핏줄에서 세포 가운데까지, 관강막 줄은 세포 가운데에서 물길까지(손가락으로 누르기 쉽게)
    W.zOf = zOf; W.half = { x: TP * XS / 2 }; W.span = li => { const z = zOf(li >> 1); return li % 2 ? [z + Z.c, z + DEEP / 2 + .06] : [z - DEEP / 2 - .06, z + Z.c]; };
    W.sayAt = bi => ({ x: 0, z: zOf(bi) + Z.c });
    W.edge = (bi, strip) => ({ x: XH, z: zOf(bi) + Z[strip] });      // 들어오는 쪽 끝(다음 물결 알림이 놓이는 곳)
    W.box = boxOf(XS, n, gap);
    W.aim = bi => ({ x0: -XH, x1: XH, z0: zOf(bi) - DEEP / 2, z1: zOf(bi) + DEEP / 2 });
    return W;
  }
  const towerParts = id => { const t = TW[id]; return [[t.base], [t.move, t.pv]]; };
  return { build, shots: S3.shots, towerParts, boxOf, GAP };
})();
