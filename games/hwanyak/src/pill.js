/* 환약 그림(캔버스). 한 알에 모인 조각의 글과 그림을 원 안에 드는 가장 큰 크기로 앉힌다. 한자에는 늘 독음이 붙는다 */
'use strict';
const PILL = (() => {
  const P = {}, ZF = 'px "Noto Serif KR","Noto Serif TC","Nanum Myeongjo","AppleMyungjo","Songti SC",serif', KF = 'px "IBM Plex Sans KR",-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const HUE = ['#f7cfc4', '#fbe3a6', '#d3ebb4', '#b9e6d9', '#bfdcf5', '#d4ccf3', '#f3cbe6', '#e6d8bd', '#f9d2a8', '#c8e3c1', '#cfdbe8', '#e8c9c9'];
  const INK = { 1: '#4b3f33', 4: '#1c1612', 8: '#23507f' };
  // 둥근 환약에 맞춰 줄을 다시 가른 구절(가운뎃줄이 가장 길게)
  const ROUND = { '外有經/而內/無形': [['外有', '經而內', '無形'], ['외유', '경이내', '무형']], '命門者/心包/絡也': [['命門', '者心包', '絡也'], ['명문', '자심포', '락야']] };
  const store = new Map(), imgs = {}; P.clear = () => store.clear();
  Object.keys(IC).forEach(id => { const im = new Image(); im.onload = () => P.clear(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ')); imgs[id] = im; });
  P.img = id => imgs[id];
  const rowsOf = (c, f, k) => k === 2 ? [[c.who.han], [c.who.ko]] : k === 4 ? ROUND[f.han.join('/')] || [f.han, f.ko] : f.brow ? [f.brow.han, f.brow.ko] : null;
  // 줄마다 네모를 세우고, 네 귀퉁이가 모두 원 안에 들 때까지 조금씩 줄인다
  function layout(c, f, m, r) {
    const n = CP.bits(m);
    for (let s = 1.6; s > .28; s *= .965) {
      const rows = [], add = (k, fs) => { const q = rowsOf(c, f, k); if (!q) { const w = f.m, cut = w.length > 7 ? Array.from(w).reduce((b, ch, i) => ch === ' ' && (b < 0 || Math.abs(i - w.length / 2) <= Math.abs(b - w.length / 2)) ? i : b, -1) : -1, a = cut > 0 ? [w.slice(0, cut), w.slice(cut + 1)] : [w]; a.forEach(t => rows.push({ k, txt: t, fs: fs * .8, w: t.length * fs * .76, h: fs * 1.05 })); return; } q[0].forEach((h, i) => { const l = Array.from(h).length; rows.push({ k, h2: h, ko: q[1][i], fs, w: l * fs * 1.03, h: fs * 1.54 }); }); };
      if (n === 1) { if (m === 1) { rows.push({ k: 1, pic: 44 * s, w: 40 * s, h: 44 * s }); const lb = c.tag.length > 6 && c.tag.includes(' ') ? [c.tag.slice(0, c.tag.lastIndexOf(' ')), c.tag.slice(c.tag.lastIndexOf(' ') + 1)] : [c.tag]; lb.forEach(t => rows.push({ k: 1, txt: t, fs: 11.5 * s, w: t.length * 10.8 * s, h: 13 * s })); } else add(m, m === 2 ? 24 * s : 19 * s); }
      else if (m === 12 && f.brow) {      // 원문과 책: 옆으로 나란히
        const fs = 14 * s, col = (k, fz) => { const q = rowsOf(c, f, k); return { q, w: Math.max(...q[0].map(h => Array.from(h).length)) * fz * 1.03, n: q[0].length, fz }; }, A = col(4, fs), B = col(8, fs * .94), hh = fs * 1.54, H = Math.max(A.n, B.n) * hh, w = A.w + B.w + 9 * s, x0 = -w / 2;
        const w2 = w / 2 * .97; if (w2 * w2 + H * H / 4 > (r - 4.5) * (r - 4.5) * 1.04) continue; const out = [];
        [[A, x0 + A.w / 2, 4], [B, x0 + w - B.w / 2, 8]].forEach(([t, x, k]) => t.q[0].forEach((h, i) => out.push({ k, h2: h, ko: t.q[1][i], fs: t.fz, w: t.w, h: hh, x, y: -t.n * hh / 2 + i * hh })));
        out.plate = { x: x0 + w - B.w, y: -B.n * hh / 2, w: B.w, h: B.n * hh }; return out;
      } else if (m & 1 && m & 2) { const fs = 17 * s, l = Array.from(c.who.han).length; rows.push({ k: 3, pic: 32 * s, h2: c.who.han, ko: c.who.ko, fs, w: 34 * s + l * fs * 1.03, h: 32 * s }); if (n > 2) add(m & 4 ? 4 : 8, 13.5 * s); }
      else { if (m & 1) rows.push({ k: 1, pic: 30 * s, w: 30 * s, h: 30 * s }); if (m & 2) add(2, 17 * s); if (m & 4) add(4, 14 * s); if (m & 8 && !(m & 4 && n > 2)) add(8, 14 * s); }      // 셋이 모이면 책 이름은 테두리로만
      const H = rows.reduce((a, q) => a + q.h, 0); let y = -H / 2, ok = true; const R = (r - 4.5) * (r - 4.5);
      for (const q of rows) { q.y = y; const w = q.w / 2 * .93; if (w * w + (y + 1) * (y + 1) > R || w * w + (y + q.h - 1) * (y + q.h - 1) > R) { ok = false; break; } y += q.h; }
      if (ok) return rows;
    }
    return [];
  }
  P.layout = layout;
  function drawRow(g, q, col) {
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let x0 = q.x || 0;
    if (q.txt) { g.fillStyle = INK[q.k]; g.font = '700 ' + q.fs + KF; g.fillText(q.txt, x0, q.y + q.h * .8); return; }
    if (q.pic) { const im = q.img; if (im && im.complete && im.naturalWidth) g.drawImage(im, q.k === 3 ? -q.w / 2 : -q.pic / 2, q.y + (q.h - q.pic) / 2, q.pic, q.pic); if (!q.h2) return; x0 = q.pic / 2 + 1; }
    const a = Array.from(q.h2), b = Array.from(q.ko), st = q.fs * 1.03, x = x0 - st * (a.length - 1) / 2, top = q.y + (q.h - q.fs * 1.54) / 2;
    a.forEach((h, i) => { g.fillStyle = q.k === 2 || q.k === 3 ? col : INK[q.k]; g.font = '900 ' + q.fs + ZF; g.fillText(h, x + st * i, top + q.fs * .9); g.fillStyle = '#5c4d3d'; g.font = '600 ' + q.fs * .54 + KF; g.fillText(b[i], x + st * i, top + q.fs * 1.43); });
  }
  const plate = (g, x, y, w, h) => { g.fillStyle = '#3d6a96'; g.fillRect(x - 4, y - 2.5, w + 7, h + 4.5); g.fillStyle = '#fdf6e3'; g.fillRect(x - 1, y - 1, w + 2.5, h + 1.5); };
  // cue 도움: 0 빛깔과 그림 · 1 그림 · 2 · 3 없음(외우는 말은 화면 쪽에서 보인다)
  P.sprite = function (id, ph, m, r, scale, cue, hue) {
    const px = Math.max(8, Math.round(r * scale * 2)), key = id + '.' + ph + '.' + m + '|' + px + '|' + Math.min(2, cue) + (cue ? '' : hue); let cv = store.get(key); if (cv) return cv;
    cv = document.createElement('canvas'); const pad = 9 * scale; cv.width = cv.height = Math.ceil(px + pad * 2); const g = cv.getContext('2d'), c = K.by[id], f = c.ph[ph], p = K.CAMP[c.camp]; g.translate(cv.width / 2, cv.height / 2); g.scale(scale, scale);
    const base = cue ? '#fbf0d8' : HUE[hue % HUE.length], gr = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r); gr.addColorStop(0, '#fffdf5'); gr.addColorStop(.45, base); gr.addColorStop(1, base);
    g.shadowColor = 'rgba(40,20,5,.35)'; g.shadowBlur = 5 * scale; g.shadowOffsetY = 2.5 * scale; g.beginPath(); g.arc(0, 0, r - 1, 0, 7); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
    // 테두리 네 토막: 모인 조각마다 하나씩 칠해진다(위 그림 · 오른쪽 이름 · 아래 원문 · 왼쪽 책)
    g.lineWidth = 4.4; [1, 2, 4, 8].forEach((b, i) => { g.beginPath(); g.strokeStyle = m & b ? p.col : 'rgba(70,45,20,.17)'; g.arc(0, 0, r - 2.6, -Math.PI * .75 + i * Math.PI / 2 + .07, -Math.PI * .75 + (i + 1) * Math.PI / 2 - .07); g.stroke(); });
    const badge = cue < 2 && !(m & 1); if (badge) g.translate(-r * .07, r * .09);      // 오른쪽 위에 그림 딱지가 붙으면 글을 조금 비켜 놓는다
    const rows = layout(c, f, m, (r - 2) * (badge ? .93 : 1)); rows.forEach(w => { if (w.pic) w.img = imgs[c.ic]; });
    if (m === 8 && rows.length && f.brow) { const w = Math.max(...rows.map(x => x.w)); plate(g, -w / 2 - 2, rows[0].y, w + 3, rows.reduce((a, x) => a + x.h, 0) + 1); }
    if (rows.plate) plate(g, rows.plate.x, rows.plate.y, rows.plate.w, rows.plate.h);
    rows.forEach(w => drawRow(g, w, p.dark));
    if (badge) { g.translate(r * .07, -r * .09); const im = imgs[c.ic], s = r * .6; g.fillStyle = '#fffaf0'; g.strokeStyle = 'rgba(70,45,20,.4)'; g.lineWidth = 1.2; g.beginPath(); g.arc(r * .74, -r * .74, s * .56, 0, 7); g.fill(); g.stroke(); if (im && im.complete && im.naturalWidth) g.drawImage(im, r * .74 - s * .46, -r * .74 - s * .46, s * .92, s * .92); }
    store.set(key, cv); if (store.size > 320) store.delete(store.keys().next().value); return cv;
  };
  // 꿀환: 어느 환약에나 붙어 빈 조각 하나를 채운다
  P.honey = function (r, scale) {
    const key = 'honey|' + Math.round(r * scale * 2); let cv = store.get(key); if (cv) return cv; cv = document.createElement('canvas'); const pad = 9 * scale; cv.width = cv.height = Math.ceil(r * scale * 2 + pad * 2); const g = cv.getContext('2d'); g.translate(cv.width / 2, cv.height / 2); g.scale(scale, scale);
    const gr = g.createRadialGradient(-r * .35, -r * .45, r * .08, 0, 0, r); gr.addColorStop(0, '#fff6c9'); gr.addColorStop(.35, '#ffcf4d'); gr.addColorStop(1, '#d98a12'); g.shadowColor = 'rgba(120,60,0,.45)'; g.shadowBlur = 7 * scale; g.shadowOffsetY = 2 * scale; g.beginPath(); g.arc(0, 0, r - 1, 0, 7); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
    g.lineWidth = 2.4; g.strokeStyle = '#a8650a'; g.stroke(); g.fillStyle = '#6a3a02'; g.textAlign = 'center'; g.font = '800 ' + r * .62 + KF; g.fillText('꿀', 0, r * .22); store.set(key, cv); return cv;
  };
  const all = Array.from(new Set(K.claims.map(c => c.who.han + c.ph.map(f => f.han.join('') + (f.brow ? f.brow.han.join('') : '')).join('')).join(''))).join('');
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('900 24px "Noto Serif KR"', all), document.fonts.load('600 24px "IBM Plex Sans KR"', '가나다'), document.fonts.load('900 24px "Noto Serif TC"', all)]).then(() => P.clear()).catch(() => {});
  return P;
})();
