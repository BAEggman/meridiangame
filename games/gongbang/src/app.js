/* 운기 공방 — 화면 · 소리 · 조작. 규칙은 core.js(QI · HX · GB), 주문은 levels.js(LV), 본보기는 sols.js(SOL), 그림은 art.js(ART). */
const $ = id => document.getElementById(id), KEY = 'gongbang.v1', MAX = 96;
const { PART, CMD, isArm } = GB, Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
let db = { sound: true, music: true, buzz: true, aBelow: false, how: false, done: {}, plans: {}, year: 0, yearSeen: {}, speed: 1 };
const G = { L: null, parts: [], sel: 0, hold: null, cur: { arm: 0, c: 0 }, sim: null, run: 'edit', snap: null, f: 1, t0: 0, peek: false, wrongs: 0, undo: [], ovId: '', ovDone: null, uid: 0, hover: null, said: null, fx: [], dirty: true, drag: null, tut: false, plan: null, demo: null };
const GBUI = window.GBUI = { G, db: () => db };
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);
const SPEED = [['느리게', 700], ['보통', 400], ['빠르게', 120], ['아주 빠르게', 28]];

// 힌트로 볼 때는 읽을 틈이 있게 더 천천히 돈다: 따라 하기는 TUT, 보여 주기는 SHOW(이름 · 몇 배)
const TUT = [1800, 1100, 450, 28], SHOW = [['느리게', .55], ['보통', 1], ['빠르게', 2.2]], pace = () => SHOW[db.show][1];
const spd = () => JU.fast && (G.demo || G.tut) ? 20 : G.demo ? 1400 / pace() : G.tut ? TUT[db.speed] : SPEED[db.speed][1];

// ---------- 독음 ----------
[...QI.STEM].forEach((h, i) => HN.learn(h, QI.STEMK[i])); [...QI.BR].forEach((h, i) => HN.learn(h, QI.BRK[i])); QI.LIU.forEach(q => { HN.learn(q[0], q[2]); HN.learn(q[1], q[3]); }); QI.ST6.forEach(s => HN.learn(...s));
`五運六氣 오운육기|大運 대운|司天 사천|在泉 재천|太過 태과|不及 불급|平氣 평기|客主加臨 객주가림|客運 객운|主氣 주기|歲氣 세기|歲支 세지|歲會 세회|天符 천부|同天符 동천부|天干 천간|地支 지지|陽干 양간|陰干 음간|合化 합화|相生 상생|太少 태소|年 년|生 생|轉 전|結 결|解 해|對 대|水克火 수극화|火生土 화생토|木土金 목토금|初運 초운|二三四五 이삼사오|被抑 피억|而得助 이득조|相沖 상충|間 간|角徵宮商羽 각치궁상우|八 팔|月 월|日 일|順逆 순역`.split('|').forEach(s => HN.learn(...s.split(' ')));
const H = s => HN.annot(s), nmH = k => HN.rb(QI.name(k).h, QI.name(k).k);

// ---------- 저장 ----------
function load(d) { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰면 기록 없이 논다 */ } if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const plain = ps => ps.map(({ id, ...p }) => p);
function keep() { if (G.L && !G.demo) { db.plans[G.L.id] = plain(G.parts); save(); } }

// ---------- 음악 ----------
const TUNE = [0, 4, 2, 4, 7, 4, 2, 0, 0, 5, 2, 5, 9, 7, 4, 2];
function band(A, t, i) { const quiet = G.run === 'play' ? .35 : 1, m = TUNE[i % 16]; if (i % 2 === 0) JU.osc(A, t, { f: JU.note(m - 2), dur: 1.6, g: .028 * quiet, a: .02, type: 'triangle', lp: 900 }); if (i % 8 === 0) JU.osc(A, t, { f: JU.note([-10, -8, -7, -8][Math.floor(i / 8) % 4]), dur: 3.4, g: .05 * quiet, a: .2, lp: 400, type: 'triangle' }); if (i % 16 === 11) JU.osc(A, t, { f: JU.note(14), dur: 1.2, g: .012 * quiet, a: .005 }); }
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 100); } else JU.bed.stop(); }

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.cfg && PD.note();
}
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · X 돌리기 · 멈추기 · Y 부품 돌리기 · ZL 판 · ZR 할 일 적기 · + 힌트 · L 무르기 · R 한 박` : '터치 · 마우스 · 자판 · 컨트롤러'; }
const doneN = () => LV.filter(L => db.done[L.id]).length, open = L => Q.has('all') || !!db.done[L.id] || L.i < doneN() + 2;      // 막힌 주문은 하나 건너뛸 수 있다
const seals = L => { const d = db.done[L.id], p = PAR[L.id]; return ['cost', 'beat', 'area'].map(k => d && d[k] && d[k] <= p[k]); };
function title() {
  demoOff();
  if (G.L) keep(); G.L = null; G.sim = null; G.run = 'edit'; G.hold = null; G.sel = 0; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  const next = LV.find(L => open(L) && !db.done[L.id]);
  $('shelf').innerHTML = CH.map((c, i) => `<section class="ch c${i}"><h2>${H(c.n)}<small>${H(c.sub)}</small></h2><div class="cards">${LV.filter(L => L.ch === i).map(L => { const on = open(L), d = db.done[L.id]; return `<button class="lv${d ? ' done' : ''}${L === next ? ' next' : ''}" data-act="lv" data-id="${L.id}" data-k="lv${L.id}" ${on ? '' : 'disabled'}><b>${H(L.n)}</b><span class="od">${H(L.short || L.order)}</span><i class="seals">${seals(L).map(x => `<u class="${x ? 'on' : ''}"></u>`).join('')}</i></button>`; }).join('')}</div></section>`).join('')
    + `<section class="ch c5"><h2>해마다 주문<small>끝없이</small></h2><div class="cards"><button class="lv wide${yearOpen() ? '' : ' shut'}" data-act="year" data-k="year" ${yearOpen() ? '' : 'disabled'}><b>해마다 재료만 갈아 끼우기</b><span class="od">${H('歲氣를 보고 그해의 天干과 地支를 고른다')} · ${yearOpen() ? `지은 해 ${db.year}` : '「간지에서 짓기」를 풀면 열린다'}</span></button></div></section>`;
  toggles(); music(); PD.sync();
}
const yearOpen = () => Q.has('all') || !!db.done.d2;

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const okBtn = (t = '알겠습니다') => `<div class="row end"><button class="big" data-act="close" data-k="close">${t}</button></div>`;
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>주문을 읽습니다.</b> 왼쪽에 제단의 꼴과 자리 이름이 있습니다. 물음표에 무엇이 와야 하는지는 스스로 떠올립니다.</li>
<li><b>놓습니다.</b> 오른쪽에서 재료 · 제단 · 틀 · 팔을 골라 판의 칸을 누릅니다. 끌어다 놓아도 됩니다. 재료는 맞는 것만 놓으면 됩니다.</li>
<li><b>적습니다.</b> 팔마다 줄이 하나씩 있고, 한 칸이 한 박입니다. 집기 → 돌기 → 놓기처럼 적습니다.</li>
<li><b>돌립니다.</b> 줄 끝까지 가면 처음부터 되풀이합니다. 그래서 팔이 처음 자리로 돌아와야 합니다. 「되돌림」이 그 뒷부분을 적어 줍니다.</li>
<li><b>부딪치면 멈춥니다.</b> 놓인 구슬 위로 다른 구슬이 지나갈 수 없습니다. 제단에 틀린 구슬을 놓아도 멈춥니다.</li>
<li><b>막히면 「힌트」.</b> 푸는 순서가 단계로 나오고, 다음에 누를 곳이 빛납니다.</li>
<li><b>값 · 박 · 자리</b>가 적을수록 좋은 기계입니다. 본보기만큼 줄일 때마다 도장이 하나 찍힙니다.</li></ol>
<p class="fine">자판: W 집기 · S 놓기 · Q E 돌기 · A D 구슬 돌리기 · R F 늘이기 줄이기 · X 쉬기 · 빈칸 돌리기 · Enter 한 박 · T 부품 돌리기 · Delete 치우기 · Z 무르기 · H 힌트</p>${okBtn()}`, done);
}
function peek() {
  const L = G.L; if (!G.peek) { G.peek = true; ST.hint('풀이'); } G.dirty = true; order();
  ov('peek', `<p class="over">풀이</p><h2>${H(L.order)}</h2><ul class="why">${L.why.map(w => `<li>${H(w)}</li>`).join('')}</ul><p class="fine">이제 제단에 놓일 구슬이 보입니다. 이 주문은 통계에 「도움」으로 남습니다.</p>${okBtn('닫기')}`);
}
function hintOv() { ov('hint', `<p class="over">귀띔</p><p class="lead2">${H(G.L.hint)}</p><h3>틀</h3><ul class="why">${G.L.tools.map(t => `<li><b>${PART[t].h ? H(PART[t].h) + ' ' : ''}${PART[t].n}</b> ${H(PART[t].say)}</li>`).join('')}</ul>${okBtn('닫기')}`); }

// ---------- 주문 열기 ----------
const refOf = L => L.year ? PLATE('s' + L.year[0], 's' + (L.year[0] + 5) % 10, 'b' + L.year[1], 'b' + (L.year[1] + 6) % 12) : SOL[L.id];
const PAR = {}; for (const L of LV) PAR[L.id] = GB.run(L, SOL[L.id]).score();
const TAGS = ['支', '支', '年', '짝'];
function blankYear(ps) { let n = 0; return ps.map(p => p.t === 'well' ? Object.assign({}, p, { w: '', tag: p.tag || TAGS[n++] || '' }) : p); }
function start(id) {
  const y = id === 'year', L = y ? yearLevel(pickYear()) : LV.find(l => l.id === id); $('ov').hidden = true; G.ovId = ''; G.ovDone = null;
  demoOff(); if (G.L) ST.end('quit');
  let ps = db.plans[id] || (L.lock || []); if (y) ps = blankYear(db.plans.year && db.plans.year.length ? db.plans.year : refOf(L));
  Object.assign(G, { L, parts: ps.map(p => Object.assign({}, p, { id: ++G.uid })), sel: 0, hold: null, sim: null, run: 'edit', snap: null, peek: false, wrongs: 0, undo: [], said: null, fx: [], dirty: true, drag: null, hover: null, tut: false, plan: null });
  const a = G.parts.find(p => isArm(p.t)); G.cur = { arm: a ? a.id : 0, c: a ? GB.prog(a).length : 0 };
  if (y) { const w = G.parts.find(p => p.t === 'well'); if (w) G.sel = w.id; }
  ST.begin('gongbang', { mode: y ? '해마다 주문' : '주문', name: y ? '해마다 주문' : L.n, n: y ? 23 : L.i + 1 });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; document.body.dataset.mode = 'game'; base = null; all(); music(); PD.sync();
}
function pickYear() { const w = YEARS.map(([s, b]) => { const n = db.yearSeen[QI.year(s, b)]; return n === undefined ? 2 : n < 0 ? 5 : 1 / (1 + n); }); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return YEARS[i]; return YEARS[0]; }

// ---------- 고치기 ----------
const part = id => G.parts.find(p => p.id === id), arms = () => G.parts.filter(p => isArm(p.t)), NO = [...'①②③④⑤⑥⑦⑧⑨⑩⑪⑫'];
const partAt = (q, r) => G.parts.find(p => GB.cellsOf(p, G.L).some(c => c[0] === q && c[1] === r));
function mark() { G.undo.push(JSON.stringify(G.parts)); if (G.undo.length > 80) G.undo.shift(); }
function changed() { G.dirty = true; keep(); all(); }
function undo() { if (G.run !== 'edit') return halt(); if (!G.undo.length) return no('무를 것이 없습니다.'); G.parts = JSON.parse(G.undo.pop()); G.sel = part(G.sel) ? G.sel : 0; G.hold = null; if (!part(G.cur.arm)) { const a = arms()[0]; G.cur = { arm: a ? a.id : 0, c: 0 }; } snd('paper', { g: .25 }); feel('tap'); G.said = null; changed(); }
function no(s) { snd('thud', { g: .3 }); feel('deny'); say(s, 'bad'); return false; }
function say(s, cls) { G.said = { s, cls: cls || '' }; bar(); }
const editing = () => { if (G.run === 'edit') return true; halt(); return true; };      // 도는 동안 무엇이든 고치려 하면 멈추고 고친다
const left = t => { const m = t === 'goal' ? 1 : G.L.max && G.L.max[t]; return m ? m - G.parts.filter(p => p.t === t).length : 99; };
function pickUp(t, w) {
  editing(); const s = part(G.sel);
  if (t === 'well' && s && s.t === 'well' && s.w !== w && (!G.tut || (nextUp() || {}).swap)) { mark(); s.w = w; snd('pop', { g: .25 }); feel('press'); const e = G.parts.find(p => p.t === 'well' && !p.w); if (e) G.sel = e.id; G.said = null; return changed(); }      // 놓인 재료를 고른 채 다른 재료를 누르면 바꿔 끼운다
  if (G.hold && G.hold.t === t && G.hold.w === w && !G.hold.id) { G.hold = null; return all(); }
  if (left(t) <= 0) return no(t === 'goal' ? '제단은 이미 놓였습니다. 판에서 끌어 옮기세요.' : `이 주문에서는 ${PART[t].n}을 ${G.L.max[t]}개까지만 쓸 수 있습니다.`);
  G.hold = { t, w, rot: 0, len: 1, prog: isArm(t) ? '' : undefined }; G.sel = 0; G.said = null; snd('wood', { g: .25 }); feel('press'); all(); PD.on && PD.jump('board', ls => ls.find(e => e.dataset.k === 'h0,0'));
}
// 재료를 놓은 뒤에는 고른 채로 두지 않는다: 이어서 다음 재료를 누르면 방금 놓은 것이 바뀌어 버린다
function put(q, r) {
  const h = Object.assign({}, G.hold, { q, r }); if (!GB.fits(h, G.parts, G.L)) return no('그 자리에는 놓을 수 없습니다. 판 밖이거나 다른 부품과 겹칩니다.');
  mark(); if (h.id) Object.assign(part(h.id), { q, r, rot: h.rot }); else { h.id = ++G.uid; for (const k in h) if (h[k] === undefined) delete h[k]; G.parts.push(h); if (isArm(h.t)) G.cur = { arm: h.id, c: 0 }; }
  G.sel = h.t === 'well' ? 0 : h.id; G.hold = null; G.said = null; snd('clack', { g: .4 }); feel('press'); changed(); return true;
}
function cell(q, r) {
  if (G.run !== 'edit') { halt(); return; }
  if (G.hold) return put(q, r);
  const p = partAt(q, r); if (!p) { G.sel = 0; G.said = null; return all(); }
  if (G.sel === p.id) { G.hold = Object.assign({}, p); say('옮길 칸을 누르세요. 다시 누르면 그대로 둡니다.'); return all(); }
  G.sel = p.id; G.said = null; if (isArm(p.t)) G.cur = { arm: p.id, c: GB.prog(p).length }; snd('tick', { g: .15 }); feel('tick'); all();
}
function turn() {
  editing(); if (G.hold) { G.hold.rot = (G.hold.rot + 1) % 6; snd('tick', { g: .2 }); feel('tick'); return all(); }
  const p = part(G.sel); if (!p) return no('돌릴 부품을 먼저 고르세요.'); if (GB.cellsOf(p, G.L).length === 1 && !isArm(p.t)) return no('돌려도 같은 부품입니다.');
  for (let i = 1; i < 6; i++) { const t = Object.assign({}, p, { rot: ((p.rot || 0) + i) % 6 }); if (GB.fits(t, G.parts, G.L)) { mark(); p.rot = t.rot; snd('tick', { g: .2 }); feel('tick'); return changed(); } } return no('둘레가 막혀 돌릴 수 없습니다.');
}
function lengthen() { editing(); const p = G.hold && isArm(G.hold.t) ? G.hold : part(G.sel); if (!p || !isArm(p.t)) return no('팔을 먼저 고르세요.'); if (p !== G.hold) mark(); p.len = (p.len || 1) % 3 + 1; snd('slide', { g: .25 }); feel('slide'); if (p === G.hold) all(); else changed(); }
function drop() { editing(); if (G.hold) { G.hold = null; return all(); } const p = part(G.sel); if (!p) return no('치울 부품을 먼저 고르세요.'); mark(); G.parts = G.parts.filter(x => x !== p); G.sel = 0; if (G.cur.arm === p.id) { const a = arms()[0]; G.cur = { arm: a ? a.id : 0, c: a ? GB.prog(a).length : 0 }; } snd('paper', { g: .3 }); feel('tap'); changed(); }

// ---------- 할 일 적기 ----------
function write(k) {
  editing(); const p = part(G.cur.arm); if (!p) return no('팔을 먼저 판에 놓으세요.'); if (CMD[k].ext && !PART[p.t].ext) return no('늘이기와 줄이기는 늘임 팔만 할 수 있습니다.'); if (G.cur.c >= MAX) return no('한 줄에 적을 수 있는 만큼 다 적었습니다.');
  mark(); const a = [...(p.prog || '').padEnd(G.cur.c, '.')]; a[G.cur.c] = k; p.prog = GB.prog({ prog: a.join('') }) || ''; G.cur.c++; G.sel = p.id; G.hold = null; G.said = null; snd('wood', { g: .22, f: 620 + 'gd<>()+-.'.indexOf(k) * 45 }); feel('press'); changed();
}
function tapeDo(what) {
  editing(); const p = part(G.cur.arm); if (!p) return no('팔을 먼저 판에 놓으세요.'); const s = p.prog || '', c = G.cur.c;
  if (what === 'ins') { if (s.length >= MAX) return no('더 끼울 자리가 없습니다.'); mark(); p.prog = c < s.length ? s.slice(0, c) + '.' + s.slice(c) : s; }
  else if (what === 'del') { if (!c && !s) return no('지울 것이 없습니다.'); mark(); const at = c > 0 ? c - 1 : 0; p.prog = s.slice(0, at) + s.slice(at + 1); G.cur.c = at; }
  else if (what === 'home') { const h = GB.homeward(p); if (!h) return no('이미 처음 자리로 돌아옵니다.'); if (GB.prog(p).length + h.length > MAX) return no('줄이 모자랍니다.'); mark(); p.prog = GB.prog(p) + h; G.cur.c = p.prog.length; }
  else if (what === 'wipe') { if (!s) return no('이미 비어 있습니다.'); mark(); p.prog = ''; G.cur.c = 0; }
  G.said = null; snd(what === 'del' || what === 'wipe' ? 'paper' : 'wood', { g: .25 }); feel('tap'); changed();
}
// 적는 칸 앞까지 했을 때 팔의 꼴
function pose(p, n) { let a = p.rot || 0, l = p.len || 1; for (const c of (p.prog || '').slice(0, n)) { if (c === '>') a++; if (c === '<') a--; if (c === '+' && PART[p.t].ext) l = Math.min(3, l + 1); if (c === '-' && PART[p.t].ext) l = Math.max(1, l - 1); } return { a, l }; }

// ---------- 돌리기 ----------
function ready() {
  const L = G.L; if (!G.parts.some(p => p.t === 'goal')) return '제단을 판에 놓으세요. 어떻게 푸는지 모르겠으면 위의 「힌트」를 누르세요.'; if (!G.parts.some(p => p.t === 'well')) return '재료를 골라 판에 놓으세요.'; if (G.parts.some(p => p.t === 'well' && !p.w)) return '물음표 재료를 고르고, 오른쪽에서 맞는 干支를 눌러 끼우세요.'; if (!arms().length) return '팔을 판에 놓으세요.'; if (!GB.period(G.parts)) return '팔이 할 일을 아래에 적으세요.'; return '';
}
function begin() { const r = ready(); if (r) return no(r); G.sim = new GB.Sim(G.L, G.parts); G.hold = null; G.said = null; G.fx = []; G.f = 1; G.snap = null; return true; }
function play() { if (G.run === 'play') { G.run = 'pause'; snd('wood', { g: .25 }); feel('tap'); return ctl(); } if (G.run === 'fail' || G.run === 'win') halt(); if (!G.sim && !begin()) return; G.run = 'play'; snd('drum', { g: .35 }); feel('drum'); all(); if (G.f >= 1) beat(); }
function halt() { G.sim = null; G.run = 'edit'; G.snap = null; G.f = 1; G.fx = []; G.said = null; G.dirty = true; snd('wood', { g: .25 }); feel('tap'); all(); }
function stepOne() { if (G.run === 'fail' || G.run === 'win') halt(); if (!G.sim && !begin()) return; if (G.f < 1) land(); if (!G.sim || (G.demo && G.demo.end) || G.run === 'fail' || G.run === 'win') return; G.run = 'pause'; beat(); ctl(); }
function beat() {
  const S = G.sim; G.snap = { beads: [...S.beads.values()].map(b => ({ ...b })), links: [...S.links] }; G.ev = S.step(); G.snap.hold = S.arms.map(m => ({ ...m.hold })); G.f = 0; G.t0 = performance.now(); G.dirty = true; tapeNow(); if ((G.tut || G.demo) && spd() > 60) bar();
  const e = G.ev, loud = spd() > 60; if (loud) { if (e.some(x => x.t === 'grab')) { snd('clack', { g: .22 }); feel('tick'); } if (e.some(x => x.t === 'drop')) { snd('wood', { g: .22, f: 540 }); feel('tick'); } if (e.some(x => x.t === 'turn')) snd('tick', { g: .035, f: JU.note(3), dur: .04 }); }
}
// 한 박이 끝난 자리: 소리 · 빛 · 제단
function land() {
  const S = G.sim; G.f = 1; G.snap = null; G.dirty = true; if (!S) return; const loud = spd() > 60;
  for (const e of G.ev || []) {
    if (e.k) { G.fx.push({ q: e.q, r: e.r, t: performance.now(), c: ART.EC[QI.el(e.k)][1] }); if (loud) { snd('pluck', { f: JU.note(e.k[0] === 'u' ? 5 + +e.k[1] : 8 + +e.k[1]), g: .24 }); feel('bell', { k: .6 }); } }      // 五運 구슬은 저마다의 소리(角徵宮商羽)를 낸다
    else if (e.t === 'bond') { G.fx.push({ q: e.q, r: e.r, t: performance.now(), c: '#eac56a' }); if (loud) { snd('rim', { g: .25 }); feel('rim', { k: .6 }); } }
    else if (e.t === 'give') { G.fx.push({ q: e.q, r: e.r, t: performance.now(), c: '#8ff0d0', big: 1 }); snd('chime', { f: JU.note(5 + e.n), g: .24 }); feel('good', { k: .8 }); order(); }
  }
  G.ev = null; meters(); if (G.demo && (S.won || (S.n && !G.L.goal.seq))) { G.demo.end = true; G.run = 'pause'; ctl(); return; } if (G.tut || G.demo) bar(); if (S.fail) return broke(); if (S.won) return won();
}
// 자리 이름 → 통계에 적을 사실
const FACT = { 大運: ['da', 'he', 'pg'], 司天: ['si', 'dui'], 在泉: ['zai'] };
function factsFor(names) { const L = G.L, out = L.facts.filter(([k]) => names.some(n => (FACT[n] || []).includes(k.split('/')[0]) || L.facts.some(f => f[0] === k && f[1].includes(n)))); return out.length ? out : L.facts; }
function broke() {
  const F = G.sim.fail, L = G.L; G.run = 'fail'; snd('thud', { g: .6 }); snd('gong', { g: .12, dur: .9 }); feel('wrong'); JU.shake($('board'), { n: 6, power: 7 });
  if (F.wrong) {
    G.wrongs++; if (F.wrong === 'goal') { const g = L.goal, names = F.off.map(i => g.seq ? g.seqn[F.nth % g.seqn.length] : g.names[i]); ST.ask({ wrong: factsFor(names), q: L.order, a: F.got.map(k => QI.name(k).h).join(' · ') }); say(`제단이 받지 않았습니다. ${names.join(' · ')} 자리의 구슬이 다릅니다.${G.wrongs > 1 ? ' 위의 「풀이」에 까닭이 있습니다.' : ''}`, 'bad'); }
    else { ST.ask({ miss: true, q: F.wrong === 'he' ? '天干의 合' : '마주 보는 地支', a: F.why }); say(F.why, 'bad'); }
    if (L.year) { db.yearSeen[QI.year(...L.year)] = -1; save(); }
  } else say(`${F.t}박째 · ${F.why} 고치려면 「멈추고 고치기」를 누르세요.`, 'bad');
  ctl();
}
const same = (a, b) => { const f = ps => ps.map(p => [p.t, p.w || '', p.q, p.r, p.rot || 0, isArm(p.t) ? p.len || 1 : 0, GB.prog(p)].join()).sort().join('|'); return f(a) === f(b); };
function won() {
  const L = G.L, sc = G.sim.score(), y = !!L.year, ref = !y && same(G.parts, SOL[L.id]), old = db.done[L.id] || {}, first = !y && !db.done[L.id], shown = L.show && !y; G.run = 'win'; ctl();
  ST.ask({ right: L.facts, hint: G.peek || ref || shown, q: L.order, a: `${sc.cost}냥 · ${sc.beat}박 · ${sc.area}칸` }); ST.end('clear', { points: sc.beat });
  if (y) { db.year++; const k = QI.year(...L.year); db.yearSeen[k] = G.wrongs || G.peek ? -1 : Math.max(0, db.yearSeen[k] || 0) + 1; }
  else if (ref) db.done[L.id] = Object.assign({ ref: true }, old);
  else db.done[L.id] = { cost: Math.min(old.cost || 1e9, sc.cost), beat: Math.min(old.beat || 1e9, sc.beat), area: Math.min(old.area || 1e9, sc.area) };
  save(); snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); snd('stamp', { g: .5, at: .3 }); feel('stamp', { at: .3 }); JU.burst(innerWidth / 2, innerHeight / 3, { n: 40, colors: ['#d8452f', '#2f9e6a', '#e0a92c', '#fff', '#2f6fb0'], speed: 520 });
  const p = y ? null : PAR[L.id], row = (k, n, u) => { const ok = p && !ref && sc[k] <= p[k]; return `<li class="${ok ? 'ok' : ''}"><span>${n}</span><b>${sc[k]}<small>${u}</small></b>${p ? `<em>본보기 ${p[k]}${old[k] ? ` · 내 최고 ${Math.min(old[k], ref ? 1e9 : sc[k])}` : ''}</em><i class="seal">${ok ? '印' : ''}</i>` : '<em></em>'}</li>`; };
  const nx = !y && LV.slice(L.i + 1).find(open);
  ov('end', `<p class="over">${H(L.n)}</p><h2>${y ? H(`${QI.year(...L.year)}年이 드는 해를 지었습니다`) : '저절로 도는 기계가 되었습니다'}</h2><ul class="score">${row('cost', '값', '냥')}${row('beat', '박', '박')}${row('area', '자리', '칸')}</ul>
<ul class="why">${L.why.map(w => `<li>${H(w)}</li>`).join('')}</ul>${ref ? '<p class="fine">힌트에 나온 기계 그대로라 도장은 찍히지 않았습니다. 조금이라도 고쳐서 돌려 보세요.</p>' : ''}
<div class="row end">${y ? '<button class="big" data-act="year" data-k="next">다음 해</button>' : nx ? `<button class="big" data-act="lv" data-id="${nx.id}" data-k="next">다음 주문</button>` : '<button class="big" data-act="home" data-k="next">주문 고르기</button>'}<button class="btn" data-act="again" data-k="again">더 다듬기</button>${nx || y ? '<button class="btn" data-act="home" data-k="home">주문 고르기</button>' : ''}</div>${first && L.id === 'd2' ? '<p class="fine">「해마다 주문」이 열렸습니다.</p>' : ''}`);
}

// ---------- 그리기: 둘레 ----------
function all() { hudDraw(); order(); tray(); bar(); pal(); tape(); ctl(); G.dirty = true; PD.sync(); }
function hudDraw() { const L = G.L; $('what').innerHTML = `<small>${L.year ? '해마다 주문' : H(CH[L.ch].n) + ' · ' + H(L.n)}</small><b>${H(L.order)}</b>`; }
function order() {
  const L = G.L, g = L.goal, S = G.sim, n = S ? S.n : 0, need = g.seq ? g.seq.length * g.times : g.times, vis = L.show || G.peek, k = g.seq ? n % g.seq.length : 0;
  const names = g.seq ? g.seqn : g.names, beads = g.seq || g.beads;
  $('names').innerHTML = names.map((nm, i) => `<li class="${g.seq && i === k && n < need ? 'now' : ''}${g.seq && i < n ? ' past' : ''}"><span>${H(nm)}</span><b>${vis || (g.seq && i < n) ? nmH(beads[i]) : '?'}</b></li>`).join(''); $('names').classList.toggle('many', names.length > 4);
  $('pips').innerHTML = `<span>낸 것</span>${Array.from({ length: need }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}`;
  const cv = $('goalPic'); cv.setAttribute('aria-label', '제단의 꼴: ' + names.join(', ')); cv.hidden = g.cells.length === 1;
  if (!cv.hidden) { const d = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (w) { cv.width = w * d; cv.height = h * d; const c = cv.getContext('2d'); c.scale(d, d); const ps = g.cells.map(([q, r]) => HX.xy(q, r)), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), D = Math.min(w / (Math.max(...xs) - Math.min(...xs) + 1.2), h / (Math.max(...ys) - Math.min(...ys) + 1.1)), at = p => [w / 2 + (p[0] - (Math.max(...xs) + Math.min(...xs)) / 2) * D, h / 2 + (p[1] - (Math.max(...ys) + Math.min(...ys)) / 2) * D], pt = ps.map(at); ART.plate(c, 'goal', pt, D); g.links.forEach(([a, b]) => ART.rod(c, ...pt[a], ...pt[b], D)); pt.forEach(([x, y], i) => ART.wish(c, vis ? beads[i] : '', '', x, y, D, .8)); if (!vis) pt.forEach(([x, y]) => { c.fillStyle = '#12463f'; c.beginPath(); c.arc(x, y, D * .36, 0, 7); c.fill(); ART.txt(c, '?', x, y, D * .4, '#7fe0c0'); }); } }
  meters();
}
function meters() { const S = G.sim, p = !G.L.year && PAR[G.L.id], sc = S ? S.score() : { cost: GB.costOf(G.parts), beat: 0, area: 0 }; $('meters').innerHTML = [['값', sc.cost, p && p.cost], ['박', S ? sc.beat : '–', p && p.beat], ['자리', S ? sc.area : '–', p && p.area]].map(([n, v, q]) => `<span>${n} <b>${v}</b>${q ? `<i>/ ${q}</i>` : ''}</span>`).join(''); }
function tray() {
  const L = G.L, h = G.hold, on = (t, w) => h && !h.id && h.t === t && (h.w || '') === (w || '') ? ' on' : '', it = (t, w) => { const n = left(t), P = PART[t], nm = t === 'well' ? QI.name(w) : null; return `<button class="it t-${t}${on(t, w)}" data-act="item" data-t="${t}" data-w="${w || ''}" data-k="i${t}${w || ''}" ${n <= 0 ? 'disabled' : ''} aria-label="${nm ? nm.h + ' ' + nm.k : P.n}"><canvas data-ic="${t}${w ? ':' + w : ''}"></canvas>${nm ? L.year ? '' : `<span>${HN.rb(nm.h, nm.k)}</span>` : `<span>${P.n}${P.cost ? `<i>${P.cost}냥</i>` : ''}</span>`}</button>`; };
  $('tray').className = L.year ? 'yr' : ''; $('tray').innerHTML = `<h3>재료</h3><div class="ws">${L.wells.map(w => it('well', w)).join('')}</div><h3>제단과 틀</h3><div class="ts">${it('goal')}${L.tools.filter(t => !isArm(t)).map(t => it(t)).join('')}</div><h3>팔</h3><div class="ts">${L.tools.filter(isArm).map(t => it(t)).join('')}</div>`;
  $('tray').querySelectorAll('canvas').forEach(c => ART.icon(c, c.dataset.ic));
}
// 한 줄 말: 고른 부품의 단추 · 틀린 까닭 · 다음에 할 일
function guide() {
  if (G.tut && G.run === 'edit') return nextUp(); const L = G.L; if (L.guide !== 'first' || G.run !== 'edit') return null; const want = 'g<<d>>', p = arms()[0]; if (!p) return null; const s = GB.prog(p); if (want.startsWith(s) || s === want) { if (s === want) return { k: 'play', s: '다 적었습니다. 「돌리기」를 누르세요. 되풀이하며 여섯 개를 나릅니다.' }; const c = want[s.length], T = ['팔이 재료 위에 있습니다. 먼저 「집기」.', '제단은 오른쪽 위. 「왼쪽 돌기」로 갑니다.', '한 번 더 「왼쪽 돌기」.', '제단 위입니다. 「놓기」.', '되풀이하려면 처음 자리로. 「오른쪽 돌기」.', '한 번 더 「오른쪽 돌기」.']; return { k: 'c' + c, s: T[s.length] }; } return { k: 'cdel', s: '다르게 적었습니다. 「지우기」로 하나씩 지우고 다시 적어 보세요.' };
}
function bar() {
  $('scrGame').classList.toggle('hl', !!(G.demo || G.tut));
  if (G.demo) return showBar();
  const p = G.hold || part(G.sel), g = guide(), btn = (a, t, k, kb) => `<button class="btn" data-act="${a}" data-k="${k}">${t}${kb || ''}</button>`; let h = '';
  if ((G.tut && !G.said && ['edit', 'play', 'pause'].includes(G.run))) { $('bar').innerHTML = tutBar(g); return shine(g); }
  if (G.said) h = `<p class="${G.said.cls}">${H(G.said.s)}</p>`;
  if (G.run === 'edit' && p && !g) { const many = p.t === 'goal' ? G.L.goal.cells.length > 1 : isArm(p.t) || PART[p.t].cells.length > 1, nm = p.t === 'well' ? (p.w ? nmH(p.w) : '빈 재료') : (PART[p.t].h ? H(PART[p.t].h) + ' ' : '') + PART[p.t].n; h = `<b class="pn">${nm}</b>${many ? btn('turn', '돌리기', 'bturn', '<kbd class="padonly">Y</kbd>') : ''}${isArm(p.t) ? btn('len', `길이 ${p.len || 1}`, 'blen') : ''}${G.hold ? btn('unhold', '그만두기', 'bun') : btn('drop', '치우기', 'bdrop')}` + (h || `<p>${G.hold ? '놓을 칸을 누르세요.' : p.t === 'well' ? (p.w ? '오른쪽에서 다른 재료를 누르면 바꿔 끼웁니다.' : H('오른쪽에서 맞는 干支를 눌러 끼우세요.')) : H(PART[p.t].say || '이 칸에 똑같은 꼴을 놓으면 받습니다.')}</p>`); }
  else if (!h) { if (g) h = `<p class="gd">${H(g.s)}</p>`; else if (G.run === 'edit') { const r = ready(), a = part(G.cur.arm), d = a && GB.drift(a); h = `<p>${H(r || (d && (d.a || d.l) ? `${NO[arms().indexOf(a)]} 팔이 한 바퀴 뒤 처음 자리로 안 돌아옵니다. 「되돌림」을 누르면 이어 적습니다.` : '「돌리기」를 눌러 보세요.'))}</p>`; } else h = `<p>${G.run === 'win' ? '다 냈습니다.' : '기계가 도는 중입니다. 판을 누르면 멈추고 고칠 수 있습니다.'}</p>`; }
  $('bar').innerHTML = h; shine(g);
}
function shine(g) {
  document.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); if (!g) return; if (g.also) { const o = document.querySelector(`#scrGame [data-k="${g.also}"]`); if (o) o.classList.add('glow'); } const e = document.querySelector(`#scrGame [data-k="${g.k}"]`); if (!e) return; e.classList.add('glow');
  const box = e.closest('#tray') || e.closest('#tape'); if (box) { const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.bottom > b.bottom - 4) box.scrollTop += a.bottom - b.bottom + 12; if (a.top < b.top + 18) box.scrollTop -= b.top + 24 - a.top; if (a.right > b.right - 4) box.scrollLeft += a.right - b.right + 30; if (a.left < b.left + 34) box.scrollLeft -= b.left + 44 - a.left; }
}

// ---------- 힌트: 푸는 순서를 단계로 보인다 ----------
const planNow = () => G.plan || (G.plan = HELP.plan(G.L, refOf(G.L)));
const nextUp = () => HELP.next(G.L, planNow(), G.parts, { hold: G.hold, sel: G.sel, cur: G.cur });
// 도는 동안: 지금 구슬을 나르는 팔들이 무엇을 하고 있나
function telling() { const S = G.sim, i = (Math.max(1, S.t) - 1) % S.P; return planNow().arms.map(A => { const m = S.arms.find(m => m.p.q === A.p.q && m.p.r === A.p.r), g = A.at[i]; return m && g && g.carry && (Object.keys(m.hold).length || (A.s[i] === 'd' && S.did.some(e => e.t === 'drop'))) ? `<span class="tl"><b>${A.no}</b> ${H(g.say)}</span>` : ''; }).filter(Boolean).slice(0, 2).join(''); }
function tutBar(g) {
  const btn = (a, t, k) => `<button class="btn" data-act="${a}" data-k="${k}">${t}</button>`, n = planNow().groups.length;
  if (G.run !== 'edit') return `<p class="tell">${telling() || '다음 구슬을 기다립니다.'}</p>`;
  const need = { bturn: btn('turn', '돌리기', 'bturn'), blen: btn('len', `길이 ${((G.hold || part(G.sel)) || {}).len || 1}`, 'blen'), bdrop: btn('drop', '치우기', 'bdrop'), bun: btn('unhold', '그만두기', 'bun') }[g.k] || '';
  return `<p class="gd">${g.g >= 0 && g.g < n ? `<i class="nn">${g.g + 1}/${n}</i>` : ''}${H(g.s)}${g.why ? `<small>${H(g.why)}</small>` : ''}</p>${need}${g.k === 'play' ? '' : btn('dostep', '대신 하기', 'bdo')}`;
}
function helpOv() {
  if (G.run !== 'edit') halt(); const L = G.L, pl = planNow(), done = HELP.done(pl, G.parts, L), now = done.indexOf(false); if (!G.tut) ST.hint('힌트'); G.peek = true; G.dirty = true; order();
  ov('help', `<p class="over">힌트</p><h2>${H(L.order)}</h2><h3>먼저 떠올릴 것</h3><ul class="why">${L.why.map(w => `<li>${H(w)}</li>`).join('')}</ul><h3>푸는 순서</h3><ol class="plan">${pl.groups.map((g, i) => `<li class="${done[i] ? 'ok' : i === now ? 'now' : ''}"><b>${H(g.n)}</b>${done[i] ? '<em>했음</em>' : ''}<ul>${g.li.map(x => `<li>${H(x)}</li>`).join('')}</ul></li>`).join('')}<li class="${now < 0 ? 'now' : ''}"><b>돌리기</b><ul><li>같은 일을 되풀이해 정해진 벌 수를 냅니다.</li></ul></li></ol>
<div class="row end">${G.tut ? '<button class="big" data-act="close" data-k="close">이어서 따라 하기</button><button class="btn" data-act="tutoff" data-k="toff">따라 하기 끄기</button>' : '<button class="big" data-act="follow" data-k="fol">하나씩 따라 하기</button>'}<button class="btn" data-act="demo" data-k="demo">처음부터 보여 주기</button><button class="btn" data-act="refgo" data-k="refgo">다 놓아 주기</button>${G.tut ? '' : '<button class="btn" data-act="close" data-k="close">닫기</button>'}</div><p class="fine">「하나씩 따라 하기」는 다음에 누를 곳이 빛납니다. 힌트를 본 주문은 통계에 「도움」으로 남습니다.</p>`);
}
function doStep(one) { const s = nextUp(); if (!s || s.do.t === 'play') return ACT.play(); if (!G.demo) mark(); G.hold = null; G.sel = 0; G.said = null; const c = HELP.apply(planNow(), G.parts, one === true ? { ...s.do, seg: null } : s.do, () => ++G.uid); if (c) G.cur = c; snd(s.do.t === 'prog' ? 'wood' : 'clack', { g: .3 }); feel('press'); changed(); return s; }
// 처음부터 보여 주기: 할 일 하나를 먼저 말하고 그 자리를 빛낸 다음 그대로 한다. 멈춤 · 다음 · 빠르기 · 그만 보기로 보는 사람이 맞춘다
const showing = () => G.demo && $('ov').hidden;
async function gap(my, ms) { let left = ms, t = performance.now(); while (G.demo === my && left > 0 && !my.skip) { await new Promise(r => setTimeout(r, JU.fast ? 1 : 40)); const n = performance.now(); if (!my.paused && $('ov').hidden) left -= Math.min(120, n - t) * pace() * (JU.fast ? 200 : 1); t = n; } my.skip = false; return G.demo === my; }
const readMs = s => Math.min(6000, 1100 + s.length * 65);      // 읽는 데 드는 시간
async function demo() {
  ovClose(); const my = G.demo = { say: '빈 판에서 시작합니다.', keep: { parts: G.parts, cur: G.cur, undo: G.undo } }; ST.hint('보여 주기'); G.parts = (G.L.lock || []).map(p => ({ ...p, id: ++G.uid })); G.hold = null; G.sel = 0; G.cur = { arm: 0, c: 0 }; G.said = null; all(); let seg = null; if (!await gap(my, 1600)) return;
  for (let i = 0; i < 900; i++) {
    let s = nextUp(); if (s.do.t === 'play') break; const pl = planNow(), n = `${s.g + 1}/${pl.groups.length}`; let ms;
    if (s.do.t === 'prog') { G.cur = { arm: G.parts.find(p => p.q === s.do.r.q && p.r === s.do.r.r && p.t === s.do.r.t).id, c: s.do.k }; s = nextUp(); Object.assign(my, { n, say: `${pl.groups[s.g].arm.no} 팔 ${s.do.k + 1}박: ${s.s}`, why: s.why, glow: { k: s.k } }); ms = s.seg !== seg ? readMs(s.why || '') : 1000; seg = s.seg; }
    else { const r = s.r, nm = r.t === 'well' ? QI.name(r.w).h : PART[r.t].n; Object.assign(my, { n, say: `${pl.groups[s.g].n}: ${nm}`, why: PART[r.t].say && r.t !== 'well' ? PART[r.t].say : '', glow: { k: 'i' + r.t + (r.w || ''), also: `h${r.q},${r.r}` } }); ms = r.t === 'well' || r.t === seg ? 1700 : readMs(my.why); seg = r.t; }
    all(); if (!await gap(my, ms)) return; doStep(true);
  }
  Object.assign(my, { n: '', say: '다 지었습니다. 이제 돌립니다.', why: '', glow: null }); all(); if (!await gap(my, 1800)) return; const was = my.paused; my.paused = false; if (was) stepOne(); else play();
}
const resting = () => !!G.demo.paused || (!!G.sim && G.run === 'pause');
const show = {
  pause() { const m = G.demo; if (m.end) return; if (G.sim) return play(); m.paused = !m.paused; snd('wood', { g: .22 }); feel('tap'); bar(); },
  next() { const m = G.demo; if (m.end) return; if (G.sim) return stepOne(); m.paused = true; m.skip = true; bar(); },
  speed() { db.show = (db.show + 1) % SHOW.length; if (G.f < 1) G.t0 = performance.now() - G.f * spd(); save(); snd('tick', { g: .12 }); feel('tick'); bar(); },
  again() { demoOff(); demo(); }, quit() { demoOff(G.demo.end); },
};
// 글만 자주 바뀐다. 단추는 상태가 바뀔 때만 다시 만들어야 누르는 도중에 사라지지 않는다
function showBar() {
  const m = G.demo, B = $('bar'), key = [m.end, resting(), db.show].join(), btn = (a, t, k, pad, c) => `<button class="${c || 'btn'}" data-act="${a}" data-k="${k}">${t}${pad ? `<kbd class="padonly">${pad}</kbd>` : ''}</button>`;
  if (!B.querySelector('.show') || B.querySelector('.show').dataset.key !== key) B.innerHTML = `<div class="dtx"></div><div class="show" data-key="${key}">${m.end ? btn('dquit', '내 판에서 따라 하기', 'dquit', '', 'btn on') + btn('dagain', '다시 보기', 'dagain') : btn('dpause', resting() ? '▶ 이어서' : '❚❚ 멈춤', 'dpause', 'X', 'btn on') + btn('dnext', '다음', 'dnext', 'R') + btn('dspeed', '빠르기: ' + SHOW[db.show][0], 'dspeed', 'Y') + btn('dquit', '그만 보기', 'dquit')}</div>`;
  B.querySelector('.dtx').innerHTML = m.end ? '<p class="gd">한 벌이 나왔습니다. 여기까지가 풀이입니다.</p>' : G.sim ? `<p class="tell">${telling() || '다음 구슬을 기다립니다.'}</p>` : `<p class="gd">${m.n ? `<i class="nn">${m.n}</i>` : ''}${H(m.say)}${m.why ? `<small>${H(m.why)}</small>` : ''}</p>`;
  shine(G.sim || m.end ? null : m.glow);
}
function demoOff(done) { const m = G.demo; if (!m) return; G.demo = null; G.sim = null; G.run = 'edit'; G.snap = null; G.f = 1; G.fx = []; Object.assign(G, m.keep, { hold: null, sel: 0, dirty: true }); if (G.L) { if (done) G.tut = true; all(); } }
function pal() { const p = part(G.cur.arm), ext = G.L.tools.includes('long'); $('pal').innerHTML = Object.keys(CMD).filter(k => !CMD[k].ext || ext).map(k => `<button class="cmd c-${'gd<>()+-.'.indexOf(k)}" data-act="cmd" data-c="${k}" data-k="c${k}" ${!p || (CMD[k].ext && !PART[p.t].ext) ? 'disabled' : ''}>${ART.cmd(k)}<span>${CMD[k].n}</span></button>`).join('') + `<i class="gap"></i>` + [['del', '지우기'], ['ins', '끼우기'], ['home', '되돌림'], ['wipe', '비우기']].map(([k, n]) => `<button class="cmd ed" data-act="tape" data-c="${k}" data-k="c${k}" ${p ? '' : 'disabled'}><span>${n}</span></button>`).join(''); }
function tape() {
  const as = arms(), n = Math.min(MAX, Math.max(24, GB.period(G.parts) + 6, G.cur.c + 2)), P = GB.period(G.parts), sc = $('tape').scrollTop, sx = $('tape').scrollLeft;
  $('tape').innerHTML = as.length ? `<div class="line hd"><i class="lab">박</i>${Array.from({ length: n }, (_, i) => `<i data-n="${i}">${i % 5 === 4 ? i + 1 : ''}</i>`).join('')}</div>` + as.map((p, j) => `<div class="line${p.id === G.cur.arm ? ' on' : ''}"><button class="lab" data-act="row" data-id="${p.id}" data-k="r${p.id}">${NO[j] || j + 1}</button>${Array.from({ length: n }, (_, i) => { const c = (p.prog || '')[i]; return `<button class="tc${c && c !== '.' ? ' c-' + 'gd<>()+-.'.indexOf(c) : ''}${i >= P ? ' off' : ''}${p.id === G.cur.arm && i === G.cur.c ? ' cur' : ''}" data-act="tc" data-id="${p.id}" data-c="${i}" data-k="t${p.id}_${i}" aria-label="${NO[j]} ${i + 1}박 ${c ? CMD[c].n : '빈칸'}">${c && c !== '.' ? ART.cmd(c) : ''}</button>`; }).join('')}</div>`).join('') : `<p class="none">${H('팔을 판에 놓으면 여기에 할 일을 적는 줄이 생깁니다.')}</p>`;
  $('tape').scrollTop = sc; $('tape').scrollLeft = sx; const cur = $('tape').querySelector('.tc.cur'); if (cur && G.run === 'edit') { const T = $('tape'), a = cur.getBoundingClientRect(), b = T.getBoundingClientRect(); if (a.right > b.right - 8) T.scrollLeft += a.right - b.right + 60; if (a.left < b.left + 40) T.scrollLeft -= b.left + 60 - a.left; if (a.bottom > b.bottom) T.scrollTop += a.bottom - b.bottom + 6; if (a.top < b.top + 18) T.scrollTop -= b.top + 18 - a.top; } tapeNow();
}
function tapeNow() { document.querySelectorAll('#tape .nowc').forEach(e => e.classList.remove('nowc')); const S = G.sim; if (!S || G.run === 'edit') return; const i = (Math.max(1, S.t) - 1) % S.P, T = $('tape'); T.querySelectorAll(`[data-n="${i}"],[data-act="tc"][data-c="${i}"]`).forEach(e => e.classList.add('nowc')); const h = T.querySelector(`[data-n="${i}"]`); if (h && spd() > 60) { const x = h.offsetLeft; if (x > T.scrollLeft + T.clientWidth - 60 || x < T.scrollLeft + 40) T.scrollLeft = x - 60; } }
function ctl() { const b = document.querySelector('[data-act="play"]'); b.innerHTML = { edit: '▶ 돌리기', play: '❚❚ 멈춤', pause: '▶ 이어서', fail: '멈추고 고치기', win: '처음으로' }[G.run] + '<kbd class="padonly">X</kbd>'; b.classList.toggle('stop', G.run === 'fail'); document.querySelector('[data-act="speed"]').textContent = SPEED[db.speed][0]; document.body.dataset.run = G.run; bar(); }

// ---------- 그리기: 판 ----------
let base = null, D = 40, ox = 0, oy = 0, dpr = 1; const at = (q, r) => { const [x, y] = HX.xy(q, r); return [ox + x * D, oy + y * D]; }, pt = ([x, y]) => [ox + x * D, oy + y * D];
function size() {
  const b = $('board'), w = b.clientWidth, h = b.clientHeight; if (!w || !h) return false; dpr = Math.min(2.5, devicePixelRatio || 1); const cv = $('cv'); D = Math.min(w / 13.36, h / 9.62); ox = w / 2; oy = h / 2 - .25 * D; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const c = base.getContext('2d'); c.scale(dpr, dpr); ART.sky(c, w, h, D, at); base.w = w; base.h = h;
  $('cells').innerHTML = HX.all.map(([q, r]) => { const [x, y] = at(q, r); return `<button class="hx" data-act="hx" data-q="${q}" data-r="${r}" data-k="h${q},${r}" style="left:${x - D * .43}px;top:${y - D * .48}px;width:${D * .86}px;height:${D * .96}px" aria-label="${q + HX.W + 1}줄 ${r - HX.top(q) + 1}칸"></button>`; }).join(''); G.dirty = true; return true;
}
function draw(now) {
  requestAnimationFrame(draw); if (!G.L || $('scrGame').hidden) return; const bd = $('board'); if ((!base || base.w !== bd.clientWidth || base.h !== bd.clientHeight) && !size()) return;
  if (PD.held() && G.run === 'play') G.t0 = now - G.f * spd();
  if (G.f < 1 && G.sim) {
    const F = G.sim.fail, lim = F && F.f !== undefined ? F.f : F && F.tug ? .15 : 1; G.f = Math.min(1, (now - G.t0) / spd()); G.dirty = true;
    if (F && G.f >= lim && lim < 1) { G.stuck = lim; const s = G.snap; land(); G.snap = s; G.f = lim; G.frozen = true; } else if (G.f >= 1) { land(); if (G.run === 'play') beat(); }
  }
  if (G.fx.length) { G.dirty = true; G.fx = G.fx.filter(f => now - f.t < 520); }
  if (!G.dirty) return; G.dirty = false; paint(now);
}
const ease = f => f < .5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
function paint(now) {
  const c = $('cv').getContext('2d'), S = G.sim, L = G.L; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(base, 0, 0, base.w, base.h);
  const vis = L.show || G.peek, moving = G.hold && G.hold.id, f = G.f < 1 ? (S && S.fail && S.fail.f !== undefined ? G.f : ease(G.f)) : 1;
  for (const p of G.parts) { if (isArm(p.t)) continue; const ps = GB.cellsOf(p, L).map(x => at(...x)); ART.plate(c, p.t, ps, D, { a: moving === p.id ? .3 : 1 });
    if (p.t === 'goal') { const g = L.goal, n = S ? S.n : 0; g.links.forEach(([a, b]) => { c.save(); c.globalAlpha = .28; ART.rod(c, ...ps[a], ...ps[b], D); c.restore(); }); ps.forEach(([x, y], i) => { ART.wish(c, vis ? (g.seq ? g.seq[n % g.seq.length] : g.beads[i]) : '', '', x, y, D, .34); }); }
    if (p.t === 'well') { if (!p.w) { ART.txt(c, '?', ...ps[0], D * .46, '#ffd873'); if (p.tag) ART.txt(c, p.tag, ps[0][0], ps[0][1] + D * .32, D * .19, '#ffe9b0', 700, ART.SAN); } else if (!S) ART.bead(c, p.w, ...ps[0], D); } }
  const s = part(G.sel); if (s && G.run === 'edit') { c.save(); c.lineWidth = D * .06; c.strokeStyle = '#ffd873'; for (const x of GB.cellsOf(s, L)) { ART.hex(c, ...at(...x), D * .55); c.stroke(); } c.restore(); }
  if (S) {
    const mid = G.snap && S.move, beads = mid ? G.snap.beads : [...S.beads.values()], pos = new Map(beads.map(b => [b.id, mid ? pt(S.where(b.id, f)) : at(b.q, b.r)])), links = mid ? G.snap.links : [...S.links];
    for (const l of links) { const [a, b] = l.split('-').map(Number); if (pos.has(a) && pos.has(b)) ART.rod(c, ...pos.get(a), ...pos.get(b), D); }
    for (const b of beads) ART.bead(c, b.k, ...pos.get(b.id), D);
    S.arms.forEach((m, i) => { const o = mid && S.move.arms[i], a = o ? o.was.a + (o.to.a - o.was.a) * f : m.a, l = o ? o.was.len + (o.to.len - o.was.len) * f : m.len; ART.arm(c, m.p.t, ...at(m.p.q, m.p.r), a, l, D, { hold: mid ? G.snap.hold[i] : m.hold, no: i + 1 }); });
    if (S.fail && G.run === 'fail') { c.save(); c.lineWidth = D * .08; c.strokeStyle = '#ff5a48'; for (const i of S.fail.ids || []) if (pos.has(i)) { c.beginPath(); c.arc(...pos.get(i), D * .5, 0, 7); c.stroke(); } c.restore(); }
  } else arms().forEach((p, i) => {
    const o = pose(p, G.cur.c), far = p.id === G.cur.arm && (GB.mod(o.a, 6) !== (p.rot || 0) || o.l !== (p.len || 1)); ART.arm(c, p.t, ...at(p.q, p.r), p.rot || 0, p.len || 1, D, { a: moving === p.id ? .3 : 1, no: i + 1 });
    if (far && G.run === 'edit') { c.save(); c.setLineDash([D * .08, D * .08]); ART.arm(c, p.t, ...at(p.q, p.r), o.a, o.l, D, { a: .42, no: i + 1 }); c.restore(); }      // 적는 칸까지 했을 때의 팔
  });
  if ((G.tut || G.demo) && G.run === 'edit') { const r = (nextUp() || {}).r; if (r) { const ps = GB.cellsOf(r, L).map(x => at(...x)); if (isArm(r.t)) ART.arm(c, r.t, ...ps[0], r.rot || 0, r.len || 1, D, { a: .4 }); else { ART.plate(c, r.t, ps, D, { a: .4 }); if (r.w) { c.save(); c.globalAlpha = .45; ART.bead(c, r.w, ...ps[0], D); c.restore(); } } } }      // 힌트: 놓을 부품의 그림자
  if (G.hold && G.hover) { const h = Object.assign({}, G.hold, G.hover), ok = GB.fits(h, G.parts, L), ps = GB.cellsOf(h, L).map(x => at(...x)); if (isArm(h.t)) { c.save(); c.lineWidth = D * .06; c.strokeStyle = ok ? '#8ff0d0' : '#ff5a48'; ART.hex(c, ...ps[0], D * .53); c.stroke(); c.restore(); ART.arm(c, h.t, ...ps[0], h.rot, h.len || 1, D, { a: .75 }); } else { ART.plate(c, h.t, ps, D, { a: .75, bad: !ok }); if (h.w) ART.bead(c, h.w, ...ps[0], D, { a: .85 }); } }
  for (const x of G.fx) { const k = (now - x.t) / 520; if (k < 0 || k > 1) continue; c.save(); c.globalAlpha = 1 - k; c.lineWidth = D * .12 * (1 - k); c.strokeStyle = x.c; c.beginPath(); c.arc(...at(x.q, x.r), D * (.42 + k * (x.big ? 1.4 : .6)), 0, 7); c.stroke(); c.restore(); }
}

// ---------- 조작 ----------
const ACT = {
  lv: b => { const id = b.dataset.id; if (db.how) return start(id); db.how = true; save(); if (id === 'a1') return start(id); how(() => start(id)); }, year: () => start('year'),
  close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; G.ovDone = null; ST.end('quit'); title(); }, how: () => how(), howg: () => how(), hint: () => { ST.hint('귀띔'); hintOv(); }, peek, help: helpOv, dostep: doStep, demo, follow: () => { G.tut = true; G.hold = null; G.sel = 0; G.said = null; G.run = 'edit'; ovClose(); all(); }, tutoff: () => { G.tut = false; ovClose(); all(); },
  refgo: () => { editing(); mark(); G.parts = refOf(G.L).map(p => Object.assign({}, p, { id: ++G.uid })); const a = arms()[0]; G.cur = { arm: a.id, c: GB.prog(a).length }; G.sel = 0; G.hold = null; G.peek = true; G.tut = false; ST.hint('다 놓아 주기'); ovClose(); changed(); },
  again: () => { $('ov').hidden = true; G.ovId = ''; ST.begin('gongbang', { mode: G.L.year ? '해마다 주문' : '주문', name: G.L.n, n: G.L.year ? 23 : G.L.i + 1 }); halt(); },
  item: b => pickUp(b.dataset.t, b.dataset.w || undefined), hx: b => cell(+b.dataset.q, +b.dataset.r), turn, len: lengthen, drop, unhold: () => { G.hold = null; G.said = null; all(); }, undo,
  cmd: b => write(b.dataset.c), tape: b => tapeDo(b.dataset.c), row: b => { G.cur = { arm: +b.dataset.id, c: GB.prog(part(+b.dataset.id)).length }; G.sel = +b.dataset.id; G.said = null; all(); }, tc: b => { if (G.run !== 'edit') return; G.cur = { arm: +b.dataset.id, c: +b.dataset.c }; G.sel = +b.dataset.id; G.said = null; snd('tick', { g: .12 }); all(); },
  dpause: show.pause, dnext: show.next, dspeed: show.speed, dagain: show.again, dquit: show.quit,
  play: () => G.run === 'fail' || G.run === 'win' ? halt() : play(), step: stepOne, speed: () => { db.speed = (db.speed + 1) % SPEED.length; if (G.f < 1) G.t0 = performance.now() - G.f * spd(); save(); ctl(); },
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (G.run !== 'edit') halt(); if (!ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>주문 고르기로 돌아갈까요?</h2><p class="lead2">지금 놓은 기계는 그대로 남습니다.</p><div class="row end"><button class="big" data-act="home" data-k="yes">돌아가기</button><button class="btn" data-act="close" data-k="close">계속 만들기</button></div>'); },
};
let eat = false;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (showing()) { e.preventDefault(); return b && b.closest('.show') ? ACT[b.dataset.act]() : show.pause(); } if (eat) { eat = false; if (b && b.dataset.act === 'hx') return; } if (!b || b.disabled) return; JU.unlock(); music(); if (!['item', 'hx', 'cmd', 'tape', 'turn', 'len', 'drop', 'undo', 'play', 'step', 'tc'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } ACT[b.dataset.act](b); });
// 끌기: 쟁반의 것과 판에 놓인 것을 끌어다 놓는다
const under = e => { const r = $('cv').getBoundingClientRect(), k = r.width / $('board').clientWidth || 1, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k; let best = null, bd = .6; for (const [q, s] of HX.all) { const [u, v] = at(q, s), d = Math.hypot(u - x, v - y) / D; if (d < bd) { bd = d; best = { q, r: s }; } } return best; };
document.addEventListener('pointerdown', e => {
  document.body.classList.remove('keys'); eat = false; if (!G.L || !$('ov').hidden) return; const b = e.target.closest('[data-act="item"],[data-act="hx"]'); if (!b || b.disabled) return;
  if (b.dataset.act === 'item') { const s = part(G.sel); G.drag = { x: e.clientX, y: e.clientY, item: b }; if (s && s.t === 'well' && b.dataset.t === 'well') G.drag = null; } else if (G.run === 'edit' && !G.hold) { const p = partAt(+b.dataset.q, +b.dataset.r); if (p) G.drag = { x: e.clientX, y: e.clientY, p, dq: p.q - +b.dataset.q, dr: p.r - +b.dataset.r }; }
  if (e.pointerType !== 'mouse' && G.drag && b.releasePointerCapture) try { b.releasePointerCapture(e.pointerId); } catch (x) { /* 잡은 적이 없으면 그대로 */ }
}, true);
document.addEventListener('pointermove', e => {
  if (!G.L) return; const g = G.drag, h = under(e);
  if (g && !g.on && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 9) { g.on = true; if (g.item) { const { t, w } = g.item.dataset; if (left(t) > 0) { editing(); G.hold = { t, w: w || undefined, rot: 0, len: 1, prog: isArm(t) ? '' : undefined }; G.sel = 0; all(); } else G.drag = null; } else { G.sel = g.p.id; G.hold = Object.assign({}, g.p); all(); } }
  if (G.hold) { const o = g && g.p && g.on ? h && { q: h.q + g.dq, r: h.r + g.dr } : h; if (JSON.stringify(o) !== JSON.stringify(G.hover)) { G.hover = o; G.dirty = true; } }
});
document.addEventListener('pointerup', e => { const g = G.drag; G.drag = null; if (!g || !g.on || !G.hold) return; eat = true; setTimeout(() => { eat = false; }, 60); const h = G.hover, r = $('board').getBoundingClientRect(), inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (h && inside) { if (!put(h.q, h.r)) { G.hold = null; const s = G.said; all(); G.said = s; bar(); } } else { G.hold = null; if (g.p) { G.sel = g.p.id; drop(); } else all(); } G.hover = null; });
document.addEventListener('pointercancel', () => { G.drag = null; G.hover = null; if (G.hold) { G.hold = null; if (G.L) all(); } });

const rootEl = () => !$('ov').hidden ? $('ovBody') : G.demo ? $('bar') : G.L ? $('scrGame') : $('scrTitle');
function roam(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
const CODE = { KeyW: 'g', KeyS: 'd', KeyQ: '<', KeyE: '>', KeyA: '(', KeyD: ')', KeyR: '+', KeyF: '-', KeyX: '.' };
document.addEventListener('keydown', e => {
  if (showing()) { if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return; const own = (e.key === 'Enter' || e.code === 'Space') && document.activeElement.closest('.show'); if (own) return; e.preventDefault(); if (e.key === 'Escape') show.quit(); else if (!e.repeat && e.code === 'Space') show.pause(); else if (e.key === 'Enter' || e.key === 'ArrowRight') show.next(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) { if (e.code === 'KeyZ' && G.L && $('ov').hidden) { e.preventDefault(); undo(); } return; }
  const ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; document.body.classList.add('keys');
  const inGame = G.L && $('ov').hidden, act = document.activeElement, on = act && act.closest && act.closest('#tray,#board,#hud,#pal,#ctl,#bar');
  if (ar) { e.preventDefault(); if (inGame && !on && G.cur.arm && G.run === 'edit') { if (ar[0]) G.cur.c = Math.max(0, Math.min(MAX - 1, G.cur.c + ar[0])); else { const as = arms(), i = as.findIndex(p => p.id === G.cur.arm) + ar[1]; if (as[i]) G.cur.arm = as[i].id; } G.sel = G.cur.arm; return all(); } return roam(...ar); }      // 아무 단추도 안 짚고 있으면 화살표는 적는 칸을 옮긴다
  if (e.key === 'Escape') { if (!$('ov').hidden) { if (G.ovId !== 'end') { e.preventDefault(); ovClose(); } } else if (G.L) { e.preventDefault(); const f = backFn(); if (f) f(); else ACT.quit(); } return; }
  if (!inGame) return; JU.unlock();
  if (CODE[e.code]) { e.preventDefault(); return write(CODE[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) ACT.play(); } else if (e.code === 'Enter' && !on) { e.preventDefault(); stepOne(); } else if (e.code === 'Backspace') { e.preventDefault(); tapeDo('del'); } else if (e.code === 'Delete') { e.preventDefault(); drop(); } else if (e.code === 'KeyT') turn(); else if (e.code === 'KeyG') lengthen(); else if (e.code === 'KeyZ') undo(); else if (e.code === 'KeyH') helpOv(); else if (e.code === 'Tab') { e.preventDefault(); const b = document.querySelector('#tray button:not(:disabled)'), c = document.querySelector('.hx[data-k="h0,0"]'); if (act && act.closest && act.closest('#tray')) c.focus(); else if (act && act.closest && act.closest('#board')) act.blur(); else b.focus(); }
});
document.addEventListener('focusin', e => { const b = e.target.closest && e.target.closest('.hx'); if (b && G.hold) { G.hover = { q: +b.dataset.q, r: +b.dataset.r }; G.dirty = true; } });

const backFn = () => { if (showing()) return show.quit; if (!$('ov').hidden) return G.ovId === 'end' ? null : ovClose; if (!G.L) return null; if (G.run !== 'edit') return halt; if (G.hold) return ACT.unhold; if (G.sel) return () => { G.sel = 0; G.said = null; all(); }; return null; };
const zoneEl = e => e.closest('#board') ? 'board' : e.closest('#tray') ? 'tray' : e.closest('#hud') ? 'hud' : e.closest('#pal') ? 'pal' : e.closest('#tape') ? 'tape' : e.closest('#ctl') ? 'ctl' : e.closest('#bar') ? 'bar' : e.closest('.foot') ? 'foot' : '';
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.demo ? 'd' + !!G.demo.end : G.L ? 'g' + G.L.id : 't',
  pick: (ls, ctx) => ctx[0] === 'd' ? ls[0] : ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls[0] : ls.find(e => e.closest('#pal') && !e.disabled) || ls.find(e => e.closest('#tray')) || ls[0],
  zone: zoneEl, wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : G.L ? null : $('scrTitle'), swap: () => db.aBelow, note: padNote,
  // 육각 칸은 줄이 반 칸씩 어긋나 있어 이웃을 바로 알려 준다
  dir: (d, el) => {
    // 줄표 첫 줄에서 위로: 바로 위에 가장 가까운 명령 단추로(단추 사이 틈에서 판으로 건너뛰지 않게)
    if (el && d === 3 && el.closest('#tape') && !el.closest('.line').previousElementSibling.querySelector('button')) { const x = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }, x0 = x(el); return [...document.querySelectorAll('#pal button:not(:disabled)')].sort((a, b) => Math.abs(x(a) - x0) - Math.abs(x(b) - x0))[0] || null; }
    if (!el || el.dataset.act !== 'hx') return null; const q = +el.dataset.q, i = +el.dataset.r - HX.top(q), nq = q + (d === 1 ? -1 : d === 2 ? 1 : 0), ni = i + (d === 3 ? -1 : d === 4 ? 1 : 0); return document.querySelector(`.hx[data-k="h${nq},${HX.top(nq) + ni}"]`); },
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); const e = document.querySelector('.padc'); if (e && e.dataset.act === 'hx' && G.hold) { G.hover = { q: +e.dataset.q, r: +e.dataset.r }; G.dirty = true; } }, any: () => { JU.unlock(); music(); },
  back: backFn,
  on: { x: () => { if (showing()) return show.pause(); else if (G.L && $('ov').hidden) ACT.play(); }, y: () => { if (showing()) return show.speed(); else if (G.L && $('ov').hidden) turn(); }, l: () => { if (G.demo) return; if (G.L && $('ov').hidden) undo(); }, r: () => { if (showing()) return show.next(); else if (G.L && $('ov').hidden) stepOne(); }, zl: () => { if (G.demo) return; if (G.L && $('ov').hidden) PD.jump(zoneEl(PD.cur() || $('board')) === 'board' ? 'tray' : 'board', ls => ls.find(e => e.dataset.k === 'h0,0')); }, zr: () => { if (G.demo) return; if (G.L && $('ov').hidden) PD.jump(zoneEl(PD.cur() || $('board')) === 'pal' ? 'tape' : 'pal'); }, plus: () => { if (G.demo) return; if (G.L && $('ov').hidden) helpOv(); }, minus: () => { if (G.demo) return; if ($('ov').hidden) how(); } },
});

function boot(d) { load(d); if (!Number.isInteger(db.speed) || !SPEED[db.speed]) db.speed = 1; if (!Number.isInteger(db.show) || !SHOW[db.show]) db.show = 1; if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx }); title(); if (Q.has('go')) start(Q.get('go')); requestAnimationFrame(draw); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { base = null; G.dirty = true; if (G.L) { tray(); order(); } }); }
addEventListener('resize', () => { base = null; if (G.L) all(); });
Object.assign(GBUI, { start, title, ov, how, peek, hintOv, helpOv, demoOff, nextUp, won, play, stepOne, beat, land, halt, write, all, PAR, refOf, same });
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
