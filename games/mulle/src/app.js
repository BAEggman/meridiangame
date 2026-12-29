// 천기 물레 — 화면 · 소리 · 한 해의 흐름
(function () {
'use strict';
const D = DATA, ML = globalThis.ML, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const Q = new URLSearchParams(location.search), FAST = Q.has('fast');      // fast 검사할 때는 기다리지 않는다 · lv 난이도를 못 박는다(검사 · 사진용)
const wait = ms => new Promise(r => setTimeout(r, FAST ? 0 : ms));
const EL = i => D.els[i], QI = i => D.qi[i];
const hk = x => `${esc(x.h)}<i>${esc(x.k)}</i>`;
const SLOTS = ['A', 'C', 'B'];                                    // 물레의 자리. 화면의 왼쪽부터: A 왼쪽 · C 가운데 · B 오른쪽
const KEYCAP = { A: 'F', C: 'Space', B: 'J' }, PADCAP = { A: 'ZL', C: '', B: 'ZR' }, SIDE = { A: '왼쪽', C: '가운데', B: '오른쪽' };
const CALLKEY = ['1234567890', 'QWERTY', 'ASD'];                  // 외칠 것의 글쇠: 첫 줄은 숫자, 둘째 줄은 Q W E R T Y, 셋째 줄은 A S D
const nowMin = () => Date.now() / 60000;

// ---------- 저장 ----------
const KEY = 'mulle.v1';
// runs · wins · best 는 「세 물레」의 기록이고 다른 판의 기록은 m[판] 에 있다. mode 고른 판 · lvMode 난이도(auto 맞춤 · 1 ~ 3) · lv[판] 맞춤이 정한 단 · how[판] 놀이법을 봤나
let db = { v: 1, runs: 0, wins: 0, best: 0, sound: true, buzz: true, aBelow: false, seen: false, seen3: false, book: {}, bookAt: 0, mode: 'same', lvMode: 'auto', lv: {}, m: {}, how: {} };
function load(extra) {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  Object.assign(db, extra && extra.db || {}, s || {});
  if (!db.book || typeof db.book !== 'object') { db.book = {}; db.bookAt = 0; }
  for (const k of ['lv', 'm', 'how']) if (!db[k] || typeof db[k] !== 'object') db[k] = {};
  if (!ML.MODES[db.mode]) db.mode = 'same';
  if (db.lvMode !== 'auto' && !ML.LEVELS[db.lvMode]) db.lvMode = 'auto';
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장이 막힌 곳에서는 이번 방문 동안만 */ } }
const rec = m => m === 'same' ? db : db.m[m] || (db.m[m] = { runs: 0, wins: 0, best: 0 });      // 그 판의 기록
const autoLv = m => ML.LEVELS[db.lv[m]] ? db.lv[m] : m === 'same' ? 2 : 1;      // 맞춤: 새 판은 쉬움에서, 「세 물레」는 예전 그대로 보통에서 시작한다
const lvOf = m => +Q.get('lv') || (db.lvMode === 'auto' ? autoLv(m) : db.lvMode), lvName = n => ML.LEVELS[n].name;
const sawHow = m => m === 'same' ? db.seen && db.seen3 : !!db.how[m];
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
const only = k => k && live().length === 1 ? live()[0] : k;     // 물레가 하나뿐인 판에서는 어느 글쇠 · 어느 단추로도 그 물레가 선다
const RAD = Math.PI / 180, R1 = 84, R0 = 24, RL = 56;
const P = (r, a) => [+(r * Math.sin(a * RAD)).toFixed(2), +(-r * Math.cos(a * RAD)).toFixed(2)];
const wedge = (r0, r1, a0, a1) => { const [x0, y0] = P(r0, a0), [x1, y1] = P(r1, a0), [x2, y2] = P(r1, a1), [x3, y3] = P(r0, a1); return `M${x0} ${y0}L${x1} ${y1}A${r1} ${r1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 0 0 ${x0} ${y0}Z`; };
const QIPOS = ['三之氣', '四之氣', '五之氣', '終之氣', '初之氣', '二之氣'];      // 六氣 물레의 바깥 자리: 위에서 시계 방향으로
const branchOf = i => D.branches.filter(b => b.el === i).map(b => `<tspan class="${b.reg ? 'reg' : 'out'}" data-b="${b.h}">${b.h}</tspan>`).join('');
// 물레의 꼴마다 hub 가운데 글 · top 위 바늘 · foot 아래 바늘 · side 바깥 자리 이름(칸 i 자리: [글, 작은 글, 금색인가]) · cell 칸의 글 [꼴, 높이, 글]. 물음에 top · side 가 있으면 그것을 쓴다
const elCell = i => [['t1', 7, esc(EL(i).h)], ['t3', 21, esc(EL(i).k)]], qiCell = i => [['t2', -1, esc(QI(i).name)], ['t2 r', 15, esc(QI(i).root)]], yinCell = i => [['t1', 5, esc(EL(i).h)], ['yn', 21, ML.YIN[i][0]]];
const KIND = {
  un: { hub: '五運', top: '大運 · 初運', side: i => [D.ord[i] + '運'], cell: elCell },
  ji: { hub: '歲支', top: '歲支의 오행', side: () => [], cell: i => elCell(i).concat([['br', -9, branchOf(i)]]) },
  qi: { hub: '六氣', top: '司天 · 三之氣', foot: '在泉 · 終之氣', cloud: true, side: i => [QIPOS[i], { 1: '司天 左', 2: '在泉 右', 4: '在泉 左', 5: '司天 右' }[i]], cell: qiCell },      // 司天 左 四 · 右 二, 在泉 左 初 · 右 五
  yz: { hub: '主運', side: () => [], cell: yinCell },
  yk: { hub: '客運', side: () => [], cell: yinCell },
  gq: { hub: '客氣', side: () => [], cell: qiCell },
  pr: { hub: '地支', side: () => [], cell: i => [['t1 pr', 5, D.pairs[i]], ['t3', 20, ML.cells(D, 'pr')[i].k]] },
  // 主氣의 고리. 고리는 서 있고 해가 시계 방향으로 돈다(각도 셈은 다른 물레와 같고 그릴 때만 뒤집는다)
  hq: { hub: '主氣', side: () => [], sun: true, cell: i => { const q = QI(ML.HOST[(i + 2) % 6]); return [['t2', -9, esc(q.name)], ['t2 r', 7, esc(q.root)], ['t3 st', 22, QIPOS[i]]]; } },
  // 客主加臨: 안쪽에서 客氣가 돌고, 바깥 고리(主氣)는 서 있다
  mq: { hub: '客氣', top: '司天 · 三之氣', side: i => [QIPOS[i]], ring: true, r: [20, 71, 47], out: 116, cell: i => [['t2', -2, esc(QI(i).name)], ['t2 r', 12, esc(QI(i).root)]] }
};
// 보는 자리(viewBox): [넉넉할 때, 작을 때]. 작을 때는 바깥 이름을 빼고 물레를 키운다. 물레가 둘 이하면 이름을 한 글자로 줄여 남긴다
const VIEW = { std: [[-120, -124, 240, 250], [-90, -120, 180, 240]], two: [[-120, -124, 240, 250], [-107, -122, 214, 244]], hq: [[-120, -122, 240, 244], [-112, -114, 224, 228]], mq: [[-146, -140, 292, 270], [-124, -138, 248, 260]] };
const view = (kind, tight) => (VIEW[kind] || (live().length < 3 ? VIEW.two : VIEW.std))[tight ? 1 : 0];
const xiang = (kind, i) => ({ qi: i, gq: i, mq: i, hq: ML.HOST[(i + 2) % 6] })[kind] === 3;      // 少陽相火의 칸. 君火와 오행이 같아 빛깔을 조금 달리 한다
function wheelSvg(kind) {
  const K = KIND[kind], cells = ML.cells(D, kind), n = cells.length, s = 360 / n, [r0, r1, rl] = K.r || [R0, R1, RL], top = K.ring ? 109 : r1;
  let secs = '', labs = '', ring = '';
  for (let i = 0; i < n; i++) {
    const [lx, ly] = P(rl, i * s), cls = `e${cells[i].el}${xiang(kind, i) ? ' sub' : ''}${cells[i].el === 5 && i % 2 ? ' alt' : ''}`;
    secs += `<path class="sec ${cls}" d="${wedge(r0, r1, i * s - s / 2, i * s + s / 2)}"/>`;
    labs += `<g class="lab ${cls}" data-x="${lx}" data-y="${ly}">${K.cell(i).map(t => `<text class="${t[0]}" y="${t[1]}">${t[2]}</text>`).join('')}</g>`;
  }
  if (K.ring) for (let i = 0; i < 6; i++) {                                                 // 바깥 고리: 主氣
    const h = ML.HOST[(i + 2) % 6], q = QI(h), [x, y] = P(90, i * 60), sub = h === 3 ? ' sub' : '';
    ring += `<path class="rsec e${q.el}${sub}" d="${wedge(74, 106, i * 60 - 30, i * 60 + 30)}"/><g class="rtx e${q.el}${sub}"><text x="${x}" y="${y - 2}">${esc(q.name)}</text><text x="${x}" y="${y + 11}">${esc(q.root)}</text></g>`;
  }
  const puffs = [[-74, 8], [-55, 10], [-34, 9], [-12, 10], [10, 9], [32, 10], [54, 9], [74, 8]].map(p => `<circle cx="${p[0]}" cy="1" r="${p[1]}"/>`).join('');
  const cloud = K.cloud ? `<g class="cloud"><path d="M${-R1 - 2} 0A${R1 + 2} ${R1 + 2} 0 0 1 ${R1 + 2} 0Z"/>${puffs}</g>` : '';
  const ptr = `<path class="ptr" d="M0 ${-top + 7}L-8 ${-top - 11}L8 ${-top - 11}Z"/>`, rays = [0, 45, 90, 135].map(a => `<path d="M0 -12.5V12.5" transform="rotate(${a})"/>`).join('');
  return `<svg viewBox="${view(kind).join(' ')}" aria-hidden="true">
    <circle class="rim" r="${K.ring ? 109 : r1 + 3}"/>${ring}
    ${K.sun ? `${secs}${labs}<g class="disc">${ptr}<g class="sun" transform="translate(0 -103)">${rays}<circle r="8"/></g></g>` : `<g class="disc">${secs}${labs}</g>`}${cloud}
    <circle class="hub" r="${r0 - 3}"/><text class="hubt" y="5">${K.hub}</text>
    ${K.sun ? '' : ptr}<text class="pos top" y="${-top - 27}"></text><path class="ask" d=""/>
    ${K.foot ? `<path class="ptr" d="M0 ${R1 - 7}L-8 ${R1 + 11}L8 ${R1 + 11}Z"/><text class="pos top" y="120">${K.foot}</text>` : ''}
    <g class="names"></g></svg>`;
}
// 위 바늘의 이름 · 바깥 자리 이름 · 묻는 자리. 물음마다 다르고, 물레와 함께 돌지 않는다
function setNames(w) {
  const q = w.q, K = KIND[w.kind], n = w.n, side = q.side || K.side, r = K.out || 109; let out = '';
  for (let i = 1; i < n; i++) {
    const [t, u, gold] = side(i); if (!t || (K.foot && i === n / 2)) continue;
    const [x, y] = P(r, i * 360 / n), [sx, sy] = P(K.ring ? r + 1 : 99, i * 360 / n), mine = q.ask === i, end = K.ring && Math.abs(x) > 9 ? ` style="text-anchor:${x > 0 ? 'start' : 'end'}"` : '';
    out += `<g class="side${gold ? ' gold' : ''}${mine ? ' mine' : ''}"><text class="pos long" x="${x}" y="${y + (u ? -1 : i === n / 2 ? 9 : 4)}"${end}>${t}</text>${u ? `<text class="pos long sub" x="${x}" y="${y + 10}">${u}</text>` : ''}<text class="pos short" x="${sx}" y="${sy + 5}">${t[0]}</text></g>`;
  }
  w.names.innerHTML = out; w.topEl.textContent = q.top !== undefined ? q.top : K.top || '';
  w.askEl.setAttribute('d', q.ask === undefined ? '' : wedge(20, 107, q.ask * 60 - 30, q.ask * 60 + 30));
}
// 이번 물음에 쓰는 물레를 자리마다 맞춘다. 꼴이 그대로면 다시 그리지 않는다
function setWheels(q) {
  for (const k of SLOTS) { const x = q.wheels.find(v => v.slot === k) || null, w = W[k]; w.q = x; w.was = w.kind; w.kind = x && x.kind; }      // 먼저 어느 자리를 쓰는지 정한다(보는 자리가 물레 수에 달렸다)
  for (const k of SLOTS) {
    const w = W[k], x = w.q;
    w.btn = w.btn || $('wheel' + k); w.box = w.box || $('box' + k); w.cap = w.cap || $('cap' + k); w.box.hidden = !x;
    if (!x) { w.on = false; w.ease = null; continue; }
    w.btn.setAttribute('aria-label', x.name + ' 물레 세우기');
    if (w.was !== x.kind) {
      w.n = ML.cells(D, x.kind).length;
      w.btn.innerHTML = wheelSvg(x.kind); w.svg = w.btn.firstElementChild;
      w.disc = w.btn.querySelector('.disc'); w.names = w.btn.querySelector('.names'); w.topEl = w.btn.querySelector('.pos.top'); w.askEl = w.btn.querySelector('.ask'); w.secs = Array.from(w.btn.querySelectorAll('.sec'));
      w.labs = Array.from(w.btn.querySelectorAll('.lab')).map(g => ({ g, x: g.dataset.x, y: g.dataset.y }));
      w.th = -G.R.rnd() * 360; w.w = 0; w.on = false; w.idx = null; w.shown = null; w.ease = null; w.last = -1; w.cog = 0; w.ok = null; w.zoom = w.zoom || 1; G.sig = '';
    }
    setNames(w);
  }
}
function draw(w) {
  const sun = KIND[w.kind].sun;
  w.disc.setAttribute('transform', `rotate(${(sun ? -w.th : w.th).toFixed(2)})`);
  const back = sun ? 0 : (-w.th).toFixed(2), z = w.zoom === 1 ? '' : ` scale(${w.zoom})`;
  for (const L of w.labs) L.g.setAttribute('transform', `translate(${L.x} ${L.y})${z} rotate(${back})`);     // 글자는 늘 바로 선다
}
function mark(w, idx) {                          // 바늘 밑의 칸만 밝게(六氣 물레는 아래 바늘의 칸도, 客主加臨은 묻는 자리의 칸도)
  const off = w.kind === 'qi' ? 3 : w.kind === 'mq' ? w.q.ask : 0, at = i => idx !== null && i === idx, at2 = i => idx !== null && off > 0 && i === (idx + off) % 6;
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
// 창의 크기에 맞춰 셋 가운데 하나: T 물레를 한 줄에 크게, 그 아래에 넓은 칸(「세 물레」만) · S 오른쪽에 좁은 칸 · P 위에서 아래로(휴대폰 세로)
// 물레가 작아지면(tight) 바깥 자리 이름을 빼거나 한 글자로 줄이고 칸의 글자를 키운다
function layout() {
  if ($('scrGame').hidden) return;
  if (inRoom()) { document.body.dataset.mode = 'coin'; document.body.dataset.lay = window.innerWidth <= 640 || window.innerWidth < window.innerHeight ? 'P' : 'S'; return; }
  const w = window.innerWidth, h = window.innerHeight, ks = live(), n = ks.length || 1, box = $('wheels'), cs = document.body;
  const lay = w <= 640 || w < h ? 'P' : G.R && G.R.mode === 'same' && h >= 720 ? 'T' : 'S', gap = lay === 'P' ? 6 : 14;
  cs.dataset.lay = lay; cs.dataset.n = n; cs.dataset.mode = G.R ? G.R.mode : '';
  const bw = box.clientWidth, room = c => lay === 'P' ? h * (n === 1 ? .4 : .36) : box.clientHeight - c - 16;                 // c 물레 밑에 적는 글의 높이
  const wide = (bw - gap * (n - 1)) / n, tall = t => Math.max(...ks.map(k => { const v = view(W[k].kind, t); return v[3] / v[2]; }));      // 너비가 1 일 때의 높이
  let size = Math.min(wide, room(24) / tall(false)); const tight = size < 190;
  if (tight) size = Math.min(wide, room(38) / tall(true));
  size = Math.max(84, Math.floor(size));
  box.style.setProperty('--ws', size + 'px'); box.classList.toggle('tight', tight); box.classList.toggle('few', n < 3);
  for (const k of ks) { const v = W[k], b = view(v.kind, tight); v.zoom = tight && !VIEW[v.kind] ? 1.24 : 1; v.svg.setAttribute('viewBox', b.join(' ')); v.btn.style.aspectRatio = b[2] + '/' + b[3]; draw(v); }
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
const G = { R: null, run: 0, phase: '', t: 0, frac: 1, call: null, msg: '', hold: false, timeout: false, ovKeys: null, ovKind: '', links: null, was: 0, moved: 0, sum: null, paid: null, warn: '', selling: -1, more: false, fresh: false, news: [], quit: '' };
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
const cellText = c => c.y ? `${c.h}(${c.y[0]})` : c.h;                                       // 主運 · 客運은 五音까지
const saidText = (c, v) => c.many ? c.opts.filter(o => v.indexOf(o.v) >= 0).map(o => o.h).join(' · ') : (c.opts.find(o => o.v === v) || { h: '' }).h;
const regTag = b => b.reg ? '<em class="reg">正位</em>' : '<em class="reg out">正位 아님</em>';
const unit = () => G.R.M.unit || '해';
const NUM = { 2: '둘', 3: '셋', 4: '넷', 6: '여섯', 10: '열' }, ORD = n => ['첫', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째'][n];
// 물레 밑의 글. 세우는 동안에는 이름과 글쇠, 다 세운 뒤에는 무엇이 섰는지
function capHtml(w) {
  const q = w.q, k = w.k, Y = G.R.Y;
  if (G.phase === 'spin') return `<span>${q.name}</span>${w.on ? `<kbd>${KEYCAP[k]}</kbd>${PADCAP[k] ? `<kbd class="padonly">${PADCAP[k]}</kbd>` : ''}<kbd class="padonly ring">A</kbd>` : ' <span class="fine">섰어</span>'}`;
  if (G.phase === 'judge') return `<span>${q.name}</span>`;
  if (w.kind === 'qi') return `<span>司天 <b>${esc(QI(q.want).h)}</b></span><span>在泉 <b>${esc(QI((q.want + 3) % 6).h)}</b></span>`;
  if (w.kind === 'mq') return `<span>司天 <b>${esc(QI(q.want).h)}</b></span><span>${QIPOS[q.ask]}의 客氣 <b>${esc(QI((q.want + q.ask) % 6).h)}</b></span>`;
  if (w.kind === 'ji') return `<span>歲支 ${esc(q.from.h)} <b>${hk(EL(q.want))}</b></span>${G.phase === 'done' || Y.aid ? `<span>${regTag(q.from)}</span>` : ''}`;
  if (w.kind === 'un') return `<span>大運 <b>${hk(EL(q.want))}</b></span>`;
  return `<span>${q.name} <b>${esc(cellText(cellName(w, q.want)))}</b></span>`;
}
function resRows(Y, bad) {                          // bad 틀린 줄만(엽전 놀이는 셈이 먼저 보여야 한다)
  const row = (ok, label, body, wide) => `<div class="r ${ok ? 'ok' : 'no'}${wide || label.length + body.replace(/<[^>]+>/g, '').length > 13 ? ' wide' : ''}"><span>${label.replace('그날의 ', '')}</span><div>${body}</div><em>${ok ? '맞음' : '틀림'}</em></div>`, out = [];
  Y.q.wheels.forEach(w => { const ok = Y.wheels.ok[w.slot]; out.push(row(ok, w.name, `<b>${esc(cellText(cellName(w, w.want)))}</b>${ok ? '' : ` <u>${esc(cellName(w, Y.wheels.at[w.slot]).h)}에 세움</u>`}`)); });
  if (Y.call) Y.q.calls.forEach(c => { const ok = Y.call.ok[c.id], s = saidText(c, Y.call.said[c.id]); out.push(row(ok, c.short || c.name, `<b>${esc(c.text)}</b>${ok ? '' : ` <u>${s ? esc(s) + '라고 외침' : '고르지 않고 외침'}</u>`}`, c.many)); });
  const xs = bad ? out.filter(x => x.indexOf('class="r no') >= 0) : out;
  return xs.length ? `<div class="res">${xs.join('')}</div>` : '';
}
// 풀이 표(core.js 의 grids): 물은 칸이 든 줄을 금색으로 두른다
function gridHtml(g) {
  const c = (x, i) => `<td class="${i === g.at ? 'at' : ''}${x.gold ? ' gold' : ''}${x.mark ? ' m-' + x.mark : ''}">${x.list ? x.list.join('<br>') : `<b class="${x.el >= 0 ? 'c' + x.el : ''}">${x.h.length === 4 ? x.h.slice(0, 2) + '<br>' + x.h.slice(2) : x.h}</b>`}</td>`;
  return `<table class="grid"><tr><th></th>${g.head.map((h, i) => `<th class="${i === g.at ? 'at' : ''}">${h}</th>`).join('')}</tr>${g.rows.map(r => `<tr><th>${r.name}</th>${r.cells.map(c).join('')}</tr>`).join('')}</table>`;
}
// 쉬움 단과 첫 해에 놓는 표: 어느 물레끼리 같은 빛깔이면 무슨 이름인가
const RULE3 = [['天符', '왼쪽 = 오른쪽 위'], ['歲會', '왼쪽 = 가운데(正位)'], ['同天符', '왼쪽 = 오른쪽 아래, 太過'], ['同歲會', '왼쪽 = 오른쪽 아래, 不及']];
// 외칠 것의 단추를 몇 줄로 놓나: [넓은 칸 · 휴대폰, 좁은 칸]
const colsOf = c => { const n = c.opts.length, L = Math.max(...c.opts.map(o => o.h.length)); return n === 6 ? [L < 3 ? 6 : 3, L < 2 ? 6 : 3] : n === 5 ? [5, L > 2 ? 2 : 3] : n === 8 ? [4, 4] : n === 4 ? [4, 2] : [n, n]; };
const KB = { 1: '<span><kbd>Space</kbd></span>', 2: '<span><kbd>F</kbd> 왼쪽</span> <span><kbd>J</kbd> 오른쪽</span>', 3: '<span><kbd>F</kbd> 왼쪽</span> <span><kbd>Space</kbd> 가운데</span> <span><kbd>J</kbd> 오른쪽</span>' };
function panelHtml() {
  const R = G.R, Y = R.Y, q = Y.q, n = q.wheels.length;
  if (G.phase === 'spin' || G.phase === 'judge') {
    const kind = q.wheels[0].kind, how = kind === 'hq' ? '해가 맞는 자리에 왔을 때 눌러.' : kind === 'mq' ? '그해의 司天이 <b>위 바늘</b> 밑에 왔을 때 눌러.' : '맞는 칸이 <b>위 바늘</b> 밑에 왔을 때 물레를 눌러.';
    return `<ol class="steps">${q.wheels.map(w => `<li class="${W[w.slot].on ? '' : 'set'}">${n > 1 ? `<span>${SIDE[w.slot]}</span>` : ''}${w.hint}</li>`).join('')}</ol>${Y.aid && q.aid ? `<p class="aid">${q.aid}</p>` : ''}
      ${R.Z ? payHtml(false) + actsHtml() : ''}<p class="fine">${Y.cloud ? '<b class="cl">구름 낀 해.</b> 六氣 물레의 위쪽이 안 보여. 아래 바늘에 올 在泉을 보고 세워.' : `${how}<span class="kb">${KB[n]}</span>`}</p>`;
  }
  if (G.phase === 'call') {
    const grp = (c, g) => { const [a, b] = colsOf(c); return `<div class="grp"><h3>${c.name}${c.many ? ` <span class="fine">${c.need ? NUM[c.need] + '을 골라' : c.opts.length > 1 ? '맞는 것을 모두' : '맞으면 골라'}</span>` : ''}</h3><div class="seg" style="--n:${a};--s:${b}">${c.opts.map((o, i) => {
      const on = c.many ? G.call[c.id].indexOf(o.v) >= 0 : G.call[c.id] === o.v;
      return `<button class="opt l${o.h.length}${on ? ' on' : ''}" data-pick="${c.id}:${i}">${o.h}<i>${o.h.length > 3 ? `<kbd>${CALLKEY[g][i]}</kbd> ` : ''}${esc(o.k)}${R.Z ? ` ×${YJ.mulOf(R.Z, o.v)}` : ''}</i>${o.h.length > 3 ? '' : `<kbd>${CALLKEY[g][i]}</kbd>`}</button>`; }).join('')}</div></div>`; };
    let tip = Y.aid && q.aid || '';
    if (R.mode === 'same' || R.Z) { const sm = G.call.sm || [], both = sm.indexOf('tf') >= 0 && sm.indexOf('sh') >= 0; tip = both ? `<b class="cl">天符 + 歲會 = 太乙天符</b>${R.Z ? ' ×' + (YJ.mulOf(R.Z, 'tf') + YJ.mulOf(R.Z, 'sh') + YJ.mulOf(R.Z, 'tai')) : ''}` : Y.aid ? RULE3.map(r => `<span class="rule"><b>${r[0]}</b> ${r[1]}</span>`).join('') : '세 물레의 빛깔을 견줘 봐. 아무 이름도 안 서면 고르지 말고 외쳐.'; if (R.Z && R.Z.step >= YJ.RULE.xing) tip = `${both || Y.aid ? tip : ''} <span class="rule"><b>天刑</b> 오른쪽(司天)이 왼쪽(大運)을 克</span>`; }
    return `<div class="calls">${q.calls.map(grp).join('')}</div>${tip ? `<p class="fine tip${R.mode === 'same' || R.Z ? '' : ' aid'}">${tip}</p>` : ''}
      <div class="foot"><button class="big" data-act="shout">외치기<kbd>Enter</kbd><kbd class="padonly">X</kbd></button></div>`;
  }
  const why = q.why.map(l => `<li class="${l.t}">${esc(l.text)}</li>`).join('');
  if (R.Z) return `${resRows(Y, true)}${calcHtml(Y.pay)}<ul class="why">${why}</ul><div class="foot"><button class="big" data-act="next">${R.Z.left > 0 ? '다음 해' : '절기 마치기'}<kbd>Enter</kbd></button></div>`;
  const gain = `<p class="gain">실 <b>+${Y.gain}자</b>${Y.peek ? ' <span class="cl">표를 봐서 덤 없음</span>' : Y.mult > 1 ? ` <span>이음 ×${Y.mult}</span>` : ''}</p>`;
  return `${resRows(Y)}<ul class="why">${why}</ul>${q.grids ? `<div class="grids">${q.grids.map(gridHtml).join('')}</div>` : ''}<div class="foot">${gain}<button class="big" data-act="next">${R.over ? '결과 보기' : '다음 ' + unit()}<kbd>Enter</kbd></button></div>`;
}
// 판에 적는 물음. 글자 수에 맞춰 크기가 줄어든다(style.css 의 --u)
function plateHtml(q) {
  const u = q.plate.reduce((a, x) => a + (x.e ? x.e.length * .55 : (x.h || x.s).length + x.k.length * .3) + .4, 0);
  return `<div class="gz" style="--u:${u.toFixed(1)}">${q.plate.map(x => x.e ? `<em>${x.e}</em>` : `<span${x.s ? ' class="ask"' : ''}>${x.h || x.s}<i>${x.k}</i></span>`).join('')}</div>`;
}
function render() {
  if (coin() && inRoom()) return renderRoom();
  const R = G.R, Y = R && R.Y; if (!Y) return;
  const q = Y.q, m = ML.mult(R), sel = $('panel').dataset.phase, done = G.phase === 'done';
  if (R.Z) hudCoin(); else {
  $('hudYear').innerHTML = `<b>${Y.n + 1}</b> / ${R.n}${unit()}${Y.cloud ? ' <span class="cl">구름</span>' : ''}<span class="lvn"> · ${lvName(R.lv)}</span>`;
  $('hudLives').innerHTML = `가닥<span class="lv">${Array.from({ length: R.U.lives }, (_, i) => `<i class="${i < R.lives ? '' : 'off'}"></i>`).join('')}</span>`;
  $('hudCombo').innerHTML = R.combo > 0 ? `<span class="more1">${R.combo}번 </span>이음<span class="more1"> · 다음</span> ×${m}` : '';
  $('hudThread').innerHTML = `실 <b>${R.thread}</b>자`; }
  $('plate').innerHTML = `${plateHtml(q)}<div id="bar"><i id="barFill"></i></div>`;
  $('panel').innerHTML = panelHtml(); $('panel').dataset.phase = G.phase === 'judge' ? 'spin' : G.phase;
  if (sel !== $('panel').dataset.phase) $('panel').scrollTop = 0;
  for (const k of live()) {
    const w = W[k], cl = w.box.classList; w.cap.innerHTML = capHtml(w); w.btn.disabled = !(G.phase === 'spin' && w.on);
    cl.toggle('cloudy', w.kind === 'qi' && Y.cloud && G.phase === 'spin'); cl.toggle('spin', w.on);
    cl.toggle('hush', !done && (w.q.hush === 2 || (w.q.hush === 1 && !Y.aid)));                 // 바깥 이름을 감춘다
    cl.toggle('veil', !done && !!R.U.hard);                                                    // 어려움: 客主加臨의 바깥 고리(主氣)를 가린다
    if (w.kind === 'ji') { w.btn.classList.toggle('open', done); w.btn.querySelectorAll('.br tspan').forEach(t => t.classList.toggle('me', t.dataset.b === w.q.from.h)); }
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
  const mode = db.mode, lv = lvOf(mode);
  G.R = ML.newRun(D, seed, { mode, lv, book: db.book, now: nowMin(), open: rec(mode).deep || 0 }); G.was = ML.progress(D, mode, db.book)[0]; G.moved = 0; G.more = false; G.sum = G.paid = null;
  ST.begin('mulle', { mode: lvName(lv), name: ML.MODES[mode].name });
  for (const k of SLOTS) W[k].kind = null;                 // 판마다 물레를 새로 놓는다
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  if (!sawHow(mode)) { if (mode === 'same') db.seen = db.seen3 = true; else db.how[mode] = 1; save(); }
  if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
  if (G.R.Z) showRoom(); else startYear();
}
function startYear() {
  closeOv();
  const R = G.R, Y = ML.newYear(R); $('room').hidden = true; $('main').hidden = false;
  G.phase = 'spin'; G.t = 0; G.frac = 1; G.call = null; G.timeout = false; G.peeked = false; G.auto = {}; G.links = null;
  setWheels(Y.q);
  for (const k of live()) { const w = W[k]; w.on = true; w.idx = null; w.w = (360 / w.n) / Y.dwell; mark(w, null); ring(w, null); }
  const u = unit(), it = ML.josa(u, '은');
  G.msg = Y.free ? `첫 ${u}${u === '해' ? '야' : '이야'}. 막히면 <b>표</b>를 봐. 첫 ${u}${it} 거저야.` : Y.cloud ? '<b class="cl">구름 낀 해.</b> 六氣 물레는 아래 바늘의 在泉을 보고 세워.' : `${Y.n + 1}번째 ${u}. 물레가 조금 더 빨라졌어.`;
  if (R.Z) G.msg = Y.free ? '첫 해야. 막히면 <b>표</b>를 봐. 첫 해는 거저야.' : R.Z.today === 1 ? `${jieOf(R.Z, R.Z.day)[0]}에는 이 한 해뿐이야.` : `${jieOf(R.Z, R.Z.day)[0]}의 ${ORD(R.Z.today - R.Z.left)} 해${R.Z.left === 1 ? ', 이 절기의 마지막이야' : '야'}.`;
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
  const [p, o] = left.map(x => SIDE[x]);
  G.msg = o ? `하나 섰어. ${p}${ML.josa(p, '과')} ${o}${ML.josa(o, '이')} 남았어.` : `하나 남았어. ${p} 물레도 세워.`; render();
}
function timeUp() {
  if (G.phase !== 'spin') return;
  for (const k of live()) { const w = W[k]; G.auto[k] = w.on; if (w.on) { w.on = false; w.idx = ML.top(w.th, w.n); easeTo(w, ML.angleAt(w.th, w.idx, w.n), 170, true); mark(w, w.idx); } }      // 시간이 다 돼 저절로 선 물레는 통계에 틀림으로 남기지 않는다(답만 본 것으로)
  G.timeout = true; judge();
}
async function judge() {
  const R = G.R, Y = R.Y, q = Y.q, run = G.run, at = {};
  G.phase = 'judge';
  G.frac = G.timeout ? 0 : Math.max(0, 1 - G.t / Y.limit);
  for (const k of live()) at[k] = W[k].idx;
  const r = ML.judgeWheels(R, at, G.frac), right = [], wrong = [], shown = [];
  q.wheels.forEach(w => { ring(W[w.slot], r.ok[w.slot]); (G.auto[w.slot] ? shown : r.ok[w.slot] ? right : wrong).push(w.key); });
  ST.ask({ right, wrong, shown, hint: G.peeked, miss: G.timeout, q: q.id + ' 물레', a: q.wheels.map(w => cellName(w, at[w.slot]).h).join(' · ') });
  note([...right.map(k => [k[0], G.peeked ? 'h' : 'o']), ...wrong.map(k => [k[0], 'x']), ...shown.map(k => [k[0], 'h'])]);
  if (r.all) { SFX.ok(); G.msg = `<span class="good">${q.wheels.length > 1 ? NUM[q.wheels.length] + ' 다 ' : ''}맞게 세웠어.</span>${R.Z ? '' : ` 실 +${r.pts}자${r.speed ? ` (빨라서 +${r.speed})` : ''}`}`; }
  else {
    if (R.Z) SFX.meh(); else SFX.snap();
    const list = q.wheels.filter(w => !r.ok[w.slot]).map(w => { const c = cellName(w, w.want); return `${w.name}${ML.josa(ML.tail(w.name), '은')} <b>${esc(cellText(c))}</b>`; });
    G.msg = `<span class="bad">${G.timeout ? '시간이 다 됐어. ' : ''}${R.Z ? '틀린 칸은 값을 못 받아.' : '실 한 가닥이 끊어졌어.'}</span> ${list.join(' · ')}.`;
  }
  render();
  await wait(r.all ? 450 : 900);
  if (run !== G.run) return;
  q.wheels.forEach(w => { if (r.ok[w.slot]) return; const v = W[w.slot]; easeTo(v, ML.angleAhead(v.th, w.want, v.n), 700); mark(v, w.want); });      // 틀린 물레는 제자리로 돌려 보여 준다
  if (!r.all) { await wait(800); if (run !== G.run) return; }
  if (Y.phase === 'done') return closeYear();                                              // 가닥이 다 끊어졌으면 외침 없이 해를 닫는다
  G.phase = 'call'; G.call = {}; q.calls.forEach(c => { G.call[c.id] = c.many ? [] : null; });
  const u = q.sky; if (u !== undefined) { SFX.sky(u); G.msg += ` <span class="sky"><b>${SKY[u].h}</b><i>${SKY[u].k}</i> ${SKY[u].say}.</span>`; }      // 그해 司天(主氣 판에서는 그때의 主氣)의 하늘
  G.msg += ' 이제 외쳐.'; render();
}
function choose(id, i) {
  if (G.phase !== 'call') return;
  const c = G.R.Y.q.calls.find(x => x.id === id), o = c && c.opts[i]; if (!o) return;
  if (c.many) { const a = G.call[id], j = a.indexOf(o.v); if (j >= 0) a.splice(j, 1); else a.push(o.v); } else G.call[id] = o.v;
  SFX.pick(); render(); toOpen();
}
const unset = c => c.need ? G.call[c.id].length !== c.need : !c.many && G.call[c.id] === null;                 // 아직 안 고른 물음인가
function toOpen() {                               // 칸이 넘쳐 다음 물음이 안 보이면 밀어 올린다
  const i = G.R.Y.q.calls.findIndex(unset), g = i >= 0 && $('panel').querySelectorAll('.grp')[i]; if (g) g.scrollIntoView({ block: 'nearest' });
}
function shout() {
  if (G.phase !== 'call') return;
  const Y = G.R.Y, q = Y.q, empty = q.calls.find(unset);
  if (empty) { G.msg = `<span class="bad">${empty.need ? `${NUM[empty.need]}을 골라야 해. 지금은 ${G.call[empty.id].length}개야.` : `먼저 골라: ${empty.name}.`}</span>`; SFX.nudge(); render(); return toOpen(); }
  const C = ML.judgeCall(G.R, G.call), told = c => c.tell && Y.aid, of = f => q.calls.filter(f).map(c => c.key), right = of(c => C.ok[c.id] && !told(c)), wrong = of(c => !C.ok[c.id]), shown = of(c => C.ok[c.id] && told(c));      // shown 귀띔에 답이 보였던 것
  ST.ask({ right, wrong, shown, hint: G.peeked, q: q.id + ' 외침', a: q.calls.map(c => saidText(c, C.said[c.id])).filter(Boolean).join(' · ') });
  note([...right.map(k => [k[0], G.peeked ? 'h' : 'o']), ...wrong.map(k => [k[0], 'x']), ...shown.map(k => [k[0], 'h'])]);
  if (G.R.Z) closeCoin(); else closeYear();
}
function closeYear() {
  const R = G.R, Y = R.Y, C = Y.call, q = Y.q, r = rec(R.mode);
  ML.endYear(R);
  G.phase = 'done';
  if (q.tag) note([[q.tag, Y.perfect ? 'o' : 'x']]);
  if (R.over) {
    r.runs++; if (R.won) r.wins++; if (R.thread > r.best) r.best = R.thread;
    if (db.lvMode === 'auto' && !Q.has('lv')) { db.lv[R.mode] = ML.adapt(R.lv, R); G.moved = db.lv[R.mode] - R.lv; }      // 맞춤: 다음 판의 단
    save(); ST.end(R.won ? 'clear' : 'loss', { points: R.thread });
  }
  const names = R.mode === 'same' ? ML.truth(Y.y) : [];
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
  if (G.R.Z) return nextCoin();
  if (G.R.over) ovEnd(); else startYear();
}

/*{{ROOM}}*/

// ---------- 겹쳐 뜨는 창 ----------
function openOv(html, keys, kind) { $('ovBody').innerHTML = html; $('ov').hidden = false; G.ovKeys = keys || {}; G.ovKind = kind || ''; $('ovBody').scrollTop = 0; $('scrTitle').inert = $('scrGame').inert = true; PD.sync(); }
function closeOv() { $('ov').hidden = true; G.ovKeys = null; G.ovKind = ''; $('scrTitle').inert = $('scrGame').inert = false; lastT = performance.now(); PD.sync(); }
// 표. 판마다 한 장이고, 위의 단추로 다른 판의 표도 본다. 칸의 밑줄은 장부의 색: 금색 맞힌 것 · 붉은색 마지막에 틀린 것
const trow = (xs, tag) => `<tr>${xs.map(x => { const [h, c] = Array.isArray(x) ? x : [x, '']; return `<${tag || 'td'}${c ? ` class="${c}"` : ''}>${h}</${tag || 'td'}>`; }).join('')}</tr>`, thead = xs => trow(xs, 'th');
const tone = (...keys) => { const v = keys.map(k => ML.state(db.book[k])); return v.some(x => x === 1) ? 'k1' : v.some(x => x > 1) ? 'k2' : ''; };
const elB = (i, t) => `<b class="c${i}">${t}</b>`, qiB = (u, two) => elB(QI(u).el, two ? QI(u).name + '<br>' + QI(u).root : QI(u).h), pairB = p => D.branches.find(b => b.h === p[0]), ST6 = ML.STEP.map(x => x[0] + '之氣'), ST5 = D.ord.map(o => o + '運');
const TABLE = {
  same() {
    const S = D.stems, B = D.branches;
    const run = [0, 1, 2, 3, 4].map(i => trow([`${S[i].h} · ${S[i + 5].h}`, [elB(S[i].d, EL(S[i].d).h + '運'), tone('un/' + S[i].h, 'un/' + S[i + 5].h)]])).join('');
    const sky = D.pairs.map(p => { const b = pairB(p); return trow([`${p[0]} · ${p[1]}`, [qiB(b.u), tone('qi/' + p[0], 'qi/' + p[1])], qiB((b.u + 3) % 6)]); }).join('');
    const land = D.els.map((e, i) => trow([elB(i, e.h), B.filter(b => b.el === i && b.reg).map(b => b.h).join(' '), `<span class="out">${B.filter(b => b.el === i && !b.reg).map(b => b.h).join(' ') || '·'}</span>`])).join('');
    const rules = D.rules.map(r => trow([`<b>${r.h}</b><i>${esc(r.k)}</i>`, esc(r.rule), `${r.n}해`])).join('');
    return `<div class="tabs3">
    <div><h3>왼쪽 · 天干 → 大運</h3><table>${thead(['天干', '大運'])}${run}</table>
      <p>陽干 ${S.filter(s => s.yang).map(s => s.h).join(' ')} → <b>太過</b><br>陰干 ${S.filter(s => !s.yang).map(s => s.h).join(' ')} → <b>不及</b></p></div>
    <div><h3>가운데 · 歲支의 오행</h3><table>${thead(['오행', '正位', '正位 아님'])}${land}</table>
      <p>寅 申 巳 亥는 오행이 같아도 歲會가 안 돼.</p></div>
    <div><h3>오른쪽 · 地支 → 司天 · 在泉</h3><table>${thead(['地支', '司天', '在泉'])}${sky}</table>
      <p>물레에서 司天과 在泉은 늘 마주 봐.</p></div>
    <div class="wide"><h3>運氣同化</h3><table>${thead(['이름', '판정 기준', '60갑자 가운데'])}${rules}</table></div></div>
    <p class="fine">읽는 법: 대운 = 大運 · 사천 = 司天 · 재천 = 在泉 · 세지 = 歲支(그해의 地支) · 정위 = 正位. 왼쪽 물레를 세우고 위에서 시계 방향으로 읽으면 그해 客運이야(初運이 大運). 오른쪽 물레는 司天이 아래를, 在泉이 위를 보고 선 것으로 쳐서 그렸어. 그래서 司天의 왼쪽인 四之氣가 그림에서는 오른쪽에 와.</p>`;
  },
  yun() {
    const S = D.stems, by = t => S.filter((x, i) => ML.taiHost({ d: x.d, yang: x.yang }, 0) === t).map(x => x.h), line = t => [0, 1, 2, 3, 4].map(p => elB(p, ((t ^ (p & 1)) ? '太' : '少') + ML.YIN[p][0]));
    return `<div class="tabs1"><div><h3>主運 · 해마다 같음</h3><table>${thead([''].concat(ST5))}${trow(['主運'].concat(D.els.map((e, i) => [elB(i, `${e.h} ${ML.YIN[i][0]}`), tone('yz/' + D.ord[i])])))}${trow(['드는 날'].concat(ML.JIEDAY.map(x => `<small>${x}</small>`)))}</table></div>
    <div><h3>客運 · 그해 大運에서 시작해 相生 차례로</h3><table>${thead(['天干'].concat(ST5))}${[0, 1, 2, 3, 4].map(i => trow([`${S[i].h} · ${S[i + 5].h}`].concat([0, 1, 2, 3, 4].map(n => { const p = (S[i].d + n) % 5; return [elB(p, `${EL(p).h} ${ML.YIN[p][0]}`), (n ? '' : 'gold ') + tone('yk/' + S[i].h + D.ord[n], 'yk/' + S[i + 5].h + D.ord[n])]; })))).join('')}</table></div>
    <div><h3>主運의 太少</h3><table>${thead(['天干'].concat(ST5))}${[1, 0].map(t => trow([by(t).join(' ')].concat(line(t)))).join('')}</table>
      <p>大運과 같은 자리에 大運의 太少(陽干은 太, 陰干은 少)를 놓고 앞뒤로 번갈아 가. 그러면 이 두 줄 가운데 하나가 돼.</p>
      <p>客運의 太少는 大運에서 시작해 번갈아 가. 羽에서 角으로 넘어간 뒤는 교재에 두 가지로 적혀 있어서 묻지 않아.</p></div></div>`;
  },
  seat() {
    return `<div class="tabs1"><div><h3>해마다 여섯 걸음의 客氣</h3><table class="six6">${thead([''].concat(ST6))}${thead(['地支'].concat(ML.SEAT.map((x, i) => [x[0] + (x[1] ? '<br>' + x[1] : ''), i === 2 ? 'gold' : ''])))}${D.pairs.map(p => { const u = pairB(p).u; return trow([`${p[0]} · ${p[1]}`].concat(ML.STEP.map((x, i) => [qiB(ML.guest(u, i), true), (i === 2 ? 'gold ' : '') + tone('gq/' + p[0] + x[0], 'gq/' + p[1] + x[0], 'gr/' + x[0] + QI(ML.guest(u, i)).h)]))); }).join('')}</table></div>
    <p>客氣의 차례(厥陰風木 · 少陰君火 · 太陰濕土 · 少陽相火 · 陽明燥金 · 太陽寒水)를 그해 <b>司天이 三之氣</b>에 오게 놓으면 다 나와. <b>在泉은 終之氣</b>야.</p>
    <p>司天과 在泉은 마주 보고 서서 저마다 제 왼쪽과 오른쪽을 세. 그래서 司天의 左間은 四之氣, 右間은 二之氣, 在泉의 左間은 初之氣, 右間은 五之氣야.</p></div>`;
  },
  host() {
    return `<div class="tabs1"><div><h3>主氣 · 해마다 같음</h3><table>${thead(['', '主氣', '절기 넷(大寒부터)', '下承之氣'])}${ML.HOST.map((h, i) => trow([ST6[i], qiB(h), `<span class="jie">${ML.JIE.slice(i * 4, i * 4 + 4).map(j => `<span class="${tone('jq/' + j[0])}">${j[0]}<i>${j[1]}</i></span>`).join('')}</span>`, [`<b>${ML.UNDER[i][0]}</b>`, tone('uc/' + QI(h).h)]])).join('')}</table></div>
    <p>主氣는 相生 차례(木 火 火 土 金 水)라서 <b>少陽相火가 太陰濕土보다 앞</b>이야. 客氣의 차례와는 여기가 달라.</p>
    <p>下承之氣는 그 기운이 지나칠 때 뒤에서 눌러 주는 기운이야. 君火만 陰精이고 나머지는 저를 克하는 오행이야.</p></div>`;
  },
  meet() {
    const fire = (step, g) => `${D.pairs.find(p => ML.guest(pairB(p).u, step) === g)}年 ${ST6[step]}`;      // 그 걸음의 客氣가 g 인 해
    return `<div class="tabs1"><div><h3>해마다 여섯 걸음의 客主加臨</h3><table class="six6">${thead(['地支'].concat(ST6))}${trow(['主氣'].concat(ML.HOST.map(h => qiB(h, true))))}${D.pairs.map(p => { const u = pairB(p).u; return trow([`${p[0]} · ${p[1]}`].concat(ML.STEP.map((x, i) => { const g = ML.guest(u, i), c = ML.clash(D, g, ML.HOST[i]); return [`${qiB(g, true)}<em class="m-${c.r}">${ML.SN[c.r][0]}</em>`, tone('gj/' + p + x[0])]; }))); }).join('')}</table></div>
    <p><b>順</b> 客氣가 主氣를 生하거나(客生主) 克할 때(客克主). <b>逆</b> 主氣가 客氣를 生하거나(主生客) 克할 때(主克客). <b>同氣</b> 둘이 같은 기운일 때.</p>
    <p>둘 다 불이면 君火가 相火 위에 올 때(${fire(2, 1)})는 順, 相火가 君火 위에 올 때(${fire(1, 3)})는 逆이야.</p></div>`;
  },
  name() {
    const cnt = v => { const l = D.years.filter(y => ML.lin(D, y) === v); return [`${l.filter(y => ML.state(db.book['xl/' + y.id]) > 1).length} / ${l.length}`, tone(...l.map(y => 'xl/' + y.id))]; }, sg = (d, i) => tone(...D.years.filter(y => y.d === d && ML.ji3(D, y) === i).map(y => 'sg/' + y.id)), py = f => D.years.filter(y => y.id !== '丁卯' && ML.ping(D, y) && f(y)).map(y => y.id).join(' ');
    return `<div class="tabs2"><div><h3>運氣相臨 · 司天(氣)과 大運(運)</h3><table>${thead(['사이', '이름', '맞힌 해'])}${['shun', 'xing', 'ni', 'buhe', 'fu'].map(v => trow([ML.XL[v][2], `<b>${ML.XL[v][0]}</b><i>${ML.XL[v][1]}</i>`, cnt(v)])).join('')}</table></div>
    <div><h3>五運三氣의 이름</h3><table>${thead(['', '平氣', '不及', '太過'])}${D.els.map((e, i) => trow([elB(i, e.h)].concat(ML.JI3[i].map((x, v) => [`<b>${x[0]}</b><i>${x[1]}</i>`, sg(i, v)])))).join('')}</table></div>
    <div class="wide"><h3>平氣가 되는 해</h3><p><b>太過인데 司天이 大運을 克함(被抑)</b><br>${py(y => y.yang)}</p><p><b>不及인데 司天이나 歲支가 大運과 같은 오행(得助)</b><br>${py(y => !y.yang)}</p>
      <p>太過한 해는 눌려야, 不及한 해는 도움을 받아야 平氣가 돼. 丁卯年은 책마다 달라서 묻지 않아.</p></div></div>`;
  },
  whole() {
    return `<div class="tabs1"><div><h3>절기 → 몇째 氣 · 몇째 運</h3><table>${thead(['', '主氣', '절기와 그날의 運'])}${ML.HOST.map((h, i) => trow([ST6[i], qiB(h), `<span class="jie">${ML.JIE.slice(i * 4, i * 4 + 4).map((j, k) => { const r = ML.JIEYUN[i * 4 + k]; return `<span class="${tone('jy/' + j[0])}">${j[0]}<i>${r < 0 ? '안 물음' : ST5[r]}</i></span>`; }).join('')}</span>`])).join('')}</table></div>
    <div><h3>運이 드는 날과 主運</h3><table>${thead(ST5)}${trow(D.els.map((e, i) => elB(i, `${e.h} ${ML.YIN[i][0]}`)))}${trow(ML.JIEDAY.map(x => `<small>${x}</small>`))}</table></div>
    <ol><li>天干으로 <b>大運</b>. 客運은 거기서 시작해 그날의 運까지 세어 가.</li><li>地支로 <b>司天</b>. 그것을 三之氣에 놓고 그날의 氣까지 세면 <b>客氣</b>야.</li><li>主運과 主氣는 해마다 같으니 절기만 보면 돼.</li><li>客氣가 主氣를 生하거나 克하면 順, 거꾸로면 逆.</li></ol>
    <p>運이 바뀌는 날은 책마다 며칠씩 달라. 處暑는 책마다 답이 갈려서 묻지 않아.</p></div>`;
  }
};
function openTable(tab, txt) {
  const note = G.R && G.phase === 'spin' ? '표를 보는 동안 물레와 시간은 멈춰 있어.' : '금색 밑줄은 맞힌 것, 붉은 밑줄은 마지막에 틀린 것이야.';
  G.tab = [tab, txt];
  openOv(`<h2>표 · <span class="em">${txt || '운기 한눈에'}</span></h2><div class="chips">${ML.ORDER.map(m => `<button class="chip${m === tab ? ' on' : ''}" data-tab="${m}" aria-pressed="${m === tab}">${ML.MODES[m].name}</button>`).join('')}</div>${TABLE[tab]()}
    <div class="next"><span class="fine">${note}</span><button class="big" data-act="close">닫기<kbd>Enter</kbd></button></div>`, { Enter: closeOv, Escape: closeOv, KeyH: closeOv }, 'table');
}
function ovTable() {
  const R = G.R, on = R && R.Y && !R.Y.closed; let txt = '';
  if (on) { G.peeked = true; ST.hint('표'); const p = ML.peek(R), u = unit(); txt = p.free ? `첫 ${u}라 거저야.`.replace('물음라', '물음이라') : R.Z ? '표를 봤으니 이번 해에는 이름의 곱이 없어.' : `표를 봤으니 이번 ${u}에는 덤(빠르기 · 이음 곱)이 없어.`; render(); }
  const m = R ? R.mode : db.mode; openTable(TABLE[m] ? m : 'same', txt);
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
// 놀이법. 판마다 [작은 제목, 줄들]
const HOW = {
  same: ['세우고, 견주고, 외친다', () => ['해 이름(干支)이 뜨면 물레 셋이 돌아. 맞는 칸이 <b>위 바늘</b> 밑에 왔을 때 눌러 세워.',
    '<b>왼쪽</b>은 天干을 보고 그해 <b>大運</b>에, <b>가운데</b>는 地支를 보고 그 글자의 <b>오행</b>에, <b>오른쪽</b>은 地支를 보고 그해 <b>司天</b>에. 司天을 맞추면 <b>在泉</b>은 저절로 아래 바늘에 와.',
    `다 섰으면 <b>빛깔을 견줘</b>. 왼쪽과 같은 빛깔이 어디에 섰느냐로 이름이 붙어.
      <span class="rules">${RULE3.map(r => `<span class="rule"><b>${r[0]}</b> ${r[1]}</span>`).join('')}<span class="rule"><b>太乙天符</b> 天符와 歲會가 함께</span></span>`,
    '寅 申 巳 亥는 <b>正位</b>가 아니라서, 왼쪽과 가운데가 같은 빛깔이어도 歲會가 아니야.',
    '太過인지 不及인지 고르고, 맞는 이름을 모두 골라 <b>외쳐</b>. 아무 이름도 안 서면 고르지 않고 외쳐.',
    '다섯째 해부터는 구름이 껴서 아래쪽만 보이는 해도 있어. 어디까지 맞혔는지는 처음 화면의 <b>60갑자</b>에 색으로 남아.']],
  yun: ['세우고, 太少를 외친다', () => ['해와 <b>몇째 運</b>이 뜨면 물레 둘이 돌아. 왼쪽은 <b>主運</b>, 오른쪽은 <b>客運</b>이야. 그 運의 오행이 위 바늘 밑에 왔을 때 눌러 세워.',
    '<b>主運</b>은 해마다 같아. 木(角)에서 시작해 火 土 金 水로 가.',
    '<b>客運</b>은 그해 <b>大運</b>에서 시작해. 天干으로 大運을 알아내고, 거기서 몇째 運까지 세어 가.',
    '다 섰으면 그 소리가 <b>太</b>인지 <b>少</b>인지 외쳐. 主運은 大運과 같은 자리에 大運의 太少(陽干은 太, 陰干은 少)를 놓고 앞뒤로 번갈아 가. 客運은 大運에서 시작해 번갈아 가.']],
  seat: ['司天을 세우고, 자리를 센다', () => ['해와 <b>자리</b>(在泉의 左間, 二之氣 …)가 뜨면 왼쪽 물레를 그해 <b>司天</b>에, 오른쪽 물레를 그 자리의 <b>客氣</b>에 세워.',
    '司天은 <b>三之氣</b>, 在泉은 <b>終之氣</b>야. 客氣의 차례를 司天이 三之氣에 오게 놓고 물은 자리까지 세면 돼.',
    '司天의 左間은 四之氣, 右間은 二之氣. 在泉의 左間은 初之氣, 右間은 五之氣. 마주 보고 서서 저마다 제 왼쪽과 오른쪽을 세는 거야.',
    '다 섰으면 그 자리가 <b>몇째 氣</b>인지(또는 자리의 이름을) 외쳐.',
    '가끔은 거꾸로 물어. 「在泉의 右間이 太陽寒水인 해」면 司天을 알아내고, 그 地支를 세워.']],
  host: ['해가 主氣의 고리를 돈다', () => ['<b>主氣</b>는 해마다 같아. 그래서 고리는 서 있고 <b>해</b>가 시계 방향으로 돌아.',
    '절기가 뜨면 그 무렵의 主氣 자리에 해가 왔을 때 눌러. <b>大寒</b>부터 네 절기씩 初之氣, 二之氣 … 終之氣야.',
    '세웠으면 그 절기가 <b>몇째 氣</b>인지, 그 主氣의 <b>下承之氣</b>가 무엇인지 외쳐.',
    '거꾸로 「四之氣」처럼 몇째 氣가 뜨면 主氣를 세우고 그때의 <b>절기 넷</b>을 골라.']],
  meet: ['主氣의 고리 안에서 客氣가 돈다', () => ['바깥 고리는 <b>主氣</b>, 안쪽 물레는 <b>客氣</b>야. 그해 <b>司天</b>이 위 바늘 밑에 왔을 때 눌러 세우면 여섯 자리의 客氣가 한꺼번에 놓여.',
    '금색으로 두른 자리가 물은 자리야. 거기서 안쪽 客과 바깥 主를 견줘.',
    '客이 主를 生하거나 克하면 <b>順</b>, 主가 客을 生하거나 克하면 <b>逆</b>, 같은 기운이면 <b>同氣</b>.',
    '둘 다 불일 때는 君火가 相火 위에 오면 順, 相火가 君火 위에 오면 逆이야.']],
  name: ['두 물레의 사이를 외친다', () => ['왼쪽은 天干을 보고 <b>大運</b>에, 오른쪽은 地支를 보고 <b>司天</b>에 세워.',
    '司天이 氣, 大運이 運이야. 氣生運이면 <b>順化</b>, 氣克運이면 <b>天刑</b>, 運生氣면 <b>小逆</b>, 運克氣면 <b>不和</b>, 같으면 <b>天符</b>.',
    '이어서 그해가 平氣인지 太過인지 不及인지 따져 <b>五運三氣의 이름</b>(備化 · 卑監 · 敦阜 …)을 골라.',
    '太過인데 司天이 大運을 克하면 눌려서 平氣, 不及인데 司天이나 歲支가 大運과 같은 오행이면 도움을 받아 平氣야.']],
  whole: ['해와 절기만 보고 여섯 가지', () => ['「庚辰年 淸明」처럼 해와 절기가 뜨면 물레 셋을 <b>大運</b>, 그날의 <b>客運</b>, 그날의 <b>客氣</b>에 세워.',
    '절기를 보고 그날이 <b>몇째 運</b>이고 <b>몇째 氣</b>인지부터 따져. 客運은 大運에서, 客氣는 司天(三之氣)에서 세어 가.',
    '다 섰으면 그날의 <b>主運</b>과 <b>主氣</b>, 客主加臨이 <b>順</b>인지 <b>逆</b>인지 외쳐.',
    '한 판은 여섯 해야. 다른 판을 먼저 익히고 오면 쉬워.']],
  coin: ['물레로 번 엽전으로 빚을 갚는다', () => ['물레 셋은 「세 물레」와 같아. 맞게 세운 칸마다 그 오행의 값을 <b>엽전</b>으로 받아. 水 1 · 火 2 · 木 3 · 金 4 · 土 5닢(河圖의 生數)이고, 제철인 오행은 두 배야.',
    '이름을 맞게 외치면 곱이 붙어. 天符와 歲會는 ×4, 둘이 함께 서면 <b>太乙天符</b> ×12. 同天符와 同歲會는 ×3.',
    '절기 <b>넷</b> 안에 빚만큼 모아 갚아. 모자라면 판이 끝나. 빚은 初之氣부터 終之氣까지 여섯이고 점점 커져.',
    '절기마다 <b>세 해</b>나 <b>한 해</b>를 돌려. 한 해만 돌리면 엽전은 적지만 <b>타래</b>를 더 받아.',
    '타래로 <b>노리개</b>를 사면 값과 곱이 커져. 빚을 갚을 때마다 <b>서찰</b>도 하나 골라.',
    '셋째 빚부터는 <b>天刑</b>(司天이 大運을 克하는 해)도 외쳐. 못 알아보면 그 절기에 번 엽전을 잃어.',
    '막히면 <b>표</b>를 봐. 대신 그해에는 곱이 없어. <b>쉬움</b>은 빚이 적고 느려. <b>어려움</b>은 빚이 많고 빨라.']]
};
function ovHow(first) {
  const mode = G.R ? G.R.mode : db.mode, M = ML.MODES[mode], u = M.unit || '해', go = first ? startRun : closeOv;
  openOv(`<h2>${M.name} · <span class="em">${HOW[mode][0]}</span></h2>
    <ol>${HOW[mode][1]().map(x => `<li>${x}</li>`).join('')}
    ${mode === 'coin' ? '</ol>' : `<li>물레를 하나라도 틀리게 세우거나 시간이 다 되면 <b>실 가닥</b>이 하나 끊어져. 가닥이 다 끊어지면 끝이야. 다 맞힌 ${u}${ML.josa(u, '이')} 이어지면 실에 곱이 붙어(×3까지).</li>
    <li>막히면 <b>표</b>를 봐. 대신 그 ${u}에는 덤이 없어. 틀린 것과 아직 안 나온 것은 자주, 맞힌 것은 드물게 나와.</li>
    <li><b>쉬움</b>은 느리고 귀띔이 늘 보여. <b>보통</b>은 첫 ${u}에만 귀띔이 보이고, <b>어려움</b>은 빠르고 귀띔이 없어. <b>맞춤</b>으로 두면 잘 맞힐 때 오르고 많이 틀릴 때 내려가.</li></ol>`}
    ${mode === 'same' ? '<p>물레가 한 칸 도는 것은 한 해가 가는 것과 같아. 大運도 司天도 해마다 이 방향으로 한 칸씩 옮겨 가. 오른쪽 물레가 서면 그해 司天의 하늘(風 熱 濕 火 燥 寒)이 소리와 떨림으로 와.</p>' : ''}
    <div class="next"><span></span><button class="big" data-act="${first ? 'go' : 'close'}">${first ? '시작' : '알았어'}<kbd>Enter</kbd></button></div>`, { Enter: go, Escape: closeOv }, 'how');
}
function slipsOf(R) {                                      // 이번 판에서 틀린 대목의 줄들
  const slips = [], one = R.mode === 'same' || R.Z;
  R.log.forEach(x => {
    const li = t => slips.push(`<b>${x.q.id}</b> · ${t}`);
    x.q.wheels.forEach(w => { if (!x.wheels.ok[w.slot]) li(`${w.name} <b>${esc(cellText(cellName(w, w.want)))}</b> <u>${esc(cellName(w, x.wheels.at[w.slot]).h)}에 세움</u>`); });
    if (x.call) x.q.calls.forEach(c => { if (x.call.ok[c.id]) return; const s = saidText(c, x.call.said[c.id]); li(`${one ? '' : (c.short || c.name) + ' '}<b>${esc(c.text)}</b> <u>${s ? esc(s) + '라고 외침' : '고르지 않고 외침'}</u>`); });
  });
  return slips;
}
function ovEnd() {
  const R = G.R, L = R.log, r = rec(R.mode), slips = slipsOf(R), calls = L.filter(x => x.call), u = unit(), its = ML.josa(u, '을'), [got, all] = ML.progress(D, R.mode, db.book), fresh = got - G.was;
  const head = R.won ? `${NUM[R.n]} ${u}${its} 다 자았어 · <span class="em">실 ${R.thread}자</span>` : `가닥이 다 끊어졌어 · <span class="em">${L.length}번째 ${u}에서 멈춤</span>`;
  (R.won ? SFX.win : SFX.lose)();
  openOv(`<h2>${head}</h2>
    <div class="sumrow"><div><b>${R.thread}자</b>자은 실${R.thread >= r.best && R.thread > 0 ? ' · 최고' : ''}</div><div><b>${L.filter(x => x.wheels.all).length} / ${L.length}</b>물레를 다 맞게 세운 ${u}</div><div><b>${calls.filter(x => x.call.all).length} / ${calls.length}</b>외침을 다 맞힌 ${u}</div><div><b>${got} / ${all}</b>${R.mode === 'same' ? '맞힌 해' : '맞힌 것'}${fresh > 0 ? ` · 새로 ${fresh}` : ''}</div></div>
    ${G.moved ? `<p class="moved">맞춤 난이도가 <b>${lvName(R.lv + G.moved)}</b>으로 ${G.moved > 0 ? '올랐어' : '내려갔어'}. 다음 판부터야.</p>` : ''}
    ${slips.length ? `<h3>이번에 틀린 대목 <span class="fine">굵은 글씨가 맞는 답</span></h3><ul class="slips">${slips.map(s => `<li>${s}</li>`).join('')}</ul>` : '<p>틀린 대목이 없어.</p>'}
    <div class="next"><span class="row"><button class="pill" data-act="title">처음으로</button>${R.mode === 'same' ? '<button class="pill" data-act="sixty">60갑자</button>' : '<button class="pill" data-act="study">표</button>'}</span><button class="big" data-act="again">다시 ${NUM[R.n]} ${u}<kbd>Enter</kbd></button></div>`, { Enter: startRun }, 'end');
}
// 처음 화면: 판을 고르고(카드), 난이도를 고르고, 돌린다. 여덟째 카드가 엽전 놀이(표가 따로 없어 ML.ORDER 에는 없다)
const CARDS = ML.ORDER.concat('coin');
function pickMode(m) {
  if (m === db.mode) return $('scrTitle').querySelector('[data-act="start"]').click();      // 고른 판을 한 번 더 누르면 시작
  db.mode = m; save(); SFX.pick(); showTitle();
}
function showTitle() {
  const m = db.mode, M = ML.MODES[m], r = rec(m), u = M.unit || '해', n = M.years || ML.RULE.years;
  $('modes').innerHTML = CARDS.map((id, i) => { const [a, b] = id === 'coin' ? [Math.min(6, rec(id).deep || 0), 6] : ML.progress(D, id, db.book); return `<button class="mode${id === m ? ' on' : ''}" data-mode="${id}" aria-pressed="${id === m}"><b>${ML.MODES[id].name}</b><span>${ML.MODES[id].sub}</span><i class="pg"><u style="width:${(a / b * 100).toFixed(1)}%"></u></i><em>${a} / ${b}</em><kbd>${i + 1}</kbd></button>`; }).join('');
  $('line').innerHTML = M.line;
  $('lvRow').innerHTML = ['auto', 1, 2, 3].map(v => `<button class="pill lv${String(db.lvMode) === String(v) ? ' on' : ''}" data-lv="${v}" aria-pressed="${String(db.lvMode) === String(v)}">${v === 'auto' ? `맞춤<i>${lvName(autoLv(m))}</i>` : lvName(v)}</button>`).join('');
  $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('btnSixty').textContent = `60갑자 ${painted()} / 60`;
  $('best').textContent = m === 'coin' ? (r.runs ? `${r.runs}판 해서 ${r.wins}판에서 여섯 빚을 다 갚음 · 가장 많이 갚은 빚 ${r.deep || 0} · 가장 큰 한 해 ${nyang(r.best)}닢` : '한 판에 10분에서 20분쯤 걸려. 기록은 이 브라우저에만 남아.') : r.runs ? `${r.runs}판 해서 ${r.wins}판을 ${NUM[n]} ${u}까지 감 · 가장 긴 실 ${r.best}자` : '기록은 이 브라우저에만 남아.';
  PD.sync();
}
function title() {
  ST.end('quit');                                          // 끝까지 가기 전에 나오면 그만둔 판으로 남는다
  G.run++; G.R = null; G.phase = ''; G.links = null; closeOv();
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  $('scrGame').hidden = $('room').hidden = true; $('main').hidden = false; $('scrTitle').hidden = false; document.body.dataset.mode = '';
  showTitle(); PD.note(); PD.sync();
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
    const c = t.closest('[data-buy],[data-sell],[data-go],[data-letter],[data-use]'), v = c && c.dataset; if (v) { auInit(); return v.buy ? buy(+v.buy) : v.sell ? sellAt(+v.sell) : v.go ? openDay(+v.go) : v.letter ? letter(+v.letter) : useCharm(v.use); }
  }
  const md = t.closest('button[data-mode]'); if (md) { auInit(); return pickMode(md.dataset.mode); }
  const lv = t.closest('button[data-lv]'); if (lv) { auInit(); db.lvMode = lv.dataset.lv === 'auto' ? 'auto' : +lv.dataset.lv; save(); SFX.pick(); return showTitle(); }
  const tb = t.closest('button[data-tab]'); if (tb) { auInit(); SFX.page(); return openTable(tb.dataset.tab, G.tab[1]); }
  const yr = t.closest('button[data-yr]'); if (yr) { auInit(); SFX.page(); return ovSixty(+yr.dataset.yr); }
  const b = t.closest('[data-act]'); if (!b) return;
  auInit();
  const a = b.dataset.act;
  if (a === 'start') { if (!sawHow(db.mode)) ovHow(true); else startRun(); }
  else if (a === 'go' || a === 'again') startRun();
  else if (a === 'how') ovHow(false);
  else if (a === 'sixty') { if (G.R) title(); SFX.page(); ovSixty(); }                      // 결과 창에서 열면 처음 화면으로 나온 뒤에 연다
  else if (a === 'study') { if (G.R) title(); SFX.page(); ovTable(); }
  else if (a === 'close') closeOv();
  else if (a === 'sound') { db.sound = !db.sound; JU.muted = !db.sound; save(); if (db.sound) { JU.unlock(); JU.play('wood'); } $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; }
  else if (a === 'buzz') { db.buzz = !db.buzz; JU.still = !db.buzz; save(); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; JU.feel('press'); }
  else if (a === 'dual') DS.go();
  else if (a === 'swap') { db.aBelow = !db.aBelow; save(); PD.note(); }
  else if (a === 'table') { SFX.page(); ovTable(); }
  else if (a === 'shout') shout();
  else if (a === 'next') next();
  else if (a === 'pay') payDebt();
  else if (a === 'roll') reroll();
  else if (a === 'slot') addSlot();
  else if (a === 'more') goOn();
  else if (a === 'quit' && G.R && G.R.Z && G.R.log.length && G.quit !== G.R.log.length + G.phase) { G.quit = G.R.log.length + G.phase; G.msg = G.warn = '<span class="bad">그만을 한 번 더 누르면 이 판을 버려.</span>'; SFX.nudge(); render(); }      // 엽전 놀이는 판이 길어서 한 번 더 묻는다
  else if (a === 'title' || a === 'quit') title();
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Tab') { tabbed = true; return; }
  if (tabbed && (e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys[e.code]; if (f) { e.preventDefault(); auInit(); f(); } return; }
  const k = e.code.replace(/^Key|^Digit|^Numpad/, '');
  if (!G.R) {                                                        // 처음 화면: 숫자로 판을 고르고 Enter 로 시작 · H 표
    if (k === 'Enter') { e.preventDefault(); $('scrTitle').querySelector('[data-act="start"]').click(); }
    else if (k === 'H') { e.preventDefault(); auInit(); SFX.page(); ovTable(); }
    else if (CARDS[k - 1] && CARDS[k - 1] !== db.mode) { e.preventDefault(); auInit(); pickMode(CARDS[k - 1]); }
    return;
  }
  if (e.repeat) return;                                              // 누르고 있다고 물레가 잇달아 서지 않게
  if (k === 'H') { e.preventDefault(); auInit(); SFX.page(); return ovTable(); }
  if (G.phase === 'letter') { if (G.R.Z.letters[k - 1]) { e.preventDefault(); auInit(); letter(k - 1); } return; }
  if (G.phase === 'room') {                                          // 가게: 숫자로 사고 · R 다시 놓기 · T 자리 늘리기 · Enter Q W 는 왼쪽의 단추 차례대로
    const d = doors(G.R.Z)[['Enter', 'Q', 'W'].indexOf(k)], f = d ? (d.act ? payDebt : () => openDay(d.go)) : k === 'R' ? reroll : k === 'T' ? addSlot : G.R.Z.shop[k - 1] ? () => buy(k - 1) : null;
    if (f) { e.preventDefault(); auInit(); f(); } return;
  }
  if (G.phase === 'spin' && G.R.Z && +k) { const c = G.R.Z.charms.filter(c => YJ.C[c.id].act)[k - 1]; if (c) { e.preventDefault(); auInit(); useCharm(c.id); } return; }
  if (G.phase === 'spin') {
    const slot = only(k === 'F' ? 'A' : k === 'J' ? 'B' : k === 'Space' ? (W.C.kind ? 'C' : live().find(x => W[x].on)) : ''); if (!slot || !W[slot].kind) return;      // 가운데 물레가 없는 판의 Space 는 남은 물레를 왼쪽부터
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
// 돌 때는 왼쪽 물레부터 짚고 있어서 A 만 눌러도 왼쪽 · 가운데 · 오른쪽 차례로 선다. ZL · L 은 왼쪽 물레, ZR · R 은 오른쪽 물레를 짚지 않고 바로 세운다.
// 나머지는 방향 단추 · 스틱으로 옮기고 A 로 누른다(손맛 틀의 PD). 단추는 자리로 읽는다(닌텐도 자리: 오른쪽 A · 아래 B · 위 X · 왼쪽 Y).
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없어.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 눌러.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 세우기 <b>A</b> 짚은 물레(왼쪽부터) · <b>ZL</b>(L) 왼쪽 · <b>ZR</b>(R) 오른쪽 · 방향 단추나 스틱으로 옮기고 <b>A</b> 고르기 · <b>X</b> 외치기 · <b>B</b> 창 닫기 · <b>+</b> 표 · <b>−</b> 놀이법. 칸이 바늘을 지날 때마다 왼쪽 물레는 왼손에, 오른쪽 물레는 오른손에, 가운데는 두 손에 톡 하고 와. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A 야.`;
}
const inGame = () => !!(G.R && $('ov').hidden && !$('scrGame').hidden);
const padStop = k => { if (inGame() && G.phase === 'spin') stopWheel(only(k)); };
const firstOn = () => live().find(k => W[k].on);      // 아직 도는 물레 가운데 가장 왼쪽 것
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.R ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovKind : !G.R ? 't' : G.phase + (G.phase === 'spin' ? live().filter(k => W[k].on).join('') : '') + (G.R.Y ? G.R.Y.n : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] || null : ctx === 't' ? ls.find(e => e.dataset.act === 'start') || null
    : G.phase === 'spin' ? ls.find(e => e.dataset.w === firstOn()) || null : G.phase === 'call' ? ls.find(e => e.dataset.pick) || null : ls.find(e => e.classList.contains('big') || e.classList.contains('first')) || null,
  key: el => { const d = el.dataset; return d.w ? 'w' + d.w : d.pick ? 'p' + d.pick : d.yr ? 'y' + d.yr : d.mode ? 'm' + d.mode : d.lv ? 'l' + d.lv : d.tab ? 't' + d.tab : d.act ? 'a' + d.act : ['buy', 'sell', 'go', 'letter', 'use'].filter(k => d[k]).map(k => k + d[k]).join(''); },
  zone: el => el.closest('#hud') ? 'hud' : '',
  wrap: el => el.classList.contains('opt'),
  scroll: () => !$('ov').hidden ? $('ovBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => JU.unlock(),
  back: () => !$('ov').hidden ? G.ovKeys && G.ovKeys.Escape : null,
  on: {
    zl: () => padStop('A'), l: () => padStop('A'), zr: () => padStop('B'), r: () => padStop('B'),
    x: () => { if (!inGame()) return; if (G.phase === 'call') shout(); else if (G.phase === 'room') reroll(); else if (G.phase === 'spin' && G.R.Z) { const c = G.R.Z.charms.find(c => YJ.C[c.id].act && c.left); if (c) useCharm(c.id); } },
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
  G, W, ML, D, SFX, live, layout, render, lvOf, db: () => db, pickMode: m => { db.mode = m; showTitle(); }, start: startYear, top: k => ML.top(W[k].th, W[k].n),
  stopAt: (k, i) => { const w = W[k]; w.ease = null; w.th = ML.angleAt(w.th, i, w.n); stopWheel(k); },
  timeUp: () => timeUp(), hold: v => { G.hold = !!v; }
};
})();
