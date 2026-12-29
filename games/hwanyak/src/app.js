/* 환약 단지 — 화면과 조작. 규칙과 물리는 core.js(CP), 환약 그림은 pill.js(PILL), 학설 자료와 기록은 ../matgo/src/lib.js(K) */
'use strict';
const SAVE = 'hwanyak.v1', TOP = 112, BOT = 26, WHO = ['toad', 'magpie', 'turtle', 'fox', 'tiger'], KNOB = ['', '나무', '구리', '은', '금'], AIDS = ['빛깔과 그림', '그림', '외우는 말', '도움 없음'];
const db = { lvMode: 'auto', lv: 1, run: 0, cue: {}, box: {}, ph: {}, best: {}, n: 0, full: 0, served: 0, seen: 0, sound: true, read: true, buzz: true, aBelow: false };
try { Object.assign(db, JSON.parse(localStorage.getItem(SAVE) || '{}')); if (!localStorage.getItem(SAVE) && K.old && K.old.c && K.old.c.box) Object.keys(K.old.c.box).forEach(id => { if (K.by[id]) db.box[id] = [1, 1]; }); } catch (e) { /* 저장이 막힌 창에서도 그대로 논다 */ }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(db)); } catch (e) { /* 위와 같다 */ } };
const G = { S: null, run: false, x: 250, ovId: '', ovShut: true, keys: {}, cue: {}, hue: {}, slip: {}, sheet: null, got: [], up: {}, cool: 0, glow: 0, ax: 0, raf: 0, last: 0, over: false };
const NOW = Math.floor(Date.now() / 6e4), narrow = () => innerWidth < 900 || innerHeight < 580, wideLow = () => innerHeight < 580 && innerWidth >= 600;
const level = () => db.lvMode === 'auto' ? db.lv : db.lvMode, KIN = { 1: '그림', 2: '이름', 4: '원문', 8: '책' };
const W = JU.wait, stK = id => { const c = K.by[id]; return ['hs/' + id, `${c.who.han} · ${K.CAMP[c.camp].topic} · ${c.tag}`]; };
const phOf = id => K.by[id].ph[(G.S && G.S.ph[id]) || 0];

// ---------- 도움이 빠지는 차례 ----------
//   0 빛깔과 그림 · 1 그림 · 2 외우는 말(들었을 때) · 3 없음. 놓친 짝 없이 한 알을 채우면 다음에 나올 때 한 단 빠지고, 놓치면 바로 한 단 돌아온다
//   쉰 지 오래되면 한 단 돌아온다. 난이도를 직접 고르면 모든 학설이 그 단이다(처음 보는 것과 지난번 놓친 것만 빛깔과 그림이 붙는다)
const REST = [3, 6, 14, 30];                                // 그 단에서 며칠 쉬면 한 단 돌아오나
function cueOf(id) {
  if (db.lvMode !== 'auto') { const r = K.know(id); return K.isNew(id) || (r[1] && !r[3]) ? 0 : db.lvMode - 1; }
  const z = db.cue[id]; return z ? Math.max(0, z[0] - (NOW - z[1] > REST[z[0]] * 1440 ? 1 : 0)) : 0;
}

// ---------- 그리기 ----------
let cv, cx, scale = 1, off = { x: 22 };
const hang = r => -(TOP - r - 20);                          // 들고 있는 환약의 높이(가운데)
const spr = (p, r) => p.honey ? PILL.honey(r, scale) : PILL.sprite(p.id, G.S.ph[p.id] || 0, p.m, r, scale, G.cue[p.id] || 0, G.hue[p.id] || 0);
function ball(p, x, y, r, o = {}) {
  const full = p.tr || r, c = spr(p, full), w = c.width / scale * r / full, sq = o.sq || 0; cx.save(); cx.translate(x, y); if (o.big) cx.scale(o.big, o.big); if (sq) cx.scale(1 + .13 * sq, 1 - .13 * sq); if (o.a !== undefined) cx.globalAlpha = o.a;
  if (o.glow) { cx.beginPath(); cx.arc(0, 0, r + 5 + Math.sin(performance.now() / 110) * 2.5, 0, 7); cx.strokeStyle = '#ff9d2e'; cx.lineWidth = 6; cx.stroke(); }
  cx.drawImage(c, -w / 2, -w / 2, w, w); if (o.shine) { cx.globalAlpha = o.shine; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); } cx.restore();
}
// 떨어뜨리면 처음 닿을 자리
function lands(x, r) { const S = G.S; let y = S.H - r, on = null; S.balls.forEach(b => { const R = b.r + r, dx = Math.abs(b.x - x); if (dx < R) { const t = b.y - Math.sqrt(R * R - dx * dx); if (t < y) { y = t; on = b; } } }); return { y, on }; }
function frame() {
  const S = G.S; if (!S) return; const w = S.W, H = S.H, d = scale; cx.setTransform(d, 0, 0, d, off.x * d, TOP * d); cx.clearRect(-off.x, -TOP, w + off.x * 2, H + TOP + BOT);
  // 상 위의 그림자 · 단지 안
  cx.fillStyle = 'rgba(60,32,10,.28)'; cx.beginPath(); cx.ellipse(w / 2, H + 14, w * .52, 11, 0, 0, 7); cx.fill();
  const gr = cx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f7eed9'); gr.addColorStop(1, '#e3cfa6'); cx.fillStyle = gr; cx.beginPath(); cx.roundRect(-3, 0, w + 6, H + 3, [4, 4, 26, 26]); cx.fill();
  const sd = cx.createLinearGradient(0, 0, w, 0); sd.addColorStop(0, 'rgba(95,55,20,.22)'); sd.addColorStop(.09, 'rgba(95,55,20,0)'); sd.addColorStop(.91, 'rgba(95,55,20,0)'); sd.addColorStop(1, 'rgba(95,55,20,.22)'); cx.fillStyle = sd; cx.beginPath(); cx.roundRect(-3, 0, w + 6, H + 3, [4, 4, 26, 26]); cx.fill();
  const hot = CP.danger(S), beat = hot > .75 ? .5 + .5 * Math.sin(performance.now() / 130) : 0; cx.strokeStyle = hot > .75 ? `rgba(200,50,40,${.45 + beat * .5})` : 'rgba(120,85,45,.36)'; cx.setLineDash([7, 7]); cx.lineWidth = 2 + beat; cx.beginPath(); cx.moveTo(0, CP.LINE); cx.lineTo(w, CP.LINE); cx.stroke(); cx.setLineDash([]);
  if (!S.over && S.cur) {
    const p = S.cur, r = CP.radius(S, p), x = Math.max(r, Math.min(w - r, G.x)), k = G.cool <= 0 ? 1 : Math.max(0, 1 - G.cool / .42), z = lands(x, r), pair = z.on && !p.honey && z.on.id === p.id && (G.cue[p.id] || 0) < 2, c = pair ? K.CAMP[K.by[p.id].camp].col : 'rgba(90,55,25,.42)';
    cx.strokeStyle = 'rgba(90,55,25,.28)'; cx.lineWidth = 2; cx.setLineDash([3, 8]); cx.beginPath(); cx.moveTo(x, hang(r) + r); cx.lineTo(x, z.y - r); cx.stroke(); cx.lineWidth = pair ? 4 : 2; cx.strokeStyle = c; cx.setLineDash(pair ? [] : [5, 6]); cx.beginPath(); cx.arc(x, z.y, r - 1, 0, 7); cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = '#7a4a26'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x, -TOP); cx.lineTo(x, hang(r) - r - 8); cx.stroke(); cx.fillStyle = '#9c6337'; cx.strokeStyle = '#4d2c14'; cx.lineWidth = 2; cx.beginPath(); cx.roundRect(x - 15, hang(r) - r - 15, 30, 13, 5); cx.fill(); cx.stroke();
    if (k > .02) ball(p, x, hang(r), r, { a: k, big: .55 + .45 * k });
  }
  S.balls.slice().sort((a, b) => a.r - b.r).forEach(b => { const q = b.pop ? Math.max(0, 1 - (b.pop - S.t) / .42) : 0; ball(b, b.x, b.y, b.r, { sq: b.sq, big: b.pop ? 1 + q * q * .16 : 0, glow: (G.glow > 0 && !S.cur.honey && b.id === S.cur.id) || (G.mark === b.id && G.markT > 0), shine: q * .8 }); });
  cx.strokeStyle = '#6b3c1d'; cx.lineWidth = 12; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(-8, -8); cx.lineTo(-8, H - 18); cx.quadraticCurveTo(-8, H + 9, 20, H + 9); cx.lineTo(w - 20, H + 9); cx.quadraticCurveTo(w + 8, H + 9, w + 8, H - 18); cx.lineTo(w + 8, -8); cx.stroke();
  cx.strokeStyle = '#b57a4a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-10.5, -6); cx.lineTo(-10.5, H - 18); cx.stroke(); cx.strokeStyle = '#8a5228'; cx.lineWidth = 9; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-14, -7); cx.lineTo(-3, -7); cx.moveTo(w + 3, -7); cx.lineTo(w + 14, -7); cx.stroke(); cx.lineCap = 'butt';
}
const at = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / (G.S.W + off.x * 2); return { x: r.left + (x + off.x) * k, y: r.top + (y + TOP) * k }; };
function fit() {
  if (!G.S || $('#scrGame').hidden) return; const box = $('#cBox'), w = G.S.W + off.x * 2, h = G.S.H + TOP + BOT, k = Math.min(box.clientWidth / w, box.clientHeight / h), dpr = Math.min(3, devicePixelRatio || 1);
  cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; scale = Math.max(.2, k * dpr); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale); PILL.clear(); frame();
}

// ---------- 한 단지 ----------
const begin = name => ST.begin('hwanyak', { mode: K.LEVEL[G.lv], name, n: 1, level: K.LEVEL[G.lv] });
function start() {
  const lv = level(), seed = window.__seed || Math.floor(Math.random() * 1e9), rng = CP.rng(seed), phone = narrow() && !wideLow();
  Object.assign(G, { cue: {}, hue: {}, hn: 0, slip: {}, sheet: null, got: [], up: {}, ups: [], news: [], cool: 0, glow: 0, mark: null, markT: 0, hinted: null, booked: false, bow: null, newAsk: false, frz: 0, over: false, fin: false, fitted: false, hold: 0, last: 0, keys: {}, ax: 0, lv }); db.n++; save();
  shell(); shut(); $('#scrTitle').hidden = true; $('#scrGame').hidden = false; $('#app').classList.add('play'); off.x = phone ? 14 : 22;
  let jar = null; if (phone) { const h = $('#cBox').clientHeight, w = $('#cBox').clientWidth, k = w / (CP.SMALL.W + off.x * 2); jar = Object.assign({}, CP.SMALL, { H: Math.max(380, Math.min(560, Math.round(h / k - TOP - BOT))) }); }
  G.S = CP.make(K.claims.map(c => ({ id: c.id, w: c.w })), lv, rng, { need: id => K.need(id) * (1.25 - Math.min(3, (db.cue[id] || [0])[0]) * .18), near: K.near, phrase: id => K.phrase(id, rng), jar });
  G.x = G.S.W / 2; begin('새 단지');
  fit(); events(true); PD.ctx = null; PD.sync(); JU.play('pot', { g: .4 }); JU.feel('land'); $$('.cl .card,.cr .card').forEach((e, i) => JU.enter(e, { y: 16, ms: 240, delay: i * 50 }));
  if (!db.seen) { db.seen = 1; save(); how(); G.intro = true; } G.run = true; cancelAnimationFrame(G.raf); if (!JU.fast) G.raf = requestAnimationFrame(loop);
}
function loop(t) {
  if (!G.run || !G.S) return; G.raf = requestAnimationFrame(loop); const dt = Math.min(.034, G.last ? (t - G.last) / 1000 : .016); G.last = t; if (!$('#ov').hidden || PD.held()) { G.last = 0; return; }
  stick(); if (G.frz > 0) G.frz -= dt; else tick(dt); frame();
}
function tick(dt) {
  const S = G.S; if (!S || S.over) return; const v = (G.keys.r ? 1 : 0) - (G.keys.l ? 1 : 0) + G.ax, r = CP.radius(S, S.cur); if (v) G.x = Math.max(r, Math.min(S.W - r, G.x + v * 470 * dt));
  G.cool -= dt; G.glow -= dt; G.markT -= dt; if (G.bow && S.t > G.bow.till) { G.bow = null; side(); } CP.step(S, dt); S.balls.forEach(b => { b.sq = Math.max(0, b.sq - dt * 4.5); }); events();
}
const playing = () => !!G.S && !G.S.over && $('#ov').hidden && !G.over && !G.fin;      // fin: 다 채워 끝 창을 기다리는 동안
function drop() { const S = G.S; if (!playing() || G.cool > 0) return; const p = at(G.x, 0); CP.drop(S, G.x, hang(CP.radius(S, S.cur))); G.cool = .42; G.glow = 0; JU.play('dropit'); JU.feel('dropit', { on: p.x }); side(); }
function change() { if (!playing() || G.cool > 0) return; if (CP.swap(G.S)) { G.glow = 0; JU.play('grip'); JU.feel('grip'); side(); JU.punch($('#cCur'), { s: 1.03 }); } }
function shakeIt() { const S = G.S; if (!playing()) return; if (!CP.shake(S)) { if (!S.shakes) toast('흔들기를 다 썼습니다. 셋을 채울 때마다 한 번 늘어납니다.'); return; } JU.play('rattle'); JU.feel('rattle'); JU.shake($('#cBox'), { power: 13, ms: 620 }); side(); }
function peek() { const S = G.S; if (!playing() || !S.peek || S.cur.honey || (G.cue[S.cur.id] || 0) < 3 || G.hinted === S.cur.id) return; S.peek--; G.hinted = S.cur.id; G.glow = 3; ST.hint('귀띔'); JU.play('bell', { g: .12 }); JU.feel('tap'); if (!CP.mates(S, S.cur.id).length) toast('단지에 아직 짝이 없습니다. 빈자리에 놓으세요.'); side(); }

// ---------- 일어난 일 ----------
function events(first) {
  const S = G.S, ev = S.ev.splice(0); if (!ev.length) return; let redraw = !!first;
  for (const e of ev) {
    if (e.k === 'enter') { G.cue[e.id] = cueOf(e.id); G.hue[e.id] = G.hn++; G.slip[e.id] = 0; if (K.isNew(e.id)) G.news.push(e.id); redraw = true; }
    else if (e.k === 'land') { const k = Math.min(1, e.v / 1300), p = at(e.b.x, 0); JU.play('land', { k, r: (S.R[4] - e.b.r) / 160 }); if (e.b.mine && k > .3) JU.feel('land', { k: .4 + k * .6, on: p.x }); }
    else if (e.k === 'ask') { redraw = true; if (!first) G.newAsk = true; }
    else if (e.k === 'merge') joined(e), redraw = true;
    else if (e.k === 'miss') missed(e), redraw = true;
    else if (e.k === 'burst') filled(e), redraw = true;
    else if (e.k === 'order') served(e), redraw = true;
    else if (e.k === 'sweep') { JU.play('scoop'); JU.feel('scoop'); toast(S.spare > 90 ? '넘치기 전에 맨 위를 덜어 냈습니다. 끝나지 않으니 계속하세요.' : `맨 위를 덜어 냈습니다. ${S.spare ? `${S.spare}번 남았습니다.` : '다음에 넘치면 끝납니다.'}`, 2600); JU.shake($('#cBox'), { power: 6 }); redraw = true; }
    else if (e.k === 'clear') { redraw = true; G.fin = true; const run = S; W(700).then(() => { if (G.S === run) { JU.play('full'); JU.feel('full'); finale(); } return W(900); }).then(() => { if (G.S === run) done(true); }); }
    else if (e.k === 'over') { JU.play('spill'); JU.feel('spill'); JU.shake($('#cBox'), { power: 12, ms: 420 }); const run = S; W(900).then(() => { if (G.S === run) done(false); }); }
  }
  if (redraw) side();
}
function joined(e) {
  const S = G.S, p = at(e.b.x, e.b.y), id = e.b.id, c = K.by[id], camp = K.CAMP[c.camp]; JU.play('join', { n: e.n, combo: e.combo }); JU.feel('join' + e.n, { on: p.x }); JU.burst(p.x, p.y, { n: 8 + e.n * 4, colors: [camp.col, '#f4d58a', '#fff'], speed: 190 + e.n * 45, size: 4, life: 460 }); if (e.n > 2) JU.ring(p.x, p.y, { r: 46 + e.n * 12, color: camp.col, life: 360 });
  if (e.honey) { JU.play('honey'); JU.feel('honey', { on: p.x }); } if (e.n === 4) JU.play('swell', { at: .06 }); G.frz = [0, 0, .02, .05, .07][e.n];
  JU.float(p.x, p.y - 30 * JU.unit(), `<b>+${e.pt}</b>${e.combo > 1 ? `<small>${e.combo}번 잇달아</small>` : ''}`, { cls: 'pt' });
  if (e.first && !e.dup) { const cue = G.cue[id], aided = cue < 3 || G.hinted === id || G.booked; K.rec(id, true, aided, S.ph[id]); ST.ask({ right: [stK(id)], hint: aided, q: KIN[e.add], a: `${c.who.han} ${CP.bits(e.b.m) - 1}조각` }); G.hinted = null; G.booked = false; }
  G.sheet = id; G.pop = true;
}
// 놓친 짝: 벌은 없다. 짝이 잠깐 빛나고, 그 학설의 도움이 한 단 돌아온다
function missed(e) {
  const id = e.b.id; if (!CP.mates(G.S, id).includes(e.mate)) return; const p = at(e.mate.x, e.mate.y); G.mark = id; G.markT = 1.6; G.slip[id]++; if (G.cue[id] > 0) G.cue[id]--; K.rec(id, false); if (db.lvMode === 'auto') db.cue[id] = [G.cue[id], NOW]; save(); G.sheet = id; G.pop = true;
  ST.ask({ wrong: [stK(id)], q: KIN[e.b.m] || '환약', a: '짝을 지나침' }); JU.play('slip'); JU.feel('slip', { on: p.x });
}
function filled(e) {
  const S = G.S, id = e.id, p = at(e.b.x, e.b.y), c = K.by[id], camp = K.CAMP[c.camp], cue = G.cue[id], was = (db.box[id] || [0, 0])[0], key = id + '#' + e.ph; JU.play('burst', { combo: e.combo }); JU.feel('burst', { on: p.x }); G.frz = .09; JU.flash('#fff3cf', { a: .3 }); JU.ring(p.x, p.y, { r: 170, color: camp.col, size: 9 }); JU.ring(p.x, p.y, { r: 110, color: '#ffd970', size: 5 }); JU.burst(p.x, p.y, { n: 40, colors: [camp.col, '#ffd970', '#fff', '#f29a7a'], speed: 520, size: 7, life: 760 }); JU.shake($('#cBox'), { power: 8 + Math.min(6, e.combo * 1.5), ms: 300 });
  JU.float(p.x, p.y - 58 * JU.unit(), `<b>${esc(c.who.ko)} 채움 +${e.pt}</b>`, { cls: 'pt fl' }); db.box[id] = [Math.max(was, cue + 1), (db.box[id] || [0, 0])[1] + 1]; db.ph[key] = (db.ph[key] || 0) + 1; if (cue + 1 > was) { G.up[id] = [was, cue + 1]; }
  const next = G.slip[id] ? cue : Math.min(3, cue + 1); if (db.lvMode === 'auto' || next > (db.cue[id] || [0])[0]) db.cue[id] = [next, NOW]; save(); G.got.unshift(id); G.sheet = id; G.pop = true; G.full = true; slip(id, e.ph); speak(id); if (e.shake && !narrow()) toast('셋을 채워 흔들기가 한 번 늘었습니다.', 1600);
}
function served(e) { const f = $('#cAsk .fc'), p = f && f.offsetParent ? JU.mid(f) : at(e.b.x, e.b.y); db.served++; save(); JU.play('order', { at: .12 }); JU.feel('order', { at: .12, on: p.x }); JU.burst(p.x, p.y, { n: 22, shape: 'coin', colors: ['#e8b84a', '#c98f2a', '#f6d98a'], size: 7, speed: 420, life: 900, grav: 1100 }); G.bow = { w: WHO[(G.S.orders - 1) % 5], till: G.S.t + 1.3, pt: e.pt }; const t = `손님이 찾던 약 +${e.pt}점 · 꿀환 한 알`, b = $('#slip'); if (b && b.classList.contains('on')) b.lastElementChild.insertAdjacentHTML('beforeend', `<em>${t}</em>`); }
// 휴대폰에서는 오른쪽 칸이 없다: 채운 학설 한 줄이 위에 잠깐 펼쳐진다
function slip(id, ph) { const b = $('#slip'); if (!b || !narrow()) return; hush(); const c = K.by[id], p = K.CAMP[c.camp], f = c.ph[ph]; b.style.setProperty('--c', p.col); b.innerHTML = `${icon(c.ic)}<span><b>${K.name(c)} ${K.badge(c)}</b><span class="q">${rb(f.han.join(''), f.ko.join(''))}</span><i>${K.say(c)}</i></span>`; b.classList.add('on'); JU.enter(b, { y: -24, ms: 200 }); clearTimeout(G.slipT); G.slipT = setTimeout(() => b.classList.remove('on'), 3200); }
// 외우는 말을 소리 내어 읽는다(브라우저의 읽어 주는 목소리)
function speak(id) { if (!db.read || !db.sound || JU.fast || !window.speechSynthesis) return; try { const c = K.by[id], t = (c.say || []).map(x => x[0]).join('').replace(/[\u3400-\u9fff\uf900-\ufaff()]/g, '').replace(/\s*[=+]\s*/g, ', ').replace(/\s+/g, ' ').trim(), u = new SpeechSynthesisUtterance(`${c.who.ko}. ${t || c.tag}.`); u.lang = 'ko-KR'; u.rate = 1.05; u.volume = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* 목소리가 없는 브라우저 */ } }

// ---------- 옆 칸 ----------
const dots = (n, of) => `<span class="dts">${Array.from({ length: of }, (_, i) => `<u class="${i < n ? 'on' : ''}"></u>`).join('')}</span>`;
function big(p) { const S = G.S; if (p.honey) return '<b class="ko">꿀환</b>'; const c = K.by[p.id], f = phOf(p.id); return p.m === 1 ? `${icon(c.ic)}<b class="ko">${esc(c.tag)}</b>` : p.m === 2 ? K.rows({ han: [c.who.han], ko: [c.who.ko] }, 'nm') : p.m === 4 ? K.rows(f) : f.brow ? K.rows(f.brow, 'bw') : `<b class="ko">${HN.annot(f.m)}</b>`; }
function mini(canvas, p) { const s = canvas.clientWidth * Math.min(3, devicePixelRatio || 1); if (!s) return; const r = CP.radius(G.S, p), k = s / (r * 2 + 18), c = p.honey ? PILL.honey(r, k) : PILL.sprite(p.id, G.S.ph[p.id] || 0, p.m, r, k, G.cue[p.id] || 0, G.hue[p.id] || 0); canvas.width = canvas.height = Math.round(s); canvas.getContext('2d').drawImage(c, 0, 0, s, s); }
function side() {
  const S = G.S; if (!S) return; const p = S.cur, c = p.honey ? null : K.by[p.id], cue = p.honey ? 3 : G.cue[p.id] || 0, told = c && (cue < 3 || G.hinted === p.id);
  // 손님
  if (G.bow) { const e = $('#cAsk'); if (!G.bow.on) { G.bow.on = true; e.innerHTML = `${FACE(G.bow.w, 'up')}<div><i>손님</i><p><b>바로 이 약이오!</b><br><span class="tip">+${G.bow.pt}점 · 꿀환 한 알</span></p></div>`; e.classList.remove('hot'); JU.punch(e, { s: 1.05 }); } }
  else if (S.order) { const o = K.by[S.order], f = phOf(S.order), t = K.TOPIC[o.t], e = $('#cAsk'), w = WHO[S.orders % 5]; e.innerHTML = `${FACE(w)}<div><i>손님이 찾는 약</i><p>${rb(t.han, t.ko)} <b>${HN.annot(f.m)}</b></p></div>${(G.cue[S.order] || 0) < 2 ? icon(o.ic) : ''}`; e.style.setProperty('--c', K.CAMP[o.camp].col); e.classList.toggle('hot', !p.honey && p.id === S.order && cue < 2); if (G.newAsk) { G.newAsk = false; JU.play('ask'); JU.enter(e, { x: -26, y: 0, ms: 260 }); } }
  $('#cScore').innerHTML = `<div class="sc"><b>${S.score}</b>점</div><div class="gl"><span><b>${Math.min(S.done.length, 99)}</b>${S.clear ? '가지 채움' : ` / ${S.T.goal} 채움`}</span>${S.clear ? '' : dots(S.done.length, S.T.goal)}</div>`;
  $$('.nxc').forEach(k => mini(k, S.nxt)); $('#bShake').innerHTML = `흔들기 <small>${S.shakes}</small><kbd class="padonly">X</kbd>`; $('#bShake').disabled = !S.shakes; const h = $('#bPeek'); h.hidden = !S.T.peek; h.disabled = !S.peek || told || p.honey; h.innerHTML = `귀띔 <small>${S.peek}</small><kbd class="padonly">L</kbd>`; const sp = $('#cSpare'); if (sp) sp.innerHTML = S.spare > 90 ? '넘쳐도 끝나지 않습니다' : `넘치면 덜어 내기 <b>${S.spare}</b>번`;
  // 든 환약
  $('#cCur').innerHTML = p.honey ? '<i>지금 든 것</i><div class="bg"><b class="ko">꿀환</b></div><p>아무 환약에나 붙어 빈 조각 하나를 채웁니다.</p>' : `<i>지금 든 환약 · <b>${KIN[p.m]}</b></i><div class="bg">${big(p)}</div>${told ? `<p>${cue < 2 && p.m !== 1 ? icon(c.ic) : ''}<span>${K.say(c)}</span></p>` : '<p class="q">같은 학설에 붙이세요.</p>'}`; $('#cCur').style.setProperty('--c', c ? K.CAMP[c.camp].col : '#c98f2a');
  // 방금 붙인 학설
  const id = G.sheet, nw = G.news[0], box = $('#cSheet'); if (id) { box.innerHTML = `<p class="ct">${G.full ? '채운 학설' : G.markT > 1 && G.mark === id ? '짝을 지나쳤습니다' : '방금 붙인 학설'}</p>` + K.sheet(id, { cls: 'sm' + (G.full ? ' full' : ''), i: S.ph[id] === undefined ? 0 : S.ph[id] }); if (G.pop) { JU.enter(box.lastElementChild, { x: 18, y: 0, ms: 200 }); } } else box.innerHTML = nw ? `<p class="ct">처음 나온 학설</p>${G.news.slice(0, 2).map(x => K.sheet(x, { cls: 'sm', i: S.ph[x] })).join('')}` : ''; G.pop = G.full = false;
}
function shell() {
  $('#scrGame').innerHTML = `<div class="cw"><header class="ch"><button class="mini" data-act="quit" data-k="quit">그만</button><b class="nm">환약 단지</b><span class="tn">${K.LEVEL[G.lv]}</span><span class="sp"></span><button class="mini" data-act="book" data-k="book">학설첩<kbd class="padonly">+</kbd></button><button class="mini" data-act="how" data-k="how">놀이법<kbd class="padonly">−</kbd></button><button class="mini wd" data-act="read" data-k="read">읽기 켬</button><button class="mini wd" data-act="sound" data-k="snd">소리 켬</button></header>
  <aside class="cl"><div id="cAsk" class="card"></div><div id="cScore" class="card"></div><div class="card nx"><i>다음</i><canvas class="nxc"></canvas><button class="btn" id="bSwap" data-act="change" data-k="swap2">바꿔 들기<kbd class="padonly">Y</kbd></button></div><div class="tl"><button class="btn" id="bShake" data-act="shake" data-k="shake"></button><button class="btn" id="bPeek" data-act="peek" data-k="peek"></button></div><p id="cSpare"></p><p id="cMsg" aria-live="polite"></p></aside>
  <div id="cBox"><canvas id="cCv" aria-label="환약 단지"></canvas></div>
  <aside class="cr"><div id="cCur" class="card"></div><div id="cSheet"></div></aside><div id="slip" aria-hidden="true"></div></div>`;
  marks(); cv = $('#cCv'); cx = cv.getContext('2d');
  const mv = e => { const r = cv.getBoundingClientRect(), k = r.width / (G.S.W + off.x * 2), q = CP.radius(G.S, G.S.cur); G.x = Math.max(q, Math.min(G.S.W - q, (e.clientX - r.left) / k - off.x)); };
  cv.addEventListener('pointerdown', e => { if (!G.S) return; mv(e); G.down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 못 잡아도 된다 */ } }); cv.addEventListener('pointermove', e => { if (G.S && (e.movementX || e.movementY || G.down)) mv(e); }); cv.addEventListener('pointerup', e => { if (!G.down) return; G.down = false; mv(e); drop(); }); cv.addEventListener('pointercancel', () => { G.down = false; });
}

// ---------- 한 단지의 끝 ----------
function done(ok) {
  const S = G.S; if (!S || (G.over && G.ovId === 'end')) return; G.over = true; const lv0 = db.lv, best = S.score > (db.best[G.lv] || 0); if (best) db.best[G.lv] = S.score; if (ok) db.full++;
  if (db.lvMode === 'auto' && !G.fitted) { const z = CP.fit(db.lv, db.run, { clear: ok, over: !ok, done: S.done.length, goal: S.T.goal, drops: S.drops }); db.lv = z.lv; db.run = z.run; G.fitted = true; } save(); ST.end(ok || S.clear ? 'clear' : 'loss', { points: S.score });
  const left = uniq(S.balls.filter(b => !b.honey).map(b => b.id)).sort((a, b) => CP.bits(S.balls.find(x => x.id === b).m) - CP.bits(S.balls.find(x => x.id === a).m)), ids = uniq(S.done), ups = ids.filter(id => G.up[id]), say = db.lvMode !== 'auto' ? '' : db.lv > lv0 ? `잘 채워서 다음 단지는 「${K.LEVEL[db.lv]}」입니다.` : db.lv < lv0 ? `다음 단지는 한 단 내려 「${K.LEVEL[db.lv]}」입니다.` : '';
  open('end', `<div class="eh">${FACE(WHO[S.orders % 5], ok || S.clear ? 'up' : 'down')}<div><h2>${ok ? `학설 ${S.done.length}가지를 다 채웠습니다` : S.clear ? `단지가 찼습니다. 모두 ${S.done.length}가지를 채웠습니다` : `단지가 넘쳤습니다. ${S.done.length}가지를 채웠습니다`}</h2><p><b class="pts" id="ePts">${S.score}</b>점 ${best ? '<span class="nb">최고 기록</span>' : `<span class="fn">최고 ${db.best[G.lv]}점</span>`}<span class="fn">환약 ${S.drops}알 · 손님 ${S.orders} · 가장 길게 이은 것 ${S.best}번</span></p></div></div>
    ${say ? `<p class="won">${say}</p>` : ''}${ids.length ? `<h3>${ups.length ? '약장에 들어간 학설' : '채운 학설'} ${ids.length}</h3><div class="gotr">${ids.map(id => { const c = K.by[id], u = G.up[id]; return `<span class="k${(db.box[id] || [1])[0]}" style="--c:${K.CAMP[c.camp].col}">${icon(c.ic)}<b>${K.name(c)}</b><small>${HN.annot(c.ph[S.ph[id] || 0].m)}</small>${u ? `<em class="kn k${u[1]}">${u[0] ? KNOB[u[1]] + ' 손잡이' : '새 서랍'}</em>` : ''}</span>`; }).join('')}</div>` : ''}
    ${!ok && left.length ? `<h3>단지에 남은 학설 ${left.length}</h3><div class="grid2">${left.slice(0, 4).map(id => K.sheet(id, { cls: 'sm', i: S.ph[id] })).join('')}</div>` : ''}
    <div class="foot"><button class="btn big" data-act="start" data-k="again">새 단지</button>${ok ? '<button class="btn" data-act="more" data-k="more">이 단지 계속하기</button>' : ''}<button class="btn" data-act="title" data-k="title">약장 보기</button></div>`, { close: false, cls: 'wide' }); G.hold = JU.fast ? 0 : performance.now() + 500;
  JU.count($('#ePts'), 0, S.score, { ms: 700, sfx: 'tick', g: .04 }); $$('#ovBody .kn').forEach((e, i) => { W(260 + i * 90).then(() => { if (!e.isConnected) return; e.classList.add('in'); JU.slam(e, { from: 2, ms: 240, rot: -4 }); JU.play('stamp', { g: .2 }); }); });
}
// 다 채운 순간: 단지 어귀에서 엽전과 빛이 솟는다
function finale() { const S = G.S, p = at(S.W / 2, S.H * .38), cols = Object.values(K.CAMP).map(c => c.col); JU.flash('#ffe9a8', { a: .4, ms: 320 }); JU.float(p.x, p.y, '<b>다 채웠습니다</b>', { cls: 'pt fin', ms: 1500, rise: 90 }); for (let i = 0; i < 3; i++) W(i * 150).then(() => { if (G.S !== S) return; const q = at(S.W * (.2 + i * .3), S.H * .3); JU.ring(q.x, q.y, { r: 150, color: '#ffd970', size: 7 }); JU.burst(q.x, q.y, { n: 34, colors: cols.concat('#ffd970', '#fff'), speed: 560, size: 7, life: 900 }); JU.burst(q.x, q.y, { n: 10, shape: 'coin', colors: ['#e8b84a', '#c98f2a', '#f6d98a'], size: 8, speed: 520, life: 1000, grav: 1100 }); }); JU.shake($('#cBox'), { power: 9, ms: 420 }); }
function more() { G.over = G.fin = false; shut(); G.last = 0; begin('이어 채우기'); toast('넘칠 때까지 이어집니다. 점수도 그대로 쌓입니다.'); }

// ---------- 첫 화면: 약장 ----------
const uniq = a => Array.from(new Set(a));
const LVSAY = { auto: () => `지금은 「${K.LEVEL[db.lv]}」 단지입니다. 아는 학설부터 빛깔, 그림, 외우는 말이 차례로 빠지고, 놓치면 돌아옵니다.`, 1: () => '같은 학설은 빛깔이 같고 그림도 붙어 있습니다. 넘쳐도 끝나지 않습니다.', 2: () => '빛깔은 빠지고 그림만 붙습니다. 넘치면 두 번까지 덜어 냅니다.', 3: () => '그림도 빠지고, 환약을 들었을 때 외우는 말만 보입니다. 한 번 덜어 냅니다.', 4: () => '도움이 없고 헷갈리는 학설이 함께 돕니다. 넘치면 바로 끝납니다.' };
const goal = lv => CP.TIER[lv].goal - (narrow() && !wideLow() && lv > 2 ? 1 : 0);
function drawer(c) { const b = db.box[c.id] || [0, 0], full = c.ph.filter((f, i) => db.ph[c.id + '#' + i]).length; return `<button class="dr k${b[0]}" data-act="drawer" data-id="${c.id}" data-k="d-${c.id}" aria-label="${esc(c.who.ko)} ${b[0] ? KNOB[b[0]] + ' 손잡이' : '빈 서랍'}"><span class="lb">${b[0] ? icon(c.ic) : '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 24h20" stroke="#b9a47d" stroke-width="3" stroke-linecap="round"/></svg>'}<b>${rb(c.who.han, c.who.ko)}</b></span><span class="kb"></span><span class="pd">${c.ph.map((f, i) => `<u class="${i < full ? 'on' : ''}"></u>`).join('')}</span></button>`; }
function draw() {
  const ls = k => K.claims.filter(c => c.camp === k), got = K.claims.filter(c => db.box[c.id]).length, gold = K.claims.filter(c => (db.box[c.id] || [0])[0] === 4).length, ph = Object.keys(db.ph).length, all = K.claims.reduce((a, c) => a + c.ph.length, 0), lab = k => { const p = K.CAMP[k], t = K.TOPIC[k === 'sb' ? 'sb' : k === 'mm' ? 'mm' : 'sc'], l = ls(k); return `<span class="lab" style="--c:${p.col}">${rb(t.han, t.ko)}${t.han === '三焦' ? `<em>${rb(p.han, p.ko)}</em>` : ''}<i>${l.filter(c => db.box[c.id]).length}/${l.length}</i></span>`; };
  $('#cab').innerHTML = `<div class="crw"><div class="cg" style="--n:5">${lab('sb')}<div class="drs">${ls('sb').map(drawer).join('')}</div></div><div class="plq"><b>약장</b><p><span><b>${got}</b> / 26 서랍</span><span><b>${ph}</b> / ${all} 구절</span><span><b>${gold}</b> 금 손잡이</span></p><i>도움을 덜 받고 채울수록 손잡이가 나무 · 구리 · 은 · 금으로 바뀝니다.</i></div></div><div class="crw"><div class="cg" style="--n:5">${lab('no')}<div class="drs">${ls('no').map(drawer).join('')}</div></div><div class="cg" style="--n:5">${lab('yes')}<div class="drs">${ls('yes').map(drawer).join('')}</div></div></div><div class="crw"><div class="cg" style="--n:11">${lab('mm')}<div class="drs">${ls('mm').map(drawer).join('')}</div></div></div>`;
  const lv = level(); $('#mine').innerHTML = `<span><i>「${K.LEVEL[lv]}」 최고</i><b>${db.best[lv] || 0}<small>점</small></b></span><span><i>다 채운 단지</i><b>${db.full}<small>번</small></b></span><span><i>찾아온 손님</i><b>${db.served}<small>명</small></b></span>`;
  $('#lvRow').innerHTML = '<span class="lbl">난이도</span>' + [['auto', '맞춤'], [1, '입문'], [2, '쉬움'], [3, '보통'], [4, '어려움']].map(([v, n]) => `<button class="pill${String(db.lvMode) === String(v) ? ' on' : ''}" data-act="lv" data-lv="${v}" data-k="lv${v}">${n}</button>`).join(''); $('#lvNote').textContent = `${LVSAY[db.lvMode]()} 학설 ${goal(lv)}가지를 채웁니다.`; marks();
}
function marks() { $$('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $$('[data-act="read"]').forEach(b => { b.textContent = db.read ? '읽기 켬' : '읽기 끔'; }); $('#btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; }
function title() { if (G.S && !G.over) ST.end('quit', { points: G.S.score }); G.run = false; cancelAnimationFrame(G.raf); G.S = null; if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* 없는 브라우저 */ } shut(); $('#scrGame').hidden = true; $('#scrGame').innerHTML = ''; $('#scrTitle').hidden = false; $('#app').classList.remove('play'); draw(); PD.ctx = null; PD.sync(); }
function padNote(st) { const el = $('#padNote'); if (!el) return; el.innerHTML = st.on ? `${esc(st.name)} · ${st.flip ? '아래가 A, 오른쪽이 B' : '오른쪽이 A, 아래가 B'} · 왼쪽 스틱 옮기기 · A 떨어뜨리기 · Y 바꿔 들기 · X 흔들기 · L 귀띔` : st.blocked ? '' : '컨트롤러를 잇고 아무 단추나 누르면 바로 됩니다. 자판은 ← → 옮기기, Space 떨어뜨리기, C 바꿔 들기, S 흔들기.'; }

// ---------- 창 ----------
function open(id, html, o = {}) { hush(); G.ovId = id; G.ovShut = o.close !== false; const b = $('#ovBody'); b.className = 'panel ' + (o.cls || ''); b.innerHTML = html; $('#ov').hidden = false; b.scrollTop = 0; G.keys = {}; JU.enter(b, { y: 18, ms: 200 }); if (G.ovShut) { JU.play('paper', { g: .2 }); JU.feel('page'); } PD.sync(); }
function shut() { $('#ov').hidden = true; G.ovId = ''; $('#ovBody').innerHTML = ''; G.last = 0; PD.sync(); if (G.intro) { G.intro = false; if (playing() && !G.S.drops) begin('새 단지'); } }      // 처음 저절로 뜬 놀이법만 읽고 나가면 묻지 않게 판을 새로 연다
// 짧은 알림. 넓은 화면에서 노는 동안은 단지를 가리지 않게 왼쪽 칸 아래에 적는다
function toast(t, ms) { hush(); const e = G.S && $('#ov').hidden && $('#cMsg') && $('#cMsg').offsetParent ? $('#cMsg') : $('#toast'); e.textContent = t; e.classList.add('on'); if (e.id === 'cMsg') JU.enter(e, { x: -14, y: 0, ms: 180 }); G.tt = setTimeout(hush, ms || 1800); }
function hush() { clearTimeout(G.tt); $$('#toast,#cMsg').forEach(e => e.classList.remove('on')); }
function book(b) { if (playing()) { G.booked = true; ST.hint('학설첩'); } open('book', K.book((b && b.dataset && b.dataset.t) || (G.ovId === 'book' ? G.bkAt : '') || G.bkAt || 'sb'), { cls: 'wide' }); G.bkAt = (b && b.dataset && b.dataset.t) || G.bkAt || 'sb'; }
function pull(b) { const id = b.dataset.id, c = K.by[id], x = db.box[id], r = K.know(id); JU.play('drawer'); JU.feel('slide', { on: b }); open('drawer', `<div class="bar bkh"><h2>${esc(c.who.ko)}의 서랍</h2><span class="sp"></span><button class="btn" data-act="close" data-k="x">닫기</button></div>${K.sheet(id, { all: true })}<p class="fn">${x ? `${x[1]}번 채움 · ${KNOB[x[0]]} 손잡이 · 다음에 나올 때의 도움: ${AIDS[cueOf(id)]}` : '아직 채우지 않은 서랍입니다.'}${r[0] + r[2] ? ` · 이은 짝 ${r[0] + r[2]}` : ''}${r[1] ? ` · 놓친 짝 ${r[1]}` : ''}</p>`); }
function how() {
  const lv = G.S ? G.lv : level(), T = CP.TIER[lv], id = 'mm-son', pics = [1, 2, 4, 8, 15].map((m, i) => `<span><canvas class="hp" data-m="${m}"></canvas><i>${['그림', '이름', '원문', '책', '넷이 모이면'][i]}</i></span>`).join('');
  open('how', `<h2>환약 단지, 놀이법</h2><div class="hps">${pics}</div><ol class="how"><li>환약을 옮겨 떨어뜨립니다. <b>같은 학설</b>끼리 닿으면 붙어서 커지고, 넷이 다 모이면 터지면서 둘레를 밀어냅니다.</li><li>다른 학설끼리는 붙지 않습니다. 잃는 것은 없지만 단지가 찹니다${T.spare > 90 ? '. 입문에서는 넘쳐도 맨 위만 덜어 내고 계속합니다' : T.spare ? `. 점선까지 차면 맨 위를 덜어 내고, ${T.spare}번 다음에는 끝납니다` : '. 점선까지 차면 끝납니다'}.</li><li><b>손님이 찾는 약</b>을 채우면 100점과 <b>꿀환</b>을 받습니다. 꿀환은 아무 환약에나 붙어 빈 조각을 채웁니다.</li><li><b>바꿔 들기</b>는 다음 환약과 바꿉니다. <b>흔들기</b>는 단지를 흔들어 떨어진 짝을 붙입니다.</li></ol>
  <p class="fn">${db.lvMode === 'auto' ? '맞춤에서는 놓친 짝 없이 채운 학설부터 빛깔, 그림, 외우는 말이 차례로 빠집니다. 놓치면 바로 돌아옵니다.' : '처음 보는 학설과 지난번에 놓친 학설은 어느 난이도에서나 빛깔과 그림이 붙습니다.'} 채울 때마다 외우는 말을 읽어 줍니다. 「읽기」로 끕니다.</p><div class="foot"><button class="btn big" data-act="close" data-k="ok">${G.S ? '시작' : '알겠습니다'}</button></div>`);
  const paint = () => $$('#ovBody .hp').forEach(e => { const m = +e.dataset.m, s = e.clientWidth * Math.min(3, devicePixelRatio || 1), R = CP.sizes(1), r = R[CP.bits(m)], k = s / (R[4] * 2 + 18); if (!s) return; const c = PILL.sprite(id, 0, m, r, k, 0, 1); e.width = e.height = Math.round(s); e.getContext('2d').drawImage(c, (s - c.width) / 2, (s - c.height) / 2); }); paint(); if (document.fonts) document.fonts.ready.then(paint);
}

// ---------- 누르기 ----------
const ACT = {
  start, change, shake: shakeIt, peek, more, title, how, book, close: shut, drawer: pull,
  lv: b => { db.lvMode = b.dataset.lv === 'auto' ? 'auto' : +b.dataset.lv; save(); JU.play('wood', { g: .3 }); JU.feel('tap', { on: b }); draw(); PD.sync(); },
  quit: () => { if (!playing() || !G.S.drops) return title(); open('quit', `<h2>단지를 그만둘까요?</h2><p>채운 서랍은 그대로 남고, 이 단지는 통계에 「그만둠」으로 남습니다.</p><div class="foot"><button class="btn big" data-act="close" data-k="stay">이어 하기</button><button class="btn" data-act="title" data-k="leave">그만두기</button></div>`); },
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); if (db.sound) JU.play('join', { n: 3 }); else if (window.speechSynthesis) speechSynthesis.cancel(); marks(); }, read: () => { db.read = !db.read; save(); if (!db.read && window.speechSynthesis) speechSynthesis.cancel(); else speak(G.sheet || 'mm-son'); marks(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); if (db.buzz) JU.feel('join3'); marks(); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || (G.ovId === 'end' && performance.now() < G.hold)) return; JU.unlock(); const f = ACT[b.dataset.act]; if (f) f(b, e); if (G.S && b.blur && b.closest('#scrGame')) b.blur(); });
document.addEventListener('pointerdown', () => JU.unlock(), true);
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; JU.unlock(); const k = e.key;
  if (k === 'Escape') { if (!$('#ov').hidden) { if (G.ovShut) { e.preventDefault(); shut(); } } else if (G.S) ACT.quit(); return; }
  if (k === 'Enter' && !(document.activeElement && document.activeElement.closest('button,a'))) { const b = !$('#ov').hidden ? $('#ovBody .btn.big') : !G.S ? $('#btnStart') : null; if (b) { e.preventDefault(); if (!e.repeat) b.click(); return; } }
  if (!playing()) return; if (k === 'ArrowLeft') { G.keys.l = true; e.preventDefault(); } else if (k === 'ArrowRight') { G.keys.r = true; e.preventDefault(); } else if (k === ' ' || k === 'ArrowDown') { e.preventDefault(); if (!e.repeat) drop(); } else if (e.repeat) return; else if (k === 'c' || k === 'C') change(); else if (k === 's' || k === 'S') shakeIt(); else if (k === 'h' || k === 'H') peek();
});
document.addEventListener('keyup', e => { if (e.key === 'ArrowLeft') G.keys.l = false; if (e.key === 'ArrowRight') G.keys.r = false; });
addEventListener('blur', () => { G.keys = {}; });
addEventListener('resize', () => { if (G.S) { fit(); side(); } }); if (document.fonts) document.fonts.ready.then(() => { PILL.clear(); if (G.S) side(); });

// ---------- 컨트롤러: 왼쪽 스틱 · 방향 단추로 옮기고 A 로 떨어뜨린다(PD 는 단추 사이를 옮겨 다니는 틀이라 단지 앞에서는 여기서 바로 읽는다) ----------
function stick() {
  G.ax = 0; let ls; try { ls = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return; } const p = Array.from(ls || []).find(q => q && q.connected !== false && q.buttons); if (!p) { G.pa = false; return; }
  const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .55)), a = p.axes[0] || 0, k = Math.max(0, (Math.abs(a) - .16) / .84); G.ax = k ? Math.sign(a) * Math.pow(k, 1.5) * 1.5 : (b(15) ? .75 : 0) - (b(14) ? .75 : 0);
  const A = b(db.aBelow ? 0 : 1); if (A && !G.pa && playing() && G.padOk) drop(); G.pa = A; if (!A) G.padOk = true;
}
const run = f => () => { if (playing()) f(); };
PD.init({
  root: () => !$('#ov').hidden ? $('#ovBody') : G.S ? null : $('#scrTitle'),
  ctx: () => !$('#ov').hidden ? 'o' + G.ovId + (G.bkAt || '') : G.S ? 'g' : 't',
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls.find(e => e.classList.contains('on')) || ls[0] : ctx === 't' ? $('#btnStart') : null,
  zone: el => el.closest('#cab') ? 'cab' : '', scroll: () => !$('#ov').hidden ? $('#ovBody') : !G.S ? $('#scrTitle') : null, swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); }, any: () => { JU.unlock(); if (!$('#ov').hidden || !G.S) G.padOk = false; },
  back: () => !$('#ov').hidden ? (G.ovId === 'end' ? null : G.ovShut ? shut : PD.wait) : null,
  on: { x: run(shakeIt), y: run(change), r: run(change), zr: run(change), l: run(peek), zl: run(peek), plus: () => { if ($('#ov').hidden) book(); else if (G.ovId === 'book') shut(); }, minus: () => { if ($('#ov').hidden) how(); else if (G.ovId === 'how') shut(); } },
});

// ---------- 시작 ----------
JU.muted = !db.sound; JU.still = !db.buzz; if (JU.fast) document.documentElement.classList.add('fast');
DS.init({ audio: () => JU.A && JU.A.ctx });
title();
ST.ready.then(() => ST.all()).then(rows => { K.readPast(rows); });
window.HWANYAK = { G, db, CP, K, PILL, start, tick, frame, drop, change, shakeIt, done, title, draw, side, stick };
