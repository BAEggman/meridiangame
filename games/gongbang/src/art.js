/* 운기 공방 — 그림(ART). 판 · 부품 · 구슬 · 팔을 모두 캔버스에 그린다. 길이의 단위는 D(이웃 칸 사이의 px). 빛깔은 단청에서 가져왔다. */
const ART = (() => {
  const TAU = Math.PI * 2, SER = '"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",AppleMyungjo,Batang,serif', SAN = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif';
  // 오행의 빛깔: [밝은 곳, 몸, 어두운 곳, 글자]
  const EC = [['#a9f0c4', '#2f9e6a', '#0f4a35', '#fff'], ['#ffc0a8', '#d8452f', '#6d1512', '#fff'], ['#fff0b0', '#e0a92c', '#7a4c08', '#2d1a02'], ['#ffffff', '#dfe3e6', '#8b949c', '#22282e'], ['#9db7e8', '#2b3f78', '#0a1230', '#fff']];
  const TONE = { well: '#8fa3a6', goal: '#7fe0c0', bond: '#d9b25c', bond3: '#d9b25c', sheng: '#6fd08c', zhuan: '#6fb4ee', he: '#f08a6a', dui: '#c79af0', ping: '#f0e6c8' };
  const hex = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + r * Math.cos(i * Math.PI / 3), y + r * Math.sin(i * Math.PI / 3)); c.closePath(); };
  const txt = (c, s, x, y, n, col, w = 900, f = SER) => { c.font = `${w} ${n}px ${f}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  const face = k => { const n = +k.slice(1).replace(/\D/g, ''); return k[0] === 's' ? [QI.STEM[n], QI.STEMK[n]] : k[0] === 'b' ? [QI.BR[n], QI.BRK[n]] : k[0] === 'u' ? [QI.EL[n], { t: '태과', s: '불급', p: '평기' }[k[2]]] : [QI.LIU[n][0], QI.LIU[n][2] + ' ' + QI.LIU[n][3][1]]; };

  function bead(c, k, x, y, D, o = {}) {
    const R = D * .405, [h, ko] = face(k), dry = k[0] === 's' || k[0] === 'b'; c.save(); c.globalAlpha *= o.a === undefined ? 1 : o.a;
    c.shadowColor = '#000a'; c.shadowBlur = D * .1; c.shadowOffsetY = D * .05;
    if (dry) {                                                          // 干支는 상아 패: 天干은 둥근 네모, 地支는 여섯모
      const g = c.createLinearGradient(x, y - R, x, y + R); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#d9c7a4'); c.fillStyle = g;
      if (k[0] === 's') { c.beginPath(); c.roundRect(x - R * .84, y - R * .84, R * 1.68, R * 1.68, R * .35); } else hex(c, x, y, R * 1.04); c.fill();
      c.shadowColor = 'transparent'; c.lineWidth = D * .035; c.strokeStyle = EC[QI.el(k)][1]; c.stroke();
      txt(c, h, x, y - D * .06, D * .4, '#2a1c10'); txt(c, ko, x, y + D * .235, D * .17, '#5b4630', 700, SAN);
    } else {
      const E = EC[QI.el(k)], g = c.createRadialGradient(x - R * .35, y - R * .45, R * .05, x, y, R); g.addColorStop(0, E[0]); g.addColorStop(.45, E[1]); g.addColorStop(1, E[2]);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.shadowColor = 'transparent';
      if (k[0] === 'q') { c.lineWidth = D * .03; c.strokeStyle = '#ffffff90'; c.beginPath(); c.arc(x, y, R * .9, 0, TAU); c.stroke(); }
      if (k === 'q1') { c.lineWidth = D * .03; c.strokeStyle = '#ffe08a'; c.beginPath(); c.arc(x, y, R * .9, 0, TAU); c.stroke(); }      // 君火는 금테
      if (k[2] === 't' || k[2] === 'p') { c.lineWidth = D * .045; c.strokeStyle = k[2] === 't' ? '#ffffffd0' : '#8ff0d0'; c.beginPath(); c.arc(x, y, R * 1.02, 0, TAU); c.stroke(); }      // 太過는 테가 있고 不及은 없다
      c.fillStyle = '#ffffff55'; c.beginPath(); c.ellipse(x - R * .28, y - R * .62, R * .34, R * .14, -.4, 0, TAU); c.fill();
      if (k[0] === 'q') txt(c, h, x, y - D * .06, D * .27, E[3]); else txt(c, h, x, y - D * .06, D * .39, E[3]);
      txt(c, ko, x, y + D * .2, D * (k[0] === 'q' ? .15 : .17), E[3], 700, SAN);
    }
    c.restore();
  }
  const rod = (c, x, y, u, v, D) => { c.save(); c.lineCap = 'round'; c.lineWidth = D * .24; c.strokeStyle = '#5a3c10'; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); c.lineWidth = D * .15; c.strokeStyle = '#eac56a'; c.stroke(); c.restore(); };

  // 바닥에 박힌 판. pts 는 칸들의 자리(px)
  function plate(c, t, pts, D, o = {}) {
    const col = TONE[t] || '#fff', R = D * .53; c.save(); c.globalAlpha *= o.a === undefined ? 1 : o.a;
    c.lineJoin = 'round';
    const shape = r => { for (const [x, y] of pts) { hex(c, x, y, r); c.fill(); } for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < D * 1.1) { c.lineWidth = r * 1.05; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(...pts[i]); c.lineTo(...pts[j]); c.stroke(); } };
    c.fillStyle = o.bad ? '#e0483a' : col; shape(R); c.fillStyle = t === 'goal' ? '#12463f' : t === 'well' ? '#232c33' : '#2a1f1b'; shape(R - D * .045);
    for (const [x, y] of pts) { c.lineWidth = D * .02; c.strokeStyle = col + '70'; c.beginPath(); c.arc(x, y, D * .4, 0, TAU); c.stroke(); }
    const mid = i => pts[i], H = GB.PART[t].h, role = GB.PART[t].role;
    if (t === 'bond' || t === 'bond3') for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; c.globalAlpha *= .8; c.lineCap = 'round'; c.setLineDash([D * .1, D * .13]); c.lineWidth = D * .07; c.strokeStyle = col; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]); c.globalAlpha /= .8; txt(c, H, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, D * .26, '#fff2c8'); }
    else if (t === 'sheng' || t === 'zhuan') {
      const [x, y] = mid(0), n = t === 'sheng' ? 5 : 6;                  // 生은 다섯 빛, 轉은 여섯 점이 둘러선다
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * TAU / n; c.fillStyle = t === 'sheng' ? EC[i][1] : EC[QI.LIU[i][4]][1]; c.beginPath(); c.arc(x + Math.cos(a) * D * .33, y + Math.sin(a) * D * .33, D * .058, 0, TAU); c.fill(); }
      txt(c, H, x, y, D * .34, col);
    } else if (role) role.forEach((s, i) => { const main = t === 'ping' ? i === 0 : t === 'he' ? i === 2 : i === 0; txt(c, main ? H : s, ...mid(i), D * (main ? .4 : .28), main ? col : '#f5ead0c0'); });
    c.restore();
  }
  // 팔. a 는 각도(60°가 1), len 은 길이(칸)
  function arm(c, t, x, y, a, len, D, o = {}) {
    const P = GB.PART[t], n = P.grip.length; c.save(); c.globalAlpha *= o.a === undefined ? 1 : o.a; c.translate(x, y);
    for (const g of P.grip) {
      c.save(); c.rotate((a + g) * Math.PI / 3); const L = len * D;
      c.shadowColor = '#0008'; c.shadowBlur = D * .08; c.shadowOffsetY = D * .04;
      c.fillStyle = '#2a1510'; c.fillRect(-D * .085, -L + D * .43, D * .17, L - D * .43); c.shadowColor = 'transparent';
      c.fillStyle = P.ext ? '#2f86a8' : '#c23c2c'; c.fillRect(-D * .06, -L + D * .43, D * .12, L - D * .43);
      if (P.ext) { c.fillStyle = '#e9d9a8'; c.fillRect(-D * .03, -L + D * .43, D * .06, L - D * .43); }
      c.fillStyle = '#f1e4bd'; for (let i = 1; i <= len * 2; i++) { const yy = -D * .25 - (i - .5) * (L - D * .6) / (len * 2); c.fillRect(-D * .075, yy, D * .15, D * .03); }
      c.lineCap = 'round'; c.lineWidth = D * .1; c.strokeStyle = '#2a1510'; const open = o.hold && o.hold[g] ? .3 : .62;
      const claw = () => { c.beginPath(); c.arc(0, -L, D * .45, Math.PI / 2 - 2.1 + open, Math.PI / 2 + 2.1 - open); c.stroke(); }; claw(); c.lineWidth = D * .055; c.strokeStyle = o.hold && o.hold[g] ? '#ffd873' : '#5fc7a0'; claw();
      c.restore();
    }
    // 기둥: 단청 꽃
    const pet = ['#d8452f', '#2f9e6a', '#e0a92c', '#2f6fb0', '#e8dfcf', '#8a4fa8']; c.shadowColor = '#0009'; c.shadowBlur = D * .1; c.fillStyle = '#1d2f2b'; c.beginPath(); c.arc(0, 0, D * .33, 0, TAU); c.fill(); c.shadowColor = 'transparent';
    for (let i = 0; i < 6; i++) { const w = (i + (o.turn ? a : 0)) * Math.PI / 3; c.fillStyle = pet[i]; c.beginPath(); c.arc(Math.sin(w) * D * .19, -Math.cos(w) * D * .19, D * .105, 0, TAU); c.fill(); }
    c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(0, 0, D * .145, 0, TAU); c.fill(); if (o.no) txt(c, o.no, 0, D * .01, D * .2, '#3a1a10', 900, SAN);
    c.restore();
  }
  // 하늘을 새긴 돌판: 둥근 금 셋 · 스물여덟 줄 · 별자리
  function sky(c, w, h, D, at) {
    const g = c.createRadialGradient(w / 2, h * .45, D, w / 2, h / 2, Math.max(w, h) * .7); g.addColorStop(0, '#1d4550'); g.addColorStop(.55, '#123039'); g.addColorStop(1, '#0a1c25'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const [cx, cy] = at(0, 0); c.save(); c.strokeStyle = '#f0dc9a'; c.lineWidth = Math.max(1, D * .02);
    c.globalAlpha = .13; for (const r of [1.6, 3.4, 5.6, 5.8, 8]) { c.beginPath(); c.arc(cx, cy, r * D, 0, TAU); c.stroke(); }
    for (let i = 0; i < 28; i++) { const a = i * TAU / 28 + Math.sin(i * 7) * .05; c.beginPath(); c.moveTo(cx + Math.cos(a) * 1.6 * D, cy + Math.sin(a) * 1.6 * D); c.lineTo(cx + Math.cos(a) * 8 * D, cy + Math.sin(a) * 8 * D); c.globalAlpha = .07; c.stroke(); }
    let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 17; i++) { let x = R() * w, y = R() * h, n = 3 + Math.floor(R() * 4), a = R() * TAU; c.globalAlpha = .3; for (let j = 0; j < n; j++) { c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(x, y, D * (.03 + R() * .03), 0, TAU); c.fill(); if (j < n - 1) { a += (R() - .5) * 1.8; const u = x + Math.cos(a) * D * .8, v = y + Math.sin(a) * D * .8; c.globalAlpha = .14; c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); c.globalAlpha = .3; x = u; y = v; } } }
    c.globalAlpha = 1; for (const [q, r] of HX.all) { const [x, y] = at(q, r); c.lineWidth = Math.max(1, D * .018); c.strokeStyle = '#bfe8dc26'; hex(c, x, y, D * .52); c.stroke(); c.fillStyle = '#bfe8dc4d'; c.beginPath(); c.arc(x, y, D * .035, 0, TAU); c.fill(); }
    c.restore();
  }
  // 제단의 이름표와 아직 가린 구슬
  function wish(c, k, name, x, y, D, a) { if (k) bead(c, k, x, y, D, { a }); else { c.save(); c.globalAlpha *= a + .25; txt(c, '?', x, y - D * .02, D * .42, '#7fe0c0', 900, SAN); c.restore(); } }
  // 작은 그림: 'well:u2t' · 'he' · 'arm' …
  function icon(cv, what) {
    const d = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth || 40, h = cv.clientHeight || 40; cv.width = w * d; cv.height = h * d; const c = cv.getContext('2d'); c.scale(d, d);
    const [t, k] = what.split(':'); if (t === 'well') { const D = Math.min(w, h) * 1.16; return k ? bead(c, k, w / 2, h / 2, D) : null; }
    const G = window.GBUI && GBUI.G, cs = t === 'goal' ? G.L.goal.cells : GB.PART[t].cells;
    if (GB.PART[t].grip) { const n = GB.PART[t].grip.length, D = n === 1 ? h * .52 : h * .4; return arm(c, t, w / 2, n === 1 ? h * .74 : h / 2, n === 3 ? 0 : n === 2 ? 1.5 : 0, 1, D * (n === 1 ? .95 : .86)); }
    const ps = cs.map(([q, r]) => HX.xy(q, r)), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs) + 1.16, bh = Math.max(...ys) - Math.min(...ys) + 1.06, D = Math.min(w / bw, h / bh);
    const at = p => [w / 2 + (p[0] - (Math.max(...xs) + Math.min(...xs)) / 2) * D, h / 2 + (p[1] - (Math.max(...ys) + Math.min(...ys)) / 2) * D]; plate(c, t, ps.map(at), D);
  }
  // 적는 말의 그림
  const cmd = k => {
    const s = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${p}</g></svg>`;
    return { g: s('<path d="M6 5v6a6 6 0 0 0 12 0V5"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/>'), d: s('<path d="M5 9a7 5 0 0 1 14 0"/><circle cx="12" cy="17" r="2.8" fill="currentColor"/>'),
      '<': s('<path d="M19 17a8 8 0 1 0-14-6"/><path d="M4 5v6h6"/>'), '>': s('<path d="M5 17a8 8 0 1 1 14-6"/><path d="M20 5v6h-6"/>'),
      '(': s('<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 4a8 8 0 0 0-8 8"/><path d="M1.5 9.5L4 12.5l3-2.5"/>'), ')': s('<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 4a8 8 0 0 1 8 8"/><path d="M22.5 9.5L20 12.5l-3-2.5"/>'),
      '+': s('<path d="M4 12h15"/><path d="M14 7l5 5-5 5"/><path d="M4 7v10"/>'), '-': s('<path d="M20 12H5"/><path d="M10 7l-5 5 5 5"/><path d="M20 7v10"/>'), '.': s('<circle cx="12" cy="12" r="1.2" fill="currentColor"/>') }[k];
  };
  return { bead, rod, plate, arm, sky, wish, icon, cmd, hex, txt, face, EC, TONE, SAN, SER };
})();
