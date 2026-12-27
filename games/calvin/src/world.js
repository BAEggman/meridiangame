/* 캘빈 주방 — 부엌을 빚고 움직인다. 규칙(core)이 만든 판 G 를 그대로 보고 그린다. 글과 단추는 app.js 가 위에 얹는다. */
const WORLD = (() => {
  'use strict';
  const PI = Math.PI, { C, G: IT, lay, P } = PROPS, TOP = .85, mk = S3.make;
  // 판마다 빛과 색. land 바깥 잎 · fl 바닥 두 색 · cab 조리대 몸 · top 상판 · wall 뒷벽
  const LOOK = {
    rice: { back: '#8fcf72', land: ['#8ed06f', '#9cda7c', '#79bf5d'], fl: ['#fdf4df', '#f2dcb8'], cab: '#4aa79a', cab2: '#6cc3b5', top: '#f6e2bd', wall: '#ffd98a', sun: '#fff1d4', sunk: 2.6, sky: '#fff8ea', hemi: 1.15, exp: 1, base: '#c98a4b' },
    dusk: { back: '#e2905a', land: ['#cf8a55', '#dc9a62', '#b87446'], fl: ['#ffe9cd', '#f3c795'], cab: '#8a5aa8', cab2: '#a97cc4', top: '#ffe1b5', wall: '#ffb765', sun: '#ffc98a', sunk: 2.6, sky: '#ffe0d0', hemi: 1.05, exp: 1, base: '#8f5a3c' },
    noon: { back: '#e8c65a', land: ['#e3c25c', '#efd277', '#cfa843'], fl: ['#fff6e0', '#ffdfa6'], cab: '#e27a4a', cab2: '#f39a6c', top: '#fff0cf', wall: '#8fd0ee', sun: '#fff7dc', sunk: 3.1, sky: '#fffbe8', hemi: 1.15, exp: 1.02, base: '#c47a3c' },
    corn: { back: '#a9c94f', land: ['#a6c84d', '#b6d65e', '#8fb23b'], fl: ['#fff8dc', '#f4e2a0'], fl2: ['#e9f3ff', '#c9dcf2'], cab: '#4d9b58', cab2: '#6fb977', top: '#fbe7b8', wall: '#ffe07a', sun: '#fff3d0', sunk: 2.7, sky: '#fffaf0', hemi: 1.12, exp: 1, base: '#b9853f' },
    desert: { back: '#e9b77d', land: ['#e6b27a', '#efc18c', '#d79d62'], fl: ['#fff1da', '#f5cfa4'], cab: '#d0653f', cab2: '#e5855f', top: '#ffe8c4', wall: '#7ec4b8', sun: '#fff0cf', sunk: 2.9, sky: '#fff5e4', hemi: 1.1, exp: 1, base: '#a8623a' },
  };
  const NIGHT = { back: new THREE.Color('#2b2f63'), sun: new THREE.Color('#8ea2ff'), sky: new THREE.Color('#7f8cf0') };

  // 바깥: 잎 살의 세포 무늬를 그린 넓은 판
  function land(look) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), n = 1024, R = CORE.rng(11); c.width = c.height = n; x.fillStyle = look.land[2]; x.fillRect(0, 0, n, n); const s = 86; x.lineJoin = 'round';
    for (let r = -1; r < n / (s * .86) + 1; r++) for (let q = -1; q < n / s + 1; q++) { const cx = q * s + (r % 2 ? s / 2 : 0), cy = r * s * .86, p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 6, k = s * (.5 + (R() - .5) * .1); p.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]); } x.beginPath(); p.forEach((a, i) => { const b = p[(i + 1) % 6], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) { const l = p[5]; x.moveTo((l[0] + a[0]) / 2, (l[1] + a[1]) / 2); } x.quadraticCurveTo(a[0], a[1], m[0], m[1]); }); x.closePath(); x.fillStyle = look.land[R() < .6 ? 0 : 1]; x.fill(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 5; x.stroke(); x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(cx - 12, cy - 14, 12, 8, -.6, 0, PI * 2); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); m.rotation.x = -PI / 2; m.position.y = -.62; m.receiveShadow = true; return m;
  }
  // 바깥에 심은 것
  function plant(kind) {
    const M = mk(); if (kind === 'corn') { M.cyl(.05, .07, 1.7, '#6ba63f', { y: .85, n: 8 }); for (let i = 0; i < 6; i++) { const a = i * 1.1; M.box(.12, .02, .8, i % 2 ? '#7fbf4b' : '#69ab3e', { x: Math.sin(a) * .34, y: .5 + i * .18, z: Math.cos(a) * .34, ry: a, rx: .55, round: .01 }); } M.pill(.13, .3, '#ffd24a', { x: .12, y: 1.05, z: .08, rz: -.35, n: 12 }).cone(.05, .4, '#e6c06a', { y: 1.85, n: 6 }); }
    else if (kind === 'desert') { M.pill(.24, .8, '#57a859', { y: .6, n: 14 }).pill(.12, .3, '#4e9c51', { x: .4, y: .75, n: 10 }).pill(.1, .25, '#4e9c51', { x: -.36, y: .95, n: 10 }).cyl(.09, .09, .3, '#4e9c51', { x: .25, y: .6, rz: PI / 2, n: 10 }).cyl(.08, .08, .25, '#4e9c51', { x: -.22, y: .8, rz: PI / 2, n: 10 }).ball(.1, '#ff7fa8', { y: 1.28, n: 8, sy: .6 }); }
    else { const R = CORE.rng(3), g = kind === 'noon' ? ['#d9b84a', '#c79f36'] : kind === 'dusk' ? ['#b98a3f', '#a6782f'] : ['#7ecb4f', '#5fb23c']; for (let i = 0; i < 15; i++) { const a = R() * 6.28, q = R() * .24, l = .7 + R() * .5, t = .1 + R() * .28; M.cone(.03, l, g[i % 2], { x: Math.cos(a) * (q + t * l * .5), y: l * .48, z: Math.sin(a) * (q + t * l * .5), rz: -Math.cos(a) * t, rx: Math.sin(a) * t, n: 5 }); if (i % 3 === 0) M.pill(.04, .16, '#ffd765', { x: Math.cos(a) * (q + t * l), y: l * .96, z: Math.sin(a) * (q + t * l), rz: -Math.cos(a) * .9, rx: Math.sin(a) * .9, n: 6 }); } }
    return M.done({ shade: .3, h: .6 });
  }
  const frame = (w, d) => { const M = mk(), t = .055, e = .85; M.box(w, .035, t, '#ffffff', { z: -d / 2 + t / 2, round: .01, e }).box(w, .035, t, '#ffffff', { z: d / 2 - t / 2, round: .01, e }).box(t, .035, d, '#ffffff', { x: -w / 2 + t / 2, round: .01, e }).box(t, .035, d, '#ffffff', { x: w / 2 - t / 2, round: .01, e }); return M.done(); };

  function build(st, G) {
    const L = G.L, look = LOOK[L.look], { W, H } = G, root = new THREE.Group(), add = (g, x = 0, y = 0, z = 0, to = root, o = {}) => { const m = g.isObject3D ? g : S3.mesh(g, o); m.position.set(x, y, z); to.add(m); return m; }; st.scene.add(root);
    st.scene.background = new THREE.Color(look.back); st.scene.fog = null; st.sun.color.set(look.sun); st.sun.intensity = look.sunk; st.hemi.color.set(look.sky); st.hemi.intensity = look.hemi; st.R.toneMappingExposure = look.exp;
    add(land(look), 0, -.62, 0); const ld = root.children[0];
    const X0 = -W / 2, X1 = W / 2, Z0 = -H / 2, Z1 = H / 2;

    // ---------- 바닥 · 조리대 · 벽 ----------
    { const M = mk(); M.box(W + .56, .6, H + .56, look.base, { y: -.31, round: .16, seg: 3, r: .8 }).box(W + .3, .06, H + .3, '#fff6e4', { y: -.03, round: .03 });
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const s = G.grid[r][c]; if (s) continue; const f = look.fl2 && G.wx(c) > .6 ? look.fl2 : look.fl; M.box(.975, .03, .975, f[(r + c) % 2], { x: G.wx(c), y: .006, z: G.wz(r), round: 0, r: .55 }); }
      add(M.done(), 0, 0, 0, root, { cast: false }); }
    { const M = mk(); for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        const s = G.grid[r][c]; if (!s) continue; const x = G.wx(c), z = G.wz(r), below = r + 1 >= H || !G.grid[r + 1][c];
        if (s.type === 'wall') { M.box(.62, 1.5, 1, '#fbeedb', { x, y: .75, z, round: .0 }).box(.7, .1, 1.0, look.cab, { x, y: 1.52, z, round: 0 }); if (below) M.box(.5, 1.2, .03, '#f1dcc0', { x, y: .7, z: z + .5, round: .01 }); continue; }
        M.box(1, .76, 1, look.cab, { x, y: .38, z, round: 0, r: .7 }).box(1, .09, 1, '#fff7e6', { x, y: .805, z, round: 0, r: .6 }).box(.955, .02, .955, look.top, { x, y: .842, z, round: 0, r: .55 });
        if (below) M.box(1, .1, .02, '#2c3a40', { x, y: .06, z: z + .495, round: 0 }).box(.84, .5, .035, look.cab2, { x, y: .43, z: z + .5, round: .015, r: .6 }).ball(.034, C.gold, { x: x + .3, y: .55, z: z + .53, n: 8, r: .3, m: .6 });
      } add(M.done(), 0, 0, 0); }
    // 뒷벽 = 틸라코이드막
    { const M = mk(); M.box(W + .5, 2.5, .34, look.wall, { y: 1.2, z: Z0 - .18, round: .1, r: .85 }).box(W + .62, .12, .46, '#fff7e6', { y: 2.48, z: Z0 - .18, round: .05 }); for (const k of [-1, 1]) M.box(.34, 2.5, .5, look.cab, { x: k * (W / 2 + .12), y: 1.2, z: Z0 - .12, round: .08 }).ball(.17, C.gold, { x: k * (W / 2 + .12), y: 2.6, z: Z0 - .12, n: 14, r: .3, m: .5 }); add(M.done({ shade: .12, h: 1 }), 0, 0, 0); }
    const wide = W >= H, chain = { m: [], y: 1.9, z: Z0 + .1, cyc: null };
    { const put = (id, x, s) => { const m = add(P[id](), x, chain.y, chain.z); m.scale.setScalar(s); chain.m.push(m); return x; }, run = (x0, x1, s) => { chain.s = s; chain.xs = ['psii', 'castle', 'psi', 'fnr'].map((k, i) => put(k, x0 + (x1 - x0) * i / 3, s)); add(P.membrane(x1 - x0 + .9), (x0 + x1) / 2, chain.y, chain.z - .06); };
      if (L.two && wide) { run(-W * .45, -W * .1, .66); chain.cyc = [W * .16, W * .34].map((x, i) => put(['castle', 'psi'][i], x, .82)); add(P.membrane(W * .38), W * .26, chain.y, chain.z - .06); } else if (wide) run(W * .05, W * .455, .84); else run(-W * .42, W * .42, .82);
      chain.car = ['pq', 'pc', 'fd'].map((k, i) => { const m = add(IT[k], (chain.xs[i] + chain.xs[i + 1]) / 2, chain.y + .1, chain.z + .16); m.rotation.x = k === 'pc' ? 0 : PI / 2; m.scale.setScalar(1.25 * chain.s); m.userData.k = k; return m; }); }
    const elec = S3.swarm(P.elec(), 40, { cast: false }); root.add(elec.mesh);

    // ---------- 조리대 위 ----------
    const S = [];
    for (const s of G.st) {
      const o = { s, g: new THREE.Group(), slot: [], anim: () => {} }; S.push(o); if (s.type === 'shelf' || s.type === 'wall') { o.slot = [[0, 0, 0]]; o.g.position.set(s.x, TOP, s.z); root.add(o.g); continue; }
      const side = s.long === 'z' && s.type !== 'air', ry = side ? (s.nx > 0 ? PI / 2 : -PI / 2) : s.type === 'air' && s.long === 'x' ? PI / 2 : s.type === 'hatch' && s.nz && !s.nx ? PI / 2 : 0; o.g.position.set(s.x, TOP, s.z); o.g.rotation.y = ry; root.add(o.g); const on = (g, x = 0, y = 0, z = 0) => add(g, x, y, z, o.g), run = () => s.run > 0;
      switch (s.type) {
        case 'rub': { on(P.scoopBase()); const p = new THREE.Group(); p.position.set(.62, .79, -.24); o.g.add(p); add(P.scoop(), 0, 0, 0, p); p.rotation.z = -.42; o.slot = [[-.42, .08, .02], [.2, .08, .02]]; o.mid = [-.12, .08, .02]; o.tool = p; o.anim = (dt, t, on2) => { const k = on2 ? -.02 + Math.abs(Math.sin(t * 9)) * .5 : 0; p.rotation.z += ((on2 ? .34 - k : -.42) - p.rotation.z) * Math.min(1, dt * 18); }; break; }
        case 'pepc': { on(P.magBase()); const p = new THREE.Group(); p.position.set(-.05, .74, -.26); o.g.add(p); add(P.magnet(), 0, 0, 0, p); o.slot = [[-.42, .08, .04], [.28, .08, .04]]; o.mid = [-.08, .08, .04]; o.anim = (dt, t, w) => { p.position.y += ((w ? .52 + Math.abs(Math.sin(t * 8)) * .2 : .74) - p.position.y) * Math.min(1, dt * 16); p.rotation.z = Math.sin(t * (w ? 16 : 1.6)) * (w ? .1 : .04); }; break; }
        case 'grill': { on(P.grill()); const h = on(P.heat()); o.slot = [[-.45, .2, 0], [.42, .2, 0]]; o.mid = [0, .2, 0]; h.material = S3.matte({ transparent: true }); h.castShadow = false; o.anim = (dt, t, w) => { const k = w ? .75 + Math.sin(t * 17) * .2 : s.keep.length ? .35 : .12; h.material.opacity += (k - h.material.opacity) * Math.min(1, dt * 6); if (w && Math.random() < dt * 14) puff(o, (Math.random() - .5) * 1.2, .3, (Math.random() - .5) * .4, .5); }; break; }
        case 'pot': { const x = -.46; on(P.pot(), x); const u = on(P.soup(), x), l = on(P.ladle(), x, .46); o.slot = [[.44, 0, -.02], [.44, .16, -.02]]; o.mid = [.44, 0, 0]; o.anim = (dt, t, w) => { u.rotation.y += dt * (w ? 3 : .3); l.rotation.y += dt * (w ? 6 : 0); if (w && Math.random() < dt * 12) puff(o, x + (Math.random() - .5) * .5, .6, (Math.random() - .5) * .4, .55); }; o.in = [[x, .47, 0], [x, .5, 0]]; break; }
        case 'atp': { on(P.wheelBase()); const w = on(P.wheel(), 0, .5, -.3); o.slot = [[0, .08, .16]]; o.anim = (dt, t) => { w.rotation.x += dt * (G.light && !G.broken ? 1.5 : 0) * (s.q > 0 ? 3 : 1); }; break; }
        case 'nad': on(P.rack()); o.slot = [[0, .08, .16]]; break;
        case 'serve': { const tr = on(P.serve()), aw = on(P.awn()); if (s.nz > 0) tr.scale.y = aw.scale.y = .58;      /* 뒷벽에 붙으면 천막을 낮춰 벽의 전자 줄을 가리지 않는다 */ o.bell = on(P.bell(), .66, .07, .12); o.slot = [[-.1, .07, .1]]; o.anim = dt => { o.ring = Math.max(0, (o.ring || 0) - dt); o.bell.rotation.z = Math.sin(o.ring * 40) * o.ring * .5; }; break; }
        case 'air': { on(P.pore()); const a = on(P.guard()), b = on(P.guard()); b.rotation.y = PI; o.slot = [[0, .3, 0]]; o.open = G.air ? 1 : 0; o.anim = dt => { o.open += ((G.air ? 1 : 0) - o.open) * Math.min(1, dt * 5); const k = .02 + o.open * .1; a.position.x = k - .1; b.position.x = .1 - k; a.scale.set(1 - (1 - o.open) * .25, 1, 1); b.scale.copy(a.scale); }; break; }
        case 'split': { on(P.block()); const p = new THREE.Group(); p.position.set(-.12, .34, 0); o.g.add(p); add(P.cleaver(), -.12, .02, 0, p); p.rotation.z = -.5; o.slot = [[-.42, .22, 0]]; o.mid = [.48, .06, 0]; o.anim = (dt, t, w) => { const k = w ? (Math.sin(t * 15) > 0 ? .06 : -.75) : -.5; p.rotation.z += (k - p.rotation.z) * Math.min(1, dt * 26); }; break; }
        case 'ppdk': { on(P.press()); const r = on(P.ram(), 0, .62, -.06); o.slot = [[-.44, .08, .12], [.44, .08, .12]]; o.mid = [0, .08, .1]; o.anim = (dt, t, w) => { r.position.y += ((w ? .2 + Math.abs(Math.sin(t * 7)) * .3 : .62) - r.position.y) * Math.min(1, dt * 18); }; break; }
        case 'calvin': { on(P.oven()); const d = on(P.disc()); o.slot = [[-.36, .23, -.24], [.36, .23, -.24], [0, .23, .36]]; o.mid = [0, .23, 0]; o.anim = (dt, t, w) => { d.rotation.y += dt * (w ? 3.6 : .12); if (w && Math.random() < dt * 14) puff(o, (Math.random() - .5) * 1, .4, (Math.random() - .5) * 1, .55); }; break; }
        case 'vac': { const cs = [-.5, .5].slice(0, s.tiles.length); cs.forEach(x => on(P.crock(), x)); o.stone = cs.map(x => on(P.stone(), x, .72)); o.slot = [[-.5, .68, .05], [.5, .68, .05]]; o.vac = 1; break; }
        case 'starch': { const cs = s.tiles.length > 1 ? [-.5, .5] : [0]; cs.forEach(x => on(P.jar(), x)); o.slot = [[cs[0], .6, .02]]; break; }
        case 'chain': on(P.bench()); o.slot = [[0, .1, 0]]; break;
        case 'pq': case 'pc': case 'fd': on(P.crate({ pq: '#9b4fe0', pc: '#2f6fd0', fd: '#2b3f8f' }[s.type])); o.slot = [[0, .19, 0]]; break;
        case 'hatch': on(P.hatch()); o.slot = [[0, 0, 0]]; break;
      }
    }

    // ---------- 요리사 ----------
    const kind = L.look === 'corn' ? 'corn' : L.look === 'desert' ? 'cactus' : 'rice';
    const cooks = G.chefs.map((ch, i) => {
      const q = PROPS.cook(kind, i ? '#2f86e0' : C.red), g = new THREE.Group(), b = new THREE.Group(); root.add(g); g.add(b); g.scale.setScalar(1.14);
      add(q.body, 0, 0, 0, b); const head = new THREE.Group(); head.position.y = .55; b.add(head); add(q.head, 0, 0, 0, head); const hat = add(q.hat, 0, .45, -.02, head); hat.rotation.x = -.12;
      const hands = [-1, 1].map(k => add(q.hand, k * .33, .36, .1, b)), feet = [-1, 1].map(k => add(q.foot, k * .12, .05, 0, g)), tr = add(PROPS.tray, 0, .56, .42, b); tr.visible = false;
      return { g, b, head, hat, hands, feet, tr, ry: Math.atan2(ch.fx, ch.fz), lean: 0, bump: 0, key: '' };
    });
    const mark = add(P.arrow(), 0, 1.9, 0); mark.scale.setScalar(.72);      // 지금 움직이는 요리사(둘일 때)
    const guide = add(P.arrow(), 0, 2, 0); guide.visible = false; guide.scale.setScalar(1.25); guide.castShadow = mark.castShadow = false;

    // 짚은 조리대 테두리
    const frames = {}, hi = (w, d) => { const k = w + ',' + d; if (!frames[k]) { frames[k] = add(frame(w, d), 0, TOP + .02, 0); frames[k].visible = false; frames[k].castShadow = false; } return frames[k]; };

    // ---------- 재료 떼 ----------
    const sw = {}; for (const k in IT) { sw[k] = S3.swarm(IT[k], 90); root.add(sw[k].mesh); }
    const trays = S3.swarm(PROPS.tray, 60), puffs = S3.swarm(P.puff(), 80, { cast: false, mat: S3.matte({ transparent: true, opacity: .55, depthWrite: false }) }), sparks = S3.sparks(root); root.add(trays.mesh, puffs.mesh); const pf = [], bump = new Map(), was = new Map();
    const v3 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
    function puff(o, x, y, z, s) { v3.set(x, y, z); o.g.localToWorld(v3); pf.push({ x: v3.x, y: v3.y, z: v3.z, t: 0, s, vx: (Math.random() - .5) * .3 }); if (pf.length > 78) pf.shift(); }
    // 묶음 하나를 그린다. key 는 개수가 바뀌었는지 보는 이름(바뀌면 통 하고 커진다)
    function heap(k, n, obj, x, y, z, s, key, tray) {
      if (n <= 0) { was.delete(key); return; } if (was.get(key) !== n) { if (was.has(key) || !fresh) bump.set(key, 1); was.set(key, n); } const b = bump.get(key) || 0, m = obj.matrixWorld, up = 1 + Math.sin(b * PI) * .16; obj.getWorldQuaternion(qa);
      if (tray) { v3.set(x, y, z).applyMatrix4(m); trays.quat(v3.x, v3.y, v3.z, qa, s * 1.02); y += .035 * s; }
      for (let i = 0; i < n; i++) { const p = lay(k, i, n); v3.set(x + p[0] * s, y + p[1] * s + (i === n - 1 ? b * .18 : 0), z + p[2] * s).applyMatrix4(m); qb.setFromEuler(eu.set(p[4], p[3], 0, 'YXZ')); sw[k].quat(v3.x, v3.y, v3.z, qb.premultiply(qa), s * (i === n - 1 ? up + b * .2 : 1)); }
    }
    let t = 0, fresh = true, dark = G.night ? 1 : 0, aimed = null; const col = new THREE.Color(), dayBack = new THREE.Color(look.back), daySun = new THREE.Color(look.sun), daySky = new THREE.Color(look.sky);
    const api = { root, S, cooks, look, sparks, puff, chain, TOP };
    api.box = { x0: X0 - .1, x1: X1 + .1, z0: Z0 - 1.55, z1: Z1 + .1, y0: 0, y1: .9 };
    api.top = s => { const h = { atp: .95, nad: .85, rub: 1.15, pepc: 1.3, serve: 1.45, ppdk: 1.2, calvin: .75, pot: .9, grill: .55, vac: 1, starch: .8, split: .7 }[s.type] || .5; return [s.x, TOP + h, s.z]; };
    api.aim = s => { if (aimed === s) return; for (const k in frames) frames[k].visible = false; aimed = s; if (!s || s.type === 'wall') return; const xs = s.tiles.map(q => q[0]), zs = s.tiles.map(q => q[1]), w = Math.max(...xs) - Math.min(...xs) + 1, d = Math.max(...zs) - Math.min(...zs) + 1, f = hi(w, d); f.position.x = s.x; f.position.z = s.z; f.visible = true; };
    api.guide = (s, ch) => { guide.visible = !!(s || ch); guide.userData.p = s ? (s.type === 'shelf' || s.type === 'hatch' ? [s.x, TOP + .45, s.z] : s.make ? [s.x, api.top(s)[1] + .85, s.z] : api.top(s)) : ch ? [ch.x, 1.7, ch.z] : null; };
    api.step = dt => {
      t += dt; for (const k in sw) sw[k].begin(); trays.begin(); puffs.begin(); elec.begin(); root.updateMatrixWorld();
      for (const [k, v] of bump) { const n = v - dt * 6; if (n <= 0) bump.delete(k); else bump.set(k, n); }
      // 조리대
      for (const o of S) {
        const s = o.s; o.anim(dt, t, s.run > 0 && (!s.make || !s.make.steps[s.step].hold || G.chefs.some(c => c.busy === s.i))); if (s.type === 'wall') continue; const id = 's' + s.i;
        if (s.put) heap(s.put.k, s.put.n, o.g, ...o.slot[0], 1.08, id, true);
        if (s.type === 'atp' || s.type === 'nad') { const n = L.auto ? s.cap : s.stock; if (n > 0) { const two = s.type === 'atp'; for (let i = 0; i < n; i++) { const p = two ? [((i / 3 | 0) - 1.5) * .3, (i % 3) * .058, 0, i, 0] : [((i % 5) - 2) * .25 + ((i / 5 | 0) === 1 ? .125 : 0), .03 + (i / 5 | 0) * .04, [-.09, .09, 0][i / 5 | 0] + .12, 0, -1.02]; v3.set(o.slot[0][0] + p[0] * 1.08, o.slot[0][1] + p[1], o.slot[0][2] + p[2]).applyMatrix4(o.g.matrixWorld); o.g.getWorldQuaternion(qa); qb.setFromEuler(eu.set(p[4], p[3], 0, 'YXZ')); sw[s.give].quat(v3.x, v3.y, v3.z, qb.premultiply(qa), .92); } } if (s.q > 0) heap(s.from, Math.min(6, s.q), o.g, two(s) * .62, .3, -.12, .7, id + 'q'); }
        else if (s.type === 'air') { const k = G.air ? 'co2' : L.night ? null : 'o2'; if (k) for (let i = 0; i < 4; i++) { const a = t * .5 + i * 1.7, u = (t * .35 + i * .25) % 1; v3.set(Math.sin(a) * .1, .1 + u * .75, (i - 1.5) * .3 + Math.cos(a) * .06).applyMatrix4(o.g.matrixWorld); sw[k].add(v3.x, v3.y, v3.z, a, (u < .2 ? u / .2 : u > .8 ? (1 - u) / .2 : 1) * 1.05); } }
        else if (s.type === 'starch') heap('pep', 3, o.g, ...o.slot[0], .85, id); else if (ITEM_PART[s.type]) heap(s.type, 1, o.g, ...o.slot[0], 1.35, id);
        else if (s.type === 'vac') { for (let j = 0; j < o.stone.length; j++) { const n = Math.max(0, Math.min(5, s.stock - j * 5)); o.stone[j].position.y = .7 + n * .02; if (n) heap('mal', n, o.g, o.slot[j][0], .72, .12, .6, id + j); } }
        else if (s.make) {
          const st1 = s.make.steps[s.step], ks = Object.keys(st1.need), w = s.run > 0;
          if (s.keep.length) heap(s.keep[0].k, s.keep[0].n, o.g, ...o.slot[0], 1.05, id + 'k');
          ks.forEach((k, i) => { const n = w ? st1.need[k] : s.in[k] || 0; if (n > 0) { const p = o.in ? o.in[Math.min(i, 1)] : o.slot[s.keep.length ? 1 : Math.min(i, o.slot.length - 1)]; heap(k, n, o.g, p[0], p[1], p[2], o.in ? .72 : .98, id + k, false); } }); if (s.in.o2 > 0) heap('o2', s.in.o2, o.g, ...o.slot[0], 1, id + 'o2');
          s.out.forEach((q, i) => { const p = o.mid; heap(q.k, q.n, o.g, p[0] + (i ? .1 : 0), p[1] + i * .24, p[2], 1.08, id + 'out' + i, true); }); s.back.forEach((q, i) => { const p = o.mid, x = s.out.length ? (o.in ? 0 : .62) : 0; heap(q.k, q.n, o.g, p[0] + (o.in && s.out.length ? .0 : x), p[1] + (o.in && s.out.length ? .3 : 0) + i * .22, p[2] + (o.in && s.out.length ? -.05 : 0), .85, id + 'bk' + i, true); });
        }
      }
      // 요리사
      G.chefs.forEach((ch, i) => {
        const c = cooks[i], v = Math.hypot(ch.vx, ch.vz), to = Math.atan2(ch.fx, ch.fz), d = Math.atan2(Math.sin(to - c.ry), Math.cos(to - c.ry)), h = ch.hold, wk = ch.busy !== null, f = ch.step * 5.2, mv = Math.min(1, v / 3); c.ry += d * Math.min(1, dt * 18); c.g.position.set(ch.x, 0, ch.z); c.g.rotation.y = c.ry; c.lean += ((ch.dash > 0 ? .34 : mv * .13) - c.lean) * Math.min(1, dt * 12);
        c.b.rotation.x = c.lean; c.b.rotation.z = Math.sin(f) * .05 * mv; c.b.position.y = Math.abs(Math.sin(f)) * .055 * mv + (mv < .1 ? Math.sin(t * 2.4 + i) * .008 : 0) + (wk ? Math.abs(Math.sin(t * 13)) * .03 : 0); c.head.rotation.z = -Math.sin(f) * .06 * mv; c.head.rotation.x = wk ? .18 : h ? .06 : 0; c.hat.rotation.z = Math.sin(f - .6) * .07 * mv;
        c.feet.forEach((m, k) => { const p = f + k * PI; m.position.z = Math.sin(p) * .15 * mv; m.position.y = .05 + Math.max(0, Math.cos(p)) * .09 * mv; });
        c.hands.forEach((m, k) => { const q = k ? 1 : -1; if (h) m.position.set(q * .34, .57, .36); else if (wk) m.position.set(q * .2, .5 + Math.abs(Math.sin(t * 13 + k)) * .2, .42); else m.position.set(q * .34, .36 + Math.sin(t * 2.4 + k) * .01, .06 + Math.sin(f + k * PI + PI) * .16 * mv); });
        if (ch.dash > 0 && Math.random() < .8) { pf.push({ x: ch.x, y: .12, z: ch.z, t: .25, s: .55, vx: 0 }); }
        c.g.updateMatrixWorld(true); if (h) heap(h.k, h.n, c.b, 0, .58, .46, 1.02, 'c' + i, true); else was.delete('c' + i);
      });
      mark.visible = G.chefs.length > 1; if (mark.visible) { const c = G.chefs[G.me]; mark.position.set(c.x, 2.05 + Math.sin(t * 5) * .07, c.z); mark.rotation.y = t * 2.4; }
      if (guide.visible) { const p = guide.userData.p; guide.position.set(p[0], p[1] + .25 + Math.abs(Math.sin(t * 4.4)) * .22, p[2]); guide.rotation.y = t * 2; }
      // 벽의 사슬
      const br = G.broken && G.broken.part, lit = G.light && !br; chain.car.forEach((m, i) => { const a = chain.xs[i], b = chain.xs[i + 1], u = .5 + Math.sin(t * 2.6 + i * 2) * .22; m.visible = br !== m.userData.k; if (lit) { m.position.x = a + (b - a) * u; m.position.y = chain.y + .06 + Math.abs(Math.cos(t * 2.6 + i * 2)) * .1; } });
      if (G.light) { const a = chain.xs[0], b = chain.xs[3], stop = br ? chain.xs[['pq', 'pc', 'fd'].indexOf(br)] + .45 : b, n = 9; for (let i = 0; i < n; i++) { const u = (t * .22 + i / n) % 1, x = a + (b - a) * u; if (x > stop) continue; elec.add(x, chain.y + .4 + Math.sin(u * 40) * .03, chain.z + .16, 0, 1); } if (br) for (let i = 0; i < 5; i++) elec.add(stop + Math.sin(t * 9 + i * 2) * .08, chain.y + .4 + Math.cos(t * 7 + i) * .1, chain.z + .2, 0, 1.1); if (chain.cyc) { const [p, q] = chain.cyc, m = (p + q) / 2, w = (q - p) / 2; for (let i = 0; i < 7; i++) { const a2 = t * 1.8 + i / 7 * PI * 2; elec.add(m + Math.cos(a2) * w, chain.y + .02 + Math.sin(a2) * .42, chain.z + .24, 0, 1); } } }
      for (const p of pf) { p.t += dt; p.y += dt * .9; p.x += p.vx * dt; const k = p.t / .9; puffs.add(p.x, p.y, p.z, 0, p.s * (k < .3 ? .5 + k * 2 : 1.1) * Math.max(0, 1 - k * k)); } for (let i = pf.length - 1; i >= 0; i--) if (pf[i].t > .9) pf.splice(i, 1);
      // 밤낮
      const nt = G.night ? 1 : 0; if (Math.abs(nt - dark) > .001 || fresh) { dark += (nt - dark) * Math.min(1, fresh ? 1 : dt * 2.6); st.scene.background.copy(dayBack).lerp(NIGHT.back, dark); st.sun.color.copy(daySun).lerp(NIGHT.sun, dark); st.sun.intensity = look.sunk * (1 - dark * .52); st.hemi.color.copy(daySky).lerp(NIGHT.sky, dark); st.hemi.intensity = look.hemi * (1 - dark * .28); ld.material.color.copy(col.set('#ffffff')).lerp(col.set('#5a62b8'), dark); }
      sparks.step(dt); for (const k in sw) sw[k].end(); trays.end(); puffs.end(); elec.end(); fresh = false;
    };
    const two = s => (s.type === 'atp' ? -1 : 1);
    api.pop = (s, o) => { const p = api.top(s); sparks.burst(p[0], TOP + .4, p[2], o); };
    api.free = () => { st.scene.remove(root); const keep = new Set([...Object.values(IT), PROPS.tray]); root.traverse(m => { if (!m.isMesh) return; if (!keep.has(m.geometry)) m.geometry.dispose(); if (m.material !== S3.mat) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };
    // 바깥에 심기
    { const R = CORE.rng(L.id * 13 + 1), g = plant(L.look), n = 46, p = S3.swarm(g, n); root.add(p.mesh); p.begin(); for (let i = 0; i < 400 && p.mesh.userData.n !== n; i++) { const x = (R() - .5) * 30, z = (R() - .5) * 22 + 1; if (Math.abs(x) < W / 2 + 1.1 && z > Z0 - 1.7 && z < Z1 + 1.1) continue; p.add(x, -.62, z, R() * 6, .8 + R() * .5); p.mesh.userData.n = (p.mesh.userData.n || 0) + 1; } p.end(); }
    st.shade(X0 - 1, X1 + 1, Z0 - 1, Z1 + 1, [-.55, 1, .5]); return api;
  }
  const ITEM_PART = { pq: 1, pc: 1, fd: 1 };
  return { build, LOOK, TOP };
})();
