/* 입체 화면 틀(S3) — three.js(kit/three/three.min.js · MIT) 위에 얹은 얇은 층. 입체로 그리는 게임(콩팥 · 캘빈 주방)이 함께 쓴다.
     S3.stage(canvas, 옵션)   그리는 장치 · 빛 · 그림자 · 카메라를 한 벌로 만든다
     S3.make()                상자 · 공 · 원통 같은 부품에 색을 입혀 붙이고 .done() 으로 하나의 모양(geometry)으로 합친다
     S3.mat                   그렇게 만든 모양을 칠하는 재질 하나. 거칠기 · 쇠 · 스스로 빛남이 꼭짓점마다 들어 있어서 재질을 나누지 않아도 된다
     S3.swarm(모양, 몇 개)    같은 모양을 한꺼번에 많이 그린다(떠내려오는 짐처럼)
     S3.sign(글)              글을 그린 천(texture)
     S3.fit(...)              정해 둔 땅이 화면에 꼭 맞게 카메라를 놓는다
     S3.shots(한 벌, 물건들)  단추에 쓸 작은 그림을 뽑는다
     S3.tw(초, 함수)          때맞춰 움직이기
   그림은 모두 코드로 빚는다. 밖에서 가져온 모델은 없다. */
(function (root) {
  'use strict';
  const T = root.THREE, S3 = root.S3 = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  S3.clamp = clamp; S3.lerp = lerp;
  // 움직임의 결
  const E = S3.ease = {
    lin: k => k, out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    back: k => 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2),
    bounce: k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; },
    pop: k => k < .5 ? 1 + Math.sin(k * 2 * Math.PI) * .22 : 1 + Math.sin(k * 2 * Math.PI) * .08,
  };

  // ---------- 재질 ----------
  // rme = (거칠기, 쇠, 스스로 빛남). 꼭짓점 색과 함께 모양에 들어 있다
  function patch(m) {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rme;\nvarying vec3 vRme;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRme = rme;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRme;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = vRme.x; metalnessFactor = vRme.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vRme.z;');
    };
    m.customProgramCacheKey = () => 'rme';
    return m;
  }
  S3.matte = o => patch(new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 0 }, o || {})));
  S3.mat = null;                                            // stage() 가 만든다

  // ---------- 모양 빚기 ----------
  const col = new T.Color(), mtx = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  S3.make = () => {
    const parts = [];
    const M = {
      // 부품 하나. o: x y z 자리 · rx ry rz 돌림 · s 또는 sx sy sz 크기 · r 거칠기 · m 쇠 · e 빛남 · to 위쪽 색(아래 → 위로 물든다)
      add(geo, color, o = {}) {
        let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); if (g.getAttribute('uv1')) g.deleteAttribute('uv1');
        eu.set(o.rx || 0, o.ry || 0, o.rz || 0); qt.setFromEuler(eu);
        mtx.compose(v3.set(o.x || 0, o.y || 0, o.z || 0), qt, new T.Vector3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1));
        if (o.to !== undefined) g.computeBoundingBox();
        const bb = g.boundingBox && { a: g.boundingBox.min.y, b: g.boundingBox.max.y };
        const n = g.attributes.position.count, c = new Float32Array(n * 3), q = new Float32Array(n * 3);
        col.set(color); const c2 = o.to !== undefined ? new T.Color(o.to) : null, base = col.clone();
        for (let i = 0; i < n; i++) {
          if (c2) { col.copy(base).lerp(c2, clamp((g.attributes.position.getY(i) - bb.a) / (bb.b - bb.a || 1), 0, 1)); }
          c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
          q[i * 3] = o.r === undefined ? .62 : o.r; q[i * 3 + 1] = o.m || 0; q[i * 3 + 2] = o.e || 0;
        }
        g.applyMatrix4(mtx);
        g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('rme', new T.BufferAttribute(q, 3));
        parts.push(g); return M;
      },
      box(w, h, d, color, o = {}) { const r = Math.min(o.round === undefined ? .06 : o.round, w / 2.01, h / 2.01, d / 2.01); return M.add(r > .004 ? new T.RoundedBoxGeometry(w, h, d, o.seg || 2, r) : new T.BoxGeometry(w, h, d), color, o); },
      ball(r, color, o = {}) { return M.add(new T.SphereGeometry(r, o.n || 18, Math.round((o.n || 18) * .7)), color, o); },
      cyl(r1, r2, h, color, o = {}) { return M.add(new T.CylinderGeometry(r1, r2, h, o.n || 18, 1, !!o.open), color, o); },      // r1 위 · r2 아래
      cone(r, h, color, o = {}) { return M.add(new T.ConeGeometry(r, h, o.n || 16), color, o); },
      ring(r, t, color, o = {}) { return M.add(new T.TorusGeometry(r, t, o.k || 10, o.n || 24, o.arc || Math.PI * 2), color, o); },
      pill(r, h, color, o = {}) { return M.add(new T.CapsuleGeometry(r, h, 6, o.n || 16), color, o); },
      spin(pts, color, o = {}) { return M.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), o.n || 24), color, o); },   // 물레로 돌려 빚기: [반지름, 높이] 들
      slab(pts, d, color, o = {}) {                         // 납작한 판: 옆모습 점들을 두께 d 로
        const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
        return M.add(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: o.bevel !== 0, bevelThickness: o.bevel || .02, bevelSize: o.bevel || .02, bevelSegments: 2, curveSegments: 10 }), color, Object.assign({}, o, { z: (o.z || 0) - d / 2 }));
      },
      gear(r, h, teeth, color, o = {}) {                    // 톱니바퀴(누워 있음)
        const pts = []; for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * Math.PI * 2, k = (i % 4) < 2 ? 1 : .78; pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); }
        return M.slab(pts, h, color, Object.assign({ rx: Math.PI / 2 }, o));
      },
      put(geo, o = {}) {                                    // 이미 빚은 모양을 통째로 붙이기
        const g = geo.clone(); eu.set(o.rx || 0, o.ry || 0, o.rz || 0); qt.setFromEuler(eu);
        g.applyMatrix4(mtx.compose(v3.set(o.x || 0, o.y || 0, o.z || 0), qt, new T.Vector3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1))); parts.push(g); return M;
      },
      done(o = {}) {
        const g = T.mergeGeometries(parts, false); parts.forEach(p => p.dispose());
        if (o.shade) {                                      // 바닥에 가까울수록 조금 어둡게(그늘이 고인 것처럼)
          g.computeBoundingBox(); const p = g.attributes.position, c = g.attributes.color, y0 = g.boundingBox.min.y, h = o.h || .5;
          for (let i = 0; i < p.count; i++) { const k = lerp(1 - o.shade, 1, clamp((p.getY(i) - y0) / h, 0, 1)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
        }
        g.computeBoundingSphere(); return g;
      },
    };
    return M;
  };
  S3.mesh = (geo, o = {}) => { const m = new T.Mesh(geo, o.mat || S3.mat); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; if (o.x !== undefined || o.y !== undefined || o.z !== undefined) m.position.set(o.x || 0, o.y || 0, o.z || 0); return m; };

  // 길을 따라 옆모습을 밀어 만든 모양(물길 벽 · 둑 · 관). line [{x, z, tx, tz}] · prof [[옆, 높이] …] 왼쪽에서 오른쪽으로(그러면 겉이 위를 본다)
  S3.sweep = (line, prof, color, o = {}) => {
    const n = line.length, m = prof.length - 1, P = new Float32Array(n * m * 6), N = new Float32Array(n * m * 6), K = new Float32Array(n * m * 6), Q = new Float32Array(n * m * 6), I = [], cs = Array.isArray(color) ? color : [color];
    for (let j = 0; j < m; j++) {
      const a = prof[j], b = prof[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nu = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; col.set(cs[j % cs.length]);
      for (let i = 0; i < n; i++) {
        const q = line[i], rx = -q.tz, rz = q.tx, v = (j * n + i) * 2; [a, b].forEach((p, k) => { const w = (v + k) * 3; P[w] = q.x + rx * p[0]; P[w + 1] = p[1]; P[w + 2] = q.z + rz * p[0]; N[w] = rx * nu; N[w + 1] = ny; N[w + 2] = rz * nu; K[w] = col.r; K[w + 1] = col.g; K[w + 2] = col.b; Q[w] = o.r === undefined ? .7 : o.r; Q[w + 1] = o.m || 0; Q[w + 2] = o.e || 0; });
        if (i < n - 1) I.push(v, v + 1, v + 3, v, v + 3, v + 2);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.setAttribute('rme', new T.BufferAttribute(Q, 3)); g.setIndex(I); return g;
  };
  // 흐르는 물(또는 피). half 반너비 · y 높이 · o.a 깊은 색 · o.b 옅은 색 · o.c 거품 색 · o.speed 흐르는 빠르기. mesh.userData.t.value 를 흐른 시간으로 올려 준다
  S3.flow = (line, half, y, o = {}) => {
    const n = line.length, k = 6, P = [], F = [], N = [], I = []; let s = 0;
    for (let i = 0; i < n; i++) { const q = line[i]; if (i) s += Math.hypot(q.x - line[i - 1].x, q.z - line[i - 1].z); for (let j = 0; j <= k; j++) { const u = j / k * 2 - 1; P.push(q.x - q.tz * u * half, y, q.z + q.tx * u * half); N.push(0, 1, 0); F.push(s, u); if (i < n - 1 && j < k) { const a = i * (k + 1) + j; I.push(a, a + 1, a + k + 2, a, a + k + 2, a + k + 1); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('flow', new T.Float32BufferAttribute(F, 2)); g.setIndex(I);
    const m = new T.MeshStandardMaterial({ roughness: o.r === undefined ? .18 : o.r, metalness: 0 }), t = { value: 0 };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uT: t, uV: { value: o.speed || 1 }, uA: { value: new T.Color(o.a || '#1c7fd6') }, uB: { value: new T.Color(o.b || '#4fc1ff') }, uC: { value: new T.Color(o.c || '#ffffff') } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flow;\nvarying vec2 vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vFlow; uniform float uT, uV; uniform vec3 uA, uB, uC;
float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `{ // 가운데가 빠르고 가장자리가 느리다. 그대로 두면 무늬가 끝없이 늘어나므로 여덟 초마다 두 벌을 번갈아 되감는다
float e = abs(vFlow.y), f = fract(uT * .125), g = fract(uT * .125 + .5), w = abs(1. - 2. * f), x = vFlow.x - uT * uV * .86, k = .35 * e * e * uV * 8.;
vec2 p = vec2(x + k * (f - .5), vFlow.y), q = vec2(x + k * (g - .5) + 5.2, vFlow.y);
float a = mix(vn(p * vec2(1.1, 2.1)), vn(q * vec2(1.1, 2.1)), w), b = mix(vn(p * vec2(2.2, 3.9) + 11.3), vn(q * vec2(2.2, 3.9) + 11.3), w), rip = smoothstep(.06, .0, abs(a - b)), fo = smoothstep(.82, .98, e + (b - .5) * .2);
vec3 c = mix(uA, uB, smoothstep(.15, .85, a * .6 + b * .4)); c = mix(c, uC, rip * .3); diffuseColor.rgb = mix(c, uC, fo * .8); }`);
    };
    m.customProgramCacheKey = () => 'flow';
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.userData.t = t; return mesh;
  };

  // 같은 모양 많이. begin() → add(자리, 돌림 y, 크기, 기울기) … → end()
  S3.swarm = (geo, max, o = {}) => {
    const m = new T.InstancedMesh(geo, o.mat || S3.mat, max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv; m.frustumCulled = false; m.count = 0;
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), U = new T.Euler(); let n = 0;
    return {
      mesh: m, begin() { n = 0; },
      add(x, y, z, ry, s, rx, rz, sy) { if (n >= max) return; U.set(rx || 0, ry || 0, rz || 0, 'YXZ'); M4.compose(P.set(x, y, z), Q.setFromEuler(U), S.set(s, sy === undefined ? s : sy, s)); m.setMatrixAt(n++, M4); },
      quat(x, y, z, q, sx, sy) { if (n >= max) return; M4.compose(P.set(x, y, z), q, S.set(sx, sy === undefined ? sx : sy, sx)); m.setMatrixAt(n++, M4); },
      end() { m.count = n; m.instanceMatrix.needsUpdate = true; },
    };
  };

  // ---------- 글 ----------
  // 글을 그린 천. o: font 굵기와 글꼴 · size 글자 크기(px) · color · edge 테두리 색 · ew 테두리 굵기 · bg 바탕 · r 바탕 모서리 · px py 여백
  S3.sign = (text, o = {}) => {
    const c = root.document.createElement('canvas'), x = c.getContext('2d'), size = o.size || 64, font = `${o.weight || 700} ${size}px ${o.font || 'sans-serif'}`, px = o.px === undefined ? size * .3 : o.px, py = o.py === undefined ? size * .2 : o.py;
    const lines = String(text).split('\n'); x.font = font;
    const w = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width)) + px * 2), lh = size * 1.12, h = Math.ceil(lh * lines.length + py * 2);
    c.width = w; c.height = h; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (o.bg) { x.fillStyle = o.bg; x.beginPath(); x.roundRect(0, 0, w, h, o.r === undefined ? h * .3 : o.r); x.fill(); if (o.line) { x.strokeStyle = o.line; x.lineWidth = o.lw || size * .08; x.beginPath(); const e = x.lineWidth / 2; x.roundRect(e, e, w - e * 2, h - e * 2, (o.r === undefined ? h * .3 : o.r) - e); x.stroke(); } }
    lines.forEach((l, i) => { const y = py + lh * (i + .5) + size * .04; if (o.edge) { x.strokeStyle = o.edge; x.lineWidth = o.ew || size * .22; x.strokeText(l, w / 2, y); } x.fillStyle = o.color || '#fff'; x.fillText(l, w / 2, y); });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return { tex: t, w, h, k: w / h };
  };
  // 늘 화면을 보는 글(카메라가 돌지 않는 판에서는 한 번만 맞추면 된다)
  S3.label = (text, h, o = {}) => { const s = S3.sign(text, o), m = new T.Mesh(new T.PlaneGeometry(h * s.k, h), new T.MeshBasicMaterial({ map: s.tex, transparent: true, depthTest: o.depth !== false, depthWrite: false, toneMapped: false })); m.renderOrder = o.order || 5; m.userData.k = s.k; return m; };

  // ---------- 한 벌 ----------
  S3.stage = (canvas, o = {}) => {
    const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = o.exposure || 1;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(o.back || '#20303a');
    const cam = new T.PerspectiveCamera(o.fov || 28, 1, 1, 220);
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = o.env === undefined ? .35 : o.env; pm.dispose();
    const hemi = new T.HemisphereLight(o.sky || '#fff4e0', o.earth || '#8a5a4a', o.hemi === undefined ? 1.1 : o.hemi); scene.add(hemi);
    const sun = new T.DirectionalLight(o.sun || '#fff0d2', o.sunk === undefined ? 2.5 : o.sunk); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; scene.add(sun, sun.target);
    S3.mat = S3.matte();
    const st = { R, scene, cam, sun, hemi, w: 1, h: 1, dpr: 1, q: 0, tilt: o.tilt || 56, shake: 0, base: new T.Vector3(), at: new T.Vector3() };
    st.size = () => {
      const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), d = Math.min(root.devicePixelRatio || 1, [2, 1.5, 1.15, 1][st.q]);
      if (w === st.w && h === st.h && d === st.dpr) return false;
      st.w = w; st.h = h; st.dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); return true;
    };
    // 그림자가 덮을 땅
    st.shade = (x0, x1, z0, z1, dir) => {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.hypot(x1 - x0, z1 - z0) / 2 + 1.5, d = dir || [-.5, 1, .35], L = Math.hypot(d[0], d[1], d[2]);
      sun.target.position.set(cx, 0, cz); sun.position.set(cx + d[0] / L * 40, d[1] / L * 40, cz + d[2] / L * 40);
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 5, far: 80 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.updateMatrixWorld();
    };
    const v = new T.Vector3();
    // 땅 [x0,x1]×[z0,z1](높이 y0~y1)이 화면 가장자리 여백(px)을 뺀 자리에 꼭 들어가게. 돌려주는 값은 카메라 자리
    st.fit = (b, pad = {}, tilt) => {
      const a = (tilt || st.tilt) * Math.PI / 180, dir = new T.Vector3(0, Math.sin(a), Math.cos(a)), at = new T.Vector3((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); let dist = 40;
      const L = (pad.l || 0) / st.w * 2 - 1, Rr = 1 - (pad.r || 0) / st.w * 2, B = (pad.b || 0) / st.h * 2 - 1, Tp = 1 - (pad.t || 0) / st.h * 2;
      const pts = []; for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) for (const y of [b.y0 || 0, b.y1 || 0]) pts.push([x, y, z]);
      for (let i = 0; i < 24; i++) {
        cam.position.copy(at).addScaledVector(dir, dist); cam.lookAt(at); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        let l = 9, r = -9, t = -9, bo = 9;
        for (const p of pts) { v.set(p[0], p[1], p[2]).project(cam); l = Math.min(l, v.x); r = Math.max(r, v.x); t = Math.max(t, v.y); bo = Math.min(bo, v.y); }
        const k = Math.max((r - l) / (Rr - L), (t - bo) / (Tp - B)); dist *= lerp(1, k, .9);
        const hh = Math.tan(cam.fov * Math.PI / 360) * dist; at.x += ((l + r) / 2 - (L + Rr) / 2) * hh * cam.aspect; at.z -= ((t + bo) / 2 - (Tp + B) / 2) * hh / Math.sin(a);
      }
      return { pos: at.clone().addScaledVector(dir, dist), at: at.clone(), dist };
    };
    st.look = f => { st.base.copy(f.pos); st.at.copy(f.at); cam.position.copy(f.pos); cam.lookAt(f.at); cam.updateMatrixWorld(); };
    st.px = (x, y, z) => { v.set(x, y, z).project(cam); return { x: (v.x + 1) / 2 * st.w, y: (1 - v.y) / 2 * st.h }; };      // 화면의 어디에 보이나(CSS px)
    let slow = 0, seen = 0;
    st.draw = dt => {
      if (st.shake > .001) { const s = st.shake; cam.position.set(st.base.x + (Math.random() - .5) * s, st.base.y + (Math.random() - .5) * s, st.base.z + (Math.random() - .5) * s); st.shake *= Math.pow(.0008, dt); } else if (st.shake) { st.shake = 0; cam.position.copy(st.base); }
      R.render(scene, cam);
      if (!o.keep && dt > 0 && dt < .2) { seen++; slow += dt; if (seen >= 90) { if (slow / seen > .027 && st.q < 3) { st.q++; st.size(); if (st.q === 3) sun.shadow.mapSize.set(1024, 1024); } seen = slow = 0; } }      // 느리면 촘촘함을 한 단 낮춘다
    };
    return st;
  };

  // 단추에 쓰는 작은 그림. 물건 하나씩 큰 화면에 한 번 그려 오려 낸 뒤 먹빛 테를 두른다. list [[이름, [[모양, 자리] …], { 보는 쪽 }] …] → { 이름: PNG }
  S3.shots = (st, list, size = 132, ink = '#3b1c14') => {
    const doc = root.document, sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 50), R = st.R, out = {}, n = size * 2, mk = z => { const c = doc.createElement('canvas'); c.width = c.height = z; return [c, c.getContext('2d')]; }, [cv, cx] = mk(size), [dk, dx] = mk(size), was = R.shadowMap.enabled;
    sc.environment = st.scene.environment; sc.environmentIntensity = .4; sc.add(new T.HemisphereLight('#fff4e0', '#8a5a4a', 1.15)); const sun = new T.DirectionalLight('#fff0d2', 2.3); sun.position.set(-2, 4, 3); sc.add(sun);
    R.shadowMap.enabled = false; R.setPixelRatio(1); R.setSize(n, n, false); R.setClearColor(0x000000, 0);
    for (const [id, parts, v] of list) {
      const g = new T.Group(); parts.forEach(([geo, p]) => { if (geo) { const m = new T.Mesh(geo, S3.mat); if (p) m.position.set(...p); g.add(m); } }); sc.add(g);
      const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2; const [vx, vy, vz] = v || [-.5, 2.2, 4.1]; cam.position.set(c.x + r * vx, c.y + r * vy, c.z + r * vz); cam.lookAt(c);
      R.render(sc, cam); cx.clearRect(0, 0, size, size); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, size, size); dx.drawImage(R.domElement, 0, 0, size, size); dx.globalCompositeOperation = 'source-in'; dx.fillStyle = ink; dx.fillRect(0, 0, size, size);
      const w = size * .017; for (let i = 0; i < 14; i++) cx.drawImage(dk, Math.cos(i / 7 * Math.PI) * w, Math.sin(i / 7 * Math.PI) * w); cx.drawImage(R.domElement, 0, 0, size, size); out[id] = cv.toDataURL('image/png'); sc.remove(g);
    }
    R.shadowMap.enabled = was; st.w = 0; st.size(); return out;
  };

  // ---------- 때 ----------
  const tws = []; S3.tws = tws;
  S3.tw = (dur, fn, o = {}) => { const t = { t: -(o.delay || 0), dur: Math.max(.0001, dur), fn, ease: o.ease || E.out, done: o.done, tag: o.tag, dead: false }; if (o.tag !== undefined) for (const x of tws) if (x.tag === o.tag) x.dead = true; tws.push(t); return t; };
  S3.tick = dt => { for (let i = 0; i < tws.length; i++) { const w = tws[i]; if (w.dead) continue; w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t / w.dur); w.fn(w.ease(k), k); if (k >= 1) { w.dead = true; if (w.done) w.done(); } } for (let i = tws.length - 1; i >= 0; i--) if (tws[i].dead) tws.splice(i, 1); };
  S3.stop = () => { tws.length = 0; };

  // ---------- 튀는 알갱이 ----------
  S3.sparks = (scene, max = 260) => {
    const mk = geo => { const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ toneMapped: false }), max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color('#fff')); m.renderOrder = 6; scene.add(m); return { m, p: [] }; };
    const ball = mk(new T.IcosahedronGeometry(1, 1)), chip = mk(new T.BoxGeometry(1.6, .5, 1)), M4 = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), U = new T.Euler(), C = new T.Color();
    return {
      // o: n 몇 알 · color(s) · speed · up 위로 솟는 세기 · size · life · grav · chip 네모 조각
      burst(x, y, z, o = {}) { const g = o.chip ? chip : ball, cs = o.colors || [o.color || '#fff']; for (let i = 0; i < (o.n || 8) && g.p.length < max; i++) { const a = Math.random() * 6.283, v = (o.speed || 2) * (.35 + Math.random() * .65); g.p.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.up === undefined ? 3 : o.up) * (.5 + Math.random() * .7), g: o.grav === undefined ? 9 : o.grav, s: (o.size || .08) * (.6 + Math.random() * .7), t: 0, life: (o.life || .6) * (.7 + Math.random() * .5), c: cs[i % cs.length], r: Math.random() * 6, w: (Math.random() - .5) * 14 }); } },
      step(dt) { for (const g of [ball, chip]) { let n = 0; g.p = g.p.filter(p => (p.t += dt) < p.life); for (const p of g.p) { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const k = 1 - p.t / p.life, s = p.s * (k < .6 ? k / .6 : 1); U.set(p.r, p.r * .7, 0); g.m.setMatrixAt(n, M4.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(U), S.set(s, s, s))); g.m.setColorAt(n++, C.set(p.c)); } g.m.count = n; g.m.instanceMatrix.needsUpdate = true; if (g.m.instanceColor) g.m.instanceColor.needsUpdate = true; } },
      clear() { ball.p = []; chip.p = []; },
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
