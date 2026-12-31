/* 진천뢰 해체 — 입체 폭탄. 자리는 폭탄 상자의 윗면이 y 0, 오른쪽이 x, 앞(보는 쪽)이 z. 장치 하나는 가로 4.2 · 세로 3.4 의 틀 안에 든다.
     W.build(B, tall)      폭탄을 새로 짓는다(가로 화면은 공이 가운데, 세운 화면은 공이 위)
     W.sync(i)             자료대로 제자리에(움직임 없이)      W.did(i, 할 일, 답)   한 일의 움직임
     W.cells(i)            그 장치에서 누를 곳들(세계 자리)     W.area(i)             카메라가 볼 땅. i 를 안 주면 폭탄 전체
     W.burn(k)             심지가 k(0 ~ 1)만큼 탔다              W.step(dt)            한 장면 */
const WORLD = (() => {
  const T = THREE, P = PROPS, C = P.C, { MER, SET, KIND, COND, HALF } = DATA, WW = 4.2, WD = 3.4, V = (x, y, z) => new T.Vector3(x, y, z), { lerp, clamp } = S3;
  const SPOT = {
    wide: { wells: [[-4.2, -1.95], [4.2, -1.95], [-4.2, 1.95], [4.2, 1.95]], dome: [0, -1.35], plate: [0, 1.72], vents: [0, 2.95], box: [-6.8, 6.8, -4.1, 4.1] },
    tall: { wells: [[-2.4, 1.3], [2.4, 1.3], [-2.4, 5.2], [2.4, 5.2]], dome: [-2.35, -2.75], plate: [2.4, -3.35], vents: [2.4, -1.95], box: [-4.95, 4.95, -4.95, 7.35] },
  };
  let gTex = null; const glowTex = () => { if (gTex) return gTex; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,214,1)'); g.addColorStop(.12, 'rgba(255,214,110,.95)'); g.addColorStop(.32, 'rgba(255,130,40,.42)'); g.addColorStop(1, 'rgba(255,70,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); gTex = new T.CanvasTexture(cv); gTex.colorSpace = T.SRGBColorSpace; return gTex; };
  const basic = (color, o = {}) => new T.MeshBasicMaterial(Object.assign({ color, toneMapped: false }, o));

  function make(st) {
    const W = { B: null, devs: [], tall: false, shown: null }, scene = st.scene, still = () => JU.fast; let root = null, spot = SPOT.wide, sp = null, time = 0, flame = null, fuse = null, vents = [], smoke = [], after = [];
    sp = S3.sparks(scene, 300);
    const add = (g, geo, o) => { const m = S3.mesh(geo, o); g.add(m); return m; }, tw = (d, f, o) => still() ? (f(1, 1), o && o.done && o.done()) : S3.tw(d, f, o);
    const kill = g => { g.traverse(o => { if (o.userData.paint) { o.userData.paint.kill(); o.geometry.dispose(); o.material.dispose(); } if (o.userData.own) { o.geometry.dispose(); } if (o.material && o.userData.mine) o.material.dispose(); }); scene.remove(g); };

    // ---------- ① 실 ----------
    function thread(B, D, g) {
      const n = D.cords.length, gap = Math.min(1.05, 4 / n), slotX = j => (j - (n - 1) / 2) * gap, posts = [], at = p => { const [x, z] = P.post(p); return { x, z }; };
      g.add(P.flat(P.paint(WW, WD, (c, w, d) => { P.pictures(c, w, d); c.save(); c.translate(0, 1.35); P.rr(c, -2.04, -.33, 4.08, .66, .1); c.clip(); P.grain(c, 4.1, .68, '#5b3a20', '#2c1a0c', '#8a5c35', { seed: 5 }); c.restore(); c.strokeStyle = '#1d110a'; c.lineWidth = .03; P.rr(c, -2.04, 1.02, 4.08, .66, .1); c.stroke(); }), { r: .8 }));
      for (let p = 0; p < (D.fake ? 16 : 12); p++) { const a = at(p), m = add(g, P.bits.post(), { x: a.x, z: a.z }); posts.push(m); }
      if (D.names) P.LAB.forEach(([t, x, z], p) => { const a = at(p), w = Array.from(t).reduce((s, c) => s + (c === ' ' ? .04 : .118), .09); g.add(P.flat(P.paint(w, .2, (c, ww, d) => { c.fillStyle = 'rgba(12,17,36,.86)'; P.rr(c, -ww / 2, -d / 2, ww, d, .06); c.fill(); P.text(c, t, 0, .004, .128, { color: '#fff3d4', w: 700, max: ww - .06 }); }, 260), { x: a.x + x, z: a.z + z, y: .42, r: .7, clear: true })); });
      const wire = (a, b, lane, lift) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, q = (k, y) => V(a.x + dx * k + nx * lane, y, a.z + dz * k + nz * lane); return new T.CatmullRomCurve3([V(a.x, a.y, a.z), V(a.x + dx * .05, a.y + .15, a.z + dz * .05), q(.3, lift), q(.7, lift), V(b.x - dx * .05, b.y + .15, b.z - dz * .05), V(b.x, b.y, b.z)]); };
      const cords = MER.map(m => ({ m: m.i, j: D.cords.findIndex(w => w.m === m.i), tube: null, curve: null, a: null, b: null, tag: null, coil: null }));
      const tagPaint = (w, h, m, o = {}) => P.paint(w, h, (c, ww, d) => { const M = MER[m], t = o.tag || 'han'; c.fillStyle = o.small ? 'rgba(20,14,10,.0)' : '#2a1b10'; P.rr(c, -ww / 2, -d / 2, ww, d, .07); c.fill(); c.fillStyle = o.small ? M.hue : C.ivory; P.rr(c, -ww / 2 + .02, -d / 2 + .02, ww - .04, d - .04, .06); c.fill(); if (!o.small) { c.fillStyle = M.hue; c.fillRect(-ww / 2 + .03, d / 2 - .07, ww - .06, .04); } if (o.small) P.word(c, M.han, '', 0, 0, d * .72, { bare: true, max: ww - .08, color: M.lt ? C.ink : '#fff' }); else { const [h, k] = t === 'six' ? [M.six, M.sko] : t === 'hour' ? [M.hour + '時', M.hko + '시'] : [M.han, M.ko]; P.word(c, h, k, 0, -.02, .215, { max: ww - .1 }); } }, 260);
      const plugY = .1, laneOf = m => (MER[m].lap - 1) * .13;
      function put(w, from) {      // 실 하나를 지금 자리에 다시 건다. from: 끌고 있는 자리
        for (const k of ['tube', 'a', 'b', 'coil']) if (w[k]) { g.remove(w[k]); if (k === 'tube') w[k].geometry.dispose(); w[k] = null; }
        const L = w.j < 0 ? null : D.cords[w.j], M = MER[w.m], pa = L ? L.a : M.prev, pb = L ? L.b : w.m, mat = P.cord(M.hue), sx = L ? slotX(w.j) : 0;
        const A = pa !== null ? Object.assign(at(pa), { y: plugY + .2 }) : { x: sx, y: .12, z: 1.1 }, Bp = pb !== null ? Object.assign(at(pb), { y: plugY + .2 }) : from ? { x: from.x, y: .5, z: from.z } : pa !== null ? { x: sx, y: .22, z: 1.1 } : null;
        if (pa !== null) { A.x += .05; w.a = add(g, P.bits.plug(), { x: A.x, y: 0, z: A.z }); } if (pb !== null) Bp.x -= .05;
        if (pa === null && !from) { w.coil = S3.mesh(P.bits.coil(), { x: sx, z: 1.1, y: .02, mat }); w.coil.scale.setScalar(.82); g.add(w.coil); w.b = add(g, P.bits.plug(), { x: sx + .02, y: -.04, z: 1.1 }); return; }
        w.b = add(g, P.bits.plug(), { x: Bp.x, y: Bp.y - .3, z: Bp.z }); w.curve = wire(A, Bp, from ? 0 : laneOf(w.m), from ? .5 : .36); w.tube = S3.mesh(new T.TubeGeometry(w.curve, from ? 22 : 34, .04, 7), { mat }); w.tube.userData.own = true; g.add(w.tube);
        if (w.tag && L === null) { const q = w.curve.getPoint(P.TAGT[w.m]); w.tag.position.set(q.x, q.y + .07, q.z); }
      }
      const tags = D.cords.map((L, j) => { const m = P.flat(tagPaint(Math.min(.92, gap - .06), .4, L.m, { tag: L.tag }), { x: slotX(j), z: 1.42, y: .06, r: .6, clear: true }); m.castShadow = true; g.add(m); return m; });
      if (D.names) cords.forEach(w => { if (w.j < 0) { w.tag = P.flat(tagPaint(MER[w.m].han.length > 1 ? .44 : .27, .25, w.m, { small: true }), { r: .5, clear: true }); g.add(w.tag); } });
      const beads = S3.swarm(new T.SphereGeometry(.075, 10, 8), 24, { mat: basic('#fff3b0'), cast: false }); beads.mesh.userData.own = beads.mesh.userData.mine = true; g.add(beads.mesh); let run = -1;
      const sync = () => { cords.forEach(w => put(w)); D.cords.forEach((L, j) => { tags[j].visible = L.b === null; }); if (D.done && run < 0) run = 0; beads.mesh.visible = D.done; };
      const box = (k, x, z, w, d, more) => Object.assign({ k, x, z, w, d, y: .2 }, more);
      return {
        sync, posts,
        cells: () => [...D.cords.map((L, j) => L.b === null ? box('w' + j, slotX(j), 1.31, gap - .04, .66, { kind: 'cord', j, label: `${MER[L.m].ko} 실의 ${L.a === null ? '시작' : '끝'}` }) : null).filter(Boolean), ...Array.from({ length: D.fake ? 16 : 12 }, (_, p) => { const a = at(p); return box('p' + p, a.x, a.z, .42, .42, { kind: 'post', p, y: .15, label: D.names ? DATA.POST[p].say : `${['손', '얼굴', '발', '가슴'][p < 12 ? p % 4 : DATA.FAKE[p - 12].area]}의 구멍` }); })],
        near(x, z) { let best = -1, bd = .42; for (let p = 0; p < (D.fake ? 16 : 12); p++) { const a = at(p), d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; best = p; } } return best; },
        drag(j, x, z) { put(cords.find(w => w.j === j), { x, z }); tags[j].visible = false; },
        did(a, r) { sync(); const p = at(a.p); if (r.ok) { sp.burst(g.position.x + p.x, .4, g.position.z + p.z, { n: 9, colors: ['#ffe9a8', '#ffc14d'], speed: 1.6, up: 2.4, size: .035, life: .45 }); const m = posts[a.p]; tw(.3, k => m.scale.setScalar(1 + Math.sin(k * Math.PI) * .35)); } else zap(g.position.x + p.x, g.position.z + p.z); },
        step(dt) { if (run < 0 || !D.done) return; run += dt * .9; beads.begin(); for (let i = 0; i < 24; i++) { const u = (run * 1.3 + i * .5) % 12, w = cords[Math.floor(u)]; if (!w.curve || i * .5 > run * 1.3 + 12) continue; const q = w.curve.getPoint(u % 1); beads.add(q.x, q.y + .03, q.z, 0, 1); } beads.end(); },
        mark: p => posts.forEach((m, i) => m.scale.setScalar(i === p ? 1.35 : 1)),
      };
    }

    // ---------- ② 침 ----------
    const HOLE = [[-1.42, -1.16], [0, -1.21], [1.42, -1.16], [-1.42, -.05], [1.42, -.05], [-1.42, 1.05], [0, 1.09], [1.42, 1.05]], SIX = [0, 2, 3, 4, 5, 7];
    function pin(B, D, g) {
      const cur = () => D.rounds[Math.min(D.r, D.rounds.length - 1)], ps = s => s === 'hap' ? SIX : HOLE.map((_, i) => i); let set = cur().set, show = null, say = '';
      g.add(P.flat(P.paint(WW, WD, (c, w, d) => {
        P.grain(c, w, d, '#6b4a2a', '#3a2512', '#a67a45', { seed: 9, n: 40 }); const gr = c.createRadialGradient(0, 0, .2, 0, 0, 2.4); gr.addColorStop(0, 'rgba(255,214,140,.35)'); gr.addColorStop(1, 'rgba(20,10,4,.55)'); c.fillStyle = gr; c.fillRect(-w / 2, -d / 2, w, d);
        c.strokeStyle = C.gold; c.lineWidth = .03; HOLE.forEach(([x, z]) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(x, z - .14); c.stroke(); }); c.lineWidth = .02; for (const r of [.7, .75]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.strokeStyle = 'rgba(230,192,114,.5)'; P.rr(c, -w / 2 + .08, -d / 2 + .08, w - .16, d - .16, .14); c.stroke();
      }), { r: .55, m: .25 }));
      const holes = HOLE.map(([x, z]) => add(g, P.bits.hole(), { x, z: z - .16 })), plates = HOLE.map(([x, z], h) => { const p = P.paint(1.28, .46, (c, w, d) => { const q = ps(set).indexOf(h), r = q < 0 ? null : SET[set].list[D.order[set][q]]; if (!r) return; c.fillStyle = '#2a1b10'; P.rr(c, -w / 2, -d / 2, w, d, .08); c.fill(); c.fillStyle = C.ivory; P.rr(c, -w / 2 + .02, -d / 2 + .02, w - .04, d - .04, .07); c.fill(); P.word(c, r[2], r[3], 0, -.005, .285, { max: w - .12 }); }, 260), m = P.flat(p, { x, z: z + .28, y: .05, r: .5, clear: true }); m.castShadow = true; g.add(m); return m; });
      add(g, P.bits.lampRim(), {}).scale.setScalar(.84); const needles = HOLE.map(([x, z]) => { const m = add(g, P.bits.needle(), { x, z: z - .16 }); m.visible = false; m.rotation.z = -.12; return m; });
      const glass = P.flat(P.paint(1.2, 1.2, (c, w) => {
        const r = cur(), lit = show !== null && show.on, gr = c.createRadialGradient(-.12, -.14, .04, 0, 0, .6); if (lit) { gr.addColorStop(0, '#fffbe6'); gr.addColorStop(.6, '#ffd65c'); gr.addColorStop(1, '#e08a1a'); } else { gr.addColorStop(0, '#5d4a2c'); gr.addColorStop(1, '#1f1609'); } c.fillStyle = gr; c.beginPath(); c.arc(0, 0, w / 2 - .02, 0, 7); c.fill();
        const L = SET[r.set].list; if (D.done) { P.text(c, '解', 0, 0, .56, { f: P.SERIF, w: 900, color: '#d9ffe6' }); return; }
        if (lit) { const x = L[show.x]; P.word(c, x[0], x[1], 0, 0, x[0].length > 1 ? .4 : .58, { max: 1 }); return; }
        const m = r.seq.length, cols = m > 3 ? 2 : m, gp = m === 1 ? 0 : cols === 2 ? .46 : .37;
        r.seq.forEach((x, i) => { const cx = (i % cols - (cols - 1) / 2) * gp, cy = m > 3 ? (Math.floor(i / 2) - .5) * .44 : 0, hit = i < D.n, seen = D.keep || hit; c.globalAlpha = hit ? .42 : 1; if (seen) P.word(c, L[x][0], L[x][1], cx, cy, m === 1 ? .5 : .27, { color: hit ? '#9fe8b8' : i === D.n ? '#ffe08a' : '#d8c49a', max: gp ? gp - .03 : 1 }); else { c.strokeStyle = i === D.n ? '#ffe08a' : '#a08a5c'; c.lineWidth = .035; c.beginPath(); c.arc(cx, cy, .11, 0, 7); c.stroke(); } c.globalAlpha = 1; });
      }, 260), { y: .16, glow: true }); glass.scale.setScalar(.84); g.add(glass);
      const lamp = new T.PointLight('#ffc45a', 0, 5, 1.6); lamp.position.set(0, 1, 0); g.add(lamp);
      const face = () => glass.userData.paint.go(), stopShow = () => { if (show) { show = null; lamp.intensity = 0; face(); } };
      function sync() { const s = cur().set; if (s !== set) { set = s; } plates.forEach((p, h) => { p.userData.paint.go(); p.visible = holes[h].visible = ps(set).includes(h); }); needles.forEach(m => { m.visible = false; }); const r = cur(); if (!D.done) for (let i = 0; i < D.n; i++) needles[ps(set)[D.order[set].indexOf(r.seq[i])]].visible = true; face(); }
      return {
        sync, stopShow, showing: () => !!show,
        play() { if (D.done) return; const r = cur(); if (still()) { show = null; face(); return; } show = { i: -1, t: .35, on: false, x: 0 }; void r; face(); },
        cells: () => ps(set).map((h, q) => { const [x, z] = HOLE[h], r = SET[set].list[D.order[set][q]]; return { k: 'h' + q, x, z: z + .06, w: 1.3, d: .98, y: .1, kind: 'hole', h: q, label: r[3] }; }),
        did(a, r) {
          const set0 = set, h = ps(set0)[a.h], [x, z] = HOLE[h], m = needles[h]; stopShow();
          if (!r.ok) { zap(g.position.x + x, g.position.z + z - .16); after.push([.5, () => { sync(); }]); if (still()) sync(); return; }
          m.visible = true; tw(.16, k => { m.position.y = (1 - k) * 1.1; }, { ease: S3.ease.in }); sp.burst(g.position.x + x, .2, g.position.z + z - .16, { n: 6, color: '#ffe9a8', speed: 1.2, up: 1.6, size: .03, life: .35 }); face();
          if (r.round && !r.solved) { const go = () => { sync(); if (cur().set !== set0 && !still()) plates.forEach(p => tw(.3, k => { p.scale.z = Math.abs(Math.cos(k * Math.PI)); })); }; if (still()) go(); else after.push([.55, go]); }
        },
        step(dt) {
          if (!show) return; show.t -= dt; lamp.intensity = lerp(lamp.intensity, show.on ? 16 : 0, Math.min(1, dt * 14)); if (show.t > 0) return; const r = cur();
          if (show.on) { show.on = false; show.t = .16; face(); if (show.i === r.seq.length - 1) { show = null; lamp.intensity = 0; face(); if (W.onShown) W.onShown(); } return; }
          show.i++; show.x = r.seq[show.i]; show.on = true; show.t = .78; face(); if (W.onLamp) W.onLamp(r.set, show.x, show.i);
        },
      };
    }

    // ---------- ③ 스위치 ----------
    const LX = [-1.62, -.86, -.1, .66], LZ = [-.4, .385, 1.17];
    function lever(B, D, g) {
      const q = () => CORE.condOf(D.qs[Math.min(D.q, D.qs.length - 1)]), pos = s => [LX[s % 4], LZ[s >> 2]];
      g.add(P.flat(P.paint(WW, WD, (c, w, d) => { P.grain(c, w, d, '#4a3020', '#22140a', '#7a5434', { seed: 21, n: 80 }); c.strokeStyle = 'rgba(230,192,114,.55)'; c.lineWidth = .02; if (D.lv < 3) { for (const z of LZ) { c.beginPath(); c.moveTo(LX[0], z - .19); c.lineTo(LX[3], z - .19); c.stroke(); } } P.rr(c, -w / 2 + .07, -d / 2 + .07, w - .14, d - .14, .12); c.stroke(); }), { r: .8 }));
      const slip = P.flat(P.paint(4, .84, (c, w, d) => {
        c.fillStyle = '#fdf6e3'; P.rr(c, -w / 2, -d / 2, w, d, .05); c.fill(); P.speck(c, w, d, '#b99a5b', 80, 3); c.strokeStyle = C.red; c.lineWidth = .025; P.rr(c, -w / 2 + .05, -d / 2 + .05, w - .1, d - .1, .04); c.stroke(); if (D.done) { P.text(c, '모두 풀림', 0, 0, .3, { f: P.HEAD, w: 400, color: '#2a7d45' }); return; }
        const x = q(), k = x.c, L = x.h ? -.62 : 0; if (k.han) { P.word(c, k.han, k.ko, k.mean ? L - .42 : L, 0, .4, { max: 2 }); if (k.mean) P.text(c, k.mean, L + .72, 0, .23, { color: '#5b4a35' }); } else P.text(c, k.big, L, 0, .3, { f: P.HEAD, w: 400 });
        if (k.t === 'own') P.text(c, '是主', -w / 2 + .42, 0, .22, { f: P.SERIF, w: 900, color: C.red }); if (x.h) { c.fillStyle = C.red; P.rr(c, .72, -.24, 1.12, .48, .08); c.fill(); P.text(c, x.h.big, 1.28, .01, .27, { f: P.HEAD, w: 400, color: '#fff' }); }
        D.qs.forEach((_, i) => { c.fillStyle = i < D.q ? '#2fa85a' : i === D.q ? C.red : '#d9c9a5'; c.beginPath(); c.arc(w / 2 - .14 - (D.qs.length - 1 - i) * .15, -d / 2 + .15, .05, 0, 7); c.fill(); });
      }, 250), { z: -1.21, y: .05, r: .9, clear: true }); slip.castShadow = true; g.add(slip);
      const sw = D.order.map((m, s) => {
        const [x, z] = pos(s), M = MER[m]; add(g, P.bits.tbase(), { x, z: z - .19 }); const arm = add(g, P.bits.toggle(), { x, y: .08, z: z - .19 }), bead = new T.Mesh(new T.SphereGeometry(.055, 12, 8), basic('#3a1a12')); bead.userData.own = bead.userData.mine = true; bead.position.set(x + .31, .08, z - .28); g.add(bead);
        const tag = P.flat(P.paint(.7, .38, (c, w, d) => { c.fillStyle = '#1c120b'; P.rr(c, -w / 2, -d / 2, w, d, .06); c.fill(); c.fillStyle = C.ivory; P.rr(c, -w / 2 + .015, -d / 2 + .015, w - .03, d - .03, .05); c.fill(); c.fillStyle = M.hue; c.fillRect(-w / 2 + .015, -d / 2 + .06, .06, d - .12); P.word(c, M.han, M.ko, .03, -.005, .225, { max: w - .16 }); }, 260), { x, z: z + .235, y: .04, r: .6, clear: true }); g.add(tag); return { m, arm, bead, x, z };
      });
      add(g, P.bits.mbase(), { x: 1.6, z: .32 }); const big = add(g, P.bits.master(), { x: 1.6, y: .12, z: .32 }), tip = P.flat(P.paint(.62, .24, c => P.text(c, '당기기', 0, 0, .17, { f: P.HEAD, w: 400, color: C.gold })), { x: 1.6, z: 1.33, y: .02, clear: true }); g.add(tip);
      const tilt = u => u ? -.62 : .62, UP = -.7;
      function sync() { sw.forEach(s => { s.arm.rotation.x = tilt(D.up[s.m]); s.bead.material.color.set(D.up[s.m] ? '#ffd24a' : '#3a1a12'); }); big.rotation.x = D.done ? -UP : UP; slip.userData.paint.go(); }
      return {
        sync,
        cells: () => [...sw.map(s => ({ k: 's' + s.m, x: s.x, z: s.z + .04, w: .74, d: .77, y: .15, kind: 'flip', m: s.m, label: `${MER[s.m].ko} ${D.up[s.m] ? '올림' : '내림'}`, on: D.up[s.m] })), { k: 'pull', x: 1.6, z: .36, w: .8, d: 2.1, y: .3, kind: 'pull', label: '당기기' }],
        did(a, r) {
          if (a.t === 'flip') { const s = sw.find(x => x.m === a.m), z0 = s.arm.rotation.x, z1 = tilt(D.up[a.m]); tw(.13, k => { s.arm.rotation.x = lerp(z0, z1, k); }, { ease: S3.ease.back }); s.bead.material.color.set(D.up[a.m] ? '#ffd24a' : '#3a1a12'); return; }
          tw(.16, k => { big.rotation.x = lerp(UP, -UP, k); }, { ease: S3.ease.in, done: () => { if (!D.done) tw(.4, k => { big.rotation.x = lerp(-UP, UP, k); }, { delay: .12 }); } });
          if (r.ok) { const go = () => sync(); if (still()) go(); else { sw.forEach(s => { if (s.arm.rotation.x < 0) { s.bead.material.color.set('#49d17c'); sp.burst(g.position.x + s.x, .4, g.position.z + s.z - .2, { n: 5, colors: ['#bff7cf', '#ffe9a8'], speed: 1, up: 2, size: .03, life: .4 }); } }); after.push([.62, go]); } }
          else r.bad.forEach(m => { const s = sw.find(x => x.m === m); zap(g.position.x + s.x, g.position.z + s.z - .2, 5); });
        },
      };
    }

    // ---------- ④ 다이얼 ----------
    function dial(B, D, g) {
      const n = D.wheels.length, gap = n === 5 ? .8 : .98, R = .54, X = j => (j - (n - 1) / 2) * gap, CZ = .16, bw = gap - .1;
      g.add(P.flat(P.paint(WW, WD, (c, w, d) => { c.fillStyle = '#0c0a08'; c.fillRect(-w / 2, -d / 2, w, d); }), { r: 1 }));
      const key = 'plate' + n, geo = S3.make(); const BR = '#c69340', o = { m: .5, r: .36, round: .03, y: .06 }; geo.box(WW - .04, .14, 1.36, BR, Object.assign({}, o, { z: -1.02 })).box(WW - .04, .14, .92, BR, Object.assign({}, o, { z: 1.23 })); const half = (n * gap) / 2; for (const s of [-1, 1]) geo.box((WW - .04) / 2 - half + .05, .14, 1.2, BR, Object.assign({}, o, { x: s * ((WW - .04) / 2 + half - .05) / 2, z: CZ + .02 })); for (let j = 1; j < n; j++) geo.box(.1, .14, 1.2, BR, Object.assign({}, o, { x: X(j) - gap / 2, z: CZ + .02 })); for (const x of [-1.95, 1.95]) for (const z of [-1.5, 1.52]) geo.ball(.07, '#ffe2a0', { x, z, y: .13, sy: .5, m: .6, r: .25 }); void key; const plate = add(g, geo.done(), {}); plate.userData.own = true;
      const ask = P.flat(P.paint(3.86, .72, (c, w, d) => {
        c.fillStyle = '#17100b'; P.rr(c, -w / 2, -d / 2, w, d, .08); c.fill(); c.fillStyle = C.ivory; P.rr(c, -w / 2 + .03, -d / 2 + .03, w - .06, d - .06, .06); c.fill(); const K = KIND[D.kind], M = MER[D.m];
        if (D.ask === 'm') { c.fillStyle = M.hue; P.rr(c, -1.78, -.27, 1.0, .54, .08); c.fill(); P.word(c, M.han, M.ko, -1.28, -.01, .35, { max: .9, color: M.lt ? C.ink : '#fff' }); } else { const t = { hour: ['폭탄 시각의', '경락'], pair: ['폭탄 시각 경락의', '表裏 짝'], next: ['폭탄 시각 경락의', '다음 경락'] }[D.ask]; P.text(c, t[0], -1.72, -.13, .21, { al: 'left', color: '#5b4a35' }); P.text(c, t[1], -1.72, .13, .28, { al: 'left', w: 900, f: '"Noto Serif KR","Noto Sans KR",serif', color: C.red }); }
        P.word(c, K.han, K.ko, D.ask === 'm' ? .2 : .95, -.01, .33, { max: 1.7 }); if (D.ask === 'm') P.text(c, '차례대로', 1.36, 0, .24, { color: '#5b4a35' });
      }, 250), { z: -1.24, y: .14, r: .5, clear: true }); g.add(ask);
      D.wheels.forEach((w, j) => { const K = KIND[D.kind]; g.add(P.flat(P.paint(gap - .08, .46, (c, ww, d) => { c.fillStyle = '#1a120c'; P.rr(c, -ww / 2, -d / 2, ww, d, .06); c.fill(); if (D.label === 'ill') { const [h, k] = K.ill[w.k].map(x => x.replace('\n', '')); P.word(c, h, k, 0, 0, .23, { color: C.gold, max: ww - .03, gap: 1, k: h.length > 3 ? .72 : .5 }); } else { const [h, k] = D.label === 'el' ? DATA.elOf(D.m, w.k) : K.slot[w.k]; P.word(c, h, k, 0, -.005, .27, { color: C.gold }); } }, 260), { x: X(j), z: -.6, y: .14, r: .6, clear: true })); });
      const drums = D.wheels.map((w, j) => {
        const F = w.faces.length, W0 = Math.PI * 2 * R, p = P.paint(W0, bw, (c, ww, d) => { c.fillStyle = w.ok ? '#d6f3cf' : '#f3e8cd'; c.fillRect(-ww / 2, -d / 2, ww, d); P.speck(c, ww, d, '#8a6a3a', 120, 13 + j, .02); w.faces.forEach((f, i) => { const u = ((.75 + i / F) % 1 - .5) * ww; for (const v of [u, u - ww, u + ww]) { c.save(); c.translate(v, 0); c.rotate(-Math.PI / 2); P.word(c, f[0], f[1], 0, -.02, .25, { max: d - .08 }); c.restore(); } const e = ((.75 + (i + .5) / F) % 1 - .5) * ww; c.fillStyle = '#b79a63'; c.fillRect(e - .012, -d / 2, .024, d); }); }, 210);
        const geo2 = new T.CylinderGeometry(R, R, bw, 48, 1, true), mat = new T.MeshStandardMaterial({ map: p.tex, roughness: .5 }), mesh = new T.Mesh(geo2, mat); mesh.rotation.z = -Math.PI / 2; mesh.userData.paint = p; mesh.userData.own = mesh.userData.mine = true; mesh.receiveShadow = mesh.castShadow = true; const d = new T.Group(); d.add(mesh); d.position.set(X(j), -.2, CZ); g.add(d); for (const s of [-1, 1]) { const rim = S3.mesh(S3.make().ring(R + .005, .018, C.brass, { ry: Math.PI / 2, m: .6, r: .3, n: 40 }).done(), { x: s * bw / 2 }); rim.userData.own = true; d.add(rim); } return { d, p, turn: 0 };
      });
      for (const s of [-1, 1]) { const m = S3.mesh(S3.make().cone(.09, .16, C.red, { rz: -s * Math.PI / 2, n: 4 }).done(), { x: s * (half + .06), y: .2, z: CZ }); m.userData.own = true; g.add(m); }
      const latch = add(g, P.bits.latch(), { z: 1.26, y: .1 }), lab = P.flat(P.paint(1.5, .34, c => P.text(c, D.done ? '열림' : '열기', 0, .01, .26, { f: P.HEAD, w: 400, color: '#fff' })), { z: 1.26, y: .43, clear: true }); g.add(lab);
      const step = Math.PI * 2, ang = w => -w.at * step / w.faces.length;
      function sync() { drums.forEach((q, j) => { q.d.rotation.x = ang(D.wheels[j]); q.p.go(); }); latch.position.x = lab.position.x = D.done ? .5 : 0; lab.userData.paint.go(); }
      return {
        sync,
        cells: () => [...D.wheels.map((w, j) => ({ k: 'd' + j, x: X(j), z: CZ, w: gap - .06, d: 1.12, y: .32, kind: 'wheel', w_: j, ok: w.ok, label: `${w.k + 1}번 바퀴 ${w.faces[w.at][1]}` })), { k: 'open', x: 0, z: 1.26, w: 2, d: .56, y: .3, kind: 'open', label: '열기' }],
        slip(j, dy) { drums[j].d.rotation.x = ang(D.wheels[j]) + dy; },      // 손가락을 따라 조금 돈다
        did(a, r) {
          if (a.t === 'roll') { const q = drums[a.w], w = D.wheels[a.w], one = step / w.faces.length, to = ang(w), full = Math.round((q.d.rotation.x - to) / step) * step, a0 = q.d.rotation.x - full; let s = a0; if (Math.abs(s - to) > one * 1.6) s = to + one * a.d; tw(.15, k => { q.d.rotation.x = lerp(s, to, k); }, { ease: S3.ease.back, tag: q }); if (still()) q.d.rotation.x = to; return; }
          if (r.ok || r.good) drums.forEach((q, j) => { if (D.wheels[j].ok) { q.p.go(); sp.burst(g.position.x + X(j), .5, g.position.z + CZ, { n: 6, colors: ['#bff7cf', '#ffe9a8'], speed: 1.2, up: 2, size: .03, life: .4 }); } });
          if (r.ok) { lab.userData.paint.go(); tw(.25, k => { latch.position.x = lab.position.x = k * .5; }, { ease: S3.ease.back }); } else { tw(.32, k => { latch.position.x = lab.position.x = Math.sin(k * Math.PI * 5) * .08 * (1 - k); }, { ease: S3.ease.lin }); r.bad.forEach(j => zap(g.position.x + X(j), g.position.z + CZ, 5)); }
        },
      };
    }
    const MAKE = { thread, pin, lever, dial };
    function zap(x, z, n = 16) { sp.burst(x, .45, z, { n, colors: ['#fff1c4', '#ff7a3d', '#ff3d2a'], speed: 3, up: 3.4, size: .04, life: .5, chip: true }); st.shake = Math.max(st.shake, .22); }

    // ---------- 폭탄 한 덩이 ----------
    W.build = (B, tall) => {
      if (root) kill(root); S3.stop(); after = []; smoke = []; sp.clear(); root = new T.Group(); scene.add(root); W.B = B; W.tall = !!tall; spot = tall ? SPOT.tall : SPOT.wide; time = 0;
      const [x0, x1, z0, z1] = spot.box, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const bench = P.flat(P.paint(44, 40, (c, ww, dd) => { for (let i = -5; i < 5; i++) { c.save(); c.translate(i * 4.4 + 2.2, 0); c.beginPath(); c.rect(-2.2, -dd / 2, 4.4, dd); c.clip(); P.grain(c, 4.4, dd, ['#5a3b24', '#523420', '#604026'][(i + 6) % 3], '#2b1a0e', '#7d5a38', { up: true, seed: 40 + i, n: 90 }); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(-2.2, -dd / 2, .06, dd); c.restore(); } }, 24), { y: -1.9, r: .85 }); root.add(bench);
      const b = S3.make(); b.box(w, 1.9, d, '#2a0f0d', { x: cx, y: -.95, z: cz, to: C.lac2, round: .22, r: .3 }); b.box(w - .3, .05, d - .3, '#4a1c17', { x: cx, y: -.03, z: cz, round: .02, r: .35 }); for (const sx of [x0, x1]) for (const sz of [z0, z1]) { b.box(.95, .5, .95, C.brass, { x: sx - Math.sign(sx - cx) * .42, y: -.25, z: sz - Math.sign(sz - cz) * .42, round: .1, m: .55, r: .34 }); } for (const s of [-1, 1]) { b.ring(.55, .09, C.brass, { x: s > 0 ? x1 + .1 : x0 - .1, y: -.75, z: cz, ry: Math.PI / 2, m: .6, r: .3 }); } const body = add(root, b.done(), {}); body.userData.own = true;
      // 작업대 위: 등잔 · 집게 · 설명서
      const oil = add(root, P.bits.oil(), { x: x0 - 1.7, y: -1.9, z: z0 + .8 }); oil.scale.setScalar(1.15); const fire = new T.Mesh(new T.SphereGeometry(.12, 10, 8), basic('#ffd98a')); fire.userData.own = fire.userData.mine = true; fire.scale.y = 1.9; fire.position.set(x0 - 1.33, .5, z0 + .8); root.add(fire); W.fire = fire; const lampL = new T.PointLight('#ffb765', 46, 16, 1.5); lampL.position.set(x0 - 1.2, 1.7, z0 + .9); root.add(lampL); W.lampL = lampL;
      const pl = add(root, P.bits.pliers(), { x: x1 + 1.7, y: -1.8, z: cz + 1.6 }); pl.rotation.y = -.5; const book = S3.make().box(2.1, .3, 2.7, '#f1e6c8', { y: .15, round: .03, r: .9 }).box(2.18, .06, 2.78, '#24406e', { y: .32, round: .02, r: .7 }).done(), bk = add(root, book, { x: x1 + 1.9, y: -1.9, z: z0 + 1.7 }); bk.userData.own = true; bk.rotation.y = -.16; const bl = P.flat(P.paint(.62, 1.9, c => { c.fillStyle = '#fbf3dc'; c.fillRect(-.31, -.95, .62, 1.9); '설명서'.split('').forEach((ch, i) => P.text(c, ch, 0, (i - 1) * .52, .44, { f: P.HEAD, w: 400 })); }, 90), { x: x1 + 1.42, z: z0 + 1.48, y: -1.53 }); bl.rotation.y = -.16; root.add(bl);
      // 무쇠 공과 심지
      const [dx, dz] = spot.dome; const dome = add(root, P.bits.dome(), { x: dx, y: .1, z: dz }); add(root, P.bits.collar(), { x: dx, y: 0, z: dz }); W.dome = dome;
      const pts = [], turns = 2.4; for (let i = 0; i <= 84; i++) { const k = i / 84, a = 1.35 + k * turns * Math.PI * 2, r = lerp(1.93, 1.46, k); pts.push(V(dx + Math.cos(a) * r, .12, dz + Math.sin(a) * r)); } const a1 = 1.35 + turns * Math.PI * 2; for (let i = 1; i <= 8; i++) { const f = i / 8 * 1.46, r = Math.cos(f) * 1.27 + (i < 2 ? .1 : 0); pts.push(V(dx + Math.cos(a1 + i * .06) * r, .14 + Math.sin(f) * 1.27, dz + Math.sin(a1 + i * .06) * r)); } pts.push(V(dx, 1.5, dz));
      const curve = new T.CatmullRomCurve3(pts), SEG = 300, tube = new T.TubeGeometry(curve, SEG, .072, 7), fm = S3.mesh(tube, { mat: P.cord('#e3cfa0') }); fm.userData.own = true; root.add(fm); const ash = S3.mesh(new T.TubeGeometry(curve, 160, .03, 5), { mat: basic('#120b07'), cast: false }); ash.position.y = -.05; ash.userData.own = true; root.add(ash); fuse = { curve, SEG, tube, k: 0 };
      flame = new T.Group(); const f1 = new T.Mesh(new T.SphereGeometry(.07, 16, 12), basic('#fffbe0')), f2 = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), basic('#ffffff', { map: glowTex(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); f2.renderOrder = 9; f1.userData.own = f2.userData.own = f1.userData.mine = f2.userData.mine = true; const fl = new T.PointLight('#ff9a3d', 9, 5, 1.7); fl.position.y = .4; flame.add(f1, f2, fl); flame.userData = { f1, f2, fl }; root.add(flame); W.lit = true;
      // 새긴 시각
      const M = MER[B.hour], hp = P.flat(P.paint(2.9, 1.2, (c, ww, dd) => { c.fillStyle = '#6e4a17'; P.rr(c, -ww / 2, -dd / 2, ww, dd, .12); c.fill(); const gr = c.createLinearGradient(-ww / 2, -dd / 2, ww / 2, dd / 2); gr.addColorStop(0, '#e9c270'); gr.addColorStop(.5, '#c79540'); gr.addColorStop(1, '#e2b862'); c.fillStyle = gr; P.rr(c, -ww / 2 + .04, -dd / 2 + .04, ww - .08, dd - .08, .1); c.fill(); P.speck(c, ww, dd, '#5a3a10', 70, 17); P.text(c, '폭탄에 새긴\n시각', -.72, 0, .22, { color: '#4a2f0c', w: 900 }); P.word(c, M.hour + '時', M.hko + '시', .66, -.02, .56, { color: '#2a1806' }); }, 200), { x: spot.plate[0], z: spot.plate[1], y: .06, r: .4, m: .35, clear: true }); hp.castShadow = true; root.add(hp); W.hourAt = { x: spot.plate[0], z: spot.plate[1], w: 2.9, d: 1.2, y: .06 };
      // 김 구멍 셋: 실수하면 하나씩 터진다
      vents = [-1, 0, 1].map(s => { const x = spot.vents[0] + s * .82, z = spot.vents[1]; add(root, P.bits.vent(), { x, z }); const cap = add(root, P.bits.cap(), { x, z, y: .15 }), glow = new T.Mesh(new T.CircleGeometry(.15, 18), basic('#ff5a2a')); glow.userData.own = glow.userData.mine = true; glow.rotation.x = -Math.PI / 2; glow.position.set(x, .185, z); glow.visible = false; root.add(glow); return { cap, glow, x, z, open: false }; }); W.ventAt = { x: spot.vents[0], z: spot.vents[1], w: 2.4, d: .7, y: .2 };
      // 장치들
      W.devs = spot.wells.map(([x, z], i) => {
        const g = new T.Group(); g.position.set(x, 0, z); root.add(g); add(g, P.bits.frame(WW, WD), {}); const D = B.mods[i]; if (!D) { add(g, P.bits.lid(WW - .02, WD - .02), {}); return null; }
        const dev = MAKE[D.k](B, D, g); Object.assign(dev, { g, x, z, D }); add(g, P.bits.lamp(), { x: WW / 2 + .12, z: -WD / 2 - .12, y: .3 }); const bead = new T.Mesh(new T.SphereGeometry(.12, 14, 10), basic('#5a1d14')); bead.userData.own = bead.userData.mine = true; bead.position.set(WW / 2 + .12, .4, -WD / 2 - .12); g.add(bead); dev.bead = bead;
        const seal = P.flat(P.paint(1.1, 1.1, c => { c.strokeStyle = c.fillStyle = 'rgba(206,44,28,.94)'; P.rr(c, -.5, -.5, 1, 1, .12); c.fill(); c.strokeStyle = '#ffeedd'; c.lineWidth = .035; P.rr(c, -.43, -.43, .86, .86, .08); c.stroke(); P.word(c, '解', '풀 해'.slice(-1), 0, -.02, .5, { color: '#fff6e6' }); }, 200), { x: 1.45, z: 1.05, y: .62, clear: true, r: .8 }); seal.rotation.y = .16; seal.visible = false; g.add(seal); dev.seal = seal; dev.sync(); return dev;
      });
      S3.stop(); W.sync(); W.burn(B.time ? 1 - B.left / B.time : 0); W.light(!!B.time); st.shade(x0 - 1, x1 + 1, z0 - 1, z1 + 1, [-.45, 1, .3]);
    };
    W.sync = i => { W.devs.forEach((v, j) => { if (!v || (i !== undefined && i !== j)) return; v.sync(); v.bead.material.color.set(v.D.done ? '#5dff97' : '#5a1d14'); v.seal.visible = v.D.done; v.seal.scale.setScalar(1); }); vents.forEach((v, j) => { v.open = j < W.B.miss; v.cap.visible = !v.open; v.glow.visible = v.open; }); };
    W.did = (i, a, r) => {
      const v = W.devs[i]; if (!v) return; v.did(a, r);
      if (r.solved) { v.bead.material.color.set('#5dff97'); v.seal.visible = true; tw(.28, k => v.seal.scale.setScalar(lerp(2.2, 1, k)), { ease: S3.ease.in, done: () => { if (!still()) st.shake = Math.max(st.shake, .12); } }); }
      if (!r.ok) vents.forEach((q, j) => { if (j < W.B.miss && !q.open) { q.open = true; q.glow.visible = true; const c = q.cap; tw(.7, k => { c.position.set(q.x + k * (j - 1) * 1.1, .15 + Math.sin(k * Math.PI) * 2.6, q.z + k * 1.8); c.rotation.set(k * 9, 0, k * 5); if (k >= 1) c.visible = false; }, { ease: S3.ease.lin }); if (still()) c.visible = false; sp.burst(q.x, .3, q.z, { n: 22, colors: ['#fff1c4', '#ff8a3d'], speed: 1.6, up: 5, size: .05, life: .7 }); } });
    };
    W.cells = i => { const v = W.devs[i]; return v ? v.cells().map(c => Object.assign(c, { x: c.x + v.x, z: c.z + v.z })) : []; };
    W.area = i => { if (i === undefined || i === null) { const [x0, x1, z0, z1] = spot.box; return { x0, x1, z0, z1, y0: 0, y1: .5 }; } const [x, z] = spot.wells[i]; return { x0: x - WW / 2 - .22, x1: x + WW / 2 + .22, z0: z - WD / 2 - .2, z1: z + WD / 2 + .2, y0: 0, y1: .25 }; };
    W.well = i => { const [x, z] = spot.wells[i]; return { x, z, w: WW, d: WD, y: .1 }; };
    W.burn = k => { k = clamp(k, 0, 1); fuse.k = k; fuse.tube.setDrawRange(Math.floor(k * fuse.SEG) * 42, Infinity); const p = fuse.curve.getPointAt(Math.min(1, k)); flame.position.copy(p); };
    W.light = on => { W.lit = on; flame.visible = on; };
    W.local = (i, x, z) => { const v = W.devs[i]; return { x: x - v.x, z: z - v.z }; };
    W.boom = () => { const [dx, dz] = spot.dome; W.light(false); st.shake = still() ? 0 : 1.6; W.dome.visible = false; sp.burst(dx, .8, dz, { n: 120, colors: ['#fff6d8', '#ffc14d', '#ff6a2a', '#d2301c'], speed: 9, up: 9, size: .13, life: 1.3 }); sp.burst(dx, .8, dz, { n: 70, colors: ['#3c3b42', '#1c1b1f', '#642620'], speed: 8, up: 8, size: .16, life: 1.5, chip: true }); if (still()) return; for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(1, 2), new T.MeshStandardMaterial({ color: i % 3 ? '#4a4440' : '#2a2624', roughness: 1, transparent: true, opacity: .9 })), a = i * 2.4; m.userData.own = m.userData.mine = true; m.position.set(dx, .6, dz); root.add(m); smoke.push({ m, vx: Math.cos(a) * (1.2 + i % 4), vz: Math.sin(a) * (1.2 + i % 3), vy: 1.4 + (i % 5) * .5, t: -i * .02, s: .8 + (i % 4) * .35 }); } };
    W.win = () => { W.light(false); const [dx, dz] = spot.dome, p = fuse.curve.getPointAt(fuse.k); sp.burst(p.x, p.y + .1, p.z, { n: 14, colors: ['#8a8480', '#cfc8c0'], speed: .5, up: 2, size: .08, life: 1.1, grav: -1 }); if (still()) return; [0, .22, .44, .7].forEach((t, i) => after.push([t, () => sp.burst(dx + (i % 2 ? 2 : -2) * (i > 1 ? 1.6 : .6), 1.6, dz + (i - 1.5) * .8, { n: 34, colors: ['#ffe14a', '#ff8a4d', '#bff7cf', '#ffffff'], speed: 4.2, up: 6, size: .06, life: 1.2 })])); };
    W.step = dt => {
      time += dt; sp.step(dt); if (after.length) { const go = after.filter(a => (a[0] -= dt) <= 0); after = after.filter(a => a[0] > 0); go.forEach(a => a[1]()); }
      W.devs.forEach(v => { if (v && v.step) v.step(dt); }); const n = Math.sin(time * 13) * .5 + Math.sin(time * 29 + 1) * .5;
      if (W.fire) { W.fire.scale.set(1 + n * .06, 1.9 + n * .2, 1); W.lampL.intensity = 46 + n * 4; }
      if (W.lit && flame) { const u = flame.userData; u.f1.scale.setScalar(1 + n * .25); u.f2.scale.setScalar(.9 + n * .22); u.f2.quaternion.copy(st.cam.quaternion); u.fl.intensity = 9 + n * 3; if (dt && !still() && Math.random() < dt * 22) sp.burst(flame.position.x, flame.position.y + .05, flame.position.z, { n: 2, colors: ['#fff2b0', '#ffb347', '#ff7a2a'], speed: 1.4, up: 2.2, size: .035, life: .5 }); }
      vents.forEach(v => { if (v.open && dt && !still() && Math.random() < dt * 5) sp.burst(v.x, .25, v.z, { n: 2, colors: ['#ff9a4d', '#ffd9a0'], speed: .4, up: 3, size: .04, life: .6 }); });
      smoke = smoke.filter(s => { s.t += dt; if (s.t < 0) return true; const k = s.t / 2.6; if (k >= 1) { root.remove(s.m); return false; } s.m.position.x += s.vx * dt * (1 - k); s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt * (1 - k); s.m.scale.setScalar(s.s * (.4 + k * 2.4)); s.m.material.opacity = .9 * (1 - k); return true; });
    };
    return W;
  }
  return { make, WW, WD };
})();
