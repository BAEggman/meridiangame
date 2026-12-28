/* 세포막 검문소 — 화면 · 소리 · 조작. 규칙은 core.js(GS), 손맛과 소리는 kit/juice.js(JU), 컨트롤러는 kit/pad.js(PD). */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = GS.load(DATA), R = GS.RULE, KO = D.ko, LAB = D.lab, REGS = D.regs;
const KEY = 'simsa.v1';
let db = { sound: true, buzz: true, aBelow: false, pace: 'mid', solo: false, day: {}, f: {}, lvMode: 'auto', lv: {} };      // lvMode: 'auto'(맞춤) 또는 1~5 · lv[규정] = 맞춤이 지금 잡고 있는 단
const G = { S: null, run: false, busy: false, ended: false, ovId: '', ovDone: null, shown: 0, lv: 0, mute: 0, last: 0, tabs: [], tab: 0, say: 0, beat: 0 };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const SEAL = '#2f8a57', TOE = '#b3312b', BRASS = ['#f6e3a4', '#cfa84f', '#8c6c26'];
const NTH = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째'], PACE = { slow: '느긋', mid: '보통', fast: '유행철' };
const SHORT = REGS.map(r => r.han[0]);                    // 규정마다 한 글자 표: 十 七 配 八 劑 命
const clocked = S => !!R.pace[S.pace];

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  delete db.padSwap;                                    // 예전 판의 값. 패드 이름을 보고 뒤집어 읽던 때의 것이라 뜻이 달라졌으므로 지운다
  if (d && d.db) db = Object.assign(db, d.db);
  if (!(db.pace in R.pace)) db.pace = 'mid';
  if (db.lvMode !== 'auto' && !(db.lvMode >= 1 && db.lvMode <= GS.TOP)) db.lvMode = 'auto'; if (!db.lv || typeof db.lv !== 'object') db.lv = {};
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// 값 하나: 한자 아래에 읽기. 우리말로만 된 값은 조금 작게
const hk = x => KO[x] ? `<b>${esc(x)}</b><i>${esc(KO[x])}</i>` : `<b${/[가-힣]/.test(x) ? ' class="kor"' : ''}>${esc(x)}</b>`;
// 받침에 따라 조사를 고른다(한자는 읽기로 본다)
// 숫자(CD8 = 팔) · 로마자(L · M · N · R) · 로마 숫자 I(일)로 끝나는 값은 읽는 소리로 본다. 괄호로 끝나면 괄호 안의 마지막 글자
const pp = (w, a, b) => {
  const s = String(KO[w] || w).replace(/[^0-9A-Za-z가-힣]+$/, ''), c = s.slice(-1);
  if (/[가-힣]/.test(c)) return (c.charCodeAt(0) - 0xAC00) % 28 > 0 ? a : b;
  if (/[0-9]/.test(c)) return '013678'.indexOf(c) >= 0 ? a : b;
  if (/(^|[^A-Za-z])I$/.test(s)) return a;
  return /[LMNRlmnr]/.test(c) ? a : b;
};
const lab = rel => LAB[rel][0];
const level = n => n >= 9 ? 4 : n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;      // 연속이 길수록 깔린 가락이 한 겹씩 는다

// ---------- 난이도 ----------
// 주소에 lv 가 있으면 그 단(검사 · 사진용), 단을 직접 골랐으면 그 단, 맞춤이면 날마다 따로 잡힌 단. 맞춤은 1단에서 시작한다(예전 규칙으로 이미 뗀 날은 3단에서)
const fixedLv = () => Q.has('lv') ? GS.level(Q.get('lv')).n : db.lvMode === 'auto' ? 0 : GS.level(db.lvMode).n;
const autoLv = reg => { const r = db.day[reg.id]; return GS.level(db.lv[reg.id] || (r && r.pass ? 3 : 1)).n; };
const lvOf = reg => fixedLv() || autoLv(reg);
const lvName = n => `${n}단 ${GS.level(n).name}`;
const lvText = L => `${L.tell ? '틀린 값이 든 장인지 적어 줌' : '틀린 값이 있는지는 안 알려 줌'} · 서류 ${L.lines ? `${L.lines}줄까지` : `${R.lines[1]}줄까지`} · 입국자 간격 ${L.gap === 1 ? '그대로' : `${L.gap}배`} · 규정집을 펴면 시계가 ${L.pause ? '선다' : '간다'} · 벌점 ${L.strikes}`;
function drawLv() {
  const m = fixedLv();
  $('lvRow').innerHTML = '<span class="lbl">난이도</span>' + [0].concat(GS.LEVELS.map(L => L.n)).map(n => `<button class="pill lv" data-act="lv" data-lv="${n || 'auto'}" data-k="lv${n}" aria-pressed="${n === m}">${n ? lvName(n) : '맞춤'}</button>`).join('');
  $('lvNote').innerHTML = m ? `<b>${lvName(m)}</b> · ${lvText(GS.level(m))}${m === GS.TOP ? ' (본디 규칙)' : ''}` : `<b>맞춤</b> · 날마다 1단에서 시작한다. 하루에 ${R.pass} ATP 를 넘기면 다음에 한 단 오르고, 문을 닫거나 ${Math.ceil(R.pass * GS.FIT.down)} ATP 를 못 벌면 한 단 내린다. 지금 단은 날 이름 옆에 적혀 있다. 연습 날에는 안 움직인다.`;
}
function drawDays() {
  const m = fixedLv();
  $('days').innerHTML = REGS.map((r, i) => {
    const rec = db.day[r.id], top = rec && (rec.top || (rec.pass ? GS.TOP : 0));
    return `<li><button class="dayc${rec && rec.pass ? ' done' : ''}" data-day="${i}" data-k="day${i}"><span class="nth">${NTH[i]} 날</span><b>${esc(r.han)}</b><i>${esc(r.ko)}</i><span class="rec">${m ? '' : `<em class="lvtag">${lvName(autoLv(r))}</em> · `}${rec && rec.days ? `${rec.days}일 · 최고 ${rec.best} ATP${rec.pass ? ' · 뗌' : top ? ` · ${top}단 통과` : ''}` : `규정 ${i + 1}장`}</span></button><button class="mini" data-bookday="${i}" data-k="bk${i}" aria-label="${esc(r.han)} 규정집 읽기">규정집</button></li>`;
  }).join('');
}

// ---------- 처음 화면 ----------
function title() {
  ST.end('quit');                                          // 하루를 마감하기 전에 나오면 그만둔 판으로 남는다
  bedStop(); G.S = null; G.run = false; G.busy = false; JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; G.ovId = '';
  drawLv(); drawDays();
  setOpts(); PD.note(); PD.sync();
}
function setOpts() {
  $('btnPace').textContent = '빠르기 ' + PACE[db.pace]; $('btnSolo').textContent = db.solo ? '그날 규정만' : '지난 규정 섞음';
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  const g = R.pace[db.pace];
  $('optNote').textContent = (g ? `빠르기 ${PACE[db.pace]}: 입국자가 ${g[0]}초에서 ${g[1]}초 간격으로 온다.` : '빠르기 느긋: 시계가 없는 연습이다. 뗀 것으로 치지 않는다.') + (db.solo ? ' 그날 규정만 나온다(첫째 날 말고는 연습으로 친다).' : ' 지난 날의 규정도 섞여 나온다.');
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추나 스틱으로 값을 옮기고 <b>A</b> 짚기 · <b>L</b> 거부 · <b>R</b> 통과(ZL · ZR 도 같다) · <b>B</b> 짚은 것 떼기 · 창 닫기 · <b>+</b> 규정집 · <b>−</b> 놀이법. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${st.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${st.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 누른다.`;
}

// ---------- 하루 시작 ----------
// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: v/규정|대상|항목 = 그 줄의 맞는 값(심사) · fix/… = 잡아낸 값의 바른 값 고르기. 규정집을 펴 본 서류는 도움으로 남는다
const stRow = (row, fix) => [(fix ? 'fix/' : 'v/') + row.key, `${row.s} ${GS.D.lab[row.rel][0]} = ${row.v.join(' · ')}` + (fix ? ' (바른 값 고르기)' : '')];
const ST_SAID = { 'pass-ok': '통과', missed: '통과 (틀린 값을 놓침)', caught: '거부', wrongspot: '거부 (다른 값을 짚음)', 'clean-rejected': '거부 (틀린 값이 없었음)' };

function start(di) {
  JU.unlock();
  const seed = Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  G.S = GS.day(di, seed, db.f, { pace: db.pace, solo: db.solo, lv: lvOf(REGS[di]) });
  ST.begin('simsa', { mode: db.solo ? '그날 규정만' : '심사', name: REGS[di].han, n: di + 1 });
  G.shown = 0; G.run = false; G.busy = false; G.ended = false; G.lv = 0; G.mute = 0; JU.rush = false;
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  $('slip').innerHTML = ''; $('ink').className = ''; say('');
  drawHud(); drawSeats(); drawRegs(); drawDue(); note('');
  intro();
}
const secs = x => String(Math.round(x * 10) / 10);
function intro() {
  const S = G.S, r = REGS[S.di], g = R.pace[S.pace], old = S.act.filter(x => x !== S.di);
  JU.play('paper', { g: .26 }); JU.feel('page');
  ov('intro', `<h2>${NTH[S.di]} 날 · ${esc(r.han)} <small>${esc(r.ko)}</small></h2>
    <p>오늘 새로 드는 규정: <b>${esc(r.sub)}</b>.</p>
    ${old.length ? `<p>지난 규정 ${old.map(x => `<b class="han">${esc(REGS[x].han)}</b>`).join(' · ')}도 섞여 나온다. 같은 대상이 여러 규정에 걸려 있으면 한 장에 함께 적혀 온다.</p>` : ''}
    <p class="fine">${g ? `빠르기 ${PACE[S.pace]}: 입국자 ${S.n}명이 ${secs(g[0] * S.L.gap)}초에서 ${secs(g[1] * S.L.gap)}초 간격으로 온다. 기다리는 자리는 ${R.seats}개. ${S.L.pause ? '규정집을 펴 보는 동안에는 시계가 선다.' : '규정집을 펴 보는 동안에도 입국자는 온다.'}` : `빠르기 느긋: 시계가 없는 연습이다. 입국자 ${S.n}명이 기다려 준다. 뗀 것으로 치지는 않는다.`}${S.solo && S.di ? ' 그날 규정만 나오는 연습이다.' : ''}</p>
    <p class="fine" id="introLv">난이도 <b>${lvName(S.lv)}</b>${fixedLv() ? '' : '(맞춤)'} · ${lvText(S.L)}.</p>
    <div class="row"><button class="big" data-act="open" data-k="open">검문소를 연다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="book" data-k="book">규정집 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기<kbd class="padonly">B</kbd></button></div>`);
}
function openShop() {
  if (!G.S || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true; G.last = 0;
  JU.play('drum', { f: 88, g: .6 }); JU.play('whoosh', { up: true, g: .16 }); JU.feel('drum');
  bedStart(); note(); PD.sync();
}

// ---------- 그리기 ----------
function drawHud() {
  const S = G.S, r = REGS[S.di];
  $('hudDay').innerHTML = `${NTH[S.di]} 날<span class="reg"> · ${esc(r.han)}</span><small>${S.lv}단<span class="pc"> · ${PACE[S.pace]}${S.solo && S.di ? ' · 이 규정만' : ''}</span></small>`;
  $('hudWho').textContent = `입국자 ${Math.min(S.n, S.served + S.lost + (S.desk && S.phase !== 'done' ? 1 : 0))} / ${S.n}`;
  $('hudRun').innerHTML = `<span class="lbl">연속</span><b id="runN">${S.streak}</b><span class="pips">${[1, 2, 3, 4].map(i => `<i class="${G.lv >= i ? 'on' : ''}"></i>`).join('')}</span>`;
  $('hudStrikes').classList.toggle('many', S.L.strikes > 3); $('hudStrikes').innerHTML = '<span class="lbl">벌점</span>' + Array.from({ length: S.L.strikes }, (_, i) => `<i class="${i < S.strikes ? 'on' : ''}">벌</i>`).join('');
  $('coinN').textContent = G.shown;
}
function drawSeats() {
  const S = G.S;
  $('seats').innerHTML = Array.from({ length: R.seats }, (_, i) => { const sl = S.wait[i]; return `<div class="seat">${sl ? `<div class="tag" data-no="${sl.no}"><b>${sl.no}번</b></div>` : ''}</div>`; }).join('');
  $('queue').classList.toggle('full', clocked(S) && S.wait.length >= R.seats && S.arrived < S.n);
  $('queue').classList.toggle('noclock', !clocked(S));
}
function drawDue() {
  const S = G.S; if (!S) return;
  $('due').firstElementChild.style.transform = `scaleX(${GS.due(S).toFixed(3)})`;
  const q = $('bookQ'); if (q) q.textContent = clocked(S) && G.run ? `기다리는 입국자 ${S.wait.length} / ${R.seats}` : '';
}
function drawRegs() {
  const S = G.S;
  $('regs').innerHTML = '<div class="rlab">오늘의 규정</div>' + S.act.map(r => `<button class="regb${r === S.di && S.act.length > 1 ? ' new' : ''}" data-reg="${r}" data-k="reg${r}"><u>${SHORT[r]}</u><b>${esc(REGS[r].han)}</b><i>${esc(REGS[r].ko)}</i></button>`).join('') + `<p class="fine">누르면 규정집이 그 장으로 펴진다${clocked(S) ? (S.L.pause ? '. 펴 보는 동안에는 시계가 선다' : '. 펴 보는 동안에도 입국자는 온다') : ''}.</p>`;
}
// 도장 사이의 한마디. msg 가 없으면 지금 할 일을 적는다
function note(msg, warn) {
  clearTimeout(G.say);
  const S = G.S, el = $('padMid');
  const base = !S || !G.run ? '' : S.phase === 'check' ? (S.mark ? '짚었다. 거부를 찍으면 돌려보낸다' : '틀린 값이 있으면 짚고 거부, 없으면 통과') : S.phase === 'fix' ? '바른 값을 고른다. 틀려도 벌은 없다' : S.phase === 'idle' ? '다음 입국자를 기다린다' : '';
  el.textContent = msg === undefined ? base : msg; el.classList.toggle('warn', !!warn);
  if (msg) { JU.punch(el, { s: 1.06 }); G.say = setTimeout(() => note(), 2400); }
}
const say = html => { $('say').innerHTML = html; };
// ---------- 서류 석 장 ----------
// 한 대상의 서류는 장으로 나뉜다. 바이러스 · 군 · 파지는 여권(누구인가) · 투시 판독(입자 안에 든 것) · 신고서(들어가서 하는 일) 석 장, 그 밖의 것(약 · 방어 · 병 …)은 신고서 한 장.
// 어느 항목이 어느 장인지는 gen_data.py 의 DOC. 여러 대상을 묶은 명단은 나누지 않는다.
// 줄은 자료에서 이미 이 차례로 놓여 있어, 화면의 위아래 차례와 줄 번호가 같다(화살표 · 컨트롤러가 그대로 먹는다)
const DOC = DATA.doc || {}, DOCS = DATA.docs || ['여권', '투시 판독', '신고서'], DOCID = ['pass', 'scan', 'decl'];
const PAPERS = (DATA.papers || []).reduce((o, k) => { o[k] = 1; return o; }, {});
const docOf = (sl, rel) => PAPERS[sl.head.kind] && rel in DOC ? DOC[rel] : 2;
// 군에게서 물려받은 줄(「랍도의 유전체」)은 되짚을 때 어느 군이라서 그런지 적어 준다
const FROM = {}; DATA.subs.forEach(x => x.rows.forEach(r => { if (r.from) FROM[x.s + '|' + r.rel] = r.from; }));
// 투시 판독의 그림: 그 장에 적힌 값대로만 그린다(틀린 값이 적혀 있으면 그림도 그 값대로 나온다 — 그림이 답을 알려 주지 않는다).
// 파란 줄 DNA · 주황 줄 RNA · 꼬인 두 줄 이중가닥 · 보라 점 역전사효소 · 풀빛 네모 RNA 의존 RNA 중합효소. 외피는 카드에 적힌 둘(HIV · 인플루엔자)만 두른다
function scanArt(sl, lines) {
  const vals = lines.reduce((a, l) => a.concat(l.vals), []), gen = vals.filter(v => !/효소|싣고/.test(v));      // 효소 이름 속의 「RNA」는 유전체가 아니다
  const has = (re, a) => (a || vals).some(v => re.test(v)), name = sl.head.s;
  const LINE = '#bfe8cf', DNA = '#6fb7ff', RNA = '#ffa35c', RT = '#c9a2ff', RDRP = '#7fe0a0';
  const wave = (y, c, flip) => `<path d="M30 ${y} q 4 ${flip ? 9 : -9} 8 0 t 8 0 t 8 0 t 8 0 t 8 0" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`;
  const twin = (y, c) => wave(y, c) + wave(y, c, true);                                                          // 이중가닥: 서로 꼬인 두 줄
  let body, yy = 51;
  if (has(/복잡형/)) { yy = 33; body = `<path d="M50 12 68 23v21L50 55 32 44V23z" fill="rgba(191,232,207,.08)" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 55v21M43 76h14M44 78 30 92M56 78 70 92M41 70 27 80M59 70 73 80" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`; }
  else if (has(/나선형/)) body = `<rect x="10" y="33" width="80" height="36" rx="13" fill="rgba(191,232,207,.08)" stroke="${LINE}" stroke-width="2.4"/>` + [18, 30, 42, 54, 66, 78].map(x => `<path d="M${x} 33 ${x + 5} 39M${x} 69 ${x + 5} 63" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>`).join('');
  else if (has(/정이십면체/)) body = `<path d="M50 14 82 32.5v37L50 88 18 69.5v-37z" fill="rgba(191,232,207,.08)" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>`;
  else body = `<circle cx="50" cy="51" r="38" fill="none" stroke="${LINE}" stroke-width="1.8" stroke-dasharray="2.5 5" opacity=".7"/>`;      // 모양이 안 적힌 장: 테두리만
  if (/^(HIV|인플루엔자)$/.test(name) && !has(/복잡형|나선형/)) body = `<circle cx="50" cy="51" r="41" fill="rgba(243,217,164,.13)" stroke="#e7cf9c" stroke-width="2"/>` + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .26, c = Math.cos(a), d = Math.sin(a); return `<path d="M${(50 + c * 41).toFixed(1)} ${(51 + d * 41).toFixed(1)} ${(50 + c * 46).toFixed(1)} ${(51 + d * 46).toFixed(1)}" stroke="#e7cf9c" stroke-width="2" stroke-linecap="round"/><circle cx="${(50 + c * 46.5).toFixed(1)}" cy="${(51 + d * 46.5).toFixed(1)}" r="2.3" fill="#ff8f80"/>`; }).join('') + (name === 'HIV' ? `<path d="M50 20 77 35.5v31L50 82 23 66.5v-31z" fill="rgba(191,232,207,.08)" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>` : '');
  let inner = '';
  if (has(/8개 분절/, gen)) inner = Array.from({ length: 8 }, (_, i) => `<path d="M${29 + (i % 4) * 11.5} ${yy - 7 + Math.floor(i / 4) * 11}h8" stroke="${has(/DNA/, gen) ? DNA : RNA}" stroke-width="3.6" stroke-linecap="round"/>`).join('');
  else if (has(/dsDNA|이중가닥 DNA/, gen)) inner = twin(yy, DNA);
  else if (has(/ssDNA/, gen)) inner = wave(yy, DNA);
  else if (has(/dsRNA/, gen)) inner = twin(yy, RNA);
  else if (has(/RNA 2개/, gen)) inner = wave(yy - 7, RNA) + wave(yy + 6, RNA);
  else if (has(/RNA|한 가닥/, gen)) inner = wave(yy, RNA);
  const sign = has(/\(\+\)/, gen) ? '+' : has(/\(−\)/, gen) ? '−' : '';
  if (sign) inner += `<text x="50" y="${yy - 13}" text-anchor="middle" font-size="17" font-weight="900" fill="${RNA}">${sign}</text>`;
  const ey = yy + 19;
  if (has(/역전사효소/)) inner += `<circle cx="36" cy="${ey}" r="5.5" fill="${RT}"/>` + (has(/역전사효소 2개/) ? `<circle cx="48" cy="${ey}" r="5.5" fill="${RT}"/>` : '');
  if (has(/RNA 의존 RNA 중합효소/)) inner += `<rect x="${has(/RNA 의존 RNA 중합효소 2개/) ? 55 : 59}" y="${ey - 5}" width="10" height="10" rx="3" fill="${RDRP}"/>` + (has(/RNA 의존 RNA 중합효소 2개/) ? `<rect x="67" y="${ey - 5}" width="10" height="10" rx="3" fill="${RDRP}"/>` : '');
  return `<figure class="mug" aria-hidden="true"><svg viewBox="0 0 100 100">${body}${inner}</svg></figure>`;
}
// 서류 한 장. m = { frozen 값을 더 못 누른다 · wrong 틀린 자리 · caught 잡아낸 자리 · truth 바른 값 · okv 맞는 값인데 짚은 자리 }
function slipHTML(sl, m) {
  m = m || {};
  const S = G.S, multi = S.act.length > 1;
  const head = sl.one
    ? `<h2 class="subj"><b>${esc(sl.head.s)}</b>${KO[sl.head.s] ? `<i>${esc(KO[sl.head.s])}</i>` : ''}<em>${esc(sl.head.kind)}</em></h2>`
    : `<h2 class="subj list"><b>${esc(sl.head.rel ? lab(sl.head.rel) : REGS[sl.head.reg].han)}</b>${sl.head.rel && LAB[sl.head.rel][1] ? `<i>${esc(LAB[sl.head.rel][1])}</i>` : ''}<em>${esc(sl.head.rel ? REGS[sl.head.reg].han : '여러 항목')}</em></h2>`;
  const line = (l, li) => {
    const L = LAB[l.rel], left = sl.one ? `<b>${esc(L[0])}</b>${L[1] ? `<i>${esc(L[1])}</i>` : ''}` : `<b>${esc(l.s)}</b>${KO[l.s] ? `<i>${esc(KO[l.s])}</i>` : ''}<em>${esc(L[0])}</em>`;
    const toks = l.vals.map((v, ti) => {
      const k = li + '-' + ti, hit = m.wrong === k || m.caught === k;
      return `<button class="tok${S.mark === k && !m.frozen ? ' marked' : ''}${m.wrong === k ? ' wrong' : ''}${m.caught === k ? ' caught' : ''}${m.okv === k ? ' okv' : ''}" data-tk="${k}" data-k="t${k}"${m.frozen ? ' disabled' : ''}>${hk(v)}</button>${hit && m.truth ? `<span class="truth">${hk(m.truth)}</span>` : ''}`;
    }).join('');
    return `<div class="ln${l.isNew ? ' new' : ''}"><span class="lcell">${multi ? `<u>${SHORT[l.reg]}</u>` : ''}${left}</span><span class="toks">${toks}</span></div>`;
  };
  let body;
  if (sl.one) {                                             // 장으로 나눈다. 줄이 없는 장은 내밀지 않았다
    const part = [[], [], []]; sl.lines.forEach((l, li) => part[docOf(sl, l.rel)].push(li));
    body = `<div class="lines docs">${part.map((ls, d) => ls.length ? `<section class="doc ${DOCID[d]}"><h3>${esc(DOCS[d])}</h3><div class="dl">${ls.map(li => line(sl.lines[li], li)).join('')}</div>${d === 1 ? scanArt(sl, ls.map(li => sl.lines[li])) : ''}</section>` : '').join('')}</div>`;
  } else body = `<div class="lines">${sl.lines.map(line).join('')}</div>`;
  const tell = S.L.tell ? `<span class="tell${sl.bad ? ' bad' : ''}">${sl.bad ? '틀린 값 하나' : '틀린 값 없음'}</span>` : '';      // 아랫단: 틀린 값이 든 장인지 적어 준다
  return `<div class="sh"><span>${sl.one ? '입국 서류' : '입국 명단'}</span>${tell}<span class="no">${sl.no}번</span></div>${head}${body}`;
}
function redraw(m) { const sl = G.S.desk; if (sl) $('slip').innerHTML = slipHTML(sl, m); }

// ---------- 깔린 가락(약연 가는 박) ----------
// 여덟 칸이 한 마디. 바닥은 슥 — 딱. 연속이 길어지면 한 겹씩 붙고, 틀리면 한 마디 동안 멎었다가 바닥부터 다시 간다. 기다리는 입국자가 많을수록 빨라진다.
const tempo = S => (S.pace === 'fast' ? 98 : S.pace === 'slow' ? 84 : 91) + Math.min(R.seats, S.wait.length) * 4;
function bedStart() {
  bedStop(); if (JU.fast || !G.S) return;
  const RIFF = [5, -1, 7, -1, 9, 7, -1, 5, 4, -1, 5, -1, 7, -1, 9, -1], F = JU.SFX;
  JU.bed.start((A, t, i) => {
    const S = G.S; if (!S) return;
    JU.bed.bpm = tempo(S) * 2;
    const b = i % 8, lv = G.lv;
    if (G.mute > 0) { G.mute--; if (b % 4 === 0) F.tick(A, t, { f: JU.note(0), g: .03 }); return; }
    if (b === 0 || b === 4) F.brush(A, t, { g: .05, dur: .16 });
    if (b === 2 || b === 6) F.wood(A, t, { f: 520, g: .06 });
    if (lv >= 1 && (b === 3 || b === 7 || (lv >= 2 && b % 2 === 1))) F.rim(A, t, { g: .04 });
    if (lv >= 2 && (b === 0 || b === 3 || b === 5)) F.pluck(A, t, { f: JU.note(b === 5 ? -3 : -5), g: .15, dur: .32 });
    if (lv >= 3) { const n = RIFF[(Math.floor(i / 8) % 2) * 8 + b]; if (n >= 0) F.chime(A, t, { f: JU.note(n + 5), g: .045, dur: .5 }); }
    if (lv >= 4) { if (b === 0) F.drum(A, t, { f: 92, g: .2 }); if (b === 4) F.clack(A, t, { g: .08, f: 900 }); }
  }, tempo(G.S) * 2, i => { if (i % 4 === 0) beat(); });
}
function bedStop() { JU.bed.stop(); }
function beat() { const p = $('pads'); if (!p || JU.calm) return; p.classList.add('beat'); clearTimeout(G.beat); G.beat = setTimeout(() => p.classList.remove('beat'), 110); }

// ---------- 입국자 줄 ----------
function onArrive(sl) {
  const S = G.S, n = S.wait.length, g = JU.bed.grid(), at = g.ms / 1000;
  drawSeats(); drawHud();
  JU.play('bell', { t: g.t, at, g: S.desk === sl ? .13 : .09 }); JU.feel('bell', { at, k: S.desk === sl ? 1 : .75 });      // 입국자가 들어오면 손에도 딸랑
  if (S.desk === sl) return;                                // 곧장 심사대로 온 입국자는 문 종소리만
  JU.play('tick', { t: g.t ? g.t + .1 : 0, at: at + .1, f: JU.note(8 + n * 2), g: .14 });
  const tag = $('seats').querySelector(`[data-no="${sl.no}"]`); if (tag) JU.enter(tag, { x: -36, y: 0, ms: 200 });
  if (clocked(S) && n >= R.seats && S.arrived < S.n) { JU.play('rim', { at: at + .22, g: .2 }); JU.play('rim', { at: at + .34, g: .2 }); JU.feel('rim', { at: at + .22 }); JU.feel('rim', { at: at + .34 }); note('자리가 찼다. 한 명 더 오면 맨 앞 입국자가 그냥 간다', true); }
}
function onLeave() {
  drawSeats(); drawHud();
  JU.play('whoosh', { g: .16, dur: .2 }); JU.play('thud', { g: .28, at: .05 }); JU.feel('deny', { at: .05 });
  JU.shake($('queue'), { power: 5, ms: 220 });
  const m = JU.mid($('seats')); JU.float(m.x, m.y, '그냥 감', { rise: 110, ms: 800 });
  note('기다리던 입국자 하나가 그냥 갔다', true);
}
// 서류가 심사대에 올라온다
function showSlip(sl) {
  const el = $('slip'), w = $('slipWrap');
  G.busy = false; JU.rush = false;
  if (w.getAnimations) w.getAnimations().forEach(a => a.cancel());
  el.style.setProperty('--tilt', (((sl.no * 37) % 5) - 2) * .3 + 'deg');
  el.className = (sl.one ? 'one' : 'list') + (G.S.act.length > 1 ? ' multi' : ''); el.innerHTML = slipHTML(sl);
  $('ink').className = ''; $('ink').textContent = ''; $('btnReject').classList.remove('armed');
  say(''); drawSeats(); drawHud(); note();
  JU.play('paper', { g: .26, dur: .13 }); JU.play('clack', { g: .1, f: 700, at: .12 }); JU.feel('page');
  JU.enter(w, { x: -64, y: -6, ms: 190, s: .98 });
  Array.from(el.querySelectorAll('.tok')).forEach((t, i) => JU.enter(t, { y: 6, s: .9, ms: 150, delay: 70 + i * 22 }));
  $('bench').scrollTop = 0;
  PD.sync();
}
function handle(evs) { for (const e of evs) { if (e.type === 'arrive') onArrive(e.slip); else if (e.type === 'leave') onLeave(e.slip); else if (e.type === 'desk') showSlip(e.slip); else if (e.type === 'end') endDay(); } }
// 시계를 dt 초 돌린다. 놀이법 · 그만두기 창이 떠 있는 동안과 첫 화면이 그만둘지 묻는 동안은 선다. 규정집은 펴 놓아도 간다(아랫단에서는 선다)
function step(dt) {
  const S = G.S; if (!S || !G.run || S.phase === 'end') return;
  if (PD.held() || (!$('ov').hidden && (G.ovId !== 'book' || S.L.pause))) return;
  handle(GS.tick(S, dt));
  drawDue();
}
function frame(t) { const dt = G.last ? Math.min(.25, Math.max(0, (t - G.last) / 1000)) : 0; G.last = t; try { step(dt); } catch (e) { console.error(e); } requestAnimationFrame(frame); }

// ---------- 짚기 ----------
function mark(k) {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'check') return;
  if (GS.mark(S, k) === null && S.mark !== null) return;
  const now = S.mark;
  $('slip').querySelectorAll('.tok').forEach(t => t.classList.toggle('marked', t.dataset.tk === now));
  $('btnReject').classList.toggle('armed', !!now);
  if (now) { const p = now.split('-'); JU.play('brush', { g: .2, dur: .11 }); JU.play('pop', { f: JU.note(6 + (+p[0]) * 2 + (+p[1])), g: .2, at: .03 }); JU.feel('tap'); }
  else { JU.play('tick', { f: JU.note(3), g: .12 }); JU.feel('tick'); }
  note();
}

// ---------- 도장 ----------
// 차례: 누른 순간 도장이 들린다(착) → 깔린 박의 다음 칸에 떨어져 꽂힌다(쾅 · 멈칫 · 흔들림 · 먹 튐) → 맞았으면 가락과 엽전, 틀렸으면 한 박 뒤 낮은 소리와 벌점.
async function stamp(kind) {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'check' || !$('ov').hidden) return;
  const pass = kind === 'pass', pad = $(pass ? 'btnPass' : 'btnReject');
  if (!pass && !S.mark) { JU.play('rim', { g: .22 }); JU.feel('deny'); JU.shake(pad, { power: 5 }); note('틀린 값을 먼저 짚고 거부를 찍는다', true); return; }
  G.busy = true; JU.rush = false;
  const st0 = S.streak, lv0 = G.lv, res = GS.stamp(S, kind), ink = $('ink');
  { // 통계: 게임 안의 기록(GS.note)과 같은 셈. 맞게 찍으면 그 서류의 줄 모두가 맞음, 틀리면 틀린 줄과 짚은 줄이 틀림
    const sl = res.slip, uniq = a => Array.from(new Set(a));
    const lines = res.ok ? sl.lines.map((l, i) => i) : uniq([sl.bad ? sl.bad.l : -1, res.mark ? +res.mark.split('-')[0] : -1]).filter(i => i >= 0);
    const ks = uniq(lines.map(i => sl.lines[i].row)).map(i => stRow(GS.D.rows[i]));
    ST.ask({ right: res.ok ? ks : [], wrong: res.ok ? [] : ks, hint: !!sl.book, q: GS.D.rows[sl.lines[0].row].s + ' 서류', a: ST_SAID[res.type] || '' }); }
  pad.classList.add('down'); JU.play('clack', { g: .22, f: pass ? 1350 : 980 }); JU.play('whoosh', { g: .12, dur: .1 }); JU.feel('tap', { on: pad });
  $('slip').querySelectorAll('.tok').forEach(t => { t.disabled = true; });
  const g = JU.bed.grid(); let lead = g.ms; while (lead < 85) lead += g.step; if (lead > 320) lead = 120;
  await JU.wait(lead - 80);
  const rot = (pass ? -7 : 6) + Math.round(Math.random() * 8 - 4);
  ink.textContent = pass ? '통과' : '거부'; ink.style.setProperty('--rot', rot + 'deg'); ink.className = 'on ' + (pass ? 'hap' : 'toe');
  const sl = JU.slam(ink, { ms: 95, from: 2.4, rot, rot0: rot - 9 }); if (sl) sl.onfinish = () => sl.cancel();
  await JU.wait(80);
  pad.classList.remove('down');
  JU.play(pass ? 'wood' : 'drum', pass ? { f: JU.note(7), g: .32 } : { f: 84, g: .5 });
  await JU.bang(ink, { color: pass ? SEAL : TOE, colors: pass ? [SEAL, '#17462c', '#a9d9bd'] : [TOE, '#5a1512', '#e9b9a8'], shake: $('bench'), power: 8 });
  JU.squash($('slip'), { k: .025, ms: 160 });
  if (res.ok) {
    G.lv = level(S.streak); drawHud();
    const up = Math.min(6, S.streak);
    JU.play('run', { notes: [5, 7, 9].map(n => n + up).concat(up > 2 ? [12 + up] : []), at: .05, gap: .065 });
    if (S.streak > st0) JU.punch($('runN'), { s: 1.5 });
    if (G.lv > lv0) { JU.play('chime', { f: JU.note(12 + G.lv * 2), g: .16, at: .28 }); const m = JU.mid($('hudRun')); JU.float(m.x, m.y + 26 * JU.unit(), '가락이 한 겹 붙는다', { rise: 60, ms: 900 }); }
    if (res.type === 'caught') {
      ink.classList.add('tucked');
      if (S.phase === 'fix') { redraw({ frozen: true, caught: res.mark }); showFix(); G.busy = false; PD.sync(); return; }      // 고쳐 적기를 기다린다
      redraw({ frozen: true, caught: res.mark, truth: res.slip.bad.was });
    }
    earn(ink, res.earn);
    await JU.wait(res.type === 'caught' ? 620 : 250);
    return advance();
  }
  // 잘못 찍었다
  await JU.wait(110);
  G.lv = 0; G.mute = 8; drawHud();
  JU.play('thud', { g: .5 }); JU.play('kkwaeng', { g: .09, at: .02 }); JU.feel('wrong');
  JU.shake($('slipWrap'), { power: 7, ms: 260, rot: .7 });
  const pen = $('hudStrikes').querySelectorAll('i')[S.strikes - 1]; if (pen) { JU.slam(pen, { ms: 200, from: 3, rot: -6, rot0: -20 }); JU.play('pop', { f: 260, g: .2, at: .12 }); }
  ink.classList.add('tucked');
  showReview(res);
  G.busy = false; PD.sync();
}
// 잡아낸 값의 바른 값을 묻는다
function showFix() {
  const S = G.S, sl = S.desk, ln = sl.lines[sl.bad.l];
  say(`<div class="fixRow"><span class="fixQ"><b>잡았다</b><span><strong>${esc(ln.s)}</strong>의 <strong>${esc(lab(ln.rel))}</strong>, 바른 값은?</span></span><span class="chips">${sl.fix.map((v, i) => `<button class="chip" data-fix="${i}" data-k="fx${i}">${hk(v)}<kbd class="keyonly">${i + 1}</kbd></button>`).join('')}</span></div>`);
  JU.enter($('say').firstElementChild, { y: 14, ms: 170 }); JU.play('paper', { g: .2, at: .05 }); JU.feel('page', { at: .05 });
  note(`바른 값을 고르면 덤 ${R.fix} ATP. 틀려도 벌은 없다`);
  $('bench').scrollTop = $('bench').scrollHeight;
  if (!PD.on) { const c = $('say').querySelector('.chip'); if (c && c.focus) c.focus({ preventScroll: true }); }
}
async function pickFix(i) {
  const S = G.S; if (!S || G.busy || S.phase !== 'fix') return;
  const sl = S.desk, r = GS.fix(S, i); if (!r) return;
  { const k = stRow(GS.D.rows[sl.lines[sl.bad.l].row], true); ST.ask({ right: r.ok ? [k] : [], wrong: r.ok ? [] : [k], hint: !!sl.book, q: '바른 값 고르기', a: r.pick }); }
  G.busy = true; JU.rush = false;
  const chips = Array.from($('say').querySelectorAll('.chip'));
  chips.forEach((c, j) => { c.disabled = true; if (sl.fix[j] === r.was) c.classList.add('right'); else if (j === i) c.classList.add('nope'); });
  redraw({ frozen: true, caught: S.res.mark, truth: r.was });
  if (r.ok) { JU.play('chime', { f: JU.note(14), g: .2 }); JU.play('chime', { f: JU.note(17), g: .16, at: .08 }); JU.punch(chips[i], { s: 1.14 }); JU.feel('good', { on: chips[i] }); }
  else { JU.play('rim', { g: .24 }); JU.feel('deny', { on: chips[i] }); JU.play('pluck', { f: JU.note(3, true), g: .2, at: .06, dur: .5 }); JU.shake(chips[i], { power: 4 }); }
  earn($('ink'), S.res.earn + r.earn);
  note(r.ok ? `바르게 고쳤다. 덤 ${R.fix} ATP` : '바른 값은 붉게 적힌 것이다');
  await JU.wait(r.ok ? 480 : 1100);
  advance();
}
// 잘못 찍은 장을 되짚는다: 어디가 틀렸고 바른 값은 무엇인가
function showReview(res) {
  const S = G.S, v = GS.review(res);
  let msg;
  if (res.type === 'clean-rejected') {
    redraw({ frozen: true, okv: v.mark.k });
    const why = FROM[v.mark.s + '|' + v.mark.rel];
    msg = `<b class="head">틀린 데가 없는 서류였다.</b> <b>${esc(v.mark.s)}</b>의 ${esc(lab(v.mark.rel))}: <b>${esc(v.mark.v)}</b>${pp(v.mark.v, '은', '는')} 맞는 값이다${why ? `(<b>${esc(why)}</b>이라서)` : ''}.`;
  } else {
    const b = v.bad, why = FROM[b.s + '|' + b.rel];
    redraw({ frozen: true, wrong: b.k, truth: b.was, okv: v.mark ? v.mark.k : null });
    msg = `<b class="head">${res.type === 'missed' ? '틀린 값을 놓쳤다.' : '틀린 곳은 거기가 아니었다.'}</b> <b>${esc(b.s)}</b>의 ${esc(lab(b.rel))}: <b>${b.all.map(esc).join(' · ')}</b>${why ? `(<b>${esc(why)}</b>이라서)` : ''}.` +
      (b.home.length ? ` <b>${esc(b.now)}</b>${pp(b.now, '은', '는')} <b>${b.home.slice(0, 3).map(esc).join(' · ')}</b>${b.home.length > 3 ? ' 들' : ''}의 것이다.` : '');
  }
  say(`<div class="rev"><div><p>${msg}</p><p class="pen">벌점 ${S.strikes} / ${S.L.strikes}${S.strikes >= S.L.strikes ? ' · 오늘은 문을 닫는다' : ''}</p></div><button class="big" id="btnAck" data-act="ack">알겠다<kbd class="padonly">A</kbd></button></div>`);
  JU.enter($('say').firstElementChild, { y: 16, ms: 190 }); JU.play('paper', { g: .2, at: .08 }); JU.feel('page', { at: .08 });
  note('');
  $('bench').scrollTop = $('bench').scrollHeight;
  if (!PD.on) { const a = $('btnAck'); if (a && a.focus) a.focus({ preventScroll: true }); }
}
function ack() { const S = G.S; if (!S || G.busy || !GS.ack(S)) return; JU.play('tick', { g: .14 }); JU.feel('tap'); advance(); }
// 본 장이 날아가고 다음 입국자를 부른다. 통과한 장은 오른쪽으로, 돌려보낸 장은 입국자 쪽으로
async function advance() {
  const S = G.S, pass = S.res && S.res.kind === 'pass', w = $('slipWrap');
  G.busy = true;
  JU.play('whoosh', { g: .1, up: pass, dur: .15 });
  const a = JU.leave(w, { x: pass ? 300 : -300, y: pass ? -24 : 16, rot: pass ? 8 : -10, ms: 170 });
  await JU.wait(170);
  if (G.S !== S) return;
  $('slip').innerHTML = ''; $('ink').className = ''; $('ink').textContent = ''; say(''); $('btnReject').classList.remove('armed');
  if (a) a.cancel();
  G.shown = S.coins; $('coinN').textContent = G.shown;
  const nx = GS.next(S);
  G.busy = false; drawHud(); note();
  if (nx === 'end') return endDay();
  step(0); PD.sync();
}
// 엽전이 도장에서 날아와 쌓인다. 한 닢 닿을 때마다 소리 하나 · 숫자 하나
function earn(from, n) {
  const to = $('hudCoins'), S = G.S;
  const land = i => { if (G.S !== S) return; if (G.shown < S.coins) G.shown++; $('coinN').textContent = G.shown; JU.play('coin', { i, g: .18 }); JU.feel('coin'); JU.punch($('coinN'), { s: 1.3, ms: 140 }); };
  if (JU.fast || JU.calm || !from.animate) { G.shown = S.coins; $('coinN').textContent = G.shown; JU.play('coin'); return; }
  const a = JU.mid(from), b = JU.mid(to);
  JU.float(a.x, a.y - 30 * JU.unit(), `+${n} ATP`, { rise: 170 });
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
  G.ended = true; G.run = false; G.busy = true; JU.rush = false; bedStop();
  const r = GS.result(S), reg = REGS[S.di];
  GS.note(db, S); ST.end(r.closed ? 'loss' : r.pass || r.practice ? 'clear' : 'loss', { points: r.profit });      // 연습 날은 끝까지 가면 마친 것으로
  const rec = db.day[reg.id] || (db.day[reg.id] = { best: 0, days: 0, pass: false }), isBest = !rec.days || r.profit > rec.best, firstPass = r.pass && !rec.pass;
  // 「뗌」은 본디 규칙(맨 윗단)으로 통과했을 때만. 아랫단 통과는 가장 높이 통과한 단으로 남는다
  const lv0 = S.lv, auto = !fixedLv(), lv1 = auto ? GS.adapt(lv0, r) : lv0;
  if (r.pass) rec.top = Math.max(rec.top || (rec.pass ? GS.TOP : 0), lv0);
  if (auto) db.lv[reg.id] = lv1;
  rec.days++; rec.best = Math.max(rec.best, r.profit); rec.pass = rec.pass || (r.pass && lv0 === GS.TOP); save();
  const lvLine = !auto ? `난이도 ${lvName(lv0)}(직접 고름).` : r.practice ? `맞춤 난이도: 연습 날이라 ${lvName(lv0)} 그대로.` : lv1 > lv0 ? `맞춤 난이도: 다음에는 <b>${lvName(lv1)}</b>으로 오른다. ${lvText(GS.level(lv1))}.` : lv1 < lv0 ? `맞춤 난이도: 다음에는 <b>${lvName(lv1)}</b>으로 내린다. ${lvText(GS.level(lv1))}.` : `맞춤 난이도: 다음에도 ${lvName(lv0)} 그대로${r.pass ? '(맨 윗단)' : ''}.`;
  $('slip').innerHTML = ''; say(''); note('');
  const missed = S.log.filter(x => !x.ok).map(x => GS.review(x)).map(v => v.bad
    ? `<tr><th>${esc(v.bad.s)}</th><td>${esc(lab(v.bad.rel))}</td><td><s>${esc(v.bad.now)}</s> → <b>${v.bad.all.map(esc).join(' · ')}</b></td></tr>`
    : `<tr><th>${esc(v.mark.s)}</th><td>${esc(lab(v.mark.rel))}</td><td><b>${esc(v.mark.v)}</b> · 맞는 값인데 돌려보냈다</td></tr>`).join('');
  const nextDay = REGS[S.di + 1];
  const verdict = r.pass ? `${R.pass} ATP 를 넘겼다. ${lv0 === GS.TOP ? `${esc(reg.han)}까지 뗐다.` : `${lvName(lv0)} 통과.`}` : r.closed ? '벌점이 다 차서 문을 닫았다.' : r.practice ? (r.profit >= R.pass ? `연습이라 뗀 것으로 치지는 않는다. 빠르기 보통이나 유행철에 지난 규정을 섞어서 ${R.pass} ATP 를 넘기면 뗀다.` : `연습. ${R.pass} ATP 에 ${R.pass - r.profit} ATP 모자란다.`) : `${R.pass} ATP 에 ${R.pass - r.profit} ATP 모자란다.`;
  ov('end', `<h2>하루 마감 · ${NTH[S.di]} 날 <small>${esc(reg.han)} · ${PACE[S.pace]}</small></h2>
    <p>입국자 ${r.n}명 가운데 <b>${r.ok}장</b>을 바르게 심사했다${r.miss ? `. 잘못 찍은 것 ${r.miss}장` : ''}${r.lost ? `. 기다리다 간 입국자 ${r.lost}명` : ''}${r.left ? `. 문을 닫아 못 본 입국자 ${r.left}명` : ''}.</p>
    <dl class="ledger"><dt>심사 수당</dt><dd id="ldFee">0</dd><dt>연속 덤${r.top > 1 ? ` (가장 길게 ${r.top}연속)` : ''}</dt><dd id="ldBonus">0</dd><dt>고쳐 적은 덤${r.caught ? ` (잡아낸 ${r.caught}개 가운데 ${r.fixed}개)` : ''}</dt><dd id="ldFix">0</dd><dt class="sum">오늘 벌이</dt><dd class="sum" id="ldSum">0</dd></dl>
    <p class="verdict${r.pass ? ' pass' : ''}" id="ldVerdict" style="visibility:hidden">${verdict}${isBest && r.profit > 0 ? ' 새 기록.' : ''}</p>
    <p class="fine" id="ldLv">${lvLine}</p>
    ${missed ? `<h3>오늘 잘못 본 것</h3><table class="missed">${missed}</table>` : ''}
    <div class="row"><button class="big" data-act="again" data-k="again">한 번 더</button>${nextDay ? `<button class="big ghost" data-act="nextday" data-k="nextday">다음 날 · ${esc(nextDay.han)}</button>` : ''}<button class="big ghost" data-act="home" data-k="home">날 고르기</button></div>`);
  // 장부가 한 줄씩 적힌다: 북 한 번 → 숫자가 차르르 → 합계에 쾅
  JU.play('drum', { f: 80, g: .7 }); JU.feel('drum');
  await JU.wait(240);
  await JU.count($('ldFee'), 0, r.fees, { ms: 400, note: 5 });
  JU.play('rim'); JU.feel('rim'); await JU.wait(130);
  if (r.bonus) { await JU.count($('ldBonus'), 0, r.bonus, { ms: 280, note: 8 }); JU.play('rim'); JU.feel('rim'); await JU.wait(130); }
  if (r.fixes) { await JU.count($('ldFix'), 0, r.fixes, { ms: 220, note: 10 }); JU.play('rim'); JU.feel('rim'); await JU.wait(130); }
  await JU.wait(160);
  if (G.S !== S || G.ovId !== 'end') return;
  $('ldFee').textContent = r.fees; $('ldBonus').textContent = r.bonus; $('ldFix').textContent = r.fixes; $('ldSum').textContent = r.profit;
  $('ldVerdict').style.visibility = 'visible';
  if (r.pass) { JU.bang($('ldSum'), { color: SEAL, shake: $('ovBox'), power: 7, feel: 'gong' }); JU.play('gong', { at: .05, g: firstPass ? .5 : .3 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], at: .12, gap: .085 }); const m = JU.mid($('ldSum')); JU.burst(m.x, m.y, { n: 26, shape: 'coin', colors: BRASS, speed: 460, size: 6, life: 1000, spread: Math.PI * 1.2 }); }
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
  G.last = 0;
  const f = G.ovDone; G.ovDone = null; if (f) f();
  PD.sync();
}
function bookBody() {
  const reg = G.tabs[G.tab], S = G.S;
  const tables = D.tables.filter(t => t.reg === reg).map(t => `<h3>${esc(t.title)}</h3><table class="book"><tr><th></th>${t.cols.map(c => `<th>${esc(LAB[c][0])}${LAB[c][1] ? `<i>${esc(LAB[c][1])}</i>` : ''}</th>`).join('')}</tr>${t.rows.map(r => `<tr><th><b>${esc(r[0])}</b>${KO[r[0]] ? `<i>${esc(KO[r[0]])}</i>` : ''}</th>${r.slice(1).map(vs => `<td>${vs.map(v => `<span class="tv"><b>${esc(v)}</b>${KO[v] ? `<i>${esc(KO[v])}</i>` : ''}</span>`).join('')}</td>`).join('')}</tr>`).join('')}</table>`).join('');
  return `<h2>규정집 <small id="bookQ"></small></h2>
    <div class="tabs">${G.tabs.map((r, i) => `<button class="tabb${i === G.tab ? ' on' : ''}" data-tab="${i}" data-k="tab${i}">${esc(REGS[r].han)}</button>`).join('')}${G.tabs.length > 1 ? '<kbd class="padonly">L</kbd><kbd class="padonly">R</kbd>' : ''}</div>
    <p class="fine">${esc(REGS[reg].sub)}.${S && G.run && clocked(S) ? (S.L.pause ? ' 펴 보는 동안에는 시계가 선다.' : ' 펴 보는 동안에도 입국자는 온다.') : ''}</p>${tables}
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
// reg 를 주면 그 장으로 편다. 안 주면 지금 짚은(짚고 있는) 줄의 규정, 없으면 서류 첫 줄의 규정, 그것도 없으면 오늘 새 규정
function openBook(reg, only) {
  const S = G.S, back = G.ovId === 'intro' ? intro : null;
  if (!$('ov').hidden && G.ovId !== 'intro') return;
  if (S && S.desk && S.phase === 'check') { S.desk.book = true; ST.hint('규정집'); }      // 서류를 앞에 두고 규정집을 폈다
  G.tabs = only !== undefined ? [only] : S ? S.act.slice() : REGS.map((_, i) => i);
  if (reg === undefined && S && S.desk && S.phase === 'check') {
    const cur = PD.cur() || document.activeElement, k = S.mark || (cur && cur.dataset && cur.dataset.tk) || '0-0';
    reg = S.desk.lines[+k.split('-')[0]].reg;
  }
  G.tab = Math.max(0, G.tabs.indexOf(reg === undefined ? (S ? S.di : 0) : reg));
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page');
  ov('book', bookBody(), back);
  drawDue();
}
function tab(i) {
  if (G.ovId !== 'book' || $('ov').hidden || G.tabs.length < 2) return;
  G.tab = ((i % G.tabs.length) + G.tabs.length) % G.tabs.length;
  $('ovBody').innerHTML = bookBody(); $('ovBody').scrollTop = 0; JU.play('paper', { g: .2, dur: .09 }); JU.play('tick', { f: JU.note(8 + G.tab), g: .1 }); JU.feel('tap');
  drawDue(); PD.sync();
}
function openHow() {
  if (!$('ov').hidden && G.ovId !== '') return;
  JU.play('paper', { g: .3 }); JU.feel('page');
  const m = R.pace.mid, f = R.pace.fast;
  ov('how', `<h2>놀이법</h2>
    <ol>
      <li>입국자가 서류를 내민다. 적힌 값은 모두 맞거나, <b>딱 하나</b>가 틀렸다.</li>
      <li>바이러스의 서류는 석 장이다. <b>여권</b>(이름 · 볼티모어 군 · 병), <b>투시 판독</b>(입자 안의 유전체 · 싣고 온 효소 · 캡시드), <b>신고서</b>(들어가서 하는 일). 석 장이 <b>서로 맞는지</b> 본다: 여권이 V군이면 투시 판독은 (−)ssRNA 와 RNA 의존 RNA 중합효소여야 한다.</li>
      <li>틀린 데가 없으면 <b class="han hap">통과</b>. 틀린 값이 있으면 그 값을 <b>짚고</b> <b class="han toe">거부</b>.</li>
      <li>바르게 심사하면 수당 ${R.fee} ATP. 연달아 맞히면 덤이 ${R.combo} ATP까지 붙고, 깔린 가락이 한 겹씩 두꺼워진다.</li>
      <li>틀린 값을 잡아내면 <b>바른 값</b>을 묻는다. 맞히면 덤 ${R.fix} ATP, 틀려도 벌은 없다.</li>
      <li>잘못 찍으면 벌점. 벌점이 다 차면 그날은 문을 닫는다.</li>
      <li>입국자는 계속 온다. 기다리는 자리는 ${R.seats}개이고, 넘치면 가장 오래 기다린 입국자가 그냥 간다(벌점은 없고 수당만 놓친다). <b>규정집</b>은 언제든 펴 볼 수 있다(윗단에서는 그동안에도 입국자가 온다).</li>
      <li>하루에 입국자 ${R.day}명. 문을 닫지 않고 <b>${R.pass} ATP</b>을 벌면 그 단을 통과한 것이고, 맨 윗단에서 벌면 그날의 규정까지 뗀 것이다.</li>
      <li><b>난이도</b>는 다섯 단이다. 처음 화면에서 「맞춤」을 고르면 날마다 1단에서 시작해 통과할 때마다 한 단씩 오르고, 크게 못 벌면 한 단 내린다. 단을 직접 골라 둘 수도 있다.${GS.LEVELS.map(L => `<br><b>${lvName(L.n)}</b> ${lvText(L)}`).join('')}</li>
    </ol>
    <p class="fine">빠르기: <b>느긋</b>은 시계가 없는 연습(뗀 것으로 치지 않는다), <b>보통</b>은 입국자가 ${m[0]}초에서 ${m[1]}초 간격, <b>유행철</b>은 ${f[0]}초에서 ${f[1]}초 간격으로 온다. 「그날 규정만」도 연습으로 친다(첫째 날은 빼고).</p>
    <p class="fine">글쇠: 값을 누르면 짚는다. <b>F</b> 거부 · <b>J</b> 통과 · <b>R</b> 규정집 · 화살표로 값을 옮기고 Enter 로 짚는다 · 바른 값 고르기는 1 2 3.</p>
    <p class="fine padonly">컨트롤러: 방향 단추나 스틱으로 값을 옮기고 <b>A</b> 짚기, <b>L</b> 거부, <b>R</b> 통과(ZL · ZR 도 같다), <b>B</b> 짚은 것 떼기 · 창 닫기, <b>+</b> 규정집(펴 놓고 L · R 로 장을 넘긴다), <b>−</b> 놀이법.</p>
    <p class="fine">도장은 깔린 박의 다음 칸에 맞춰 떨어진다. 줄 왼쪽의 작은 글자(${SHORT.join(' ')})는 그 줄이 어느 규정인지를 뜻하고, 붉게 칠해진 것이 그날 새로 든 규정이다.</p>
    <p class="fine">값은 모두 생물 카드의 바이러스 단원에서 가져왔다. 틀린 값은 같은 표의 다른 칸에서 가져오되, 표로 보아 분명히 틀린 것만 쓴다. 과(科)의 유전체 · 싣고 온 효소 · mRNA 를 만드는 길은 카드의 「그 과는 몇 군」과 「그 군은 무엇」을 이은 것이다.</p>
    <p class="fine">투시 판독의 그림은 그 장에 적힌 값대로 그린 것이라, 틀린 값이 적혀 있으면 그림도 그대로 틀리게 나온다. <b style="color:#2f6fb0">파란 줄</b> DNA · <b style="color:#c8601f">주황 줄</b> RNA · 꼬인 두 줄은 이중가닥 · <b style="color:#7a4fc0">보라 점</b> 역전사효소 · <b style="color:#2f8a57">풀빛 네모</b> RNA 의존 RNA 중합효소.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (!$('ov').hidden) return;
  ov('quit', `<h2>오늘 근무를 그만둘까</h2><p>그만두면 오늘 본 서류는 기록에 남지 않는다.</p><div class="row"><button class="big" data-act="close" data-k="close">계속 본다</button><button class="big ghost" data-act="home" data-k="home">그만둔다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, book: () => openBook(), quit: openQuit, close: ovClose, open: openShop, ack,
  pass: () => stamp('pass'), reject: () => stamp('reject'),
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('wood'); } if (G.S && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  pace() { const o = ['slow', 'mid', 'fast']; db.pace = o[(o.indexOf(db.pace) + 1) % 3]; save(); setOpts(); JU.play('tick', { f: JU.note(6 + o.indexOf(db.pace) * 2), g: .16 }); JU.feel('tap'); },
  lv(t) { const v = t.dataset.lv; db.lvMode = v === 'auto' ? 'auto' : GS.level(v).n; save(); JU.play('tick', { g: .14 }); JU.feel('tap'); drawLv(); drawDays(); PD.sync(); },
  solo() { db.solo = !db.solo; save(); setOpts(); JU.play('tick', { g: .14 }); JU.feel('tap'); },
  again() { const di = G.S.di; $('ov').hidden = true; G.ovId = ''; start(di); },
  nextday() { const di = G.S.di + 1; $('ov').hidden = true; G.ovId = ''; start(di); },
  home() { title(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button');
  if (!t) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock();
  if (t.dataset.tk) return mark(t.dataset.tk);
  if (t.dataset.fix !== undefined) return pickFix(+t.dataset.fix);
  if (t.dataset.tab !== undefined) return tab(+t.dataset.tab);
  if (t.dataset.reg !== undefined) return openBook(+t.dataset.reg);
  if (t.dataset.day !== undefined) return start(+t.dataset.day);
  if (t.dataset.bookday !== undefined) return openBook(+t.dataset.bookday, +t.dataset.bookday);
  const f = ACT[t.dataset.act]; if (f) f(t);
});
// 도장이 찍히는 동안 · 장부가 적히는 동안 한 번 더 누르면 남은 연출을 건너뛴다
document.addEventListener('pointerdown', () => { if (G.busy) JU.rush = true; });
// 화살표로 값(또는 바른 값 후보) 사이를 옮긴다
function arrow(key) {
  const S = G.S; if (!S || !G.run) return false;
  const sel = S.phase === 'check' ? '.tok' : S.phase === 'fix' ? '.chip' : '', ls = sel ? Array.from($('bench').querySelectorAll(sel)).filter(b => !b.disabled) : [];
  if (!ls.length) return false;
  const cur = ls.indexOf(document.activeElement);
  let to = 0;
  if (cur >= 0) {
    if (key === 'ArrowLeft') to = (cur - 1 + ls.length) % ls.length;
    else if (key === 'ArrowRight') to = (cur + 1) % ls.length;
    else if (sel === '.chip') to = cur;
    else { const p = ls[cur].dataset.tk.split('-').map(Number), li = p[0] + (key === 'ArrowUp' ? -1 : 1), row = ls.filter(b => +b.dataset.tk.split('-')[0] === li); to = row.length ? ls.indexOf(row[Math.min(p[1], row.length - 1)]) : cur; }
  }
  ls[to].focus({ preventScroll: false }); if (to !== cur) { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); }
  return true;
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { ovClose(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 F · J · R · M 이 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (G.busy && (k === 'Enter' || k === ' ')) JU.rush = true;
  if (k === 'm') return ACT.sound();
  if (!$('ov').hidden) {
    if (G.ovId === 'book') { if (k === 'ArrowLeft') tab(G.tab - 1); else if (k === 'ArrowRight') tab(G.tab + 1); else if (k === 'r') ovClose(); }
    return;
  }
  if (!G.S || !G.run || e.repeat) return;
  if (k === 'f') { e.preventDefault(); return stamp('reject'); }
  if (k === 'j') { e.preventDefault(); return stamp('pass'); }
  if (k === 'r') return openBook();
  if (G.S.phase === 'fix' && /^[1-3]$/.test(k)) return pickFix(+k - 1);
  if (k.indexOf('Arrow') === 0 && arrow(k)) e.preventDefault();
});

// ---------- 컨트롤러 ----------
const padL = () => { if (!$('ov').hidden) { if (G.ovId === 'book') tab(G.tab - 1); } else stamp('reject'); };
const padR = () => { if (!$('ov').hidden) { if (G.ovId === 'book') tab(G.tab + 1); } else stamp('pass'); };
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : 'g' + (G.S.desk ? G.S.desk.no : 0) + G.S.phase,
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] || null : ctx === 't' ? ls.find(e => e.dataset.day !== undefined) || null : ls.find(e => e.id === 'btnAck') || ls.find(e => e.classList.contains('chip')) || ls.find(e => e.classList.contains('tok')) || null,
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#bench') ? 'slip' : el.closest('#regs') ? 'regs' : el.closest('#pads') ? 'pads' : '',
  wrap: el => el.classList.contains('tok') || el.classList.contains('chip'),
  scroll: () => !$('ov').hidden ? $('ovBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  back: () => !$('ov').hidden && G.ovId === 'intro' ? ACT.home : !$('ov').hidden && G.ovId !== 'end' ? ovClose : G.busy ? PD.wait : $('ov').hidden && G.S && G.S.mark ? () => mark(G.S.mark) : null,
  on: {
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
  if (Q.has('day')) start(Math.max(0, Math.min(REGS.length - 1, +Q.get('day'))));
  if (!JU.fast) requestAnimationFrame(frame);
}
window.SIMSA = { G, D, R, GS, step, db: () => db };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
