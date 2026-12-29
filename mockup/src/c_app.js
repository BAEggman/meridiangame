/* 환약 단지 — 화면 */
'use strict';
(() => {
const G = { S: null, x: 200, run: false, cool: 0, aid: {}, hint: 0, glow: 0, over: false, keys: {}, last: 0 };
const TOP = 112, BOT = 22;
const KB = { 'sc-hwal': [['外有', '經而內', '無形'], ['외유', '경이내', '무형']], 'mm-gyu': [['命門', '者心包', '絡也'], ['명문', '자심포', '락야']] };      // 둥근 환약에 맞춘 줄 가르기
const HUEC = ['#f7cfc4', '#fbe3a6', '#d3ebb4', '#b9e6d9', '#bfdcf5', '#d4ccf3', '#f3cbe6', '#e6d8bd', '#f9d2a8', '#c8e3c1', '#cfdbe8', '#e8c9c9'];
const Z = '900 ', ZF = 'px "Noto Serif KR","Nanum Myeongjo","AppleMyungjo","Songti SC",serif', KF = 'px -apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const imgs = {}; Object.keys(IC).forEach(id => { const im = new Image(); im.onload = () => { sprites.clear(); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(K.svg(id, 192)); imgs[id] = im; });
const sprites = new Map(); let cv, cx, scale = 1, off = { x: 20, y: TOP };
if (document.fonts && document.fonts.load) { const all = Array.from(new Set(K.claims.map(c => c.who.han + c.key.han.join('') + (c.brow ? c.brow.han.join('') : '')).join(''))).join(''); document.fonts.load('900 24px "Noto Serif KR"', all).then(() => sprites.clear()).catch(() => {}); }

// ---------- 환약 그림 ----------
const rowsOf = (c, k) => k === 2 ? [[c.who.han], [c.who.ko]] : k === 4 ? KB[c.id] || [c.key.han, c.key.ko] : c.brow ? [c.brow.han, c.brow.ko] : null;
// 줄마다 네모를 세우고, 네 귀퉁이가 모두 원 안에 들 때까지 조금씩 줄인다
function layout(c, m, r) {
  const n = CP.bits(m);
  for (let s = 1.5; s > .3; s *= .965) {
    const rows = [], add = (k, fs) => { const q = rowsOf(c, k); if (!q) { const w = c.key.m, cut = w.length > 7 ? Array.from(w).reduce((b, ch, i) => ch === ' ' && (b < 0 || Math.abs(i - w.length / 2) <= Math.abs(b - w.length / 2)) ? i : b, -1) : -1, a = cut > 0 ? [w.slice(0, cut), w.slice(cut + 1)] : [w]; a.forEach(t => rows.push({ k, txt: t, fs: fs * .8, w: t.length * fs * .74, h: fs * 1.05 })); return; } q[0].forEach((h, i) => { const l = Array.from(h).length; rows.push({ k, h2: h, ko: q[1][i], fs, w: l * fs * 1.03, h: fs * 1.52 }); }); };
    if (n === 1) { if (m === 1) { rows.push({ k: 1, pic: 44 * s, w: 40 * s, h: 44 * s }); const lb = c.tag.length > 6 && c.tag.includes(' ') ? [c.tag.slice(0, c.tag.lastIndexOf(' ')), c.tag.slice(c.tag.lastIndexOf(' ') + 1)] : [c.tag]; lb.forEach(t => rows.push({ k: 1, txt: t, fs: 11.5 * s, w: t.length * 10.8 * s, h: 13 * s })); } else add(m, m === 2 ? 24 * s : 19 * s); }
    else if (m === 12 && c.brow) {      // 원문과 책: 옆으로 나란히
      const fs = 14 * s, col = (k, fz) => { const q = rowsOf(c, k); return { q, w: Math.max(...q[0].map(h => Array.from(h).length)) * fz * 1.03, n: q[0].length, fz }; }, A = col(4, fs), B = col(8, fs * .94), hh = fs * 1.52, H = Math.max(A.n, B.n) * hh, w = A.w + B.w + 9 * s, x0 = -w / 2;
      const w2 = w / 2 * .97; if (w2 * w2 + H * H / 4 > (r - 4.5) * (r - 4.5) * 1.04) continue; const out = [];
      [[A, x0 + A.w / 2, 4], [B, x0 + w - B.w / 2, 8]].forEach(([t, x, k]) => t.q[0].forEach((h, i) => out.push({ k, h2: h, ko: t.q[1][i], fs: t.fz, w: t.w, h: hh, x, y: -t.n * hh / 2 + i * hh })));
      out.plate = { x: x0 + w - B.w, y: -B.n * hh / 2, w: B.w, h: B.n * hh }; return out;
    } else {
      if (m & 1 && m & 2) { const fs = 17 * s, l = Array.from(c.who.han).length; rows.push({ k: 3, pic: 32 * s, h2: c.who.han, ko: c.who.ko, fs, w: 34 * s + l * fs * 1.03, h: 32 * s }); if (n > 2) add(m & 4 ? 4 : 8, 13.5 * s); }
      else { if (m & 1) rows.push({ k: 1, pic: 30 * s, w: 30 * s, h: 30 * s }); if (m & 2) add(2, 17 * s); if (m & 4) add(4, 14 * s); if (m & 8 && !(m & 4 && n > 2)) add(8, 14 * s); }      // 셋이 모이면 책 이름은 테두리로만
    }
    const H = rows.reduce((a, q) => a + q.h, 0); let y = -H / 2, ok = true; const R = (r - 4.5) * (r - 4.5);
    for (const q of rows) { q.y = y; const w = q.w / 2 * .93; if (w * w + (y + 1) * (y + 1) > R || w * w + (y + q.h - 1) * (y + q.h - 1) > R) { ok = false; break; } y += q.h; }
    if (ok) return rows;
  }
  return [];
}
const RC = { 1: '#4b3f33', 3: '', 2: '', 4: '#1c1612', 8: '#23507f' };
function drawRow(g, q, col) {
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let x0 = q.x || 0;
  if (q.txt) { g.fillStyle = RC[q.k]; g.font = '700 ' + q.fs + KF; g.fillText(q.txt, x0, q.y + q.h * .8); return; }
  if (q.pic) { const im = q.img; if (im && im.complete && im.naturalWidth) g.drawImage(im, q.k === 3 ? -q.w / 2 : -q.pic / 2, q.y + (q.h - q.pic) / 2, q.pic, q.pic); if (!q.h2) return; x0 = q.pic / 2 + 1; }
  const a = Array.from(q.h2), b = Array.from(q.ko), st = q.fs * 1.03, x = x0 - st * (a.length - 1) / 2, top = q.y + (q.h - q.fs * 1.52) / 2;
  a.forEach((h, i) => { g.fillStyle = q.k === 2 || q.k === 3 ? col : RC[q.k]; g.font = Z + q.fs + ZF; g.fillText(h, x + st * i, top + q.fs * .9); g.fillStyle = '#5c4d3d'; g.font = '600 ' + q.fs * .52 + KF; g.fillText(b[i], x + st * i, top + q.fs * 1.42); });
}
function sprite(id, m, r, aid) {
  const px = Math.max(8, Math.round(r * scale * 2)), key = id + m + '|' + px + aid; let c = sprites.get(key); if (c) return c;
  c = document.createElement('canvas'); const pad = 9 * scale; c.width = c.height = px + pad * 2; const g = c.getContext('2d'), q = K.by[id], p = K.CAMP[q.camp]; g.translate(c.width / 2, c.height / 2); g.scale(scale, scale);
  const base = aid === 2 ? HUEC[G.hue[id] % HUEC.length] : '#fbf0d8', gr = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r); gr.addColorStop(0, '#fffdf5'); gr.addColorStop(.45, base); gr.addColorStop(1, base);
  g.shadowColor = 'rgba(40,20,5,.35)'; g.shadowBlur = 5 * scale; g.shadowOffsetY = 2.5 * scale; g.beginPath(); g.arc(0, 0, r - 1, 0, 7); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
  // 테두리 네 토막: 모인 조각마다 하나씩 칠해진다(위 그림 · 오른쪽 이름 · 아래 원문 · 왼쪽 책)
  g.lineWidth = 4.4; [1, 2, 4, 8].forEach((b, i) => { g.beginPath(); g.strokeStyle = m & b ? p.col : 'rgba(70,45,20,.17)'; g.arc(0, 0, r - 2.6, -Math.PI * .75 + i * Math.PI / 2 + .07, -Math.PI * .75 + (i + 1) * Math.PI / 2 - .07); g.stroke(); });
  const badge = aid === 2 && !(m & 1); if (badge) g.translate(-r * .07, r * .09);      // 오른쪽 위에 그림 딱지가 붙으면 글을 조금 비켜 놓는다
  const rows = layout(q, m, (r - 2) * (badge ? .93 : 1)); rows.forEach(w => { if (w.pic) w.img = imgs[q.ic]; });
  if (m === 8 && rows.length && q.brow) { const w = Math.max(...rows.map(x => x.w)) + 9, y = rows[0].y - 1, h = rows.reduce((a, x) => a + x.h, 0) + 3; g.fillStyle = '#3d6a96'; g.fillRect(-w / 2 - 4, y - 2, w + 6, h + 4); g.fillStyle = '#fdf6e3'; g.fillRect(-w / 2 + 1, y, w - 1, h); }
  if (rows.plate) { const q = rows.plate; g.fillStyle = '#3d6a96'; g.fillRect(q.x - 4, q.y - 3, q.w + 7, q.h + 5); g.fillStyle = '#fdf6e3'; g.fillRect(q.x - 1, q.y - 1.5, q.w + 2.5, q.h + 2); }
  rows.forEach(w => drawRow(g, w, p.dark));
  if (badge) { g.translate(r * .07, -r * .09); const im = imgs[q.ic], s = r * .6; g.fillStyle = '#fffaf0'; g.strokeStyle = 'rgba(70,45,20,.4)'; g.lineWidth = 1.2; g.beginPath(); g.arc(r * .74, -r * .74, s * .56, 0, 7); g.fill(); g.stroke(); if (im.complete && im.naturalWidth) g.drawImage(im, r * .74 - s * .46, -r * .74 - s * .46, s * .92, s * .92); }
  sprites.set(key, c); if (sprites.size > 260) sprites.delete(sprites.keys().next().value); return c;
}
function ball(b, x, y, r, o = {}) {
  const c = sprite(b.id, b.m, r, G.aid[b.id] === 2 ? 2 : 0), w = c.width / scale, sq = o.sq || 0; cx.save(); cx.translate(x, y); if (sq) cx.scale(1 + .13 * sq, 1 - .13 * sq); if (o.a !== undefined) cx.globalAlpha = o.a;
  if (o.glow) { cx.beginPath(); cx.arc(0, 0, r + 5 + Math.sin(performance.now() / 110) * 2.5, 0, 7); cx.strokeStyle = '#ff9d2e'; cx.lineWidth = 6; cx.stroke(); }
  cx.drawImage(c, -w / 2, -w / 2, w, w); if (o.shine) { cx.globalAlpha = o.shine; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); } cx.restore();
}
function frame() {
  const S = G.S, W = S.W, H = S.H, dpr = scale; cx.setTransform(dpr, 0, 0, dpr, off.x * dpr, off.y * dpr); cx.clearRect(-off.x, -off.y, W + off.x * 2, H + off.y + BOT);
  // 단지: 오지그릇 몸통과 안쪽 어둠
  const gr = cx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f5ead2'); gr.addColorStop(1, '#e4d0a8'); cx.fillStyle = gr; cx.beginPath(); cx.roundRect(-3, 0, W + 6, H + 3, [4, 4, 22, 22]); cx.fill();
  const near = S.balls.some(b => b.y - b.r < 110 && b.on && S.t - b.born > .9); cx.strokeStyle = near ? 'rgba(200,55,45,.85)' : 'rgba(120,85,45,.38)'; cx.setLineDash([7, 7]); cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, CP.LINE); cx.lineTo(W, CP.LINE); cx.stroke(); cx.setLineDash([]);
  if (!S.over && S.cur) {
    const r = CP.R[1], x = Math.max(r, Math.min(W - r, G.x)), k = Math.min(1, G.cool <= 0 ? 1 : 1 - G.cool / .42); let gy = H; S.balls.forEach(b => { const dx = Math.abs(b.x - x); if (dx < b.r) gy = Math.min(gy, b.y - Math.sqrt(b.r * b.r - dx * dx)); });
    cx.strokeStyle = 'rgba(90,55,25,.3)'; cx.lineWidth = 2; cx.setLineDash([3, 8]); cx.beginPath(); cx.moveTo(x, -r); cx.lineTo(x, gy); cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = '#7a4a26'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x, -TOP); cx.lineTo(x, -r * 2 - 14); cx.stroke(); cx.fillStyle = '#9c6337'; cx.strokeStyle = '#4d2c14'; cx.lineWidth = 2; cx.beginPath(); cx.roundRect(x - 15, -r * 2 - 21, 30, 13, 5); cx.fill(); cx.stroke();
    if (k > .02) ball(S.cur, x, -r - 7, r * (.55 + .45 * k), { a: k });
  }
  S.balls.slice().sort((a, b) => a.r - b.r).forEach(b => { ball(b, b.x, b.y, b.r, { sq: b.sq, glow: G.glow > 0 && S.cur && b.id === S.cur.id, shine: b.pop ? Math.max(0, .85 - (b.pop - S.t) * 2) : 0 }); });
  cx.strokeStyle = '#6b3c1d'; cx.lineWidth = 11; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(-8, -6); cx.lineTo(-8, H - 14); cx.quadraticCurveTo(-8, H + 8, 16, H + 8); cx.lineTo(W - 16, H + 8); cx.quadraticCurveTo(W + 8, H + 8, W + 8, H - 14); cx.lineTo(W + 8, -6); cx.stroke();
  cx.strokeStyle = '#b57a4a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-10, -4); cx.lineTo(-10, H - 14); cx.stroke();
}
const at = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / (G.S.W + off.x * 2); return { x: r.left + (x + off.x) * k, y: r.top + (y + off.y) * k }; };

// ---------- 놀이 ----------
function start(tier) {
  K.db.tier.c = tier; K.save(); const seed = window.__seed || Math.floor(Math.random() * 1e9), phone = innerWidth < 900;
  G.tier = tier; G.aid = {}; G.hue = {}; G.hn = 0; G.over = false; G.hint = CP.TIER[tier].hint; G.glow = 0; G.cool = 0; G.got = []; G.sheet = null; G.news = []; G.hit = 0;
  shell(); K.shut(); show('gC'); off.x = phone ? 12 : 20; let H = 560; if (phone) { const h = $('#cBox').clientHeight, w = $('#cBox').clientWidth, k = w / (400 + off.x * 2); H = Math.max(400, Math.min(560, h / k - TOP - BOT)); }
  G.S = CP.make(K.claims.map(c => ({ id: c.id, w: c.w })), tier, K.rng(seed), K.need, K.near, phone ? { W: 400, H, R: [0, 38, 46, 54, 59], small: true } : { W: 500, H, R: [0, 45, 54, 63, 68] });
  G.x = G.S.W / 2; fit(); events(true); side(); G.run = true; G.last = 0; cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(loop); JU.play('pot', { g: .4 });
  if (!K.db.c.seen) { K.db.c.seen = 1; K.save(); how(); }
}
function fit() {
  if (!G.S || $('#gC').hidden) return; const box = $('#cBox'), w = G.S.W + off.x * 2, h = G.S.H + TOP + BOT, k = Math.min(box.clientWidth / w, box.clientHeight / h), dpr = Math.min(3, devicePixelRatio || 1);
  cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; scale = k * dpr; cv.width = Math.round(w * scale); cv.height = Math.round(h * scale); sprites.clear(); frame();
}
function loop(t) {
  if (!G.run) return; G.raf = requestAnimationFrame(loop); const dt = Math.min(.034, G.last ? (t - G.last) / 1000 : .016); G.last = t; if (K.now !== 'gC' || !$('#ov').hidden) { G.last = 0; return; }
  pad(dt); tick(dt); frame();
}
function tick(dt) {
  const S = G.S; if (S.over) return; const v = (G.keys.r ? 1 : 0) - (G.keys.l ? 1 : 0) + (G.ax || 0); if (v) { G.x = Math.max(CP.R[1], Math.min(S.W - CP.R[1], G.x + v * 460 * dt)); }
  G.cool -= dt; G.glow -= dt; CP.step(S, dt); S.balls.forEach(b => { b.sq = Math.max(0, b.sq - dt * 4.5); }); events();
}
function drop() {
  const S = G.S; if (!S || S.over || G.cool > 0 || !$('#ov').hidden) return; const b = CP.drop(S, G.x); G.cool = .42; G.glow = 0; G.drop = b; JU.play('wood', { g: .22, f: 620 }); JU.feel('tap'); side();
}
function events(first) {
  const S = G.S, ev = S.ev.splice(0); if (!ev.length) return; let redraw = false;
  ev.forEach(e => {
    if (e.k === 'enter') { G.aid[e.id] = K.aid(e.id, G.tier); if (G.hue[e.id] === undefined) G.hue[e.id] = G.hn++; if (K.isNew(e.id)) G.news.push(e.id); redraw = true; }
    else if (e.k === 'land') { JU.play('clack', { g: Math.min(.2, e.v / 5200), f: 900 + Math.random() * 300 }); }
    else if (e.k === 'merge') { const p = at(e.b.x, e.b.y), c = K.CAMP[K.by[e.b.id].camp]; JU.play('pluck', { f: JU.note(4 + e.n * 2 + Math.min(5, e.combo)), g: .3 }); JU.feel(e.n > 2 ? 'good' : 'press'); JU.burst(p.x, p.y, { n: 9 + e.n * 3, color: c.col, colors: [c.col, '#f4d58a', '#fff'] }); JU.float(p.x, p.y - 26, `+${e.pt}${e.combo > 1 ? ` <small>${e.combo}연속</small>` : ''}`);
      if (e.first && !e.dup) { K.rec(e.b.id, true, G.aid[e.b.id] > 0 || G.hinted === e.b.id); G.hit++; G.hinted = null; } G.sheet = e.b.id; redraw = true; }
    else if (e.k === 'burst') { const p = at(e.b.x, e.b.y), c = K.CAMP[K.by[e.id].camp]; JU.play('gong', { g: .28, f: 196 }); JU.play('run', { notes: [7, 9, 11, 14], gap: .07, g: .15 }); JU.feel('gong'); JU.ring(p.x, p.y, { r: 150, color: c.col }); JU.burst(p.x, p.y, { n: 34, sp: 1.5, color: c.col, colors: [c.col, '#ffd970', '#fff', '#f29a7a'] }); JU.float(p.x, p.y - 44, `<b>${esc(K.by[e.id].who.ko)} 완성 +${e.pt}</b>`); JU.shake($('#cBox'), { a: 5 }); const bx = K.db.c.box = K.db.c.box || {}; bx[e.id] = Math.max(bx[e.id] || 0, G.tier); G.got.unshift(e.id); G.sheet = e.id; K.save(); redraw = true; }
    else if (e.k === 'sweep') { JU.play('slide', { g: .4 }); K.toast('넘치기 전에 맨 위 셋을 덜어 냈습니다. 끝나지 않으니 계속하세요.'); }
    else if (e.k === 'clear') setTimeout(() => done(true), JU.fast ? 0 : 900); else if (e.k === 'over') { JU.play('thud', { g: .6 }); JU.feel('lose'); setTimeout(() => done(false), JU.fast ? 0 : 900); }
  });
  if (redraw || first) side();
}
const curAid = () => G.aid[G.S.cur.id];
function side() {
  const S = G.S; if (!S) return; const c = K.by[S.cur.id], bx = K.db.c.box || {};
  $('#cScore').innerHTML = `<span><b>${S.score}</b>점</span><span><b>${S.done.length}</b> / ${S.T.goal} 완성</span>`; const mini = $('#cScore2'); if (mini) mini.innerHTML = $('#cScore').innerHTML;
  $$('.nx canvas').forEach(k => { const s = 62 * Math.min(3, devicePixelRatio || 1), q = S.nxt, sp = sprite(q.id, q.m, CP.R[1], G.aid[q.id] === 2 ? 2 : 0); k.width = k.height = s; k.getContext('2d').drawImage(sp, 0, 0, s, s); });
  const a = curAid(), KIN = { 1: '그림', 2: '이름', 4: '원문', 8: c.brow ? '책' : '뜻' }; $('#cCur').innerHTML = `<i>지금 든 환약 <b>${KIN[S.cur.m]}</b></i>${a ? `<p>${K.say(c)}</p>` : G.hinted === c.id ? `<p>${K.say(c)}</p>` : '<p class="q">같은 학설의 환약에 붙이세요.</p>'}`;
  const h = $('#cHint'); h.hidden = !S.T.hint; h.disabled = !G.hint || a > 0; h.textContent = `귀띔 ${G.hint}`;
  const id = G.sheet, nw = G.news[0]; $('#cSheet').innerHTML = id ? K.sheet(id, { cls: 'sm' }) : nw ? `<p class="ct">처음 나온 학설</p>${G.news.slice(0, 2).map(x => K.sheet(x, { cls: 'sm' })).join('')}` : '';
  $('#cBoxes').innerHTML = `<b>약장 <small>${Object.keys(bx).length} / 26</small></b>${['sb', 'no', 'yes', 'mm'].map(k => `<div style="--c:${K.CAMP[k].col}"><i>${K.CAMP[k].topic}</i><span>${K.claims.filter(q => q.camp === k).map(q => `<u class="${bx[q.id] ? 'on' : ''}${S.done.includes(q.id) ? ' now' : ''}" title="${bx[q.id] ? esc(q.who.ko + ' · ' + q.tag) : '빈 서랍'}">${bx[q.id] ? icon(q.ic) : ''}</u>`).join('')}</span></div>`).join('')}`;
}
function hint() { const S = G.S; if (!S || !G.hint || curAid() > 0 || S.over) return; const m = CP.mates(S, S.cur.id); G.hint--; G.hinted = S.cur.id; G.glow = 3; JU.play('bell'); if (!m.length) K.toast('아직 단지에 짝이 없습니다. 빈자리에 놓으세요.'); side(); }
function done(ok) {
  const S = G.S; if (G.over && !ok) return; const c = K.db.c, best = S.score > (c.best || 0); if (best) c.best = S.score; c.n = (c.n || 0) + 1; K.save(); G.over = true;
  const left = Array.from(new Set(S.balls.map(b => b.id))), t = ok && G.tier < 4 && S.drops <= S.T.goal * 7.5 ? G.tier + 1 : !ok && S.done.length < 3 && G.tier > 1 ? G.tier - 1 : G.tier;
  K.open('cend', `<h2>${ok ? `학설 ${S.done.length}가지를 다 채웠습니다` : `단지가 넘쳤습니다. ${S.done.length}가지를 채웠습니다`}</h2><p>${S.score}점${best ? ' · 최고 기록' : ` · 최고 ${c.best}점`} · 환약 ${S.drops}알 · 약장 ${Object.keys(c.box || {}).length} / 26</p>
    ${!ok && left.length ? `<h3>단지에 남은 학설 ${left.length}</h3><div class="grid2">${left.slice(0, 6).map(id => K.sheet(id, { cls: 'sm' })).join('')}</div>` : `<div class="gotr">${S.done.map(id => `<span style="--c:${K.CAMP[K.by[id].camp].col}">${icon(K.by[id].ic)}${K.name(K.by[id])}<small>${esc(K.by[id].key.m)}</small></span>`).join('')}</div>`}
    <div class="foot"><button class="btn big" data-act="c:start" data-tier="${t}" data-k="again">${t === G.tier ? '새 단지' : `「${K.TIER[t].name}」 단지`}</button>${ok ? '<button class="btn" data-act="c:more" data-k="more">이 단지 계속하기</button>' : ''}${t !== G.tier ? `<button class="btn" data-act="c:start" data-tier="${G.tier}" data-k="same">「${K.TIER[G.tier].name}」 그대로</button>` : ''}<button class="btn" data-act="home" data-k="home">셋 고르기</button></div>`, { close: null, cls: 'wide' });
}
function how() { K.open('chow', `<h2>환약 단지, 하는 법</h2><ul class="how"><li>좌우로 옮겨 떨어뜨립니다. 마우스로 짚은 곳 · 손가락을 뗀 곳 · ← → 와 Space.</li><li>학설 하나는 네 조각입니다. <b>그림 · 이름 · 원문 · 책.</b> 같은 학설끼리 닿으면 붙어서 커지고, 모인 만큼 테두리가 칠해집니다.</li><li>넷이 다 모이면 터지면서 둘레를 밀어내고, 약장 서랍이 채워집니다. 잇달아 붙으면 점수가 불어납니다.</li><li>다른 학설끼리는 붙지 않을 뿐, 잃는 것은 없습니다. 점선 위로 쌓이면 끝납니다${CP.TIER[G.tier].soft ? '. 입문에서는 넘쳐도 끝나지 않습니다' : ''}.</li></ul><div class="foot"><button class="btn big" data-act="close" data-k="ok">시작</button></div>`); }
function pause() { K.open('cpause', `<h2>잠깐 멈춤</h2><p>${G.S.score}점 · ${G.S.done.length} / ${G.S.T.goal} 완성</p><div class="foot"><button class="btn big" data-act="close" data-k="ok">계속하기</button><button class="btn" data-act="c:start" data-tier="${G.tier}" data-k="new">새 단지</button><button class="btn" data-act="home" data-k="home">셋 고르기</button></div>`); }
function shell() {
  $('#gC').innerHTML = `<div class="cw"><header class="bar ch"><button class="mini" data-act="home" data-k="home">←<span class="w9"> 셋 고르기</span></button><b>환약 단지</b><span class="tn">${K.TIER[G.tier].name}</span><span class="sp"></span><span id="cScore2"></span><button class="mini" data-act="c:how" data-k="how" aria-label="하는 법">?<span class="w9"> 하는 법</span></button><button class="mini" data-act="book" data-k="book">학설첩</button><button class="mini snd" data-act="sound" data-k="sound">${K.db.sound ? '소리 켬' : '소리 끔'}</button></header>
  <aside class="cl"><div id="cScore"></div><div class="nx"><i>다음</i><canvas></canvas></div><div id="cBoxes"></div></aside><div id="cBox"><canvas id="cCv" aria-label="환약 단지"></canvas></div>
  <aside class="cr"><div class="cc"><div id="cCur"></div><button class="btn" id="cHint" data-act="c:hint" data-k="hint"></button><div class="nx nxm"><i>다음</i><canvas></canvas></div></div><div id="cSheet"></div></aside></div>`;
  cv = $('#cCv'); cx = cv.getContext('2d');
  const mv = e => { const r = cv.getBoundingClientRect(), k = r.width / (G.S.W + off.x * 2); G.x = Math.max(CP.R[1], Math.min(G.S.W - CP.R[1], (e.clientX - r.left) / k - off.x)); };
  cv.addEventListener('pointerdown', e => { mv(e); G.down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 못 잡아도 된다 */ } }); cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', e => { if (!G.down) return; G.down = false; mv(e); drop(); }); cv.addEventListener('pointercancel', () => { G.down = false; });
}
// 컨트롤러: 왼쪽 스틱 · 방향 단추로 옮기고 오른쪽 단추(A)로 떨어뜨린다. 위 단추(X)는 귀띔
function pad() {
  G.ax = 0; const ps = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; const p = ps.find(q => q.mapping === 'standard') || ps[0]; if (!p) return; const b = i => !!(p.buttons[i] && p.buttons[i].pressed), a = p.axes[0] || 0;
  G.ax = Math.abs(a) > .22 ? a : (b(15) ? .8 : 0) - (b(14) ? .8 : 0); const A = b(1) || b(13), X = b(3); if (A && !G.pa) drop(); if (X && !G.px) hint(); G.pa = A; G.px = X;
}
Object.assign(K.act, { 'c:start': b => start(+b.dataset.tier), 'c:hint': hint, 'c:how': how, 'c:more': () => { G.over = false; K.shut(); } });
document.addEventListener('keydown', e => { if (K.now !== 'gC' || !$('#ov').hidden) return; if (e.key === 'ArrowLeft') G.keys.l = true; else if (e.key === 'ArrowRight') G.keys.r = true; else if ((e.key === ' ' || e.key === 'ArrowDown') && !e.repeat) { e.preventDefault(); drop(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); pause(); } else if (e.key === 'h') hint(); });
document.addEventListener('keyup', e => { if (e.key === 'ArrowLeft') G.keys.l = false; if (e.key === 'ArrowRight') G.keys.r = false; });
addEventListener('resize', () => { if (G.S) { fit(); side(); } }); if (document.fonts) document.fonts.ready.then(() => { sprites.clear(); if (G.S) side(); });
K.C = { start, G, tick, drop, sprite, pause: off2 => { G.last = 0; if (off2) G.keys = {}; }, playing: () => !!G.S && $('#ov').hidden && !G.S.over, pad: { ctx: () => 'c', pick: () => null, back: () => G.S && !G.S.over ? pause : null, on: {} } };
})();
