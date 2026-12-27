/* 콩팥 수비대 — 눈에 보이는 판. 규칙(core.js)이 쌓아 둔 일을 보고 짐 · 수송체 · 물길을 움직인다. 규칙에는 손대지 않는다.
   눕힌 화면에서는 물길이 위 → 오른쪽 → 아래로, 세운 화면에서는 왼쪽 → 아래 → 오른쪽으로 흐른다(가로 세로를 맞바꿈). */
const WORLD = (() => {
  'use strict';
  const TW = PROPS.T, CG = PROPS.cargo, PI = Math.PI, mk = S3.make, { clamp, lerp } = S3, SC = 1.2;
  const LOOK = {
    p1: { floor: '#f7d09a', wall: '#b9773c', deco: 'pine' }, p2: { floor: '#efbe84', wall: '#a86a33', deco: 'pine' }, dl: { floor: '#dcedf4', wall: '#e0b27a', thin: 1 }, tal: { floor: '#c3b2d6', wall: '#2c2733', deco: 'tar' },
    dct: { floor: '#aadcc6', wall: '#2c2733', deco: 'tar' }, pc: { floor: '#f8db74', wall: '#7f55c7', deco: 'crown' }, ia: { floor: '#fdf8ea', wall: '#e7dcc0', deco: 'egg' }, ib: { floor: '#dcc39a', wall: '#a07c4d', deco: 'cloth' },
  };
  const spots = n => n === 1 ? [0] : n === 2 ? [-.62, .62] : [-.9, 0, .9];
  const HD = 1.1, HW = 1.35, WL = .95;                       // 방의 반깊이 · 반너비 · 벽이 선 자리

  // 방 하나. +z 가 물길 쪽
  function room(seg, nf, nb) {
    const L = LOOK[seg], M = mk(), fs = nf ? spots(nf) : [], bs = nb ? spots(nb) : [];
    M.box(HW * 2, .16, HD * 2, L.floor, { y: .04, round: .07, r: .9 });
    M.box(HW * 2 - .26, .02, .98, '#ffffff', { y: .125, round: .01, r: .95 });
    for (const k of [-1, 1]) M.box(.13, .24, HD * 2 - .3, L.wall, { x: k * (HW - .065), y: .2, round: .05, r: .8 });
    const wall = (at, list, color, h, d, stone) => {          // 자리(받침)를 비우고 그 사이를 벽으로 메운다
      const cuts = [-HW, ...list.flatMap(x => [x - .4, x + .4]), HW]; if (!list.length) { cuts.length = 0; cuts.push(-HW, HW); }
      for (let i = 0; i < cuts.length; i += 2) {
        const w = cuts[i + 1] - cuts[i], x = (cuts[i] + cuts[i + 1]) / 2; if (w < .06) continue;
        if (stone) { const n = Math.max(1, Math.round(w / .42)); for (let j = 0; j < n; j++) M.box(w / n - .02, h * (.92 + ((i + j) % 3) * .06), d, (i + j) % 2 ? '#a3adb9' : '#8f9aa7', { x: cuts[i] + w / n * (j + .5), y: h / 2 + .06, z: at, round: .05, r: .95 }); }
        else { M.box(w, h, d, color, { x, y: h / 2 + .06, z: at, round: .05, r: L.deco === 'tar' ? .25 : .8 }); const n = Math.max(1, Math.round(w / .3)); if (L.deco !== 'tar') for (let j = 1; j < n; j++) M.box(.018, h * .9, d + .012, '#5c3517', { x: cuts[i] + w / n * j, y: h / 2 + .05, z: at, round: .002 }); }
        if (!stone && L.deco === 'pine') for (let j = 0, n = Math.max(1, Math.round(w / .2)); j < n; j++) { const px = cuts[i] + w / n * (j + .5); M.cone(.13, .34, j % 2 ? '#2f8f4a' : '#3fa75c', { x: px, y: .5, z: at + .1, n: 7, r: .9 }).cone(.1, .26, '#55bd6e', { x: px, y: .64, z: at + .1, n: 7, r: .9 }); }
        if (!stone && L.deco === 'tar') for (let j = 0, n = Math.max(1, Math.round(w / .26)); j < n; j++) M.ball(.075, '#1d1922', { x: cuts[i] + w / n * (j + .5), y: h + .03, z: at + .06, sy: .8, n: 8, r: .15 });
      }
    };
    wall(WL, fs, L.wall, L.thin ? .26 : .36, L.thin ? .14 : .2); wall(-WL, bs, '', .4, .22, true);
    if (L.deco === 'crown') { for (const k of [-1, 1]) { const x = k * (HW - .07), z = WL; M.cyl(.13, .11, .12, PROPS.C.gold, { x, y: .5, z, n: 12, r: .3, m: .6 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; M.cone(.035, .12, PROPS.C.gold, { x: x + Math.cos(a) * .1, y: .6, z: z + Math.sin(a) * .1, n: 6, r: .3, m: .6 }); } } }
    if (L.deco === 'egg') for (const k of [-1, 1]) M.ball(.17, '#fffdf4', { x: k * (HW - .07), y: .5, z: WL, sy: 1.3, n: 14, r: .5 });
    if (L.deco === 'cloth') for (const k of [-1, 1]) M.box(.3, .34, .05, '#c9ab78', { x: k * (HW - .1), y: .34, z: WL + .12, rz: k * .1, round: .02, r: 1 });
    for (const x of fs) M.cyl(.36, .39, .1, L.wall, { x, y: .1, z: WL, n: 20, r: .7 }).cyl(.3, .3, .02, '#fff3d6', { x, y: .155, z: WL, n: 20, r: .9 });
    for (const x of bs) M.cyl(.36, .39, .1, '#8f9aa7', { x, y: .1, z: -WL, n: 20, r: .9 }).cyl(.3, .3, .02, '#ffe4e0', { x, y: .155, z: -WL, n: 20, r: .9 });
    return M.done({ shade: .16, h: .3 });
  }

  // 땅: 겉질은 살굿빛, 속질(오른쪽 · 깊은 곳)은 짙은 자줏빛에 부챗살 무늬
  function soil(tall, salt, lx = 36, lz = 24) {
    const c = document.createElement('canvas'), w = c.width = 1536, h = c.height = 1024, x = c.getContext('2d'), R = CORE.rng(31);
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#f2a98a'); g.addColorStop(salt ? .46 : .8, '#ec997c'); g.addColorStop(salt ? .72 : 1, salt ? '#c96a68' : '#e58d72'); if (salt) g.addColorStop(1, '#a94f5c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) { const a = R() * w, b = R() * h, r = 20 + R() * 70; x.fillStyle = i % 2 ? 'rgba(255,214,186,.10)' : 'rgba(150,50,40,.05)'; x.beginPath(); x.ellipse(a, b, r, r * .7, R() * 3, 0, 7); x.fill(); }
    if (salt) { x.strokeStyle = 'rgba(255,190,190,.13)'; x.lineWidth = 7; for (let i = 0; i < 40; i++) { const y = h * (i + .5) / 40; x.beginPath(); x.moveTo(w * .52, y); x.lineTo(w, h / 2 + (y - h / 2) * .55); x.stroke(); } }
    for (let i = 0; i < 420; i++) { const a = R() * w, b = R() * h, r = 2 + R() * 4; x.fillStyle = i % 3 ? 'rgba(190,80,64,.16)' : 'rgba(255,232,210,.28)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(lx, lz), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.rotation.x = -PI / 2; if (tall) { m.rotation.z = -PI / 2; m.scale.y = -1; m.material.side = THREE.DoubleSide; } m.receiveShadow = true; return m;
  }

  function build(st, G, o = {}) {
    const tall = !!o.tall, root = new THREE.Group(), W = { root, socks: [], tags: [] }, map = tall ? (x, z) => [z, x] : (x, z) => [x, z], A = tall ? [0, 1] : [1, 0]; st.scene.add(root);
    const turn = tr => tr.pts.map(p => { const [x, z] = map(p.x, p.z), [tx, tz] = map(p.tx, p.tz); return { x, z, tx, tz }; });
    const PL = turn(G.path), VL = turn(G.vein), add = m => { root.add(m); return m; };
    const on = (L, s, off, out) => { const f = clamp(s, 0, (L.length - 1.001) / 10) * 10, i = f | 0, k = f - i, a = L[i], b = L[i + 1], ex = s < 0 ? s : 0; out = out || {}; out.tx = lerp(a.tx, b.tx, k); out.tz = lerp(a.tz, b.tz, k); out.x = lerp(a.x, b.x, k) - out.tz * off + a.tx * ex; out.z = lerp(a.z, b.z, k) + out.tx * off + a.tz * ex; return out; };

    // ---------- 땅 · 물길 · 핏줄 ----------
    add(soil(tall, G.stage.salt));
    const every = (L, n) => L.filter((p, i) => i % n === 0 || i === L.length - 1);
    // 그리는 길은 화면 밖까지 넉넉히 늘인다(놀이의 길이는 그대로)
    const longer = (L, a, b) => { const p = L[0], q = L[L.length - 1], r = L.slice(); if (a) r.unshift({ x: p.x - p.tx * a, z: p.z - p.tz * a, tx: p.tx, tz: p.tz }); if (b) r.push({ x: q.x + q.tx * b, z: q.z + q.tz * b, tx: q.tx, tz: q.tz }); return r; };
    const glom = !!G.stage.glom, GL = [-7.4, -3.3], P3 = longer(every(PL, 2), glom ? .5 : 14, 14), V3 = longer(every(VL, 2), glom ? .6 : 0, glom ? 0 : 14);
    add(S3.mesh(S3.sweep(P3, [[-1.02, -.02], [-1.0, .06], [1.0, .06], [1.02, -.02]], '#d98f6f', { r: 1 }), { cast: false }));
    // 물길 벽. 방이 붙은 자리는 비운다: 방의 앞벽(관강막)이 곧 물길 벽이다
    const near = (x, z) => G.cells.some(c => { const [a, b] = map(c.x, c.z), n = map(0, c.dir), dx = x - a, dz = z - b; return Math.abs(dx * A[0] + dz * A[1]) < HW - .03 && Math.abs(dx * n[0] + dz * n[1] - WL) < .45; });
    for (const k of [-1, 1]) { let run = k ? [P3[0]] : []; const end = () => { if (run.length > 1) add(S3.mesh(S3.sweep(run, k < 0 ? [[-.9, 0], [-.9, .3], [-.74, .3], [-.74, 0]] : [[.74, 0], [.74, .3], [.9, .3], [.9, 0]], ['#8f5a2c', '#d79a58', '#a86c37'], { r: .8 }))); run = []; }; PL.forEach((p, i) => { if (near(p.x - p.tz * .82 * k, p.z + p.tx * .82 * k)) end(); else if (!run.length || i % 2 === 0 || i === PL.length - 1) run.push(p); }); run.push(P3[P3.length - 1]); end(); }
    const water = add(S3.flow(P3, .75, .15, { speed: 1.5, a: '#1a78cf', b: '#46b8f7', c: '#eafaff' }));
    const M = mk(); for (let s = 12; s < PL.length - 4; s += 17) { const p = PL[s]; for (const k of [-1, 1]) if (!near(p.x - p.tz * .82 * k, p.z + p.tx * .82 * k)) M.cyl(.085, .1, .46, '#7c4a22', { x: p.x - p.tz * .82 * k, y: .2, z: p.z + p.tx * .82 * k, n: 8, r: .8 }).ball(.095, '#c98a4a', { x: p.x - p.tz * .82 * k, y: .44, z: p.z + p.tx * .82 * k, n: 8, sy: .6, r: .7 }); } add(S3.mesh(M.done()));
    const arc = []; for (let i = 0; i <= 8; i++) { const a = PI * (1 + i / 8); arc.push([Math.cos(a) * .52, .44 + Math.sin(a) * .42]); }
    const out = arc.map(p => [p[0] * 1.17, .44 + (p[1] - .44) * 1.17]).reverse();
    add(S3.mesh(S3.sweep(V3, [[-.61, .02], [-.61, .44], [-.5, .47], ...arc.slice(1, -1), [.5, .47], [.61, .44], [.61, .02]], '#d63a34', { r: .35 })));
    const blood = add(S3.flow(V3, .47, .27, { speed: 1.2, a: '#a3121c', b: '#e23a3a', c: '#ff9c8f', r: .3 })); void out;
    const vHead = on(VL, glom ? VL.length / 10 : 0, 0), H = mk(); H.ring(.42, .2, '#c92f2b', { y: .16, n: 22, r: .35 }).ball(.5, '#d63a34', { y: .1, n: 18, sy: .55, r: .35 }); const hm = add(S3.mesh(H.done(), { x: vHead.x, z: vHead.z })); hm.rotation.y = Math.atan2(vHead.tx, vHead.tz);
    if (glom) {      // 굵게 들어와(수입세동맥) 실뭉치를 돌고 가늘게 나간다(원심세동맥)
      const [x, z] = map(...GL), g = S3.mesh(PROPS.bowl, { x, z }); g.scale.setScalar(1.06); add(g); add(S3.mesh(PROPS.tuft, { x, z }));
      const q = (a, b) => { const [u, v] = map(a, b), [tu, tv] = map(1, 0); return { x: u, z: v, tx: tu, tz: tv }; }, IN = [q(-18, GL[1]), q(-12, GL[1]), q(-7.7, GL[1])];
      add(S3.mesh(S3.sweep(IN, [[-.61, .02], [-.61, .74], [-.5, .77], ...arc.slice(1, -1).map(p => [p[0], p[1] + .3]), [.5, .77], [.61, .74], [.61, .02]], '#d63a34', { r: .35 }))); const bl = add(S3.flow(IN, .47, .57, { speed: 1.6, a: '#a3121c', b: '#e23a3a', c: '#ff9c8f', r: .3 })); W.into = bl; }
    // 핏줄을 도는 적혈구
    const rbc = S3.swarm(mk().spin([[0, .03], [.06, .034], [.1, .06], [.13, .05], [.14, 0], [.13, -.05], [.1, -.06], [.06, -.034], [0, -.03]], '#ff5a50', { n: 14, r: .4 }).done(), 40); add(rbc.mesh);
    const cellsRBC = Array.from({ length: Math.round(G.vein.len * 1.3) }, (_, i) => ({ s: i / 1.3, off: ((i * 37) % 11 / 11 - .5) * .6, r: i }));

    // 둑의 살림: 솔 · 통 · 궤짝 · 등불 · 돌(물길과 방을 비켜서)
    { const D = mk(), R = CORE.rng([...String(G.stage.id)].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) * 13 + 3), put = []; let n = 0;
      const pine = (x, z, s) => { D.cyl(.07 * s, .1 * s, .3 * s, '#7a4a26', { x, y: .15 * s, z, n: 8 }); [[.46, .62, .5], [.37, .55, .84], [.26, .5, 1.16]].forEach(([r, h, y], i) => D.cone(r * s, h * s, ['#2f8a4b', '#3a9f59', '#52bb6d'][i], { x, y: y * s, z, n: 9, r: .95 })); };
      const barrel = (x, z, s) => D.spin([[0, 0], [.2, 0], [.26, .2], [.25, .3], [.2, .46], [0, .46]].map(p => [p[0] * s, p[1] * s]), '#a8662e', { x, z, n: 14 }).ring(.245 * s, .022 * s, '#5b626b', { x, y: .13 * s, z, rx: PI / 2, n: 14, k: 6, m: .5 }).ring(.245 * s, .022 * s, '#5b626b', { x, y: .33 * s, z, rx: PI / 2, n: 14, k: 6, m: .5 });
      const rock = (x, z, s) => D.add(new THREE.IcosahedronGeometry(.24 * s, 0), '#b8a7a2', { x, y: .1 * s, z, ry: x * 3, sy: .75, r: .95 }).add(new THREE.IcosahedronGeometry(.15 * s, 0), '#9f8d8a', { x: x + .26 * s, y: .06 * s, z: z + .08, ry: z, sy: .8, r: .95 });
      const box = (x, z, s) => D.box(.44 * s, .4 * s, .44 * s, '#cf9350', { x, y: .2 * s, z, ry: x, round: .03 }).box(.47 * s, .06 * s, .47 * s, '#9a6430', { x, y: .32 * s, z, ry: x, round: .015 });
      const lamp = (x, z, s) => D.cyl(.03, .045, .95 * s, '#5c3a20', { x, y: .47 * s, z, n: 8 }).box(.22, .26, .22, '#ffdf8a', { x, y: 1.02 * s, z, round: .05, e: .75 }).cone(.2, .13, '#8f3b22', { x, y: 1.22 * s, z, n: 4 });
      const R0 = G.stage.wide ? 9.3 : 8.2;
      for (let i = 0; i < 900 && n < 30; i++) { const a = -8.8 + R() * (R0 + 9.4), b = -5.7 + R() * 11.4; if (G.path.pts.some((p, j) => j % 5 === 0 && Math.hypot(p.x - a, p.z - b) < 1.35) || Math.abs(b) < 1.1 && a < R0 - 1.4 || glom && (Math.hypot(a - GL[0], b - GL[1]) < 1.9 || a < GL[0] + .9 && b < 1.2) || G.cells.some(c => Math.abs(c.x - a) < HW + .42 && Math.abs(c.z - b) < HD + .3) || put.some(p => Math.hypot(p[0] - a, p[1] - b) < .95)) continue; put.push([a, b]); n++; const [x, z] = map(a, b), s = .75 + R() * .3; [pine, rock, glom ? rock : barrel, pine, box, rock, lamp][n % 7](x, z, s); }
      if (n) add(S3.mesh(D.done({ shade: .2, h: .3 }))); W.decor = put; }

    // ---------- 방 ----------
    const geos = {};
    G.cells.forEach(c => {
      const [x, z] = map(c.x, c.z), n = map(0, c.dir), key = c.seg + c.f.length + c.b.length; geos[key] = geos[key] || room(c.seg, c.f.length, c.b.length);
      const m = add(S3.mesh(geos[key], { x, z })); m.rotation.y = Math.atan2(n[0], n[1]);
      c.view = { x, z, n, shown: Object.assign({}, c.stock), mesh: m };
      [['f', c.f.length, WL], ['b', c.b.length, -WL]].forEach(([side, k, d]) => { if (k) spots(k).forEach((a, i) => W.socks.push({ ci: c.i, side, si: i, x: x + A[0] * a + n[0] * d, z: z + A[1] * a + n[1] * d, tw: null })); });
    });
    const sockOf = (ci, side, si) => W.socks.find(s => s.ci === ci && s.side === side && s.si === si);
    // 이어진 같은 구간마다 이름표 하나: 물길 건너 바깥쪽(세운 화면에서는 방 위쪽)
    const groups = []; G.cells.forEach(c => { const g = groups[groups.length - 1]; if (g && g.seg === c.seg && g.dir === c.dir) g.list.push(c); else groups.push({ seg: c.seg, dir: c.dir, list: [c] }); });
    groups.forEach(g => { const vs = g.list.map(c => c.view), mx = (Math.min(...vs.map(v => v.x)) + Math.max(...vs.map(v => v.x))) / 2, mz = Math.min(...vs.map(v => v.z)), n = vs[0].n; W.tags.push(tall ? { seg: g.seg, x: mx, y: .3, z: mz - HW - .28, tall: 1 } : { seg: g.seg, x: mx, y: .1, z: vs[0].z + n[1] * (1.79 + 1.32) }); });

    // ---------- 짐 ----------
    const swim = {}, bare = {}; for (const k in CG) { swim[k] = S3.swarm(CG[k].geo, 90); bare[k] = S3.swarm(CG[k].bare, 110, { cast: true }); add(swim[k].mesh); add(bare[k].mesh); }
    const drugM = S3.swarm(PROPS.drug, 3), coins = S3.swarm(PROPS.coin(mk(), { s: 1.25 }).done(), 60, { cast: false }), pips = S3.swarm(mk().ball(.07, '#ffd84a', { n: 8, r: .3, e: .25 }).done(), 120, { cast: false }); [drugM, coins, pips].forEach(s => add(s.mesh));
    const sparks = S3.sparks(root), last = {}, hide = {}, flies = [], pops = [];
    // 큰 뗏목: 짐이 줄수록 위에서부터 비어 간다. 실린 것이 많으면 한 자리가 여럿을 대신한다
    const boats = {}, PILE = [[-.3, .74, 0], [.1, .74, .1], [.44, .74, -.06], ...[-.5, -.14, .22, .56].flatMap(x => [-.24, .24].map(z => [x, .5, z])), ...[-.7, -.34, .02, .38, .72].flatMap(x => [-.46, 0, .46].map(z => [x, .27, z]))];
    const boat = r => { const g = new THREE.Group(); g.add(S3.mesh(PROPS.barge), S3.mesh(PROPS.flag)); g.userData.size = 1 + G.items.reduce((m, i) => i.on === r ? Math.max(m, i.slot) : m, 0); root.add(g); return boats[r.id] = g; };
    W.raftAt = r => on(PL, r.s, 0, {});
    const saltG = G.stage.salt ? S3.swarm(mk().add(new THREE.OctahedronGeometry(.16, 0), '#ffffff', { sy: 1.5, y: .14, r: .25 }).add(new THREE.OctahedronGeometry(.11, 0), '#f3ecff', { sy: 1.4, x: .16, y: .1, z: .05, rz: -.4, r: .25 }).add(new THREE.OctahedronGeometry(.09, 0), '#ffffff', { sy: 1.3, x: -.13, y: .08, z: .08, rz: .5, r: .25 }).done(), 170) : null, salts = [];
    if (saltG) { add(saltG.mesh); const R = CORE.rng(5); for (let i = 0; i < 1400 && salts.length < 160; i++) { const a = -5 + R() * 14, b = -5.6 + R() * 11.2; if (G.path.pts.some((p, j) => j % 4 === 0 && Math.hypot(p.x - a, p.z - b) < 1.18) || Math.abs(b) < .85 && a < (G.stage.wide ? 6.8 : 5.7) || W.decor.some(p => Math.hypot(p[0] - a, p[1] - b) < .5) || G.cells.some(c => Math.abs(c.x - a) < HW + .16 && Math.abs(c.z - b) < HD + .16)) continue; const [x, z] = map(a, b); salts.push({ x, z, r: R() * 6, s: .7 + R() * .8, d: clamp((a + 5) / 13, 0, 1) }); } }

    // 세포 안에 쌓인 것이 놓일 자리
    const slot = (c, k, i) => { const v = c.view; let a, n; if (k === 'na') { a = -1.02 + (i % 3) * .32; n = .21 - Math.floor(i / 3) * .42; } else if (k === 'glu') { a = .5 + (i % 2) * .4; n = .2 - Math.floor(i / 2) * .42; } else if (k === 'cl') { a = .06 + (i % 4) * .32; n = .22 - Math.floor(i / 4) * .44; } else if (k === 'h2o') { a = .3 + (i % 3) * .34; n = .2 - Math.floor(i / 3) * .42; } else { a = -.08 + (i % 2) * .16; n = .36 - i * .18; } return [v.x + A[0] * a + v.n[0] * n, v.z + A[1] * a + v.n[1] * n]; };
    const veinAt = (c, k) => { const p = on(VL, c.vs + k, 0), v = c.view; return [p.x + v.n[0] * .12, p.z + v.n[1] * .12]; };
    // 날아가는 것: 점들을 차례로 포물선으로 잇는다
    const fly = (k, pts, dur, done, s = .62) => { flies.push({ k, pts, dur, t: 0, i: 0, done, s, r: Math.random() * 6 }); };
    const coin = (x, z, n) => { for (let i = 0; i < n; i++) pops.push({ x: x + (Math.random() - .5) * .3, z: z + (Math.random() - .5) * .2, t: -i * .06, r: Math.random() * 3 }); };
    const topOf = s => [s.x, .95, s.z], kick = (s, v = 1) => { if (s && s.tw) { s.tw.kick = v; s.tw.n = (s.tw.n || 0) + 1; } };
    const place = id => { const p = last[id]; return p ? [p.x, .2, p.z] : null; };
    const home = (c, k, from, mid) => { const v = c.view, i = clamp(v.shown[k] + (v.wait = v.wait || {}, v.wait[k] || 0), 0, 11), [x, z] = slot(c, k, Math.min(i, CORE.CAP[k] - 1)); v.wait[k] = (v.wait[k] || 0) + 1; fly(k, [from, mid, [x, .16, z]], .24, () => { v.wait[k]--; v.shown[k]++; }); };
    const thru = (c, k, from, mid, n) => { const [x, z] = veinAt(c, (Math.random() - .5) * .9), v = c.view; fly(k, [from, mid, [v.x + (Math.random() - .5) * .6 * A[0], .35, v.z + (Math.random() - .5) * .6 * A[1]], [x, .3, z]], .22, () => { sparks.burst(x, .35, z, { n: 5, color: '#ff8d80', speed: 1.6, up: 2.2, size: .055, life: .4 }); coin(x, z, n || 1); }); };

    // ---------- 수송체 ----------
    function raise(s, id) {
      const t = TW[id], g = new THREE.Group(); g.position.set(s.x, .15, s.z); g.scale.setScalar(SC); let mv = null; if (t.base) g.add(S3.mesh(t.base)); if (t.move) { mv = S3.mesh(t.move, { x: t.pv[0], y: t.pv[1], z: t.pv[2] }); g.add(mv); }
      root.add(g); s.tw = { id, g, mv, t, kick: 0, spin: 0, ang: 0, lv: 0, up: id === 'aqp2' ? 0 : 1 }; return s.tw;
    }
    const drop = s => { if (!s.tw) return; root.remove(s.tw.g); if (s.tw.lock) root.remove(s.tw.lock); if (s.tw.dome) root.remove(s.tw.dome); s.tw = null; };
    const chain = (s, soft) => { if (!s.tw || s.tw.lock) return; const L = S3.mesh(PROPS.lock); L.position.set(s.x, 2.2, s.z); L.scale.setScalar(soft ? 1.05 : 1.25); root.add(L); s.tw.lock = L; S3.tw(.34, k => { L.position.y = lerp(2.4, .62, k); }, { ease: S3.ease.bounce }); };
    const domeMat = new THREE.MeshStandardMaterial({ color: '#7fd4ff', transparent: true, opacity: .34, roughness: .1, emissive: '#2a8dff', emissiveIntensity: .25, depthWrite: false }), domeGeo = new THREE.SphereGeometry(.62, 20, 12);
    G.cells.forEach(c => ['f', 'b'].forEach(sd => c[sd].forEach((w, si) => { if (w) { const s = sockOf(c.i, sd, si); raise(s, w.id).lv = w.lv; } })));      // 하던 판을 돌려놓을 때
    // 닿는 곳: 고른 방이 짐을 건질 수 있는 물길을 밝힌다
    let reach = null; W.reach = c => { if (reach) { root.remove(reach); reach.geometry.dispose(); reach = null; } if (!c || !c.f.length) return; const a = Math.max(0, Math.round((c.s - CORE.HALF) * 10)), L = PL.slice(a, Math.round((c.s + CORE.HALF) * 10)), g = S3.sweep(every(L, 2), [[-.74, .175], [.74, .175]], '#fff'); reach = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: .34, depthWrite: false })); reach.renderOrder = 2; root.add(reach); };

    // ---------- 규칙이 알려 준 일 ----------
    W.on = e => {
      const c = e.ci === undefined ? null : G.cells[e.ci], s = e.side ? sockOf(e.ci, e.side, e.si) : null;
      if (e.t === 'place') { raise(s, e.id); const g = s.tw.g; S3.tw(.42, k => g.scale.set(SC * (1.25 - .25 * k), SC * k, SC * (1.25 - .25 * k)), { ease: S3.ease.back }); sparks.burst(s.x, .25, s.z, { n: 14, colors: ['#fff', '#ffe7a8', '#ffd05a'], speed: 2.6, up: 2, size: .07 }); }
      else if (e.t === 'bounce') { const g = new THREE.Group(), t = TW[e.id]; if (t.base) g.add(S3.mesh(t.base)); if (t.move) g.add(S3.mesh(t.move, { x: t.pv[0], y: t.pv[1], z: t.pv[2] })); g.position.set(s.x, .15, s.z); root.add(g); const dx = (Math.random() < .5 ? -1 : 1) * 1.2; S3.tw(.62, (k, q) => { g.position.set(s.x + dx * q, .15 + Math.sin(q * PI) * 1.7, s.z + .5 * q); g.rotation.z = -dx * q * 4; g.scale.setScalar(SC * (1 - q * .75)); }, { ease: S3.ease.lin, done: () => root.remove(g) }); sparks.burst(s.x, .4, s.z, { n: 12, colors: ['#ff6a5a', '#ffb0a0'], chip: 1, speed: 3, up: 2.4, size: .07 }); }
      else if (e.t === 'up') { s.tw.lv = e.lv; s.tw.kick = 1; sparks.burst(s.x, .9, s.z, { n: 18, colors: ['#ffe26a', '#fff', '#ffc531'], speed: 2.4, up: 3, size: .07, life: .7 }); const g = s.tw.g; S3.tw(.4, k => g.scale.setScalar(SC * (1.35 - .35 * k)), { ease: S3.ease.back }); }
      else if (e.t === 'sell') { drop(s); sparks.burst(s.x, .3, s.z, { n: 12, color: '#fff', speed: 2, up: 1.6, size: .08 }); }
      else if (e.t === 'grab') {
        kick(s); const free = e.id === 'napi' ? ['pi'] : c.seg === 'dct' ? ['cl'] : [];
        e.ids.forEach(i => { const from = place(i.id) || topOf(s); if (e.thru || free.includes(i.k)) thru(c, i.k, from, topOf(s), 1); else home(c, i.k, from, topOf(s)); });
      }
      else if (e.t === 'fizz') { const sk = sockOf(e.ci, 'f', e.si), from = place(e.ids[0].id) || topOf(sk); fly('h', [topOf(sk), [from[0], .3, from[2]]], .2, () => { sparks.burst(from[0], .4, from[2], { n: 12, colors: ['#e9eef2', '#c3ccd4', '#fff'], speed: 1.5, up: 2.6, size: .12, life: .7, grav: -1 }); thru(c, 'hco3', from, topOf(sk), 2); }, .5); }
      else if (e.t === 'dump') { const sk = sockOf(e.ci, 'f', e.si); kick(sk); if (c.view.shown.k > 0 && e.k === 'k') c.view.shown.k--; hide[e.it] = .34; fly(e.k, [topOf(sk), [sk.x + c.view.n[0] * 1.05, .2, sk.z + c.view.n[1] * 1.05]], .34, () => sparks.burst(sk.x + c.view.n[0], .25, sk.z + c.view.n[1], { n: 6, color: '#dff5ff', speed: 1.4, up: 2, size: .06, life: .4 }), .75); if (e.gold) coin(sk.x, sk.z, 1); }
      else if (e.t === 'out') {
        kick(s); const [x, z] = veinAt(c, 0); let n = 0;
        e.ks.forEach((k, i) => { if (c.view.shown[k] > 0) c.view.shown[k]--; const [a, b] = slot(c, k, c.view.shown[k]), dx = (i - (e.ks.length - 1) / 2) * .28; fly(k, [[a, .2, b], [s.x, .8, s.z], [x + (s.x - c.view.x) * A[0] + dx * A[0], .3, z + (s.z - c.view.z) * A[1] + dx * A[1]]], .2 + i * .03, () => { sparks.burst(x + (s.x - c.view.x) * A[0], .35, z + (s.z - c.view.z) * A[1], { n: 4, color: '#ff8d80', speed: 1.5, up: 2, size: .055, life: .4 }); if (!n++) coin(x + (s.x - c.view.x) * A[0], z + (s.z - c.view.z) * A[1], Math.min(3, e.ks.length)); }); });
        if (e.id === 'pump') { const kin = e.kin && e.kin.length ? e.kin : null; for (let i = 0; i < 2; i++) { const from = kin && kin[i] ? place(kin[i]) : null; if (kin && !kin[i]) break; if (kin) home(c, 'k', from || topOf(s), topOf(s)); else fly('k', [[x + (s.x - c.view.x) * A[0] + (i - .5) * .3 * A[0], .3, z + (s.z - c.view.z) * A[1] + (i - .5) * .3 * A[1]], [s.x, .75, s.z], [c.view.x + (i - .5) * .2, .2, c.view.z]], .22, null, .5); } }
      }
      else if (e.t === 'side') { const from = place(e.ids[0].id); if (from) { const v = c.view, [x, z] = veinAt(c, 0), a = HW + .1; fly('ca', [from, [v.x + A[0] * a + v.n[0] * .8, .5, v.z + A[1] * a + v.n[1] * .8], [v.x + A[0] * a - v.n[0] * .8, .5, v.z + A[1] * a - v.n[1] * .8], [x + A[0] * a, .3, z + A[1] * a]], .22, () => { sparks.burst(x + A[0] * a, .35, z + A[1] * a, { n: 6, color: '#ff8d80', speed: 1.6, up: 2, size: .06, life: .4 }); coin(x + A[0] * a, z + A[1] * a, 2); }); } }
      else if (e.t === 'acid') {
        const f = sockOf(e.ci, 'f', e.si), b = sockOf(e.ci, 'b', e.bi), v = c.view, ia = e.seg === 'ia', hit = e.ids[0] && place(e.ids[0].id) || [v.x - v.n[0] * 1.86, .3, v.z - v.n[1] * 1.86]; kick(f); kick(b); hide[e.it] = .34;
        fly(ia ? 'h' : 'hco3', [topOf(f), [f.x + v.n[0] * 1.05, .2, f.z + v.n[1] * 1.05]], .34, null, .75);
        fly(ia ? 'hco3' : 'h', [topOf(b), hit], .34, () => { sparks.burst(hit[0], .45, hit[2], { n: 16, colors: ['#e9eef2', '#c3ccd4', '#fff'], speed: 1.7, up: 2.8, size: .13, life: .8, grav: -1 }); if (e.gold) coin(hit[0], hit[2], 2); }, .75);
      }
      else if (e.t === 'hush') { chain(s, true); sparks.burst(s.x, .8, s.z, { n: 8, colors: ['#ffd84a', '#fff'], chip: 1, speed: 2.4, up: 2.2, size: .05 }); }
      else if (e.t === 'lock') { chain(s); sparks.burst(s.x, .8, s.z, { n: 14, colors: ['#ffd84a', '#fff'], chip: 1, speed: 3, up: 2.5, size: .06 }); st.shake = Math.max(st.shake, .12); }
      else if (e.t === 'spit') { const v = c.view, from = place(e.from) || topOf(s), to = [v.x + v.n[0] * 1.88 + (Math.random() - .5) * .8 * A[0], .2, v.z + v.n[1] * 1.88 + (Math.random() - .5) * .8 * A[1]]; kick(s); hide[e.it] = .5; fly(e.k, [from, topOf(s), [v.x, .4, v.z], to], .17, () => { sparks.burst(to[0], .3, to[2], { n: 7, color: '#dff5ff', speed: 1.5, up: 2.2, size: .06, life: .4 }); if (e.gold) coin(to[0], to[2], 1); }, .75); }
      else if (e.t === 'worn') { if (s.tw) { const g = s.tw.g, d = Math.random() < .5 ? -1 : 1; [s.tw.lock, s.tw.dome].forEach(m => { if (m) root.remove(m); }); s.tw = null; S3.tw(.7, (k, q) => { g.rotation.z = d * q * q * 1.5; g.scale.setScalar(SC * (q < .75 ? 1 : (1 - q) * 4)); }, { ease: S3.ease.lin, done: () => root.remove(g) }); } sparks.burst(s.x, .4, s.z, { n: 16, colors: ['#cbb8a8', '#9f8d8a', '#fff'], chip: 1, speed: 2.4, up: 2.4, size: .07 }); coin(s.x, s.z, 3); }
      else if (e.t === 'sunk') { const g = boats[e.id], p = on(PL, e.s, 0); if (g) { delete boats[e.id]; const y = g.position.y; S3.tw(1.1, (k, q) => { g.position.y = y - q * q * .75; g.rotation.z = q * .5; }, { ease: S3.ease.lin, done: () => root.remove(g) }); } for (let i = 0; i < 3; i++) S3.tw(.01, () => sparks.burst(p.x, .6, p.z, { n: 20, colors: ['#ffe26a', '#fff', '#7fd4ff', '#ffc531'], chip: i % 2, speed: 3.6, up: 4, size: .09, life: 1 }), { delay: i * .12 }); coin(p.x, p.z, 9); st.shake = Math.max(st.shake, .1); }
      else if (e.t === 'exit') { if (e.gold) { const p = on(PL, PL.length / 10 - 4.4, 0); coin(p.x, p.z, 1); } }
      else if (e.t === 'stay') { const p = on(VL, VL.length / 10 - (glom ? .3 : 4.6), 0); sparks.burst(p.x, .5, p.z, { n: e.bad ? 10 : 6, colors: e.bad ? ['#ff4a3d', '#ffb0a0'] : ['#ffd9d2', '#fff'], speed: 2, up: 2.4, size: .07, life: .6 }); }
      else if (e.t === 'pry') { if (s.tw && s.tw.lock) { const L = s.tw.lock; if (e.left > 0) S3.tw(.2, k => { L.rotation.z = Math.sin(k * PI * 3) * .3 * (1 - k); }, { ease: S3.ease.lin }); else { s.tw.lock = null; S3.tw(.4, (k, q) => { L.position.y = .62 + Math.sin(q * PI) * 1.4; L.rotation.z = q * 5; L.scale.setScalar(1.25 * (1 - q * .8)); }, { ease: S3.ease.lin, done: () => root.remove(L) }); } } sparks.burst(s.x, .9, s.z, { n: 6, color: '#ffe27a', chip: 1, speed: 2.6, up: 2, size: .05 }); }
      else if (e.t === 'block') { sparks.burst(s.x, .8, s.z, { n: 26, colors: ['#9fe0ff', '#fff', '#ffd84a'], speed: 4, up: 3, size: .08, life: .7 }); if (s.tw && s.tw.dome) { root.remove(s.tw.dome); s.tw.dome = null; } coin(s.x, s.z, 5); st.shake = Math.max(st.shake, .1); }
      else if (e.t === 'cast') { G.cells.forEach(k => { if (!e.hit ? k.i === e.ci : DATA.HORM[e.h].hit.includes(k.seg)) sparks.burst(k.view.x, .6, k.view.z, { n: e.hit ? 22 : 8, colors: e.hit ? [DATA.HORM[e.h].c, '#fff'] : ['#8a8a8a'], speed: 3, up: 3.4, size: .09, life: .8 }); }); }
      else if (e.t === 'leak') { const L = e.v ? VL : PL, p = on(L, L.length / 10 - (e.v ? 4.6 : 4.4), 0); sparks.burst(p.x, .5, p.z, { n: 12, colors: ['#ff4a3d', '#ffb0a0'], speed: 3, up: 3, size: .09 }); }
      else if (e.t === 'win') { for (let i = 0; i < 9; i++) S3.tw(.01, () => { const p = PL[(i * 47 + 60) % PL.length]; sparks.burst(p.x, 1, p.z, { n: 22, colors: ['#ffe26a', '#ff8fb4', '#7fd4ff', '#9be58a', '#fff'], chip: 1, speed: 4, up: 5, size: .09, life: 1.3 }); }, { delay: i * .16 }); }
    };

    // ---------- 한 장면 ----------
    let clock = 0; const tmp = {};
    W.step = (dt, real) => {                                  // dt 놀이 속 시간(느려지거나 멈춘다) · real 화면 시간
      clock += dt; water.userData.t.value += dt; blood.userData.t.value += dt; if (W.into) W.into.userData.t.value += dt;
      for (const k in swim) { swim[k].begin(); bare[k].begin(); }
      drugM.begin();
      for (const id in boats) if (!G.rafts.some(r => r.id === +id)) { root.remove(boats[id]); delete boats[id]; }
      for (const r of G.rafts) {
        const g = boats[r.id] || boat(r), p = on(PL, r.s, 0, {}), a = Math.atan2(-p.tz, p.tx), ca = Math.cos(a), sa = Math.sin(a), seen = {}; g.position.set(p.x, .02 + Math.sin(clock * 1.9 + r.bob) * .03, p.z); g.rotation.set(0, a, Math.sin(clock * 1.4 + r.bob) * .025); const y = g.position.y;
        for (const i of G.items) { if (i.on !== r || i.gone) continue; const m = g.userData.size, j = m < PILE.length ? PILE.length - m + i.slot : Math.floor(i.slot * PILE.length / m), q = PILE[j], x = p.x + q[0] * ca + q[2] * sa, z = p.z - q[0] * sa + q[2] * ca, l = last[i.id] || (last[i.id] = {}); l.x = x; l.z = z; if (seen[j]) continue; seen[j] = 1; bare[i.k].add(x, y + q[1], z, a + j * 1.3, .74, 0, 0); }
      }
      for (const i of G.items) {
        if (i.gone || i.on) continue; if (hide[i.id] > 0) { hide[i.id] -= dt; continue; } const p = on(PL, i.s, i.off, tmp), y = .12 + Math.sin(clock * 3 + i.bob) * .025, l = last[i.id] || (last[i.id] = {}); l.x = p.x; l.z = p.z;
        if (i.k === 'drug') { drugM.add(p.x, y, p.z, Math.sin(clock * 2) * .2, 1.15, 0, Math.sin(clock * 3) * .06); continue; }
        const must = G.must(i.k) && !i.free, w = Math.sin(clock * 2.1 + i.bob);
        (must || i.k === 'h2o' ? swim : bare)[i.k].add(p.x, must ? y : y - .06, p.z, w * .35, must ? 1 : .86, w * .05, Math.cos(clock * 2.6 + i.bob) * .06);
      }
      for (const i of G.vitems) { if (i.gone) continue; const p = on(VL, i.s, i.off, tmp), l = last[i.id] || (last[i.id] = {}); l.x = p.x; l.z = p.z; swim[i.k].add(p.x, .26 + Math.sin(clock * 3 + i.bob) * .02, p.z, Math.sin(clock * 2 + i.bob) * .3, .9, 0, 0); }
      for (const c of G.cells) { const v = c.view; for (const k in v.shown) { const n = Math.min(v.shown[k], CORE.CAP[k]), full = c.why === k; for (let i = 0; i < n; i++) { const [x, z] = slot(c, k, i); bare[k].add(x, .14 + (full ? Math.abs(Math.sin(clock * 9 + i)) * .07 : 0), z, Math.sin(i * 7) * .5, .56); } } }
      for (let i = flies.length - 1; i >= 0; i--) {
        const f = flies[i]; f.t += dt / f.dur; while (f.t >= 1 && f.i < f.pts.length - 2) { f.t -= 1; f.i++; } if (f.t >= 1) { flies.splice(i, 1); if (f.done) f.done(); continue; }
        const a = f.pts[f.i], b = f.pts[f.i + 1], k = f.t, y = lerp(a[1], b[1], k) + Math.sin(k * PI) * .32; bare[f.k].add(lerp(a[0], b[0], k), y, lerp(a[2], b[2], k), f.r + clock * 4, f.s * (f.i ? 1 : 1.15), 0, 0);
      }
      for (const k in swim) { swim[k].end(); bare[k].end(); } drugM.end();
      coins.begin(); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += real; if (p.t > .75) { pops.splice(i, 1); continue; } if (p.t < 0) continue; const k = p.t / .75; coins.add(p.x, .45 + S3.ease.out(k) * 1.15, p.z, p.r + clock * 9, k > .7 ? (1 - k) / .3 : Math.min(1, k * 8), PI / 2.4); } coins.end();
      rbc.begin(); for (const q of cellsRBC) { q.s += dt * 1.2; if (q.s > G.vein.len) q.s -= G.vein.len; const p = on(VL, q.s, q.off, tmp); rbc.add(p.x, .29, p.z, q.r + clock * .7, 1, .3 + Math.sin(clock + q.r) * .3, 0); } rbc.end();
      if (saltG) { saltG.begin(); for (const q of salts) { const k = clamp(G.grad * 1.5 - (1 - q.d) * .6, 0, 1); if (k > .02) saltG.add(q.x, 0, q.z, q.r, q.s * (.35 + k * .95) * Math.min(1, k * 6)); } saltG.end(); }
      pips.begin();
      for (const s of W.socks) {
        const w = G.cells[s.ci][s.side][s.si], t = s.tw; if (!t) continue; if (!w) { drop(s); continue; }
        for (let i = 0; i < w.lv; i++) pips.add(s.x + (i - (w.lv - 1) / 2) * .2, .24, s.z + .46, 0, 1.15);
        t.kick = Math.max(0, t.kick - dt * 3); const k = t.kick, h = Math.sin(k * PI), m = t.mv, pv = t.t.pv, c = G.cells[s.ci], stuck = w.lock || (s.side === 'f' && c.why && k <= 0); void stuck;
        if (m) switch (t.t.act) {
          case 'hop': m.position.y = pv[1] + h * .34; m.scale.set(1 - h * .06, 1 + h * .1, 1 - h * .06); m.rotation.y = Math.sin(clock * 1.7 + s.x) * .12 + h * .5; break;
          case 'crank': t.ang += dt * k * 15; m.rotation.x = t.ang; break;
          case 'cog': t.ang += dt * (k * 9 + (w.lock ? 0 : .25)); m.rotation.y = t.ang; break;
          case 'door': m.rotation.y = -1.5 * Math.min(1, h * 1.6); break;
          case 'scoop': m.rotation.y = Math.sin(clock * 1.4 + s.x) * .1 - h * .8; m.position.y = pv[1] + h * .16; break;
          case 'push': m.position.z = pv[2] + h * .24; m.rotation.y = Math.sin(clock * 1.5 + s.x) * .1; break;
          case 'fire': m.position.z = pv[2] - h * .14; m.scale.set(1 + h * .12, 1 + h * .12, 1 - h * .2); break;
          case 'spit': m.position.z = pv[2] + h * .26; m.scale.setScalar(k > 0 ? 1 + h * .3 : 1); break;
          case 'turn': t.spin = Math.max(0, t.spin - dt); t.ang += dt * k * 7; m.rotation.y = t.ang; break;
          case 'flap': m.rotation.x = h * .9; break;
          case 'slot': t.up = clamp(t.up + (c.buff.adh > 0 ? dt * 3 : -dt * 2), 0, 1); m.position.y = pv[1] - (1 - t.up) * .42; m.visible = t.up > .02; m.scale.y = .3 + t.up * .7 + h * .08; break;
        } else if (h > 0) t.g.scale.set(SC * (1 + h * .07), SC * (1 - h * .09), SC * (1 + h * .07)); else if (t.was) t.g.scale.setScalar(SC); t.was = h > 0;
        if (w.shield && !t.dome) { t.dome = new THREE.Mesh(domeGeo, domeMat); t.dome.position.set(s.x, .55, s.z); t.dome.renderOrder = 4; root.add(t.dome); } else if (!w.shield && t.dome) { root.remove(t.dome); t.dome = null; }
        if (t.dome) t.dome.scale.setScalar(1 + Math.sin(clock * 4) * .04);
        if (t.lock && !w.lock && !(w.hush > 0)) { root.remove(t.lock); t.lock = null; }
      }
      pips.end(); sparks.step(real);
    };
    [...Object.values(CG).flatMap(k => [k.geo, k.bare]), ...Object.values(TW).flatMap(t => [t.base, t.move]), PROPS.lock, PROPS.drug, PROPS.barge, PROPS.flag, PROPS.bowl, PROPS.tuft].forEach(g => { if (g) g.userData.keep = 1; });
    W.free = () => { S3.stop(); st.scene.remove(root); root.traverse(m => { if (m.isMesh || m.isInstancedMesh) { if (!m.geometry.userData.keep) m.geometry.dispose(); if (m.material && m.material !== S3.mat && m.material.dispose) m.material.dispose(); if (m.isInstancedMesh) m.dispose(); } }); };
    const head = Math.min(...G.cells.filter(c => c.z < 0).map(c => c.x)), x1 = G.stage.wide ? 9.2 : 8.1, x0 = glom ? -8.9 : Math.min(-8.3, head - 2.75); const kz = W.kz = tall ? 1.2 : 1; root.scale.z = kz;      // 세운 화면은 길이로 늘여 자리 사이를 벌린다
    W.box = tall ? { x0: -4.8, x1: 4.8, z0: x0 * kz, z1: x1 * kz, y0: 0, y1: .4 } : { x0, x1, z0: -5.1, z1: 5.1, y0: 0, y1: .4 };
    W.start = on(PL, glom ? .55 : head - (G.stage.wide ? 2.75 : 2.5) + 12, 0);      // 물결 단추: 물길의 첫머리, 첫 방의 왼쪽
    W.finish = on(PL, PL.length / 10 - (x0 + 12) - 1.2, 0); W.where = (ci) => G.cells[ci].view; W.tall = tall;
    return W;
  }
  // 첫 화면의 지도: 콩팥 단위 하나가 통째로 흐른다. 판마다 그 구간에 표시가 선다
  const NODES = { wide: [[-6.05, -3.35], [-2.75, -3.5], [0, 4.1], [3.75, -3.5], [7.7, -1.6], [7.7, 1.4], [7.7, 4.4], [-8.9, -3.1]], tall: [[-3.5, -6.3], [-1.75, -3.6], [-.7, 4.6], [1.2, -6.9], [3.7, -2.1], [3.7, .9], [3.7, 3.9], [-4.75, -4.2]] };
  function atlas(st, tall) {
    const root = new THREE.Group(), add = m => { root.add(m); return m; }; st.scene.add(root); add(soil(true, true, 42, 64));
    const NODE = tall ? NODES.tall : NODES.wide, G0 = tall ? [-4.75, -4.3] : [-8.9, -3.2];
    const tr = CORE.track(tall ? [[-4.5, -4.3], [-3.5, -4.3], [-3.5, -6.9], [-1.75, -6.9], [-1.75, 4.6], [.35, 4.6], [.35, -6.9], [2, -6.9], [2, -4.2], [3.7, -4.2], [3.7, 22]] : [[-8.6, -3.2], [-7.3, -3.2], [-6.7, -5], [-5.4, -5], [-5.2, -1.9], [-3.9, -1.9], [-3.6, -5], [-2.2, -5], [-1.3, -2.6], [-1.3, 4.1], [1.3, 4.1], [1.3, -3.4], [2.5, -4.9], [3.3, -4.9], [3.7, -2.1], [4.9, -2.1], [5.4, -4.6], [7.7, -4.6], [7.7, 18]], .95), L = tr.pts.filter((p, i) => i % 2 === 0), H = .46;
    add(S3.mesh(S3.sweep(L, [[-.72, -.02], [-.7, .05], [.7, .05], [.72, -.02]], '#d98f6f', { r: 1 }), { cast: false }));
    for (const k of [-1, 1]) add(S3.mesh(S3.sweep(L, k < 0 ? [[-H - .14, 0], [-H - .14, .26], [-H, .26], [-H, 0]] : [[H, 0], [H, .26], [H + .14, .26], [H + .14, 0]], ['#8f5a2c', '#d79a58', '#a86c37'], { r: .8 })));
    const w = add(S3.flow(L, H, .14, { speed: 1.1, a: '#1a78cf', b: '#46b8f7', c: '#eafaff' })), D = mk(), R = CORE.rng(9);
    // 사구체: 붉은 실뭉치
    D.spin([[0, 0], [.9, .02], [1.18, .3], [1.24, .7], [1.1, .74], [1.02, .36], [.8, .14], [0, .1]], '#d79a58', { x: G0[0], z: G0[1], n: 26, r: .8 }); for (let i = 0; i < 9; i++) D.ring(.3 + (i % 3) * .12, .13, i % 2 ? '#d63a34' : '#c22c2a', { x: G0[0] + Math.cos(i * 2.4) * .34, y: .5 + (i % 3) * .2, z: G0[1] + Math.sin(i * 2.4) * .34, rx: i * 1.1, ry: i * .8, n: 18, r: .35 });
    for (let i = 0; i < 500 && root.userData.n !== 26; i++) { const x = tall ? -5.6 + R() * 11.2 : -11 + R() * 22, z = tall ? -8.6 + R() * 17 : -6.4 + R() * 13; if (tr.pts.some((p, j) => j % 4 === 0 && Math.hypot(p.x - x, p.z - z) < 1.05) || NODE.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.5) || Math.hypot(x - G0[0], z - G0[1]) < 1.7) continue; root.userData.n = (root.userData.n || 0) + 1; const s = .6 + R() * .35; if (z > .4 && R() < .75) { for (let j = 0; j < 3; j++) D.add(new THREE.OctahedronGeometry(.2 * s, 0), '#ffffff', { x: x + j * .22 - .2, y: .14, z: z + (j % 2) * .16, sy: 1.5, ry: j, r: .25 }); } else if (R() < .6) { D.cyl(.07 * s, .1 * s, .3 * s, '#7a4a26', { x, y: .15 * s, z, n: 8 }); [[.46, .62, .5], [.37, .55, .84], [.26, .5, 1.16]].forEach(([r, h, y], j) => D.cone(r * s, h * s, ['#2f8a4b', '#3a9f59', '#52bb6d'][j], { x, y: y * s, z, n: 9, r: .95 })); } else D.add(new THREE.IcosahedronGeometry(.24 * s, 0), '#b8a7a2', { x, y: .1, z, ry: x, sy: .75, r: .95 }); }
    add(S3.mesh(D.done({ shade: .18, h: .3 })));
    const kinds = ['na', 'glu', 'h2o', 'na', 'cl', 'hco3', 'h2o', 'na', 'k', 'urea'], sw = {}; kinds.forEach(k => { if (!sw[k]) { sw[k] = S3.swarm(CG[k].geo, 12); add(sw[k].mesh); } }); let t = 0; const n = 26, tmp = {};
    return { root, tall, node: NODE, box: tall ? { x0: -5.5, x1: 4.9, z0: -7.6, z1: 5.9, y0: 0, y1: .5 } : { x0: -9.9, x1: 9.3, z0: -5.6, z1: 5.4, y0: 0, y1: .5 }, step(dt) { t += dt; w.userData.t.value += dt; for (const k in sw) sw[k].begin(); for (let i = 0; i < n; i++) { const s = (t * .8 + i * tr.len / n) % tr.len, p = tr.at(s), f = Math.min(1, s, (tr.len - s) / 2); void tmp; sw[kinds[i % kinds.length]].add(p.x, .12 + Math.sin(t * 3 + i) * .02, p.z, Math.sin(t * 2 + i) * .4, .74 * f, 0, Math.cos(t * 2.4 + i) * .06); } for (const k in sw) sw[k].end(); }, free() { st.scene.remove(root); root.traverse(m => { if (m.isMesh) { if (!Object.values(CG).some(k => k.geo === m.geometry)) m.geometry.dispose(); if (m.material !== S3.mat) m.material.dispose(); } }); } };
  }

  const shots = S3.shots;
  const towerParts = id => { const t = TW[id]; return [[t.base], [t.move, t.pv]]; };
  return { build, atlas, shots, towerParts, LOOK, SC };
})();
