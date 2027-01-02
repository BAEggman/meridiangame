/* 사기꾼 — 입체 화면. 청자 빛 방에 선 백자 인형 둘(앞 · 뒤), 청화로 그은 열두 길, 진사 빛으로 번지는 병, 의원의 침.
   셈은 body.js, 그리는 틀은 kit/s3.js. 화면의 글과 단추는 app.js 가 맡는다. */
const WORLD = (() => {
  const T = window.THREE, { ORDER, M, P, LUO } = DATA, W = {}, N = CORE.N, GAP = 2.72;
  const RED = '#c22a1c', BLUE = '#24489a';
  let st, figs = [], ribs = {}, skinG, lvl, near, faces = [], needle, rings = [], sparks, uni, fly, lamp, mood = 0;
  const v3 = (a, s = 1) => new T.Vector3(a[0] * s, a[1], a[2]);

  // ---------- 백자 겉: 붉은 기운이 유약 밑으로 배고, 깊어지면 금(빙렬)이 간다 ----------
  function porcelain() {
    const m = new T.MeshPhysicalMaterial({ color: '#f6f8f5', roughness: .3, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1 });
    uni = { uDeep: { value: 0 }, uPale: { value: 0 }, uT: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float inf;\nvarying float vInf;\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInf = inf; vP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vInf; varying vec3 vP; uniform float uDeep, uPale;
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 crack(vec3 x) { vec3 i = floor(x), f = fract(x); float a = 9., b = 9., id = 0.; for (int k = -1; k < 2; k++) for (int j = -1; j < 2; j++) for (int l = -1; l < 2; l++) { vec3 g = vec3(l, j, k), o = h33(i + g), r = g + o - f; float q = dot(r, r); if (q < a) { b = a; a = q; id = o.x; } else if (q < b) b = q; } return vec3(sqrt(b) - sqrt(a), id, 0.); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ float y = vP.y, ax = abs(vP.x);
  // 청화로 그린 잠방이
  float leg = step(ax, 1.3), pants = leg * step(2.98, y) * step(y, 4.5), hem = leg * (1. - smoothstep(.018, .034, abs(y - 4.5)) + 1. - smoothstep(.014, .03, abs(y - 4.4)) + 1. - smoothstep(.018, .034, abs(y - 2.98)) + 1. - smoothstep(.012, .026, abs(y - 3.07)));
  vec2 q = vec2(atan(vP.x - sign(vP.x) * .45, vP.z) * 2.2, y * 2.6); q.x += step(1., mod(q.y, 2.)) * .5; vec2 c = fract(q) - .5; float r = length(c), petal = .13 + .05 * cos(atan(c.y, c.x) * 5.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .87, .94), pants * .55);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .21, .55), clamp(max(hem, pants * step(3.12, y) * step(y, 4.34) * (1. - smoothstep(petal, petal + .05, r)) * .5), 0., 1.) * .85);
  float I = clamp(vInf, 0., 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .87, .85), uPale * .5);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .075, .05), I * (.24 + .11 * uDeep));
  vec3 k = crack(vP * (5.2 + uDeep * .5)); float on = smoothstep(.10, .55, I * (.25 + uDeep * .26) + uPale * .2 - k.y * .22), wd = .018 + .013 * uDeep;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .035, .02), (1. - smoothstep(wd, wd + .035, k.x)) * on * .92); }`);
    };
    m.customProgramCacheKey = () => 'porcelain'; return m;
  }

  // ---------- 길: 겉에 붙은 얇은 띠. 푸른 붓줄이 붉게 물들고, 붉은 물결이 순행 방향으로 흐른다 ----------
  const HALF = .085;
  function ribbon(id) {
    const l = BODY.lines[id], n = l.pts.length, pos = [], nor = [], aS = [], aU = [], idx = [];
    for (const side of [1, -1]) {
      const o = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const p = l.pts[i], q = l.nor[i], a = l.pts[Math.max(0, i - 1)], b = l.pts[Math.min(n - 1, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), B = new T.Vector3().crossVectors(new T.Vector3(...q), t).normalize();
        for (const u of [-1, 0, 1]) { let s = p, g = q; if (u) { s = BODY.stick([p[0] + B.x * u * HALF, p[1] + B.y * u * HALF, p[2] + B.z * u * HALF], 3); g = BODY.grad(s); } pos.push((s[0] + g[0] * .014) * side, s[1] + g[1] * .014, s[2] + g[2] * .014); nor.push(g[0] * side, g[1], g[2]); aS.push(l.s[i]); aU.push(u); }
        if (i) for (const k of [0, 1]) { const c = o + (i - 1) * 3 + k, d = c + 3; if (side > 0) idx.push(c, c + 1, d, c + 1, d + 1, d); else idx.push(c, d, c + 1, c + 1, d, d + 1); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(aS, 1)); g.setAttribute('aU', new T.Float32BufferAttribute(aU, 1)); g.setIndex(idx);
    const u = { uLv: { value: new Float32Array(N) }, uT: uni.uT, uLen: { value: l.L }, uSel: { value: 0 }, uHot: { value: 0 }, uAim: { value: 0 }, uSeed: { value: M[id].i * 1.7 } };
    const m = new T.MeshStandardMaterial({ roughness: .55, envMapIntensity: .25, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS, aU;\nvarying float vS, vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vU = aU;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vS, vU; uniform float uLv[${N}], uT, uLen, uSel, uHot, uAim, uSeed; float gGlow;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ float x = clamp(vS, 0., 1.) * ${N - 1}.; int i = int(min(floor(x), ${N - 2}.)); float e = smoothstep(.3, .7, mix(uLv[i], uLv[i + 1], x - float(i))), au = abs(vU), d = vS * uLen;
  float w = mix(.27 + .05 * sin(d * 5. + uSeed) + .03 * sin(d * 13. + uSeed * 2.), .5, e); w = max(w, .42 * max(uHot, uAim));
  float a = 1. - smoothstep(w - .09, w + .07, au), run = fract(d * .72 - uT * .8), wave = smoothstep(0., .5, run) * (1. - smoothstep(.5, .72, run));
  vec3 blue = mix(vec3(.022, .10, .52), vec3(.012, .05, .30), .5 + .5 * sin(d * 7. + uSeed)); blue = mix(blue, vec3(.12, .34, .95), max(uHot, uSel * .6) * (.35 + .65 * wave));
  vec3 red = mix(vec3(.36, .006, .006), vec3(.95, .065, .02), wave * .85);
  vec3 c = mix(blue, red, e); float halo = max(uSel, max(uHot * .75, uAim * (.55 + .45 * sin(uT * 7.)))) * (1. - smoothstep(.72, 1., au));
  vec3 hc = mix(vec3(1., .98, .9), vec3(1., .72, .12), max(uSel, uAim)); diffuseColor.rgb = mix(hc, c, a); diffuseColor.a = max(a, halo); gGlow = a * e * (.12 + .55 * wave) + (1. - a) * halo * .35; }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gGlow;');
    };
    m.customProgramCacheKey = () => 'rib'; ribs[id] = { g, m, u, mesh: [] };
  }

  // ---------- 침 ----------
  function makeNeedle() {
    const k = S3.make(); k.cyl(.012, .004, 1.5, '#e9eef0', { y: .75, r: .2, m: .9 }); k.cyl(.045, .045, .62, '#d9a441', { y: 1.8, r: .3, m: .85 }); for (let i = 0; i < 9; i++) k.ring(.05, .012, '#f3cd74', { y: 1.52 + i * .07, rx: Math.PI / 2, r: .25, m: .9, n: 14, k: 6 }); k.ball(.07, '#d9a441', { y: 2.14, r: .3, m: .85 });
    const g = new T.Group(), m = S3.mesh(k.done()); g.add(m); g.visible = false; g.scale.setScalar(1.15); st.scene.add(g); needle = { g, on: false, at: null, q: new T.Quaternion() };
  }
  const UP = new T.Vector3(0, 1, 0), tmp = new T.Vector3(), tq = new T.Quaternion();
  // 혈 하나가 화면의 어느 인형에서 보이나 · 그 자리와 결(세상 좌표). 두 인형 모두 바깥쪽 팔다리(셈의 x < 0)를 쓴다
  function place3(p, n, fig, other) { const f = figs[fig === undefined ? (n[2] > (p[1] < .6 ? -.4 : -.12) ? 0 : 1) : fig], q = other ? 1 : -1; f.g.updateMatrixWorld(); return { p: f.g.localToWorld(new T.Vector3(p[0] * q, p[1], p[2])), n: new T.Vector3(n[0] * q, n[1], n[2]).applyQuaternion(f.g.quaternion), fig: figs.indexOf(f) }; }
  const pointAt = name => { const b = BODY.point(name); return place3(b.p, b.n); };
  // 유주에서 id 다음 경락과 만나는 자리
  const meetAt = id => { const m = DATA.MEET[id]; if (typeof m === 'string') return pointAt(m); const p = BODY.stick([m[0], m[1], .55]); return place3(p, BODY.grad(p), 0, true); };

  // ---------- 방 ----------
  function room() {
    // 청자에 새긴 구름무늬
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 512); x.lineWidth = 5; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,1)';
    const cloud = (cx, cy, s, f) => { x.save(); x.translate(cx, cy); x.scale(f * s, s); x.beginPath(); x.moveTo(-60, 18); x.bezierCurveTo(-72, -8, -34, -20, -28, -2); x.bezierCurveTo(-30, -44, 24, -44, 20, -6); x.bezierCurveTo(30, -26, 62, -12, 48, 10); x.bezierCurveTo(74, 8, 92, 22, 112, 16); x.moveTo(-60, 18); x.bezierCurveTo(-40, 32, 40, 28, 48, 10); x.moveTo(-28, -2); x.bezierCurveTo(-24, 10, -8, 8, -10, -4); x.moveTo(20, -6); x.bezierCurveTo(16, 6, 2, 4, 5, -6); x.stroke(); x.restore(); };
    x.fillStyle = '#7f7f7f'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#8f8f8f'; cloud(120, 110, 1, 1); cloud(380, 240, .8, -1); cloud(150, 390, .9, -1); cloud(400, 460, .62, 1); x.fillStyle = '#8f8f8f'; [[300, 90], [60, 250], [262, 330], [470, 110]].forEach(([a, b]) => { for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(a + Math.cos(i * 1.047) * 13, b + Math.sin(i * 1.047) * 13, 8, 5.5, i * 1.047, 0, 7); x.fill(); } });
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(10.5, 7); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const wall = new T.Mesh(new T.PlaneGeometry(76, 50), new T.MeshStandardMaterial({ map: t, color: '#b9d8c9', roughness: .75 })); wall.position.set(0, 9, -6.5); st.scene.add(wall); W.wall = wall;
    // 받침: 흰 접시에 청화 줄
    const k = S3.make(); k.spin([[0, -.42], [1.45, -.42], [1.5, -.34], [1.62, -.26], [1.9, -.14], [1.98, -.05], [1.95, 0], [1.86, .01], [0, .01]], '#f3f6f2', { r: .28, n: 64 }); k.ring(1.88, .016, BLUE, { y: .008, rx: Math.PI / 2, n: 72, k: 6, r: .4 }); k.ring(1.72, .009, BLUE, { y: .012, rx: Math.PI / 2, n: 72, k: 6, r: .4 }); k.ring(1.66, .014, BLUE, { y: -.24, rx: Math.PI / 2, n: 72, k: 6, r: .4 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; k.ball(.05, BLUE, { x: Math.cos(a) * 1.8, z: Math.sin(a) * 1.8, y: .006, sy: .18, r: .4, n: 8 }); }
    const g = k.done(); [-GAP, GAP].forEach(X => { const m = S3.mesh(g, { x: X, y: -.02, z: .1 }); m.scale.set(1, 1, .82); st.scene.add(m); });
  }

  // ---------- 짓기 ----------
  W.build = (canvas, o = {}) => {
    st = W.st = S3.stage(canvas, { fov: 17, back: '#93b9a8', env: .55, exposure: 1.02, hemi: 1.0, sky: '#f4fbff', earth: '#8fa79a', sun: '#fff2dc', sunk: 2.3, keep: o.keep }); lvl = {}; ORDER.forEach(id => { lvl[id] = new Float32Array(N); });
    const s = BODY.skin(o.h || .043); skinG = new T.BufferGeometry(); skinG.setAttribute('position', new T.BufferAttribute(s.pos, 3)); skinG.setAttribute('normal', new T.BufferAttribute(s.nor, 3)); skinG.setAttribute('inf', new T.BufferAttribute(new Float32Array(s.pos.length / 3), 1).setUsage(T.DynamicDrawUsage)); skinG.setIndex(new T.BufferAttribute(s.idx, 1)); near = BODY.near(s.pos);
    const m = porcelain(); ORDER.forEach(ribbon);
    faces = [0, 1, 2].map(k => { const pos = [], nor = [], idx = []; for (const f of BODY.face(k)) { const o = pos.length / 3; f.pts.forEach((p, i) => { const q = f.nor[i], a = f.pts[Math.max(0, i - 1)], b = f.pts[Math.min(f.pts.length - 1, i + 1)], B = new T.Vector3().crossVectors(new T.Vector3(...q), new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])).normalize(), w = f.w * Math.sqrt(Math.sin(Math.PI * (.06 + .88 * f.s[i]))); for (const u of [-1, 1]) { pos.push(p[0] + q[0] * .012 + B.x * w * u * .8, p[1] + q[1] * .012 + B.y * w * u * .8, p[2] + q[2] * .012 + B.z * w * u * .8); nor.push(...q); } if (i) { const c = o + i * 2 - 2; idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } }); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; });
    const ink = new T.MeshStandardMaterial({ color: '#1c3a86', roughness: .3, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    figs = [-GAP, GAP].map((X, i) => { const g = new T.Group(); g.position.x = X; g.rotation.y = i ? Math.PI : 0; const b = new T.Mesh(skinG, m); b.castShadow = b.receiveShadow = true; g.add(b); ORDER.forEach(id => { const r = new T.Mesh(ribs[id].g, ribs[id].m); r.renderOrder = 2; g.add(r); }); const f = new T.Mesh(faces[0], ink); f.renderOrder = 1; g.add(f); st.scene.add(g); return { g, f, X, turn: i ? Math.PI : 0 }; });
    room(); makeNeedle(); sparks = S3.sparks(st.scene, 320); fly = [];
    for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.RingGeometry(.8, 1, 40), new T.MeshBasicMaterial({ color: '#c22a1c', transparent: true, depthTest: false, side: T.DoubleSide })); r.visible = false; r.renderOrder = 7; st.scene.add(r); rings.push(r); }
    st.sun.position.set(-7, 15, 13); st.sun.target.position.set(0, 4, 0); Object.assign(st.sun.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 4, far: 42 }); st.sun.shadow.camera.updateProjectionMatrix(); st.sun.target.updateMatrixWorld();
    lamp = new T.DirectionalLight('#cfe2ff', .55); lamp.position.set(9, 5, 7); st.scene.add(lamp, lamp.target); lamp.target.position.set(0, 4, 0);
    W.day(3); return W;
  };

  // ---------- 카메라: 두 인형이 화면의 정한 네모 안에 꼭 들어오게 ----------
  W.fit = r => {
    st.size(); const w = st.w, h = st.h, bx = GAP * 2 + 5.1, by = 8.62, tan = Math.tan(st.cam.fov * Math.PI / 360), k = Math.min((r.r - r.l) / bx, (r.b - r.t) / by), dist = h / 2 / k / tan + 1.1, up = .055;      // k = 셈 1 의 화면 길이(px)
    const cx = -((r.l + r.r) / 2 - w / 2) / k, cy = 4.0 + ((r.t + r.b) / 2 - h / 2) / k, at = new T.Vector3(cx, cy, 0), pos = new T.Vector3(cx, cy + dist * up, dist * Math.sqrt(1 - up * up)); W.k = k; st.look({ pos, at }); st.cam.near = 5; st.cam.far = dist + 40; st.cam.updateProjectionMatrix(); project = null;
  };
  let project = null;
  // 줄 위의 자리들이 화면의 어디인가(짚은 곳에서 가까운 경락을 찾는 데 쓴다)
  function shown() {
    if (project) return project; const out = [], q = new T.Vector3(), nn = new T.Vector3(); figs.forEach((f, fi) => { f.g.updateMatrixWorld(); ORDER.forEach(id => { const l = BODY.lines[id]; for (const side of [1, -1]) for (let i = 0; i < l.pts.length; i += 3) { nn.set(l.nor[i][0] * side, l.nor[i][1], l.nor[i][2]).applyQuaternion(f.g.quaternion); if (nn.z < .04) continue; f.g.localToWorld(q.set(l.pts[i][0] * side, l.pts[i][1], l.pts[i][2])); const p = st.px(q.x, q.y, q.z); out.push({ id, s: l.s[i], x: p.x, y: p.y, fi }); } }); }); return project = out;
  }
  W.pick = (x, y, far) => { let b = null, bd = far; for (const p of shown()) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } } return b && Object.assign({ d: bd }, b); };
  W.px = v => st.px(v.x, v.y, v.z);
  // 이름표를 달 자리: 손끝 · 발끝
  W.tip = id => { const l = BODY.lines[id], i = M[id].hand ? (M[id].yin ? l.pts.length - 1 : 0) : (M[id].yin ? 0 : l.pts.length - 1), fig = { bl: 1, li: 1, sj: 1, si: 1 }[id] || 0; figs.forEach(f => { f.g.rotation.y = f.turn; }); return W.px(place3(l.pts[i], l.nor[i], fig, ['sp', 'lv', 'ki'].includes(id)).p); };
  // 발 이름표가 놓이는 접시 앞자락 · 두 인형 사이
  W.foot = (fig, x) => st.px(figs[fig].X + x, -.36, 1.75); W.mid = () => st.px(0, 6, 0);
  W.spot = n => { const a = pointAt(n); return Object.assign(W.px(a.p), { fig: a.fig }); };
  W.meet = id => { const a = meetAt(id); return Object.assign(W.px(a.p), { v: a.p, fig: a.fig }); };
  W.end = (id, last) => { const l = BODY.lines[id], i = last ? l.pts.length - 1 : 0, a = place3(l.pts[i], l.nor[i]); return Object.assign(W.px(a.p), { v: a.p, fig: a.fig }); };

  // ---------- 때마다 ----------
  let infT = 0;
  W.show = (S, dt, jump) => {      // 규칙의 붉은 기운을 화면의 것으로 부드럽게 옮긴다
    for (const id of ORDER) { const a = lvl[id], b = S ? S.inf[id] : null, u = ribs[id].u.uLv.value; for (let i = 0; i < N; i++) { const t = b ? b[i] : 0; a[i] = jump ? t : a[i] + (t - a[i]) * Math.min(1, dt * (t > a[i] ? 9 : 3.2)); u[i] = a[i]; } }
    infT -= dt; if (infT > 0 && !jump) return; infT = .13; const at = skinG.attributes.inf, A = at.array, { who, where, pow } = near; for (let i = 0, n = A.length; i < n; i++) { let v = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const pw = pow[k]; if (pw < .02) break; const x = where[k] * (N - 1), j = x | 0, l = lvl[ORDER[who[k]]], q = l[j] + ((l[j + 1] || l[j]) - l[j]) * (x - j); v += pw * q * (1 - v); } A[i] = v; } at.needsUpdate = true;
  };
  W.mark = o => { for (const id of ORDER) { const u = ribs[id].u; u.uSel.value = o.sel === id ? 1 : 0; u.uHot.value = o.hot === id ? 1 : 0; u.uAim.value = o.aim && o.aim.includes(id) ? 1 : 0; } };
  W.deep = n => { S3.tw(1.2, k => { uni.uDeep.value += (n - uni.uDeep.value) * k; }, { tag: 'deep' }); };
  W.face = k => { if (mood === k) return; mood = k; figs[0].f.geometry = figs[1].f.geometry = faces[k]; };
  W.pale = k => { uni.uPale.value = k; };
  // 하루의 빛: h 는 寅時를 0 으로 한 시진
  const SKY = [['#9ab3b6', 1.7, '#ffd9b8'], ['#a5c2b4', 2.1, '#ffe6c8'], ['#b2d2c0', 2.35, '#fff0d8'], ['#b9d8c6', 2.5, '#fff6e6'], ['#bbdac8', 2.55, '#fffaf0'], ['#b7d5c0', 2.45, '#fff2d9'], ['#b3cdb2', 2.3, '#ffe7bf'], ['#b7b99b', 2.05, '#ffcf96'], ['#93a59c', 1.65, '#ffd2b0'], ['#7c9a9c', 1.4, '#d9e4ff'], ['#6d8d94', 1.3, '#cfdcff'], ['#7a989c', 1.4, '#d6e0ff']].map(a => [new T.Color(a[0]), a[1], new T.Color(a[2])]);
  const dc = new T.Color(), bad = new T.Color('#7d4a3f'); W.ill = 0;
  W.day = h => { const a = SKY[Math.floor(h) % 12], b = SKY[(Math.floor(h) + 1) % 12], k = h % 1; dc.copy(a[0]).lerp(b[0], k).lerp(bad, W.ill * .72); W.wall.material.color.copy(dc).multiplyScalar(1.5); st.scene.background.copy(dc); st.sun.intensity = a[1] + (b[1] - a[1]) * k; st.sun.color.copy(a[2]).lerp(b[2], k); W.css = '#' + dc.getHexString(); };

  // ---------- 일어나는 일 ----------
  const ringAt = (v, color, big = 1) => { const r = rings.find(x => !x.visible) || rings[0]; r.visible = true; r.position.copy(v); r.material.color.set(color); S3.tw(.8, k => { r.scale.setScalar((.1 + .75 * k) * big); r.material.opacity = 1 - k; r.lookAt(st.cam.position); }, { done: () => { r.visible = false; } }); };
  W.ring = (id, last, color) => ringAt(W.end(id, last).v, color || RED);
  // 붉은 알갱이들이 a 의 마디에서 b 의 마디로 건너간다
  W.travel = (a, b, road, done) => {
    const f = (id, i) => { const l = BODY.spot(id, i / (N - 1)); return place3(l.p, l.n).p; }, p = f(a, road.a), q = f(b, road.b), mid = p.clone().lerp(q, .5); mid.z += .8 + p.distanceTo(q) * .22; mid.y += p.distanceTo(q) * .12; ringAt(p, RED, .8);
    if (road.k === 'flow') { const c = meetAt(a).p; if (c.distanceTo(p) > .3 && c.distanceTo(q) > .3) { mid.copy(c).multiplyScalar(2).addScaledVector(p, -.5).addScaledVector(q, -.5); ringAt(c, RED, .9); } }
    const n = JU.calm ? 0 : 9; for (let i = 0; i < n; i++) { const o = { p: new T.Vector3(), q: new T.Vector3() }, off = new T.Vector3((Math.random() - .5) * .5, (Math.random() - .5) * .5, Math.random() * .4); S3.tw(.75, k => { const u = 1 - k; o.p.set(0, 0, 0).addScaledVector(p, u * u).addScaledVector(mid, 2 * u * k).addScaledVector(q, k * k).addScaledVector(off, Math.sin(k * Math.PI)); sparks.burst(o.p.x, o.p.y, o.p.z, { n: 1, colors: ['#e33a22', '#ff7a4a', '#a3160c'], speed: .15, up: .1, size: .04, life: .3, grav: 0 }); }, { delay: i * .045, ease: S3.ease.io }); }
    S3.tw(.01, () => {}, { delay: n ? .8 : .05, done: () => { ringAt(q, RED); sparks.burst(q.x, q.y, q.z, { n: 12, colors: ['#c8321f', '#ff7a4a'], speed: 1.5, up: .8, size: .032, life: .5, grav: 1.5 }); if (done) done(); } });
  };
  W.puff = (id, colors, n = 16) => { const l = BODY.lines[id]; for (let i = 0; i < n; i++) { const k = Math.floor((i + .5) / n * l.pts.length), v = place3(l.pts[k], l.nor[k]); sparks.burst(v.p.x + v.n.x * .05, v.p.y, v.p.z + .05, { n: 2, colors, speed: .5, up: .5, size: .034, life: .6, grav: .8 }); } };
  W.shiver = k => { if (!JU.calm) figs.forEach(f => S3.tw(.55, (e, t) => { f.shake = Math.sin(t * 46) * (1 - t) * .045 * k; }, { tag: 'sh' + f.X, done: () => { f.shake = 0; } })); };
  // 침: hover 머리 위에서 겨눈다(guess 가 있으면 그 혈 앞에서) · drop 꽂히거나 튕긴다
  W.hover = name => { needle.on = true; needle.g.visible = true; needle.state = 'hover'; needle.t = 0; const a = name ? pointAt(name) : null; needle.home = a ? a.p.clone().addScaledVector(a.n, 1.1).add(new T.Vector3(0, .5, .8)) : new T.Vector3(0, 3.7, 1.6); needle.dir = a ? a.n.clone().add(new T.Vector3(0, .5, .5)).normalize() : new T.Vector3(.25, 1, .3).normalize(); S3.tw(.5, k => { needle.g.position.copy(needle.home).add(tmp.set(0, 4 * (1 - k), 0)); needle.g.quaternion.setFromUnitVectors(UP, needle.dir); }, { tag: 'needle' }); };
  W.lift = f => { if (needle.state === 'hover') needle.low = f; };
  W.drop = (name, ok, done) => {
    const a = pointAt(name), from = needle.g.position.clone(), q0 = needle.g.quaternion.clone(), dir = a.n.clone().add(new T.Vector3(0, .25, .35)).normalize(), q1 = new T.Quaternion().setFromUnitVectors(UP, dir), tip = a.p.clone().addScaledVector(dir, ok ? .16 : -.12); needle.on = needle.g.visible = true; needle.state = 'drop';
    S3.tw(.34, k => { needle.g.position.copy(from).lerp(tip, k); needle.g.quaternion.slerpQuaternions(q0, q1, Math.min(1, k * 1.6)); }, { tag: 'needle', ease: S3.ease.in, done: () => {
      if (ok) { sparks.burst(tip.x, tip.y, tip.z, { n: 10, colors: ['#fff3c4', '#d9a441'], speed: 2, up: 1.6, size: .035, life: .4 }); const p0 = needle.g.position.clone(); S3.tw(.7, k => { needle.g.position.set(p0.x + k * 1.2, p0.y + Math.sin(k * 2.4) * 1.5 - k * k * 2.4, p0.z + 1.4 * k); needle.g.rotation.z += .16; }, { tag: 'needle', ease: S3.ease.lin, done: hide }); }
      else { ringAt(a.p, '#ffffff', 1.3); sparks.burst(tip.x, tip.y, tip.z, { n: 22, colors: ['#ffffff', '#cfe0ff', '#e33a22'], speed: 1.6, up: 1.2, size: .05, life: .6, grav: 2 }); needle.state = 'stuck'; S3.tw(1.7, (k, t) => { needle.g.quaternion.copy(q1); needle.g.rotateX(Math.sin(t * 60) * .06 * (1 - t)); if (t > .86) needle.g.position.addScaledVector(dir, .09); }, { tag: 'needle', done: hide }); }
      if (done) done(a);
    } });
  };
  const hide = () => { needle.on = needle.g.visible = false; needle.state = ''; needle.low = 0; };
  W.clear = () => { hide(); sparks.clear(); S3.stop(); rings.forEach(r => { r.visible = false; }); figs.forEach(f => { f.shake = 0; }); uni.uDeep.value = 0; uni.uPale.value = 0; W.ill = 0; W.face(0); W.show(null, 0, true); W.mark({}); };

  let clock = 0; W.still = false;
  W.frame = dt => {
    clock += dt; uni.uT.value = clock; const sway = JU.calm || W.still ? 0 : Math.sin(clock * .42) * .085; figs.forEach(f => { f.g.rotation.y = f.turn + sway; f.g.position.x = f.X + (f.shake || 0); }); if (sway || W.still) project = null;
    if (needle.state === 'hover' && !JU.calm) { needle.g.position.y += Math.sin(clock * 3.1) * .004; }
    sparks.step(dt); st.draw(dt);
  };
  W.sparks = () => sparks; W.figs = () => figs;
  return W;
})();
