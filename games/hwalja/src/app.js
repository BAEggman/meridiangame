/* 살아 있는 활자 — 화면 · 소리 · 조작. 규칙은 core.js(HW), 판은 levels.js, 글은 text.js, 그림은 icons.js, 손맛과 소리는 kit/juice.js(JU) + kit/water.js, 컨트롤러는 kit/pad.js(PD), 한자와 독음은 kit/hanja.js(HN). */
const $ = id => document.getElementById(id);
const { esc, cell, rb, annot } = HN;
const LV = HW.LEVELS.map(HW.parse);
// 책장: 한 장에 부분 둘(오른쪽 반 · 왼쪽 반). 판이 하나도 없는 책장은 없는 것으로 친다. pgOf 그 판이 든 책장 · noOf 그 책장에서 몇째 줄
const SP = HW.SPREADS.map((s, n) => Object.assign({ n, lv: LV.map((L, k) => k).filter(k => s.parts.indexOf(LV[k].id[0]) >= 0) }, s)).filter(s => s.lv.length);
const pgOf = k => SP.findIndex(s => s.lv.indexOf(k) >= 0), noOf = k => SP[pgOf(k)].lv.indexOf(k) + 1, JANG = ['첫째 장', '둘째 장', '셋째 장', '넷째 장'];
const KEY = 'hwalja.v1';
// lvMode 0 맞춤 · 1 ~ 3 골라 둔 단 | tier 맞춤의 지금 단 · run 맞춤의 셈(혼자 푼 판이 이어진 수, 도움 받은 판이 이어지면 음수) | rv 문장마다 다시 찍을 날(HW.mark)
let db = { sound: true, buzz: true, aBelow: false, done: {}, lit: {}, q: {}, pg: -1, lvMode: 0, tier: 0, run: 0, rv: {} };
// i 판 번호 · S 지금 상태 · R 지금 읽히는 문장 · hist 되돌릴 상태들 · hint 이 판에서 받은 훈수(0 ~ 3) · asked 통계에 적은 문장 · demo 풀이를 보여 주는 중 · dm 방울 그림들 · pg 펴 놓은 책장 · pend 방금 선 헛문장(다음 걸음에도 서 있으면 틀린 것으로 적는다)
const G = { i: -1, L: null, S: null, R: null, hist: [], hint: 0, helped: false, asked: {}, bad: {}, relit: {}, won: false, busy: false, demo: null, dm: new Map(), ovId: '', ovDone: null, fresh: '', quiz: null, c: 40, pg: 0, pend: null };
// ink 남은 먹 · press 통째로 찍는 중(문장들 · 몇째 · 놓은 글자 · 틀린 수) · tier 지금 판의 단
Object.assign(G, { ink: 0, press: null, tier: 1 });
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const WOOD = ['#e9cf9c', '#cda768', '#8a6a38'], GOLD = ['#fff0b8', '#f0bf4d', '#c8372d'], BLOOD = ['#d5372b', '#93170f', '#ff9a8a'], WATER = ['#7fc3e3', '#2f7fb4', '#dff3fb'];
const KO = { '血': '피', '津': '물', '精': '精' };      // 처음 열여섯 판의 관 세 갈래. 그 밖의 관(氣 · 濁 …)은 숨결 소리를 낸다

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db);
  if (!db.tier) db.tier = Object.keys(db.done).length >= 5 ? 2 : 1;      // 난이도가 생기기 전에 다섯 판 넘게 푼 사람은 보통부터
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
// 검사 · 사진용: ?lv=1 ~ 3 그 단으로만 · ?press=0 통째로 찍기를 건너뜀
const OPT = { lv: +Q.get('lv') || 0, press: Q.get('press') !== '0' };
const tierNow = () => OPT.lv || db.lvMode || db.tier, tierKo = t => HW.TIERS[t].ko;
// 맞춤: 도움 없이 잇달아 두 판을 풀면 한 단 오르고, 도움을 받은 판이 잇달아 둘이면 한 단 내린다
function adapt(helped) { if (OPT.lv || db.lvMode) return ''; db.run = helped ? Math.min(0, db.run) - 1 : Math.max(0, db.run) + 1; const up = db.run >= 2 && db.tier < 3, down = db.run <= -2 && db.tier > 1; if (up) db.tier++; if (down) db.tier--; if (up || down || Math.abs(db.run) >= 2) db.run = 0; return up ? `다음 판부터 ${tierKo(db.tier)}.` : down ? `다음 판부터 ${tierKo(db.tier)}으로 내린다.` : ''; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 글 ----------
Object.keys(HW.RD).forEach(h => HN.learn(h, HW.RD[h]));
[['心', '심'], ['膀胱', '방광'], ['氣海', '기해'], ['中焦', '중초'], ['水穀', '수곡'], ['津液', '진액'], ['十干', '십간'], ['天干', '천간'], ['卷之', '권지'], ['一二三四', '일이삼사']].forEach(a => HN.learn(a[0], a[1]));
const sen = (s, cls) => rb(s, HW.INFO[s] ? HW.INFO[s][0] : Array.from(s).map(c => HW.RD[c] || '').join(''), cls);
const classic = (id, o) => HN.classic(HW.CLASSIC[id], o);
const ill = s => !!(HW.SENT[s] && HW.SENT[s].ill);
const stKey = s => [`jq/${s}`, `${s} ${HW.INFO[s][0]}`];
// 책장에 찍히는 줄의 독음(두 문장이 이어진 줄도 있다)
const tabKo = s => Array.from(s).map(c => HW.RD[c] || HN.RD[c] || '').join('');
// 세로로 선 줄의 한 글자. 병과 치법을 잇는 화살표는 아래를 본다
const vc = c => c === '⇒' ? cell(c, '', 'ar') : cell(c, HW.RD[c]);

// ---------- 처음 화면: 목판 책장 한 장 ----------
const doneN = () => LV.filter(L => db.done[L.id]).length, doneIn = sp => sp.lv.filter(k => db.done[LV[k].id]).length;
const firstOpen = () => { const k = LV.findIndex(L => !db.done[L.id]); return k < 0 ? 0 : k; };
// 다음에 찍을 줄: 펴 놓은 책장에 안 찍은 줄이 있으면 그 가운데 첫 줄, 없으면 책 전체에서 첫 줄
const nextUp = () => { const a = SP[G.pg].lv.find(k => !db.done[LV[k].id]); return a === undefined ? firstOpen() : a; };
// 시작 단추가 여는 판. 다 찍은 뒤에는 지금 단으로 아직 혼자 못 푼 첫 판
const goTo = () => { if (doneN() < LV.length) return nextUp(); const t = tierNow(); return Math.max(0, LV.findIndex(L => (db.done[L.id].t || 1) < t)); };
const lvTag = k => `${SP.length > 1 ? JANG[SP[pgOf(k)].n] + ' ' : ''}${noOf(k)}. ${esc(LV[k].name)}`;
function colHTML(k) {
  const L = LV[k], d = db.done[L.id], cs = Array.from(L.tab), long = cs.length > 5;
  return `<button class="col${d ? ' in' + (d.pale ? ' pale' : '') + (d.t > 1 ? ' t' + d.t : '') : ''}${k === nextUp() && !d ? ' nx' : ''}${G.fresh === L.id ? ' new' : ''}${L.id === 'b7' ? ' red' : ''}" data-lv="${k}" data-k="x${L.id}"><u>${noOf(k)}</u><span class="ln${long ? ' lg' : ''}">${cs.map(c => d ? vc(c) : '<span class="slot"></span>').join('')}</span><small>${esc(L.name)}</small></button>`;
}
function leaf() {
  const sp = SP[G.pg], n = doneIn(sp), half = p => sp.lv.filter(k => LV[k].id[0] === p).map(colHTML), right = half(sp.parts[0]), left = half(sp.parts[1]), whole = right.length && left.length, all = whole && n === sp.lv.length;
  const c = HW.CLASSIC[sp.kan], ks = c ? c.k.split(' ') : [], hd = p => `<div class="hd">${rb(HW.PARTS[p].han, HW.PARTS[p].ko)}<small>${annot(HW.PARTS[p].sub)}</small></div>`, soon = '<p class="soon">이 반쪽은 아직 새기는 중이다</p>';
  // 간기: 책을 언제 누가 찍었는지 적던 마지막 두 줄. 여기서는 그 책장의 열여섯 줄을 다 찍어야 나온다
  const kan = !whole ? '' : all ? `<div class="kan on">${c.h.replace(/\./g, '').split(', ').map((h, j) => `<span class="ln">${Array.from(h).map((x, i) => cell(x, ks[j][i])).join('')}</span>`).join('')}<small>${esc(c.bko)}</small></div>` : '<div class="kan"><p>열여섯 줄을 다 찍으면 이 자리에 마지막 문장이 나온다</p></div>';
  // 둘째 장부터는 오른쪽 끝에 권의 이름이 선다(옛 책의 권수제)
  const kwon = sp.n ? `<div class="kwon"><span class="ln">${Array.from('卷之' + sp.no).map((h, i) => cell(h, ('권지' + sp.ko)[i])).join('')}</span></div>` : '';
  $('leaf').innerHTML = `<div class="half r">${hd(sp.parts[0])}<div class="cols">${kwon}${right.join('') || soon}</div></div><div class="spine">${TAIL(true)}<b>살아 있는 활자</b><span>${n} / ${sp.lv.length}</span>${TAIL(false)}</div><div class="half l">${hd(sp.parts[1])}<div class="cols">${left.join('') || soon}${kan}</div></div>`;
  // 책 옆에 붙인 쪽지: 책장을 넘긴다
  const had = document.activeElement && document.activeElement.classList.contains('vol');
  $('vols').hidden = SP.length < 2;
  $('vols').innerHTML = SP.map((q, i) => `<button class="vol${i === G.pg ? ' on' : ''}${doneIn(q) === q.lv.length ? ' full' : ''}" data-pg="${i}" data-k="v${i}" aria-label="${JANG[q.n]}"${i === G.pg ? ' aria-current="page"' : ''}><u>${cell(q.no, q.ko)}</u><span class="vn">${q.parts.filter(p => q.lv.some(k => LV[k].id[0] === p)).map(p => rb(HW.PARTS[p].han, HW.PARTS[p].ko)).join('')}</span><small>${doneIn(q)}/${q.lv.length}</small></button>`).join('');
  if (had) { const e = $('vols').querySelector('.vol.on'); if (e) e.focus({ preventScroll: true }); }
}
// 책장 넘기기
function turn(i) {
  if (G.S || !$('ov').hidden) return; i = Math.max(0, Math.min(SP.length - 1, i)); if (i === G.pg) { JU.play('thud', { g: .08 }); JU.feel('tick'); return; }
  const fwd = i > G.pg; G.pg = i; db.pg = i; save(); leaf(); setOpts(); sync();
  JU.play('paper', { g: .32, dur: .18 }); JU.feel('page'); if (!JU.fast) JU.enter($('leaf'), { x: fwd ? -26 : 26, y: 0, ms: 220, s: 1 });
}
function title() {
  if (G.S && !G.won && G.S.n > 15) { adapt(true); save(); }        // 열다섯 걸음 넘게 풀다 만 판은 맞춤 난이도에서 도움을 받은 판처럼 친다
  ST.end('quit'); G.press = null; if (G.demo) G.demo.on = false;            // 풀기 전에 나오면 그만둔 판으로 남는다
  if (G.i >= 0) G.pg = pgOf(G.i);                           // 방금 푼 판이 든 책장을 편다
  bedStop(); Object.assign(G, { i: -1, pend: null, L: null, S: null, R: null, hist: [], won: false, busy: false, demo: null, ovId: '', quiz: null }); JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true;
  if (!$('logo').firstChild) $('logo').innerHTML = '살아 있는 활자'.split(' ').map(w => `<span>${Array.from(w).map(c => `<i class="lt">${c}</i>`).join('')}</span>`).join('') + `<span class="lc">${CLOUD()}</span>`;
  leaf(); setOpts(); PD.note(); sync(); G.fresh = '';
  inSight();
}
// 작은 화면에서도 컨트롤러로 짚은 줄이 보이게(창이 바뀔 때는 kit 이 안 굴린다)
function inSight() { if (!PD.on) return; const e = PD.cur(); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
function setOpts() {
  const n = doneN(), k = goTo(); $('btnGo').innerHTML = `${n === LV.length && !k ? '처음부터 다시 찍기' : n ? '이어서 찍기' : '첫 줄 찍기'}<small>${lvTag(k)}</small>`;
  $('btnLv').innerHTML = `난이도 <b>${db.lvMode ? tierKo(db.lvMode) : '맞춤 · ' + tierKo(db.tier)}</b>`; const due = dueList(); $('btnRev').hidden = !due.length; $('btnRev').innerHTML = `다시 찍기 <b>${Math.min(REV, due.length)}</b>${due.length > REV ? ` / ${due.length}` : ''}`;
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추 걷기 · <b>B</b> 되돌리기 · <b>X</b> 처음부터 · <b>ZL</b> 훈수 · <b>+</b> 문장첩 · <b>−</b> 놀이법 · <b>Y</b> 책으로${SP.length > 1 ? ' · <b>L</b> <b>R</b> 책장 넘기기' : ''}. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A.`;
}

// ---------- 판 열기 ----------
const live = () => !!(G.S && !G.won && !G.busy && !G.demo && $('ov').hidden);
function open(k, tier) {
  JU.unlock(); ST.end('quit'); if (G.demo) G.demo.on = false;
  const L = HW.level(LV[k], tier || tierNow()); Object.assign(G, { i: k, L, tier: L.tier || 1, ink: HW.TIERS[L.tier || 1].ink, press: null, S: HW.start(L), hist: [], hint: 0, helped: false, asked: {}, bad: {}, relit: {}, won: false, busy: false, demo: null, quiz: null, ovId: '', pend: null, dried: false, pg: pgOf(k) }); G.inkWas = G.ink; JU.rush = false;
  if (db.pg !== G.pg) { db.pg = G.pg; save(); }            // 다음에 열면 하던 책장부터
  G.R = HW.read(L, G.S.t); G.given = new Set(G.R.on.map(r => r.s));
  ST.begin('hwalja', { mode: HW.PARTS[L.id[0]].han, name: L.name, n: k + 1, level: tierKo(G.tier) });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('ov').hidden = true;
  $('lvNo').textContent = noOf(k); $('lvName').innerHTML = esc(L.name) + (G.tier > 1 ? ` <small>${tierKo(G.tier)}</small>` : ''); $('head').className = G.tier > 1 ? 'hard' : '';
  drawBoard(); paint(); tell(); bedStart(); sync();
  JU.play('paper', { g: .3 }); JU.feel('page');
  if (!JU.fast) $('mv').querySelectorAll('.tl').forEach((e, i) => JU.enter(e.firstChild, { y: -14, ms: 220, delay: i * 16, s: .9 }));
}
const again = () => { if (!G.L || G.demo) return; if (!G.hist.length && !G.won) return; settle(true); if (G.dried) return dry(); G.hist.push(G.S); reset(); JU.play('paper', { g: .3 }); JU.feel('page'); tell('처음 놓인 대로 돌렸다. 되돌리기를 누르면 방금 그 자리로 간다.'); };
function reset() { G.S = HW.start(G.L); G.R = HW.read(G.L, G.S.t); G.won = false; paint(); }
function undo() {
  if (G.demo) return stopDemo(); if (!G.L || G.won || !$('ov').hidden) return;
  if (!G.hist.length) { JU.play('thud', { g: .1 }); JU.feel('tick'); return; }
  settle(true); if (G.dried) return dry(); G.S = G.hist.pop(); G.R = HW.read(G.L, G.S.t); paint(); tell(); JU.play('whoosh', { g: .1, dur: .12, up: true }); JU.feel('back');
}

// ---------- 그리기 ----------
const setAt = (el, c) => { el.style.setProperty('--x', c % G.L.W); el.style.setProperty('--y', Math.floor(c / G.L.W)); };
const node = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
function drawBoard() {
  const L = G.L, mv = $('mv'); $('bg').innerHTML = BOARD(L); mv.innerHTML = ''; G.dm = new Map(); $('board').style.setProperty('--w', L.W); $('board').style.setProperty('--h', L.H);
  const pots = new Set(), lab = (c, h, cls) => { const e = node('lab ' + cls, h ? rb(h, tabKo(h)) : ''); setAt(e, c); return mv.appendChild(e); };
  L.tubes.forEach(T => {
    if (T.pot >= 0 && !pots.has(T.pot)) { pots.add(T.pot); lab(T.pot, T.src || '中焦', T.look ? 'lsrc ' + T.look : 'lpot'); }      // 두 관이 한 솥에서 나오기도 한다
    if (T.end >= 0) lab(T.end, T.organ, T.organ === '心' ? 'lheart' : T.organ === '膀胱' ? 'lsac' : 'lorg' + (Array.from(T.organ).length > 1 ? ' two' : ''));
    T.marks.forEach(m => lab(T.cells[m.i], m.han, 'lmk'));
  });
  if (L.sea >= 0) lab(L.sea, '氣海', 'lsea');
  const gates = L.gates.map(g => lab(g.c, g.han, 'lgate g-' + (g.look || 'stone'))), homes = L.homes.map(h => lab(h.c, h.han, 'lhome'));
  G.els = { g: gates, h: homes, p: L.p0.map(() => mv.appendChild(node('pd', PUD()))), o: L.o0.map(() => mv.appendChild(node('ct', CLOT()))), t: L.w.map((w, i) => mv.appendChild(node('tl' + (L.fix[i] ? ' fix' : '') + (L.dn[i] ? ' dn' : '') + (i === L.selfI ? ' self' : '') + (L.run && !L.fix[i] && L.run.indexOf(w) >= 0 ? ' run' : ''), `<div class="bk">${cell(w, HW.RD[w])}</div>`))) };
  G.els.t.forEach((e, i) => { e.dataset.i = i; }); G.els.me = mv.appendChild(node('me', `<div class="in">${CLOUD()}</div>`));
  fit();
}
// 판의 칸 크기: 남은 자리에 꼭 맞춘다(많아야 설계 크기로 92). 세로로 긴 화면에서는 창 높이의 절반 남짓까지
function fit() {
  if (!G.L) return; const st = $('stage'), cs = getComputedStyle(st), tall = getComputedStyle($('side')).display === 'contents', w = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = (tall ? innerHeight * (innerHeight < 620 ? .5 : .54) : st.clientHeight) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  G.c = Math.max(24, Math.floor(Math.min(w / G.L.W, h / G.L.H, 92 * JU.unit()))); $('board').style.setProperty('--c', G.c + 'px'); $('scrGame').classList.remove('tight'); snug();
}
// 세워 든 휴대폰: 판이 높거나 글이 길어 되돌리기가 화면 밑으로 밀리면, 글과 방향 단추를 조이고 그래도 모자라면 판을 줄인다. 푸는 동안에는 줄이기만 한다
function snug() {
  if (!G.L || $('scrGame').hidden || getComputedStyle($('side')).display !== 'contents') return;
  const low = () => $('btns').querySelector('[data-act="undo"]').getBoundingClientRect().bottom + scrollY + 3 - innerHeight; if (low() <= 0) return;
  $('scrGame').classList.add('tight'); const over = low(); if (over > 0) { G.c = Math.max(Math.min(26, G.c), G.c - Math.ceil(over / G.L.H)); $('board').style.setProperty('--c', G.c + 'px'); }
}
const dkey = (k, i) => k + ':' + i;
// 활자 그림. 내가 글자인 판에서 내 글자는 구름이다
const tile = i => i === G.L.selfI ? G.els.me : G.els.t[i];
// 내가 글자인 판: 내가 서면 문장이 서는 빈자리에 내 그림자가 어린다(나머지 글자가 다 갖춰진 줄만)
function spots() {
  const L = G.L, S = G.S, mv = $('mv'), had = new Map(); mv.querySelectorAll('.spot').forEach(e => had.set(+e.dataset.c, e));
  const used = new Set(S.o.concat(S.p)); S.t.forEach((c, i) => { if (i !== L.selfI) used.add(c < 0 ? -1 - c : c); }); const t = S.t.slice();
  if (!S.gone && G.R.E['我氣']) for (let c = 0; c < L.W * L.H; c++) {
    if (c === S.me || used.has(c) || L.wall[c] || L.solid[c] || L.tube[c] >= 0 || L.gate[c] >= 0 || c === L.sea) continue;
    t[L.selfI] = c; if (!HW.read(L, t).on.some(q => q.ids.indexOf(L.selfI) >= 0)) continue;
    if (had.has(c)) { had.delete(c); continue; } const e = node('spot', CLOUD()); e.dataset.c = c; setAt(e, c); mv.insertBefore(e, mv.firstChild);
  }
  had.forEach(e => e.remove());
}
function dropAt(k, i, from) { const T = G.L.tubes[k], e = node('dp', DROP(T.k)); if (from !== undefined && from >= 0) setAt(e, from); else setAt(e, T.cells[i]); $('mv').insertBefore(e, G.els.me); G.dm.set(dkey(k, i), e); if (from >= 0) { e.classList.add('born'); void e.offsetWidth; e.classList.remove('born'); setAt(e, T.cells[i]); } return e; }
// 방울 그림을 상태에 맞춘다(되돌리기 · 처음부터)
function syncDrops() { G.L.tubes.forEach((T, k) => T.cells.forEach((c, i) => { const e = G.dm.get(dkey(k, i)); if (G.S.d[k][i]) { if (!e) dropAt(k, i); else setAt(e, c); } else if (e) { e.remove(); G.dm.delete(dkey(k, i)); } })); }
// 묽은 활자가 far 칸을 흘러가는 데 걸리는 시간(초)
const runSec = far => Math.min(.1 + far * .045, .36);
// 상태를 통째로 그린다. r 은 방금 한 걸음(없으면 자리만 맞춘다)
function paint(r) {
  const L = G.L, S = G.S, E = G.R.E, els = G.els;
  const ran = new Map(r && r.ev.run || []);              // 흘러간 활자는 간 만큼 길게 미끄러진다
  els.t.forEach((e, i) => { const c = S.t[i]; e.style.transitionDuration = ran.has(i) && !JU.fast ? runSec(ran.get(i)) + 's' : ''; setAt(e, c < 0 ? -1 - c : c); e.classList.toggle('mold', c < 0); }); els.o.forEach((e, i) => setAt(e, S.o[i]));
  const wet = new Set(S.p); els.p.forEach((e, i) => { setAt(e, L.p0[i]); e.classList.toggle('dry', !wet.has(L.p0[i])); });
  if (r) flowDrops(r.ev); else syncDrops();
  // 문장: 빛나는 활자, 병이 된 활자
  const on = new Set(), bad = new Set(), dark = new Set(); G.R.on.forEach(q => q.ids.forEach(i => (ill(q.s) ? dark : on).add(i))); G.R.bad.forEach(q => q.ids.forEach(i => bad.add(i)));
  els.t.forEach((e, i) => { e.classList.toggle('on', on.has(i)); e.classList.toggle('ill', dark.has(i) && !on.has(i)); e.classList.toggle('no', bad.has(i) && !on.has(i) && !dark.has(i)); });
  if (L.selfI >= 0) { els.me.classList.toggle('lit', on.has(L.selfI)); els.me.classList.toggle('no', bad.has(L.selfI) && !on.has(L.selfI)); spots(); }
  // 나
  const me = els.me, tq = L.tube[S.me], k = tq >= 0 ? Math.floor(tq / 100) : -1; setAt(me, S.me);
  me.classList.toggle('strong', !!E['養']); me.classList.toggle('ride', k >= 0); me.classList.toggle('sleep', !E['我氣']); me.classList.toggle('gone', !!S.gone); me.classList.toggle('up', !!E['浮']); me.classList.toggle('down', !!E['沈']); $('mv').classList.toggle('isblood', !!E['我血']);
  // 관: 흐르나 · 붙들렸나 · 솥이 끓나 · 밸브와 이음새가 열렸나
  L.tubes.forEach((T, q) => {
    const run = HW.lit(E, T.F.flow), hold = HW.lit(E, T.F.hold), boil = HW.lit(E, T.F.make), open = HW.lit(E, T.F.turn);
    $('bg').querySelectorAll(`[data-t="${q}"]`).forEach(e => { if (e.classList.contains('tube')) e.classList.toggle('run', run); if (e.classList.contains('tear')) e.classList.toggle('held', hold); if (e.classList.contains('pot')) e.classList.toggle('boil', boil); if (e.classList.contains('valve')) e.classList.toggle('open', !!E[T.lock[e.dataset.v]]); });
    const j = $('bg').querySelector(`[data-j="${q}"]`); if (j) j.classList.toggle('open', open);
  });
  // 문과 방
  L.gates.forEach((g, i) => { const open = !HW.shut(L, E, g.c); $('bg').querySelector(`[data-g="${i}"]`).classList.toggle('open', open); els.g[i].classList.toggle('open', open); });
  L.homes.forEach((h, i) => { const j = S.t.indexOf(h.c), ok = j >= 0 && L.w[j] === h.w; $('bg').querySelector(`[data-h="${i}"]`).classList.toggle('in', ok); els.h[i].classList.toggle('in', ok); });
  paintGoal(); paintLines();
}
function paintGoal() {
  const L = G.L, S = G.S, out = [];
  // 두 관이 한 장부에 닿으면 이름은 한 번만 적고 방울 자리를 관마다 제 빛깔로 나란히 둔다
  const at = new Map(), pips = (T, k) => `<span class="${T.k === '血' ? 'gA' : T.k === '津' || T.k === '精' ? 'gJ' : 'g' + tcls(T.k).slice(1)}"><span class="pips">${Array.from({ length: T.need }, (_, i) => `<i class="${i < S.got[k] ? 'on' : ''}"></i>`).join('')}</span></span>`;
  L.tubes.forEach((T, k) => { if (!T.need) return; if (T.end >= 0 && at.has(T.end)) { out[at.get(T.end)].push(pips(T, k)); return; } if (T.end >= 0) at.set(T.end, out.length); out.push([`<span class="gl">${rb(T.organ, tabKo(T.organ))}`, pips(T, k)]); });
  out.forEach((a, i) => { out[i] = a.join('') + '</span>'; });
  L.homes.forEach(h => { const j = S.t.indexOf(h.c); out.push(`<span class="gl gH">${rb(h.han, tabKo(h.han))}<span class="pips"><i class="${j >= 0 && L.w[j] === h.w ? 'on' : ''}"></i></span></span>`); });
  if (L.sea >= 0) out.push(`<span class="gl gS">${rb('氣海', '기해')}<span class="pips"><i class="${S.me === L.sea ? 'on' : ''}"></i></span></span>`);
  // 보통부터: 끝에 서 있어야 할 문장이 몇이나 섰나 · 남은 먹
  if (G.tier > 1) { if (L.must.length) { const up = new Set(G.R.on.map(r => r.s)); out.push(`<span class="gl gM"><small>문장</small><span class="pips">${L.must.map(s => s).sort((a, b) => up.has(b) - up.has(a)).map(s => `<i class="${up.has(s) ? 'on' : ''}"></i>`).join('')}</span></span>`); } const n = HW.TIERS[G.tier].ink; out.push(`<span class="gl gI"><small>먹</small><span class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < G.ink ? 'on' : ''}"></i>`).join('')}</span></span>`); }
  $('goal').innerHTML = out.join(''); if (G.tier > 1 && G.ink < G.inkWas) { const e = $('goal').querySelector('.gI'); if (e) JU.shake(e, { power: 4, ms: 260 }); } G.inkWas = G.ink;
}
function paintLines() {
  const seen = new Set(), ls = G.R.on.filter(r => !seen.has(r.s) && seen.add(r.s)); ls.sort((a, b) => (/爲我$/.test(a.s) ? 1 : 0) - (/爲我$/.test(b.s) ? 1 : 0) || (G.given.has(a.s) ? 1 : 0) - (G.given.has(b.s) ? 1 : 0));
  $('lines').innerHTML = ls.map(r => `<div class="li${ill(r.s) ? ' ill' : ''}" data-s="${r.s}">${sen(r.s)}<span><b>${annot(HW.INFO[r.s][1])}</b><small>${annot(HW.INFO[r.s][2])}</small></span></div>`).join('') || '<p class="none">빛나는 문장이 없다</p>';
  if (!G.i && !db.done[G.L.id]) $('lines').insertAdjacentHTML('beforeend', '<p id="coach"><b>빛나는 문장</b>이 여기에 모인다.<span class="keyonly">걷기는 화살표, 되돌리기는 <b>Z</b>. 활자에 부딪히면 민다.</span><span class="padonly">걷기는 방향 단추, 되돌리기는 <b>B</b>. 활자에 부딪히면 민다.</span><span class="touch">방향 단추를 누르거나 판을 쓸어 걷는다. 활자에 부딪히면 민다.</span></p>');
}
// 말: 비우면 이 판의 문제로 돌아간다
function tell(html, cls) { const e = $('say'); e.className = cls || ''; e.innerHTML = html ? (/</.test(html) ? html : annot(html)) : G.L.tier ? sayOf(G.L) : annot(G.L.say); snug(); }
// 이 판의 문제. 보통부터는 「무엇이 비어 있다」는 말을 빼고(비어 있는 글자가 더 많다), 보통은 맞출 문장의 뜻을, 어려움은 몇 개인지만 알려 준다
const wq = s => `<span class="wq">「${plain(HW.INFO[s][1])}」</span>`;
function sayOf(L) {
  const story = L.say.split(/(?<=[.?])\s+/).filter(s => !/비어|빠져|글자|활자|남의 |한 칸|두 줄|줄마다|쪽은|제자리|제 치법|글자/.test(s)).join(' ');
  return `${annot(story)}${story ? ' ' : ''}${L.tier === 2 ? '맞출 문장: ' + L.ask.map(wq).join(' ') : `맞출 문장은 ${['', '하나', '둘', '셋', '넷'][L.ask.length]}.`}`;
}

// 방울을 일어난 차례대로 옮긴다
function flowDrops(ev) {
  const L = G.L; let n = 0;
  ev.log.forEach(g => {
    const [what, k, i, k2, i2] = g, e = G.dm.get(dkey(k, i)), T = L.tubes[k];
    if (what === 'made') { dropAt(k, 0, T.pot); return; }
    if (!e) return; G.dm.delete(dkey(k, i));
    if (what === 'flow') { setAt(e, T.cells[i2]); G.dm.set(dkey(k2, i2), e); }
    else if (what === 'into') { setAt(e, L.tubes[k2].cells[i2]); G.dm.set(dkey(k2, i2), e); setTimeout(() => { if (e.isConnected) e.innerHTML = DROP(L.tubes[k2].k); const m = JU.mid(e); JU.burst(m.x, m.y, { n: 8, colors: k2 === 0 && L.tubes[k2].k === '津' ? WATER : BLOOD, speed: 90, life: 380, size: 2.6 }); }, JU.fast ? 0 : 70); }
    else if (what === 'got') { setAt(e, T.end); e.classList.add('in'); setTimeout(() => e.remove(), JU.fast ? 0 : 260); const h = $('bg').querySelector(`.org:not(.src)[data-t="${k}"] .in`); JU.punch(h, { s: 1.22, ms: 260 }); n++; }
    else if (what === 'leak') { const r = tearSide(L, T, i); e.classList.add('out', 'o' + r); setTimeout(() => e.remove(), JU.fast ? 0 : 620); }
  });
  // 어긋나면 상태가 맞다
  L.tubes.forEach((T, k) => T.cells.forEach((c, i) => { if (!!G.S.d[k][i] !== G.dm.has(dkey(k, i))) syncDrops(); }));
  return n;
}

// 문장이 켜질 때: 글자 수만큼 짚고 마지막에 크게
const litFeel = n => { for (let i = 0; i < n; i++) JU.feel('tap', { at: i * .085, k: 1 + i * .25 }); JU.feel('gulp', { at: n * .085 }); };

// ---------- 이 놀이에만 있는 소리(모두 합성. 물소리는 kit/water.js) ----------
// 글자마다 제 음이 있어서 문장마다 제 가락이 난다. 같은 글자는 늘 같은 음이다
// 처음 열여섯 판의 글자는 손으로 고른 음이고, 그 뒤에 더한 글자는 글자 번호에서 음을 얻는다
const TONE = { 氣: 7, 血: 3, 津: 5, 精: 8, 汗: 9, 能: 5, 不: 1, 生: 9, 行: 6, 攝: 4, 養: 8, 載: 10, 爲: 5, 我: 10, 之: 6, 帥: 10, 母: 8, 宅: 7, 主: 2, 則: 5, 滯: 2, 瘀: 0, 水: 5, 停: 2, 阻: 0, 可: 6, 化: 8, 同: 7, 源: 10, 乙: 7, 癸: 4, 肝: 6, 腎: 3, 隨: 4, 脫: 0, 輸: 3 };
const tone = c => TONE[c] === undefined ? c.codePointAt(0) % 11 : TONE[c];
Object.assign(JU.SFX, {
  // 숨결: 氣가 관 속을 지나간다
  air(A, t, o = {}) { const f = o.f || 760, g = o.g || .12; JU.nz(A, t, { type: 'bandpass', f, f2: f * 1.5, dur: o.dur || .17, g, q: 1.3, a: .05 }); JU.osc(A, t + .02, { f: f * .5, f2: f * .62, glide: .12, dur: .14, g: g * .35, a: .04 }); },
  // 빗장이 풀린다: 나무가 밀리고 쇠가 딸깍
  unlock(A, t, o = {}) { const g = o.g || .3; JU.nz(A, t, { type: 'bandpass', f: 900, f2: 1700, dur: .1, g: g * .5, q: .9, a: .01 }); JU.osc(A, t + .1, { f: 392, dur: .09, g, a: .001 }); JU.osc(A, t + .1, { f: 784, dur: .05, g: g * .5, a: .001 }); JU.nz(A, t + .1, { f: 2600, dur: .012, g: g * .7, q: 1 }); },
  // 얼음이 녹는다: 잔금이 가고 맑게 흘러내린다
  melt(A, t, o = {}) { const g = o.g || .26; JU.nz(A, t, { type: 'highpass', f: 3200, dur: .03, g: g * .9, q: .7 }); for (let i = 0; i < 5; i++) JU.osc(A, t + .05 + i * .055, { f: 1900 - i * 230, dur: .16, g: g * (.5 - i * .06), a: .004 }); },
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
function sing(s, dark) { Array.from(s).forEach((c, i) => { const at = i * (dark ? .12 : .085); JU.play('pluck', { f: JU.note(tone(c), dark), g: dark ? .2 : .22, dur: .6, at }); JU.play('type', { f: 480 + (tone(c) || 5) * 32, g: .16, at }); }); }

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
  const old = G.R; if (r.ev.push.length || L.selfI >= 0) G.R = HW.read(L, G.S.t);      // 내가 글자인 판은 걸음마다 다시 읽는다
  settle(); paint(r); stir(d, r, old); if (G.dried && !G.won) dry(); return true;
}
// 방금 선 헛문장: 한 걸음 더 가서도 서 있거나, 보고 나서 되돌렸으면 틀린 것으로 적는다. 밀고 지나가는 길에 잠깐 선 것은 안 적는다
function settle(force) {
  const p = G.pend; if (!p) return; G.pend = null; if (!force && !G.R.bad.some(r => r.s === p)) return;
  if (G.bad[p] || G.demo) return; G.bad[p] = 1; const has = new Set(G.R.on.map(r => r.s)), want = G.L.ask.find(s => !has.has(s) && !G.asked[s]);
  ST.ask({ wrong: want ? [stKey(want)] : [], miss: true, hint: G.helped, q: G.L.say, a: p });
  if (G.tier < 2 || G.won) return; G.ink--; if (G.ink > 0) { JU.play('drip', { f: 300, g: .3 }); return; }
  G.dried = true;
}
// 먹이 다 말랐다: 활자를 처음 자리로 돌려놓고 먹을 다시 간다. 되돌리기로는 못 돌아간다
function dry() { G.dried = false; G.hist = []; G.bad = {}; G.pend = null; G.ink = HW.TIERS[G.tier].ink; reset(); JU.play('thud', { g: .4 }); JU.feel('fall'); JU.shake($('board'), { power: 6, ms: 260 }); tell('먹이 다 말랐다. 활자가 처음 자리로 돌아갔다.', 'warn'); }
// 눈길: 가는 쪽을 본다
function lookTo(d) { const e = G.els.me; e.classList.toggle('fl', d === 'L'); e.classList.toggle('fr', d === 'R'); e.classList.toggle('fu', d === 'U'); }
function bump(d) {
  const E = G.R.E, L = G.L, to = HW.next(L, G.S.me, d), up = E['浮'] && d === 'D', down = E['沈'] && d === 'U', g = to >= 0 && HW.shut(L, E, to) ? L.gates[L.gate[to]] : null; let feel = 'bump';
  if (!E['我氣'] && !E['我血']) tell('내가 누구인지 적힌 문장이 없다. 되돌린다.', 'warn');
  else if (G.S.gone) tell('이미 빠져나갔다. 되돌린다.', 'warn');
  else if (up || down) {                                  // 氣가 치밀었거나 꺼졌다: 그 문장을 보여 준다
    const r = G.R.on.find(q => HW.SENT[q.s].f.indexOf(up ? '浮' : '沈') >= 0); tell(`${r ? `<b class="ls ill">${sen(r.s)}</b> ` : ''}${annot(up ? '氣가 위로만 치민다. 아래로는 못 간다.' : '氣가 밑으로 꺼졌다. 위로는 못 간다.')}`, 'warn'); feel = up ? 'lift' : 'sink';
    JU.play('whoosh', { g: .1, dur: .14, up });
  } else if (g) { tell(`<b class="ls no">${rb(g.han, tabKo(g.han))}</b> ${annot(g.say || '이 문은 맞는 문장이 서야 열린다.')}`, 'warn'); JU.shake(G.els.g[L.gate[to]], { power: 3, ms: 180 }); feel = 'deny'; }
  const k = 7 * JU.unit(), e = G.els.me.firstChild; if (e.animate && !JU.fast) e.animate([{ transform: 'none' }, { transform: `translate(${HW.DX[d] * k}px,${HW.DY[d] * k}px)`, offset: .4 }, { transform: 'none' }], { duration: 110 });
  JU.play('thud', { g: .09 }); JU.feel(feel, { on: G.els.me });
}
function stir(d, r, old) {
  const L = G.L, ev = r.ev, S = G.S, on = G.els.me; let said = false;      // on: 내가 선 쪽 손에 온다
  // 걸음과 밀기
  if (ev.push.length || ev.clot.length) {
    if (ev.clot.length) { JU.play('slide', { g: .3 }); JU.feel('heavy', { on }); } if (ev.push.length) { JU.play('type', { f: 480 + (tone(L.w[ev.push[0]]) || 5) * 32, g: .34 }); if (!ev.clot.length) JU.feel(ev.run ? 'run' : 'push', { on }); }
    ev.push.forEach(i => JU.squash(G.els.t[i].firstChild, { k: .07, ms: 150 }));
  } else if (!ev.ride) JU.play('fluff', { g: .08 });
  // 묽은 활자(津)가 흘러간다: 물결 소리가 멀어지다가 막힌 데서 톡 닿는다. 멀리 갈수록 늦게 닿는다
  if (ev.run) { const far = Math.max.apply(null, ev.run.map(q => q[1])), at = JU.fast ? .03 : runSec(far); JU.play('whoosh', { g: .06 + Math.min(far, 6) * .01, dur: at + .05, at: .02 }); JU.play('drip', { f: 720 - Math.min(far, 6) * 30, g: .17, at }); JU.play('type', { f: 480 + (tone(L.w[ev.run[0][0]]) || 5) * 32, g: .2, at }); }
  // 미끄러짐(慓疾滑利): 한 걸음에 막히는 데까지 간다. 멀리 갈수록 바람 소리가 길다
  if (ev.slide) { JU.play('whoosh', { g: .09 + Math.min(ev.slide, 6) * .012, dur: .1 + Math.min(ev.slide, 6) * .03, up: true, at: .03 }); JU.feel('glide', { on }); G.els.me.style.transitionDuration = JU.fast ? '' : Math.min(.1 + ev.slide * .035, .3) + 's'; } else G.els.me.style.transitionDuration = '';
  JU.squash(G.els.me.firstChild, { k: .1, ms: 150 });
  // 피와 물과 숨: 관의 갈래마다 소리와 떨림이 다르다(피는 맥이 뛰고, 물은 방울지고, 氣는 숨결처럼 스친다)
  if (ev.flow.length || ev.got.length || ev.into.length) {
    const kinds = ev.log.filter(g => g[0] === 'flow' || g[0] === 'got').map(g => L.tubes[g[1]].k), wet = k => k === '津' || k === '水', airy = k => !KO[k] && !wet(k), blood = kinds.some(k => !wet(k) && !airy(k)), air = !blood && kinds.some(airy);
    if (ev.got.length && airy(L.tubes[ev.got[0][0]].k)) { const k = ev.got[0][0]; JU.play('air', { f: 520, g: .2, dur: .3 }); JU.play('chime', { f: JU.note(5 + (S.got[k] - 1) * 2), g: .14, dur: .8, at: .08 }); JU.feel('inhale'); }
    else if (ev.got.length) { const k = ev.got[0][0]; JU.play(L.tubes[k].k === '血' ? 'gulp' : 'drip', { i: S.got[k] - 1, g: .5 }); JU.feel('gulp'); }
    else if (air) { JU.play('air', { f: 640 + (S.n % 3) * 120, g: .1 }); JU.feel('breath', { on }); }
    else if (blood) { JU.play('beat', { depth: .55, g: .3 }); JU.play('beat', { depth: .85, g: .16, at: .1 }); JU.feel('pulse', { on }); } else { JU.play('drip', { f: 520 + (S.n % 3) * 90, g: .14 }); JU.feel('ripple', { on }); }
  } else if (!ev.push.length && !ev.clot.length) JU.feel('step', { on });
  if (ev.into.length) { JU.play('drip', { f: 700, g: .2 }); JU.play('chime', { f: JU.note(8), g: .1, dur: .5, at: .06 }); }
  if (ev.made.length) { if (KO[L.tubes[ev.made[0][0]].k] || L.tubes[ev.made[0][0]].k === '水') JU.play('gurgle', { g: .1, seed: 3 + S.n % 5 }); else JU.play('air', { f: 420, g: .08, dur: .22 }); if (!ev.flow.length) JU.feel('boil', { on }); }
  if (ev.dry.length) { JU.play('drip', { f: 760, g: .2 }); JU.feel('ripple'); }
  if (ev.leak.length) { JU.play('drip', { f: 330, g: .26, at: .06 }); JU.play('drip', { f: 240, g: .16, at: .2 }); JU.feel('leak', { on }); }
  // 내가 올라탔나
  const was = L.tube[G.hist[G.hist.length - 1].me], now = L.tube[S.me]; if (now >= 0 && was < 0 && !S.gone) { JU.play('drip', { f: 430, g: .24 }); JU.feel('hop', { on }); }
  // 문장이 켜지고 꺼진다. 그에 따라 문과 밸브가 열리고 닫힌다
  if (ev.push.length || L.selfI >= 0) { said = lines(old); doors(old.E, G.R.E); }
  if (ev.cast) ev.cast.forEach((i, n) => { JU.slam(G.els.t[i].firstChild, { from: 1.7, rot0: -8, rot: 0, ms: 240 }); if (!n) { JU.play('stamp', { g: .7 }); JU.feel('stamp', { on: G.els.t[i] }); } });
  if (S.gone) { const s = S.gone === '津' ? '氣隨津脫' : '氣隨血脫'; tell(`<b class="ls">${sen(s)}</b> ${annot(HW.INFO[s][1] + '. 되돌린다.')}`, 'warn'); JU.play('gulp', { g: .3 }); JU.play('run', { notes: [4, 2, 0], dark: true, inst: 'pluck', gap: .13, g: .2 }); JU.feel('fall', { on }); flash(); said = true; }
  if (!said && $('say').className && !ev.win) tell();
  if (ev.win) win();
}
// 문 · 밸브 · 치밂과 꺼짐이 바뀐 것을 소리와 손에 알린다(한 걸음에 하나씩만: 문이 먼저)
function doors(E0, E1) {
  const L = G.L; let done = false;
  L.gates.forEach((g, i) => {
    const was = !HW.shut(L, E0, g.c), now = !HW.shut(L, E1, g.c); if (was === now) return; const el = G.els.g[i], m = JU.mid(el);
    if (now) { JU.punch(el, { s: 1.3, ms: 300 }); JU.burst(m.x, m.y, { n: 12, colors: g.look === 'ice' ? WATER : GOLD, speed: 170, life: 480, size: 2.8 }); if (!done) { JU.play(g.look === 'ice' ? 'melt' : 'unlock', { g: .3, at: .25 }); JU.feel(g.look === 'ice' ? 'thaw' : 'unbar', { at: .25 }); } }
    else if (!done) { JU.play('thud', { g: .3, at: .05 }); JU.feel('bump', { at: .05 }); }      // 문이 다시 닫혔다: 막힌 것이다(함께 쓰는 「안 되는 일」은 이 게임의 맥박 쿵 콩과 손에 닮았다)
    done = true;
  });
  L.tubes.forEach(T => Object.keys(T.lock).forEach(i => { const f = T.lock[i]; if (!!E0[f] === !!E1[f] || done) return; done = true; if (E1[f]) { JU.play('unlock', { g: .24, at: .25 }); JU.feel('unbar', { at: .25 }); } else { JU.play('thud', { g: .2, at: .05 }); } }));
  for (const f of ['浮', '沈']) if (E0[f] && !E1[f] && !done) { done = true; JU.play('whoosh', { g: .14, dur: .2, up: f === '沈', at: .25 }); JU.feel(f === '浮' ? 'sink' : 'lift', { at: .25, on: G.els.me }); }
}
function flash() { const b = document.querySelector('#btns [data-act="undo"]'); if (b) JU.punch(b, { s: 1.12, ms: 260 }); }
// 새로 켜진 문장 · 꺼진 문장 · 꼴만 문장인 것
function lines(old) {
  const had = new Set(old.on.map(r => r.s)), has = new Set(G.R.on.map(r => r.s)), fresh = G.R.on.filter(r => !had.has(r.s)), off = old.on.filter(r => !has.has(r.s)), hadBad = new Set(old.bad.map(r => r.s)), bad = G.R.bad.filter(r => !hadBad.has(r.s)); let said = false;
  const mine = r => G.L.selfI >= 0 && r.ids.indexOf(G.L.selfI) >= 0;      // 내가 그 문장의 한 글자다
  fresh.forEach((r, n) => {
    const dark = ill(r.s), els = r.ids.map(tile);
    if (mine(r) && G.relit[r.s]) {                           // 들고 나며 다시 켜는 문장: 자리에 앉는 소리만
      els.forEach((e, i) => JU.punch(e.firstChild, { s: 1.1, ms: 160, delay: i * 30 })); if (!n) { JU.play('pluck', { f: JU.note(tone(G.L.w[G.L.selfI])), g: .16, dur: .5 }); JU.play('chime', { f: JU.note(tone(G.L.w[G.L.selfI]) + 5), g: .07, dur: .5, at: .05 }); JU.feel('seat', { on: G.els.me }); }
      return;
    }
    G.relit[r.s] = 1; db.lit[r.s] = (db.lit[r.s] || 0) + 1;
    els.forEach((e, i) => JU.punch(e.firstChild, { s: 1.18, ms: 240, delay: i * 85 }));
    if (!n) { sing(r.s, dark); if (dark) { JU.play('gong', { f: 98, g: .2, dur: 1.4, at: r.s.length * .12 }); JU.feel('dark'); } else { JU.play('gong', { f: 196, g: .2, dur: 1.8, at: r.s.length * .085 }); litFeel(r.s.length); } }
    if (!dark) { const a = JU.mid(els[0]), b = JU.mid(els[els.length - 1]); JU.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { n: 16, colors: GOLD, speed: 220, life: 520, size: 3 }); }
    const li = $('lines').querySelector(`[data-s="${r.s}"]`); if (li) JU.enter(li, { y: 10, ms: 220 });
    if (!G.given.has(r.s) && !G.asked[r.s] && !dark && !/爲我$/.test(r.s)) { G.asked[r.s] = 1; if (!G.demo) ST.ask({ right: [stKey(r.s)], hint: G.helped, q: G.L.say, a: r.s }); }
    if (!G.demo && !n) { tell(`<b class="ls${dark ? ' ill' : ''}">${sen(r.s)}</b> ${annot(`${HW.INFO[r.s][1]}. ${HW.INFO[r.s][2]}.`)}`, dark ? 'warn' : 'lit'); said = true; }
  });
  if (off.length && !fresh.length) { if (off.every(mine)) JU.play('type', { f: 300, g: .07 }); else { JU.play('type', { f: 300, g: .2 }); JU.play('thud', { g: .12, at: .04 }); JU.feel('dim'); } }      // 내가 자리를 떠서 꺼진 문장은 조용히
  if (bad.length && !fresh.length) {
    const r = bad[0]; r.ids.forEach(i => JU.shake(tile(i).firstChild, { power: 4, ms: 220 })); JU.play('rim', { g: .26 }); JU.play('rim', { g: .2, at: .11 }); JU.feel('odd');
    tell(`<b class="ls no">${sen(r.s)}</b> ${annot(HW.why(r.s))}`, 'warn'); said = true;
    if (!G.bad[r.s] && !G.demo) { if (G.L.nw || G.tier > 1) G.pend = r.s; else { G.bad[r.s] = 1; const want = G.L.ask.find(s => !has.has(s) && !G.asked[s]); ST.ask({ wrong: want ? [stKey(want)] : [], miss: true, hint: G.helped, q: G.L.say, a: r.s }); } }
  }
  save(); return said;
}

// ---------- 훈수 ----------
function hint() {
  if (G.demo) return stopDemo(); if (!live()) return; const L = G.L; G.hint = Math.min(3, G.hint + 1);
  JU.play('bell', { g: .12 }); JU.feel('bell');
  if (G.hint === 1) { ST.hint('첫 훈수'); return tell(!L.tier ? L.h : L.tier === 2 ? `맞출 문장의 첫 글자: ${L.ask.map(s => `<b class="ls">${sen(Array.from(s)[0])}</b>`).join(' ')}` : '맞출 문장: ' + L.ask.map(wq).join(' '), 'tip'); }
  if (G.hint === 2) { G.helped = true; ST.hint('놓을 자리'); ST.show(L.ask.map(stKey)); ghosts(); return tell(`이 판에서 맞출 문장: ${L.ask.map(s => `<b class="ls">${sen(s)}</b>`).join(' ')}`, 'tip'); }
  ov('show', `<h2>풀이를 볼까</h2><p>처음 놓인 자리에서부터 끝까지 걸어 보인다. 보고 나면 처음 자리로 돌아온다. 도중에 아무거나 누르면 멈춘다.</p><div class="row"><button class="big" data-act="demo" data-k="demo">본다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="close" data-k="close">혼자 더 해 본다<kbd class="padonly">B</kbd></button></div>`);
}
// 놓을 자리를 그림자로 보인다: 풀이에서 그 문장이 마지막으로 서 있을 때 그 문장을 이루는 나무 활자들의 자리
function ghosts() {
  clearGhosts(); const L = G.L, P = HW.play(L, L.sol), done = new Set();
  L.ask.forEach(s => {
    let st = null, q = null; for (let n = P.states.length - 1; n >= 0 && !q; n--) { st = P.states[n]; q = HW.read(L, st.t).on.find(r => r.s === s); } if (!q) return;
    q.ids.forEach(i => { if (L.fix[i] || done.has(i)) return; done.add(i); const e = node('gh', cell(L.w[i], HW.RD[L.w[i]])), f = node('gr', ''); [e, f].forEach(x => { setAt(x, st.t[i]); $('mv').appendChild(x); }); G.els.t.forEach((x, j) => { if (L.w[j] === L.w[i] && !L.fix[j]) x.classList.add('want'); }); });
  });
}
function clearGhosts() { $('mv').querySelectorAll('.gh,.gr').forEach(e => e.remove()); $('mv').querySelectorAll('.want').forEach(e => e.classList.remove('want')); }
async function demo() {
  $('ov').hidden = true; G.ovId = ''; clearGhosts(); G.helped = true; ST.hint('풀이'); ST.show(G.L.ask.map(stKey));
  const keep = { S: G.S, hist: G.hist.slice() }, my = G.demo = { on: true, keep }; reset(); G.hist = []; tell('풀이를 보여 준다. 아무거나 누르면 멈춘다.', 'tip'); sync();
  await JU.wait(500);
  for (const d of G.L.sol) { if (!my.on) return; const s0 = G.S, r = HW.step(G.L, s0, d, G.R.E), old = G.R; G.S = r.S; if (r.ev.push.length || G.L.selfI >= 0) G.R = HW.read(G.L, G.S.t); lookTo(d); paint(r); const w = r.ev.win; r.ev.win = false; G.hist = [s0]; stir(d, r, old); if (w) break; await JU.wait(r.ev.push.length ? 300 : 210); }
  await JU.wait(1100); if (my.on) stopDemo(true);
}
function stopDemo(done) {
  const m = G.demo; if (!m) return; m.on = false; G.demo = null;
  if (done) { G.hist = []; reset(); tell('이제 직접 밀어 본다.', 'tip'); } else { G.S = m.keep.S; G.hist = m.keep.hist; G.R = HW.read(G.L, G.S.t); paint(); tell(); }
  sync();
}

// ---------- 풀었다 ----------
const slip = (L, pale, extra) => `<div class="slip${pale ? ' pale' : ''}${Array.from(L.tab).length > 5 ? ' lg' : ''}"><span class="ln">${Array.from(L.tab).map(vc).join('')}</span>${extra || ''}</div>`;
async function win() {
  const L = G.L, S = G.S, steps = S.n, d = db.done[L.id], pale = G.helped; G.won = true; G.busy = true; G.pend = null; clearGhosts(); bedStop();
  const first = !d; db.done[L.id] = { n: d ? Math.min(d.n, steps) : steps, pale: d ? d.pale && pale : pale, runs: (d ? d.runs : 0) + 1, t: Math.max(d && d.t || 1, pale ? 1 : G.tier) }; const moved = adapt(pale); save(); G.fresh = L.id;
  const seg = ST.peek(); if (seg) Object.assign(seg, { outcome: 'clear', finish: Date.now(), points: steps });      // 이 창에서 한 글자를 떠올린 것까지 같은 판에 적힌다
  JU.play('gong', { f: 147, g: .4, dur: 2.6, at: .12 }); JU.play('run', { notes: [5, 7, 9, 10, 12], inst: 'chime', gap: .1, g: .16, at: .2 }); JU.feel('gong', { at: .12 });
  $('mv').querySelectorAll('.tl.on').forEach((e, i) => JU.punch(e.firstChild, { s: 1.14, ms: 300, delay: i * 30 }));
  const b = JU.mid($('board')); JU.burst(b.x, b.y, { n: 40, colors: GOLD, speed: 420, life: 900, size: 3.4 });
  tell('풀었다. 책장에 한 줄을 찍는다.', 'lit');
  await JU.wait(1150); G.busy = false; if (G.L !== L || !G.won) return;
  if (OPT.press) { const ls = pressList(L); if (ls.length) { await new Promise(done => pressOpen({ list: ls, mode: 'win', done })); if (G.L !== L || !G.won) return; } }
  const best = L.sol.length; G.quiz = pickQuiz(G.i);
  ov('win', `<div class="wn">${slip(L, pale)}<div class="tx"><h2>${first ? '한 줄 찍었다' : '다시 찍었다'} <small>${noOf(G.i)}. ${esc(L.name)}</small></h2>
    ${L.ask.concat(HW.SENT[L.tab] && L.ask.indexOf(L.tab) < 0 ? [L.tab] : []).map(s => `<p class="mn">${sen(s)}<span>${annot(HW.INFO[s][1] + '.')}</span></p>`).join('')}
    <div class="cq">${classic(L.cl)}</div><p class="fine">${L.tier && !L.best ? `${tierKo(L.tier)} · ${steps}걸음에 풀었다.${steps > best ? ` ${best}걸음에 푸는 길이 있다.` : ''}` : steps === best ? `${steps}걸음. 이보다 짧은 길은 없다.` : `${steps}걸음에 풀었다. 가장 짧은 길은 ${best}걸음.`}${moved ? ' ' + moved : ''}${pale ? ' 도움을 받아서 먹이 옅다.' : ''}</p></div></div>
    <div id="quiz"></div>
    <div class="row end">${G.i + 1 < LV.length ? `<button class="big" data-act="next" data-k="next">다음 판<small>${pgOf(G.i + 1) === pgOf(G.i) ? `${noOf(G.i + 1)}. ${esc(LV[G.i + 1].name)}` : lvTag(G.i + 1)}</small></button>` : ''}<button class="big ghost" data-act="home" data-k="home">책장 보기<kbd class="padonly">Y</kbd></button><button class="pill" data-act="redo" data-k="redo">한 번 더<kbd class="padonly">X</kbd></button></div>`, paintQuiz);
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

// ---------- 통째로 찍기: 뜻만 보고 문장을 처음부터 끝까지 활자로 찍는다 ----------
const REV = 10, KOGAP = d => d <= 1 ? '내일' : `${d}일 뒤`, mine = s => !/爲我$/.test(s), today = () => HW.today(Date.now());
// 푼 뒤에 찍을 문장: 처음 보는 것 · 찍을 날이 된 것 · 아직 덜 익은 것(두 번을 이어 맞히기 전)
const pressList = L => L.ask.filter(mine).filter(s => { const r = db.rv[s]; return !r || r.b < 2 || r.d <= today(); });
// 오늘 다시 찍을 문장: 찍을 날이 된 것(오래된 것부터), 그다음 통째로 찍어 본 적이 없는 것
function dueList() { const t = today(), a = Object.keys(db.rv).filter(s => HW.SENT[s] && db.rv[s].d <= t).sort((x, y) => db.rv[x].d - db.rv[y].d), had = new Set(Object.keys(db.rv)); LV.forEach(L => { if (db.done[L.id]) L.ask.filter(mine).forEach(s => { if (!had.has(s)) { had.add(s); a.push(s); } }); }); return a; }
function pressOpen(o) { G.press = Object.assign({ i: -1, res: [] }, o); pressNext(); }
function pressNext() {
  const p = G.press; p.i++; if (p.i >= p.list.length) return pressEnd();
  const s = p.list[p.i], b = db.rv[s] ? db.rv[s].b : -1, r = n => Math.floor(Math.random() * n);
  Object.assign(p, { s, cs: Array.from(s), at: 0, miss: 0, here: 0, used: {}, tell: -1, over: false, opts: HW.pool(s, b >= 2 || tierNow() === 3 ? 6 : 4, r) });
  ov('press', '<div id="press"></div>', paintPress); pressFocus(0); JU.play('paper', { g: .2, dur: .14 }); JU.feel('page');
}
// 찍기 전의 뜻에는 한자를 안 보인다(답의 글자가 드러난다): 한자말은 독음만 적고 밑줄을 긋는다. 다 찍으면 한자로 보여 준다
const plain = s => esc(s).replace(/[\u3400-\u9fff]+/g, w => `<u class="kt">${Array.from(w).map(c => HW.RD[c] || c).join('')}</u>`);
function paintPress() {
  const p = G.press, el = $('press'); if (!el || !p) return; const info = HW.INFO[p.s], part = HW.PARTS[HW.SENT[p.s].p || (/[津汗水]/.test(p.s) ? 'b' : 'a')];
  el.className = p.over ? (p.miss ? 'no' : 'ok') : '';
  el.innerHTML = `<h2>${p.mode === 'win' ? '통째로 찍기' : '다시 찍기'} <small>${p.i + 1} / ${p.list.length} · ${part.ko}</small></h2><p class="pq"><span>${p.over ? annot(info[1]) : plain(info[1])}</span></p>
    <div class="pl${p.cs.length > 7 ? ' lg' : ''}">${p.cs.map((c, i) => i < p.at || p.over ? `<span class="ty${p.over && !p.miss ? ' hit' : ''}">${cell(c, HW.RD[c])}</span>` : `<span class="slot${i === p.at ? ' now' : ''}"></span>`).join('')}</div>
    ${p.over ? `<p class="pr">${p.miss ? (p.gave ? '한 번 더 읽고 넘어간다.' : `${p.miss}번 틀렸다.`) : '한 번에 찍었다.'} <b>${KOGAP(db.rv[p.s].d - today())}</b> 다시 나온다.</p>` : `<div class="po">${p.opts.map((o, i) => `<button class="ty${p.tell === i ? ' tell' : ''}" data-z="${i}" data-k="z${i}"${p.used[i] ? ' disabled' : ''}>${cell(o, HW.RD[o])}</button>`).join('')}</div>`}
    <div class="row">${p.over ? `<button class="big" data-act="pressnext" data-k="pn">${p.i + 1 < p.list.length ? '다음 문장' : '마친다'}</button>` : `<button class="pill" data-act="pressgive" data-k="pg">모르겠다</button><button class="pill" data-act="close" data-k="ps">${p.mode === 'win' ? '건너뛰기' : '그만하기'}<kbd class="padonly">B</kbd></button>`}</div>`;
}
// 다음에 누를 자리를 짚어 둔다(컨트롤러 · 글쇠)
function pressFocus(from) {
  const p = G.press; if (!p) return; sync(); const all = Array.from($('ovBody').querySelectorAll(p.over ? '[data-k="pn"]' : '[data-z]')).filter(b => !b.disabled), b = all.find(e => +e.dataset.z >= from) || all[all.length - 1]; if (!b) return;
  if (PD.on) PD.set(b, false, true); else if (p.over || document.body.classList.contains('kb')) b.focus({ preventScroll: true });
}
function pressTap(n) {
  const p = G.press; if (!p || p.over || p.used[n] || G.ovId !== 'press') return; const c = p.opts[n];
  if (c !== p.cs[p.at]) {
    p.miss++; p.here++; if (p.here >= 2) p.tell = p.opts.findIndex((o, i) => o === p.cs[p.at] && !p.used[i]);      // 한 자리에서 두 번 틀리면 그 활자를 알려 준다
    paintPress(); pressFocus(n); JU.play('thud', { g: .3 }); JU.feel('wrong'); const e = $('press').querySelector(`[data-z="${n}"]`); if (e) JU.shake(e, { power: 5, ms: 220 }); return;
  }
  p.used[n] = 1; p.at++; p.here = 0; p.tell = -1; JU.play('pluck', { f: JU.note(tone(c)), g: .22, dur: .6 }); JU.play('type', { f: 480 + tone(c) * 32, g: .22 }); JU.feel('tap');
  if (p.at >= p.cs.length) return pressDone(); paintPress(); pressFocus(n);
}
function pressDone(gave) {
  const p = G.press; if (gave) { p.gave = true; p.miss = Math.max(1, p.miss); } else p.gave = false; const clean = !p.miss; p.over = true; db.rv[p.s] = HW.mark(db.rv[p.s], clean, today()); save(); p.res.push([p.s, clean]);
  ST.ask(Object.assign({ q: HW.INFO[p.s][1] + ' (통째로 찍기)', a: gave ? '모르겠다' : p.s }, clean ? { right: [stKey(p.s)] } : { wrong: [stKey(p.s)], shown: [stKey(p.s)] }));
  paintPress(); pressFocus(0); if (!gave) sing(p.s); if (clean) { JU.feel('good'); const m = JU.mid($('press').querySelector('.pl')); JU.burst(m.x, m.y, { n: 18, colors: GOLD, speed: 240, life: 520, size: 3 }); } else if (gave) { JU.play('paper', { g: .2 }); JU.feel('page'); }
}
function pressEnd() {
  const p = G.press; G.press = null; if (p.mode === 'win') { G.ovId = ''; $('ov').hidden = true; return p.done(); }
  if (!p.res.length) { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; return title(); }
  const n = p.res.filter(r => r[1]).length; ST.end('clear', { points: n }); setOpts(); const left = dueList().length;
  ov('sum', `<h2>${n === p.res.length ? '모두 한 번에 찍었다' : `${p.res.length}개 가운데 ${n}개를 한 번에`}</h2><div class="sum">${p.res.map(([s, ok]) => `<p class="mn${ok ? '' : ' no'}">${sen(s)}<span>${ok ? '맞음' : '틀림'} · ${KOGAP(db.rv[s].d - today())}</span></p>`).join('')}</div><div class="row">${left ? `<button class="big" data-act="review" data-k="more">더 찍기<small>${Math.min(REV, left)}개</small></button>` : ''}<button class="big${left ? ' ghost' : ''}" data-act="close" data-k="close">책장 보기<kbd class="padonly">B</kbd></button></div>`);
  JU.play('gong', { f: 147, g: .3, dur: 2 }); JU.feel('print');
}
// 건너뛰면 남은 문장은 안 적힌다. 책장의 「다시 찍기」에 남는다
function pressSkip() { const p = G.press; if (!p) return; p.i = p.list.length; pressEnd(); }
function review() { if (G.S) return; const a = dueList().slice(0, REV); if (!a.length) return; JU.unlock(); ST.begin('hwalja', { mode: '다시 찍기', name: '다시 찍기', n: 1 }); pressOpen({ list: a, mode: 'review' }); }

// ---------- 겹쳐 뜨는 창 ----------
function ov(id, html, more) {
  G.ovId = id; $('ovBody').innerHTML = html; if (more) more(); $('ov').hidden = false; $('ovBody').scrollTop = 0; $('ovBox').className = id;
  JU.enter($('ovBox'), { y: 18, ms: 180, s: .98 }); sync();
  if (!PD.on && id !== 'win') { const f = $('ovBody').querySelector('.big'); if (f && f.focus) f.focus({ preventScroll: true }); }
}
function ovClose() { if ($('ov').hidden || G.ovId === 'win') return; if (G.ovId === 'press') return G.press && G.press.over ? pressNext() : pressSkip(); $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 }); JU.feel('tap'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); sync(); if (!G.S) inSight(); }
function openBook(part) {
  const turn = typeof part === 'string';                  // 문장첩 안에서 다른 부분으로 넘길 때
  if (!turn) { if (G.demo) return stopDemo(); if (!$('ov').hidden) return G.ovId === 'book' ? ovClose() : undefined; } let warn = turn ? G.bookWarn || '' : '';
  if (live()) { if (!G.helped) { G.helped = true; ST.hint('문장첩'); ST.show(G.L.ask.map(stKey)); } warn = '<p class="fine red">문장첩을 폈다. 이 판은 도움을 받은 것으로 적히고, 먹이 옅게 찍힌다.</p>'; }
  G.bookWarn = warn;
  JU.play('paper', { g: turn ? .2 : .3, dur: .16 }); JU.feel('page');
  const q = SP[G.L ? pgOf(G.i) : G.pg], pg = q.n, all = HW.BOOK.filter(b => (b.pg || 0) === pg), of = b => HW.SENT[b.s[0]].p || '';      // 풀고 있는 판의 책장, 처음 화면에서는 펴 놓은 책장
  // 넓힌 책장은 문장이 많아 한 부분씩 편다: 풀고 있는 판의 부분, 처음 화면에서는 다음에 찍을 줄의 부분
  const ps = pg ? q.parts.filter(x => all.some(b => of(b) === x)) : [], nx = q.lv.find(k => !db.done[LV[k].id]), want = turn ? part : G.L ? G.L.id[0] : nx === undefined ? '' : LV[nx].id[0], p = ps.length < 2 ? '' : ps.indexOf(want) >= 0 ? want : ps[0];
  const tabs = p ? `<div class="bkt">${ps.map(x => `<button class="pill${x === p ? ' on' : ''}" data-act="bookpart" data-p="${x}" data-k="bp${x}"${x === p ? ' aria-current="true"' : ''}>${rb(HW.PARTS[x].han, HW.PARTS[x].ko)}</button>`).join('')}</div>` : '';
  const shown = all.filter(b => !p || of(b) === p);          // 문장이 스물둘을 넘는 부분은 묶음이 단을 넘겨 이어진다(cut)
  const html = `<h2>문장첩${SP.length > 1 ? ` <small>${JANG[pg]}</small>` : ''}</h2>${warn}${tabs}<div class="bks${pg ? ' flow' + (shown.reduce((n, b) => n + b.s.length, 0) > 22 ? ' cut' : '') : ''}">${shown.map(b => `<section><h3>${annot(b.t)} <small>${annot(b.c)}</small></h3>${b.s.map(s => `<p class="${ill(s) ? 'ill' : ''}">${sen(s)}<span>${annot(HW.INFO[s][1])}<small>${db.lit[s] ? `${db.lit[s]}번 켰다` : ''}</small></span></p>`).join('')}</section>`).join('')}</div><div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
  if (!turn) return ov('book', html);
  $('ovBody').innerHTML = html; $('ovBody').scrollTop = 0; sync(); const b = $('ovBody').querySelector(`[data-k="bp${p}"]`); if (b) { if (PD.on) PD.set(b, false, true); else b.focus({ preventScroll: true }); }
}
function openHow() {
  if (G.demo) return stopDemo(); if (!$('ov').hidden) return G.ovId === 'how' ? ovClose() : undefined; JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2><ol>
    <li>구름이 나, 곧 ${annot('氣')}다. 한 칸씩 걸으며 <b>나무 활자</b>를 민다. 당기지는 못한다. 쇠로 박힌 활자는 안 밀린다.</li>
    <li>활자가 가로나 세로로 이어져 <b>교재에 있는 문장</b>이 되면 빛난다. 빛나는 동안 몸이 그 문장대로 움직이고, 글자 하나만 빠져도 멈춘다.</li>
    <li>피와 물은 <b>내가 걸을 때만</b> 한 칸씩 간다. 막혀서 못 움직이면 피도 선다. ${sen('氣行則血行')}</li>
    <li>한 글자를 두 문장이 나눠 써도 된다.</li>
    <li>심장이나 방광에 방울을 채우거나 ${rb('氣海', '기해')}에 닿으면 풀린다. 둘 다 있으면 둘 다 한다.</li>
    <li><b>보통</b>과 <b>어려움</b>에는 헷갈리는 활자가 섞여 있다. 틀린 줄을 세운 채 두면 <b>먹</b>이 한 방울 줄고, 다 마르면 처음 자리로 돌아간다. 쉬움에서는 틀려도 잃는 것이 없다.</li>
    <li>풀고 나면 뜻만 보고 문장을 <b>통째로 찍는다</b>. 찍은 문장은 며칠 뒤 책장의 <b>다시 찍기</b>에 나온다.</li>${SP.length > 1 ? `
    <li>둘째 장부터는 ${sen('氣爲我')}가 없어도 구름이 나다. 길을 막은 <b>문</b>에는 병이나 까닭이 적혀 있고, 맞는 문장이 서면 열린다. 관을 가로지른 <b>빗장</b>도 문장이 서야 돌아간다.</li>` : ''}${LV.some(l => l.run) ? `
    <li>물빛이 도는 활자는 <b>묽은 물</b>이다. 한번 밀리면 막힐 때까지 흘러간다. 멈출 데를 보고 민다.</li>` : ''}</ol>
    <p class="fine">난이도 <b>맞춤</b>은 혼자 푼 판이 둘 이어지면 한 단 오르고, 도움을 받거나 풀다 만 판이 둘 이어지면 한 단 내린다. 책장의 줄 번호에 붉은 테가 있으면 보통, 붉은 칸이면 어려움을 혼자 푼 줄이다.</p>
    <p class="fine"><b>훈수</b>는 세 번까지: 실마리, 놓을 자리, 풀이. 둘째부터는 도움을 받은 것으로 적히고 책장에 먹이 옅게 찍힌다. <b>문장첩</b>도 도움이다.</p>
    <p class="fine">글쇠: 화살표나 <b>W A S D</b> 걷기 · <b>Z</b> 되돌리기 · <b>R</b> 처음부터 · <b>H</b> 훈수 · <b>B</b> 문장첩 · <b>Esc</b> 책으로 · <b>M</b> 소리${SP.length > 1 ? ' · 처음 화면에서 <b>[</b> <b>]</b> 책장 넘기기' : ''}. 손가락으로는 판을 쓸거나 갈 쪽을 누른다.</p>
    <p class="fine padonly">컨트롤러: 방향 단추 걷기 · <b>B</b> 되돌리기 · <b>X</b> 처음부터 · <b>ZL</b> 훈수 · <b>+</b> 문장첩 · <b>−</b> 놀이법 · <b>Y</b> 책으로${SP.length > 1 ? ' · <b>L</b> <b>R</b> 책장 넘기기' : ''}.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (G.demo) return stopDemo(); if (!$('ov').hidden || !G.S) return; if (!G.hist.length) return title();
  ov('quit', `<h2>책으로 돌아갈까</h2><p>이 판은 다음에 처음부터 다시 연다.</p><div class="row"><button class="big" data-act="home" data-k="home">돌아간다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="close" data-k="close">계속 민다<kbd class="padonly">B</kbd></button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  pressnext: pressNext, pressgive: () => { if (G.press && !G.press.over) pressDone(true); }, review,
  lv() { db.lvMode = (db.lvMode + 1) % 4; save(); setOpts(); JU.play('type', { g: .3 }); JU.feel('press'); },
  go: () => open(goTo()), how: openHow, book: () => openBook(), bookpart: t => openBook(t.dataset.p), quit: openQuit, close: ovClose, undo, again, hint, demo,
  next: () => { ST.end('clear'); open(G.i + 1); }, redo: () => { ST.end('clear'); open(G.i); }, home: () => { if (G.won) ST.end('clear'); title(); },
  sound(t) { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (t && t.closest('#ov')) t.textContent = db.sound ? '소리 켬' : '소리 끔'; if (db.sound) { JU.unlock(); JU.play('type', { g: .4 }); } if (G.S && !G.won) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button'); if (!t || t.disabled) { if (e.target === $('ov') && G.ovId !== 'press') ovClose(); return; }
  JU.unlock(); if (t.dataset.dir) return;
  if (t.dataset.lv) return open(+t.dataset.lv);
  if (t.dataset.pg) return turn(+t.dataset.pg);
  if (t.dataset.q) return answer(t.dataset.q);
  if (t.dataset.z) return pressTap(+t.dataset.z);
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
  if (!G.S && $('ov').hidden && SP.length > 1 && !e.repeat && (e.key === '[' || e.key === ']' || e.key === 'PageUp' || e.key === 'PageDown')) { e.preventDefault(); return turn(G.pg + (e.key === ']' || e.key === 'PageDown' ? 1 : -1)); }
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
  back: () => !$('ov').hidden ? (G.ovId === 'win' ? null : ovClose) : G.demo ? stopDemo : G.won ? PD.wait : G.S && G.hist.length ? undo : null,      // 더 무를 것이 없으면 나간다
  on: {
    x: () => { if (G.ovId === 'win' && !$('ov').hidden) ACT.redo(); else if (inPlay()) again(); },
    y: () => { if (G.ovId === 'win' && !$('ov').hidden) ACT.home(); else if (inPlay()) openQuit(); }, zl: () => { if (inPlay()) hint(); },
    plus: () => openBook(), minus: openHow, l: () => turn(G.pg - 1), r: () => turn(G.pg + 1),
  },
});

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  G.pg = SP[db.pg] ? db.pg : pgOf(firstOpen());            // 지난번에 펴 둔 책장, 처음이면 안 찍은 줄이 있는 첫 책장
  DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) { const k = LV.findIndex(L => L.id === Q.get('go')); if (k >= 0) open(k); }
}
window.HWALJA = { G, LV, SP, HW, db: () => db, open, act, undo, again, hint, demo, stopDemo, answer, title, OPT, review, dueList, pressTap, sayOf, tierNow, turn, paint, fit, live };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
