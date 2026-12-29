// 천기 물레 — 화면 · 소리 · 한 해의 흐름
(function () {
'use strict';
const D = DATA, ML = globalThis.ML, U = ML.RULE, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FAST = /[?&]fast=1/.test(location.search);                 // 검사할 때는 기다리지 않는다
const wait = ms => new Promise(r => setTimeout(r, FAST ? 0 : ms));
const EL = i => D.els[i], QI = i => D.qi[i];
const hk = x => `${esc(x.h)}<i>${esc(x.k)}</i>`;
const SLOTS = ['A', 'C', 'B'];                                    // 물레의 자리. 화면의 왼쪽부터: A 왼쪽 · C 가운데 · B 오른쪽
const KEYCAP = { A: 'F', C: 'Space', B: 'J' }, PADCAP = { A: 'ZL', C: 'A', B: 'ZR' }, SIDE = { A: '왼쪽', C: '가운데', B: '오른쪽' };
const CALLKEY = ['1234567890', 'QWERTY'];                         // 외칠 것의 글쇠: 첫 줄은 숫자, 둘째 줄은 Q W E R
const nowMin = () => Date.now() / 60000;

// ---------- 저장 ----------
const KEY = 'mulle.v1';
let db = { v: 1, runs: 0, wins: 0, best: 0, sound: true, buzz: true, aBelow: false, seen: false, seen3: false, book: {}, bookAt: 0 };
function load(extra) {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  Object.assign(db, extra && extra.db || {}, s || {});
  if (!db.book || typeof db.book !== 'object') { db.book = {}; db.bookAt = 0; }
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장이 막힌 곳에서는 이번 방문 동안만 */ } }
// 장부(db.book · core.js 의 ML.note): 무엇을 맞혔고 무엇을 틀렸나. 다음 판에 나올 해와 60갑자 표의 색이 여기서 나온다
function note(list) { const t = nowMin(); list.forEach(([k, how]) => ML.note(db.book, k, how, t)); db.bookAt = Date.now(); save(); }
// 플레이 통계(../kit/stats.js)에 쌓인 기록을 장부에 더한다. 처음에는 통째로(장부가 생기기 전에 돌린 판까지), 그 뒤로는 장부에 없는 것만
function absorb(rows) { const n = ML.absorb(db.book, rows, db.bookAt); if (n) { db.bookAt = Date.now(); save(); } return n; }

// ---------- 소리 · 손맛 ----------
// 소리와 떨림은 손맛 틀(JU · ../kit/juice.js)이 낸다. 물레의 나무 소리 · 실 끊어지는 소리는 녹음이고, 실이 이어질 때의 가락은 줄 뜯는 소리(합성)다.
// 사건마다 소리와 떨림을 같은 박에 놓았다.
const auInit = () => JU.unlock();
const SFX = {
  // 칸 하나가 바늘을 지난다: 딸깍. 왼쪽 물레는 낮고 왼손에, 오른쪽 물레는 높고 오른손에, 가운데 물레는 그 사이 높이로 두 손에: 눈을 떼도 어느 물레가 넘어갔는지 귀와 손으로 안다
  tick: k => { JU.play('clack', { g: k === 'A' ? .1 : .08, f: { A: 900, C: 1110, B: 1350 }[k] }); JU.feel('tick' + k); },
  // 딸깍과 딸깍 사이: 바퀴가 구르는 결. 소리는 없고 손에만 온다(feel.js 의 ROLL). j 칸 안의 몇째 톱니(1 ~ n - 1): 뒤로 갈수록 세다
  roll: (k, j) => JU.touch(ROLL[k].score, { k: .55 + .45 * j / (ROLL[k].n - 1) }, 'roll' + k),
  pick: () => { JU.play('clack', { g: .16, f: 1150 }); JU.feel('tap'); },
  stop: k => { JU.play('thud', { g: .3 }); JU.play('clack', { g: .2, f: 700 }); JU.feel('brake', { on: k && W[k].box }); },                 // 물레를 세운다: 턱
  // 세우는 「턱」(0초) 뒤에 온다: 0.15초
  ok: () => { JU.play('pluck', { f: JU.note(7), g: .26, dur: .5, at: .15 }); JU.play('pluck', { f: JU.note(10), g: .24, dur: .7, at: .24 }); JU.feel('good', { at: .15, k: .8 }); },      // 맞게 세웠다: 실이 팽팽하게 울린다
  snap: () => { JU.play('snap', { g: .34, at: .15 }); JU.play('pluck', { f: JU.note(4, true), g: .2, dur: .5, at: .2 }); JU.play('thud', { g: .3, at: .21 }); JU.feel('snap', { at: .15 }); },   // 실 한 가닥이 끊어진다: 팅 하고 풀린다
  good: () => { JU.play('run', { notes: [5, 7, 9, 12], inst: 'pluck', gap: .075, g: .2 }); JU.play('chime', { f: JU.note(14), g: .14, at: .3 }); JU.feel('good'); JU.feel('coin', { at: .3 }); },   // 다 맞았다
  // 그해 司天의 하늘이 소리와 떨림으로 온다(feel.js 의 SKY). 떨림의 알갱이와 소리의 알갱이는 같은 씨로 풀어 한 알까지 맞는다
  sky: u => { const q = SKY[u], o = { at: .1, seed: 40 + u }; q.snd.forEach(([n, x]) => JU.play(n, Object.assign({}, x, { at: (x.at || 0) + o.at }))); if (q.tone) JU.play('grain', { score: q.score, tone: q.tone, seed: o.seed, g: q.g, at: o.at }); JU.touch(q.score, o, 'sky' + u); },
  // 이름이 붙는다: 같은 빛깔을 잇는 줄이 울린다. n 번째 이름
  link: n => { JU.play('pluck', { f: JU.note(9 + n * 2), g: .2, dur: .6, at: .1 + n * .13 }); JU.feel('tap', { at: .1 + n * .13 }); },
  meh: () => { JU.play('thud', { g: .32 }); JU.play('pluck', { f: JU.note(3, true), g: .2, dur: .5, at: .06 }); JU.feel('deny'); },      // 외침이 달랐다
  nudge: () => { JU.play('rim', { g: .2 }); JU.feel('tap'); },
  page: () => { JU.play('paper', { g: .24 }); JU.feel('page'); },
  year: () => { JU.play('drum', { f: 96, g: .4 }); JU.play('whoosh', { up: true, g: .12, at: .04, dur: .3 }); JU.feel('drum', { k: .6 }); },     // 새 해: 둥 하고 물레가 돈다
  win: () => { JU.play('stamp', { g: .7 }); JU.play('gong', { g: .4, at: .05 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], at: .12, gap: .085 }); JU.feel('gong'); },
  lose: () => { JU.play('thud', { g: .5 }); JU.play('run', { notes: [7, 5, 3], dark: true, inst: 'pluck', gap: .14, at: .14, g: .17 }); JU.feel('lose'); }
};

// ---------- 물레 ----------
const W = { A: { k: 'A' }, C: { k: 'C' }, B: { k: 'B' } };
const live = () => SLOTS.filter(k => W[k].kind);                 // 이번 판에 쓰는 물레(화면의 왼쪽부터)
const RAD = Math.PI / 180, R1 = 84, R0 = 24, RL = 56;
const P = (r, a) => [+(r * Math.sin(a * RAD)).toFixed(2), +(-r * Math.cos(a * RAD)).toFixed(2)];
const QIPOS = ['三之氣', '四之氣', '五之氣', '終之氣', '初之氣', '二之氣'];      // 六氣 물레의 바깥 자리: 위에서 시계 방향으로
const branchOf = i => D.branches.filter(b => b.el === i).map(b => `<tspan class="${b.reg ? 'reg' : 'out'}" data-b="${b.h}">${b.h}</tspan>`).join('');
// 물레의 꼴마다 hub 가운데 글 · top 위 바늘 · foot 아래 바늘 · side 바깥 자리 이름(칸 i 자리) · cell 칸의 글 [꼴, 높이, 글]
const KIND = {
  un: { hub: '五運', top: '大運 · 初運', side: i => [D.ord[i] + '運'], cell: i => [['t1', 7, esc(EL(i).h)], ['t3', 21, esc(EL(i).k)]] },
  ji: { hub: '歲支', top: '歲支의 오행', side: () => [], cell: i => [['t1', 7, esc(EL(i).h)], ['t3', 21, esc(EL(i).k)], ['br', -9, branchOf(i)]] },
  qi: { hub: '六氣', top: '司天 · 三之氣', foot: '在泉 · 終之氣', cloud: true, side: i => [QIPOS[i], { 1: '司天 左', 2: '在泉 右', 4: '在泉 左', 5: '司天 右' }[i]],      // 司天 左 四 · 右 二, 在泉 左 初 · 右 五
    cell: i => [['t2', -1, esc(QI(i).name)], ['t2 r', 15, esc(QI(i).root)]] }
};
function wheelSvg(kind) {
  const K = KIND[kind], cells = ML.cells(D, kind), n = cells.length, s = 360 / n;
  let secs = '', labs = '', pos = '';
  for (let i = 0; i < n; i++) {
    const a0 = i * s - s / 2, a1 = i * s + s / 2, el = cells[i].el;
    const sub = kind === 'qi' && cells.findIndex(q => q.el === el) !== i ? ' sub' : '';      // 같은 五行이 두 번째로 나오는 칸(相火)은 빛깔을 조금 달리
    const [x0, y0] = P(R0, a0), [x1, y1] = P(R1, a0), [x2, y2] = P(R1, a1), [x3, y3] = P(R0, a1), [lx, ly] = P(RL, i * s);
    secs += `<path class="sec e${el}${sub}" d="M${x0} ${y0}L${x1} ${y1}A${R1} ${R1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${R0} ${R0} 0 0 0 ${x0} ${y0}Z"/>`;
    labs += `<g class="lab e${el}${sub}" data-x="${lx}" data-y="${ly}">${K.cell(i).map(t => `<text class="${t[0]}" y="${t[1]}">${t[2]}</text>`).join('')}</g>`;
  }
  // 바깥 자리 이름: 물레와 함께 돌지 않는다
  for (let i = 1; i < n; i++) {
    const [t, u] = K.side(i); if (!t || (K.foot && i === n / 2)) continue;
    const [x, y] = P(109, i * s);
    pos += `<text class="pos side" x="${x}" y="${y + (u ? -1 : 4)}">${t}</text>` + (u ? `<text class="pos side sub" x="${x}" y="${y + 10}">${u}</text>` : '');
  }
  const puffs = [[-74, 8], [-55, 10], [-34, 9], [-12, 10], [10, 9], [32, 10], [54, 9], [74, 8]].map(p => `<circle cx="${p[0]}" cy="1" r="${p[1]}"/>`).join('');
  const cloud = K.cloud ? `<g class="cloud"><path d="M${-R1 - 2} 0A${R1 + 2} ${R1 + 2} 0 0 1 ${R1 + 2} 0Z"/>${puffs}</g>` : '';
  return `<svg viewBox="-120 -124 240 250" aria-hidden="true">
    <circle class="rim" r="${R1 + 3}"/>
    <g class="disc">${secs}${labs}</g>${cloud}
    <circle class="hub" r="${R0 - 3}"/><text class="hubt" y="5">${K.hub}</text>
    <path class="ptr" d="M0 ${-R1 + 7}L-8 ${-R1 - 11}L8 ${-R1 - 11}Z"/><text class="pos top" y="-111">${K.top}</text>
    ${K.foot ? `<path class="ptr" d="M0 ${R1 - 7}L-8 ${R1 + 11}L8 ${R1 + 11}Z"/><text class="pos top" y="120">${K.foot}</text>` : ''}
    ${pos}</svg>`;
}
// 이번 물음에 쓰는 물레를 자리마다 맞춘다. 꼴이 그대로면 다시 그리지 않는다
function setWheels(q) {
  for (const k of SLOTS) {
    const w = W[k], x = q.wheels.find(v => v.slot === k) || null;
    w.btn = w.btn || $('wheel' + k); w.box = w.box || $('box' + k); w.cap = w.cap || $('cap' + k);
    w.q = x; w.box.hidden = !x;
    if (!x) { w.kind = null; w.on = false; w.ease = null; continue; }
    w.btn.setAttribute('aria-label', x.name + ' 물레 세우기');
    if (w.kind === x.kind) continue;
    w.kind = x.kind; w.n = ML.cells(D, x.kind).length;
    w.btn.innerHTML = wheelSvg(x.kind); w.svg = w.btn.firstElementChild;
    w.disc = w.btn.querySelector('.disc'); w.secs = Array.from(w.btn.querySelectorAll('.sec'));
    w.labs = Array.from(w.btn.querySelectorAll('.lab')).map(g => ({ g, x: g.dataset.x, y: g.dataset.y }));
    w.th = -G.R.rnd() * 360; w.w = 0; w.on = false; w.idx = null; w.shown = null; w.ease = null; w.last = -1; w.cog = 0; w.ok = null; w.zoom = w.zoom || 1; G.sig = '';
  }
}
function draw(w) {
  w.disc.setAttribute('transform', `rotate(${w.th.toFixed(2)})`);
  const back = (-w.th).toFixed(2), z = w.zoom === 1 ? '' : ` scale(${w.zoom})`;
  for (const L of w.labs) L.g.setAttribute('transform', `translate(${L.x} ${L.y})${z} rotate(${back})`);     // 글자는 늘 바로 선다
}
function mark(w, idx) {                          // 바늘 밑의 칸만 밝게(六氣 물레는 아래 바늘의 칸도)
  const at = i => idx !== null && i === idx, at2 = i => idx !== null && w.kind === 'qi' && i === (idx + 3) % 6;
  w.secs.forEach((p, i) => { p.classList.toggle('at', at(i)); p.classList.toggle('at2', at2(i)); });
  w.labs.forEach((L, i) => { L.g.classList.toggle('at', at(i)); L.g.classList.toggle('at2', at2(i)); });
  w.btn.classList.toggle('stopped', idx !== null); w.shown = idx;
}
function ring(w, ok) { w.ok = ok; w.box.classList.toggle('ok', ok === true); w.box.classList.toggle('no', ok === false); }
function easeTo(w, to, ms, back) {
  if (FAST || ms <= 0) { w.th = to; w.ease = null; draw(w); return; }
  w.ease = { from: w.th, to, t: 0, dur: ms / 1000, back: !!back };
}
const outBack = p => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const inOut = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

// ---------- 화면의 짜임 ----------
// 창의 크기에 맞춰 셋 가운데 하나: T 물레를 한 줄에 크게, 그 아래에 넓은 칸 · S 오른쪽에 좁은 칸(낮은 창) · P 위에서 아래로(휴대폰 세로)
// 물레가 작아지면(tight) 바깥 자리 이름을 빼고 칸의 글자를 키운다
function layout() {
  if ($('scrGame').hidden) return;
  const w = window.innerWidth, h = window.innerHeight, n = live().length || 1, box = $('wheels'), cs = document.body;
  const lay = w <= 640 || w < h ? 'P' : n > 2 && h >= 720 ? 'T' : 'S', gap = lay === 'P' ? 6 : 14;
  cs.dataset.lay = lay;
  const bw = box.clientWidth, room = c => lay === 'P' ? h * .36 : box.clientHeight - c - 16;                 // c 물레 밑에 적는 글의 높이
  const wide = (bw - gap * (n - 1)) / n;
  let size = Math.min(wide, room(24) * .96); const tight = size < 190;
  if (tight) size = Math.min(wide, room(38) / 1.34);
  size = Math.max(84, Math.floor(size));
  box.style.setProperty('--ws', size + 'px'); box.classList.toggle('tight', tight);
  for (const k of live()) { const v = W[k]; v.zoom = tight ? 1.24 : 1; v.svg.setAttribute('viewBox', tight ? '-90 -120 180 240' : '-120 -124 240 250'); draw(v); }
  if (G.links) drawLinks(true);
}
window.addEventListener('resize', layout);
// 이름이 서는 까닭을 물레 위에 잇는다: 天符 大運과 司天 · 歲會 大運과 歲支 · 同天符 · 同歲會 大運과 在泉. 외치고 나서만 보인다
function drawLinks(still) {
  const el = $('links'), L = G.links; if (!L) { el.innerHTML = ''; return; }
  const o = $('wheels').getBoundingClientRect(), at = {};
  for (const k of live()) { const r = W[k].svg.getBoundingClientRect(), s = r.width / W[k].svg.viewBox.baseVal.width; at[k] = { x: r.left - o.left + r.width / 2, y: r.top - o.top - W[k].svg.viewBox.baseVal.y * s, s }; }
  if (!at.A || !at.C || !at.B) { el.innerHTML = ''; return; }
  const { A, C, B } = at, s = A.s, a = [A.x + 25 * s, A.y - 62 * s], c = [C.x - 25 * s, C.y - 62 * s], b = [B.x - 25 * s, B.y - 66 * s], z = [B.x - 26 * s, B.y + 60 * s], roof = Math.max(4, C.y - 130 * s), fs = Math.max(11, Math.min(17, 15 * A.s));
  const at3 = (p, t) => { const m = 1 - t; return [0, 1].map(i => m * m * m * p[0][i] + 3 * m * m * t * p[1][i] + 3 * m * t * t * p[2][i] + t * t * t * p[3][i]); };
  const one = (id, name, p, t) => {
    const [x, y] = at3(p, t), w = name.length * fs + 12, miss = L.miss.indexOf(id) >= 0;
    return `<g class="lk${miss ? ' miss' : ''}"><path d="M${p[0]}C${p[1]} ${p[2]} ${p[3]}"${still || FAST ? '' : ' class="run" pathLength="1"'}/>${[p[0], p[3]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4"/>`).join('')}<rect x="${x - w / 2}" y="${y - fs * .78}" width="${w}" height="${fs * 1.56}" rx="${fs * .5}"/><text x="${x}" y="${y + fs * .36}" style="font-size:${fs}px">${name}</text></g>`;
  };
  let out = '';
  for (const id of L.names) {
    if (id === 'tf') { const y = (roof * 8 - a[1] - b[1]) / 6; out += one('tf', '天符', [a, [a[0] + (b[0] - a[0]) * .18, y], [a[0] + (b[0] - a[0]) * .82, y], b], .77); }
    else if (id === 'sh') out += one('sh', '歲會', [a, [a[0] + (c[0] - a[0]) * .33, a[1]], [a[0] + (c[0] - a[0]) * .66, a[1]], c], .5);
    else out += one(id, ML.NAME[id], [a, [a[0] + (z[0] - a[0]) * .3, a[1] + 30 * s], [a[0] + (z[0] - a[0]) * .5, z[1] + 12 * s], z], .76);
  }
  if (L.names.indexOf('tf') >= 0 && L.names.indexOf('sh') >= 0) {                          // 둘이 함께 서면 가운데에 크게
    const f = fs * 1.2, w = 4 * f + 18, y = Math.max(f * .85, roof - 11);
    out += `<g class="lk tai${L.miss.length ? ' miss' : ''}"><rect x="${C.x - w / 2}" y="${y - f * .8}" width="${w}" height="${f * 1.6}" rx="${f * .5}"/><text x="${C.x}" y="${y + f * .36}" style="font-size:${f}px">太乙天符</text></g>`;
  }
  el.innerHTML = out;
}

// ---------- 상태 ----------
const G = { R: null, run: 0, phase: '', t: 0, frac: 1, call: null, msg: '', hold: false, timeout: false, ovKeys: null, ovKind: '', links: null, fresh: [] };
const paused = () => !$('ov').hidden || G.hold || PD.held();

let raf = 0, lastT = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(.1, Math.max(0, (now - lastT) / 1000)); lastT = now;      // 탭을 떠났다 오면 그 사이는 세지 않는다
  if (!G.R) return;
  const turning = live().filter(k => W[k].on).length;
  for (const k of live()) {
    const w = W[k];
    if (w.ease) {
      const e = w.ease; e.t += dt; const p = Math.min(1, e.t / e.dur);
      w.th = e.from + (e.to - e.from) * (e.back ? outBack(p) : inOut(p));
      if (p >= 1) { w.th = e.to; w.ease = null; }
      draw(w);
    } else if (w.on && !paused()) {
      w.th -= w.w * dt;
      const t = ML.top(w.th, w.n), n = ROLL[k].n, c = Math.floor((-w.th / (360 / w.n) + .5) * n);      // c 한 칸을 n 으로 나눈 톱니. 칸이 넘어가는 자리의 톱니가 딸깍이고 나머지가 구르는 결이다
      if (t !== w.last) { w.last = t; w.cog = c; SFX.tick(k); }
      else if (c !== w.cog) { w.cog = c; if (c % n && (k !== 'C' || turning === 1)) SFX.roll(k, c % n); }      // 가운데 물레의 결은 두 손에 오므로, 양옆 물레가 다 선 뒤에만
      draw(w);
    }
  }
  if (G.phase === 'spin' && !paused()) {
    G.t += dt; drawBar();
    if (G.t >= G.R.Y.limit) timeUp();
  }
}
function drawBar() {
  const Y = G.R && G.R.Y, f = $('barFill'); if (!f || !Y) return;
  const left = G.phase === 'spin' ? Math.max(0, 1 - G.t / Y.limit) : G.frac;
  f.style.width = (left * 100).toFixed(1) + '%'; f.parentNode.classList.toggle('low', left < .3);
}

// ---------- 그리기 ----------
const cellName = (w, i) => ML.cells(D, w.kind)[i];
const saidText = (c, v) => c.many ? c.opts.filter(o => v.indexOf(o.v) >= 0).map(o => o.h).join(' · ') : (c.opts.find(o => o.v === v) || { h: '' }).h;
const regTag = b => b.reg ? '<em class="reg">正位</em>' : '<em class="reg out">正位 아님</em>';
// 물레 밑의 글. 세우는 동안에는 이름과 글쇠, 다 세운 뒤에는 무엇이 섰는지
function capHtml(w) {
  const q = w.q, y = G.R.Y.y, k = w.k;
  if (G.phase === 'spin') return `<span>${q.name}</span>${w.on ? `<kbd>${KEYCAP[k]}</kbd><kbd class="padonly">${PADCAP[k]}</kbd>` : ' <span class="fine">섰어</span>'}`;
  if (G.phase === 'judge') return `<span>${q.name}</span>`;
  if (w.kind === 'qi') return `<span>司天 <b>${esc(QI(y.u).h)}</b></span><span>在泉 <b>${esc(QI(y.v).h)}</b></span>`;
  if (w.kind === 'ji') return `<span>歲支 ${esc(q.from.h)} <b>${hk(EL(q.want))}</b></span>${G.phase === 'done' || G.R.Y.free ? `<span>${regTag(q.from)}</span>` : ''}`;
  return `<span>大運 <b>${hk(EL(q.want))}</b></span>`;
}
function resRows(Y) {
  const row = (ok, label, body, wide) => `<div class="r ${ok ? 'ok' : 'no'}${wide ? ' wide' : ''}"><span>${label}</span><div>${body}</div><em>${ok ? '맞음' : '틀림'}</em></div>`, out = [];
  Y.q.wheels.forEach(w => { const ok = Y.wheels.ok[w.slot]; out.push(row(ok, w.name, `<b>${esc(cellName(w, w.want).h)}</b>${ok ? '' : ` <u>${esc(cellName(w, Y.wheels.at[w.slot]).h)}에 세움</u>`}`)); });
  if (Y.call) Y.q.calls.forEach(c => { const ok = Y.call.ok[c.id], s = saidText(c, Y.call.said[c.id]); out.push(row(ok, c.name, `<b>${esc(c.text)}</b>${ok ? '' : ` <u>${s ? esc(s) + '라고 외침' : '고르지 않고 외침'}</u>`}`, c.many)); });
  return `<div class="res">${out.join('')}</div>`;
}
// 처음 보는 해에만 놓는 표: 어느 물레끼리 같은 빛깔이면 무슨 이름인가
const RULE3 = [['天符', '왼쪽 = 오른쪽 위'], ['歲會', '왼쪽 = 가운데(正位)'], ['同天符', '왼쪽 = 오른쪽 아래, 太過'], ['同歲會', '왼쪽 = 오른쪽 아래, 不及']];
function panelHtml() {
  const R = G.R, Y = R.Y, q = Y.q;
  if (G.phase === 'spin' || G.phase === 'judge') {
    const what = { un: w => `天干 <b>${esc(w.from.h)}</b> → 그해의 <b>大運</b>`, ji: w => `地支 <b>${esc(w.from.h)}</b> → 그 글자의 <b>오행</b>`, qi: w => `地支 <b>${esc(w.from.h)}</b> → 그해의 <b>司天</b>` };
    return `<ol class="steps">${q.wheels.map(w => `<li class="${W[w.slot].on ? '' : 'set'}"><span>${SIDE[w.slot]}</span>${what[w.kind](w)}</li>`).join('')}</ol>
      <p class="fine">${Y.cloud ? '<b class="cl">구름 낀 해.</b> 六氣 물레의 위쪽이 안 보여. 아래 바늘에 올 在泉을 보고 세워.' : '맞는 칸이 위 바늘 밑에 왔을 때 물레를 눌러.<span class="kb"> <kbd>F</kbd> 왼쪽 <kbd>Space</kbd> 가운데 <kbd>J</kbd> 오른쪽</span>'}</p>`;
  }
  if (G.phase === 'call') {
    const grp = (c, g) => `<div class="grp"><h3>${c.name}${c.many ? ' <span class="fine">맞는 것을 모두</span>' : ''}</h3><div class="seg" style="--n:${c.opts.length}">${c.opts.map((o, i) => {
      const on = c.many ? G.call[c.id].indexOf(o.v) >= 0 : G.call[c.id] === o.v;
      return `<button class="opt${on ? ' on' : ''}" data-pick="${c.id}:${i}">${o.h}<i>${esc(o.k)}</i><kbd>${CALLKEY[g][i]}</kbd></button>`; }).join('')}</div></div>`;
    const sm = G.call.sm || [], both = sm.indexOf('tf') >= 0 && sm.indexOf('sh') >= 0;
    const tip = both ? '<b class="cl">天符 + 歲會 = 太乙天符</b>' : Y.free ? RULE3.map(r => `<span class="rule"><b>${r[0]}</b> ${r[1]}</span>`).join('') : '세 물레의 빛깔을 견줘 봐. 아무 이름도 안 서면 고르지 말고 외쳐.';
    return `<div class="calls">${q.calls.map(grp).join('')}</div><p class="fine tip">${tip}</p>
      <div class="foot"><button class="big" data-act="shout">외치기<kbd>Enter</kbd><kbd class="padonly">X</kbd></button></div>`;
  }
  const why = q.why.map(l => `<li class="${l.t}">${esc(l.text)}</li>`).join('');
  const gain = `<p class="gain">실 <b>+${Y.gain}자</b>${Y.peek ? ' <span class="cl">표를 봐서 덤 없음</span>' : Y.mult > 1 ? ` <span>이음 ×${Y.mult}</span>` : ''}</p>`;
  return `${resRows(Y)}<ul class="why">${why}</ul><div class="foot">${gain}<button class="big" data-act="next">${R.over ? '결과 보기' : '다음 해'}<kbd>Enter</kbd></button></div>`;
}
function render() {
  const R = G.R, Y = R && R.Y; if (!Y) return;
  const y = Y.y, m = ML.mult(R), sel = $('panel').dataset.phase;
  $('hudYear').innerHTML = `<b>${Y.n + 1}</b> / ${R.n}해${Y.cloud ? ' <span class="cl">구름</span>' : ''}`;
  $('hudLives').innerHTML = `가닥<span class="lv">${Array.from({ length: U.lives }, (_, i) => `<i class="${i < R.lives ? '' : 'off'}"></i>`).join('')}</span>`;
  $('hudCombo').innerHTML = R.combo > 0 ? `<span class="more1">${R.combo}해 </span>이음<span class="more1"> · 다음</span> ×${m}` : '';
  $('hudThread').innerHTML = `실 <b>${R.thread}</b>자`;
  $('plate').innerHTML = `<div class="gz"><span class="s">${hk(D.stems[y.s])}</span><span class="b">${hk(D.branches[y.b])}</span><em>年</em></div><div id="bar"><i id="barFill"></i></div>`;
  $('panel').innerHTML = panelHtml(); $('panel').dataset.phase = G.phase === 'judge' ? 'spin' : G.phase;
  if (sel !== $('panel').dataset.phase) $('panel').scrollTop = 0;
  for (const k of live()) {
    const w = W[k]; w.cap.innerHTML = capHtml(w); w.btn.disabled = !(G.phase === 'spin' && w.on);
    w.box.classList.toggle('cloudy', w.kind === 'qi' && Y.cloud && G.phase === 'spin'); w.box.classList.toggle('spin', w.on);
    if (w.kind === 'ji') { w.btn.classList.toggle('open', G.phase === 'done'); w.btn.querySelectorAll('.br tspan').forEach(t => t.classList.toggle('me', t.dataset.b === w.q.from.h)); }
  }
  $('msg').innerHTML = G.msg || '';
  const sig = [window.innerWidth, window.innerHeight, live().map(k => W[k].kind).join(), $('wheels').clientHeight, $('wheels').clientWidth].join(); if (sig !== G.sig) { G.sig = sig; layout(); }      // 판이 다 놓인 뒤에 물레의 크기를 잰다
  drawBar(); drawLinks(true);
  PD.sync();
}

// ---------- 한 해 ----------
function startRun() {
  auInit(); closeOv();
  G.run++;
  const seed = FAST && window.__seed ? window.__seed : (Date.now() ^ (db.runs * 2654435761)) >>> 0;
  G.R = ML.newRun(D, seed, { book: db.book, now: nowMin() }); G.fresh = [];
  ST.begin('mulle', { mode: '열 해', name: '세 물레' });
  for (const k of SLOTS) W[k].kind = null;                 // 판마다 물레를 새로 놓는다
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  if (!db.seen || !db.seen3) { db.seen = db.seen3 = true; save(); }
  if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
  startYear();
}
function startYear() {
  closeOv();
  const R = G.R, Y = ML.newYear(R);
  G.phase = 'spin'; G.t = 0; G.frac = 1; G.call = null; G.timeout = false; G.peeked = false; G.auto = {}; G.links = null;
  setWheels(Y.q);
  for (const k of live()) { const w = W[k]; w.on = true; w.idx = null; w.w = (360 / w.n) / Y.dwell; mark(w, null); ring(w, null); }
  G.msg = Y.free ? '첫 해야. 막히면 <b>표</b>를 봐. 첫 해는 거저야.' : Y.cloud ? '<b class="cl">구름 낀 해.</b> 六氣 물레는 아래 바늘의 在泉을 보고 세워.' : `${Y.n + 1}번째 해. 물레가 조금 더 빨라졌어.`;
  SFX.year(); render();
}
function stopWheel(k) {
  const w = W[k];
  if (!G.R || G.phase !== 'spin' || !w.on || !$('ov').hidden) return;
  if (!paused()) w.th -= w.w * Math.min(.05, Math.max(0, (performance.now() - lastT) / 1000));   // 마지막으로 그린 뒤 누른 순간까지 돈 만큼
  w.on = false; w.idx = ML.top(w.th, w.n);
  easeTo(w, ML.angleAt(w.th, w.idx, w.n), 170, true); mark(w, w.idx);
  SFX.stop(k);
  const left = live().filter(x => W[x].on);
  if (!left.length) return judge();
  const [p, q] = left.map(x => SIDE[x]);
  G.msg = q ? `하나 섰어. ${p}${ML.josa(p, '과')} ${q}${ML.josa(q, '이')} 남았어.` : `하나 남았어. ${p} 물레도 세워.`; render();
}
function timeUp() {
  if (G.phase !== 'spin') return;
  for (const k of live()) { const w = W[k]; G.auto[k] = w.on; if (w.on) { w.on = false; w.idx = ML.top(w.th, w.n); easeTo(w, ML.angleAt(w.th, w.idx, w.n), 170, true); mark(w, w.idx); } }      // 시간이 다 돼 저절로 선 물레는 통계에 틀림으로 남기지 않는다(답만 본 것으로)
  G.timeout = true; judge();
}
const COUNT = { 2: '둘', 3: '셋' };
async function judge() {
  const R = G.R, Y = R.Y, q = Y.q, run = G.run, at = {};
  G.phase = 'judge';
  G.frac = G.timeout ? 0 : Math.max(0, 1 - G.t / Y.limit);
  for (const k of live()) at[k] = W[k].idx;
  const r = ML.judgeWheels(R, at, G.frac), right = [], wrong = [], shown = [];
  q.wheels.forEach(w => { ring(W[w.slot], r.ok[w.slot]); (G.auto[w.slot] ? shown : r.ok[w.slot] ? right : wrong).push(w.key); });
  ST.ask({ right, wrong, shown, hint: G.peeked, miss: G.timeout, q: Y.y.id + '年 물레', a: q.wheels.map(w => cellName(w, at[w.slot]).h).join(' · ') });
  note([...right.map(k => [k[0], G.peeked ? 'h' : 'o']), ...wrong.map(k => [k[0], 'x']), ...shown.map(k => [k[0], 'h'])]);
  if (r.all) { SFX.ok(); G.msg = `<span class="good">${COUNT[q.wheels.length] ? COUNT[q.wheels.length] + ' 다 ' : ''}맞게 세웠어.</span> 실 +${r.pts}자${r.speed ? ` (빨라서 +${r.speed})` : ''}`; }
  else {
    SFX.snap();
    const list = q.wheels.filter(w => !r.ok[w.slot]).map(w => { const c = cellName(w, w.want); return `${w.name}${ML.josa({ 大運: '운', 司天: '천' }[w.name] || w.name, '은')} <b>${esc(c.h)}</b>`; });
    G.msg = `<span class="bad">${G.timeout ? '시간이 다 됐어. ' : ''}실 한 가닥이 끊어졌어.</span> ${list.join(' · ')}.`;
  }
  render();
  await wait(r.all ? 450 : 900);
  if (run !== G.run) return;
  q.wheels.forEach(w => { if (r.ok[w.slot]) return; const v = W[w.slot]; easeTo(v, ML.angleAhead(v.th, w.want, v.n), 700); mark(v, w.want); });      // 틀린 물레는 제자리로 돌려 보여 준다
  if (!r.all) { await wait(800); if (run !== G.run) return; }
  if (Y.phase === 'done') return closeYear();                                              // 가닥이 다 끊어졌으면 외침 없이 해를 닫는다
  G.phase = 'call'; G.call = {}; q.calls.forEach(c => { G.call[c.id] = c.many ? [] : null; });
  const u = Y.y.u; SFX.sky(u); G.msg += ` <span class="sky"><b>${SKY[u].h}</b><i>${SKY[u].k}</i> ${SKY[u].say}.</span> 이제 외쳐.`; render();
}
function choose(id, i) {
  if (G.phase !== 'call') return;
  const c = G.R.Y.q.calls.find(x => x.id === id), o = c && c.opts[i]; if (!o) return;
  if (c.many) { const a = G.call[id], j = a.indexOf(o.v); if (j >= 0) a.splice(j, 1); else a.push(o.v); } else G.call[id] = o.v;
  SFX.pick(); render();
}
function shout() {
  if (G.phase !== 'call') return;
  const Y = G.R.Y, q = Y.q, empty = q.calls.find(c => !c.many && G.call[c.id] === null);
  if (empty) { G.msg = `<span class="bad">${empty.ask} 먼저 골라.</span>`; SFX.nudge(); return render(); }
  const C = ML.judgeCall(G.R, G.call), right = q.calls.filter(c => C.ok[c.id]).map(c => c.key), wrong = q.calls.filter(c => !C.ok[c.id]).map(c => c.key);
  ST.ask({ right, wrong, hint: G.peeked, q: Y.y.id + '年 외침', a: q.calls.map(c => saidText(c, C.said[c.id])).filter(Boolean).join(' · ') });
  note([...right.map(k => [k[0], G.peeked ? 'h' : 'o']), ...wrong.map(k => [k[0], 'x'])]);
  closeYear();
}
function closeYear() {
  const R = G.R, Y = R.Y, C = Y.call, key = 'yr/' + Y.y.id, was = ML.state(db.book[key]);
  ML.endYear(R);
  G.phase = 'done';
  note([[key, Y.perfect ? 'o' : 'x']]);
  if (Y.perfect && was < 2) G.fresh.push(Y.y.id);                                          // 이번 판에 새로 칠한 해
  if (R.over) { db.runs++; if (R.won) db.wins++; if (R.thread > db.best) db.best = R.thread; save(); ST.end(R.won ? 'clear' : 'loss', { points: R.thread }); }
  const names = ML.truth(Y.y);
  if (C && names.length) { G.links = { names, miss: names.filter(k => C.said.sm.indexOf(k) < 0) }; }
  if (!C) { G.msg = '<span class="bad">가닥이 다 끊어졌어.</span> 풀이를 읽고 결과를 봐.'; SFX.lose(); }
  else if (Y.perfect) { G.msg = `<span class="good">다 맞았어!</span> 실 +${Y.gain}자${Y.mult > 1 ? ` (이음 ×${Y.mult})` : ''}`; SFX.good(); }
  else if (C.all) { G.msg = `<span class="good">외침은 맞았어.</span> 실 +${Y.gain}자`; SFX.ok(); }
  else { G.msg = `<span class="bad">외침이 달랐어.</span> 풀이를 읽고 넘어가. 실 +${Y.gain}자`; SFX.meh(); }
  render();
  if (G.links) { drawLinks(false); if (C.all) names.forEach((k, i) => SFX.link(i)); }
}
function next() {
  if (G.phase !== 'done' || !G.R) return;
  if (G.R.over) ovEnd(); else startYear();
}

// ---------- 겹쳐 뜨는 창 ----------
function openOv(html, keys, kind) { $('ovBody').innerHTML = html; $('ov').hidden = false; G.ovKeys = keys || {}; G.ovKind = kind || ''; $('ovBody').scrollTop = 0; $('scrTitle').inert = $('scrGame').inert = true; PD.sync(); }
function closeOv() { $('ov').hidden = true; G.ovKeys = null; G.ovKind = ''; $('scrTitle').inert = $('scrGame').inert = false; lastT = performance.now(); PD.sync(); }
function tableHtml() {
  const S = D.stems, B = D.branches, th = xs => `<tr>${xs.map(x => `<th>${x}</th>`).join('')}</tr>`, td = xs => `<tr>${xs.map(x => `<td>${x}</td>`).join('')}</tr>`;
  const run = [0, 1, 2, 3, 4].map(i => td([`${S[i].h} · ${S[i + 5].h}`, `<b class="c${S[i].d}">${EL(S[i].d).h}運</b>`])).join('');
  const sky = D.pairs.map(p => { const b = B.find(x => x.h === p[0]); return td([`${p[0]} · ${p[1]}`, `<b class="c${QI(b.u).el}">${QI(b.u).h}</b>`, `<b class="c${QI((b.u + 3) % 6).el}">${QI((b.u + 3) % 6).h}</b>`]); }).join('');
  const land = D.els.map((e, i) => td([`<b class="c${i}">${e.h}</b>`, B.filter(b => b.el === i && b.reg).map(b => b.h).join(' '), `<span class="out">${B.filter(b => b.el === i && !b.reg).map(b => b.h).join(' ') || '·'}</span>`])).join('');
  const rules = D.rules.map(r => td([`<b>${r.h}</b><i>${esc(r.k)}</i>`, esc(r.rule), `${r.n}해`])).join('');
  return `<div class="tabs3">
    <div><h3>왼쪽 · 天干 → 大運</h3><table>${th(['天干', '大運'])}${run}</table>
      <p>陽干 ${S.filter(s => s.yang).map(s => s.h).join(' ')} → <b>太過</b><br>陰干 ${S.filter(s => !s.yang).map(s => s.h).join(' ')} → <b>不及</b></p></div>
    <div><h3>가운데 · 歲支의 오행</h3><table>${th(['오행', '正位', '正位 아님'])}${land}</table>
      <p>寅 申 巳 亥는 오행이 같아도 歲會가 안 돼.</p></div>
    <div><h3>오른쪽 · 地支 → 司天 · 在泉</h3><table>${th(['地支', '司天', '在泉'])}${sky}</table>
      <p>물레에서 司天과 在泉은 늘 마주 봐.</p></div>
    <div class="wide"><h3>運氣同化</h3><table>${th(['이름', '판정 기준', '60갑자 가운데'])}${rules}</table></div></div>
    <p class="fine">읽는 법: 대운 = 大運 · 사천 = 司天 · 재천 = 在泉 · 세지 = 歲支(그해의 地支) · 정위 = 正位. 왼쪽 물레를 세우고 위에서 시계 방향으로 읽으면 그해 客運이야(初運이 大運). 오른쪽 물레는 司天이 아래를, 在泉이 위를 보고 선 것으로 쳐서 그렸어. 그래서 司天의 왼쪽인 四之氣가 그림에서는 오른쪽에 와.</p>`;
}
function ovTable() {
  const R = G.R, on = R && R.Y && !R.Y.closed;
  let txt = '';
  if (on) { G.peeked = true; ST.hint('표'); const p = ML.peek(R); txt = p.free ? '첫 해라 거저야.' : '표를 봤으니 이번 해에는 덤(빠르기 · 이음 곱)이 없어.'; render(); }
  openOv(`<h2>표 · <span class="em">${on ? txt : '운기 한눈에'}</span></h2>${tableHtml()}
    <div class="next"><span class="fine">${on && G.phase === 'spin' ? '표를 보는 동안 물레와 시간은 멈춰 있어.' : ''}</span><button class="big" data-act="close">닫기<kbd>Enter</kbd></button></div>`, { Enter: closeOv, Escape: closeOv, KeyH: closeOv }, 'table');
}
// 60갑자 표: 도움 없이 통째로 다 맞힌 해에 색이 찬다. 해를 누르면 풀이가 나온다
const painted = () => D.years.filter(y => ML.state(db.book['yr/' + y.id]) >= 2).length;
const NOTE60 = ['아직', '틀림', '한 번 맞힘', '잇달아 맞힘'];
function ovSixty(sel) {
  const st = D.years.map(y => ML.state(db.book['yr/' + y.id])), y = sel === undefined ? null : D.years[sel], cnt = [0, 1, 2, 3].map(v => st.filter(x => x === v).length);
  const cell = (v, i) => `<button class="yr s${st[i]}${i === sel ? ' on' : ''}" data-yr="${i}" aria-label="${v.id}年 ${NOTE60[st[i]]}">${v.id}${st[i] > 1 && ML.isSpecial(v) ? '<s></s>' : ''}</button>`;
  const more = y ? `<h3>${y.id}年 <span class="fine">${esc(y.k)}년 · ${NOTE60[st[sel]]}</span></h3><ul class="why">${ML.why(D, y).map(l => `<li class="${l.t}">${esc(l.text)}</li>`).join('')}</ul>`
    : '<p class="fine">해를 누르면 그해의 풀이가 나와. 세 물레와 외침을 표 없이 다 맞히면 색이 차고, 잇달아 두 번 맞히면 진해져. 진하게 칠한 해는 드물게, 틀린 해와 아직인 해는 자주 나와.</p>';
  const keep = !$('ov').hidden && G.ovKind === 'sixty' ? $('ovBody').scrollTop : 0;
  openOv(`<h2>60갑자 · <span class="em">맞힌 해 ${cnt[2] + cnt[3]} / 60</span></h2>
    <div class="six">${D.years.map(cell).join('')}</div>
    <p class="key">${[3, 2, 1, 0].map(v => `<span><i class="yr s${v}"></i>${NOTE60[v]} ${cnt[v]}</span>`).join('')}<span><s></s>이름이 서는 해</span></p>
    <div class="more">${more}</div>
    <div class="next"><span></span><button class="big" data-act="close">닫기<kbd>Enter</kbd></button></div>`, { Enter: closeOv, Escape: closeOv }, 'sixty');
  $('ovBody').scrollTop = keep;
}
function ovHow(first) {
  const go = first ? startRun : closeOv;
  openOv(`<h2>놀이법 · <span class="em">세우고, 견주고, 외친다</span></h2>
    <ol><li>해 이름(干支)이 뜨면 물레 셋이 돌아. 맞는 칸이 <b>위 바늘</b> 밑에 왔을 때 눌러 세워.</li>
    <li><b>왼쪽</b>은 天干을 보고 그해 <b>大運</b>에, <b>가운데</b>는 地支를 보고 그 글자의 <b>오행</b>에, <b>오른쪽</b>은 地支를 보고 그해 <b>司天</b>에. 司天을 맞추면 <b>在泉</b>은 저절로 아래 바늘에 와.</li>
    <li>다 섰으면 <b>빛깔을 견줘</b>. 왼쪽과 같은 빛깔이 어디에 섰느냐로 이름이 붙어.
      <span class="rules">${RULE3.map(r => `<span class="rule"><b>${r[0]}</b> ${r[1]}</span>`).join('')}<span class="rule"><b>太乙天符</b> 天符와 歲會가 함께</span></span></li>
    <li>寅 申 巳 亥는 <b>正位</b>가 아니라서, 왼쪽과 가운데가 같은 빛깔이어도 歲會가 아니야.</li>
    <li>太過인지 不及인지 고르고, 맞는 이름을 모두 골라 <b>외쳐</b>. 아무 이름도 안 서면 고르지 않고 외쳐.</li>
    <li>물레를 하나라도 틀리게 세우거나 시간이 다 되면 <b>실 가닥</b>이 하나 끊어져. 네 가닥이 다 끊어지면 끝이야. 다 맞힌 해가 이어지면 실에 곱이 붙어(×3까지).</li>
    <li>해가 갈수록 물레가 빨라지고, 다섯째 해부터는 구름이 껴서 아래쪽만 보이는 해도 있어. 막히면 <b>표</b>를 봐. 대신 그해에는 덤이 없어.</li>
    <li>틀린 해와 아직 안 나온 해는 자주, 맞힌 해는 드물게 나와. 어디까지 맞혔는지는 처음 화면의 <b>60갑자</b>에 색으로 남아.</li></ol>
    <p>물레가 한 칸 도는 것은 한 해가 가는 것과 같아. 大運도 司天도 해마다 이 방향으로 한 칸씩 옮겨 가. 오른쪽 물레가 서면 그해 司天의 하늘(風 熱 濕 火 燥 寒)이 소리와 떨림으로 와.</p>
    <div class="next"><span></span><button class="big" data-act="${first ? 'go' : 'close'}">${first ? '시작' : '알았어'}<kbd>Enter</kbd></button></div>`, { Enter: go, Escape: closeOv }, 'how');
}
function ovEnd() {
  const R = G.R, L = R.log, slips = [], calls = L.filter(x => x.call);
  L.forEach(x => {
    const y = x.q.y, li = t => slips.push(`<b>${y.id}</b>${esc(y.k)} · ${t}`);
    x.q.wheels.forEach(w => { if (!x.wheels.ok[w.slot]) li(`${w.name} <b>${esc(cellName(w, w.want).h)}</b> <u>${esc(cellName(w, x.wheels.at[w.slot]).h)}에 세움</u>`); });
    if (x.call) x.q.calls.forEach(c => { if (x.call.ok[c.id]) return; const s = saidText(c, x.call.said[c.id]); li(`<b>${esc(c.text)}</b> <u>${s ? esc(s) + '라고 외침' : '고르지 않고 외침'}</u>`); });
  });
  const head = R.won ? `열 해를 다 자았어 · <span class="em">실 ${R.thread}자</span>` : `가닥이 다 끊어졌어 · <span class="em">${L.length}번째 해에서 멈춤</span>`;
  (R.won ? SFX.win : SFX.lose)();
  openOv(`<h2>${head}</h2>
    <div class="sumrow"><div><b>${R.thread}자</b>자은 실${R.thread >= db.best && R.thread > 0 ? ' · 최고' : ''}</div><div><b>${L.filter(x => x.wheels.all).length} / ${L.length}</b>물레를 다 맞게 세운 해</div><div><b>${calls.filter(x => x.call.all).length} / ${calls.length}</b>외침을 다 맞힌 해</div><div><b>${painted()} / 60</b>맞힌 해${G.fresh.length ? ` · 새로 ${G.fresh.length}` : ''}</div></div>
    ${slips.length ? `<h3>이번에 틀린 대목 <span class="fine">굵은 글씨가 맞는 답</span></h3><ul class="slips">${slips.map(s => `<li>${s}</li>`).join('')}</ul>` : '<p>틀린 대목이 없어.</p>'}
    <div class="next"><span class="row"><button class="pill" data-act="title">처음으로</button><button class="pill" data-act="sixty">60갑자</button></span><button class="big" data-act="again">다시 열 해<kbd>Enter</kbd></button></div>`, { Enter: startRun }, 'end');
}
function title() {
  ST.end('quit');                                          // 열 해를 다 가기 전에 나오면 그만둔 판으로 남는다
  G.run++; G.R = null; G.phase = ''; G.links = null; closeOv();
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  $('scrGame').hidden = true; $('scrTitle').hidden = false;
  $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('btnSixty').textContent = `60갑자 ${painted()} / 60`;
  $('best').textContent = db.runs ? `${db.runs}판 해서 ${db.wins}판을 열 해까지 감 · 가장 긴 실 ${db.best}자` : '기록은 이 브라우저에만 남아.';
  PD.note(); PD.sync();
}

// ---------- 입력 ----------
let tabbed = false;
document.addEventListener('pointerdown', e => {
  tabbed = false;
  const w = e.target.closest && e.target.closest('[data-w]');          // 물레는 손을 뗄 때가 아니라 누르는 순간에 선다
  if (w && e.isPrimary !== false && (e.button === 0 || e.button === undefined) && G.R && $('ov').hidden) { auInit(); stopWheel(w.dataset.w); }
});
document.addEventListener('click', e => {
  const t = e.target;
  if (!tabbed && document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();   // 눌러서 고른 단추에 자판 초점이 남지 않게
  if (G.R && $('ov').hidden) {
    const w = t.closest('[data-w]'); if (w) { auInit(); return stopWheel(w.dataset.w); }
    const o = t.closest('[data-pick]'); if (o) { auInit(); const [id, i] = o.dataset.pick.split(':'); return choose(id, +i); }
  }
  const yr = t.closest('button[data-yr]'); if (yr) { auInit(); SFX.page(); return ovSixty(+yr.dataset.yr); }
  const b = t.closest('[data-act]'); if (!b) return;
  auInit();
  const a = b.dataset.act;
  if (a === 'start') { if (!db.seen || !db.seen3) ovHow(true); else startRun(); }
  else if (a === 'go' || a === 'again') startRun();
  else if (a === 'how') ovHow(false);
  else if (a === 'sixty') { if (G.R) title(); SFX.page(); ovSixty(); }                      // 결과 창에서 열면 처음 화면으로 나온 뒤에 연다
  else if (a === 'close') closeOv();
  else if (a === 'sound') { db.sound = !db.sound; JU.muted = !db.sound; save(); if (db.sound) { JU.unlock(); JU.play('wood'); } $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; }
  else if (a === 'buzz') { db.buzz = !db.buzz; JU.still = !db.buzz; save(); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; JU.feel('press'); }
  else if (a === 'dual') DS.go();
  else if (a === 'swap') { db.aBelow = !db.aBelow; save(); PD.note(); }
  else if (a === 'table') { SFX.page(); ovTable(); }
  else if (a === 'shout') shout();
  else if (a === 'next') next();
  else if (a === 'title' || a === 'quit') title();
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Tab') { tabbed = true; return; }
  if (tabbed && (e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys[e.code]; if (f) { e.preventDefault(); auInit(); f(); } return; }
  if (!G.R) { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); $('scrTitle').querySelector('[data-act="start"]').click(); } return; }
  const k = e.code.replace(/^Key|^Digit|^Numpad/, '');
  if (e.repeat) return;                                              // 누르고 있다고 물레가 잇달아 서지 않게
  if (k === 'H') { e.preventDefault(); auInit(); SFX.page(); return ovTable(); }
  if (G.phase === 'spin') {
    const slot = k === 'F' ? 'A' : k === 'J' ? 'B' : k === 'Space' ? 'C' : ''; if (!slot) return;
    e.preventDefault(); auInit(); return stopWheel(slot);
  }
  if (G.phase === 'call') {
    if (k === 'Enter') { e.preventDefault(); return shout(); }
    G.R.Y.q.calls.some((c, g) => { const i = k.length === 1 ? CALLKEY[g].indexOf(k) : -1; if (i < 0 || !c.opts[i]) return false; e.preventDefault(); choose(c.id, i); return true; });
    return;
  }
  if (G.phase === 'done' && k === 'Enter') { e.preventDefault(); auInit(); next(); }       // Space 는 세우기에만 쓴다: 넘기다가 새 해의 물레를 세우는 일이 없게
});

// ---------- 컨트롤러 ----------
// 왼쪽 물레는 ZL · L, 오른쪽 물레는 ZR · R, 가운데 물레는 A 로 세운다(돌 때는 가운데를 짚고 있고, 가운데가 서면 남은 물레를 짚는다).
// 나머지는 방향 단추 · 스틱으로 옮기고 A 로 누른다(손맛 틀의 PD). 단추는 자리로 읽는다(닌텐도 자리: 오른쪽 A · 아래 B · 위 X · 왼쪽 Y).
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없어.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 눌러.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 세우기 <b>ZL</b>(L) 왼쪽 · <b>A</b> 가운데 · <b>ZR</b>(R) 오른쪽 · 방향 단추나 스틱으로 옮기고 <b>A</b> 고르기 · <b>X</b> 외치기 · <b>B</b> 창 닫기 · <b>+</b> 표 · <b>−</b> 놀이법. 칸이 바늘을 지날 때마다 왼쪽 물레는 왼손에, 오른쪽 물레는 오른손에, 가운데는 두 손에 톡 하고 와. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A 야.`;
}
const inGame = () => !!(G.R && $('ov').hidden && !$('scrGame').hidden);
const padStop = k => { if (inGame() && G.phase === 'spin') stopWheel(k); };
const firstOn = () => ['C', 'A', 'B'].find(k => W[k].kind && W[k].on);
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.R ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovKind : !G.R ? 't' : G.phase + (G.phase === 'spin' ? live().filter(k => W[k].on).join('') : '') + (G.R.Y ? G.R.Y.n : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] || null : ctx === 't' ? ls.find(e => e.dataset.act === 'start') || null
    : G.phase === 'spin' ? ls.find(e => e.dataset.w === firstOn()) || null : G.phase === 'call' ? ls.find(e => e.dataset.pick) || null : ls.find(e => e.classList.contains('big')) || null,
  key: el => { const d = el.dataset; return d.w ? 'w' + d.w : d.pick ? 'p' + d.pick : d.yr ? 'y' + d.yr : d.act ? 'a' + d.act : ''; },
  zone: el => el.closest('#hud') ? 'hud' : '',
  wrap: el => el.classList.contains('opt'),
  scroll: () => !$('ov').hidden ? $('ovBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => JU.unlock(),
  back: () => !$('ov').hidden ? G.ovKeys && G.ovKeys.Escape : null,
  on: {
    zl: () => padStop('A'), l: () => padStop('A'), zr: () => padStop('B'), r: () => padStop('B'),
    x: () => { if (inGame() && G.phase === 'call') shout(); },
    plus: () => { if (!$('ov').hidden) { if (G.ovKind === 'table') closeOv(); } else if (inGame()) { SFX.page(); ovTable(); } },
    minus: () => { if (!$('ov').hidden) { if (G.ovKind === 'how') { const f = G.ovKeys && G.ovKeys.Escape; if (f) f(); } } else ovHow(false); }
  }
});

// ---------- 시작 ----------
function boot(d) {
  load(d); DS.init({ audio: () => JU.A && JU.A.ctx }); title();
  ST.all().then(rows => { if (absorb(rows) && !G.R) title(); });      // 플레이 통계에 쌓인 기록을 장부에 더한다(저장 자리가 막힌 곳에서는 빈 목록이 온다)
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
window.__ml = {                                                       // 검사용 창구
  G, W, ML, D, SFX, live, layout, db: () => db, top: k => ML.top(W[k].th, W[k].n),
  stopAt: (k, i) => { const w = W[k]; w.ease = null; w.th = ML.angleAt(w.th, i, w.n); stopWheel(k); },
  timeUp: () => timeUp(), hold: v => { G.hold = !!v; }
};
})();
