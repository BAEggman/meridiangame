/* 진단 스무고개 — 화면 · 소리 · 조작. 규칙은 core.js(GG), 손맛과 소리는 kit/juice.js(JU), 컨트롤러는 kit/pad.js(PD). */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = GG.load(DATA), R = GG.RULE, KO = D.ko, BK = D.buckets, X = D.all || D.six;      // 길 이름 · 시렁을 찾는 표(總臨床 한 판의 표가 六經 한 판의 것을 다 품는다)
const KEY = 'gogae.v1';
let db = { sound: true, buzz: true, aBelow: false, ch: {}, rx: {}, lvMode: 'auto', lv: {} };      // lvMode: 'auto'(맞춤) 또는 1~5 · lv[장] = 맞춤이 지금 잡고 있는 단
const G = { S: null, busy: false, mark: false, off: {}, ovId: '', ovDone: null, res: null, pulse: GG.pulse([]), front: 0, pt: 0, shown: 0, say: 0 };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const SEAL = '#cf3d2a', BAD = '#2c3d68', BRASS = ['#f6e3a4', '#cfa84f', '#8c6c26'];

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (db.lvMode !== 'auto' && !(db.lvMode >= 1 && db.lvMode <= GG.TOP)) db.lvMode = 'auto'; if (!db.lv || typeof db.lv !== 'object') db.lv = {};
  delete db.padSwap;                                    // 예전 판의 값. 패드 이름을 보고 뒤집어 읽던 때의 것이라 뜻이 달라졌으므로 지운다
  if (d && d.db) db = Object.assign(db, d.db);
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } }

const names = a => a.map(x => `<b>${esc(x)}</b>`).join(' · ');
const reads = a => a.map(x => KO[x] || '').join(' · ');
const hk = x => `<b>${esc(x)}</b><i>${esc(KO[x] || '')}</i>`;
const cellNote = b => JU.note(5 + D.bi[b]);            // 칸마다 제 음이 있다: 열두 칸이 다섯 음 음계로 두 옥타브 남짓

// ---------- 난이도 ----------
// 주소에 lv 가 있으면 그 단(검사 · 사진용), 단을 직접 골랐으면 그 단, 맞춤이면 장마다 따로 잡힌 단. 맞춤은 1단에서 시작한다(예전 규칙으로 이미 뗀 장은 3단에서)
const fixedLv = () => Q.has('lv') ? GG.level(Q.get('lv')).n : db.lvMode === 'auto' ? 0 : GG.level(db.lvMode).n;
const autoLv = ch => { const r = db.ch[ch.id]; return GG.level(db.lv[ch.id] || (r && r.pass ? 3 : 1)).n; };
const lvOf = ch => fixedLv() || autoLv(ch);
const lvName = n => `${n}단 ${GG.level(n).name}`;
const lvText = L => `약장에 ${L.cand ? `서랍 ${L.cand}개만` : '그 장의 서랍 전부'} · ${L.free ? `차트 ${L.free}칸이 거저 열려 있음` : '차트는 다 비어 있음'} · 스승 ${L.why ? `구슬 ${L.why}알` : '거저'} · 의서 ${L.book ? `구슬 ${L.book}알` : '거저'} · 평판 ${L.rep}`;
function drawLv() {
  const m = fixedLv();
  $('lvRow').innerHTML = '<span class="lbl">난이도</span>' + [0].concat(GG.LEVELS.map(L => L.n)).map(n => `<button class="pill lv" data-act="lv" data-lv="${n || 'auto'}" data-k="lv${n}" aria-pressed="${n === m}">${n ? lvName(n) : '맞춤'}</button>`).join('');
  $('lvNote').innerHTML = m ? `<b>${lvName(m)}</b> · ${lvText(GG.level(m))}${m === GG.TOP ? ' (본디 규칙)' : ''}` : `<b>맞춤</b> · 장마다 1단에서 시작한다. 하루에 ${R.pass}냥을 넘기면 다음 날 한 단 오르고, 문을 닫거나 ${Math.ceil(R.pass * GG.FIT.down)}냥을 못 벌면 한 단 내린다. 지금 단은 장 이름 옆에 적혀 있다.`;
}
function drawChapters() {
  const m = fixedLv();
  $('chapters').innerHTML = D.chapters.filter(ch => ch.six).concat(D.chapters.filter(ch => !ch.six)).map(ch => {      // 六經 한 판 · 總臨床 한 판이 맨 앞
    const r = db.ch[ch.id], top = r && (r.top || (r.pass ? GG.TOP : 0));
    return `<li${ch.six ? ' class="six"' : ''}><button class="chap${r && r.pass ? ' done' : ''}" data-ch="${ch.i}" data-k="ch${ch.i}"><span class="sub">${esc(ch.sub)}</span><b>${esc(ch.title)}</b><span class="n">${m ? '' : `<em class="lvtag">${lvName(autoLv(ch))}</em> · `}${ch.six ? `시렁 ${ch.X.shelves.length} · ` : ''}서랍 ${ch.cases.length}</span><span class="rec">${ch.all ? '총임상 · 傷寒과 溫病이 한 진료소에 · 病歷을 읽고 經이나 병부터 짚는다 · ' : ch.six ? '太陽에서 厥陰까지 · 病歷을 읽고 經부터 짚는다 · ' : ''}${r && r.days ? `${r.days}일 · 최고 ${r.best}냥${r.pass ? ' · 뗌' : top ? ` · ${top}단 통과` : ''}` : '첫날은 의서가 거저'}</span></button><button class="mini" data-bookch="${ch.i}" data-k="bk${ch.i}" aria-label="${esc(ch.title)} 의서 읽기">의서</button></li>`;
  }).join('');
}

// ---------- 처음 화면 ----------
function title() {
  ST.end('quit');                                          // 하루를 마감하기 전에 나오면 그만둔 판으로 남는다
  pulseStop(); G.S = null; G.busy = false; JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; G.ovId = '';
  drawLv(); drawChapters();
  $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  PD.note(); PD.sync();
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추나 스틱으로 옮기고 <b>A</b> 묻기 · 서랍 열기 · <b>B</b> 창 닫기 · <b>X</b> 서랍 제쳐 두기 · <b>Y</b> 스승께 여쭙기 · <b>L</b> 차트로 · <b>R</b> 약장으로 · <b>+</b> 의서 · <b>−</b> 놀이법. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${st.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${st.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 누른다.`;
}

// ---------- 하루 시작 ----------
function start(ci) {
  JU.unlock();
  const ch = D.chapters[ci], rec = db.ch[ch.id], seed = Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  G.S = GG.day(ci, seed, db, { freeBook: !(rec && rec.days), lv: lvOf(ch) });
  ST.begin('gogae', { mode: ch.sub || '진료', name: ch.title, n: ch.six ? 0 : ci + 1 });      // 한의카드 플레이 통계(../kit/stats.js): 하루가 한 판
  G.shown = 0; G.busy = false; JU.rush = false;
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  $('beads').innerHTML = Array.from({ length: R.beads }, () => '<span class="bead"></span>').join('');
  JU.play('drum', { f: 88, g: .6 }); JU.play('whoosh', { up: true, g: .16 }); JU.feel('drum');
  enter();
}

// ---------- 그리기 ----------
function setBeads() {
  const S = G.S, n = S.beads;
  Array.from($('beads').children).forEach((b, i) => b.classList.toggle('gone', i >= n));
  $('beadN').textContent = n; $('rod').classList.toggle('low', n <= 3);
}
const drawRep = () => { $('hudRep').innerHTML = '<span class="lbl">평판</span>' + Array.from({ length: G.S.L.rep }, (_, i) => `<i class="${i < G.S.rep ? '' : 'lost'}"></i>`).join(''); };
const runHTML = S => S.streak > 0 ? `<span class="run" id="runN">연속 <b>${S.streak}</b></span>` : '';
function drawHud() {
  const S = G.S, ch = GG.chapter(S);
  $('hudCh').innerHTML = `${esc(ch.title)} <small class="lvtag">${S.lv}단<span class="nm"> ${S.L.name}</span></small>`;
  $('hudWho').textContent = `환자 ${Math.min(S.pos + 1, S.queue.length)} / ${S.queue.length}`;
  drawRep();
  $('coinN').textContent = G.shown;
  $('btnBook').innerHTML = `의서${S.phase === 'ask' && GG.bookCost(S) ? `<small> 구슬 ${GG.bookCost(S)}</small>` : ''}<kbd class="padonly">+</kbd>`;
  setBeads();
}
function drawWho() {
  const S = G.S, t = GG.truth(S), ch = GG.chapter(S);
  $('whoText').innerHTML = `<b>환자 ${S.pos + 1}</b> / ${S.queue.length}` + (S.cur.again ? ` <span class="tag">${S.cur.note && S.cur.note.mis ? '병이 옮아가 다시 옴' : '덧나서 다시 옴'}</span>` : '') + (ch.free ? ' ' + t.dis.map(d => `<span class="dis">${esc(d)}</span> ${esc(KO[d] || '')}`).join(' ') : '') + ' ' + runHTML(S);
}
function cellHTML(b, st) {
  const body = !st.open && !st.late ? '<span class="q">묻기</span>' : st.signs.length ? st.signs.map(s => `<span class="sg">${hk(s)}</span>`).join('') : '<span class="none">별말 없음</span>';
  return `<span class="lab"><b>${b.han}</b>${b.ko}</span>${body}`;
}
function drawChart() {
  const S = G.S, v = GG.chart(S), t = GG.truth(S), end = S.phase === 'verdict', diff = G.res && !G.res.ok ? G.res.diff.map(x => x.b) : [];
  $('chart').innerHTML = BK.map(b => {
    const c = v[b.id], late = end && !c.open;
    return `<button class="cell${c.open ? ' open' : ''}${late ? ' late' : ''}${(late ? t.cells[b.id] : c.signs).length > 2 ? ' many' : ''}${diff.indexOf(b.id) >= 0 ? ' diff' : ''}" data-b="${b.id}" data-k="c-${b.id}" aria-label="${b.han} ${b.ko}">${cellHTML(b, { open: c.open, late, signs: late ? t.cells[b.id] : c.signs })}</button>`;
  }).join('');
}
function whyHTML(t) {
  return (t.why.length ? `${names(t.why)} ${esc(reads(t.why))}` : '') + (t.cure.length ? `<span class="to">治</span>${names(t.cure)} ${esc(reads(t.cure))}` : '');
}
function drawWhy() {
  const S = G.S, cur = S.cur;
  $('btnWhy').disabled = S.phase !== 'ask' || cur.why || S.beads < GG.whyCost(S);
  $('btnWhy').innerHTML = `스승께 병증 여쭙기<small>${GG.whyCost(S) ? `구슬 ${GG.whyCost(S)}` : '거저'}</small><kbd class="padonly">Y</kbd>`;
  $('whyOut').innerHTML = cur.why ? whyHTML(GG.truth(S)) : '';
  $('whyRow').classList.toggle('told', cur.why);
}
function drawDrawers() {
  const S = G.S, ch = GG.chapter(S), end = S.phase === 'verdict';
  $('drawers').innerHTML = GG.cands(S).map(c => `<button class="drawer${G.off[c.i] && !end ? ' off' : ''}${end ? (c.i === S.cur.c ? ' right' : c.i === S.cur.picked ? ' pulled' : ' dim') : ''}" data-d="${c.i}" data-k="d${c.i}"${end ? ' disabled' : ''}><b>${c.rx.map(esc).join('<br>')}</b><i>${esc(reads(c.rx))}</i></button>`).join('');
  $('drawers').classList.toggle('marking', G.mark && !end);
  $('btnMark').setAttribute('aria-pressed', G.mark ? 'true' : 'false'); $('btnMark').disabled = end;
  note();
}
function note(msg, ms) {
  clearTimeout(G.say);
  const S = G.S, seat = S && S.six && S.cur && !S.cur.shelf, base = !S ? '' : S.phase === 'verdict' ? '' : G.mark ? '제쳐 둘 서랍을 누른다' : seat ? (GG.chapter(S).all ? '病歷을 읽고 經이나 병을 짚는다. 맞아야 서랍이 열린다' : '病歷을 읽고 經을 짚는다. 맞아야 서랍이 열린다') : S.beads < R.ask ? '구슬이 떨어졌다. 서랍을 열어야 한다' : '알겠으면 서랍을 연다';
  $('cabNote').textContent = msg || base;
  if (msg) { JU.punch($('cabNote'), { s: 1.08 }); G.say = setTimeout(() => note(), ms || 2200); }
}
// ---------- 六經 한 판: 病歷 쪽지 · 六經 판 ----------
const shHan = id => id === '?' ? '여러 經' : id === 'bz' ? '太陽 變證' : GG.shelf(id).side === 'w' ? GG.shelf(id).han : GG.shelf(id).han + '病';
const wayKo = w => { const o = X.ways.find(x => x.han === w); return o ? o.ko : ''; };
const waySay = w => { const o = X.ways.find(x => x.han === w); return o ? o.say : ''; };
// 쪽지에는 앞 經 · 까닭 · 길 이름 가운데 그 단에서 보여 주는 것만 적힌다. 經을 맞게 짚으면 가려진 것이 마저 적힌다
// 溫病 환자의 쪽지에는 앓기 시작한 철(늘) + 유형(新感 · 伏邪) · 성질(溫熱 · 濕熱)이 적힌다
function drawHist(pop) {
  const S = G.S, el = $('hist'), v = S && S.cur ? GG.noteView(S) : null;
  el.hidden = !v; if (!v) return;
  const open = !!S.cur.shelf || S.phase === 'verdict', from = open ? v.from : v.seen;
  const path = (v.warm ? `<b class="ft">${esc(v.season)}</b><span class="when">에 앓기 시작</span>` : from.length ? from.map(f => `<b class="ft">${esc(shHan(f))}</b>`).join('<i class="plus">+</i>') : '<b class="ft none">앞선 병 없음</b>') + `<i class="arr">→</i><b class="ft now${open ? ' on' : ''}">${open ? esc(shHan(v.to)) : '?'}</b>`;
  const wl = v.warm ? '유형' : '길';
  const cause = v.show !== 'way' || open ? `<span class="cz">${v.mine ? `<em class="mine">내가 연 ${esc(v.by)}</em>` : ''}${esc(v.cause)}</span>` : '';
  const way = v.show !== 'cause' || open ? `<span class="wy${open && v.show === 'cause' ? ' new' : ''}"><em>${wl}</em><b>${esc(v.way)}</b><i>${esc(wayKo(v.way))}</i></span>` : `<span class="wy q"><em>${wl}</em><b>?</b></span>`;
  el.innerHTML = `<span class="lab">病歷</span><span class="path">${path}</span>${way}${cause}`;
  if (pop) { JU.punch(el.querySelector('.now'), { s: 1.35 }); const w = el.querySelector('.wy.new'); if (w) JU.enter(w, { y: 0, s: 1.4, ms: 220 }); }
}
function drawSeats() {
  const S = G.S, el = $('seats'); el.hidden = !(S && S.six); $('cab').classList.toggle('six', !!(S && S.six)); $('cab').classList.toggle('all', !!(S && GG.chapter(S).all)); $('desk').classList.toggle('six', !!(S && S.six)); if (el.hidden) return;
  const cur = S.cur, end = S.phase === 'verdict', t = GG.truth(S);
  const XS = GG.chapter(S).X.shelves, all = GG.chapter(S).all, YL = { '陽': '三陽', '陰': '三陰' };
  const grp = yy => { const ss = XS.filter(s => s.yy === yy); return `<div class="yy${ss.some(s => cur.shelf === s.id || (end && t.shelf === s.id)) ? ' has' : ''}" style="flex:${ss.length} 1 0"><span class="yl">${YL[yy] || yy}</span>${ss.map(s => {
    const on = cur.shelf === s.id || (end && t.shelf === s.id), x = !!cur.tried[s.id], out = cur.seats.indexOf(s.id) < 0;
    return `<button class="seat${on ? ' on' : ''}${x ? ' x' : ''}${out ? ' out' : ''}${s.han.length > 2 ? ' long' : ''}" data-seat="${s.id}" data-k="s-${s.id}"${on || x || out || end || cur.shelf ? ' disabled' : ''} aria-label="${s.han} ${s.ko}"><b>${s.han}</b><i>${s.ko}</i><small>${s.feat ? s.feat.map(f => `<span>${esc(f)}</span>`).join('') : esc(s.nat)}</small></button>`;
  }).join('')}</div>`; };
  // 六經 한 판은 三陽 · 三陰 두 줄. 總臨床 한 판은 傷寒 한 줄(三陽 + 三陰) · 溫病 한 줄(溫熱 + 濕熱)이고, 좁은 화면에서는 네 줄로 접힌다
  el.innerHTML = all ? `<div class="yrow">${grp('陽')}${grp('陰')}</div><div class="yrow">${grp('溫熱')}${grp('濕熱')}</div>` : grp('陽') + grp('陰');
  el.classList.toggle('all', all);
  el.classList.toggle('open', !!cur.shelf || end);
}
// 휴대폰에서는 책상(차트 + 약장)이 굴러간다: 새 환자가 오면 위로, 서랍이나 판정 쪽지가 나오면 아래로 옮겨 준다. 굴릴 것이 없으면 아무 일도 없다
function deskTo(low) { const d = $('desk'); d.scrollTop = low ? d.scrollHeight : 0; }
function drawAll() { drawHud(); drawWho(); drawHist(); drawChart(); drawWhy(); drawSeats(); drawDrawers(); }
// 經을 짚는다: 맞으면 시렁이 열리고 서랍이 쏟아진다. 틀리면 구슬이 튄다
function seatPick(id) {
  const S = G.S; if (!S || !S.six || S.phase !== 'ask' || G.busy) return;
  if (!GG.canSeat(S, id)) { JU.play('rim', { g: .16 }); JU.feel('tap'); return; }
  const r = GG.seat(S, id), sh = GG.shelf(id), el = $('seats').querySelector(`[data-seat="${id}"]`);
  if (r.ok) {
    JU.play('slide', { g: .3 }); JU.play('wood', { f: JU.note(7), g: .4, at: .05 }); JU.play('run', { notes: [5, 9, 12], at: .1, gap: .06, g: .16 }); JU.feel('press'); JU.feel('slide', { at: .05 });
    drawHist(true); drawSeats(); drawDrawers(); drawHud(); deskTo(true);
    Array.from($('drawers').children).forEach((d, i) => JU.enter(d, { y: -10, s: .94, ms: 170, delay: 40 + i * 24 }));
    if (r.peek) { G.shown = S.coins; $('coinN').textContent = G.shown; const m = JU.mid($('seats').querySelector('.seat.on')); JU.float(m.x, m.y - 24 * JU.unit(), `한눈에 +${r.peek}냥`, { rise: 150 }); JU.play('coin', { g: .2, at: .16 }); JU.feel('coin', { at: .16 }); }
    note(sh.side === 'w' ? `맞다, ${sh.han}. 서랍을 연다` : `${sh.han}${id === 'bz' ? '' : '病'}이 맞다. 서랍을 연다`);
    PD.sync(); return;
  }
  JU.play('thud', { g: .42 }); JU.feel('deny'); JU.shake($('cab'), { power: r.yy ? 5 : 9, ms: 220 }); if (el) JU.punch(el, { s: .9 });
  if (r.cost) { JU.play('clack', { g: .22, at: .04 }); JU.shake($('rod'), { power: 4 }); JU.punch($('beadN'), { s: 1.25, ms: 180 }); }
  const gang = sh.side === 'w' ? ` ${sh.han}: ${sh.season} · ${sh.type} · ${sh.yy}.` : sh.gang.length ? ` ${sh.han}病의 提綱은 ${sh.gang.slice(0, sh.id === 'ti' || sh.id === 'gy' ? 4 : 9).join(' ')}.` : '';
  const mineW = GG.shelf(GG.truth(S).shelf).side === 'w';
  if (r.closed) { pulseStop(); G.res = { ok: false, truth: GG.truth(S), picked: null, diff: [], earn: 0, bonus: 0, back: false, over: true, shut: true }; drawAll(); $('sheet').classList.add('done'); showSlip(G.res); PD.sync(); return; }
  drawSeats(); drawHud(); drawWho(); drawWhy();
  note(`${!r.side ? '傷寒과 溫病부터 다르다' : mineW ? (r.yy ? '溫熱 · 濕熱은 맞았다. 병이 다르다' : '溫熱 · 濕熱부터 다르다') : r.yy ? '陰陽은 맞았다. 經이 다르다' : '陰陽부터 다르다'} · ${r.cost ? `구슬 −${r.cost}` : '구슬이 없어 평판 −1'}.${gang}`, 5200);
  PD.sync();
}

// ---------- 맥박(놀이 내내 깔리는 박) ----------
// 맥 칸을 묻기 전에는 보통 맥이 뛴다. 물으면 그 환자의 맥으로 바뀌고 네 번은 크게 들린다.
function dot() {
  const p = $('pulse'); if (!p || JU.fast || !p.animate) return;
  p.animate([{ transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(207,61,42,.55)' }, { transform: `scale(${1 + .3 * Math.min(1.6, G.pulse.g)})`, boxShadow: `0 0 0 ${9 * JU.unit()}px rgba(207,61,42,0)`, offset: .28 }, { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(207,61,42,0)' }], { duration: 300 });
}
// 맥이 손에 뛴다(맥 칸을 물은 뒤 크게 들리는 네 번). 二十八脈 게임과 같은 결이다: 弦은 시위처럼 곧고 팽팽하게 · 緊은 꼰 밧줄이 왼손 오른손을 번갈아 튕기고 · 滑은 구슬이 또르르 구른다. 뜬 맥(浮)은 가벼운 결로, 깊은 맥(沈)은 묵직한 결로
function throb(p) {
  const { H, G: seeds, U, WAVE } = GR.bits, d = p.depth === undefined ? .5 : p.depth, lo = .06 + d * .9, k = Math.min(1.3, p.g || 1), a = v => Math.min(1, v * k);
  JU.touch(p.string ? [H(0, a(.55), { d: 4, lo: lo * .3, snap: .9 }), U(4, 300, { a: a(.62), lo: lo * .8, env: [[0, 1], [.85, .8], [1, 0]] })]
    : p.tight >= 1 ? [0, 42, 84, 126, 168].map((t, i) => H(t, a(.74 - i * .06), { d: 11, lo, snap: .5, pan: i % 2 ? 1 : -1 }))
    : p.roll ? [seeds(0, 270, { n: 12, a: a(.56), d: 8, lo: [lo * .4, Math.min(1, lo * 1.3)], wild: 0, jit: 0, pace: .8, env: 'bell', pan: [-1, 1] })]
    : [U(0, 170 + d * 60, { a: a(.68), lo, env: WAVE })], {}, 'throb');
}
const audible = () => !!(JU.A && !JU.muted && JU.A.ctx.state === 'running');
function pulseStart() {
  pulseStop(); if (JU.fast) return;
  const p = G.pulse, skip = i => p.skip && i % p.skip === p.skip - 1;
  JU.bed.start((A, t, i) => {
    if (skip(i)) return;
    const f = G.front > 0; if (f) G.front--;
    JU.SFX.beat(A, t, { depth: p.depth, tight: p.tight, string: p.string, roll: p.roll, g: Math.min(.7, (f ? .5 : .17) * p.g) });
    if (f) setTimeout(throb, Math.max(0, (t - A.ctx.currentTime) * 1000), p);
  }, p.bpm, i => { if (!skip(i)) dot(); });
  let i = 0; G.pt = setInterval(() => { if (!audible() && !skip(i++)) { dot(); if (G.front > 0) { G.front--; throb(p); } } }, 60000 / p.bpm);      // 소리가 꺼져 있어도 점은 뛴다
}
function pulseStop() { JU.bed.stop(); if (G.pt) { clearInterval(G.pt); G.pt = 0; } }

// ---------- 환자가 들어온다 ----------
function enter() {
  const S = G.S; G.off = {}; G.mark = false; G.res = null; G.busy = false; JU.rush = false;
  $('slip').hidden = true; $('stamp').className = ''; $('stamp').textContent = ''; $('sheet').classList.remove('done');
  drawAll(); deskTo(false);
  JU.play('bell'); JU.play('paper', { at: .06 }); JU.feel('bell', { at: .08 });      // 아침의 북(첫 환자와 같은 때에 난다)이 손에서 묻히지 않게 조금 뒤에
  JU.enter($('who'), { x: -26, y: 0, ms: 240 });
  Array.from($('chart').children).forEach((c, i) => JU.enter(c, { y: 0, s: .97, ms: 160, delay: 20 + i * 14 }));
  G.pulse = GG.pulse(S.cur.asked.maek ? GG.truth(S).cells.maek : []); G.front = 0;
  pulseStart();
  PD.sync();
}

// ---------- 묻는다 ----------
function ask(b) {
  const S = G.S; if (!S || S.phase !== 'ask') return;
  if (S.cur.asked[b]) { JU.play('rim', { g: .16 }); JU.feel('tap'); return; }
  if (!GG.canAsk(S, b)) { JU.play('thud', { g: .3 }); JU.feel('deny'); JU.shake($('rod'), { power: 5 }); note(S.six && !S.cur.shelf ? '구슬이 떨어졌다. 經을 짚어야 한다' : '구슬이 떨어졌다. 서랍을 열어야 한다'); return; }
  const r = GG.ask(S, b), bk = BK[D.bi[b]], el = $('chart').querySelector(`[data-b="${b}"]`);
  // 누른 순간: 목탁(그 칸의 음) + 구슬이 튕겨 나가는 딱 + 칸이 눌린다. 기다리지 않는다
  JU.play('wood', { f: cellNote(b), g: .42 }); JU.play('clack', { g: .2, at: .028, f: 1500 }); JU.feel('press');
  setBeads(); JU.punch($('beadN'), { s: 1.25, ms: 180 });
  el.classList.add('open'); el.classList.toggle('many', r.signs.length > 2); el.innerHTML = cellHTML(bk, { open: true, signs: r.signs });
  JU.squash(el, { k: .05, ms: 200 });
  // 증상은 맥박을 잘게 나눈 칸에 맞춰 하나씩 적힌다(줄 뜯는 소리가 한 음씩 올라간다)
  const g = JU.bed.grid(), base = 5 + D.bi[b];
  if (!r.signs.length) { JU.play('rim', { t: g.t, at: g.ms / 1000, g: .2 }); JU.enter(el.querySelector('.none'), { delay: g.ms, y: 0, s: .9, ms: 160 }); }
  else Array.from(el.querySelectorAll('.sg')).forEach((sg, j) => {
    const d = g.ms + j * g.step;
    JU.play('pluck', { t: g.t ? g.t + j * g.step / 1000 : 0, at: d / 1000, f: JU.note(base + j * 2), g: .27, dur: .5 });
    JU.play('brush', { t: g.t ? g.t + j * g.step / 1000 : 0, at: d / 1000, g: .1, dur: .09 }); JU.feel('tap', { at: d / 1000 });      // 증상 하나가 적힐 때마다 손끝에 톡
    JU.enter(sg, { delay: d, y: 7, s: .8, ms: 190 });
  });
  if (b === 'maek') { G.pulse = GG.pulse(r.signs); G.front = 4; pulseStart(); }
  drawWhy(); drawHud(); note();
}
function askWhy() {
  const S = G.S; if (!S || S.phase !== 'ask' || S.cur.why) return;
  if (!GG.canWhy(S)) { JU.play('thud', { g: .3 }); JU.feel('deny'); JU.shake($('rod'), { power: 5 }); note(`구슬이 ${GG.whyCost(S)}알은 있어야 여쭐 수 있다`); return; }
  GG.why(S); ST.hint('스승');
  JU.play('wood', { f: JU.note(3), g: .4 }); JU.play('brush', { at: .05, g: .22, dur: .3 }); JU.feel('press'); JU.feel('brush', { at: .06 }); JU.play('pluck', { at: .12, f: JU.note(2), g: .26, dur: .9, vib: 5 }); JU.play('pluck', { at: .3, f: JU.note(5), g: .22, dur: .9, vib: 5 });
  drawWhy(); drawHud(); note();
  JU.enter($('whyOut'), { x: -10, y: 0, ms: 260 });
  PD.sync();
}
function toggleOff(di) {
  const S = G.S; if (!S || S.phase !== 'ask') return;
  G.off[di] = !G.off[di]; JU.play(G.off[di] ? 'clack' : 'tick', { g: .2 }); JU.feel('tap');
  drawDrawers(); PD.sync();
}

// ---------- 서랍을 연다 → 도장 ----------
// 차례: 서랍이 밀려 나온다(맥박이 멎는다) → 숨 한 번 → 도장이 떨어져 꽂힌다(쾅 · 멈칫 · 흔들림) → 가락과 엽전 → 풀이 쪽지.
async function pick(di) {
  const S = G.S; if (!S || S.phase !== 'ask' || G.busy) return;
  G.busy = true; JU.rush = false;
  const st0 = S.streak, res = GG.pick(S, di), ok = res.ok, el = $('drawers').querySelector(`[data-d="${di}"]`), stamp = $('stamp');
  G.res = res;
  { // 통계의 열쇠: rx/처방 = 이 증상 묶음의 처방. 스승 · 의서를 썼거나 덧나서 다시 온 환자는 도움으로 남는다
    const t = res.truth, k = ['rx/' + t.key, `${(t.why.length ? t.why : t.signs.slice(0, 3)).join(' · ')} → ${t.main}`];
    ST.ask({ right: ok ? [k] : [], wrong: ok ? [] : [k], hint: !!S.cur.helped, q: t.signs.join(' · '), a: res.picked.main }); }
  pulseStop();
  JU.play('slide', { g: .34 }); JU.feel('slide', { on: document.querySelector('.padc') });
  Array.from($('drawers').children).forEach(d => d.classList.add(d === el ? 'pulled' : 'dim'));
  await JU.wait(250);
  stamp.textContent = ok ? '效' : '誤'; stamp.className = 'on' + (ok ? '' : ' bad');
  JU.play('whoosh', { g: .14, dur: .13 });
  const sl = JU.slam(stamp, { ms: 165, from: 2.8 }); if (sl) sl.onfinish = () => sl.cancel();      // 끝 모습은 CSS 와 같다. 붙들고 있지 않아야 뒤에 작게 물러날 수 있다
  await JU.wait(160);
  if (!ok) JU.play('thud', { g: .55, at: .01 });
  await JU.bang(stamp, { color: ok ? SEAL : BAD, colors: ok ? [SEAL, '#7d1f18', '#e9b9a8'] : [BAD, '#141c33', '#9aa7cf'], shake: $('desk'), power: ok ? 8 : 12, feel: ok ? 'stamp' : 'stampBad', g: ok ? 1 : .8 });
  drawChart(); drawSeats(); drawDrawers(); drawWhy(); drawHist();
  drawRep();
  if (ok) {
    // 맞혔다: 밝은 가락. 연속이 길수록 한 음씩 높은 데서 시작하고 음이 하나 더 붙는다
    const up = Math.min(4, S.streak), notes = [5, 7, 9].map(n => n + up).concat(up > 1 ? [12 + up] : []);
    JU.play('run', { notes, at: .06, gap: .07 });
    if (S.streak > st0) { drawWho(); JU.punch($('runN'), { s: 1.45 }); }
  } else {
    JU.play('run', { notes: [7, 5, 3], dark: true, inst: 'pluck', gap: .12, at: .16, g: .17 });
    drawWho(); const lost = $('hudRep').querySelectorAll('i')[S.rep]; if (lost) { JU.punch(lost, { s: 1.6, ms: 300 }); JU.play('pop', { at: .1, f: 300, g: .2 }); }
    JU.shake($('sheet'), { power: 6, ms: 240, rot: .6 });
  }
  await JU.wait(ok ? 230 : 380);
  stamp.classList.add('tucked'); $('sheet').classList.add('done');
  showSlip(res);
  if (ok) earn(stamp, res.earn);
  G.busy = false; PD.sync();
  if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
}
// 엽전이 도장에서 날아와 쌓인다. 한 닢 닿을 때마다 소리 하나 · 숫자 하나
function earn(from, n) {
  const to = $('hudCoins'), S = G.S;
  const land = i => { if (G.S !== S) return; if (G.shown < S.coins) G.shown++; $('coinN').textContent = G.shown; JU.play('coin', { i, g: .2 }); JU.feel('coin'); JU.punch($('coinN'), { s: 1.3, ms: 140 }); };
  if (JU.fast || JU.calm || !from.animate) { G.shown = S.coins; $('coinN').textContent = G.shown; JU.play('coin'); return; }
  const a = JU.mid(from), b = JU.mid(to);
  JU.float(a.x, a.y - 30 * JU.unit(), `+${n}냥`, { rise: 190 });
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'flycoin'; document.body.appendChild(c);
    const u = JU.unit(), h = 7 * u, dx = (Math.random() - .5) * 90 * u, dy = (-30 - Math.random() * 60) * u;      // 엽전의 반 너비 · 튀는 거리도 화면 배율만큼
    const an = c.animate([{ transform: `translate(${a.x - h}px,${a.y - h}px) scale(.3)`, opacity: 0 }, { transform: `translate(${a.x - h + dx}px,${a.y - h + dy}px) scale(1.15)`, opacity: 1, offset: .32 }, { transform: `translate(${b.x - h}px,${b.y - h}px) scale(.7)`, opacity: 1 }], { duration: 430, delay: 60 + i * Math.max(34, 62 - i * 3), easing: 'cubic-bezier(.45,0,.65,1)', fill: 'both' });
    an.onfinish = () => { c.remove(); land(i); };
  }
}
function showSlip(res) {
  const S = G.S, t = res.truth, p = res.picked, sl = $('slip'), ch = GG.chapter(S);
  let h = `<h2><span class="verd">${res.ok ? '맞혔다' : '틀렸다 · 맞는 약'}</span>${names(t.rx)} <i>${esc(reads(t.rx))}</i></h2>`, foot = '';
  if (t.why.length) h += `<p class="ln"><em>병증</em>${names(t.why)} ${esc(reads(t.why))}</p>`;
  if (t.cure.length) h += `<p class="ln"><em>치법</em>${names(t.cure)} ${esc(reads(t.cure))}</p>`;
  const nv = S.six ? GG.noteView(S) : null;
  if (nv) h += `<p class="ln road"><em>${nv.warm ? '병' : '온 길'}</em>${nv.warm ? `<b>${esc(nv.season)}</b>에 앓기 시작 · ${esc(GG.shelf(nv.to).yy)}` : nv.from.length ? nv.from.map(f => `<b>${esc(shHan(f))}</b>`).join(' + ') : '<b>앞선 병 없음</b>'} → <b>${esc(shHan(nv.to))}</b> · <b class="wayn">${esc(nv.way)}</b> ${esc(wayKo(nv.way))} <span class="say">${esc(waySay(nv.way))}</span></p><p class="ln"><em>속내</em>${esc(nv.more)} <span class="src">${esc(nv.src)}</span></p>`;
  if (res.shut) {
    h += '<p class="ln">經을 짚지 못한 채 구슬도 평판도 다 떨어졌다.</p>'; foot = '<p class="ln">평판을 다 잃어서 오늘은 문을 닫는다.</p>';
  } else if (!res.ok) {
    const sameDis = !ch.free || t.dis.some(d => p.dis.indexOf(d) >= 0);
    if (!sameDis) h += `<p class="ln">병부터 다르다. 이 환자는 ${names(t.dis)}, 네가 연 ${names(p.rx.slice(0, 1))}은 ${names(p.dis)}의 약이다.</p>`;
    const cellTxt = a => a.length ? a.map(s => `<b>${esc(s)}</b>`).join(' ') : '';
    h += `<table><tr><th>갈리는 칸</th><th>이 환자</th><th>${esc(p.rx[0])}이라면</th></tr>${res.diff.slice(0, 6).map(x => `<tr><th>${BK[D.bi[x.b]].han} ${BK[D.bi[x.b]].ko}</th><td class="${x.a.length ? '' : 'no'}">${cellTxt(x.a) || '없음'}</td><td class="${x.x.length ? '' : 'no'}">${cellTxt(x.x) || '없음'}</td></tr>`).join('')}</table>`;
    if (res.turn) h += `<p class="ln turn"><em>잘못 다스림</em>${esc(res.turn.text)} ${esc(res.turn.more)} <span class="src">${esc(res.turn.src)}</span></p>`;
    foot = `<p class="ln">평판이 하나 깎였다.${S.rep <= 0 ? ' 다 잃어서 오늘은 문을 닫는다.' : res.turn ? ' <b>병이 옮아갔다.</b> 이 환자는 다른 병이 되어 하루 끝에 다시 온다.' : res.back ? ' 이 환자는 덧나서 하루 끝에 다시 온다.' : ''}</p>`;
  } else {
    foot = `<p class="gain">약값 <span class="plus">+${res.earn - res.bonus}냥</span>${res.bonus ? `연속 덤 <span class="plus">+${res.bonus}냥</span>` : ''}${S.cur.helped ? `<small>${res.again ? '다시 온 환자는 연속에 안 든다' : '도움을 받아 맞힌 것은 연속에 안 든다'}</small>` : ''}</p>`;
  }
  h += '<p class="ln">차트의 흐린 글씨는 묻지 않은 칸이다.</p>';
  sl.className = res.ok ? '' : 'bad';
  sl.innerHTML = `<div id="slipBody">${h}</div><div id="slipFoot"><button class="big" id="btnNext" data-act="next" data-k="next">${GG.gangDue(S) ? (GG.shelf(t.shelf).side === 'w' ? '衛氣營血 가리기' : '提綱 가리기') : res.over ? '하루 마감' : '다음 환자'}<kbd class="padonly">A</kbd></button>${foot}</div>`;
  sl.hidden = false; $('slipBody').scrollTop = 0; deskTo(true);
  JU.enter(sl, { y: 46, ms: 230, s: 1 }); JU.play('paper', { g: .22 }); JU.feel('page');
  if (!PD.on) { const nb = $('btnNext'); if (nb && nb.focus) nb.focus({ preventScroll: true }); }
}
function next() {
  const S = G.S; if (!S || S.phase !== 'verdict' || G.busy) return;
  if (GG.gangDue(S)) return openGang();
  G.shown = S.coins;
  if (GG.next(S) === 'end') return endDay();
  enter();
}
// ---------- 提綱 가리기(그날 그 經의 첫 환자 뒤에 한 번) · 衛氣營血 가리기(總臨床 한 판의 溫病 환자 뒤) ----------
function openGang() {
  const S = G.S, g = GG.gangOpen(S); if (!g) return;
  const st = g.kind === 'stage';
  JU.play('paper', { g: .3 }); JU.feel('page');
  ov('gang', (st ? `<h2>衛氣營血 가리기 · ${g.han}</h2>
    <p>${g.rx ? `이 환자의 약 <b>${esc(g.rx)}</b>은 <b>${g.han}</b>의 대표방이다. ` : g.why ? `이 환자의 병증은 <b>${esc(g.why)}</b>이다. ` : '溫病은 衛 · 氣 · 營 · 血로 깊이를 가른다. '}아래에서 <b>${g.han}證</b>에 드는 것만 모두 고른다. 나머지는 다른 단계의 것이다. 다 맞히면 <b>+${R.gang}냥</b>. 틀려도 잃는 것은 없다.</p>
` : `<h2>提綱 가리기 · ${g.han}病</h2>
    <p>아래에서 <b>${g.han}病의 提綱</b>에 드는 구절만 모두 고른다. 나머지는 방금 본 환자의 증상이거나 다른 經의 提綱이다. 다 맞히면 <b>+${R.gang}냥</b>. 틀려도 잃는 것은 없다.</p>
`) + `
    <div class="chips" id="gangChips">${g.items.map((it, i) => `<button class="chip" data-g="${i}" data-k="g${i}" aria-pressed="false"><b>${esc(it.t)}</b><i>${esc(KO[it.t] || '')}</i></button>`).join('')}</div>
    <p class="fine" id="gangOut"></p>
    <div class="row"><button class="big" data-act="gangGo" data-k="ggo" id="btnGang">다 골랐다</button></div>`);
}
function gangTap(t) {
  const g = G.S && G.S.cur && G.S.cur.gang; if (!g || g.done) return;
  const on = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', on ? 'true' : 'false');
  JU.play(on ? 'wood' : 'tick', { f: JU.note(6 + (+t.dataset.g % 5)), g: on ? .3 : .14 }); JU.feel('tap'); JU.squash(t, { k: .06, ms: 160 });
}
function gangGo() {
  const S = G.S, g0 = S && S.cur && S.cur.gang; if (!g0 || g0.done) return;
  const chips = Array.from($('gangChips').children), picks = chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => +c.dataset.g);
  const g = GG.gangAnswer(S, picks), st = g.kind === 'stage';
  chips.forEach((c, i) => {
    const it = g.items[i], on = picks.indexOf(i) >= 0;
    c.disabled = true; c.classList.add(it.yes ? 'yes' : 'no'); if (on !== it.yes) c.classList.add('miss');
    c.insertAdjacentHTML('beforeend', `<small>${it.yes ? (st ? g.han : '提綱') : it.of ? (st ? GG.gangFrom(S, it.of).han : `${GG.gangFrom(S, it.of).han}病의 提綱`) : '이 환자의 증상'}</small>`);
  });
  $('gangOut').innerHTML = `<b class="han">${st ? `${g.han}證 ${g.full.map(esc).join(' ')}` : `${g.han}之爲病 ${g.full.map(esc).join(' ')}`}</b> · ${g.ok ? `다 맞혔다. <b>+${g.earn}냥</b>` : '다 맞히지는 못했다. 테두리가 굵은 것이 놓쳤거나 잘못 고른 것이다.'}`;
  $('btnGang').outerHTML = `<button class="big" data-act="gangNext" data-k="gnx" id="btnGang">${S.pos + 1 >= S.queue.length ? '하루 마감' : '다음 환자'}<kbd class="padonly">A</kbd></button>`;
  if (g.ok) { JU.play('run', { notes: [7, 9, 12, 14], gap: .07 }); JU.play('coin', { at: .2 }); JU.feel('stamp'); G.shown = S.coins; $('coinN').textContent = G.shown; }
  else { JU.play('run', { notes: [7, 5], dark: true, inst: 'pluck', gap: .12, g: .17 }); JU.feel('deny'); }
  PD.sync(); if (!PD.on) { const b = $('btnGang'); if (b && b.focus) b.focus({ preventScroll: true }); }
}
function gangNext() { $('ov').hidden = true; G.ovId = ''; next(); }

// ---------- 하루 마감 ----------
async function endDay() {
  pulseStop();
  const S = G.S, r = GG.result(S), ch = GG.chapter(S);
  GG.note(db, S); ST.end(r.pass ? 'clear' : 'loss', { points: r.profit });
  const rec = db.ch[ch.id] || (db.ch[ch.id] = { best: 0, days: 0, pass: false }), isBest = !rec.days || r.profit > rec.best, firstPass = r.pass && !rec.pass;
  // 「뗌」은 본디 규칙(맨 윗단)으로 통과했을 때만. 아랫단 통과는 가장 높이 통과한 단으로 남는다
  const lv0 = S.lv, auto = !fixedLv(), lv1 = auto ? GG.adapt(lv0, r) : lv0;
  if (r.pass) rec.top = Math.max(rec.top || (rec.pass ? GG.TOP : 0), lv0);
  if (auto) db.lv[ch.id] = lv1;
  rec.days++; rec.best = Math.max(rec.best, r.profit); rec.pass = rec.pass || (r.pass && lv0 === GG.TOP); save();
  const lvLine = !auto ? `난이도 ${lvName(lv0)}(직접 고름).` : lv1 > lv0 ? `맞춤 난이도: 내일은 <b>${lvName(lv1)}</b>으로 오른다. ${lvText(GG.level(lv1))}.` : lv1 < lv0 ? `맞춤 난이도: 내일은 <b>${lvName(lv1)}</b>으로 내린다. ${lvText(GG.level(lv1))}.` : `맞춤 난이도: 내일도 ${lvName(lv0)} 그대로${r.pass ? '(맨 윗단)' : ''}.`;
  $('slip').hidden = true; G.busy = true; JU.rush = false;
  const nextCh = ch.six || (D.chapters[ch.i + 1] || {}).six ? null : D.chapters[ch.i + 1];
  ov('end', `<h2>하루 마감 · ${esc(ch.title)}</h2>
    <p>환자 ${r.seen}명 가운데 <b>${r.cured}명</b>을 맞혔다${r.wrong ? `. 틀린 것 ${r.wrong}번` : ''}. 구슬은 ${r.used}알을 썼다.</p>
    <dl class="ledger"><dt>약값</dt><dd id="ldFee">0</dd><dt>연속 덤${r.top > 1 ? ` (가장 길게 ${r.top}연속)` : ''}</dt><dd id="ldBonus">0</dd><dt>${r.closed ? '남은 구슬 (문을 닫은 날은 못 쳐 준다)' : `남은 구슬 ${r.beads}알`}</dt><dd id="ldLeft">0</dd>${S.six ? `<dt>한눈에 짚은 덤 · ${ch.all ? '提綱 · 衛氣營血 가리기' : '提綱 가리기'}</dt><dd id="ldSix">${r.peek + r.gang}</dd>` : ''}<dt class="sum">오늘 벌이</dt><dd class="sum" id="ldSum">0</dd></dl>
    <p class="verdict${r.pass ? ' pass' : ''}" id="ldVerdict" style="visibility:hidden">${r.pass ? `${R.pass}냥을 넘겼다. ${lv0 === GG.TOP ? '이 장을 뗐다.' : `${lvName(lv0)} 통과.`}` : r.closed ? '평판을 다 잃어 문을 닫았다.' : `${R.pass}냥에 ${R.pass - r.profit}냥 모자란다.`}${isBest && r.profit > 0 ? ' 새 기록.' : ''}</p>
    <p class="fine" id="ldLv">${lvLine}</p>
    <div class="row"><button class="big" data-act="again" data-k="again">한 번 더</button>${r.pass && nextCh ? `<button class="big ghost" data-act="nextch" data-k="nextch">다음 장 · ${esc(nextCh.title)}</button>` : ''}<button class="big ghost" data-act="home" data-k="home">장 고르기</button></div>`);
  // 장부가 한 줄씩 적힌다: 북 한 번 → 숫자가 차르르 → 남은 구슬이 한 알씩 엽전으로 → 합계에 쾅
  JU.play('drum', { f: 80, g: .7 }); JU.feel('drum');
  await JU.wait(260);
  await JU.count($('ldFee'), 0, r.fees, { ms: 420, note: 5 });
  JU.play('rim'); JU.feel('rim'); await JU.wait(140);
  if (r.bonus) { await JU.count($('ldBonus'), 0, r.bonus, { ms: 260, note: 8 }); JU.play('rim'); JU.feel('rim'); await JU.wait(140); }
  if (r.left) await JU.cadence(Array.from({ length: r.beads }), (_, i) => { $('ldLeft').textContent = (i + 1) * R.left; JU.play('coin', { i, g: .2 }); JU.feel('coin'); JU.play('tick', { f: JU.note(6 + Math.floor(i / 2)), g: .12 }); JU.punch($('ldLeft'), { s: 1.18, ms: 110 }); }, { gap: 95, accel: .9, min: 40 });
  await JU.wait(200);
  $('ldFee').textContent = r.fees; $('ldBonus').textContent = r.bonus; $('ldLeft').textContent = r.left; $('ldSum').textContent = r.profit;
  $('ldVerdict').style.visibility = 'visible';
  if (r.pass) { JU.bang($('ldSum'), { color: SEAL, shake: $('ovBox'), power: 7, feel: 'gong' }); JU.play('gong', { at: .05, g: firstPass ? .5 : .3 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], at: .12, gap: .085 }); const m = JU.mid($('ldSum')); JU.burst(m.x, m.y, { n: 26, shape: 'coin', colors: BRASS, speed: 460, size: 6, life: 1000, spread: Math.PI * 1.2 }); }
  else { JU.play('thud', { g: .5 }); JU.feel('lose'); JU.punch($('ldSum'), { s: 1.12 }); }
  G.busy = false; G.shown = S.coins; PD.sync();
  if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
}

// ---------- 겹쳐 뜨는 창 ----------
function ov(id, html, done) {
  G.ovId = id; G.ovDone = done || null;
  $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0;
  JU.enter($('ovBox'), { y: 18, ms: 180, s: .98 });
  PD.sync();
  if (!PD.on) { const f = $('ovBody').querySelector('.big'); if (f && f.focus) f.focus({ preventScroll: true }); }
}
function ovClose() {
  if ($('ov').hidden || G.ovId === 'end' || G.ovId === 'gang') return;          // 하루 마감 · 提綱 가리기 창은 제 단추로만 닫힌다
  $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 });
  const f = G.ovDone; G.ovDone = null; if (f) f();
  PD.sync();
}
// 六經 한 판 · 總臨床 한 판의 의서: 옮아가는 길의 이름 풀이 → 시렁마다 提綱 · 오는 길 · 서랍 (溫病의 시렁은 철 · 유형 · 성질 · 特徵 · 서랍) → 衛氣營血
function bookSix(ch) {
  const B = ch.X;
  const row = c => `<tr><th><b>${c.rx.map(esc).join('<br>')}</b><i>${esc(reads(c.rx))}</i></th><td>${BK.filter(b => c.cells[b.id].length).map(b => `<span class="tg"><em>${b.han}</em>${c.cells[b.id].map(s => `<b>${esc(s)}</b>`).join(' ')}</span>`).join('')}</td></tr>`;
  const ways = `<table class="book ways">${B.ways.map(w => `<tr><th><b>${esc(w.han)}</b><i>${esc(w.ko)}</i></th><td>${esc(w.say)}</td></tr>`).join('')}</table>`;
  const body = B.shelves.map(s => {
    if (s.side === 'w') return `<tr class="grp"><td colspan="2">${s.han} ${esc(s.ko)} · ${esc(s.season)}(${esc(s.pos)}) · ${esc(s.type)} · ${esc(s.yy)} · 特徵 ${s.feat.map(esc).join(' · ')}${s.alias.length ? ` · 관련 이름 ${s.alias.map(esc).join(' · ')}` : ''}</td></tr>` + ch.cases.filter(c => c.shelf === s.id).map(row).join('');
    const roads = B.routes.filter(r => r.to === s.id).map(r => `<li>${r.from.length ? r.from.map(f => esc(shHan(f))).join(' + ') : '앞선 병 없음'} → <b>${esc(r.way)}</b> · ${esc(B.cause[r.cause])} <span class="rx">${r.c.map(i => esc(ch.cases[i].main)).join(' · ')}</span> <span class="src">${esc(r.src)}</span></li>`).join('');
    return `<tr class="grp"><td colspan="2">${s.id === 'bz' ? '太陽 變證' : s.han + '病'} ${esc(s.ko)} · ${s.yy} · ${esc(s.nat)}${s.gang.length ? ` · 提綱 ${s.gang.map(esc).join(' ')}` : ''}</td></tr><tr><td colspan="2"><ul class="roads">${roads}</ul></td></tr>` + ch.cases.filter(c => c.shelf === s.id).map(row).join('');
  }).join('');
  const stages = !ch.all ? '' : `<h3>衛氣營血: 단계마다의 증상 · 치법 · 대표방</h3><table class="book ways">${B.stages.map(o => `<tr><th><b>${esc(o.han)}</b><i>${esc(o.ko)}</i></th><td>${o.gang.map(esc).join(' ')} · ${o.cure.map(esc).join(' ')} · <b>${o.rx.map(esc).join(' ')}</b></td></tr>`).join('')}</table>`;
  return `<h3>${ch.all ? '옮아가는 길의 이름 · 溫病의 유형' : '옮아가는 길의 이름'}</h3>${ways}${stages}<h3>${ch.all ? '시렁마다: 提綱 · 오는 길 · 서랍 (溫病은 철 · 유형 · 성질 · 特徵)' : '시렁마다: 提綱 · 오는 길 · 서랍'}</h3><table class="book">${body}</table>`;
}
function bookHTML(ch) {
  if (ch.six) return bookSix(ch);
  let h = '', last = null;
  ch.cases.forEach(c => {
    const dk = c.dis.join('·');
    if (ch.free && dk !== last) { last = dk; h += `<tr class="grp"><td colspan="2">${c.dis.map(d => `${esc(d)} ${esc(KO[d] || '')}`).join(' · ')}</td></tr>`; }
    h += `<tr><th><b>${c.rx.map(esc).join('<br>')}</b><i>${esc(reads(c.rx))}</i></th><td>${BK.filter(b => c.cells[b.id].length).map(b => `<span class="tg"><em>${b.han}</em>${c.cells[b.id].map(s => `<b>${esc(s)}</b>`).join(' ')}</span>`).join('')}</td></tr>`;
  });
  return `<table class="book">${h}</table>`;
}
function openBook(ci) {
  const S = G.S; let ch = D.chapters[ci], paid = 0;
  if (ci === undefined) {
    if (!S) return; ch = GG.chapter(S);
    if (S.phase === 'ask') {                                 // 진료 중에 펴면 구슬이 든다(그 장의 첫날 · 그 환자에게 이미 폈으면 거저)
      const cost = GG.bookCost(S);
      if (!GG.canBook(S)) { JU.play('thud', { g: .3 }); JU.feel('deny'); JU.shake($('rod'), { power: 5 }); note(`구슬이 ${cost}알은 있어야 의서를 편다`); return; }
      GG.book(S); paid = cost; ST.hint('의서');
      if (cost) { JU.play('clack', { g: .22 }); JU.play('clack', { g: .2, at: .07, f: 1400 }); JU.feel('tap'); JU.feel('tap', { at: .07 }); }
      drawHud(); drawWhy(); note();
    }
  }
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page');
  ov('book', `<h2>의서 · ${esc(ch.title)}</h2><p class="fine">처방마다 환자가 보이는 증상을 칸별로 적었다. ${S && S.phase === 'ask' ? (paid ? `구슬 ${paid}알을 썼다. 이 환자를 보는 동안은 다시 펴도 거저다.` : S.freeBook ? '이 장의 첫날이라 거저 본다.' : '이 환자에게는 이미 폈으니 거저다.') : '진료 중이 아닐 때는 거저 읽는다.'}</p>${bookHTML(ch)}<div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`);
}
function openHow() {
  JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2>
    <ol>
      <li>환자는 증상을 숨기고 있다. 차트의 <b>칸을 하나 누르면</b> 그 칸의 증상을 모두 말한다. 물을 때마다 <b>구슬 한 알</b>이 든다. 구슬은 하루에 ${R.beads}알뿐이다.</li>
      <li>무슨 약인지 알겠으면 약장에서 <b>서랍을 연다</b>. 맞으면 약값 ${R.fee}냥. 도움 없이 연달아 맞히면 덤이 ${R.combo}냥까지 붙는다.</li>
      <li>틀리면 평판이 하나 깎이고, 그 환자는 덧나서 하루 끝에 다시 온다(이때 약값은 ${R.again}냥). 평판을 다 잃으면 그날은 문을 닫는다.</li>
      <li>모르겠으면 <b>스승께 병증을 여쭙거나</b>(병증 이름과 치법을 알려 준다) <b>의서를 편다</b>(그 장의 표를 다 본다. 장마다 첫날은 거저). 드는 구슬은 난이도에 따라 다르다.</li>
      <li>하루가 끝나면 남은 구슬도 한 알에 ${R.left}냥. <b>${R.pass}냥</b>을 벌면 그 단을 통과한 것이고, 맨 윗단에서 벌면 그 장을 뗀 것이다.</li>
      <li><b>六經 한 판</b>은 傷寒 다섯 장을 하나로 합친 판이다. 환자마다 <b>病歷 쪽지</b>(어느 經에서 왔는지 · 까닭 · 길 이름)가 붙어 온다. 약장 위 <b>六經 판</b>에서 經을 맞게 짚어야 그 經의 서랍이 열린다. 틀리면 구슬 ${R.seat}알(陰陽부터 틀리면 ${R.seatFar}알)을 잃고, 구슬이 없으면 평판을 잃는다. 구슬을 한 알도 안 쓰고 한 번에 짚으면 +${R.peek}냥.</li>
      <li>六經 한 판에서 <b>약을 잘못 쓰면 병이 옮아간다</b>. 表虛에 센 發汗劑를 쓰면 過汗으로 陽明이나 少陰으로, 表가 안 풀렸는데 下法을 쓰면 結胸 · 痞나 太陰으로 가는 식이다. 그 환자는 다른 병이 되어 하루 끝에 다시 온다. 그날 처음 본 經마다 <b>提綱 가리기</b>가 한 번 나온다(다 맞히면 +${R.gang}냥).</li>
      <li><b>總臨床 한 판</b>은 傷寒(六經 한 판의 시렁 일곱)과 溫病(風溫 · 春溫 · 暑溫 · 濕溫 · 伏暑 · 秋燥 · 大頭溫 · 爛喉痧) 환자가 한 진료소에 섞여 오는 판이다. 溫病 환자의 病歷에는 <b>앓기 시작한 철 · 유형(新感 · 伏邪) · 성질(溫熱 · 濕熱)</b>이 적혀 있고, 그것으로 병을 짚어야 그 병의 서랍이 열린다. 溫熱 · 濕熱부터 틀리거나 傷寒 · 溫病부터 틀리면 구슬 ${R.seatFar}알. 溫病 환자 뒤에는 <b>衛氣營血 가리기</b>(그 단계의 증상만 고르기 · +${R.gang}냥)가 나온다.</li>
      <li><b>난이도</b>는 다섯 단이다. 처음 화면에서 「맞춤」을 고르면 장마다 1단에서 시작해 통과할 때마다 한 단씩 오르고, 크게 못 벌면 한 단 내린다. 단을 직접 골라 둘 수도 있다.${GG.LEVELS.map(L => `<br><b>${lvName(L.n)}</b> ${lvText(L)}`).join('')}</li>
    </ol>
    <p class="fine">서랍을 제쳐 두려면 「제쳐 두기」를 켜고 누르거나 마우스 오른쪽 단추를 누른다. 표시일 뿐 점수와는 상관없다.</p>
    <p class="fine padonly">컨트롤러: 방향 단추나 스틱으로 옮기고 <b>A</b> 묻기 · 서랍 열기, <b>B</b> 창 닫기, <b>X</b> 서랍 제쳐 두기, <b>Y</b> 스승께 여쭙기, <b>L</b> 차트로, <b>R</b> 약장으로, <b>+</b> 의서, <b>−</b> 놀이법. 차트 오른쪽 끝에서 더 가면 옆의 약장으로 건너간다.</p>
    <p class="fine">맥 칸을 물으면 깔려 있던 맥박 소리가 그 환자의 맥으로 바뀐다. <span class="han">浮</span>는 얕게, <span class="han">沈</span>은 깊게, <span class="han">數</span>은 빠르게, <span class="han">遲 · 緩</span>은 느리게, <span class="han">緊 · 弦</span>은 팽팽하게, <span class="han">洪 · 大</span>는 크게, <span class="han">微 · 細</span>는 작게, <span class="han">結 · 代</span>는 거르며 뛴다. 글자 뜻을 소리로 옮긴 꾸밈이고 교재 내용은 아니다.</p>
    <p class="fine">열두 칸은 증상 이름의 글자로 나눈 이 놀이의 칸이다. 증상과 처방, 병증, 치법, 提綱은 모두 한의카드 설한패(傷寒 · 溫病) 덱에서 가져왔다. 六經 한 판의 病歷과 옮아가는 길은 총강 654~668쪽 · 개론 178~179쪽의 글과 傷寒論 조문에서 가져왔고, 쪽지마다 근거를 적었다. 循經傳 · 越經傳 · 表裏傳의 풀이와 倂病은 교재 본문에 없어 통설과 傷寒論 조문을 따랐다. 總臨床 한 판의 溫病 쪽(철 · 유형 · 성질 · 特徵 · 衛氣營血)은 덱의 온병 묶음에서 가져왔다. 三焦辨證은 넣지 않았다.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  ov('quit', `<h2>오늘 진료를 그만둘까</h2><p>그만두면 오늘 본 환자는 기록에 남지 않는다.</p><div class="row"><button class="big" data-act="close" data-k="close">계속 본다</button><button class="big ghost" data-act="home" data-k="home">그만둔다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, book: () => openBook(), quit: openQuit, close: ovClose, why: askWhy, next, gangGo, gangNext,
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); if (db.sound) { JU.unlock(); JU.play('wood'); } if (G.S && G.S.phase === 'ask') pulseStart(); },
  lv(t) { const v = t.dataset.lv; db.lvMode = v === 'auto' ? 'auto' : GG.level(v).n; save(); JU.play('tick', { g: .14 }); JU.feel('tap'); drawLv(); drawChapters(); PD.sync(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  mark() { if (!G.S || G.S.phase !== 'ask') return; G.mark = !G.mark; JU.play('tick', { g: .14 }); JU.feel('tap'); drawDrawers(); PD.sync(); },
  again() { const ci = G.S.ci; $('ov').hidden = true; G.ovId = ''; start(ci); },
  nextch() { const ci = G.S.ci + 1; if (!D.chapters[ci] || D.chapters[ci].six) return title(); $('ov').hidden = true; G.ovId = ''; start(ci); },
  home() { title(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button');
  if (!t) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock();
  if (t.dataset.b) return ask(t.dataset.b);
  if (t.dataset.d !== undefined) return G.mark ? toggleOff(+t.dataset.d) : pick(+t.dataset.d);
  if (t.dataset.seat) return seatPick(t.dataset.seat);
  if (t.dataset.g !== undefined) return gangTap(t);
  if (t.dataset.ch !== undefined) return start(+t.dataset.ch);
  if (t.dataset.bookch !== undefined) return openBook(+t.dataset.bookch);
  const f = ACT[t.dataset.act]; if (f) f(t);
});
// 도장이 찍히는 동안 · 장부가 적히는 동안 한 번 더 누르면 남은 연출을 건너뛴다
document.addEventListener('pointerdown', () => { if (G.busy) JU.rush = true; });
document.addEventListener('contextmenu', e => { const t = e.target.closest && e.target.closest('.drawer'); if (t && G.S && G.S.phase === 'ask') { e.preventDefault(); toggleOff(+t.dataset.d); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { ovClose(); return; }
  if (G.busy && (e.key === 'Enter' || e.key === ' ')) JU.rush = true;
  if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') ACT.sound();      // 자리(code)로도 읽는다: 한글 자판 상태에서도 먹는다
});

// ---------- 컨트롤러 ----------
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.S.phase === 'verdict' ? 'v' + G.S.pos : 'g' + G.S.pos + (G.S.cur.shelf ? 's' : ''),      // 시렁이 열리면 그 서랍으로 옮겨 짚는다
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] || null : ctx === 't' ? ls.find(e => e.dataset.ch !== undefined) || null : ctx[0] === 'v' ? ls.find(e => e.id === 'btnNext') || null : /s$/.test(ctx) ? ls.find(e => e.classList.contains('drawer')) || null : ls.find(e => e.classList.contains('cell')) || null,
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#sheet') ? 'chart' : el.closest('#cab') ? 'cab' : '',
  wrap: el => el.classList.contains('cell') || el.classList.contains('drawer') || el.classList.contains('seat') || el.classList.contains('chip'),
  scroll: () => !$('ov').hidden ? $('ovBody') : G.S && G.S.phase === 'verdict' ? $('slipBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  back: () => !$('ov').hidden && G.ovId !== 'end' && G.ovId !== 'gang' ? ovClose : G.busy ? PD.wait : $('ov').hidden && G.S && G.mark ? ACT.mark : null,      // 하루 마감 창은 제 단추로만 닫힌다
  on: {
    x: () => { const el = PD.cur(); if (G.S && $('ov').hidden && el && el.classList.contains('drawer')) toggleOff(+el.dataset.d); },
    y: () => { if (G.S && $('ov').hidden) askWhy(); },
    plus: () => { if (!$('ov').hidden) { if (G.ovId === 'book') ovClose(); } else if (G.S) openBook(); },
    minus: () => { if (!$('ov').hidden) { if (G.ovId === 'how') ovClose(); } else openHow(); },
    l: () => { if (G.S && $('ov').hidden && PD.jump('chart', ls => ls.find(e => e.classList.contains('cell')))) JU.play('tick', { g: .05, f: JU.note(8) }); },
    r: () => { if (G.S && $('ov').hidden && PD.jump('cab', ls => ls.find(e => e.id === 'btnNext') || ls.find(e => e.classList.contains('drawer')) || ls.find(e => e.classList.contains('seat') && !e.disabled))) JU.play('tick', { g: .05, f: JU.note(8) }); },
  },
});

// ---------- 시작 ----------
function boot(d) { load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx }); title(); if (Q.has('ch')) start(Q.get('ch') === 'six' ? D.chapters.findIndex(c => c.six && !c.all) : Q.get('ch') === 'all' ? D.chapters.findIndex(c => c.all) : Math.max(0, Math.min(D.chapters.length - 1, +Q.get('ch')))); }
window.GOGAE = { G, D, R };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
