/* 살아 있는 활자 — 화면 · 소리 · 조작. 규칙은 core.js(HW), 판은 levels.js, 글은 text.js, 그림은 icons.js, 손맛과 소리는 kit/juice.js(JU) + kit/water.js, 컨트롤러는 kit/pad.js(PD), 한자와 독음은 kit/hanja.js(HN). */
const $ = id => document.getElementById(id);
const { esc, cell, rb, annot } = HN;
const LV = HW.LEVELS.map(HW.parse), HALF = 9;                      // 책장 반쪽에 아홉 줄(옛 목판본의 꼴)
const KEY = 'hwalja.v1';
let db = { sound: true, buzz: true, aBelow: false, done: {}, lit: {}, q: {} };
// i 판 번호 · S 지금 상태 · R 지금 읽히는 문장 · hist 되돌릴 상태들 · hint 이 판에서 받은 훈수(0 ~ 3) · asked 통계에 적은 문장 · demo 풀이를 보여 주는 중 · dm 방울 그림들
const G = { i: -1, L: null, S: null, R: null, hist: [], hint: 0, helped: false, asked: {}, bad: {}, won: false, busy: false, demo: null, dm: new Map(), ovId: '', ovDone: null, fresh: '', quiz: null, c: 40 };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const WOOD = ['#e9cf9c', '#cda768', '#8a6a38'], GOLD = ['#fff0b8', '#f0bf4d', '#c8372d'], BLOOD = ['#d5372b', '#93170f', '#ff9a8a'], WATER = ['#7fc3e3', '#2f7fb4', '#dff3fb'];
const KO = { '血': '피', '津': '물', '精': '精' };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db);
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 글 ----------
Object.keys(HW.RD).forEach(h => HN.learn(h, HW.RD[h]));
[['心', '심'], ['膀胱', '방광'], ['氣海', '기해'], ['中焦', '중초'], ['水穀', '수곡'], ['津液', '진액'], ['十干', '십간'], ['天干', '천간']].forEach(a => HN.learn(a[0], a[1]));
const sen = (s, cls) => rb(s, HW.INFO[s] ? HW.INFO[s][0] : Array.from(s).map(c => HW.RD[c] || '').join(''), cls);
const classic = (id, o) => HN.classic(HW.CLASSIC[id], o);
const ill = s => !!(HW.SENT[s] && HW.SENT[s].ill);
const stKey = s => [`jq/${s}`, `${s} ${HW.INFO[s][0]}`];
// 책장에 찍히는 줄의 독음(두 문장이 이어진 줄도 있다)
const tabKo = s => Array.from(s).map(c => HW.RD[c]).join('');

// ---------- 처음 화면: 목판 책장 한 장 ----------
const doneN = () => LV.filter(L => db.done[L.id]).length;
const nextUp = () => { const k = LV.findIndex(L => !db.done[L.id]); return k < 0 ? 0 : k; };
function colHTML(k) {
  const L = LV[k], d = db.done[L.id], cs = Array.from(L.tab), long = cs.length > 5;
  return `<button class="col${d ? ' in' + (d.pale ? ' pale' : '') : ''}${k === nextUp() && !d ? ' nx' : ''}${G.fresh === L.id ? ' new' : ''}${L.id === 'b7' ? ' red' : ''}" data-lv="${k}" data-k="x${L.id}"><u>${k + 1}</u><span class="ln${long ? ' lg' : ''}">${cs.map(c => d ? cell(c, HW.RD[c]) : '<span class="slot"></span>').join('')}</span><small>${esc(L.name)}</small></button>`;
}
function leaf() {
  const all = doneN() === LV.length, right = [], left = []; LV.forEach((L, k) => (k < HALF ? right : left).push(colHTML(k)));
  const c = HW.CLASSIC.in;
  // 간기: 책을 언제 누가 찍었는지 적던 마지막 두 줄. 여기서는 열여섯 줄을 다 찍어야 나온다
  const kan = all ? `<div class="kan on"><span class="ln">${Array.from('人之所有者').map((h, i) => cell(h, '인지소유자'[i])).join('')}</span><span class="ln">${Array.from('血與氣耳').map((h, i) => cell(h, '혈여기이'[i])).join('')}</span><small>${esc(c.bko)}</small></div>` : '<div class="kan"><p>열여섯 줄을 다 찍으면 이 자리에 마지막 문장이 나온다</p></div>';
  $('leaf').innerHTML = `<div class="half r"><div class="hd">${rb('氣血', '기혈')}<small>氣와 피가 서로에게 하는 일</small></div><div class="cols">${right.join('')}</div></div><div class="spine">${TAIL(true)}<b>살아 있는 활자</b><span>${doneN()} / ${LV.length}</span>${TAIL(false)}</div><div class="half l"><div class="hd">${rb('津液', '진액')}<small>물의 길과 한 샘에서 난 것들</small></div><div class="cols">${left.join('')}${kan}</div></div>`;
  $('leaf').querySelectorAll('.hd small').forEach(e => { e.innerHTML = annot(e.textContent); });
}
function title() {
  ST.end('quit'); if (G.demo) G.demo.on = false;            // 풀기 전에 나오면 그만둔 판으로 남는다
  bedStop(); Object.assign(G, { i: -1, L: null, S: null, R: null, hist: [], won: false, busy: false, demo: null, ovId: '', quiz: null }); JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true;
  if (!$('logo').firstChild) $('logo').innerHTML = '살아 있는 활자'.split(' ').map(w => `<span>${Array.from(w).map(c => `<i class="lt">${c}</i>`).join('')}</span>`).join('') + `<span class="lc">${CLOUD()}</span>`;
  leaf(); setOpts(); PD.note(); sync(); G.fresh = '';
}
function setOpts() {
  const k = nextUp(), n = doneN(); $('btnGo').innerHTML = `${n === LV.length ? '처음부터 다시 찍기' : n ? '이어서 찍기' : '첫 줄 찍기'}<small>${n === LV.length ? 1 : k + 1}. ${esc(LV[k].name)}</small>`;
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추 걷기 · <b>B</b> 되돌리기 · <b>X</b> 처음부터 · <b>ZL</b> 훈수 · <b>+</b> 문장첩 · <b>−</b> 놀이법 · <b>Y</b> 책으로. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A.`;
}

// ---------- 판 열기 ----------
const live = () => !!(G.S && !G.won && !G.busy && !G.demo && $('ov').hidden);
function open(k) {
  JU.unlock(); ST.end('quit'); if (G.demo) G.demo.on = false;
  const L = LV[k]; Object.assign(G, { i: k, L, S: HW.start(L), hist: [], hint: 0, helped: false, asked: {}, bad: {}, won: false, busy: false, demo: null, quiz: null, ovId: '' }); JU.rush = false;
  G.R = HW.read(L, G.S.t); G.given = new Set(G.R.on.map(r => r.s));
  ST.begin('hwalja', { mode: k < HALF ? '氣血' : '津液', name: L.name, n: k + 1 });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('ov').hidden = true;
  $('lvNo').textContent = k + 1; $('lvName').textContent = L.name;
  drawBoard(); paint(); tell(); bedStart(); sync();
  JU.play('paper', { g: .3 }); JU.feel('page');
  if (!JU.fast) $('mv').querySelectorAll('.tl').forEach((e, i) => JU.enter(e.firstChild, { y: -14, ms: 220, delay: i * 16, s: .9 }));
}
const again = () => { if (!G.L || G.demo) return; if (!G.hist.length && !G.won) return; G.hist.push(G.S); reset(); JU.play('paper', { g: .3 }); JU.feel('page'); tell('처음 놓인 대로 돌렸다. 되돌리기를 누르면 방금 그 자리로 간다.'); };
function reset() { G.S = HW.start(G.L); G.R = HW.read(G.L, G.S.t); G.won = false; paint(); }
function undo() {
  if (G.demo) return stopDemo(); if (!G.L || G.won || !$('ov').hidden) return;
  if (!G.hist.length) { JU.play('thud', { g: .1 }); JU.feel('tick'); return; }
  G.S = G.hist.pop(); G.R = HW.read(G.L, G.S.t); paint(); tell(); JU.play('whoosh', { g: .1, dur: .12, up: true }); JU.feel('back');
}

// ---------- 그리기 ----------
const setAt = (el, c) => { el.style.setProperty('--x', c % G.L.W); el.style.setProperty('--y', Math.floor(c / G.L.W)); };
const node = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
function drawBoard() {
  const L = G.L, mv = $('mv'); $('bg').innerHTML = BOARD(L); mv.innerHTML = ''; G.dm = new Map(); $('board').style.setProperty('--w', L.W); $('board').style.setProperty('--h', L.H);
  const lab = (c, h, k, cls) => { const e = node('lab ' + cls, rb(h, k)); setAt(e, c); mv.appendChild(e); };
  L.tubes.forEach((T, k) => {
    if (T.pot >= 0) lab(T.pot, '中焦', '중초', 'lpot');
    if (T.end >= 0) lab(T.end, T.organ, T.organ === '心' ? '심' : '방광', T.organ === '心' ? 'lheart' : 'lsac');
  });
  if (L.sea >= 0) lab(L.sea, '氣海', '기해', 'lsea');
  G.els = { p: L.p0.map(() => mv.appendChild(node('pd', PUD()))), o: L.o0.map(() => mv.appendChild(node('ct', CLOT()))), t: L.w.map((w, i) => mv.appendChild(node('tl' + (L.fix[i] ? ' fix' : ''), `<div class="bk">${cell(w, HW.RD[w])}</div>`))) };
  G.els.t.forEach((e, i) => { e.dataset.i = i; }); G.els.me = mv.appendChild(node('me', `<div class="in">${CLOUD()}</div>`));
  fit();
}
// 판의 칸 크기: 남은 자리에 꼭 맞춘다(많아야 설계 크기로 92). 세로로 긴 화면에서는 창 높이의 절반 남짓까지
function fit() {
  if (!G.L) return; const st = $('stage'), cs = getComputedStyle(st), tall = getComputedStyle($('side')).display === 'contents', w = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = (tall ? innerHeight * (innerHeight < 620 ? .5 : .54) : st.clientHeight) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  G.c = Math.max(24, Math.floor(Math.min(w / G.L.W, h / G.L.H, 92 * JU.unit()))); $('board').style.setProperty('--c', G.c + 'px');
}
const dkey = (k, i) => k + ':' + i;
function dropAt(k, i, from) { const T = G.L.tubes[k], e = node('dp', DROP(T.k)); if (from !== undefined && from >= 0) setAt(e, from); else setAt(e, T.cells[i]); $('mv').insertBefore(e, G.els.me); G.dm.set(dkey(k, i), e); if (from >= 0) { e.classList.add('born'); void e.offsetWidth; e.classList.remove('born'); setAt(e, T.cells[i]); } return e; }
// 방울 그림을 상태에 맞춘다(되돌리기 · 처음부터)
function syncDrops() { G.L.tubes.forEach((T, k) => T.cells.forEach((c, i) => { const e = G.dm.get(dkey(k, i)); if (G.S.d[k][i]) { if (!e) dropAt(k, i); else setAt(e, c); } else if (e) { e.remove(); G.dm.delete(dkey(k, i)); } })); }
// 상태를 통째로 그린다. r 은 방금 한 걸음(없으면 자리만 맞춘다)
function paint(r) {
  const L = G.L, S = G.S, E = G.R.E, els = G.els;
  els.t.forEach((e, i) => setAt(e, S.t[i])); els.o.forEach((e, i) => setAt(e, S.o[i]));
  const wet = new Set(S.p); els.p.forEach((e, i) => { setAt(e, L.p0[i]); e.classList.toggle('dry', !wet.has(L.p0[i])); });
  if (r) flowDrops(r.ev); else syncDrops();
  // 문장: 빛나는 활자, 병이 된 활자
  const on = new Set(), bad = new Set(), dark = new Set(); G.R.on.forEach(q => q.ids.forEach(i => (ill(q.s) ? dark : on).add(i))); G.R.bad.forEach(q => q.ids.forEach(i => bad.add(i)));
  els.t.forEach((e, i) => { e.classList.toggle('on', on.has(i)); e.classList.toggle('ill', dark.has(i) && !on.has(i)); e.classList.toggle('no', bad.has(i) && !on.has(i) && !dark.has(i)); });
  // 나
  const me = els.me, tq = L.tube[S.me], k = tq >= 0 ? Math.floor(tq / 100) : -1; setAt(me, S.me);
  me.classList.toggle('strong', !!E['養']); me.classList.toggle('ride', k >= 0); me.classList.toggle('sleep', !E['我氣']); me.classList.toggle('gone', !!S.gone); $('mv').classList.toggle('isblood', !!E['我血']);
  // 관: 흐르나 · 붙들렸나 · 솥이 끓나 · 이음새가 열렸나
  L.tubes.forEach((T, q) => {
    const run = T.k === '津' ? E['行津'] : E['行血'], hold = T.k === '津' ? E['攝津'] : E['攝血'], boil = T.k === '津' ? E['生津'] : E['生血'], open = E[{ '津': '化', '血': '逆', '精': '精' }[T.k]];
    $('bg').querySelectorAll(`[data-t="${q}"]`).forEach(e => { if (e.classList.contains('tube')) e.classList.toggle('run', !!run); if (e.classList.contains('tear')) e.classList.toggle('held', !!hold); if (e.classList.contains('pot')) e.classList.toggle('boil', !!boil); });
    const j = $('bg').querySelector(`[data-j="${q}"]`); if (j) j.classList.toggle('open', !!open);
  });
  paintGoal(); paintLines();
}
function paintGoal() {
  const L = G.L, S = G.S, out = [];
  L.tubes.forEach((T, k) => { if (T.need) out.push(`<span class="gl ${T.k === '血' ? 'gA' : 'gJ'}">${rb(T.organ, T.organ === '心' ? '심' : '방광')}<span class="pips">${Array.from({ length: T.need }, (_, i) => `<i class="${i < S.got[k] ? 'on' : ''}"></i>`).join('')}</span></span>`); });
  if (L.sea >= 0) out.push(`<span class="gl gS">${rb('氣海', '기해')}<span class="pips"><i class="${S.me === L.sea ? 'on' : ''}"></i></span></span>`);
  $('goal').innerHTML = out.join('');
}
function paintLines() {
  const seen = new Set(), ls = G.R.on.filter(r => !seen.has(r.s) && seen.add(r.s)); ls.sort((a, b) => (/爲我$/.test(a.s) ? 1 : 0) - (/爲我$/.test(b.s) ? 1 : 0) || (G.given.has(a.s) ? 1 : 0) - (G.given.has(b.s) ? 1 : 0));
  $('lines').innerHTML = ls.map(r => `<div class="li${ill(r.s) ? ' ill' : ''}" data-s="${r.s}">${sen(r.s)}<span><b>${annot(HW.INFO[r.s][1])}</b><small>${annot(HW.INFO[r.s][2])}</small></span></div>`).join('') || '<p class="none">빛나는 문장이 없다</p>';
  if (!G.i && !db.done[G.L.id]) $('lines').insertAdjacentHTML('beforeend', '<p id="coach"><b>빛나는 문장</b>이 여기에 모인다.<span class="keyonly">걷기는 화살표, 되돌리기는 <b>Z</b>. 활자에 부딪히면 민다.</span><span class="padonly">걷기는 방향 단추, 되돌리기는 <b>B</b>. 활자에 부딪히면 민다.</span><span class="touch">방향 단추를 누르거나 판을 쓸어 걷는다. 활자에 부딪히면 민다.</span></p>');
}
// 말: 비우면 이 판의 문제로 돌아간다
function tell(html, cls) { const e = $('say'); e.className = cls || ''; e.innerHTML = html ? (/</.test(html) ? html : annot(html)) : annot(G.L.say); }

// 방울을 일어난 차례대로 옮긴다
function flowDrops(ev) {
  const L = G.L; let n = 0;
  ev.log.forEach(g => {
    const [what, k, i, k2, i2] = g, e = G.dm.get(dkey(k, i)), T = L.tubes[k];
    if (what === 'made') { dropAt(k, 0, T.pot); return; }
    if (!e) return; G.dm.delete(dkey(k, i));
    if (what === 'flow') { setAt(e, T.cells[i2]); G.dm.set(dkey(k2, i2), e); }
    else if (what === 'into') { setAt(e, L.tubes[k2].cells[i2]); G.dm.set(dkey(k2, i2), e); setTimeout(() => { if (e.isConnected) e.innerHTML = DROP(L.tubes[k2].k); const m = JU.mid(e); JU.burst(m.x, m.y, { n: 8, colors: k2 === 0 && L.tubes[k2].k === '津' ? WATER : BLOOD, speed: 90, life: 380, size: 2.6 }); }, JU.fast ? 0 : 70); }
    else if (what === 'got') { setAt(e, T.end); e.classList.add('in'); setTimeout(() => e.remove(), JU.fast ? 0 : 260); const h = $('bg').querySelector(`.org[data-t="${k}"] .in`); JU.punch(h, { s: 1.22, ms: 260 }); n++; }
    else if (what === 'leak') { const r = tearSide(L, T, i); e.classList.add('out', 'o' + r); setTimeout(() => e.remove(), JU.fast ? 0 : 620); }
  });
  // 어긋나면 상태가 맞다
  L.tubes.forEach((T, k) => T.cells.forEach((c, i) => { if (!!G.S.d[k][i] !== G.dm.has(dkey(k, i))) syncDrops(); }));
  return n;
}

// ---------- 이 놀이에만 있는 떨림 ----------
// 걸을 때마다 피가 가면 맥이 뛴다(쿵 · 콩). 활자는 마른 나무, 새는 것은 낮게 떨어지고, 문장이 켜지면 글자마다 하나씩 짚고 징이 온다
Object.assign(JU.FEEL, {
  step: [[0, 9, .1, 0]],                                                   // 구름이 걷는다: 거의 안 느껴진다
  push: [[0, 26, .26, .12], [34, 14, .4, .2]],                             // 활자가 밀리다 칸에 탁 앉는다
  heavy: [[0, 60, .1, .55], [66, 34, .3, .7]],                             // 어혈 덩이: 무겁게 밀린다
  pulse: [[0, 34, .1, .62], [96, 28, .05, .34]],                           // 피가 한 칸 간다: 쿵 콩
  ripple: [[0, 60, .2, .05], [70, 50, .12, 0]],                            // 물이 한 칸 간다
  gulp: [[0, 60, .2, .9], [74, 60, .1, .45]],                              // 심장이 받는다
  leak: [[0, 30, 0, .5], [90, 26, 0, .34], [170, 22, 0, .2]],              // 샌다: 뚝 뚝 뚝, 잦아든다
  boil: [[0, 26, .22, .06], [44, 22, .28, .08], [92, 30, .34, .12]],       // 솥이 끓는다
  back: [[0, 14, .16, 0], [26, 10, .1, 0]],                                // 되돌린다
  bump: [[0, 18, .05, .3]],                                                // 막혔다
  hop: [[0, 40, .24, .1], [50, 60, .1, .3]],                               // 피에 올라탄다: 출렁
  dim: [[0, 70, 0, .34]],                                                  // 문장이 꺼진다
  odd: [[0, 45, 0, .5], [90, 45, 0, .38]],                                 // 교재에 없는 문장
  dark: [[0, 120, 0, .7], [170, 160, 0, .45], [380, 200, 0, .25]],         // 병이 된 문장이 켜진다
  fall: [[0, 160, 0, .7], [200, 200, 0, .42], [440, 260, 0, .2]],          // 피와 함께 빠져나간다
  print: [[0, 40, .5, .9], [60, 260, .24, .18], [340, 60, .4, .5]],        // 책장에 찍는다: 누르고, 문지르고, 떼어 낸다
});
// 문장이 켜질 때: 글자 수만큼 짚고 마지막에 크게
const litFeel = n => { for (let i = 0; i < n; i++) JU.feel('tap', { at: i * .085, k: 1 + i * .25 }); JU.feel('gulp', { at: n * .085 }); };

// ---------- 이 놀이에만 있는 소리(모두 합성. 물소리는 kit/water.js) ----------
// 글자마다 제 음이 있어서 문장마다 제 가락이 난다. 같은 글자는 늘 같은 음이다
const TONE = { 氣: 7, 血: 3, 津: 5, 精: 8, 汗: 9, 能: 5, 不: 1, 生: 9, 行: 6, 攝: 4, 養: 8, 載: 10, 爲: 5, 我: 10, 之: 6, 帥: 10, 母: 8, 宅: 7, 主: 2, 則: 5, 滯: 2, 瘀: 0, 水: 5, 停: 2, 阻: 0, 可: 6, 化: 8, 同: 7, 源: 10, 乙: 7, 癸: 4, 肝: 6, 腎: 3, 隨: 4, 脫: 0 };
Object.assign(JU.SFX, {
  // 나무 활자가 옆 활자에 닿는다. f 로 글자마다 높이를 달리한다
  type(A, t, o = {}) { const g = o.g || .34, f = o.f || 620; JU.nz(A, t, { f: 700, f2: 420, dur: .05, g: g * .5, q: .7, a: .01 }); JU.osc(A, t + .045, { f, dur: .06, g: g * .9, a: .001 }); JU.osc(A, t + .045, { f: f * 1.52, dur: .035, g: g * .4, a: .001 }); JU.nz(A, t + .045, { f: 2300, dur: .012, g: g * .7, q: 1 }); },
  // 구름 걸음: 솜이 스친다
  fluff(A, t, o = {}) { JU.nz(A, t, { type: 'lowpass', f: 500, f2: 260, dur: .06, g: o.g || .07, q: .4, a: .015 }); },
  // 심장이 피를 삼킨다. i 번째일수록 높아진다
  gulp(A, t, o = {}) { const g = o.g || .5, f = 84 + (o.i || 0) * 9; JU.osc(A, t, { f: f * 1.8, f2: f, glide: .06, dur: .22, g, a: .003, drive: 2.2 }); JU.osc(A, t + .13, { f: f * 1.5, f2: f * .9, glide: .05, dur: .16, g: g * .6, a: .003, drive: 2 }); JU.SFX.chime(A, t + .05, { f: JU.note(5 + (o.i || 0) * 2), g: .13, dur: .7 }); },
  // 종이를 대고 문지르다 떼어 낸다
  rubbing(A, t, o = {}) { const g = o.g || .3; JU.SFX.stamp(A, t, { g: g * 1.6 }); for (let i = 0; i < 4; i++) JU.nz(A, t + .12 + i * .09, { type: 'bandpass', f: i % 2 ? 1500 : 1000, f2: i % 2 ? 1000 : 1500, dur: .085, g: g * .55, q: .7, a: .02 }); JU.nz(A, t + .54, { type: 'highpass', f: 2600, f2: 5200, dur: .16, g: g * .6, q: .5, a: .03 }); },
});
// 문장의 가락. dark 면 어두운 음계로 천천히
function sing(s, dark) { Array.from(s).forEach((c, i) => { const at = i * (dark ? .12 : .085); JU.play('pluck', { f: JU.note(TONE[c] === undefined ? 5 : TONE[c], dark), g: dark ? .2 : .22, dur: .6, at }); JU.play('type', { f: 480 + (TONE[c] || 5) * 32, g: .16, at }); }); }

// ---------- 깔린 가락 ----------
// 빛나는 문장이 늘수록 겹이 두꺼워지고, 병이 된 문장이 서 있으면 어두운 음계로 바뀐다
function bedStart() {
  bedStop(); if (JU.fast || !G.S) return; const F = JU.SFX, TUNE = [0, null, 4, null, 2, null, 5, 4, null, 2, null, 0, 2, null, null, null];
  JU.bed.start((A, t, i) => {
    if (!G.S || G.won) return; const b = i % 16, dark = G.R.on.some(r => ill(r.s)), n = G.R.on.filter(r => !ill(r.s)).length, v = TUNE[b];
    if (v !== null) F.pluck(A, t, { f: JU.note(v, dark), g: .055, dur: 1.4 }); if (b % 8 === 0) F.pluck(A, t, { f: JU.note(-5, dark), g: .06, dur: 2 });
    if (n > 1 && b % 4 === 2) F.chime(A, t, { f: JU.note(v === null ? 7 : v + 5, dark), g: .022, dur: 1 }); if (n > 2 && b % 8 === 5) F.wood(A, t, { f: 520, g: .05 });
  }, 66);
}
function bedStop() { JU.bed.stop(); }

// ---------- 한 걸음 ----------
function act(d) {
  if (G.demo) { stopDemo(); return false; }
  if (!live()) return false;
  return stepOn(d);
}
function stepOn(d) {
  const L = G.L, s0 = G.S, r = HW.step(L, s0, d, G.R.E); lookTo(d);
  if (!r) { bump(d); return false; }
  G.hist.push(s0); G.S = r.S;
  const old = G.R; if (r.ev.push.length) G.R = HW.read(L, G.S.t);
  paint(r); stir(d, r, old); return true;
}
// 눈길: 가는 쪽을 본다
function lookTo(d) { const e = G.els.me; e.classList.toggle('fl', d === 'L'); e.classList.toggle('fr', d === 'R'); e.classList.toggle('fu', d === 'U'); }
function bump(d) {
  const E = G.R.E; if (!E['我氣'] && !E['我血']) tell('내가 누구인지 적힌 문장이 없다. 되돌린다.', 'warn');
  else if (G.S.gone) tell('이미 빠져나갔다. 되돌린다.', 'warn');
  const k = 7 * JU.unit(), e = G.els.me.firstChild; if (e.animate && !JU.fast) e.animate([{ transform: 'none' }, { transform: `translate(${HW.DX[d] * k}px,${HW.DY[d] * k}px)`, offset: .4 }, { transform: 'none' }], { duration: 110 });
  JU.play('thud', { g: .09 }); JU.feel('bump');
}
function stir(d, r, old) {
  const L = G.L, ev = r.ev, S = G.S; let said = false;
  // 걸음과 밀기
  if (ev.push.length || ev.clot.length) {
    if (ev.clot.length) { JU.play('slide', { g: .3 }); JU.feel('heavy'); } if (ev.push.length) { JU.play('type', { f: 480 + (TONE[L.w[ev.push[0]]] || 5) * 32, g: .34 }); if (!ev.clot.length) JU.feel('push'); }
    ev.push.forEach(i => JU.squash(G.els.t[i].firstChild, { k: .07, ms: 150 }));
  } else if (!ev.ride) JU.play('fluff', { g: .08 });
  JU.squash(G.els.me.firstChild, { k: .1, ms: 150 });
  // 피와 물
  if (ev.flow.length || ev.got.length || ev.into.length) {
    const blood = ev.log.some(g => (g[0] === 'flow' || g[0] === 'got') && L.tubes[g[1]].k !== '津');
    if (ev.got.length) { const k = ev.got[0][0]; JU.play(L.tubes[k].k === '血' ? 'gulp' : 'drip', { i: S.got[k] - 1, g: .5 }); JU.feel('gulp'); }
    else if (blood) { JU.play('beat', { depth: .55, g: .3 }); JU.play('beat', { depth: .85, g: .16, at: .1 }); JU.feel('pulse'); } else { JU.play('drip', { f: 520 + (S.n % 3) * 90, g: .14 }); JU.feel('ripple'); }
  } else if (!ev.push.length && !ev.clot.length) JU.feel('step');
  if (ev.into.length) { JU.play('drip', { f: 700, g: .2 }); JU.play('chime', { f: JU.note(8), g: .1, dur: .5, at: .06 }); }
  if (ev.made.length) { JU.play('gurgle', { g: .1, seed: 3 + S.n % 5 }); if (!ev.flow.length) JU.feel('boil'); }
  if (ev.dry.length) { JU.play('drip', { f: 760, g: .2 }); JU.feel('ripple'); }
  if (ev.leak.length) { JU.play('drip', { f: 330, g: .26, at: .06 }); JU.play('drip', { f: 240, g: .16, at: .2 }); JU.feel('leak'); }
  // 내가 올라탔나
  const was = L.tube[G.hist[G.hist.length - 1].me], now = L.tube[S.me]; if (now >= 0 && was < 0 && !S.gone) { JU.play('drip', { f: 430, g: .24 }); JU.feel('hop'); }
  // 문장이 켜지고 꺼진다
  if (ev.push.length) said = lines(old);
  if (S.gone) { const s = S.gone === '津' ? '氣隨津脫' : '氣隨血脫'; tell(`<b class="ls">${sen(s)}</b> ${annot(HW.INFO[s][1] + '. 되돌린다.')}`, 'warn'); JU.play('gulp', { g: .3 }); JU.play('run', { notes: [4, 2, 0], dark: true, inst: 'pluck', gap: .13, g: .2 }); JU.feel('fall'); flash(); said = true; }
  if (!said && $('say').className && !ev.win) tell();
  if (ev.win) win();
}
function flash() { const b = document.querySelector('#btns [data-act="undo"]'); if (b) JU.punch(b, { s: 1.12, ms: 260 }); }
// 새로 켜진 문장 · 꺼진 문장 · 꼴만 문장인 것
function lines(old) {
  const had = new Set(old.on.map(r => r.s)), has = new Set(G.R.on.map(r => r.s)), fresh = G.R.on.filter(r => !had.has(r.s)), off = old.on.filter(r => !has.has(r.s)), hadBad = new Set(old.bad.map(r => r.s)), bad = G.R.bad.filter(r => !hadBad.has(r.s)); let said = false;
  fresh.forEach((r, n) => {
    const dark = ill(r.s), els = r.ids.map(i => G.els.t[i]); db.lit[r.s] = (db.lit[r.s] || 0) + 1;
    els.forEach((e, i) => JU.punch(e.firstChild, { s: 1.18, ms: 240, delay: i * 85 }));
    if (!n) { sing(r.s, dark); if (dark) { JU.play('gong', { f: 98, g: .2, dur: 1.4, at: r.s.length * .12 }); JU.feel('dark'); } else { JU.play('gong', { f: 196, g: .2, dur: 1.8, at: r.s.length * .085 }); litFeel(r.s.length); } }
    if (!dark) { const a = JU.mid(els[0]), b = JU.mid(els[els.length - 1]); JU.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { n: 16, colors: GOLD, speed: 220, life: 520, size: 3 }); }
    const li = $('lines').querySelector(`[data-s="${r.s}"]`); if (li) JU.enter(li, { y: 10, ms: 220 });
    if (!G.given.has(r.s) && !G.asked[r.s] && !dark && !/爲我$/.test(r.s)) { G.asked[r.s] = 1; if (!G.demo) ST.ask({ right: [stKey(r.s)], hint: G.helped, q: G.L.say, a: r.s }); }
    if (!G.demo && !n) { tell(`<b class="ls${dark ? ' ill' : ''}">${sen(r.s)}</b> ${annot(`${HW.INFO[r.s][1]}. ${HW.INFO[r.s][2]}.`)}`, dark ? 'warn' : 'lit'); said = true; }
  });
  if (off.length && !fresh.length) { JU.play('type', { f: 300, g: .2 }); JU.play('thud', { g: .12, at: .04 }); JU.feel('dim'); }
  if (bad.length && !fresh.length) {
    const r = bad[0]; r.ids.forEach(i => JU.shake(G.els.t[i].firstChild, { power: 4, ms: 220 })); JU.play('rim', { g: .26 }); JU.play('rim', { g: .2, at: .11 }); JU.feel('odd');
    tell(`<b class="ls no">${sen(r.s)}</b> ${annot(HW.why(r.s))}`, 'warn'); said = true;
    if (!G.bad[r.s] && !G.demo) { G.bad[r.s] = 1; const want = G.L.ask.find(s => !has.has(s) && !G.asked[s]); ST.ask({ wrong: want ? [stKey(want)] : [], miss: true, hint: G.helped, q: G.L.say, a: r.s }); }
  }
  save(); return said;
}

// ---------- 훈수 ----------
function hint() {
  if (G.demo) return stopDemo(); if (!live()) return; const L = G.L; G.hint = Math.min(3, G.hint + 1);
  JU.play('bell', { g: .12 }); JU.feel('bell');
  if (G.hint === 1) { ST.hint('첫 훈수'); return tell(L.h, 'tip'); }
  if (G.hint === 2) { G.helped = true; ST.hint('놓을 자리'); ST.show(L.ask.map(stKey)); ghosts(); return tell(`이 판에서 맞출 문장: ${L.ask.map(s => `<b class="ls">${sen(s)}</b>`).join(' ')}`, 'tip'); }
  ov('show', `<h2>풀이를 볼까</h2><p>처음 놓인 자리에서부터 가장 짧은 길로 걸어 보인다. 보고 나면 처음 자리로 돌아온다. 도중에 아무거나 누르면 멈춘다.</p><div class="row"><button class="big" data-act="demo" data-k="demo">본다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="close" data-k="close">혼자 더 해 본다<kbd class="padonly">B</kbd></button></div>`);
}
// 놓을 자리를 그림자로 보인다: 풀이가 끝났을 때 그 문장을 이루는 나무 활자들의 자리
function ghosts() {
  clearGhosts(); const L = G.L, end = HW.play(L, L.sol).s, R = HW.read(L, end.t);
  R.on.filter(r => L.ask.indexOf(r.s) >= 0).forEach(r => r.ids.forEach(i => { if (L.fix[i]) return; const e = node('gh', cell(L.w[i], HW.RD[L.w[i]])), f = node('gr', ''); [e, f].forEach(x => { setAt(x, end.t[i]); $('mv').appendChild(x); }); G.els.t.forEach((x, j) => { if (L.w[j] === L.w[i] && !L.fix[j]) x.classList.add('want'); }); }));
}
function clearGhosts() { $('mv').querySelectorAll('.gh,.gr').forEach(e => e.remove()); $('mv').querySelectorAll('.want').forEach(e => e.classList.remove('want')); }
async function demo() {
  $('ov').hidden = true; G.ovId = ''; clearGhosts(); G.helped = true; ST.hint('풀이'); ST.show(G.L.ask.map(stKey));
  const keep = { S: G.S, hist: G.hist.slice() }, my = G.demo = { on: true, keep }; reset(); G.hist = []; tell('풀이를 보여 준다. 아무거나 누르면 멈춘다.', 'tip'); sync();
  await JU.wait(500);
  for (const d of G.L.sol) { if (!my.on) return; const s0 = G.S, r = HW.step(G.L, s0, d, G.R.E), old = G.R; G.S = r.S; if (r.ev.push.length) G.R = HW.read(G.L, G.S.t); lookTo(d); paint(r); const w = r.ev.win; r.ev.win = false; G.hist = [s0]; stir(d, r, old); if (w) break; await JU.wait(r.ev.push.length ? 300 : 210); }
  await JU.wait(1100); if (my.on) stopDemo(true);
}
function stopDemo(done) {
  const m = G.demo; if (!m) return; m.on = false; G.demo = null;
  if (done) { G.hist = []; reset(); tell('이제 직접 밀어 본다.', 'tip'); } else { G.S = m.keep.S; G.hist = m.keep.hist; G.R = HW.read(G.L, G.S.t); paint(); tell(); }
  sync();
}

// ---------- 풀었다 ----------
const slip = (L, pale, extra) => `<div class="slip${pale ? ' pale' : ''}${Array.from(L.tab).length > 5 ? ' lg' : ''}"><span class="ln">${Array.from(L.tab).map(c => cell(c, HW.RD[c])).join('')}</span>${extra || ''}</div>`;
async function win() {
  const L = G.L, S = G.S, steps = S.n, d = db.done[L.id], pale = G.helped; G.won = true; G.busy = true; clearGhosts(); bedStop();
  const first = !d; db.done[L.id] = { n: d ? Math.min(d.n, steps) : steps, pale: d ? d.pale && pale : pale, runs: (d ? d.runs : 0) + 1 }; save(); G.fresh = L.id;
  const seg = ST.peek(); if (seg) Object.assign(seg, { outcome: 'clear', finish: Date.now(), points: steps });      // 이 창에서 한 글자를 떠올린 것까지 같은 판에 적힌다
  JU.play('gong', { f: 147, g: .4, dur: 2.6, at: .12 }); JU.play('run', { notes: [5, 7, 9, 10, 12], inst: 'chime', gap: .1, g: .16, at: .2 }); JU.feel('gong', { at: .12 });
  $('mv').querySelectorAll('.tl.on').forEach((e, i) => JU.punch(e.firstChild, { s: 1.14, ms: 300, delay: i * 30 }));
  const b = JU.mid($('board')); JU.burst(b.x, b.y, { n: 40, colors: GOLD, speed: 420, life: 900, size: 3.4 });
  tell('풀었다. 책장에 한 줄을 찍는다.', 'lit');
  await JU.wait(1150); G.busy = false; if (G.L !== L || !G.won) return;
  const best = L.sol.length; G.quiz = pickQuiz(G.i);
  ov('win', `<div class="wn">${slip(L, pale)}<div class="tx"><h2>${first ? '한 줄 찍었다' : '다시 찍었다'} <small>${G.i + 1}. ${esc(L.name)}</small></h2>
    ${L.ask.concat(HW.SENT[L.tab] && L.ask.indexOf(L.tab) < 0 ? [L.tab] : []).map(s => `<p class="mn">${sen(s)}<span>${annot(HW.INFO[s][1] + '.')}</span></p>`).join('')}
    <div class="cq">${classic(L.cl)}</div><p class="fine">${steps === best ? `${steps}걸음. 이보다 짧은 길은 없다.` : `${steps}걸음에 풀었다. 가장 짧은 길은 ${best}걸음.`}${pale ? ' 도움을 받아서 먹이 옅다.' : ''}</p></div></div>
    <div id="quiz"></div>
    <div class="row end">${G.i + 1 < LV.length ? `<button class="big" data-act="next" data-k="next">다음 판<small>${G.i + 2}. ${esc(LV[G.i + 1].name)}</small></button>` : ''}<button class="big ghost" data-act="home" data-k="home">책장 보기<kbd class="padonly">Y</kbd></button><button class="pill" data-act="redo" data-k="redo">한 번 더<kbd class="padonly">X</kbd></button></div>`, paintQuiz);
  JU.play('rubbing', { g: .34 }); JU.feel('print'); JU.slam($('ovBody').querySelector('.slip'), { from: 1.4, rot0: -4, rot: -1.5, ms: 260 });
}
// 지난 줄에서 한 글자. 찍어 둔 줄 가운데 덜 맞힌 것부터 묻는다. 이 창에 적혀 있는 문장은 빼고, 물을 것이 없으면(첫 판) 안 묻는다
function pickQuiz(k) {
  const L = LV[k], pool = HW.QUIZ.map((q, i) => i).filter(i => i !== k && db.done[LV[i].id] && L.tab.indexOf(HW.QUIZ[i][0]) < 0 && L.ask.indexOf(HW.QUIZ[i][0]) < 0); if (!pool.length) return null; const sc = i => { const h = db.q[LV[i].id] || { ok: 0, no: 0, at: 0 }; return h.ok - h.no * 2 + (h.at || 0) / 1e14; };
  const i = pool.reduce((a, b) => sc(b) < sc(a) ? b : a), q = HW.QUIZ[i], rnd = Array.from(q[3]); let s = (db.done[LV[k].id].runs * 7 + k * 13 + i * 5) >>> 0; for (let j = rnd.length - 1; j > 0; j--) { s = (s * 1103515245 + 12345) >>> 0; const m = s % (j + 1); [rnd[j], rnd[m]] = [rnd[m], rnd[j]]; }
  return { i, s: q[0], at: q[1], ask: q[2], opts: rnd, pick: '' };
}
function paintQuiz() {
  const z = G.quiz, el = $('quiz'); if (!el) return; el.hidden = !z; if (!z) return; const cs = Array.from(z.s), right = cs[z.at], ok = z.pick === right, hole = '빈칸';
  const askT = z.ask.replace('X', hole);
  el.className = z.pick ? (ok ? 'ok' : 'no') : '';
  el.innerHTML = `<p class="qq"><b>한 글자 떠올리기</b> ${annot(askT)}</p><div class="qa"><span class="ln">${cs.map((c, i) => i === z.at && !z.pick ? '<span class="slot"></span>' : `<span class="ty${i === z.at ? (ok ? ' hit' : ' fix2') : ''}">${cell(c, HW.RD[c])}</span>`).join('')}</span><span class="op">${z.opts.map(o => `<button class="ty${z.pick ? (o === right ? ' hit' : o === z.pick ? ' miss' : '') : ''}" data-q="${o}" data-k="q${o}"${z.pick ? ' disabled' : ''}>${cell(o, HW.RD[o])}</button>`).join('')}</span></div>${z.pick ? `<p class="qr">${ok ? '맞다. ' : ''}${annot(HW.INFO[z.s][1] + '.')}</p>` : ''}`;
}
function answer(o) {
  const z = G.quiz; if (!z || z.pick || G.ovId !== 'win') return; z.pick = o; const right = Array.from(z.s)[z.at], ok = o === right, id = LV[z.i].id, h = db.q[id] || { ok: 0, no: 0 }; h[ok ? 'ok' : 'no']++; h.at = Date.now(); db.q[id] = h; save();
  ST.ask(Object.assign({ q: z.ask, a: o }, ok ? { right: [stKey(z.s)] } : { wrong: [stKey(z.s)], shown: [stKey(z.s)] })); paintQuiz();
  if (ok) { sing(z.s); JU.feel('good'); const e = $('quiz').querySelector('.ty.hit'); JU.punch(e, { s: 1.25 }); const m = JU.mid(e); JU.burst(m.x, m.y, { n: 14, colors: GOLD, speed: 200, life: 460, size: 3 }); } else { JU.play('thud', { g: .4 }); JU.feel('wrong'); JU.shake($('quiz'), { power: 5, ms: 240 }); }
  sync(); if (PD.on) { const b = $('ovBody').querySelector('[data-k="next"],[data-k="home"]'); if (b) PD.set(b, false, true); } else { const b = $('ovBody').querySelector('.end .big'); if (b) b.focus({ preventScroll: true }); }
}

// ---------- 겹쳐 뜨는 창 ----------
function ov(id, html, more) {
  G.ovId = id; $('ovBody').innerHTML = html; if (more) more(); $('ov').hidden = false; $('ovBody').scrollTop = 0; $('ovBox').className = id;
  JU.enter($('ovBox'), { y: 18, ms: 180, s: .98 }); sync();
  if (!PD.on && id !== 'win') { const f = $('ovBody').querySelector('.big'); if (f && f.focus) f.focus({ preventScroll: true }); }
}
function ovClose() { if ($('ov').hidden || G.ovId === 'win') return; $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 }); JU.feel('tap'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); sync(); }
function openBook() {
  if (G.demo) return stopDemo(); if (!$('ov').hidden) return G.ovId === 'book' ? ovClose() : undefined; let warn = '';
  if (live()) { if (!G.helped) { G.helped = true; ST.hint('문장첩'); ST.show(G.L.ask.map(stKey)); } warn = '<p class="fine red">문장첩을 폈다. 이 판은 도움을 받은 것으로 적히고, 먹이 옅게 찍힌다.</p>'; }
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page');
  ov('book', `<h2>문장첩</h2>${warn}<div class="bks">${HW.BOOK.map(b => `<section><h3>${annot(b.t)} <small>${annot(b.c)}</small></h3>${b.s.map(s => `<p class="${ill(s) ? 'ill' : ''}">${sen(s)}<span>${annot(HW.INFO[s][1])}<small>${db.lit[s] ? `${db.lit[s]}번 켰다` : ''}</small></span></p>`).join('')}</section>`).join('')}</div><div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`);
}
function openHow() {
  if (G.demo) return stopDemo(); if (!$('ov').hidden) return G.ovId === 'how' ? ovClose() : undefined; JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2><ol>
    <li>구름이 나, 곧 ${annot('氣')}다. 한 칸씩 걸으며 <b>나무 활자</b>를 민다. 당기지는 못한다. 쇠로 박힌 활자는 안 밀린다.</li>
    <li>활자가 가로나 세로로 이어져 <b>교재에 있는 문장</b>이 되면 빛난다. 빛나는 동안 몸이 그 문장대로 움직이고, 글자 하나만 빠져도 멈춘다.</li>
    <li>피와 물은 <b>내가 걸을 때만</b> 한 칸씩 간다. 막혀서 못 움직이면 피도 선다. ${sen('氣行則血行')}</li>
    <li>한 글자를 두 문장이 나눠 써도 된다.</li>
    <li>심장이나 방광에 방울을 채우거나 ${rb('氣海', '기해')}에 닿으면 풀린다. 둘 다 있으면 둘 다 한다.</li>
    <li>되돌리기는 끝이 없다. 틀려도 잃는 것이 없다.</li></ol>
    <p class="fine"><b>훈수</b>는 세 번까지: 실마리, 놓을 자리, 풀이. 둘째부터는 도움을 받은 것으로 적히고 책장에 먹이 옅게 찍힌다. <b>문장첩</b>도 도움이다.</p>
    <p class="fine">글쇠: 화살표나 <b>W A S D</b> 걷기 · <b>Z</b> 되돌리기 · <b>R</b> 처음부터 · <b>H</b> 훈수 · <b>B</b> 문장첩 · <b>Esc</b> 책으로 · <b>M</b> 소리. 손가락으로는 판을 쓸거나 갈 쪽을 누른다.</p>
    <p class="fine padonly">컨트롤러: 방향 단추 걷기 · <b>B</b> 되돌리기 · <b>X</b> 처음부터 · <b>ZL</b> 훈수 · <b>+</b> 문장첩 · <b>−</b> 놀이법 · <b>Y</b> 책으로.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (G.demo) return stopDemo(); if (!$('ov').hidden || !G.S) return; if (!G.hist.length) return title();
  ov('quit', `<h2>책으로 돌아갈까</h2><p>이 판은 다음에 처음부터 다시 연다.</p><div class="row"><button class="big" data-act="home" data-k="home">돌아간다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="close" data-k="close">계속 민다<kbd class="padonly">B</kbd></button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  go: () => open(doneN() === LV.length ? 0 : nextUp()), how: openHow, book: openBook, quit: openQuit, close: ovClose, undo, again, hint, demo,
  next: () => { ST.end('clear'); open(G.i + 1); }, redo: () => { ST.end('clear'); open(G.i); }, home: () => { if (G.won) ST.end('clear'); title(); },
  sound(t) { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (t && t.closest('#ov')) t.textContent = db.sound ? '소리 켬' : '소리 끔'; if (db.sound) { JU.unlock(); JU.play('type', { g: .4 }); } if (G.S && !G.won) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button'); if (!t || t.disabled) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock(); if (t.dataset.dir) return;
  if (t.dataset.lv) return open(+t.dataset.lv);
  if (t.dataset.q) return answer(t.dataset.q);
  const f = ACT[t.dataset.act]; if (f) { f(t); if (t.closest('#btns') && t.blur) t.blur(); }
});
// 화면의 방향 단추: 누르고 있으면 이어 걷는다
let hold = 0; const letGo = () => { clearTimeout(hold); hold = 0; document.querySelectorAll('#pad .dn').forEach(b => b.classList.remove('dn')); };
$('pad').querySelectorAll('button').forEach(b => {
  b.innerHTML = ARROW(b.dataset.dir);
  b.addEventListener('pointerdown', e => { e.preventDefault(); JU.unlock(); letGo(); b.classList.add('dn'); const go = ms => { act(b.dataset.dir); hold = setTimeout(() => go(140), ms); }; go(300); });
});
for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, letGo);
// 판을 쓸면 쓴 쪽으로, 계속 끌면 한 칸 거리마다 한 걸음. 그냥 누르면 나를 기준으로 그쪽으로 한 걸음
let sw = null;
$('stage').addEventListener('pointerdown', e => { if (e.button) return; JU.unlock(); if (G.demo) return stopDemo(); sw = { x: e.clientX, y: e.clientY, id: e.pointerId, n: 0 }; });
window.addEventListener('pointermove', e => { if (!sw || sw.id !== e.pointerId) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, m = Math.max(Math.abs(dx), Math.abs(dy)); if (m < (sw.n ? G.c * .8 : 22)) return; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D')); sw.x = e.clientX; sw.y = e.clientY; sw.n++; });
window.addEventListener('pointerup', e => {
  if (!sw || sw.id !== e.pointerId) return; const s = sw; sw = null; if (s.n || !live()) return; const b = $('board').getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
  let at = G.S.me; if (G.R.E['我血']) { const k = G.S.d.findIndex((a, q) => G.L.tubes[q].k === '血' && a.indexOf(1) >= 0); if (k >= 0) at = G.L.tubes[k].cells[G.S.d[k].lastIndexOf(1)]; }
  const dx = (e.clientX - b.left) / G.c - (at % G.L.W + .5), dy = (e.clientY - b.top) / G.c - (Math.floor(at / G.L.W) + .5); if (Math.max(Math.abs(dx), Math.abs(dy)) < .5) return; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D'));
});
window.addEventListener('pointercancel', () => { sw = null; });
const DIRK = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', a: 'L', d: 'R', w: 'U', s: 'D' };
let lastRep = 0;
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; document.body.classList.add('kb');
  if (e.key === 'Escape') { if (!$('ov').hidden) { if (G.ovId === 'win') { ST.end('clear'); title(); } else ovClose(); } else if (G.S) openQuit(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : e.key; if (k === 'm' && !e.repeat) return ACT.sound();
  const d = DIRK[k];
  if (!$('ov').hidden || !G.S) { if (d && /^Arrow/.test(k)) { e.preventDefault(); const to = kbMove('LRUD'.indexOf(d) + 1); if (to) { to.focus({ preventScroll: true }); if (to.scrollIntoView) to.scrollIntoView({ block: 'nearest' }); JU.play('tick', { g: .05, f: JU.note(8) }); } } else if (!e.repeat && k === 'b' && (G.ovId === 'book' || !G.S)) openBook(); return; }
  if (d) { e.preventDefault(); const t = e.timeStamp || 0; if (e.repeat && t - lastRep < 95) return; lastRep = t; act(d); return; }      // 누르고 있으면 한 걸음에 0.1초
  if (k === 'z' || k === 'Backspace' || k === 'u') { e.preventDefault(); return undo(); }
  if (e.repeat) return; if (k === 'r') again(); else if (k === 'h') hint(); else if (k === 'b') openBook(); else if (G.demo) stopDemo();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('kb'));
// 글쇠로 옮기기(책장 · 창): 그 방향에 있는 가장 가까운 단추
function kbMove(d) {
  const root = !$('ov').hidden ? $('ovBody') : $('scrTitle'), ls = Array.from(root.querySelectorAll('button[data-k]')).filter(b => !b.disabled && b.offsetParent), cur = ls.indexOf(document.activeElement) >= 0 ? document.activeElement : null;
  if (!cur) return root.querySelector('.col.nx') || root.querySelector('[data-q]:not(:disabled)') || ls[0]; const p = cur.getBoundingClientRect(), px = p.left + p.width / 2, py = p.top + p.height / 2, ax = d < 3; let best = null, bs = 1e9;
  ls.forEach(b => { if (b === cur) return; const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - px, dy = q.top + q.height / 2 - py, a = ax ? (d === 1 ? -dx : dx) : d === 3 ? -dy : dy, s = Math.abs(ax ? dy : dx); if (a < 5) return; const v = a + s * 2.6; if (v < bs) { bs = v; best = b; } });
  return best;
}
window.addEventListener('resize', fit);

// ---------- 컨트롤러 ----------
const inPlay = () => !!(G.S && $('ov').hidden);
function sync() { PD.sync(); }
PD.init({
  // 판을 푸는 동안에는 짚는 자리가 없다: 방향 단추가 곧 걸음이다(#board 안에는 단추가 없다)
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('board') : $('scrTitle'),
  // 푼 창은 풀 때마다 다른 상황이다: 지난번에 「다음 판」을 짚고 나갔어도 이번에는 떠올리기부터 짚는다
  ctx: () => !$('ov').hidden ? 'o' + G.ovId + (G.ovId === 'win' ? `${G.i}.${db.done[G.L.id].runs}${G.quiz && G.quiz.pick ? '*' : ''}` : '') : G.S ? 'g' : 't',
  pick: (ls, ctx) => ctx === 't' ? ls.find(e => e.classList.contains('nx')) || ls.find(e => e.dataset.lv) || null : ctx[0] === 'o' ? ls.find(e => e.dataset.q) || ls.find(e => e.classList.contains('big')) || ls[0] || null : null,
  zone: el => el.closest('.opts') ? 'opts' : el.closest('.op') ? 'op' : '',
  dir: d => { if (inPlay()) act('LRUD'[d - 1]); return null; },
  scroll: () => !$('ov').hidden ? $('ovBody') : !G.S && document.scrollingElement.scrollHeight > innerHeight + 4 ? document.scrollingElement : null,
  swap: () => db.aBelow, note: st => padNote(st),
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => JU.unlock(),
  on: {
    back: () => { if (!$('ov').hidden) ovClose(); else if (G.S) undo(); }, x: () => { if (G.ovId === 'win' && !$('ov').hidden) ACT.redo(); else if (inPlay()) again(); },
    y: () => { if (G.ovId === 'win' && !$('ov').hidden) ACT.home(); else if (inPlay()) openQuit(); }, zl: () => { if (inPlay()) hint(); },
    plus: openBook, minus: openHow,
  },
});

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  title(); if (Q.has('go')) { const k = LV.findIndex(L => L.id === Q.get('go')); if (k >= 0) open(k); }
}
window.HWALJA = { G, LV, HW, db: () => db, open, act, undo, again, hint, demo, stopDemo, answer, title, paint, fit, live };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
