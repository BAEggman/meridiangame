/* 쿵덕 사암 — 그림. 일월오봉도(해 · 달 · 다섯 봉우리) 앞에 다섯 장부 풍물패가 제 本穴 깃발 밑에 선다. 가운데는 음이 흐르는 한지 띠, 아래는 장구.
   모두 캔버스에 선으로 그린다. 자리는 설계 크기(가로 1000 × 세로 600 안팎)로 셈하고 L.u 를 곱한다. */
const SCENE = (() => {
  'use strict';
  const C = { ink: '#241a16', paper: '#fbf2dc', paper2: '#eadcba', bu: '#138a52', buL: '#3cc47e', sa: '#a02f94', saL: '#dc6bd0', red: '#c9352a', gold: '#f2b632', wood: '#7c3323', wood2: '#5f2519', skin: '#f3cfa4' };
  const EC = ['#2a68b4', '#d13a2c', '#eeb422', '#f8f3e6', '#30333f'], EI = ['#fff', '#fff', C.ink, C.ink, '#fff'];      // 五色: 木 청 · 火 적 · 土 황 · 金 백 · 水 흑
  const HAN = '"Noto Serif KR", "Nanum Myeongjo", AppleMyungjo, serif', KO = '"Do Hyeon", "Noto Sans KR", "Apple SD Gothic Neo", sans-serif', PI2 = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;

  // ---------- 자리 ----------
  function layout(W, H) {
    const tall = H > W * 1.05, low = !tall && H < 500, u = tall ? Math.min(W / 440, H / 780) : Math.min(W / 1000, H / (low ? 440 : 600)), VW = W / u, VH = H / u, top = low ? Math.max(46, 40 * Math.min(W / 760, H / 470) / u + 7) : 46;
    const lane = tall ? 88 : 104, plate = tall ? 52 : 0, cap = tall ? 62 : low ? 34 : 40, bot = tall ? clamp(VH * .3, 210, 330) : low ? 102 : clamp(VH * .29, 168, 250), scene = VH - top - lane - plate - cap - bot, y = top + scene + plate;
    const gap = Math.min(low ? 176 : 184, (VW - 16) / 5), s = Math.min((scene - (low ? 7 : 14)) / (low ? 236 : 232), gap / (tall ? 88 : 128)), floor = top + scene - (low ? 7 : 14);
    return { W, H, u, VW, VH, tall, low, top, scene, gap, s, floor, plate, lane: { y, h: lane, x: tall ? 76 : 214, beat: tall ? 104 : 140, r: tall ? 23 : 30 }, cap: { y: y + lane, h: cap }, jg: { x: VW / 2, y: y + lane + cap + bot / 2 - (tall ? 6 : 4), r: Math.min(bot * .45, tall ? 92 : 96), w: Math.min(VW / 2 - (tall ? 100 : 110), tall ? 118 : 214) } };
  }

  // ---------- 바탕(크기가 바뀔 때 한 번) ----------
  function round(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function peak(c, cx, by, w, h, a, b) {
    const shape = k => { const W = w * k, H = h * k; c.beginPath(); c.moveTo(cx - W * .62, by); c.bezierCurveTo(cx - W * .5, by - H * .3, cx - W * .44, by - H * .44, cx - W * .3, by - H * .5); c.bezierCurveTo(cx - W * .3, by - H * .74, cx - W * .15, by - H, cx, by - H); c.bezierCurveTo(cx + W * .15, by - H, cx + W * .3, by - H * .74, cx + W * .3, by - H * .5); c.bezierCurveTo(cx + W * .44, by - H * .44, cx + W * .5, by - H * .3, cx + W * .62, by); };
    const g = c.createLinearGradient(0, by - h, 0, by); g.addColorStop(0, a); g.addColorStop(1, b); shape(1); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = '#123a45'; c.stroke(); shape(1); c.save(); c.clip();
    [.88, .74, .58, .4].forEach((k, i) => { shape(k); c.lineWidth = 2.4; c.strokeStyle = i % 2 ? 'rgba(255,255,255,.17)' : 'rgba(10,40,50,.3)'; c.stroke(); });
    c.fillStyle = 'rgba(12,48,48,.42)'; for (let i = 0; i < 26; i++) { const t = i / 26, k = .94 - (i % 3) * .15, side = i % 2 ? 1 : -1; c.beginPath(); c.arc(cx + side * w * k * (.08 + .46 * t), by - h * k * (1 - t) * .95, 3.2, 0, PI2); c.fill(); }
    c.restore();
  }
  function pine(c, x, y, k, flip) {
    c.save(); c.translate(x, y); c.scale(flip * k, k); c.lineCap = 'round'; const limb = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(14, -50, -22, -86, 6, -140); c.moveTo(-4, -72); c.quadraticCurveTo(26, -84, 48, -104); c.moveTo(0, -104); c.quadraticCurveTo(-24, -112, -36, -132); c.stroke(); }; limb(17, C.ink); limb(11, '#b0522f');
    for (const [px, py, r] of [[6, -152, 34], [52, -114, 28], [-42, -140, 25], [30, -134, 22]]) { c.beginPath(); c.ellipse(px, py, r, r * .62, 0, 0, PI2); c.fillStyle = '#1c6b46'; c.fill(); c.lineWidth = 3.4; c.strokeStyle = C.ink; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#58b27b'; for (let a = -2.6; a < -.4; a += .36) { c.beginPath(); c.moveTo(px, py + r * .3); c.lineTo(px + Math.cos(a) * r * .74, py + Math.sin(a) * r * .46); c.stroke(); } }
    c.restore();
  }
  function backdrop(c, L, title) {
    const w = L.VW, by = title ? L.VH : L.top + L.scene + L.plate, hor = title ? L.title.floor - 6 : L.floor - 8, cx = w / 2, sky = c.createLinearGradient(0, 0, 0, hor); sky.addColorStop(0, '#0f4f7d'); sky.addColorStop(.62, '#2b86a3'); sky.addColorStop(1, '#8cc7b4'); c.fillStyle = sky; c.fillRect(0, 0, w, by);
    const H = hor - (title ? 34 : L.top * .5), sp = Math.max(L.gap * .98, w / 6.2), sr = Math.min(H * .15, 40);
    for (const [x, col, y2] of [[cx - sp * 1.52, '#fff8e6', .2], [cx + sp * 1.52, '#d9382b', .2]]) { c.beginPath(); c.arc(x, hor - H * (1 - y2), sr, 0, PI2); c.fillStyle = col; c.fill(); c.lineWidth = 3.4; c.strokeStyle = 'rgba(20,30,40,.55)'; c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.lineCap = 'round'; for (const [x, y, k] of [[.06, .3, 1], [.94, .34, 1], [.36, .08, .8], [.64, .1, .8]]) { const X = w * x, Y = hor - H * (1 - y); c.beginPath(); c.moveTo(X - 46 * k, Y); c.quadraticCurveTo(X - 30 * k, Y - 18 * k, X - 12 * k, Y); c.quadraticCurveTo(X + 4 * k, Y - 22 * k, X + 22 * k, Y); c.quadraticCurveTo(X + 34 * k, Y - 11 * k, X + 48 * k, Y); c.stroke(); }
    const P = [[-2, .56], [2, .56], [-1, .74], [1, .74], [0, .96]]; for (const [i, k] of P) peak(c, cx + i * sp, hor + 4, sp * (i ? 1.12 : 1.3), H * k, i % 2 ? '#1f7f86' : '#2061a3', '#2f9a6c');
    c.lineWidth = 9; c.strokeStyle = '#e9f6f2'; for (const x of [-.5, .5]) { c.beginPath(); c.moveTo(cx + sp * x, hor - H * .38); c.quadraticCurveTo(cx + sp * (x + .05), hor - H * .2, cx + sp * x, hor + 4); c.stroke(); } c.lineWidth = 2; c.strokeStyle = 'rgba(32,97,140,.6)'; for (const x of [-.5, .5]) { c.beginPath(); c.moveTo(cx + sp * x, hor - H * .34); c.quadraticCurveTo(cx + sp * (x + .05), hor - H * .18, cx + sp * x, hor + 4); c.stroke(); }
    c.fillStyle = '#1d5f8e'; c.fillRect(0, hor - 6, w, by - hor + 6); const R = 17; for (let y = hor + 2, k = 0; y < by + R; y += R * .56, k++) for (let x = (k % 2) * R - R; x < w + R; x += R * 2) for (let j = 3; j > 0; j--) { c.beginPath(); c.arc(x, y + R * .4, R * j / 3, Math.PI, PI2); c.fillStyle = j % 2 ? '#2a78a8' : '#dff0ea'; c.fill(); if (j === 3) { c.lineWidth = 1.6; c.strokeStyle = '#123a55'; c.stroke(); } }
    if (!L.tall) { const k = clamp(H / 210, .6, 1.5), px = Math.max(52, cx - sp * 2.62); pine(c, px, hor + 12, k, 1); pine(c, w - px, hor + 12, k, -1); }
    // 멍석
    const mx = cx - L.gap * 2.5 - 14, mw = L.gap * 5 + 28, my = (title ? L.title.floor : L.floor) - 13; c.fillStyle = '#d8a251'; round(c, mx, my, mw, 27, 13); c.fill(); c.lineWidth = 3.4; c.strokeStyle = C.ink; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(110,60,20,.5)'; for (let x = mx + 14; x < mx + mw - 8; x += 12) { c.beginPath(); c.moveTo(x, my + 5); c.lineTo(x + 5, my + 22); c.stroke(); }
    if (title) return;
    // 마루
    const fy = L.cap.y; c.fillStyle = C.wood; c.fillRect(0, fy, w, L.VH - fy); c.fillStyle = C.wood2; c.fillRect(0, fy, w, L.cap.h); c.lineWidth = 2.4; c.strokeStyle = 'rgba(30,8,4,.4)'; for (let y = fy + L.cap.h, i = 0; y < L.VH; y += 34, i++) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (i % 2) * 130 + 60; x < w; x += 260) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); } }
  }

  // ---------- 풍물패 ----------
  // p: { x, y, s, el, han, ko, flag { han, ko, hide }, hop 0~1, spin 상모의 돌림, sick 0 멀쩡 ~ 1 · how 1 허 · -1 실, tag, lit }
  function person(c, p, t) {
    const jump = Math.sin(Math.PI * clamp(p.hop, 0, 1)), land = p.hop > .86 ? (p.hop - .86) / .14 : p.hop < .12 && p.hop > 0 ? 1 - p.hop / .12 : 0, sick = p.sick || 0, wide = 1 + (p.how > 0 ? -.24 : .34) * sick, col = EC[p.el];
    c.save(); c.translate(p.x, p.y); c.scale(p.s, p.s); c.lineJoin = c.lineCap = 'round';
    // 깃발
    const sway = Math.sin(t * 1.7 + p.el) * 3, fy = -206, fh = 62, fw = 82; c.lineWidth = 9; c.strokeStyle = C.ink; c.beginPath(); c.moveTo(-37, 4); c.lineTo(-37, fy - 4); c.stroke(); c.lineWidth = 4.4; c.strokeStyle = '#c9803a'; c.stroke();
    c.fillStyle = 'rgba(20,14,10,.28)'; c.beginPath(); c.ellipse(0, 3, 27 * (1 - jump * .3), 6, 0, 0, PI2); c.fill();
    c.translate(0, -jump * 20); c.scale(wide * (1 + land * .1), 1 - land * .1);
    const line = (w, f) => { c.lineWidth = w + 6; c.strokeStyle = C.ink; f(); c.stroke(); c.lineWidth = w; c.strokeStyle = '#fffaf0'; f(); c.stroke(); };
    const kick = jump * 9; line(13, () => { c.beginPath(); c.moveTo(-10, -34); c.lineTo(-12 - kick, -7); }); line(13, () => { c.beginPath(); c.moveTo(10, -34); c.lineTo(12 + kick, -7); }); c.fillStyle = C.ink; for (const x of [-15 - kick, 15 + kick]) { c.beginPath(); c.ellipse(x, -2, 9, 5, 0, 0, PI2); c.fill(); }
    const up = jump * 1.0 - sick * .25, wag = Math.sin(t * 2.4 + p.el * 1.3) * .06; const arm = d => line(11, () => { c.beginPath(); c.moveTo(d * 19, -72); c.quadraticCurveTo(d * 36, -66 - up * 14, d * (33 + up * 9), -46 - up * 52 + wag * 30); }); arm(-1); arm(1); c.fillStyle = C.skin; c.lineWidth = 2.6; c.strokeStyle = C.ink; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * (33 + up * 9), -46 - up * 52 + wag * 30, 6, 0, PI2); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(-20, -80); c.quadraticCurveTo(0, -86, 20, -80); c.quadraticCurveTo(27, -56, 25, -30); c.quadraticCurveTo(0, -24, -25, -30); c.quadraticCurveTo(-27, -56, -20, -80); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 3.4; c.strokeStyle = C.ink; c.stroke();
    c.save(); c.clip(); c.lineWidth = 7; c.strokeStyle = p.el === 1 ? '#2a68b4' : '#d13a2c'; c.beginPath(); c.moveTo(-24, -40); c.lineTo(26, -40); c.stroke(); c.restore(); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(0, -58, 13.5, 0, PI2); c.fill(); c.lineWidth = 2.4; c.stroke(); c.strokeStyle = C.ink; c.stroke(); c.fillStyle = C.ink; c.font = `900 ${p.han.length > 1 ? 11 : 18}px ${HAN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.han, 0, -57);
    // 얼굴
    c.translate(0, -97); c.rotate((p.how > 0 ? .2 : 0) * sick + Math.sin(t * 2 + p.el) * .03); const pale = p.how > 0 ? '#d9dccf' : '#ee7a56'; c.beginPath(); c.arc(0, 0, 19, 0, PI2); c.fillStyle = C.skin; c.fill(); if (sick) { c.globalAlpha = sick; c.fillStyle = pale; c.fill(); c.globalAlpha = 1; } c.lineWidth = 3.2; c.strokeStyle = C.ink; c.stroke();
    c.lineWidth = 2.6; if (sick > .4) { for (const d of [-1, 1]) { c.beginPath(); if (p.how > 0) { c.moveTo(d * 4, 1); c.lineTo(d * 11, 2); } else { c.moveTo(d * 4, -1); c.lineTo(d * 11, -5); c.moveTo(d * 7.5, 3); c.lineTo(d * 7.6, 3); } c.stroke(); } c.beginPath(); if (p.how > 0) { c.arc(0, 13, 4.5, Math.PI * 1.15, Math.PI * 1.85); } else c.ellipse(0, 10, 5.5, 3.6, 0, 0, PI2); c.stroke(); }
    else { for (const d of [-1, 1]) { c.beginPath(); if (jump > .3) c.arc(d * 7.5, 1, 3.6, Math.PI, PI2); else c.arc(d * 7.5, -1, 1.5, 0, PI2); c.stroke(); } c.beginPath(); c.arc(0, 5, 6, .15 * Math.PI, .85 * Math.PI); c.stroke(); c.fillStyle = 'rgba(225,80,60,.4)'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 13, 6, 3.6, 0, PI2); c.fill(); } }
    // 상모: 벙거지와 도는 띠
    c.beginPath(); c.moveTo(-23, -9); c.quadraticCurveTo(0, -17, 23, -9); c.quadraticCurveTo(15, -12, 13, -20); c.quadraticCurveTo(0, -31, -13, -20); c.quadraticCurveTo(-15, -12, -23, -9); c.closePath(); c.fillStyle = '#2b2430'; c.fill(); c.stroke(); c.fillStyle = C.red; c.beginPath(); c.arc(0, -27, 3.6, 0, PI2); c.fill(); c.stroke();
    const n = 22, spin = p.spin, lift = clamp(jump * 1.4, 0, 1), pt = k => { const a = spin - k * .21, r = mix(4 + k * .9, 30 + k * .5, lift); return [Math.cos(a) * r + (1 - lift) * k * .9, -30 + Math.sin(a) * r * .36 * lift + (1 - lift) * k * k * .075]; }; const tape = (w, col2) => { c.lineWidth = w; c.strokeStyle = col2; c.beginPath(); c.moveTo(0, -29); for (let k = 1; k < n; k++) { const [x, y] = pt(k); c.lineTo(x, y); } c.stroke(); }; tape(7.4, C.ink); tape(3.8, '#fffaf0');
    c.restore(); c.save(); c.translate(p.x, p.y); c.scale(p.s, p.s); c.lineJoin = c.lineCap = 'round';      // 깃발 천은 상모보다 앞
    c.save(); c.translate(0, fy); if (p.lit) { c.shadowColor = 'rgba(255,240,170,.95)'; c.shadowBlur = 26 * p.lit; } c.beginPath(); c.moveTo(-39, 0); c.quadraticCurveTo(0, 4, fw / 2 + 4, 0); c.quadraticCurveTo(fw / 2 + 8 + sway * .4, fh * .5, fw / 2 + 2 + sway, fh); c.quadraticCurveTo(sway, fh + 7, -39, fh - 2); c.closePath(); c.fillStyle = col; c.fill(); c.shadowBlur = 0; c.lineWidth = 3.6; c.strokeStyle = C.ink; c.stroke();
    c.fillStyle = EI[p.el]; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (p.flag.hide) { c.globalAlpha = .55; c.font = `400 30px ${KO}`; c.fillText('· · ·', 2, 30); c.globalAlpha = 1; } else { c.font = `400 27px ${KO}`; c.fillText(p.flag.ko, 2, 23); c.font = `900 17px ${HAN}`; c.fillText(p.flag.han, 2, 47); } c.restore();
    c.restore();
    if (sick > .4 && p.how < 0) { c.save(); c.translate(p.x, p.y); c.scale(p.s, p.s); c.fillStyle = `rgba(255,255,255,${.7 * sick})`; for (const d of [-1, 1]) { const q = (t * 1.6 + (d > 0 ? .5 : 0)) % 1; c.beginPath(); c.arc(d * (30 + q * 16), -112 - q * 20, 4 + q * 6, 0, PI2); c.fill(); } c.restore(); }
    if (p.tag) { const [txt, bg] = p.tag; c.save(); c.translate(p.x, p.y); c.scale(p.s, p.s); c.font = `400 21px ${KO}`; const w = c.measureText(txt).width + 20; c.translate(2, -214); c.fillStyle = bg; round(c, -w / 2, -15, w, 30, 9); c.fill(); c.lineWidth = 3; c.strokeStyle = C.ink; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, 1); c.restore(); }
  }

  // ---------- 음 ----------
  // 글과 꼴이 같은 음은 한 번만 그려 두고 찍는다. look: bu 보 · sa 사 · plain 색 없음 · faint 보내는 음 · blank 가린 음 · me 내 장부 · seal 주인 · gone 지나간 음
  let store = {};
  function chip(look, ko, han, el, r, px) {
    const key = [look, ko, han, el, r, px].join(); if (store[key]) return store[key];
    const big = look === 'me', R = big ? r * 1.36 : look === 'faint' || look === 'gone' ? r * .84 : r, box = Math.ceil(R * 2 + 14), cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(box * px); const c = cv.getContext('2d'); c.scale(px, px); c.translate(box / 2, box / 2); c.lineJoin = 'round';
    const fill = { bu: C.bu, sa: C.sa, plain: '#fffdf4', faint: '#efe4c8', blank: '#e3d2a8', me: EC[el], seal: EC[el], mark: '#fffdf4', gone: '#c9bfae' }[look], ink = { bu: '#fff', sa: '#fff', plain: C.ink, faint: '#85765c', me: EI[el], seal: EI[el], mark: C.ink, gone: '#7d7364' }[look];
    c.beginPath(); if (look === 'blank' && ko === 'q') { const q = R * .82; c.roundRect(-q, -q, q * 2, q * 2, 7); } else if (look === 'sa') { const q = R * .9; c.save(); c.rotate(Math.PI / 4); c.roundRect(-q, -q, q * 2, q * 2, R * .42); c.restore(); } else if (look === 'seal' || look === 'mark') { const q = R * .82; c.roundRect(-q, -q, q * 2, q * 2, 7); } else c.arc(0, 0, R, 0, PI2);
    c.fillStyle = fill; c.fill(); c.lineWidth = look === 'faint' || look === 'gone' ? 1.6 : big ? 5 : 3.6; c.strokeStyle = look === 'faint' || look === 'gone' ? '#b9a884' : C.ink; c.stroke(); if (big) { c.beginPath(); c.arc(0, 0, R - 6, 0, PI2); c.lineWidth = 2; c.strokeStyle = el === 3 ? 'rgba(36,26,22,.35)' : 'rgba(255,255,255,.55)'; c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink || C.ink;
    if (look === 'blank') { c.fillStyle = '#a58d5c'; c.beginPath(); c.arc(0, 0, R * .16, 0, PI2); c.fill(); }
    else if (big || look === 'seal' || look === 'mark') { const k = R / (big ? 41 : 25); if (han) { c.font = `900 ${(han.length > 1 ? 23 : big ? 34 : 24) * k}px ${HAN}`; c.fillText(han, 0, (big ? -8 : -6) * k); c.font = `400 ${(big ? 21 : 16) * k}px ${KO}`; c.fillText(ko, 0, (big ? 21 : 15) * k); } else { c.font = `400 ${32 * k}px ${KO}`; c.fillText(ko, 0, 1); } }
    else { const k = R / 30, n = ko.length; c.font = `400 ${(n > 2 ? 18.5 : n > 1 ? 23.5 : 27) * k}px ${KO}`; c.fillText(ko, 0, (han ? -5.5 : 1) * k); if (han) { c.font = `900 ${(han.length > 2 ? 11.5 : 13.5) * k}px ${HAN}`; c.fillText(han, 0, 14.5 * k); } }
    return (store[key] = { cv, box });
  }
  const put = (c, s, x, y, k = 1) => c.drawImage(s.cv, x - s.box * k / 2, y - s.box * k / 2, s.box * k, s.box * k);

  // 신이 올랐을 때 날리는 꽃잎. 때만으로 자리가 정해진다
  function petals(c, L, t, k) {
    const h = L.floor, R = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
    for (let i = 0; i < 34; i++) { const p = (R(i) + t * (.13 + R(i + 50) * .1)) % 1, x = R(i + 99) * L.VW + Math.sin(t * 1.3 + i) * 26, y = -10 + p * h, a = t * (1 + R(i + 7) * 2) + i, q = 5 + R(i + 31) * 4; c.save(); c.globalAlpha = k * Math.min(1, p * 8, (1 - p) * 8); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, q * 1.5, q * (.45 + .4 * Math.abs(Math.sin(a))), 0, 0, PI2); c.fillStyle = ['#ffb7c5', '#fff1f4', '#ffd75e'][i % 3]; c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(36,26,22,.75)'; c.stroke(); c.restore(); }
  }

  // ---------- 장구 ----------
  // hit: { L, R } 친 뒤로 지난 초
  function janggu(c, L, hit, o) {
    const { x, y, r, w } = L.jg, kL = Math.exp(-hit.L / .09), kR = Math.exp(-hit.R / .07), lx = x - w, rx = x + w, wa = r * .3;
    c.save(); c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(lx, y - r * .86); c.bezierCurveTo(lx + w * .55, y - r * .8, x - w * .3, y - wa, x, y - wa); c.bezierCurveTo(x + w * .3, y - wa, rx - w * .55, y - r * .8, rx, y - r * .86); c.lineTo(rx, y + r * .86); c.bezierCurveTo(rx - w * .55, y + r * .8, x + w * .3, y + wa, x, y + wa); c.bezierCurveTo(x - w * .3, y + wa, lx + w * .55, y + r * .8, lx, y + r * .86); c.closePath();
    const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#d24a35'); g.addColorStop(.55, '#a92a20'); g.addColorStop(1, '#6f1712'); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = C.ink; c.stroke();
    // 조임줄
    c.lineWidth = 5.4; const rope = () => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = y + (i - 2) * r * .34, b = y + (i - 1.5) * r * .34; c.moveTo(lx + r * .8, a); c.quadraticCurveTo(x, y + (a - y) * .5, rx - r * .8, Math.min(b, y + r * .8)); } c.stroke(); }; c.strokeStyle = C.ink; rope(); c.lineWidth = 2.6; c.strokeStyle = C.gold; rope();
    // 채
    const stick = (hx, d, k, thin) => { c.save(); c.translate(hx + d * r * 1.02, y + r * 1.02); c.rotate(d * (-.62 + k * .42)); c.lineWidth = thin ? 8 : 10; c.strokeStyle = C.ink; c.beginPath(); c.moveTo(0, 0); c.lineTo(-d * r * .12, -r * .82); c.stroke(); c.lineWidth = thin ? 3.4 : 5; c.strokeStyle = '#e8b867'; c.stroke(); if (!thin) { c.beginPath(); c.arc(-d * r * .12, -r * .86, r * .1, 0, PI2); c.fillStyle = '#f7ead0'; c.fill(); c.lineWidth = 3; c.strokeStyle = C.ink; c.stroke(); } c.restore(); };
    for (const [hx, k, col, lt, a, b, key] of [[lx, kL, C.bu, C.buL, '쿵', '보 補', o.keyL], [rx, kR, C.sa, C.saL, '덕', '사 瀉', o.keyR]]) {
      const q = r * (1 - k * .05); if (k > .02) { c.beginPath(); c.arc(hx, y, r * (1.02 + (1 - k) * .34), 0, PI2); c.lineWidth = 9 * k; c.strokeStyle = lt; c.stroke(); }
      c.beginPath(); c.arc(hx, y, q, 0, PI2); c.fillStyle = col; c.fill(); c.lineWidth = 4.4; c.strokeStyle = C.ink; c.stroke(); c.beginPath(); c.arc(hx, y, q * .8, 0, PI2); c.fillStyle = k > .1 ? '#fffdf0' : '#f8ebcd'; c.fill(); c.lineWidth = 3; c.stroke(); for (let i = 0; i < 10; i++) { const an = i / 10 * PI2 + .3; c.beginPath(); c.arc(hx + Math.cos(an) * q * .9, y + Math.sin(an) * q * .9, 3, 0, PI2); c.fillStyle = C.gold; c.fill(); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.font = `400 ${r * .56}px ${KO}`; c.fillText(a, hx, y - r * .26); c.font = `400 ${r * .27}px ${KO}`; c.fillText(b, hx, y + r * .16); if (key) { c.font = `400 ${r * .21}px ${KO}`; const tw = c.measureText(key).width + r * .2; c.fillStyle = C.ink; round(c, hx - tw / 2, y + r * .34, tw, r * .3, 5); c.fill(); c.fillStyle = '#fff'; c.fillText(key, hx, y + r * .5); }
    }
    stick(lx, -1, kL, false); stick(rx, 1, kR, true); c.restore();
  }

  // ---------- 띠 ----------
  function strip(c, L, o) {
    const { y, h, x, beat, r } = L.lane, mid = y + h / 2; c.fillStyle = C.paper; c.fillRect(0, y, L.VW, h); c.fillStyle = 'rgba(214,190,140,.32)'; c.fillRect(0, mid - r - 9, L.VW, r * 2 + 18); c.fillStyle = C.ink; c.fillRect(0, y - 4, L.VW, 4); c.fillRect(0, y + h, L.VW, 4);
    // 다섯 박 · 마디
    for (const b of o.beats) { const bx = x + b.dt * beat; if (bx < -20 || bx > L.VW + 60) continue; c.fillStyle = b.bar ? C.red : 'rgba(130,100,50,.3)'; c.fillRect(bx - (b.bar ? 2 : 1) - r - (L.tall ? 5 : 7), y, b.bar ? 4 : 2, h); if (b.el >= 0) { c.font = `900 ${L.tall ? 13 : 15}px ${HAN}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = 'rgba(90,60,30,.75)'; c.fillText(CORE.EL[b.el], bx - r - (L.tall ? 0 : 1), y + h - 4); } }
    // 치는 자리
    const p = o.pulse; c.beginPath(); c.arc(x, mid, r + 9 + p * 4, 0, PI2); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); c.lineWidth = 6; c.strokeStyle = C.ink; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = C.gold; c.stroke();
    if (o.glow > .02) { c.beginPath(); c.arc(x, mid, r + 10, 0, PI2); c.globalAlpha = o.glow; c.fillStyle = o.glowCol; c.fill(); c.globalAlpha = 1; }
  }
  // 푯말: 마디 첫머리에 다음 처방이 매달려 온다
  function post(c, L, dt, txt, col) {
    const { y, x, beat, r } = L.lane, bx = x + dt * beat - r - (L.tall ? 5 : 7); if (bx > L.VW + 80 || bx < (L.tall ? -60 : 120)) return; c.font = `400 ${L.tall ? 18 : 21}px ${KO}`; const w = c.measureText(txt).width + 18, hh = L.tall ? 25 : 29; c.fillStyle = col; round(c, bx - 2, y - hh - 1, w, hh, [8, 8, 8, 0]); c.fill(); c.lineWidth = 3; c.strokeStyle = C.ink; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, bx + 7, y - hh / 2);
  }
  // 왼쪽(세운 화면은 위)의 푯말: 지금 처방
  function plate(c, L, o) {
    const { y, h } = L.lane, flip = Math.exp(-Math.max(0, o.age) / .12); c.save();
    if (L.tall) { const py = y - L.plate - 2, ph = L.plate - 8; c.translate(0, py + ph / 2); c.scale(1, 1 - flip * .6); c.fillStyle = o.col; round(c, 156, -ph / 2, L.VW - 164, ph, 11); c.fill(); c.lineWidth = 3.4; c.strokeStyle = C.ink; c.stroke(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; let x = 168; if (o.han) { c.font = `900 26px ${HAN}`; c.fillText(o.han, x, 0); x += c.measureText(o.han).width + 9; } c.font = `400 27px ${KO}`; c.fillText(o.big, x, 1); x += c.measureText(o.big).width + 9; c.font = `400 27px ${KO}`; c.fillText(o.small, x, 1); x += c.measureText(o.small).width;
      if (o.next) { let f = 20; const room = L.VW - 16 - x - 12; do { c.font = `400 ${f}px ${KO}`; f--; } while (c.measureText(o.next).width + 16 > room && f > 11); const w = c.measureText(o.next).width + 16; c.fillStyle = o.nextCol; round(c, L.VW - 16 - w, -14, w, 28, 8); c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(o.next, L.VW - 16 - w / 2, 1); } else dots(c, L.VW - 24, 0, o);
      c.restore(); return; }
    c.translate(76, y + h / 2); c.scale(1, 1 - flip * .7); c.fillStyle = o.col; round(c, -84, -h / 2 - 9, 154, h + 18, 13); c.fill(); c.lineWidth = 4; c.strokeStyle = C.ink; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const m = -7;
    if (o.han) { const hs = o.han.length > 1 ? 30 : 42; c.font = `900 ${hs}px ${HAN}`; const hw = c.measureText(o.han).width; c.font = `400 34px ${KO}`; const kw = c.measureText(o.big).width, a = m - (hw + 8 + kw) / 2; c.textAlign = 'left'; c.font = `900 ${hs}px ${HAN}`; c.fillText(o.han, a, -26); c.font = `400 34px ${KO}`; c.fillText(o.big, a + hw + 8, -23); c.textAlign = 'center'; } else { c.font = `400 30px ${KO}`; c.fillText(o.big, m, -24); }
    c.font = `400 ${o.small.length > 5 ? 22 : 33}px ${KO}`; c.fillText(o.small, m, 15); dots(c, m + 22, 44, o); c.restore();
  }
  function dots(c, x, y, o) { if (!o.of) return; for (let i = 0; i < o.of; i++) { c.beginPath(); c.arc(x - (o.of - 1 - i) * 22, y, 6.5, 0, PI2); c.fillStyle = i < o.n ? C.gold : 'rgba(0,0,0,.3)'; c.fill(); c.lineWidth = 2; c.strokeStyle = C.ink; c.stroke(); } }
  return { C, EC, EI, HAN, KO, layout, backdrop, person, chip, put, petals, janggu, strip, post, plate, clear: () => { store = {}; }, clamp, mix };
})();
