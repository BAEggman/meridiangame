/* 진천뢰 해체 — 그림. 글씨판 · 바닥 그림은 캔버스에 그려 천(texture)으로 쓰고, 나머지는 S3.make 로 빚는다. 밖에서 가져온 그림은 없다. */
const PROPS = (() => {
  const T = THREE, SERIF = '"Noto Serif KR","Nanum Myeongjo","AppleMyungjo",serif', SANS = '"Noto Sans KR","Apple SD Gothic Neo",sans-serif', HEAD = '"Black Han Sans","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  const C = { lac: '#3b1613', lac2: '#642620', brass: '#dba84c', brass2: '#a87729', iron: '#4a4950', wood: '#7a4d2b', wood2: '#4d2f1a', ivory: '#f4ead2', ink: '#241a13', indigo: '#1a2646', gold: '#e6c072', red: '#d23c2a', green: '#49d17c' };

  // ---------- 글씨판 ----------
  // 가로 w · 세로 d (세계 단위) 의 천. draw(c, w, d) 는 가운데가 (0,0) 이고 1 이 세계의 한 단위인 자리에서 그린다. 글꼴이 늦게 오면 다시 그린다
  const all = new Set();
  function paint(w, d, draw, res = 230) {
    const cv = document.createElement('canvas'); cv.width = Math.round(w * res); cv.height = Math.round(d * res); const c = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
    const p = { tex, w, d, draw, go() { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(cv.width / w, 0, 0, cv.height / d, cv.width / 2, cv.height / 2); p.draw(c, w, d); tex.needsUpdate = true; }, kill() { all.delete(p); tex.dispose(); } }; all.add(p); p.go(); return p;
  }
  const redraw = () => all.forEach(p => p.go());
  // 위를 보고 누운 판
  function flat(p, o = {}) { const g = new T.PlaneGeometry(p.w, p.d); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, o.glow ? new T.MeshBasicMaterial({ map: p.tex, transparent: true, toneMapped: false }) : new T.MeshStandardMaterial({ map: p.tex, roughness: o.r === undefined ? .75 : o.r, metalness: o.m || 0, transparent: !!o.clear, alphaTest: o.clear ? .02 : 0 })); m.receiveShadow = !o.glow; m.position.set(o.x || 0, o.y || .01, o.z || 0); m.userData.paint = p; return m; }
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  // 한자 한 낱말: 글자마다 밑에 독음. s 는 한자 크기. 가운데가 (x, y). 넘치면 줄인다
  function word(c, han, ko, x, y, s, o = {}) {
    const a = Array.from(han), b = Array.from(ko || ''), gap = s * (o.gap || 1.06), w = gap * a.length, k = o.max && w > o.max ? o.max / w : 1; s *= k; const g = gap * k, y0 = o.bare ? y : y - s * (.04 + (o.k || .47) / 2);
    c.textAlign = 'center'; c.textBaseline = 'middle'; a.forEach((ch, i) => { const cx = x + (i - (a.length - 1) / 2) * g; c.fillStyle = o.color || C.ink; c.font = `900 ${s}px ${SERIF}`; c.fillText(ch, cx, y0); if (!o.bare && b[i]) { c.fillStyle = o.sub || o.color || C.ink; const q = o.k || .47; c.font = `700 ${s * q}px ${SANS}`; c.fillText(b[i], cx, y0 + s * (.56 + q / 2)); } });
  }
  function text(c, s, x, y, size, o = {}) { c.font = `${o.w || 700} ${size}px ${o.f || SANS}`; c.textAlign = o.al || 'center'; c.textBaseline = 'middle'; const ls = String(s).split('\n'), lh = size * 1.18; ls.forEach((l, i) => { const yy = y + (i - (ls.length - 1) / 2) * lh; let k = 1; if (o.max) { const w = c.measureText(l).width; if (w > o.max) k = o.max / w; } if (k < 1) c.font = `${o.w || 700} ${size * k}px ${o.f || SANS}`; if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = o.ew || size * .22; c.lineJoin = 'round'; c.strokeText(l, x, yy); } c.fillStyle = o.color || C.ink; c.fillText(l, x, yy); if (k < 1) c.font = `${o.w || 700} ${size}px ${o.f || SANS}`; }); }
  // 씨앗이 정해진 잡티(나뭇결 · 쇠 얼룩). 다시 그려도 같은 자리에 온다
  const dice = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function grain(c, w, d, base, dark, light, o = {}) {
    const R = dice(o.seed || 11); c.fillStyle = base; c.fillRect(-w / 2, -d / 2, w, d); const n = o.n || 60, up = o.up;
    for (let i = 0; i < n; i++) { const t = R(), along = up ? d : w, across = up ? w : d, p = (R() - .5) * across, a = (R() - .5) * .06, len = along * (.3 + R() * .7), s = (R() - .5) * (along - len); c.strokeStyle = t < .6 ? dark : light; c.globalAlpha = .1 + R() * .22; c.lineWidth = .006 + R() * .022; c.beginPath(); if (up) { c.moveTo(p, s - len / 2); c.quadraticCurveTo(p + a, s, p + a * .5, s + len / 2); } else { c.moveTo(s - len / 2, p); c.quadraticCurveTo(s, p + a, s + len / 2, p + a * .5); } c.stroke(); } c.globalAlpha = 1;
  }
  function speck(c, w, d, col, n, seed, big = .03) { const R = dice(seed); c.fillStyle = col; for (let i = 0; i < n; i++) { c.globalAlpha = .04 + R() * .1; c.beginPath(); c.arc((R() - .5) * w, (R() - .5) * d, big * (.3 + R()), 0, 7); c.fill(); } c.globalAlpha = 1; }

  // ---------- ① 실 판: 네 귀퉁이에 얼굴 · 손 · 발 · 가슴 ----------
  // 판 위의 자리(가로 x · 세로 z). 가슴 → 손 → 얼굴 → 발 → 가슴 으로 돌면 유주 한 바퀴다
  const AREA = [[1.03, -.99], [-1.03, -.99], [-1.03, .33], [1.03, .33]], AN = ['손', '얼굴', '발', '가슴'], MW = 1.94, MD = 1.26;
  const AT = [[-.4, -.27], [-.17, .32], [-.74, -.24], [.44, .2], [.7, -.03], [-.2, -.08], [.72, .02], [.02, -.27], [.32, -.3], [.6, -.1], [-.44, .19], [-.5, .06], [-.78, .16], [-.04, -.37], [-.1, -.4], [.42, -.25]];
  // 이름표 자리: 꽂는 자리 이름(그 자리에서 얼마나 떨어져 있나)과 실 이름(실의 몇 할 되는 곳). 서로 안 겹치게 셈해서 고른 값이다
  const LAB = [['둘째', 0, -.3], ['코 옆', -.34, .01], ['엄지 안쪽', .04, -.33], ['심장 속', -.01, .23], ['새끼', .06, -.3], ['안쪽 눈구석', .01, -.33], ['새끼', -.32, 0], ['가슴 속', .01, .23], ['넷째', 0, -.3], ['바깥 눈구석', -.01, -.33], ['엄지 털 난 곳', -.02, .23], ['폐 속', .04, .23]], TAGT = [.5, .5, .39, .39, .5, .37, .51, .41, .5, .56, .58, .47];
  const post = i => { const a = i < 12 ? i % 4 : DATA.FAKE[i - 12].area; return [AREA[a][0] + AT[i][0], AREA[a][1] + AT[i][1]]; };
  function pictures(c, w, d) {
    c.fillStyle = C.indigo; c.fillRect(-w / 2, -d / 2, w, d); speck(c, w, d, '#8fb0ff', 260, 5, .02);
    const line = (col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; }, G = C.gold, F = '#2b3a66';
    const union = parts => { for (const [col, e] of [[G, .035], [F, 0]]) { c.strokeStyle = col; c.lineCap = 'round'; for (const [x1, y1, x2, y2, lw] of parts) { c.lineWidth = lw + e; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); } } };
    AREA.forEach(([ax, az], a) => {
      c.save(); c.translate(ax, az); rr(c, -MW / 2, -MD / 2, MW, MD, .16); c.fillStyle = '#131c36'; c.fill(); c.save(); c.clip();
      if (a === 0) { union([[0, .4, .02, .75, .8], [-.26, .5, -.76, .18, .2], [-.24, .3, -.39, -.27, .2], [-.04, .25, -.04, -.37, .21], [.17, .28, .31, -.3, .2], [.34, .42, .67, .02, .18]]); line(G, .012); c.globalAlpha = .6; c.beginPath(); c.moveTo(-.3, .5); c.quadraticCurveTo(0, .38, .3, .5); c.stroke(); c.globalAlpha = 1; }
      if (a === 1) {
        c.fillStyle = F; c.beginPath(); c.moveTo(-.97, -.7); c.lineTo(.62, -.7); c.quadraticCurveTo(.98, -.1, .66, .7); c.lineTo(-.97, .7); c.fill(); line(G, .02); c.beginPath(); c.moveTo(.62, -.7); c.quadraticCurveTo(.98, -.1, .66, .7); c.stroke();
        c.fillStyle = '#e9eefc'; c.beginPath(); c.moveTo(-.2, -.1); c.quadraticCurveTo(.16, -.42, .6, -.13); c.quadraticCurveTo(.2, .1, -.2, -.1); c.fill(); c.stroke(); c.fillStyle = '#3a2a1c'; c.beginPath(); c.arc(.2, -.14, .125, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(.24, -.18, .035, 0, 7); c.fill();
        line(G, .05); c.beginPath(); c.moveTo(-.3, -.36); c.quadraticCurveTo(.16, -.6, .64, -.36); c.stroke(); line(G, .02); c.beginPath(); c.moveTo(-.46, -.4); c.quadraticCurveTo(-.4, 0, -.56, .26); c.stroke(); c.beginPath(); c.arc(-.42, .32, .13, -1.7, 1.6); c.stroke(); c.beginPath(); c.ellipse(-.55, .4, .07, .03, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-.85, .56); c.quadraticCurveTo(-.5, .66, -.2, .54); c.stroke();
      }
      if (a === 2) { union([[.02, .3, .02, .8, 1.16], [-.47, .22, -.56, -.14, .36], [-.12, .1, -.1, -.33, .2], [.13, .12, .16, -.28, .18], [.34, .16, .42, -.18, .17], [.52, .3, .68, .06, .17]]); line(G, .014); rr(c, -.66, -.3, .2, .16, .07); c.stroke(); for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(-.44 + k * .07, .3); c.lineTo(-.44 + k * .1, .1); c.stroke(); } }
      if (a === 3) {
        c.fillStyle = F; c.beginPath(); c.moveTo(-.17, -.7); c.quadraticCurveTo(-.18, -.46, -.5, -.42); c.quadraticCurveTo(-.95, -.38, -.9, .7); c.lineTo(.9, .7); c.quadraticCurveTo(.95, -.38, .5, -.42); c.quadraticCurveTo(.18, -.46, .17, -.7); c.fill(); line(G, .02); c.stroke();
        c.fillStyle = '#41578f'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * .14, -.12); c.quadraticCurveTo(s * .34, -.42, s * .62, -.08); c.quadraticCurveTo(s * .8, .3, s * .66, .5); c.quadraticCurveTo(s * .4, .36, s * .18, .44); c.closePath(); c.fill(); line(G, .014); c.stroke(); } line(G, .03); c.beginPath(); c.moveTo(0, -.7); c.lineTo(0, -.1); c.stroke();
        c.fillStyle = '#b8402f'; c.beginPath(); c.moveTo(.42, .44); c.bezierCurveTo(.05, .2, .2, -.08, .42, .08); c.bezierCurveTo(.62, -.08, .8, .2, .42, .44); c.fill(); line(G, .014); c.stroke();
      }
      c.restore(); line(G, .022); rr(c, -MW / 2, -MD / 2, MW, MD, .16); c.stroke(); text(c, AN[a], -MW / 2 + .09, a === 1 ? -MD / 2 + .13 : MD / 2 - .13, .17, { color: G, w: 900, al: 'left', edge: '#131c36' }); c.restore();
    });
  }

  // ---------- 빚은 것들 ----------
  const M = () => S3.make();
  const GEO = {};
  const geo = (k, f) => GEO[k] || (GEO[k] = f());
  const bits = {
    // 판을 두른 틀: 옻칠한 나무에 놋쇠 못
    frame: (w, d) => geo('frame', () => { const m = M(), t = .24, h = .34; for (const s of [-1, 1]) { m.box(w + t * 2, h, t, C.lac, { z: s * (d / 2 + t / 2), y: h / 2 - .06, to: C.lac2, round: .07, r: .32 }); m.box(t, h, d, C.lac, { x: s * (w / 2 + t / 2), y: h / 2 - .06, to: C.lac2, round: .07, r: .32 }); m.box(w - .1, .03, .035, C.brass, { z: s * (d / 2 + .03), y: .27, m: .6, r: .3, round: .01 }); m.box(.035, .03, d - .1, C.brass, { x: s * (w / 2 + .03), y: .27, m: .6, r: .3, round: .01 }); for (const u of [-1, 1]) m.ball(.09, C.brass, { x: s * (w / 2 + t / 2), z: u * (d / 2 + t / 2), y: .28, sy: .6, m: .6, r: .28 }); } return m.done(); }),
    lid: (w, d) => geo('lid', () => { const m = M(); m.box(w, .2, d, '#2c1210', { y: .1, to: '#4a1d18', round: .06, r: .35 }); for (const x of [-1.3, 0, 1.3]) m.box(.06, .05, d - .5, C.brass2, { x, y: .21, m: .55, r: .35, round: .02 }); m.ring(.42, .05, C.brass, { rx: Math.PI / 2, y: .25, m: .6, r: .3 }); m.ring(.2, .04, C.brass, { rx: Math.PI / 2, y: .25, m: .6, r: .3 }); return m.done(); }),
    lamp: () => geo('lamp', () => M().cyl(.13, .16, .1, C.brass, { m: .6, r: .3 }).done()),
    post: () => geo('post', () => M().cyl(.115, .14, .1, C.brass, { y: .05, m: .6, r: .28 }).ring(.085, .03, '#ffe2a0', { rx: Math.PI / 2, y: .1, m: .6, r: .25 }).cyl(.07, .07, .02, '#120c08', { y: .1 }).done()),
    plug: () => geo('plug', () => M().cyl(.065, .085, .2, C.brass, { y: .2, m: .6, r: .28 }).ball(.075, '#ffe2a0', { y: .32, m: .5, r: .28 }).done()),
    coil: () => geo('coil', () => { const m = M(); m.ring(.17, .035, '#ffffff', { rx: Math.PI / 2, y: .05 }); m.ring(.15, .035, '#ffffff', { rx: Math.PI / 2, y: .1, x: .02 }); return m.done(); }),
    needle: () => geo('needle', () => M().cyl(.012, .004, .7, '#eef2f6', { y: .3, m: .8, r: .2, n: 8 }).cyl(.05, .05, .34, C.brass, { y: .78, m: .6, r: .3, n: 12 }).ring(.05, .014, '#fff0c0', { rx: Math.PI / 2, y: .66, m: .6 }).ring(.05, .014, '#fff0c0', { rx: Math.PI / 2, y: .9, m: .6 }).ball(.06, C.red, { y: .98, r: .4 }).done()),
    hole: () => geo('hole', () => M().cyl(.2, .25, .1, C.brass, { y: .05, m: .6, r: .3 }).ring(.17, .035, '#ffe2a0', { rx: Math.PI / 2, y: .1, m: .6, r: .25 }).cyl(.13, .13, .02, '#0d0906', { y: .1 }).done()),
    lampRim: () => geo('lampRim', () => M().spin([[.7, 0], [.72, .1], [.66, .2], [.58, .2], [.58, .1]], C.brass, { m: .6, r: .28, n: 40 }).done()),
    tbase: () => geo('tbase', () => M().box(.5, .1, .36, '#1c1512', { y: .05, round: .05, r: .4 }).box(.13, .06, .3, '#050303', { y: .09, round: .02 }).done()),
    toggle: () => geo('toggle', () => M().cyl(.045, .06, .34, '#dfe3e8', { y: .2, m: .75, r: .25 }).ball(.105, C.ivory, { y: .42, r: .3 }).done()),
    master: () => geo('master', () => M().cyl(.075, .09, .85, '#dfe3e8', { y: .45, m: .75, r: .25 }).pill(.17, .32, C.red, { y: .92, rz: Math.PI / 2, r: .3 }).done()),
    mbase: () => geo('mbase', () => M().box(.72, .16, 1.75, '#1c1512', { y: .08, round: .07, r: .4 }).box(.24, .06, 1.35, '#050303', { y: .15, round: .02 }).done()),
    latch: () => geo('latch', () => M().box(1.7, .24, .42, C.red, { y: .2, round: .1, r: .3 }).box(1.9, .1, .54, C.brass, { y: .07, round: .04, m: .6, r: .3 }).done()),
    vent: () => geo('vent', () => M().cyl(.22, .26, .16, C.brass, { y: .08, m: .6, r: .3 }).cyl(.15, .15, .02, '#0b0705', { y: .165 }).done()),
    cap: () => geo('cap', () => M().spin([[.215, 0], [.215, .06], [.15, .15], [.05, .19], [0, .19]], '#d9a044', { m: .6, r: .3, n: 24 }).ball(.05, '#ffe2a0', { y: .2, m: .5, r: .3 }).done()),
    // 무쇠 공: 주물 자국 · 뚜껑쇠 · 고리
    dome: () => geo('dome', () => { const R = dice(31), g = new T.SphereGeometry(1.2, 48, 32), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 9 + y * 5) * Math.sin(z * 8 - y * 6) * .008 + Math.sin(x * 23) * Math.sin(z * 21 + y * 17) * .004; p.setXYZ(i, x * (1 + n), y * (1 + n), z * (1 + n)); } g.computeVertexNormals(); const m = M(); m.add(g, '#3c3b42', { to: '#5a5962', r: .55, m: .45 }); m.ring(1.19, .06, '#2f2e34', { rx: Math.PI / 2, m: .5, r: .5 }); m.cyl(.34, .4, .14, '#2b2a30', { y: 1.17, m: .5, r: .45 }); m.cyl(.16, .16, .16, C.wood, { y: 1.22 }); for (const a of [.4, 2.5, 4.4]) m.ball(.07, '#77757f', { x: Math.cos(a) * .82, z: Math.sin(a) * .82, y: .87, m: .5, r: .4 }); void R; return m.done(); }),
    collar: () => geo('collar', () => M().spin([[1.1, 0], [1.34, 0], [1.34, .12], [1.24, .2], [1.12, .2]], C.brass, { n: 56, m: .6, r: .3 }).done()),
    // 작업대 위의 등잔 · 집게
    oil: () => geo('oil', () => M().spin([[0, 0], [.62, 0], [.66, .06], [.16, .16], [.12, 1.5], [.2, 1.6], [.5, 1.72], [.52, 1.86], [.44, 1.84], [.4, 1.76], [0, 1.72]], C.brass2, { n: 28, m: .55, r: .35 }).cyl(.02, .02, .22, '#efe6cf', { y: 1.92, x: .3, rz: -.5 }).done()),
    pliers: () => geo('pliers', () => { const m = M(); for (const s of [-1, 1]) { m.box(.13, .12, 1.7, C.red, { x: s * .2, z: .75, ry: s * .13, round: .05, r: .5 }); m.box(.12, .1, .7, '#8f949c', { x: s * .06, z: -.45, ry: -s * .06, round: .03, m: .7, r: .3 }); } m.cyl(.14, .14, .16, '#b9bec6', { m: .7, r: .3, y: .02 }); return m.done(); }),
  };
  // 꼰 실의 무늬: 밝은 빛깔 위에 비스듬한 그늘
  let twistTex = null;
  function twist() { if (twistTex) return twistTex; const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 32); c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = 6; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(i * 16 - 8, 36); c.lineTo(i * 16 + 24, -4); c.stroke(); } twistTex = new T.CanvasTexture(cv); twistTex.colorSpace = T.SRGBColorSpace; twistTex.wrapS = twistTex.wrapT = T.RepeatWrapping; twistTex.repeat.set(26, 1); twistTex.anisotropy = 4; return twistTex; }
  const cordMat = {}; const cord = hue => cordMat[hue] || (cordMat[hue] = new T.MeshStandardMaterial({ color: hue, roughness: .5, map: twist() }));
  // 글꼴 미리 부르기: 천에 그리는 글자는 문서에 없어서 스스로 안 온다
  function fonts(then) { if (!document.fonts || !document.fonts.load) return; const han = [...new Set(DATA.READ.map(r => r[0]).join('').replace(/\s/g, ''))].join(''), ko = [...new Set(DATA.READ.map(r => r[1]).join('') + DATA.COND.map(c => (c.big || '') + (c.mean || '')).join('') + DATA.HALF.map(h => h.big).join('') + '둘째넷새끼코옆엄지안쪽눈구석바깥심장속가슴폐털난곳손얼굴발의다음경락짝시작끝각각0123456789?·→')].join(''); Promise.all([document.fonts.load(`900 40px "Noto Serif KR"`, han), document.fonts.load(`700 20px "Noto Sans KR"`, ko), document.fonts.load(`900 20px "Noto Sans KR"`, ko), document.fonts.load(`400 20px "Black Han Sans"`, ko)]).then(() => { redraw(); if (then) then(); }).catch(() => {}); }
  return { C, SERIF, SANS, HEAD, paint, flat, word, text, rr, grain, speck, dice, pictures, post, AREA, LAB, TAGT, bits, cord, redraw, fonts };
})();
