/* 원님 재판 — 화면 · 소리 · 조작. 규칙은 core.js(JP), 손맛과 소리는 kit/juice.js(JU), 컨트롤러는 kit/pad.js(PD). */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = JP.load(DATA), R = JP.RULE, LAB = D.lab, DAYS = D.days;
const KEY = 'jaepan.v1';
let db = { sound: true, buzz: true, aBelow: false, pace: 'mid', day: {}, f: {} };
const G = { S: null, run: false, busy: false, ended: false, ovId: '', ovDone: null, shown: 0, lv: 0, mute: 0, cd: false, cdFrom: 0, type: 0, say: 0, beat: 0, beatAt: 0 };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const RED = '#c23a2b', JADE = '#2f7f6c', LAMP = ['#ffe2a3', '#f2b24c', '#a66a1c'];
const NTH = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째'], HAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'], PACE = { slow: '느긋', mid: '보통', fast: '불호령' };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  delete db.padSwap;                                    // 예전 판의 값. 패드 이름을 보고 뒤집어 읽던 때의 것이라 뜻이 달라졌으므로 지운다
  if (d && d.db) db = Object.assign(db, d.db);
  if (!(db.pace in R.beats)) db.pace = 'mid';
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// 받침에 따라 조사를 고른다(읽기를 받는다)
const pp = (ko, a, b) => { const r = String(ko).replace(/[^가-힣]/g, ''); return r && (r.charCodeAt(r.length - 1) - 0xAC00) % 28 > 0 ? a : b; };
// 글의 꼴: 한자만 · 한자와 우리말이 섞임(mix) · 우리말만(kor). 우리말이 섞일수록 길어서 작게 적는다
const tc = t => /[\u3400-\u9fff]/.test(t) ? (/[가-힣]/.test(t) ? ' class="mix"' : '') : ' class="kor"';
const rel = st => st.r === 'win' || st.r === 'lose';                   // 「思를 이긴다」처럼 글에 관계가 다 들어 있는 증언
const labOf = st => rel(st) ? '' : st.r === 'c1' || st.r === 'c2' ? '단서' : LAB[st.r][0];
const stKo = st => st.ko && !rel(st) ? st.ko : st.t;
const stHTML = st => `<b${tc(st.t)}>${esc(st.t)}</b><i>${st.ko && !rel(st) ? esc(st.ko) : ''}</i>`;
const level = n => n >= 7 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0;      // 연승이 길수록 깔린 가락이 한 겹씩 는다
const tempo = S => S.pace === 'fast' ? 88 : S.pace === 'slow' ? 70 : 76;
const sus = i => $('yard').querySelector(`[data-s="${i}"]`);
const anim = (el, fr, o) => { if (!el || !el.animate || JU.fast) return null; try { return el.animate(fr, o); } catch (e) { return null; } };
const still = el => { if (el && el.getAnimations) el.getAnimations().forEach(a => a.cancel()); };

// ---------- 처음 화면 ----------
function title() {
  ST.end('quit');                                          // 하루를 마감하기 전에 나오면 그만둔 판으로 남는다
  bedStop(); G.S = null; G.run = false; G.busy = false; G.cd = false; G.type++; JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; G.ovId = '';
  $('days').innerHTML = DAYS.map((d, i) => {
    const rec = db.day[d.id];
    return `<li><button class="dayc${rec && rec.pass ? ' done' : ''}" data-day="${i}" data-k="day${i}"><span class="nth">${NTH[i]} 날</span><b>${esc(d.han)}</b><i>${esc(d.ko)} · 피고 ${d.yard.length}</i><span class="rec">${rec && rec.days ? `${rec.days}일 · 최고 ${rec.best}냥${rec.pass ? ' · 뗌' : ''}` : esc(d.sub)}</span></button><button class="mini" data-bookday="${i}" data-k="bk${i}" aria-label="${esc(d.han)} 족보 읽기">족보</button></li>`;
  }).join('');
  setOpts(); PD.note(); PD.sync();
}
function setOpts() {
  $('btnPace').textContent = '빠르기 ' + PACE[db.pace];
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  const n = R.beats[db.pace];
  $('optNote').textContent = n ? `빠르기 ${PACE[db.pace]}: 대질에서 증언 하나를 북 ${n}박 안에 갈라야 한다.` : '빠르기 느긋: 대질에서 북이 박을 세지 않는다.';
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추나 스틱으로 피고를 옮기고 <b>A</b> 지목 · <b>Y</b> 더 듣는다 · 대질은 <b>L</b> 왼쪽 · <b>R</b> 오른쪽(ZL · ZR 도 같다) · <b>B</b> 창 닫기 · <b>+</b> 족보 · <b>−</b> 놀이법. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${st.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${st.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 누른다.`;
}

// ---------- 하루 시작 ----------
// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: is/날/피고/증언 = 그 증언(성질 · 증상)이 누구의 것인가. 지목은 들은 고변마다, 대질은 가른 증언마다 남는다. 족보를 편 사건은 도움으로 남는다
const stIs = (day, who, st) => ['is/' + day.id + '/' + who.s + '/' + st.t, `${st.t} → ${who.s}`];

function start(di) {
  JU.unlock();
  const seed = Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  G.S = JP.day(di, seed, db.f, { pace: db.pace });
  ST.begin('jaepan', { mode: '재판', name: DAYS[di].han, n: di + 1 });
  G.shown = 0; G.run = false; G.busy = false; G.ended = false; G.lv = 0; G.mute = 0; G.cd = false; G.type++; JU.rush = false;
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  drawYard(); $('duel').hidden = true; $('yard').hidden = false; $('plaint').hidden = false;
  $('clues').innerHTML = ''; $('plNo').textContent = ''; $('plaint').classList.remove('helped'); $('btnMore').disabled = true;
  say(''); drawHud(); note('');
  intro();
}
function intro() {
  const S = G.S, d = DAYS[S.di], n = R.beats[S.pace];
  JU.play('paper', { g: .26 }); JU.feel('page');
  ov('intro', `<h2>${NTH[S.di]} 날 · ${esc(d.han)} <small>${esc(d.ko)}</small></h2>
    <p>오늘 마당에 끌려온 피고는 <b>${d.yard.length}명</b>이다: ${esc(d.sub)}.</p>
    <p>사건은 ${S.n}건. 고변을 듣고 <b>범인을 지목</b>하면, 피고가 닮은 놈에게 죄를 떠넘긴다. 둘을 <b>대질</b>시켜 증언 ${R.duel}개가 누구의 것인지 가른다.</p>
    <p class="fine">${n ? `빠르기 ${PACE[S.pace]}: 대질에서 증언 하나를 북 ${n}박 안에 갈라야 한다.` : '빠르기 느긋: 대질에서 북이 박을 세지 않는다.'} 피고의 자리는 늘 같다.</p>
    <div class="row"><button class="big" data-act="open" data-k="open">재판을 연다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="book" data-k="book">족보 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기<kbd class="padonly">B</kbd></button></div>`);
}
function openCourt() {
  if (!G.S || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true; G.beatAt = 0;
  JU.play('drum', { f: 72, g: .7 }); JU.play('whoosh', { up: true, g: .14, at: .08 }); JU.feel('drum');
  bedStart(); callCase();
}

// ---------- 그리기 ----------
function drawHud() {
  const S = G.S, d = DAYS[S.di];
  $('hudDay').innerHTML = `${NTH[S.di]} 날<span class="reg"> · ${esc(d.han)}</span><small>${PACE[S.pace]}</small>`;
  $('hudCase').textContent = `사건 ${Math.max(0, Math.min(S.n, S.pos + 1))} / ${S.n}`;
  $('hudRun').innerHTML = `<span class="lbl">연승</span><b id="runN">${S.streak}</b><span class="pips">${[1, 2, 3, 4].map(i => `<i class="${G.lv >= i ? 'on' : ''}"></i>`).join('')}</span>`;
  $('hudAnger').innerHTML = '<span class="lbl">원성</span>' + Array.from({ length: R.anger }, (_, i) => `<i class="${i < S.anger ? 'on' : ''}">怨</i>`).join('');
  $('coinN').textContent = G.shown;
  $('btnBook').disabled = S.phase === 'duel';
}
// 마당: 피고는 늘 덱의 차례대로 같은 자리에 앉는다. 갈래(五臟 · 上下 · 六氣 …)가 있는 날은 갈래끼리 묶는다
function drawYard() {
  const d = DAYS[G.S.di], el = $('yard'), long = Math.max.apply(null, d.yard.map(y => y.s.length));
  const tag = y => `<button class="sus${y.s.length >= 5 ? ' l5' : y.s.length >= 3 ? ' l3' : ''}" data-s="${y.i}" data-k="s${y.i}"><b>${esc(y.s)}</b><i>${esc(y.ko)}</i></button>`;
  el.style.setProperty('--cols', d.cols); el.style.setProperty('--pcols', d.cols > 3 && long > 1 ? 3 : d.cols);
  if (d.yard.some(y => y.grp)) {
    const gs = []; d.yard.forEach(y => { const g = gs[gs.length - 1]; if (g && g.n === y.grp) g.it.push(y); else gs.push({ n: y.grp, it: [y] }); });
    el.className = 'grouped'; el.innerHTML = gs.map(g => `<div class="grp"><span class="gl">${esc(g.n)}</span>${g.it.map(tag).join('')}</div>`).join('');
  } else { el.className = ''; el.innerHTML = d.yard.map(tag).join(''); }
}
// 고변 한 장. all 이면 안 들은 마디까지 다 보인다(사건이 끝난 뒤)
function drawPlaint(all) {
  const S = G.S, c = S.cur, d = DAYS[S.di];
  $('plaint').classList.toggle('helped', !!c.helped);
  $('plNo').textContent = `第${HAN[c.no - 1]}件`;
  $('clues').innerHTML = c.clues.map((st, i) => i < c.shown || all
    ? `<span class="clue${i >= c.shown ? ' late' : ''}" data-c="${i}"><span class="lb">${esc(labOf(st) || '고변')}</span>${stHTML(st)}</span>`
    : `<span class="clue veil" data-c="${i}"><span class="lb">둘째 마디</span><b>${'？'.repeat(Math.min(4, Array.from(st.t).length))}</b><i>아직 안 들었다</i></span>`).join('')
    + `<span class="ans" id="ans"><span class="lb">${d.kind === 'jo' ? '皆屬於' : '犯人'}</span><b>？</b><i></i></span>`;
  const more = $('btnMore'), can = JP.canMore(S) && !all;
  more.disabled = !can; more.firstChild.textContent = c.clues.length < 2 ? '더 들을 말이 없다' : can ? '더 듣는다' : '다 들었다';
}
function answer(y, cls) { const a = $('ans'); if (!a) return; a.className = 'ans ' + cls; a.querySelector('b').textContent = y.s; a.querySelector('i').textContent = y.ko; JU.punch(a, { s: 1.3 }); }
// 고변이 한 글자씩 적힌다. 깔린 박을 잘게 나눈 칸마다 한 글자, 글자마다 목탁 한 번
function typeClue(i) {
  const tok = ++G.type, el = $('clues').querySelector(`[data-c="${i}"] b`);
  if (!el || JU.fast || JU.calm) return;
  const chars = Array.from(el.textContent), g = JU.bed.grid(), step = Math.max(60, Math.min(190, g.step)) / (chars.length > 5 ? 2 : 1);
  el.innerHTML = chars.map(ch => `<span class="ch">${esc(ch)}</span>`).join('');
  const cs = el.children; let k = 0;
  const go = () => {
    if (tok !== G.type || !cs[k] || !cs[k].isConnected) return;
    cs[k].classList.add('on');
    if (chars[k].trim()) JU.play('wood', k === chars.length - 1 ? { f: 300, g: .2 } : { f: 380 + (k % 2) * 60, g: .13 });
    if (++k < cs.length) setTimeout(go, step);
  };
  setTimeout(go, Math.min(260, g.ms + 40));
}
function stopType() { G.type++; $('clues').querySelectorAll('.ch').forEach(c => c.classList.add('on')); }
// 아래 한 줄. msg 가 없으면 지금 할 일을 적는다
function note(msg, warn) {
  clearTimeout(G.say);
  const S = G.S, el = $('msg');
  const base = !S || !G.run ? '' : S.phase === 'hear' ? (JP.canMore(S) ? '범인을 지목한다. 확신이 없으면 한 마디 더 듣는다' : '범인을 지목한다') : S.phase === 'duel' && G.cd !== null && !G.busy ? '이 증언은 누구의 것인가' : '';
  el.textContent = msg === undefined ? base : msg; el.classList.toggle('warn', !!warn);
  if (msg) { JU.punch(el, { s: 1.05 }); G.say = setTimeout(() => note(), 2600); }
}
const say = html => { $('say').innerHTML = html; };
// 외침: 피고 머리 위에 잠깐 뜬다
function cry(el, html, cls) {
  const c = $('cry'), host = $('scrGame').getBoundingClientRect(), r = el.getBoundingClientRect();
  c.className = cls || ''; c.innerHTML = html;
  c.style.left = Math.max(110, Math.min(host.width - 110, r.left + r.width / 2 - host.left)) + 'px'; c.style.top = Math.max(44, r.top - host.top - 4) + 'px';
  still(c);
  anim(c, [{ opacity: 0, transform: 'translate(-50%,-70%) scale(.55) rotate(-5deg)' }, { opacity: 1, transform: 'translate(-50%,-100%) scale(1.16) rotate(-3deg)', offset: .13 }, { opacity: 1, transform: 'translate(-50%,-104%) scale(1) rotate(-3deg)', offset: .78 }, { opacity: 0, transform: 'translate(-50%,-128%) scale(1) rotate(-3deg)' }], { duration: 1050, easing: 'ease-out' });
}

// ---------- 깔린 가락(동헌의 북) ----------
// 여덟 칸이 한 마디. 바닥은 둥 — 딱. 연승이 길어지면 한 겹씩 붙고, 틀리면 한 마디 동안 멎었다가 바닥부터 다시 간다.
// 대질에서는 북이 박을 센다: 남은 박이 줄수록 높고 크게, 마지막 세 박은 테를 덧친다.
function bedStart() {
  bedStop(); if (JU.fast || !G.S) return;
  const RIFF = [5, -1, 7, -1, 9, 7, -1, 5, 4, -1, 5, -1, 7, -1, 9, -1], F = JU.SFX;
  JU.bed.start((A, t, i) => {
    const S = G.S; if (!S) return;
    const b = i % 8, lv = G.lv, half = 30 / tempo(S);
    const cd = b % 2 === 0 && counting() && performance.now() + (t - A.ctx.currentTime) * 1000 >= G.cdFrom;
    if (cd) {
      const left = S.cur.left - 1, n = R.beats[S.pace];
      if (left >= 1) { F.drum(A, t, { f: 76 + (n - left) * 5, g: left <= 3 ? .55 : .3, dur: .26 }); if (left <= 3) F.rim(A, t + half, { g: .16 + (3 - left) * .05 }); if (left === 1) F.kkwaeng(A, t + half, { g: .05 }); }
    }
    if (G.mute > 0) { G.mute--; if (b % 4 === 0 && !cd) F.tick(A, t, { f: JU.note(0), g: .03 }); return; }
    if (!cd) { if (b === 0) F.drum(A, t, { f: 70, g: .2, dur: .3 }); if (b === 4) F.wood(A, t, { f: 330, g: .05 }); }
    if (lv >= 1 && (b === 3 || b === 7 || (lv >= 2 && b % 2 === 1))) F.rim(A, t, { g: .04 });
    if (lv >= 2 && (b === 0 || b === 3 || b === 5)) F.pluck(A, t, { f: JU.note(b === 5 ? -3 : -5), g: .15, dur: .32 });
    if (lv >= 3) { const n = RIFF[(Math.floor(i / 8) % 2) * 8 + b]; if (n >= 0) F.chime(A, t, { f: JU.note(n + 5), g: .045, dur: .5 }); }
    if (lv >= 4) { if (b === 6) F.drum(A, t, { f: 96, g: .16, dur: .2 }); if (b === 2) F.clack(A, t, { g: .07, f: 900 }); }
  }, tempo(G.S) * 2, i => { if (i % 2 === 0) { G.beatAt = performance.now(); beat(); } });
}
function bedStop() { JU.bed.stop(); }
// 대질의 북이 세고 있는가: 증언이 놓여 있고, 창이 안 떠 있을 때만(첫 화면이 그만둘지 묻는 동안도 안 센다)
const counting = () => { const S = G.S; return !!(S && G.run && G.cd && !G.busy && S.phase === 'duel' && $('ov').hidden && !PD.held()); };
// 한 박. 등불이 한 번 밝아지고, 대질 중이면 남은 박이 하나 준다
function beat() {
  const el = $('scrGame');
  if (!JU.calm && !JU.fast) { el.classList.add('beat'); clearTimeout(G.beat); G.beat = setTimeout(() => el.classList.remove('beat'), 120); }
  tickDuel();
}
// 소리가 꺼져 있거나 소리 장치가 잠들어 있으면 깔린 가락이 박을 주지 않는다. 그때는 화면 시계가 같은 빠르기로 박을 준다
function frame(t) {
  const S = G.S;
  if (S && G.run && !JU.bed.hold) {
    const ms = 60000 / tempo(S);
    if (!G.beatAt || t < G.beatAt) G.beatAt = t;
    if (t - G.beatAt > ms * 1.6) { G.beatAt = t - ms * .6; try { beat(); } catch (e) { console.error(e); } }
  } else G.beatAt = 0;
  requestAnimationFrame(frame);
}

// ---------- 사건 ----------
function callCase() {
  const S = G.S, c = JP.begin(S); if (!c) return;
  G.busy = false; G.cd = false; JU.rush = false;
  if (G.ovId === 'book' && !$('ov').hidden) JP.book(S);                // 족보를 편 채로 다음 사건을 맞았다
  $('duel').hidden = true; $('yard').hidden = false; $('plaint').hidden = false; $('beats').className = '';
  $('yard').querySelectorAll('.sus').forEach(b => { b.disabled = false; b.classList.remove('aim', 'hit', 'miss', 'real', 'blamed', 'dim'); });
  say(''); drawPlaint(); drawHud();
  JU.play('drum', { f: 84, g: .5 }); JU.play('drum', { f: 84, g: .34, at: .16 }); JU.play('paper', { g: .24, at: .05 }); JU.feel('drum', { k: .8 }); JU.feel('drum', { at: .16, k: .55 });      // 둥 둥: 다음 송사
  still($('plaint')); JU.enter($('plaint'), { x: -46, y: 0, ms: 210 });
  JU.punch($('hudCase'), { s: 1.18 });
  typeClue(0);
  $('court').scrollTop = 0;
  note(); PD.sync();
}
function more() {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'hear' || !$('ov').hidden) return;
  if (!JP.canMore(S)) { JU.play('rim', { g: .16 }); JU.feel('deny'); note('더 들을 말이 없다', true); return; }
  stopType(); JP.more(S); drawPlaint();
  JU.play('paper', { g: .22, dur: .1 }); JU.feel('page');
  typeClue(S.cur.shown - 1);
  note(S.cur.helped ? '한 마디 더 들었다' : `한 마디 더 들었다. 첫 마디 덤 ${R.early}냥은 없다`);
  PD.sync();
}
// 지목. 차례: 누른 순간 부채가 펴지고 호통이 뜬다 → 깔린 박의 다음 칸에 북이 떨어진다(쾅 · 멈칫 · 흔들림) → 맞으면 엽전, 피고가 닮은 놈에게 죄를 떠넘기고 대질로 간다. 틀리면 원성.
async function accuse(i) {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'hear' || !$('ov').hidden) return;
  const day = DAYS[S.di], c = S.cur, el = sus(i); if (!el || !day.yard[i]) return;
  G.busy = true; JU.rush = false; stopType();
  const st0 = S.streak, res = JP.accuse(S, i), x = day.yard[c.x], all = Array.from($('yard').querySelectorAll('.sus'));
  { const ks = c.clues.slice(0, c.shown).map(q => stIs(day, x, q)); ST.ask({ right: res.ok ? ks : [], wrong: res.ok ? [] : ks, hint: !!c.helped, q: c.clues.slice(0, c.shown).map(q => q.t).join(' · '), a: day.yard[i].s }); }
  all.forEach(b => { b.disabled = true; }); $('btnMore').disabled = true; drawHud();
  el.classList.add('aim'); JU.play('fan', { g: .32 }); JU.feel('fan', { on: el });
  cry(el, '네 이놈!', 'red'); note('');
  const g = JU.bed.grid(); let lead = g.ms; while (lead < 110) lead += g.step; if (lead > 420) lead = 180;
  await JU.wait(lead);
  if (G.S !== S) return;
  el.classList.remove('aim');
  JU.play('drum', { f: 70, g: .8 }); JU.feel('drum');
  if (res.ok) {
    el.classList.add('hit'); all.forEach(b => { if (b !== el) b.classList.add('dim'); });
    answer(x, 'got');
    await JU.bang(el, { color: RED, shake: $('yard'), power: 9 });
    JU.play('run', { notes: [5, 7, 9].map(n => n + Math.min(5, st0)), at: .04, gap: .06, inst: 'pluck', g: .2 });
    earn(el, res.earn);
    note(res.early ? `첫 마디에 잡았다. ${R.base}냥에 덤 ${R.early}냥` : `잡았다. ${R.base}냥`);
    if (!res.duel) { G.lv = level(S.streak); drawHud(); await JU.wait(520); if (G.S === S) advance(); return; }
    await JU.wait(420);
    if (G.S !== S) return;
    // 피고가 닮은 놈에게 죄를 떠넘긴다
    const z = day.yard[c.rival], rv = sus(c.rival);
    rv.classList.remove('dim'); rv.classList.add('blamed');
    JU.play('pop', { f: 330, g: .26 }); JU.play('whoosh', { g: .1, dur: .12, up: true }); JU.punch(rv, { s: 1.2 }); JU.feel('press', { on: rv });
    cry(el, `억울하오! <b>${esc(z.s)}</b>의 짓이오!`);
    note(`${x.s}${pp(x.ko, '이', '가')} ${z.s}에게 죄를 떠넘긴다. 둘을 대질시킨다`);
    await JU.wait(780);
    if (G.S !== S) return;
    return enterDuel();
  }
  // 오판: 죄 없는 피고를 잡았다
  const real = sus(c.x);
  el.classList.add('miss'); real.classList.add('real'); all.forEach(b => { if (b !== el && b !== real) b.classList.add('dim'); });
  drawPlaint(true); answer(x, 'lost');
  G.lv = 0; G.mute = 8; drawHud();
  JU.play('thud', { g: .55 }); JU.play('kkwaeng', { g: .09, at: .02 }); JU.feel('wrong');
  JU.flash('#000', { a: .3, ms: 240 }); JU.shake($('yard'), { power: 9, ms: 300, rot: .5 });
  const mk = $('hudAnger').querySelectorAll('i')[S.anger - 1]; if (mk) { JU.slam(mk, { ms: 220, from: 3.2, rot: -6, rot0: -22 }); JU.play('pop', { f: 240, g: .2, at: .14 }); }
  cry(el, '생사람 잡네!', 'red');
  showReviewAccuse(res);
  G.busy = false; PD.sync();
}

// ---------- 대질 ----------
// 두 놈이 마주 선다(쿵, 쿵). 가운데에 증언이 한 장씩 떨어지고, 그것을 제 주인 쪽으로 쳐 보낸다
async function enterDuel() {
  const S = G.S, c = S.cur, day = DAYS[S.di], x = day.yard[c.x], z = day.yard[c.rival], L = $('btnL'), Rb = $('btnR');
  const side = (y, acc, key, pad) => `<kbd class="keyonly">${key}</kbd><kbd class="padonly">${pad}</kbd><span class="who">${acc ? '지목한 피고' : '떠넘겨진 상대'}</span><b${y.s.length >= 5 ? ' class="l5"' : ''}>${esc(y.s)}</b><i>${esc(y.ko)}</i><span class="pins"></span>`;
  L.className = 'side ' + (c.flip ? 'riv' : 'acc'); L.innerHTML = side(c.flip ? z : x, !c.flip, 'F', 'L');
  Rb.className = 'side ' + (c.flip ? 'acc' : 'riv'); Rb.innerHTML = side(c.flip ? x : z, c.flip, 'J', 'R');
  $('stmt').innerHTML = ''; $('beats').innerHTML = ''; $('beats').className = '';
  $('yard').hidden = true; $('plaint').hidden = true; $('duel').hidden = false; drawHud();      // 고변은 치운다: 들은 마디가 대질에 다시 나와도 눈앞에 답이 놓여 있지 않게
  JU.play('whoosh', { g: .12, dur: .16 });
  const g = JU.bed.grid(), d1 = g.ms, d2 = g.ms + Math.max(170, g.step);
  still(L); still(Rb);
  JU.enter(L, { x: -90, y: 0, ms: 170, delay: d1 }); JU.enter(Rb, { x: 90, y: 0, ms: 170, delay: d2 });
  JU.play('drum', { f: 92, g: .5, at: d1 / 1000 + .12 }); JU.play('drum', { f: 80, g: .56, at: d2 / 1000 + .12 }); JU.feel('drum', { at: d1 / 1000 + .12, k: .8 }); JU.feel('drum', { at: d2 / 1000 + .12 });
  note('');
  await JU.wait(d2 + 260);
  if (G.S !== S || S.cur !== c) return;
  nextStmt();
}
function nextStmt() {
  const S = G.S, c = S.cur, st = c.duel[c.at], n = R.beats[S.pace];
  $('stmt').innerHTML = `<div class="card"><span class="lb">${esc(labOf(st) || '증언')} · ${c.at + 1} / ${c.duel.length}</span>${stHTML(st)}</div>`;
  $('beats').className = ''; $('beats').innerHTML = n ? Array.from({ length: n }, () => '<i class="on"></i>').join('') : '<span class="nb">북이 박을 세지 않는다</span>';
  $('btnL').classList.remove('down'); $('btnR').classList.remove('down');
  JU.play('paper', { g: .2, dur: .1 }); JU.play('clack', { g: .14, f: 760, at: .1 }); JU.feel('page');
  JU.enter($('stmt').firstElementChild, { y: -44, ms: 160, s: 1.1 });
  G.busy = false; JU.rush = false; G.cd = !!n; G.cdFrom = performance.now() + 30000 / tempo(S);       // 놓인 지 반 박이 안 된 박은 세지 않는다
  note(); PD.sync();
}
// 북 한 박. force 는 검사에서 박을 직접 줄 때
function tickDuel(force) {
  const S = G.S; if (!counting() || (!force && performance.now() < G.cdFrom)) return null;
  const r = JP.beat(S); if (!r) return null;
  $('beats').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < r.left));
  if (r.left > 0) { if (r.left <= 3) { $('beats').classList.add('hurry'); JU.punch($('stmt').firstElementChild, { s: 1.035, ms: 130 }); } return r; }
  { const day = DAYS[S.di], c = S.cur; if (c && r.st) ST.ask({ shown: [stIs(day, day.yard[r.own === 'x' ? c.x : c.rival], r.st)], miss: true, hint: !!c.helped, q: r.st.t, a: '못 가름' }); }      // 북이 다 울릴 때까지 못 가른 증언은 답만 본 것으로
  duelMiss(r); return r;
}
// 증언을 한쪽으로 쳐 보낸다. dir = 'l' · 'r'
async function sort(dir) {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'duel' || !$('ov').hidden) return;
  const c = S.cur, card = $('stmt').firstElementChild; if (!card) return;
  const side = (dir === 'l') !== c.flip ? 'x' : 'y', btn = $(dir === 'l' ? 'btnL' : 'btnR'), st = c.duel[c.at];
  G.busy = true; G.cd = false; JU.rush = false;
  const res = JP.sort(S, side);
  if (res) { const day = DAYS[S.di], k = stIs(day, day.yard[res.own === 'x' ? c.x : c.rival], res.st); ST.ask({ right: res.ok ? [k] : [], wrong: res.ok ? [] : [k], hint: !!c.helped, q: res.st.t, a: day.yard[side === 'x' ? c.x : c.rival].s }); }
  note(''); btn.classList.add('down'); JU.play('fan', { g: .26 }); JU.feel('tap', { on: btn });
  const a = JU.mid(card), b = JU.mid(btn);
  const fly = anim(card, [{ transform: 'translate(0,0) scale(1) rotate(0deg)' }, { transform: `translate(${((b.x - a.x) * .86).toFixed(0)}px,${((b.y - a.y) * .7).toFixed(0)}px) scale(.5) rotate(${dir === 'l' ? -9 : 9}deg)` }], { duration: 110, easing: 'cubic-bezier(.5,0,.95,.6)', fill: 'forwards' });
  await JU.wait(110);
  if (G.S !== S) return;
  btn.classList.remove('down');
  if (!res.ok) { if (fly) fly.cancel(); JU.shake(card, { power: 7, ms: 240 }); return duelMiss(res); }
  // 바르게 갈랐다: 증언이 그 피고 아래에 붙는다. 하나씩 맞힐수록 소리가 높아지고 조각이 더 튄다
  $('stmt').innerHTML = '';
  const pins = btn.querySelector('.pins'); pins.insertAdjacentHTML('beforeend', `<span class="pin">${stHTML(st)}</span>`);
  JU.enter(pins.lastElementChild, { y: -10, ms: 140, s: 1.3 });
  const n = res.n, col = side === 'x' ? RED : JADE;
  JU.play('wood', { f: JU.note(4 + n * 2), g: .36 }); JU.play('drum', { f: 92 + n * 9, g: .42, dur: .22 });
  JU.ring(b.x, b.y, { color: col, r: 80 + n * 14 }); JU.burst(b.x, b.y, { n: 7 + n * 4, colors: [col, '#f3ead6', LAMP[1]], speed: 280 + n * 50, life: 420, size: 3.5, grav: 1000 });
  JU.punch(btn, { s: 1.05 + n * .02, ms: 200 }); JU.touch([GR.hit(0, Math.min(1, .5 + n * .1), { d: 8 + n * 2, lo: .35 + n * .06, snap: .8 }), GR.hit(58, .24 + n * .04, { d: 5, lo: .1 })], { on: btn }, 'pin');
  earn(btn, R.hit);
  if (!res.done) {
    const g = JU.bed.grid(); let lead = g.ms; while (lead < 210) lead += g.step;
    await JU.wait(Math.min(lead, 480));
    if (G.S !== S || S.cur !== c) return;
    return nextStmt();
  }
  // 다 갈랐다: 지목한 피고에게 罪 도장
  $('beats').innerHTML = '';
  await JU.wait(200);
  if (G.S !== S) return;
  const acc = $(c.flip ? 'btnR' : 'btnL'), lv0 = G.lv;
  seal(acc, '罪', 'red');
  await JU.bang(acc, { color: RED, shake: $('duel'), power: 10 });
  JU.play('gong', { g: .2, at: .03, dur: 1.5 }); JU.play('run', { notes: [5, 7, 9, 12].map(v => v + Math.min(6, S.streak)), at: .1, gap: .07 });
  G.lv = level(S.streak); drawHud();
  if (res.bonus || S.streak === 1) JU.punch($('runN'), { s: 1.5 });
  if (G.lv > lv0) { JU.play('chime', { f: JU.note(12 + G.lv * 2), g: .16, at: .4 }); const m = JU.mid($('hudRun')); JU.float(m.x, m.y + 26 * JU.unit(), '가락이 한 겹 붙는다', { rise: 60, ms: 900 }); }
  earn(acc, res.earn - R.hit);
  cry(acc, '죽을죄를 지었소!');
  note(`대질에서 이겼다. 덤 ${R.win}냥${res.bonus ? ` · 연승 덤 ${res.bonus}냥` : ''}`);
  await JU.wait(820);
  if (G.S === S) advance();
}
function seal(el, ch, cls) {
  const s = document.createElement('span'); s.className = 'seal ' + cls; s.textContent = ch; el.appendChild(s);
  const a = JU.slam(s, { ms: 110, from: 2.6, rot: -8, rot0: -20 }); if (a) a.onfinish = () => a.cancel();
}
// 헛짚었거나 북이 다 울렸다: 피고가 빠져나간다(放)
function duelMiss(res) {
  const S = G.S, c = S.cur, acc = $(c.flip ? 'btnR' : 'btnL'), card = $('stmt').firstElementChild;
  G.busy = true; G.cd = false; G.lv = 0; G.mute = 8; drawHud();
  $('beats').querySelectorAll('i').forEach(d => d.classList.remove('on'));
  if (card) card.classList.add('nope');
  JU.play('thud', { g: .55 }); JU.play('kkwaeng', { g: .08, at: .02 }); JU.feel('wrong');
  JU.shake($('duel'), { power: 8, ms: 280, rot: .4 });
  seal(acc, '放', 'jade');
  cry(acc, res.timeout ? '북이 다 울렸소!' : '거 보시오, 아니잖소!');
  showReviewDuel(res);
  G.busy = false; PD.sync();
}

// ---------- 되짚기 ----------
// 피고 하나의 증언을 줄로. 조문의 날은 조문 하나에 뒷구절 · 풀이를 붙여 한 줄로 묶는다
function lines(day, y) {
  if (day.kind !== 'jo') return y.st.map(s => ({ lab: labOf(s) + (s.of ? ' · ' + s.of : ''), t: s.t, ko: rel(s) ? '' : s.ko, sub: '', keys: [s.t] }));
  const out = [], by = {};
  y.st.forEach(s => { let L = by[s.g]; if (!L) { L = by[s.g] = { lab: '', t: s.g, ko: '', sub: [], keys: [] }; out.push(L); } L.keys.push(s.t); if (s.r === 'jo') L.ko = s.ko; else L.sub.push(s.t); });
  out.forEach(L => { L.sub = L.sub.join(' · '); });
  return out;
}
const colHTML = (day, y, who, cls, hl) => `<div class="col ${cls}"><h4><b>${esc(y.s)}</b><i>${esc(y.ko)}</i><em>${who}</em></h4><ul>${lines(day, y).map(L => `<li class="${L.keys.some(k => hl[k]) ? 'hl' : ''}">${L.lab ? `<u>${esc(L.lab)}</u>` : ''}<b${tc(L.t)}>${esc(L.t)}</b>${L.ko ? `<i>${esc(L.ko)}</i>` : ''}${L.sub ? `<small>${esc(L.sub)}</small>` : ''}</li>`).join('')}</ul></div>`;
const ackBtn = '<button class="big" id="btnAck" data-act="ack">알겠다<kbd class="padonly">A</kbd></button>';
function showRev(html) {
  say(html);
  JU.enter($('say').firstElementChild, { y: 16, ms: 190 }); JU.play('paper', { g: .2, at: .08 }); JU.feel('page', { at: .08 });
  note(''); $('court').scrollTop = $('court').scrollHeight;
  if (!PD.on) { const a = $('btnAck'); if (a && a.focus) a.focus({ preventScroll: true }); }
}
function showReviewAccuse(res) {
  const S = G.S, c = S.cur, day = DAYS[S.di], x = day.yard[res.x], p = day.yard[res.picked], hl = {};
  c.clues.forEach(s => { hl[s.t] = 1; });
  showRev(`<div class="rev bad"><p><b class="head">오판이다.</b> 이 고변의 범인은 <b>${esc(x.s)}</b>(${esc(x.ko)})${pp(x.ko, '이다', '다')}. 죄 없는 <b>${esc(p.s)}</b>${pp(p.ko, '을', '를')} 잡아 원성이 높아졌다.</p>
    <div class="cmp">${colHTML(day, x, '범인', 'acc', hl)}${colHTML(day, p, '지목한 피고', 'riv', {})}</div>
    <div class="revB"><span class="pen">원성 ${S.anger} / ${R.anger}${S.anger >= R.anger ? ' · 파직이다' : ''}</span>${ackBtn}</div></div>`);
}
function showReviewDuel(res) {
  const S = G.S, c = S.cur, day = DAYS[S.di], x = day.yard[c.x], z = day.yard[c.rival], own = res.own === 'x' ? x : z, hl = {};
  hl[res.st.t] = 1;
  const cx = colHTML(day, x, '지목한 피고', 'acc', hl), cz = colHTML(day, z, '떠넘겨진 상대', 'riv', hl);
  showRev(`<div class="rev"><p><b class="head">${res.timeout ? '북이 다 울렸다.' : '헛짚었다.'}</b> 「${esc(res.st.t)}」${pp(stKo(res.st), '은', '는')} <b>${esc(own.s)}</b>(${esc(own.ko)})의 증언이다. 대질에서 져서 이긴 덤과 연승이 없다.</p>
    <div class="cmp">${c.flip ? cz + cx : cx + cz}</div>
    <div class="revB"><span class="pen"></span>${ackBtn}</div></div>`);
}
function ack() { const S = G.S; if (!S || G.busy || !JP.ack(S)) return; JU.play('tick', { g: .14 }); JU.feel('tap'); advance(); }
// 사건을 닫고 다음 사건을 부른다
async function advance() {
  const S = G.S; if (!S) return;
  G.busy = true; G.cd = false;
  JU.play('whoosh', { g: .1, dur: .15 });
  const a = JU.leave($('plaint'), { x: 70, y: 0, ms: 150 }), b = JU.leave($('say'), { y: 10, ms: 150 });
  await JU.wait(160);
  if (G.S !== S) return;
  if (a) a.cancel(); if (b) b.cancel();
  say(''); G.shown = S.coins; $('coinN').textContent = G.shown;
  const nx = JP.next(S);
  G.busy = false;
  if (nx === 'end') return endDay();
  if (nx === 'idle') callCase();
}
// 엽전이 날아와 쌓인다. 한 닢 닿을 때마다 소리 하나 · 숫자 하나
function earn(from, n) {
  const to = $('hudCoins'), S = G.S; if (n <= 0) return;
  const land = i => { if (G.S !== S) return; if (G.shown < S.coins) G.shown++; $('coinN').textContent = G.shown; JU.play('coin', { i, g: .18 }); JU.feel('coin'); JU.punch($('coinN'), { s: 1.3, ms: 140 }); };
  if (JU.fast || JU.calm || !from.animate) { G.shown = S.coins; $('coinN').textContent = G.shown; JU.play('coin'); return; }
  const a = JU.mid(from), b = JU.mid(to);
  JU.float(b.x, b.y + 34 * JU.unit(), `+${n}냥`, { rise: 60, ms: 800 });            // 얼마가 붙는지는 엽전이 쌓이는 자리 아래에 뜬다(피고 위의 외침을 가리지 않게)
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'flycoin'; document.body.appendChild(c);
    const u = JU.unit(), h = 7 * u, dx = (Math.random() - .5) * 90 * u, dy = (-30 - Math.random() * 60) * u;      // 엽전의 반 너비 · 튀는 거리도 화면 배율만큼
    const an = c.animate([{ transform: `translate(${a.x - h}px,${a.y - h}px) scale(.3)`, opacity: 0 }, { transform: `translate(${a.x - h + dx}px,${a.y - h + dy}px) scale(1.15)`, opacity: 1, offset: .32 }, { transform: `translate(${b.x - h}px,${b.y - h}px) scale(.7)`, opacity: 1 }], { duration: 400, delay: 40 + i * Math.max(30, 56 - i * 3), easing: 'cubic-bezier(.45,0,.65,1)', fill: 'both' });
    an.onfinish = () => { c.remove(); land(i); };
  }
}

// ---------- 하루 마감 ----------
async function endDay() {
  const S = G.S; if (!S || G.ended) return;
  G.ended = true; G.run = false; G.busy = true; G.cd = false; JU.rush = false; bedStop();
  const r = JP.result(S), day = DAYS[S.di];
  JP.note(db, S); ST.end(r.closed ? 'loss' : r.pass ? 'clear' : 'loss', { points: r.profit });
  const rec = db.day[day.id] || (db.day[day.id] = { best: 0, days: 0, pass: false }), isBest = !rec.days || r.profit > rec.best, firstPass = r.pass && !rec.pass;
  rec.days++; rec.best = Math.max(rec.best, r.profit); rec.pass = rec.pass || r.pass; save();
  say(''); note('');
  const missed = S.log.map(c => {
    const x = day.yard[c.x], z = day.yard[c.rival];
    if (!c.ok) { const p = day.yard[c.picked]; return `<tr><th>${esc(x.s)}</th><td>오판</td><td>「${c.clues.slice(0, c.shown).map(s => esc(s.t)).join(' · ')}」에 <s>${esc(p.s)}</s>${pp(p.ko, '을', '를')} 지목했다</td></tr>`; }
    if (c.won === false) { const st = c.duel[c.miss.at], o = st.own === 'x' ? x : z; return `<tr><th>${esc(x.s)}</th><td>대질</td><td>${esc(z.s)}${pp(z.ko, '과', '와')} 가르다가 놓쳤다: 「${esc(st.t)}」${pp(stKo(st), '은', '는')} <b>${esc(o.s)}</b>의 증언</td></tr>`; }
    return '';
  }).join('');
  const nextDay = DAYS[S.di + 1];
  const verdict = r.pass ? `${R.pass}냥을 넘겼다. ${esc(day.han)}의 날을 뗐다.` : r.closed ? '원성이 다 차서 파직되었다.' : `${R.pass}냥에 ${R.pass - r.profit}냥 모자란다.`;
  ov('end', `<h2>하루 마감 · ${NTH[S.di]} 날 <small>${esc(day.han)} · ${PACE[S.pace]}</small></h2>
    <p>사건 ${r.tried}건 가운데 범인을 <b>${r.right}번</b> 바르게 지목했고, 대질은 <b>${r.won}번</b> 이겼다${r.wrong ? `. 오판 ${r.wrong}번` : ''}${r.helped ? `. 족보를 편 사건 ${r.helped}건` : ''}${r.left ? `. 파직되어 못 본 사건 ${r.left}건` : ''}.</p>
    <dl class="ledger"><dt>지목한 값${r.early ? ` (첫 마디에 잡은 것 ${r.early}건)` : ''}</dt><dd id="ldFee">0</dd><dt>대질한 값${r.won ? ` (이긴 대질 ${r.won}번)` : ''}</dt><dd id="ldDuel">0</dd><dt>연승 덤${r.top > 1 ? ` (가장 길게 ${r.top}연승)` : ''}</dt><dd id="ldBonus">0</dd><dt class="sum">오늘 녹봉</dt><dd class="sum" id="ldSum">0</dd></dl>
    <p class="verdict${r.pass ? ' pass' : ''}" id="ldVerdict" style="visibility:hidden">${verdict}${isBest && r.profit > 0 ? ' 새 기록.' : ''}</p>
    ${missed ? `<h3>오늘 놓친 것</h3><table class="missed">${missed}</table>` : ''}
    <div class="row"><button class="big" data-act="again" data-k="again">한 번 더</button>${nextDay ? `<button class="big ghost" data-act="nextday" data-k="nextday">다음 날 · ${esc(nextDay.han)}</button>` : ''}<button class="big ghost" data-act="home" data-k="home">날 고르기</button></div>`);
  // 장부가 한 줄씩 적힌다: 북 한 번 → 숫자가 차르르 → 합계에 쾅
  JU.play('drum', { f: 72, g: .7 }); JU.feel('drum');
  await JU.wait(240);
  await JU.count($('ldFee'), 0, r.fees, { ms: 400, note: 5 });
  JU.play('rim'); JU.feel('rim'); await JU.wait(130);
  if (r.duels) { await JU.count($('ldDuel'), 0, r.duels, { ms: 340, note: 7 }); JU.play('rim'); JU.feel('rim'); await JU.wait(130); }
  if (r.bonus) { await JU.count($('ldBonus'), 0, r.bonus, { ms: 260, note: 10 }); JU.play('rim'); JU.feel('rim'); await JU.wait(130); }
  await JU.wait(160);
  if (G.S !== S || G.ovId !== 'end') return;
  $('ldFee').textContent = r.fees; $('ldDuel').textContent = r.duels; $('ldBonus').textContent = r.bonus; $('ldSum').textContent = r.profit;
  $('ldVerdict').style.visibility = 'visible';
  if (r.pass) { JU.bang($('ldSum'), { color: RED, shake: $('ovBox'), power: 7, feel: 'gong' }); JU.play('gong', { at: .05, g: firstPass ? .5 : .3 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], at: .12, gap: .085 }); const m = JU.mid($('ldSum')); JU.burst(m.x, m.y, { n: 26, shape: 'coin', colors: LAMP, speed: 460, size: 6, life: 1000, spread: Math.PI * 1.2 }); }
  else { JU.play('thud', { g: .5 }); JU.feel('lose'); JU.punch($('ldSum'), { s: 1.12 }); }
  G.busy = false; PD.sync();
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
  if ($('ov').hidden || G.ovId === 'end' || G.ovId === 'intro') return;      // 하루 마감 · 하루 시작 창은 제 단추로만 닫힌다
  $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 });
  const f = G.ovDone; G.ovDone = null; if (f) f();
  note(); PD.sync();
}
// 족보: 그날 마당에 앉은 피고와 그 증언을 표 한 장으로
function bookBody(di, used) {
  const day = DAYS[di];
  const tv = (t, ko) => `<span class="tv"><b${tc(t)}>${esc(t)}</b>${ko ? `<i>${esc(ko)}</i>` : ''}</span>`;
  const of = (y, r) => y.st.filter(s => s.r === r).map(s => rel(s) ? tv(Array.from(s.t)[0], s.ko) : tv(s.t, s.ko)).join('');
  const nm = y => `<th><b>${esc(y.s)}</b><i>${esc(y.ko)}</i></th>`;
  let head, rows;
  if (day.kind === 'yuk') { head = ['季節', '特徵', '性質 → 發現']; rows = day.yard.map(y => `<tr>${nm(y)}<td>${of(y, 'gye')}</td><td>${of(y, 'teuk')}</td><td>${y.st.filter(s => s.r === 'seong').map(s => `<span class="pairl">${tv(s.t, s.ko)}<em>→</em>${y.st.filter(b => b.of === s.t).map(b => tv(b.t, b.ko)).join('')}</span>`).join('')}</td></tr>`); }
  else if (day.kind === 'jeong') { head = ['氣의 변화', '五臟', '이긴다', '진다']; rows = day.yard.map(y => `<tr>${nm(y)}<td>${of(y, 'gi')}</td><td>${of(y, 'jang')}</td><td>${of(y, 'win')}</td><td>${of(y, 'lose')}</td></tr>`); }
  else if (day.kind === 'tri') { head = ['단서', '핵심어', '닮은 상대']; rows = day.yard.map(y => `<tr>${nm(y)}<td>${of(y, 'c1')}${of(y, 'c2')}</td><td>${of(y, 'key')}</td><td>${y.riv.map(r => tv(day.yard[r].s, day.yard[r].ko)).join('')}</td></tr>`); }
  else { head = ['條文 · 뒷구절 · 풀이']; let g = null; rows = day.yard.map(y => `${y.grp !== g ? `<tr class="gh"><th colspan="2">${esc(g = y.grp)}</th></tr>` : ''}<tr>${nm(y)}<td>${lines(day, y).map(L => `<span class="jol">${tv(L.t, L.ko)}<small>${esc(L.sub)}</small></span>`).join('')}</td></tr>`); }
  const made = day.kind === 'tri' ? day.yard.filter(y => !y.pair.length) : [];
  return `<h2>족보 <small>${NTH[di]} 날 · ${esc(day.han)} ${esc(day.ko)}</small></h2>
    ${used ? '<p class="fine warn">족보를 폈다. 이 사건에는 첫 마디 덤과 연승이 붙지 않는다.</p>' : ''}
    <p class="fine">${esc(day.sub)}. 마당에도 이 차례로 앉는다.</p>
    <table class="book"><tr><th></th>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table>
    ${made.length ? `<p class="fine">${made.map(y => esc(y.s)).join(' · ')}${pp(made[made.length - 1].ko, '은', '는')} 덱에 감별 짝이 없어서 이 놀이가 서로 짝지었다.</p>` : ''}
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
// di 를 주면 그날의 족보(처음 화면에서). 재판 중에는 고변을 듣는 동안에만 펴지고, 펴면 그 사건은 덤과 연승이 없다
function openBook(di) {
  const S = G.S, back = G.ovId === 'intro' && !$('ov').hidden ? intro : null;
  if (!$('ov').hidden && !back) return;
  let used = false;
  if (S && G.run) {
    if (S.phase === 'duel') { JU.play('rim', { g: .2 }); JU.feel('deny'); note('대질 중에는 족보를 못 편다', true); return; }
    if (S.phase === 'hear') { JP.book(S); ST.hint('족보'); used = true; $('plaint').classList.add('helped'); }
  }
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page');
  ov('book', bookBody(di === undefined ? S.di : di, used), back);
}
function openHow() {
  if (!$('ov').hidden && G.ovId !== '') return;
  JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2>
    <ol>
      <li>사건마다 <b>고변</b> 한 마디가 적혀 온다. 마당에 꿇어앉은 피고 가운데 범인을 눌러 <b>지목</b>한다. 바르게 지목하면 ${R.base}냥.</li>
      <li>확신이 없으면 <b>더 듣는다</b>. 첫 마디만 듣고 맞히면 덤 ${R.early}냥이 붙는다.</li>
      <li>잡힌 피고는 닮은 놈에게 죄를 떠넘긴다. 둘을 <b>대질</b>시킨다. 증언이 한 장씩 나오면 둘 가운데 누구의 것인지 가른다. 하나 가를 때마다 ${R.hit}냥, ${R.duel}개를 다 가르면 덤 ${R.win}냥.</li>
      <li>대질에서는 <b>북</b>이 박을 센다. 북이 다 울리도록 못 가르거나 헛짚으면 대질에서 진다. 벌은 없지만 이긴 덤과 연승을 잃는다.</li>
      <li>죄 없는 피고를 지목하면 <b>오판</b>이다. 원성이 ${R.anger}번 쌓이면 그날로 파직된다.</li>
      <li>사건을 깨끗이 끝내면(바르게 지목하고 대질도 이김) 연승이 쌓여 덤이 ${R.combo}냥까지 붙고, 깔린 가락이 한 겹씩 두꺼워진다.</li>
      <li><b>족보</b>는 고변을 듣는 동안 펴 볼 수 있다. 펴 본 사건에는 첫 마디 덤과 연승이 붙지 않는다. 대질 중에는 못 편다.</li>
      <li>하루에 사건 ${R.cases}건. 파직되지 않고 <b>${R.pass}냥</b>을 벌면 그날을 뗀 것이다.</li>
    </ol>
    <p class="fine">빠르기: <b>느긋</b>은 북이 박을 세지 않고, <b>보통</b>은 증언 하나에 북 ${R.beats.mid}박, <b>불호령</b>은 ${R.beats.fast}박이다.</p>
    <p class="fine">글쇠: 피고를 누르면 지목한다. 화살표로 피고를 옮기고 Enter · <b>D</b> 더 듣는다 · <b>R</b> 족보 · 대질은 <b>F</b>(또는 ←) 왼쪽, <b>J</b>(또는 →) 오른쪽 · <b>M</b> 소리.</p>
    <p class="fine padonly">컨트롤러: 방향 단추나 스틱으로 피고를 옮기고 <b>A</b> 지목, <b>Y</b> 더 듣는다, 대질은 <b>L</b> 왼쪽 · <b>R</b> 오른쪽(ZL · ZR 도 같다), <b>B</b> 창 닫기, <b>+</b> 족보, <b>−</b> 놀이법.</p>
    <p class="fine">피고의 자리는 날마다 늘 같다. 자리째로 외우면 빨라진다. 지목은 깔린 북 박의 다음 칸에 맞춰 떨어진다.</p>
    <p class="fine">피고와 증언은 모두 한의카드 풍뢰패(病因病機) 덱의 패와 연결에서 가져왔다. 떠넘기는 상대는 六淫 · 七情의 날에는 같은 마당의 다른 피고, 병기의 날에는 덱의 감별 짝, 病機十九條의 날에는 같은 갈래(五臟 · 上下 · 六氣)의 피고다.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (!$('ov').hidden) return;
  ov('quit', `<h2>오늘 재판을 그만둘까</h2><p>그만두면 오늘 본 사건은 기록에 남지 않는다.</p><div class="row"><button class="big" data-act="close" data-k="close">계속 본다</button><button class="big ghost" data-act="home" data-k="home">그만둔다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, book: () => openBook(), quit: openQuit, close: ovClose, open: openCourt, ack, more,
  left: () => sort('l'), right: () => sort('r'),
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('wood'); } if (G.S && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  pace() { const o = ['slow', 'mid', 'fast']; db.pace = o[(o.indexOf(db.pace) + 1) % 3]; save(); setOpts(); JU.play('tick', { f: JU.note(6 + o.indexOf(db.pace) * 2), g: .16 }); JU.feel('tap'); },
  again() { const di = G.S.di; $('ov').hidden = true; G.ovId = ''; start(di); },
  nextday() { const di = G.S.di + 1; $('ov').hidden = true; G.ovId = ''; start(di); },
  home() { title(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button');
  if (!t) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock();
  if (t.dataset.s !== undefined) return accuse(+t.dataset.s);
  if (t.dataset.day !== undefined) return start(+t.dataset.day);
  if (t.dataset.bookday !== undefined) return openBook(+t.dataset.bookday);
  const f = ACT[t.dataset.act]; if (f) f(t);
});
// 연출이 도는 동안 한 번 더 누르면 남은 연출을 건너뛴다. 고변이 적히는 동안 누르면 바로 다 적힌다
document.addEventListener('pointerdown', () => { if (G.busy) JU.rush = true; else if (G.S && G.run) stopType(); });
// 화살표로 마당의 피고 사이를 옮긴다. 위아래는 가장 가까운 줄에서 가장 가까운 자리로
function arrow(key) {
  const ls = Array.from($('yard').querySelectorAll('.sus')).filter(b => !b.disabled && b.offsetParent !== null); if (!ls.length) return false;
  const cur = ls.indexOf(document.activeElement); let to = cur;
  if (cur < 0) to = 0;
  else if (key === 'ArrowLeft') to = (cur - 1 + ls.length) % ls.length;
  else if (key === 'ArrowRight') to = (cur + 1) % ls.length;
  else {
    const m = ls.map(b => JU.mid(b)), me = m[cur], up = key === 'ArrowUp'; let bs = Infinity;
    m.forEach((q, j) => { const dy = (q.y - me.y) * (up ? -1 : 1); if (dy < 8) return; const sc = dy * 3 + Math.abs(q.x - me.x); if (sc < bs) { bs = sc; to = j; } });
  }
  ls[to].focus(); if (to !== cur) { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); }
  return true;
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { ovClose(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 F · J · D · R · M 이 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (G.busy && (k === 'Enter' || k === ' ')) JU.rush = true;
  if (k === 'm') return ACT.sound();
  if (!$('ov').hidden) { if (G.ovId === 'book' && k === 'r') ovClose(); return; }
  const S = G.S; if (!S || !G.run || e.repeat) return;
  if (k === 'r') return openBook();
  if (S.phase === 'hear') {
    if (k === 'd') return more();
    if (k.indexOf('Arrow') === 0 && arrow(k)) e.preventDefault();
  } else if (S.phase === 'duel') {
    if (k === 'f' || k === 'ArrowLeft') { e.preventDefault(); sort('l'); }
    else if (k === 'j' || k === 'ArrowRight') { e.preventDefault(); sort('r'); }
  }
});

// ---------- 컨트롤러 ----------
const padL = () => { if ($('ov').hidden) sort('l'); };
const padR = () => { if ($('ov').hidden) sort('r'); };
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : 'g' + (G.S.cur ? G.S.cur.no : 0) + G.S.phase,
  pick: (ls, ctx, pt) => {
    if (ctx[0] === 'o') return ls.find(e => e.classList.contains('big')) || ls[0] || null;
    if (ctx === 't') return ls.find(e => e.dataset.day !== undefined) || null;
    const a = ls.find(e => e.id === 'btnAck'); if (a) return a;
    const ss = ls.filter(e => e.classList.contains('sus'));                 // 첫 사건은 첫 피고, 그 뒤로는 앞 사건에서 짚던 자리와 가장 가까운 피고
    return ss.length ? (pt && G.S && G.S.pos > 0 ? PD.near(ss, pt) : ss[0]) : null;
  },
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#plaint') ? 'plaint' : el.closest('#yard') ? 'yard' : el.closest('#duel') ? 'duel' : el.closest('#say') ? 'say' : '',
  wrap: el => el.classList.contains('sus') || el.classList.contains('side'),
  scroll: () => !$('ov').hidden ? $('ovBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; else if (G.S && G.run) stopType(); },
  back: () => !$('ov').hidden && G.ovId === 'intro' ? ACT.home : !$('ov').hidden && G.ovId !== 'end' ? ovClose : G.busy ? PD.wait : $('ov').hidden && G.S && $('clues').querySelector('.ch:not(.on)') ? PD.wait : null,      // 고변이 적히는 동안의 B 는 글을 마저 적는다
  on: {
    y: () => { if ($('ov').hidden) more(); },
    l: padL, zl: padL, r: padR, zr: padR,
    plus: () => { if (!$('ov').hidden) { if (G.ovId === 'book') ovClose(); else if (G.ovId === 'intro') openBook(); } else if (G.S) openBook(); },
    minus: () => { if (!$('ov').hidden) { if (G.ovId === 'how') ovClose(); } else openHow(); },
  },
});

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  DS.init({ audio: () => JU.A && JU.A.ctx });
  title();
  if (Q.has('day')) start(Math.max(0, Math.min(DAYS.length - 1, +Q.get('day'))));
  if (!JU.fast) requestAnimationFrame(frame);
}
window.WONNIM = { G, D, R, JP, beat: () => tickDuel(true), db: () => db };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
