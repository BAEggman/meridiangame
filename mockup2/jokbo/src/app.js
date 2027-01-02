/* 족보 품평회 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = s => esc(s).replace(/\^(.)/g, '<sup>$1</sup>').replace(/_(\d)/g, '<sub>$1</sub>');      // X^A → X<sup>A</sup> · F_2 → F<sub>2</sub>(유전자형의 A_ · aaB_ 는 그대로)
const { HANDS, FAM, HELPERS, ANTES, BOSS, BLINDS, PRICE, RULE } = DATA, KEY = 'jokbo.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, how: false, guided: false, clear: {}, learn: {}, mem: {}, dex: {}, save: null };
const G = { run: null, mode: 'title', sel: [], busy: false, call: null, peek: false, guide: 0, ovId: '', ovDone: null, sort: 'n', said: '', last: null, newCard: null, L: null };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot, OLD = Q.get('lv') === '2';      // ?lv=2 = 예전 흐름(판 소개 → 시작 · 따라 풀기 없음)
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), wait = ms => JU.wait(ms);

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 음악: 다섯 음으로 도는 느린 가락. 심사 중에는 북이 붙고, 목표에 가까워지면 위 옥타브가 겹친다 ----------
const TUNE = [[5, 0, 7, 0, 9, 0, 7, 5, 4, 0, 5, 0, 2, 0, 0, 0], [5, 0, 9, 0, 10, 0, 9, 7, 5, 0, 4, 0, 5, 0, 0, 0], [2, 0, 4, 0, 5, 0, 7, 0, 9, 0, 7, 0, 5, 4, 0, 0], [7, 9, 10, 0, 12, 0, 10, 9, 7, 0, 5, 0, 4, 0, 0, 0]], BASS = [0, -2, 1, -1];
function band(A, t, i) {
  const b = i % 16, bar = Math.floor(i / 16), m = TUNE[[0, 1, 2, 1, 0, 3, 2, 1][bar % 8]][b], B = G.run && G.run.B, play = G.mode === 'play', near = B && B.score >= B.goal * .6;
  if (m) { const f = JU.note(m); JU.osc(A, t, { f, dur: .28, g: .045, a: .004, type: 'triangle' }); if (near) JU.osc(A, t, { f: f * 2, dur: .1, g: .014, a: .002 }); }
  if (b % 4 === 0) JU.osc(A, t, { f: JU.note(BASS[bar % 4] - 5), dur: .34, g: .065, a: .004, type: 'triangle', lp: 600 });
  if (play) { if (b % 8 === 0) JU.osc(A, t, { f: 120, f2: 55, glide: .05, dur: .14, g: .08, a: .002, drive: 1.4 }); if (b % 8 === 4) JU.nz(A, t, { f: 1800, dur: .05, g: .03, q: .8 }); }
}
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 4 * 96); } else JU.bed.stop(); }

// ---------- 족보 글 ----------
const PAT = { cis: '많은 둘 AB · ab', trans: '많은 둘 Ab · aB', hw: 'p² : 2pq : q²', criss: '♀● 1 : ♂○ 1', morgan: '♀● 2 : ♂● 1 : ♂○ 1', sexinf: '♂ 3 : 1 · ♀ 1 : 3' };      // 꼴이 있는 족보는 비 대신 이 꼴로 적는다
const PATSUB = { cis: '부모형 = 많은 두 무리', trans: '부모형 = 많은 두 무리', hw: '(Aa)² = 4 × AA × aa', criss: '딸 우성 · 아들 열성', morgan: '딸 모두 우성', sexinf: '대머리 : 정상' };
const ratioText = id => HANDS[id].r && HANDS[id].r.length ? HANDS[id].r.join(' : ') : PAT[id] || '';
const kindName = { T: '검정교배 무리 ✕', P: '집단 무리', S: '성별 무리 ♀ · ♂' };
const cardsOf = us => us.map(u => G.run.B.hand.find(c => c.u === u)).filter(Boolean);
const opened = () => CORE.opens(G.run ? G.run.ante : 5);
const masked = () => G.run && G.run.B && G.run.B.boss === 'mask';
// 이름을 보여 주는가: 연습판 · 이름 보기 · 익힌 족보 · 처음 보는 족보(미리 보기에서만)
function nameShown(id, inPreview) {
  if (id === 'none') return true;
  if (G.L) { const x = G.L.it[id]; return !x || x.named || (x.help >= CORE.LHELP && G.L.cur === id); }      // 따라 풀기: 앞 판의 족보 · 이 판에서 익힌 이름 · 지금 보여 주는 족보만
  if (masked()) return false;
  if (G.run && G.run.ante === 1) return true; if (G.peek || CORE.mastered(db.mem, id)) return true;
  return !!inPreview && !(db.mem[CORE.lineKey(id, 0)] || {}).seen;
}
function insight(id, o) {
  const h = HANDS[id], c = h.card;
  return `<article class="ins${o && o.hot ? ' hot' : ''}"><h4><span class="ratio">${esc(ratioText(id))}</span><b>${fmt(h.n)}</b><em>${fmt(h.cross)}</em></h4><p class="short"><span>지름길</span>${fmt(c.short)}</p>
<table><thead><tr><th>헷갈리는 것</th><th>가르는 기준</th><th>정답 쪽 신호</th></tr></thead><tbody>${c.rows.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="grp">오답 묶음 ${h.grp.join(' · ')}</p></article>`;
}

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 카드 · A 고르기 · X 내기 · Y 버리기 · B 고른 것 거두기 · + 도감 · − 놀이법` : ''; }
const openAnte = i => i === 0 || !!db.clear[i] || Q.has('all') || (!OLD && !!(db.learn[i] || db.learn[i + 1]));      // 앞 판을 깨거나 따라 풀면 다음 판이 열린다
const starsOf = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function title() {
  G.run = null; G.L = null; document.body.dataset.learn = ''; G.mode = 'title'; G.busy = false; G.call = null; G.sel = []; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('antes').innerHTML = ANTES.map((a, i) => { const c = db.clear[a.id], on = openAnte(i), sv = db.save && db.save.ante === a.id; return `<li><button class="ante${c ? ' done' : ''}${on && !c ? ' next' : ''}" data-act="ante" data-id="${a.id}" data-k="an${a.id}" ${on ? '' : 'disabled'} style="--a:${a.tone[0]};--b:${a.tone[1]}"><i class="pic">${ART.ante(a.id)}</i><span class="no">${a.id}판</span><b>${esc(a.n)}</b><em>${on ? esc(a.lead) : '앞 판을 깨면 열립니다'}</em><span class="rec">${sv ? '하던 판 있음' : c ? `<span class="st">${starsOf(c.stars)}</span>` : !OLD && db.learn[a.id] ? '<u class="lrn">따라 풂</u>' : a.id === 1 ? '연습판' : ''}</span></button></li>`; }).join('');
  toggles(); music(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => ['won', 'end', 'lost'].includes(G.ovId);      // B · Esc 로 닫히지 않는 창(단추로 답한다)
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>카드 한 장 = 자손 한 무리.</b> 큰 숫자가 그 무리의 눈금(마릿수)입니다. 손패 여덟 장에서 <b>다섯 장까지</b> 고릅니다.</li>
<li><b>고른 눈금의 비가 족보입니다.</b> 9 · 3 · 4 를 고르면 9 : 3 : 4, 12 · 4 는 3 : 1 입니다. 고르는 대로 미리 보기에 비와 점수가 뜹니다. 왼쪽 족보표에 노릴 수 있는 비가 있습니다.</li>
<li><b>점수 = (칩 + 눈금 합) × 배수.</b> 드문 족보일수록 칩과 배수가 큽니다. 심사의 목표 점수를 <b>내기 넷</b> 안에 넘기면 통과합니다. <b>버리기 셋</b>으로 안 맞는 카드를 바꿉니다.</li>
<li><b>이름 부르기.</b> 처음 보는 족보는 이름을 보여 줍니다. 그다음부터는 낼 때 보기 셋 중에서 이름을 고릅니다. 맞히면 배수 × ${RULE.bonus}, 틀리면 덤이 없고 지름길과 비교표가 뜹니다. 두 번 맞힌 족보는 익힌 것이라 부르지 않아도 덤을 받습니다.</li>
<li><b>장터.</b> 심사를 통과한 돈으로 도우미(조건이 맞으면 칩 · 배수를 더함) · 무리 카드 · 연구(족보 한 단계 올림) · 다듬기(덱에서 한 장 빼기)를 삽니다.</li>
<li><b>판 하나 = 심사 셋.</b> 셋째 「으뜸 심사」는 규칙 하나가 바뀝니다. 판을 깨면 그 판 족보의 핵심직관 카드가 도감에 모입니다.</li>${OLD ? '' : '<li><b>따라 풀기 · 혼자 풀기.</b> 판을 누르면 그 판의 카드가 먼저 나옵니다. 따라 풀기는 목표 점수 없이 새 족보를 하나씩 익히고(맞힐수록 도움이 옅어집니다), 혼자 풀기가 위의 규칙 그대로인 실전입니다.</li>'}</ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
function dex() {
  const fams = [['한 유전자 · 1판', FAM.one], ['두 유전자 · 2판', FAM.two], ['가리는 유전자 · 3판', FAM.epi], ['연관 · 집단 · 4판', FAM.link], ['성 · 5판', FAM.sex]];
  const n = Object.keys(db.dex).length, tot = Object.keys(HANDS).length - 1;
  ov('dex', `<h2>족보 도감 · 핵심직관 ${n} / ${tot}</h2><p class="lead">이름을 처음 맞히거나 판을 깨면 카드가 모입니다. 붉은 테는 요즘 틀린 족보입니다.</p>${fams.map(([t, ids]) => `<section><h3>${esc(t)}</h3>${ids.filter(id => db.dex[id]).map(id => insight(id, { hot: missed(id) })).join('')}${ids.some(id => !db.dex[id]) ? `<p class="offRow">${ids.filter(id => !db.dex[id]).map(id => `<span class="off">${esc(ratioText(id))} · 아직</span>`).join('')}</p>` : ''}</section>`).join('')}
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
const missed = id => (HANDS[id].lines || []).some((_, i) => { const e = db.mem[CORE.lineKey(id, i)]; return e && e.miss && e.box < RULE.master; });
function deckView(trim) {
  const r = G.run, list = r.deck.slice().sort((a, b) => b.n - a.n || CORE.tagOf(a).localeCompare(CORE.tagOf(b)));
  ov(trim ? 'trim' : 'deck', `<h2>${trim ? `다듬기 · 뺄 카드 하나 (돈 ${PRICE.trim})` : `덱 · ${list.length}장`}</h2>${trim ? '<p class="lead">노리는 족보에 안 쓰는 눈금을 빼면 그 족보가 더 자주 옵니다.</p>' : ''}<div class="deckList">${list.map(c => trim ? `<button class="card small k-${CORE.kindOf(c)}" data-act="trimPick" data-u="${c.u}" data-k="tr${c.u}" style="--t:${ART.tone(c.n)}">${face(c)}</button>` : `<span class="card small k-${CORE.kindOf(c)}" style="--t:${ART.tone(c.n)}">${face(c)}</span>`).join('')}</div><div class="row end"><button class="big" data-act="close" data-k="close">${trim ? '그만두기' : '닫기'}</button></div>`);
}
function intro(id) {
  const A = ANTES[id - 1], sv = db.save && db.save.ante === id, fresh = CORE.opens(id).filter(h => HANDS[h].ante === id);
  if (!OLD) return front(id, A, sv, fresh);
  ov('intro', `<p class="over">${id}판${id === 1 ? ' · 연습판' : ''}</p><h2>${esc(A.n)}</h2><p class="lead">새로 열리는 족보: ${fresh.map(h => `<b class="tagR">${esc(ratioText(h))}</b>`).join(' ')}</p>
<p class="fine">심사 셋 · 목표 ${A.goal.join(' → ')} · 으뜸 심사: <b>${esc(BOSS[A.boss].n)}</b> (${esc(BOSS[A.boss].text)})${A.shop0 ? ' · 처음에 장터가 열립니다' : ''}</p>
<p class="fine">별 셋: 깨기 · 이름을 틀리지 않고 이름 보기를 안 쓰기 · 내기 ${A.stars3}번 안에 깨기</p>
<div class="row end">${sv ? `<button class="big" data-act="resume" data-k="resume">이어 하기</button><button class="btn" data-act="go" data-id="${id}" data-k="go">처음부터</button>` : `<button class="big" data-act="go" data-id="${id}" data-k="go">시작</button>`}<button class="btn" data-act="close" data-k="close">닫기</button></div>`);
}
// 판 앞 창: 그 판의 카드를 먼저 보고, 따라 풀기와 혼자 풀기 가운데 고른다
function front(id, A, sv, fresh) {
  const c = db.clear[id], did = c || db.learn[id], n = CORE.learnNew(id).steps;
  const back = () => { if (G.mode !== 'title' && (!G.run || G.run.over || (G.L && G.L.over))) title(); };      // 끝난 판 위에서 열었으면 닫을 때 첫 화면으로
  ov('intro', `<p class="over">${id}판${id === 1 ? ' · 연습판' : ''} · ${esc(A.n)}</p><h2>먼저 보는 카드</h2><p class="lead">이 판에서 새로 열리는 족보 ${fresh.length}개입니다. 지금 다 외우지 않아도 됩니다.</p>
${fresh.map(h => insight(h)).join('')}
<ul class="ways"><li><b>따라 풀기</b>목표 점수 · 내기 수 · 장터 없이 새 족보를 하나씩 내 봅니다(${n}번쯤). 족보마다 <em>도움 ${dots(CORE.LHELP)}</em> 이 맞힐 때마다 옅어집니다: 이름과 도해를 보여 줌 → 도해를 보며 고름 → 지름길 한 줄만 → 도움 없이. 틀리면 한 칸 돌아옵니다. 맞힌 족보는 곧바로 한 번 더, 그다음에는 다른 족보를 사이에 두고 다시 나옵니다. 별은 없습니다.</li>
<li><b>혼자 풀기</b>심사 셋 · 목표 ${A.goal.join(' → ')} · 으뜸 심사: <em>${esc(BOSS[A.boss].n)}</em> (${esc(BOSS[A.boss].text)})${A.shop0 ? ' · 처음에 장터가 열립니다' : ''}. 별 셋: 깨기 · 이름을 틀리지 않고 이름 보기를 안 쓰기 · 내기 ${A.stars3}번 안에 깨기.${c ? ` 지난 기록 ${starsOf(c.stars)}` : ''}</li></ul>
<div class="row end"><button class="${did || sv ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">따라 풀기</button>${sv ? `<button class="big" data-act="resume" data-k="resume">이어 하기</button><button class="btn" data-act="go" data-id="${id}" data-k="go">혼자 풀기 · 처음부터</button>` : `<button class="${did ? 'big' : 'btn'}" data-act="go" data-id="${id}" data-k="go">혼자 풀기</button>`}<button class="btn" data-act="close" data-k="close">닫기</button></div>`, back);
}

// ---------- 판 ----------
function start(id, learn) {
  $('ov').hidden = true; G.ovId = ''; G.peek = false; G.sel = []; G.call = null; G.busy = false; G.last = null; G.L = null; document.body.dataset.learn = '';
  if (learn) return learnStart(id);
  db.save = null;
  G.run = CORE.newRun(id, Math.floor(Math.random() * 2 ** 31) + 1);
  G.guide = id === 1 && !db.guided ? 1 : 0;
  if (G.guide) rig([3, 1]);
  ST.begin('jokbo', { mode: '판', name: ANTES[id - 1].n, n: id });
  showGame();
}
function resume() { const s = db.save; if (!s) return; $('ov').hidden = true; G.ovId = ''; G.L = null; document.body.dataset.learn = ''; G.run = s; G.peek = false; G.sel = []; G.call = null; G.guide = 0; G.last = null; ST.begin('jokbo', { mode: '이어 하기', name: ANTES[s.ante - 1].n, n: s.ante }); showGame(); }
// 연습판 첫 손: 눈금 3 과 1 이 꼭 들어 있게(첫 내기를 말로 따라 한다)
function rig(ns) { const B = G.run.B; ns.forEach(n => { if (B.hand.some(c => c.n === n)) return; const i = B.draw.findIndex(c => c.n === n); if (i < 0) return; const out = B.hand.findIndex(c => !ns.includes(c.n)); B.draw.push(B.hand[out]); B.hand[out] = B.draw.splice(i, 1)[0]; }); }
function keep() { if (G.L) return; db.save = G.run && !G.run.over ? G.run : null; save(); }      // 따라 풀기는 이어 하지 않는다(하던 실전 판은 그대로 둔다)
function showGame() { $('scrTitle').hidden = true; $('scrGame').hidden = false; if (G.run.phase === 'shop') shop(); else if (G.run.phase === 'won') won(); else toPlay(); }
function toPlay() {
  G.mode = 'play'; G.sel = []; G.busy = false; document.body.dataset.mode = 'play'; $('main').hidden = false; $('shop').hidden = true; $('call').hidden = true; G.call = null;
  const B = G.run.B; $('preview').innerHTML = ''; say('');
  if (B.boss && !B.plays.length) toast(`<b>${esc(BOSS[B.boss].n)}</b> · ${esc(BOSS[B.boss].text)}`, 'boss', 3200);
  render(); deal(); keep(); music();
  if (G.guide === 1) coach();
}
function hud() {
  const r = G.run, B = r.B, A = ANTES[r.ante - 1], L = G.L;
  $('where').innerHTML = `<b>${r.ante}판</b> <span class="an">${esc(A.n)} · </span>${L ? '따라 풀기' : BLINDS[r.blind]}`;
  const m = $('goal'); m.setAttribute('aria-label', L ? '따라 풀기 걸음' : '점수');
  if (L) { const d = CORE.learnDone(L); m.hidden = false; m.setAttribute('aria-valuemax', L.steps); m.setAttribute('aria-valuenow', d); m.querySelector('b').style.width = Math.min(100, 100 * d / L.steps) + '%'; m.querySelector('span').textContent = `익힌 족보 ${L.ids.filter(id => L.it[id].done).length} / ${L.ids.length}`; m.classList.toggle('full', d >= L.steps); }
  else if (B) { m.hidden = false; m.setAttribute('aria-valuemax', B.goal); m.setAttribute('aria-valuenow', B.score); m.querySelector('b').style.width = Math.min(100, 100 * B.score / B.goal) + '%'; m.querySelector('span').textContent = `점수 ${B.score} / 목표 ${B.goal}`; m.classList.toggle('full', B.score >= B.goal); } else m.hidden = true;
  $('hands').innerHTML = B ? `내기 <b>${B.hands}</b>` : ''; $('discs').innerHTML = B ? `버리기 <b>${B.discards}</b>` : ''; $('hands').hidden = $('discs').hidden = !B;
  if (L) { $('hands').hidden = true; $('discs').hidden = !(B && B.discards); }      // 따라 풀기: 내기 수 · 돈이 없고, 버리기는 해 보는 차례에만
  $('money').innerHTML = `돈 <b>${r.money}</b>`; $('money').hidden = !!L;
}
function table() {
  const r = G.run, B = r.B, fresh = new Set(r.B ? Object.keys(r.B.used) : []), ids = opened().sort((a, b) => (HANDS[b].ante === r.ante) - (HANDS[a].ante === r.ante));      // 이 판에서 새로 열린 족보를 맨 위에
  $('table').innerHTML = ids.map(id => { const h = HANDS[id], b = CORE.baseOf(r, id), lv = CORE.level(r, id), show = nameShown(id), x = G.L && G.L.it[id];      // x = 따라 풀기에서 이 판의 새 족보
    const cm = x ? `<i class="ld">${x.done ? '익힘' : x.named ? '이름 ✓' : x.n ? dots(x.help) : '새것'}</i>` : `${b.chips} × ${b.mult}${lv ? ` <em>+${lv}</em>` : ''}`;
    return `<li class="tr k-${h.kind}${h.ante === r.ante && r.ante > 1 ? ' new' : ''}${!G.L && missed(id) ? ' hot' : ''}${(G.L ? x && x.done : CORE.mastered(db.mem, id)) ? ' got' : ''}${x && G.L.cur === id ? ' cur' : ''}${B && B.boss === 'once' && fresh.has(id) ? ' usedUp' : ''}" data-id="${id}"><span class="rt">${esc(ratioText(id))}</span><span class="nm">${show ? fmt(h.n) : '?'}</span><span class="cm">${cm}</span></li>`; }).join('');
  const pk = document.querySelector('[data-act="peek"]'); pk.textContent = G.peek ? '이름 가리기' : '이름 보기'; pk.hidden = r.ante === 1 || masked() || !!G.L; pk.classList.toggle('on', G.peek);
}
function helpers() {
  const r = G.run;
  $('helpers').innerHTML = `<span class="lab">도우미</span>` + Array.from({ length: RULE.slots }, (_, i) => { const k = r.helpers[i]; return k ? `<button class="hp" data-act="helpInfo" data-h="${k}" data-k="hp${i}" title="${esc(HELPERS[k].n + ' — ' + HELPERS[k].text)}">${ART.icon(k)}<span><b>${esc(HELPERS[k].n)}</b><em>${esc(HELPERS[k].text)}</em></span></button>` : '<span class="hp empty">빈 자리</span>'; }).join('');
}
const face = c => `<b class="num">${c.n}</b><i class="seeds">${ART.dots(c.n, ART.dotFill(c))}</i>${ART.tag(c)}`;
function hand() {
  const B = G.run.B, list = B.hand.slice().sort(G.sort === 'n' ? (a, b) => b.n - a.n || CORE.tagOf(a).localeCompare(CORE.tagOf(b)) : (a, b) => CORE.kindOf(a).localeCompare(CORE.kindOf(b)) || CORE.tagOf(a).localeCompare(CORE.tagOf(b)) || b.n - a.n);
  G.order = list.map(c => c.u);
  $('hand').innerHTML = list.map((c, i) => `<button class="card k-${CORE.kindOf(c)}${G.sel.includes(c.u) ? ' on' : ''}" data-act="card" data-u="${c.u}" data-k="c${c.u}" style="--t:${ART.tone(c.n)}" aria-pressed="${G.sel.includes(c.u)}">${face(c)}<kbd class="keyonly">${i + 1}</kbd></button>`).join('');
  $('hand').dataset.n = list.length;
  const can = !G.busy && B.state === 'play';
  document.querySelector('[data-act="play"]').disabled = !can || !G.sel.length || !B.hands;
  document.querySelector('[data-act="discard"]').disabled = !can || !G.sel.length || !B.discards;
  document.querySelector('[data-act="sort"]').textContent = G.sort === 'n' ? '꼴 순' : '눈금 순';
  document.querySelector('[data-act="sort"]').hidden = G.run.ante < 4;
}
function render() { if (!G.run) return; hud(); table(); helpers(); if (G.run.B) { hand(); if (!G.busy) preview(); } PD.sync(); }
function deal() { [...$('hand').children].forEach(el => JU.enter(el, { y: 30 })); snd('paper', { g: .25 }); }
function say(html, cls) { const s = $('said'); s.innerHTML = html ? `<p class="${cls || 'info'}">${html}</p>` : ''; if (html) JU.enter(s.firstChild, { y: 6 }); G.said = cls || ''; }
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2200); }

// 미리 보기: 고른 카드의 비 · 이름 · 교배 · 점수
function preview() {
  const el = $('preview'), r = G.run, B = r.B; if (!B) return;
  if (!G.sel.length) { el.innerHTML = G.last ? G.last : `<div class="pv empty"><p class="big2">카드를 1 ~ 5장 고르세요</p><p class="fine">고른 눈금의 비가 족보표의 비와 같으면 족보가 됩니다. 다른 꼴의 카드를 섞으면 눈금만 셉니다.</p></div>`; return; }
  const cards = cardsOf(G.sel), j = CORE.judge(cards, r.ante), id = j.id, P = { id, cards, prev: r.prev, fresh: id !== 'none' && !r.seen[id], last: B.hands === 1, boss: B.boss, again: id !== 'none' && !!B.used[id] };
  const s = CORE.score(r, Object.assign({ call: id === 'none' ? '' : 'ok' }, P)); s.plain = CORE.score(r, Object.assign({ call: '' }, P));
  if (id === 'none') {
    const why = j.locked ? `${esc(ratioText(j.locked))} 는 ${HANDS[j.locked].ante}판에서 열립니다` : '족보표의 어느 비와도 맞지 않습니다';
    el.innerHTML = `<div class="pv none"><div class="pvL"><p class="ratio">${esc(cards.map(c => c.n).join(' : '))}</p><p class="name">족보 없음 <em>${why}</em></p><p class="calc">가장 큰 카드 하나만 셉니다 · <b>${s.total}</b></p></div></div>`;
    return;
  }
  el.innerHTML = pvHTML(id, cards, j, s, { first: G.L ? !!(G.L.it[id] && !G.L.it[id].n) : !(db.mem[CORE.lineKey(id, 0)] || {}).seen && !masked() });
}
function pvHTML(id, cards, j, s, o) {
  const h = HANDS[id], show = o.reveal || nameShown(id, true), x = j.x;
  const ratio = h.r && h.r.length ? j.r.join(' : ') : id === 'hw' ? `${j.r.join(' : ')}` : j.r.join(' : ');
  const extra = x && x.cM !== undefined ? `<p class="cross">재조합 = 적은 둘 ÷ 전체 = <b>${x.cM} cM</b></p>` : x && x.p !== undefined ? `<p class="cross">p = (2 × AA + Aa) ÷ 2N = <b>${Math.round(x.p * 100) / 100}</b> · q = <b>${Math.round(x.q * 100) / 100}</b></p>` : '';
  const cls = h.cls.map((c, i) => `<li>${show ? ART.swatch(id, i) : ''}<span>${show ? fmt(c) : '무리 ' + (i + 1)}</span><b>${j.r[i]}</b></li>`).join('') + (h.dead && show ? `<li class="dead"><span>${fmt(h.dead)}</span><b>0</b></li>` : '');
  const name = show ? `<b>${fmt(h.n)}</b>${o.first ? ' <em class="new">처음 보는 족보</em>' : ''}` : `<b class="q">?</b> <em>이름은 낼 때 부릅니다</em>`;
  const calc = o.done ? `<p class="calc done"><span class="chips">칩 ${s.chips}</span> × <span class="mult">배수 ${s.mult}</span> = <b class="tot">${s.total}</b></p>` : `<p class="calc"><span class="chips">칩 ${s.plain.chips}</span> × <span class="mult">배수 ${s.plain.mult}</span> = ${s.plain.total} <em>이름을 맞히면</em> → <b>${s.total}</b></p>`;
  return `<div class="pv k-${h.kind}"><div class="pvL"><p class="ratio">${esc(ratio)}<span class="pat">${esc(h.r && h.r.length ? '' : PATSUB[id] || '')}</span></p><p class="name">${name}</p><p class="cross">${fmt(h.cross)}</p>${extra}<ul class="cls">${cls}</ul>${calc}</div><div class="pvR">${show ? ART.diagram(id, cards, j) : '<p class="veil">이름을 부르면<br>교배 도해가 열립니다</p>'}</div></div>`;
}

// ---------- 고르기 · 내기 · 버리기 ----------
function toggle(u) {
  if (G.busy || G.call || G.mode !== 'play') return;
  const i = G.sel.indexOf(u);
  if (i >= 0) { G.sel.splice(i, 1); snd('tick', { g: .12, f: JU.note(4) }); feel('tick'); }
  else { if (G.sel.length >= RULE.pick) { snd('clack', { g: .3 }); feel('deny'); toast(`한 번에 ${RULE.pick}장까지 냅니다`, 'bad', 1400); return; } G.sel.push(u); snd('tick', { g: .16, f: JU.note(8) }); feel('tap'); }
  G.last = null; hand(); preview(); PD.sync(); if (G.guide) coach(); if (G.L) lcoach();
}
function unsel() { G.sel = []; G.last = null; hand(); preview(); PD.sync(); if (G.guide) coach(); if (G.L) lcoach(); }
async function playSel() {
  const r = G.run, B = r.B; if (!B || G.busy || G.call || !G.sel.length || B.state !== 'play' || !$('ov').hidden) return;
  const cards = cardsOf(G.sel), j = CORE.judge(cards, r.ante); let call = '';
  if (G.L) return learnPlay(j, cards);
  if (j.id !== 'none') {
    const c = CORE.callFor(j.id, db.mem, { mask: masked() });
    if (c.kind === 'first') { CORE.seeFirst(db.mem, j.id); save(); call = 'first'; }
    else if (c.kind === 'auto') call = 'auto';
    else if (c.kind === 'ask') call = await ask(j, c.i, cards);
  }
  if (!G.run || G.run !== r) return;
  await doPlay(call, j, cards);
}
// 이름 부르기: 보기 셋 중 하나. 맞히면 덤(× RULE.bonus = 2), 틀리면 지름길 · 비교표를 보고 넘어간다
function ask(j, i, cards, aid) {      // aid = 따라 풀기의 도움({ k 꼴 · lv 세기 · t 머리글 · html })
  const id = j.id, h = HANDS[id], line = h.lines[i], opts = CORE.options(G.run, id, i);
  G.call = { id, i, opts, line, aid: aid || null };
  const el = $('call'), head = aid ? `${i ? '이 족보의 다른 줄' : '이름 부르기'} · ${aid.t}` : `${i ? '이 족보의 한 줄' : '이름 부르기'} · 맞히면 배수 × ${RULE.bonus}`;
  el.innerHTML = `<div class="callIn${aid ? ' aided a' + aid.k : ''}"><p class="over">${head}</p><p class="q"><span class="ratio">${esc(j.r.join(' : '))}</span>${fmt(line.q)}</p>${aid && aid.html ? `<div class="aid ${aid.k}">${aid.html}</div>` : ''}<div class="opts">${opts.map((o, k) => `<button class="opt" data-act="ans" data-i="${k}" data-k="ans${k}"><kbd>${k + 1}</kbd>${fmt(o)}</button>`).join('')}</div><div class="res"></div></div>`;
  el.hidden = false; $('main').scrollTop = 0; JU.enter(el, { y: 12 }); snd('bell', { g: .15 }); hand(); PD.sync();      // 좁은 화면에서 아래로 굴려 두었어도 물음이 보이게
  return new Promise(res => { G.call.res = res; });
}
async function answer(k) {
  const C = G.call; if (!C || C.done) return; C.done = true;
  const right = C.opts[k] === C.line.a, key = 'jb:' + CORE.lineKey(C.id, C.i), text = `${ratioText(C.id)} · ${C.line.q} → ${C.line.a}`;
  if (!G.L) { CORE.answer(db.mem, C.id, C.i, right); save(); }      // 따라 풀기는 익힘 기록을 건드리지 않는다
  const firstRight = right && !db.dex[C.id] && !G.L;
  ST.ask({ right: right ? [[key, text]] : [], wrong: right ? [] : [[key, text]], hint: G.peek || !!(C.aid && C.aid.lv), q: `${ratioText(C.id)} · ${C.line.q}`, a: C.opts[k] });
  const el = $('call'), btn = el.querySelectorAll('.opt');
  btn.forEach((b, i) => { b.disabled = true; if (C.opts[i] === C.line.a) b.classList.add('right'); else if (i === k) b.classList.add('wrong'); });
  if (right) {
    snd('bell', { g: .3 }); snd('pluck', { f: JU.note(12), g: .2, at: .05 }); feel('good');
    el.querySelector('.res').innerHTML = `<p class="good"><b>✓</b> ${fmt(C.line.a)} <em>${fmt(C.line.why)}</em></p>`;
    if (firstRight) { db.dex[C.id] = true; save(); G.newCard = C.id; }
    await wait(900); finishCall('ok');
  } else {
    C.wrong = true; ST.show([[key, text]]); snd('thud', { g: .5 }); feel('wrong'); JU.shake(el, { n: 4, d: 6 });
    el.innerHTML = `<div class="callIn res"><p class="bad"><b>✗</b> <span class="ratio">${esc(ratioText(C.id))}</span> 「${fmt(C.line.a)}」 <s>${fmt(C.opts[k])}</s> — ${fmt(C.line.why)}</p><p class="short"><span>지름길</span>${fmt(HANDS[C.id].card.short)}</p><table class="mini"><tbody>${HANDS[C.id].card.rows.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="row go"><span class="fine">${G.L ? (C.i ? '이 줄은 곧바로 다시 나옵니다' : '이 족보는 곧바로 다시 나옵니다 · 도움이 한 칸 돌아옵니다') : '이 족보는 곧 다시 옵니다 · 덤 없이 점수를 냅니다'}</span><button class="big" data-act="callGo" data-k="callGo">계속</button></div></div>`;
    PD.sync();
  }
}
function finishCall(v) { const C = G.call; if (!C) return; $('call').hidden = true; G.call = null; PD.sync(); C.res(v); }
async function doPlay(call, j, cards) {
  const r = G.run, B = r.B, id = j.id, us = G.sel.slice();
  G.busy = true; hand();
  const res = CORE.play(r, us, call); if (!res.ok) { G.busy = false; render(); return; }
  const s = res.s;
  // 쌓이는 점수를 보여 준다
  const shown = id === 'none' ? `<div class="pv none"><div class="pvL"><p class="ratio">${esc(cards.map(c => c.n).join(' : '))}</p><p class="name">족보 없음</p><p class="calc done"><span class="chips">칩 ${s.chips}</span> × <span class="mult">배수 ${s.mult}</span> = <b class="tot">${s.total}</b></p></div></div>` : pvHTML(id, cards, j, s, { reveal: true, done: true });
  $('preview').innerHTML = shown; G.last = shown;
  snd('slide', { g: .3 }); feel('slide');
  const ch = $('preview').querySelector('.chips'), mu = $('preview').querySelector('.mult'); let c = 0, m = 0;
  for (const st of s.steps) {
    if (st.t === 'base') { c = st.chips; m = st.mult; }
    else if (st.t === 'card') { c += st.c; snd('pluck', { f: JU.note(4 + Math.min(10, Math.round(c / 20))), g: .14 }); }
    else if (st.t === 'help') { if (st.c) c += st.c; if (st.m) m += st.m; if (st.x) m *= st.x; const hp = document.querySelector(`.hp[data-h="${st.k}"]`); if (hp) JU.punch(hp, { s: 1.15 }); snd('rim', { g: .25 }); feel('rim', { on: hp }); }
    else if (st.t === 'boss') { m = 1; snd('clack', { g: .3 }); }
    else if (st.t === 'call') { m *= st.x; snd('bell', { g: .2 }); }
    if (ch) ch.textContent = `칩 ${c}`; if (mu) mu.textContent = `배수 ${Math.round(m * 100) / 100}`;
    await wait(st.t === 'card' ? 90 : 170);
  }
  const tot = $('preview').querySelector('.tot'); if (tot) JU.punch(tot, { s: 1.3 });
  const p = JU.mid($('preview')); JU.float(p.x, p.y - 30 * JU.unit(), `+${s.total}`, { cls: 'gain' });
  snd(s.total >= 300 ? 'drum' : 'thud', { g: .35 }); feel(s.total >= 300 ? 'heap' : 'press');
  if (call === 'first') toast(`새 족보 <b>${esc(ratioText(id))}</b> = ${fmt(HANDS[id].n)}`, 'info', 2600);
  // 귀띔: 족보 없이 냈는데 손에 족보가 있었으면 알려 준다
  if (id === 'none') { const had = hadBest; if (had && had.id !== 'none') say(`손에 <b>${esc(ratioText(had.id))}</b> 가 있었습니다 (${had.cards.map(c => c.n).join(' · ')}). 족보표의 비와 같게 고르면 점수가 크게 뜁니다.`, 'hint'); }
  G.sel = []; G.busy = false; keep();
  await wait(350);
  if (G.run !== r) return;
  if (G.newCard) { const nc = G.newCard; G.newCard = null; await new Promise(done => ov('newcard', `<p class="over">핵심직관 카드가 도감에 모였습니다</p>${insight(nc)}<div class="row end"><button class="big" data-act="close" data-k="close">계속</button></div>`, done)); }
  if (G.L) return learnAfter(call);
  if (B.state === 'won') return won();
  if (B.state === 'lost') return lost();
  render(); deal();
  if (G.guide === 3) { G.guide = 0; db.guided = true; save(); say(''); }
  else if (G.guide) { G.guide = 3; }
  coach();
}
let hadBest = null;      // 내기 직전 손패의 가장 좋은 족보(귀띔용)
function discardSel() {
  const r = G.run, B = r.B; if (!B || G.busy || G.call || !G.sel.length || !B.discards) return;
  if (G.L && G.sel.some(u => G.L.deal.want.includes(u))) { snd('clack', { g: .3 }); feel('deny'); toast('그 카드는 이번 족보에 씁니다 · 화살표가 붙은 카드를 버리세요', 'bad', 1800); return; }
  const res = CORE.discard(r, G.sel.slice()); if (!res.ok) return;
  snd('whoosh', { g: .25 }); feel('page'); G.sel = []; G.last = null; render(); deal(); keep();
  if (G.L) { if (B.hand.some(c => c.u === G.L.deal.held)) G.L.deal.held = 0; return lcoach(); }      // 남겨 둔 한 장이 왔다
  if (G.guide === 3) { G.guide = 0; db.guided = true; save(); say(''); coach(); }
}

// ---------- 따라 풀기 ----------
// 목표 점수 · 내기 수 · 장터 없이 그 판의 새 족보를 하나씩 익힌다. 차례마다 손패에 이번 족보를 이루는 카드가 꼭 있고, 그것을 찾아 내면 이름(익힌 뒤에는 그 족보의 다른 줄)을 묻는다.
// 도움은 족보마다 따로 옅어진다(CORE.learnMark): 3 이름 · 도해를 보여 줌 → 2 도해를 보며 → 1 지름길 한 줄만 → 0 도움 없이. 틀리면 한 칸 돌아온다. 익힘 기록(db.mem)은 건드리지 않는다
const dots = n => '●'.repeat(n) + '○'.repeat(CORE.LHELP - n);
const cardLab = c => c.n + (c.g ? ' ' + c.g : c.s ? ' ' + c.s + (c.p ? '●' : '○') : '');
function learnStart(id) {
  G.run = CORE.newRun(id, Math.floor(Math.random() * 2 ** 31) + 1); if (G.run.phase === 'shop') CORE.leave(G.run);      // 장터 없이 곧바로 손패
  G.L = CORE.learnNew(id); G.guide = 0; document.body.dataset.learn = '1';
  ST.begin('jokbo', { mode: '따라 풀기', name: ANTES[id - 1].n, n: id });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; lturn();
}
// 다음 차례: 족보를 고르고 손패를 새로 돌린다
function lturn() {
  const L = G.L, x = CORE.learnNext(L); if (!x) return learnEnd();
  if (x.id === L.last && (x.named || x.help < 2)) G.last = null;      // 같은 족보가 이어 나오면 앞 차례의 이름이 미리 보기에 남지 않게(보여 준 바로 다음은 그대로 둔다)
  L.deal = CORE.learnDeal(G.run, x.id, x.n, L.toss); L.aim = 0;
  G.mode = 'play'; G.sel = []; G.busy = false; G.call = null; document.body.dataset.mode = 'play'; $('main').hidden = false; $('shop').hidden = true; $('call').hidden = true;
  render(); deal(); music(); lcoach();
}
// 할 일 한 줄과 화살표. miss = 방금 이번 족보가 아닌 것을 냈을 때의 말
function lcoach(miss) {
  document.querySelectorAll('.coach').forEach(e => e.classList.remove('coach'));
  const L = G.L, B = G.run && G.run.B; if (!L || !B || L.over || G.busy || G.call) return;
  const x = L.it[L.cur], D = L.deal, h = HANDS[x.id], rt = `<b>${esc(ratioText(x.id))}</b>`, nums = `<b>${esc(D.cards.map(cardLab).join(' · '))}</b>`;
  const mark = us => us.forEach(u => { if (!G.sel.includes(u)) { const e = document.querySelector(`.card[data-u="${u}"]`); if (e) e.classList.add('coach'); } }), only = us => G.sel.length === us.length && us.every(u => G.sel.includes(u));
  const btn = a => document.querySelector(`#acts [data-act="${a}"]`).classList.add('coach');
  if (D.held) {      // 버리기를 해 보는 차례: 한 벌 중 한 장이 손에 없다
    if (only(D.out)) { btn('discard'); return say('두 장을 골랐습니다. <b>버리기</b>를 누르면 버린 만큼 새 카드가 옵니다.', 'coachT'); }
    mark(D.out); return say(`<b>새 족보</b> ${rt} — 그런데 손에 눈금 <b>${esc(cardLab(D.cards.find(c => c.u === D.held)))}</b> 카드가 없습니다. 화살표가 붙은 <b>안 쓸 카드 두 장</b>을 누른 뒤 <b>버리기</b>를 누르세요.`, 'coachT');
  }
  const made = !!G.sel.length && CORE.judge(cardsOf(G.sel), G.run.ante).id === x.id, show = x.help >= CORE.LHELP, pre = miss ? miss + ' ' : '';
  if (show || L.aim) {
    if (made) { btn('play'); return say(show ? `미리 보기에 이름 <b>${fmt(h.n)}</b> · 교배 도해가 떴습니다. <span class="sc">지름길</span>${fmt(h.card.short)} — <b>내기</b>를 누르세요.` : `고른 카드가 ${rt} 입니다. <b>내기</b>를 누르세요.`, 'coachT'); }
    mark(D.want);
    if (show) return say(`${pre}<b>${x.n ? '다시 보기' : '새 족보'}</b> ${rt} — 화살표가 붙은 눈금 ${nums} 카드를 누르세요.`, 'coachT');
    return say(`${pre}이번에 낼 족보는 ${rt} 입니다. 눈금 ${nums} 카드에 화살표를 붙였습니다.`, 'coachT');
  }
  const lead = `<span class="ld">도움 ${dots(x.help)}</span> 이번 족보 ${rt} —`;
  if (x.named) return say(`이번 족보 ${rt} — 한 번 더 냅니다. 내면 이 족보의 <b>다른 줄</b>을 카드를 펴 놓고 풉니다 (${x.line} / ${h.lines.length - 1}).`, 'coachT');
  if (x.help === 2) return say(`${lead} 곧바로 한 번 더 냅니다. 눈금 ${nums} 카드를 골라 <b>내기</b>. 이번에는 <b>교배 도해를 보면서</b> 이름을 고릅니다.`, 'coachT');
  if (x.help === 1) return say(`${lead} 이 족보가 되는 카드를 찾아 내세요. 이번에는 <b>지름길 한 줄만</b> 보고 이름을 고릅니다.`, 'coachT');
  say(`${lead} 이 족보가 되는 카드를 찾아 내세요. 이번에는 <b>도움 없이</b> 이름을 고릅니다. 실전과 같습니다.`, 'coachT');
}
// 물음에 붙는 도움: 이름은 도해(2) → 지름길 한 줄(1) → 없음(0) · 다른 줄은 그 족보의 카드를 펴 놓고
function aidOf(x, cards, j) {
  const h = HANDS[x.id], short = `<p class="short"><span>지름길</span>${fmt(h.card.short)}</p>`;
  if (x.named) return { k: 'c', lv: 2, t: '카드를 펴 놓고', html: `${short}<table class="mini"><tbody>${h.card.rows.map(r => `<tr>${r.map(v => `<td>${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>` };
  if (x.help === 2) return { k: 'd', lv: 2, t: `도움 ${dots(2)} 교배 도해를 보면서`, html: `<div class="dia2">${ART.diagram(x.id, cards, j)}</div><ul class="cls">${h.cls.map((c, i) => `<li>${ART.swatch(x.id, i)}<span>${fmt(c)}</span><b>${j.r[i]}</b></li>`).join('')}${h.dead ? `<li class="dead"><span>${fmt(h.dead)}</span><b>0</b></li>` : ''}</ul>` };
  if (x.help === 1) return { k: 's', lv: 1, t: `도움 ${dots(1)} 지름길 한 줄만`, html: short };
  return { k: 'n', lv: 0, t: `도움 ${dots(0)} 없이 · 실전과 같습니다`, html: '' };
}
async function learnPlay(j, cards) {
  const L = G.L, x = L.it[L.cur], r = G.run;
  if (j.id !== x.id) {      // 이번 족보가 아니다: 차례는 그대로 두고 낼 카드에 화살표를 붙인다
    L.aim = 1; L.tally.aim++; snd('clack', { g: .3 }); feel('deny');
    return lcoach(j.id === 'none' ? '고른 카드는 족보가 아닙니다.' : `고른 카드는 <b>${esc(ratioText(j.id))}</b> 입니다.`);
  }
  document.querySelectorAll('.coach').forEach(e => e.classList.remove('coach'));
  const call = x.help >= CORE.LHELP ? 'first' : await ask(j, x.line, cards, aidOf(x, cards, j));
  if (!G.run || G.run !== r) return;
  await doPlay(call, j, cards);
}
// 낸 뒤: 도움을 옅게 하거나 되돌리고(CORE.learnMark) 다음 차례로
function learnAfter(call) {
  const L = G.L, x = L.it[L.cur], h = HANDS[x.id], named = x.named, line = x.line, rt = `<b>${esc(ratioText(x.id))}</b>`;
  CORE.learnMark(L, call === 'first' ? null : call === 'ok');
  const passed = named ? x.done || x.line !== line : x.named;      // 이 줄(이름)을 넘겼는가
  L.note = call === 'first' ? '' : call !== 'ok' ? (passed ? `${rt} ${named ? '이 줄은' : '이름은'} 실전에서 다시 봅니다` : named ? `${rt} 이 줄은 곧바로 다시 나옵니다` : `${rt} 도움이 ${dots(x.help)} 로 돌아옵니다 · 곧바로 다시`) : x.done ? `${rt} 익힘 ✓` : named ? `${rt} 다른 줄 ${line} / ${h.lines.length - 1} ✓` : x.named ? `${rt} 이름을 도움 없이 맞혔습니다 · 다음부터는 이 족보의 다른 줄` : `${rt} 도움이 ${dots(x.help)} 로 옅어집니다 · 조금 뒤에 다시`;
  if (L.note) toast(L.note, call === 'ok' ? 'good' : 'bad', 2600);
  lturn();
}
function learnEnd() {
  const L = G.L, id = L.ante, A = ANTES[id - 1], nxt = ANTES[id], t = L.tally, clean = L.ids.filter(h => !L.it[h].wrong).length, weak = L.ids.filter(h => L.it[h].weak);
  ST.end('clear', { points: 0 }); db.learn[id] = 1; L.ids.forEach(h => { db.dex[h] = true; }); if (id === 1) db.guided = true;      // 1판의 따라 풀기가 고르기 · 내기 · 버리기를 다 해 봤으니 실전의 길잡이는 다시 안 나온다
  save(); snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('good');
  ov('end', `<p class="over">${id}판 · ${esc(A.n)}</p><h2>따라 풀기 끝</h2>
<p class="lead">낸 횟수 ${t.turns} · 물음 ${t.ask} · 맞힘 ${t.right} · 틀림 ${t.wrong} · 한 번도 안 틀린 족보 ${clean} / ${L.ids.length}</p>
${weak.length ? `<p class="fine weak">아직 도움이 필요한 족보: ${weak.map(h => `<b class="tagR">${esc(ratioText(h))}</b>`).join(' ')} — 실전에서 다시 나옵니다.</p>` : ''}<p class="fine">이제 목표 점수 · 내기 넷 · 버리기 셋 · 장터가 있는 실전입니다. 실전은 족보마다 이름을 처음 한 번 보여 주고 그다음부터 묻습니다. 막히면 언제든 다시 따라 풀 수 있습니다.</p>
<h3>이 판의 핵심직관 카드</h3>${L.ids.map(h => insight(h)).join('')}
<div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="solo">혼자 풀기</button>${nxt ? `<button class="btn" data-act="ante" data-id="${nxt.id}" data-k="nextS">${nxt.id}판 · ${esc(nxt.n)} ▶</button>` : ''}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}

// ---------- 연습판 길잡이 ----------
function coach() {
  document.querySelectorAll('.coach').forEach(e => e.classList.remove('coach'));
  const B = G.run && G.run.B; if (!B || !G.guide) return;
  if (G.guide <= 2) {
    const three = B.hand.find(c => c.n === 3), one = B.hand.find(c => c.n === 1);
    const both = three && one && G.sel.length === 2 && G.sel.includes(three.u) && G.sel.includes(one.u);
    if (both) { G.guide = 2; document.querySelector('[data-act="play"]').classList.add('coach'); say('② 미리 보기에 <b>3 : 1 · 완전 우성</b>이 떴습니다. 처음 보는 족보라 이름이 보입니다. <b>내기</b>를 누르세요.', 'coachT'); }
    else { G.guide = 1; [three, one].forEach(c => { if (c && !G.sel.includes(c.u)) { const e = document.querySelector(`.card[data-u="${c.u}"]`); if (e) e.classList.add('coach'); } }); say('① 눈금 <b>3</b> 과 <b>1</b> 카드를 누르세요. 3 : 1 족보가 됩니다.' + (G.sel.length && !both ? ' 다른 카드는 다시 눌러 거둡니다.' : ''), 'coachT'); }
  } else if (G.guide === 3) {
    document.querySelector('[data-act="discard"]').classList.add('coach');
    say(`③ 같은 족보를 다시 내면 그때는 <b>이름을 부릅니다</b>(맞히면 배수 × ${RULE.bonus}). 안 맞는 카드는 골라서 <b>버리기</b> — 새 카드가 옵니다. 이제 혼자 해 보세요.`, 'coachT');
  }
}

// ---------- 심사 끝 ----------
function won() {
  const r = G.run, B = r.B, last = r.blind >= 2, pay = CORE.cashOut(r);
  snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('stamp'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 26, colors: ['#f2c04d', '#fff', '#7fd0a0'] });
  if (last) return clear(pay);
  keep();
  ov('won', `<p class="over">${BLINDS[r.blind - 1]} 통과</p><h2>${B.score} / ${B.goal}</h2><ul class="pay">${pay.lines.map(([a, b]) => `<li><span>${esc(a)}</span><b>+${b}</b></li>`).join('')}<li class="sum"><span>받은 돈</span><b>${pay.total}</b></li></ul><div class="row end"><button class="big" data-act="toShop" data-k="toShop">장터로</button></div>`);
}
function clear(pay) {
  const r = G.run, A = ANTES[r.ante - 1], st = CORE.stars(r), old = db.clear[r.ante];
  ST.end('clear', { points: st }); db.save = null;
  if (!old || st > old.stars) db.clear[r.ante] = { stars: st };
  const ids = CORE.opens(r.ante).filter(id => HANDS[id].ante === r.ante); ids.forEach(id => { db.dex[id] = true; });
  save(); snd('run', { notes: [5, 7, 9, 12, 14], g: .22 }); feel('good'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 44, colors: A.tone.concat('#fff') });
  const nxt = ANTES[r.ante], t = r.tally;
  ov('end', `<p class="over">${r.ante}판 · ${esc(A.n)}</p><h2>판을 깼습니다 <span class="st">${starsOf(st)}</span></h2>
<p class="lead">내기 ${t.hands}번 · 이름 맞힘 ${t.right} · 틀림 ${t.wrong}${t.peek ? ' · 이름 보기 씀' : ''}</p>
<ul class="starWhy"><li class="on">★ 깸</li><li class="${!t.wrong && !t.peek ? 'on' : ''}">★ 도움 없이(이름 틀림 0 · 이름 보기 0)</li><li class="${t.hands <= A.stars3 ? 'on' : ''}">★ 내기 ${A.stars3}번 안에</li></ul>
<h3>이 판의 핵심직관 카드</h3>${ids.map(id => insight(id, { hot: missed(id) })).join('')}
<div class="row end">${nxt ? `<button class="big" data-act="${OLD ? 'go' : 'ante'}" data-id="${nxt.id}" data-k="nexta">${nxt.id}판 · ${esc(nxt.n)}</button>` : ''}<button class="${nxt ? 'btn' : 'big'}" data-act="go" data-id="${r.ante}" data-k="again">다시 하기</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}
function lost() {
  const r = G.run, B = r.B, A = ANTES[r.ante - 1];
  ST.end('loss', { points: 0 }); db.save = null; save(); snd('gong', { g: .4 }); feel('lose');
  const bad = Object.keys(HANDS).filter(id => id !== 'none' && HANDS[id].ante <= r.ante && missed(id)).slice(0, 3);
  ov('lost', `<p class="over">${r.ante}판 · ${BLINDS[r.blind]}</p><h2>심사에서 떨어졌습니다</h2><p class="lead">${B.score} / ${B.goal} · 큰 족보(드문 비)일수록 칩과 배수가 큽니다. 버리기로 노리는 비의 눈금을 모아 보세요.</p>${bad.length ? `<h3>요즘 틀린 족보</h3>${bad.map(id => insight(id, { hot: true })).join('')}` : ''}
<div class="row end"><button class="big" data-act="go" data-id="${r.ante}" data-k="again">다시 하기</button>${OLD ? '' : `<button class="btn" data-act="learn" data-id="${r.ante}" data-k="learn">따라 풀기</button>`}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}

// ---------- 장터 ----------
function shop() {
  const r = G.run, S = r.shop, A = ANTES[r.ante - 1], goal = A.goal[r.blind], boss = r.blind === 2 ? BOSS[A.boss] : null;
  G.mode = 'shop'; G.sel = []; document.body.dataset.mode = 'shop'; $('main').hidden = true; $('shop').hidden = false; hud();
  const item = (it, i) => {
    const poor = r.money < it.cost, sold = it.sold, full = it.t === 'help' && r.helpers.length >= RULE.slots;
    let body = '';
    if (it.t === 'help') body = `<i class="pic">${ART.icon(it.k)}</i><b>${esc(HELPERS[it.k].n)}</b><em>${esc(HELPERS[it.k].text)}</em>`;
    else if (it.t === 'card') { const c = CORE.make(it.spec, 0); body = `<span class="card small k-${CORE.kindOf(c)}" style="--t:${ART.tone(c.n)}">${face(c)}</span><b>무리 카드</b><em>눈금 ${c.n}${c.g ? ' · ' + c.g : c.s ? ' · ' + c.s + (c.p ? ' 우성형' : ' 열성형') : ''}을 덱에 더함</em>`; }
    else { const h = HANDS[it.id], u = h.up; body = `<i class="pic study">${esc(ratioText(it.id))}</i><b>연구 · ${esc(ratioText(it.id))}</b><em>한 단계: 칩 +${u[0]} · 배수 +${u[1]}</em>`; }
    return `<li><button class="ware t-${it.t}${sold ? ' sold' : ''}${poor && !sold ? ' poor' : ''}" data-act="buy" data-i="${i}" data-k="w${i}" ${sold ? 'disabled' : ''}>${body}<span class="cost">${sold ? '산 것' : full ? '자리 없음' : '돈 ' + it.cost}</span></button></li>`;
  };
  $('shop').innerHTML = `<div class="shopIn"><header><h2>장터</h2><p class="lead">다음: <b>${BLINDS[r.blind]}</b> · 목표 <b>${goal}</b>${boss ? ` · <b>${esc(boss.n)}</b> — ${esc(boss.text)}` : ''}</p></header>
<div class="mine"><span class="lab">내 도우미 ${r.helpers.length} / ${RULE.slots}</span>${r.helpers.map(k => `<button class="hp" data-act="dropAsk" data-h="${k}" data-k="dr${k}">${ART.icon(k)}<span><b>${esc(HELPERS[k].n)}</b><em>${esc(HELPERS[k].text)}</em></span></button>`).join('') || '<span class="fine">아직 없습니다</span>'}</div>
<ul class="wares">${S.items.map(item).join('')}</ul>
<div class="row shopActs"><button class="btn" data-act="trim" data-k="trim">다듬기 · 돈 ${PRICE.trim}</button><button class="btn" data-act="reroll" data-k="reroll">다시 뽑기 · 돈 ${CORE.rerollCost(r)}</button><button class="btn" data-act="deck" data-k="sdeck">덱 보기 · ${r.deck.length}장</button><button class="big" data-act="leave" data-k="leave">${BLINDS[r.blind]} 시작</button></div></div>`;
  keep(); music(); PD.sync();
}
function buy(i) {
  const r = G.run, res = CORE.buy(r, i);
  if (!res.ok) { snd('clack', { g: .3 }); feel('deny'); toast(res.why === 'money' ? '돈이 모자랍니다' : res.why === 'full' ? '도우미 자리가 꽉 찼습니다 · 위에서 하나를 내보내세요' : '이미 산 것입니다', 'bad', 1600); return; }
  snd('coin', { g: .35 }); feel('coin'); const it = res.it; toast(it.t === 'help' ? `도우미 <b>${esc(HELPERS[it.k].n)}</b>` : it.t === 'card' ? '무리 카드를 덱에 더했습니다' : `<b>${esc(ratioText(it.id))}</b> 연구 ${CORE.level(r, it.id)}단계`, 'good', 1500);
  shop();
}

// ---------- 조작 ----------
const ACT = {
  ante: b => intro(+b.dataset.id), go: b => { const id = +b.dataset.id; if (db.how) return start(id); db.how = true; save(); how(() => start(id)); },      // 처음에는 놀이법부터
  learn: b => { const id = +b.dataset.id; if (db.how) return start(id, true); db.how = true; save(); how(() => start(id, true)); },
  resume, close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), dex: () => dex(), deck: () => deckView(false),
  card: b => toggle(+b.dataset.u), play: playSel, discard: discardSel, sort: () => { G.sort = G.sort === 'n' ? 'k' : 'n'; hand(); PD.sync(); },
  ans: b => answer(+b.dataset.i), callGo: () => finishCall('bad'),
  peek: () => { G.peek = !G.peek; if (G.peek && G.run) { G.run.tally.peek++; ST.hint('이름 보기'); } table(); preview(); PD.sync(); },
  helpInfo: b => { const h = HELPERS[b.dataset.h]; toast(`<b>${esc(h.n)}</b> · ${esc(h.text)}`, 'info', 2200); },
  toShop: () => { $('ov').hidden = true; G.ovId = ''; shop(); },
  buy: b => buy(+b.dataset.i), leave: () => { CORE.leave(G.run); snd('drum', { g: .4 }); toPlay(); },
  reroll: () => { const res = CORE.reroll(G.run); if (!res.ok) { snd('clack', { g: .3 }); feel('deny'); toast('돈이 모자랍니다', 'bad', 1400); return; } snd('paper', { g: .3 }); shop(); },
  trim: () => { if (G.run.money < PRICE.trim) { snd('clack'); feel('deny'); toast('돈이 모자랍니다', 'bad', 1400); return; } deckView(true); },
  trimPick: b => { const res = CORE.trim(G.run, +b.dataset.u); if (!res.ok) { toast(res.why === 'small' ? '덱이 너무 작습니다' : '돈이 모자랍니다', 'bad', 1400); return; } snd('snap', { g: .3 }); feel('snap'); $('ov').hidden = true; G.ovId = ''; shop(); toast('한 장을 뺐습니다', 'good', 1300); },
  dropAsk: b => { const k = b.dataset.h; ov('drop', `<h2>도우미 내보내기</h2><p class="lead"><b>${esc(HELPERS[k].n)}</b> — ${esc(HELPERS[k].text)}</p><p class="fine">자리를 비워 다른 도우미를 살 수 있습니다. 돈은 돌려받지 않습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">그대로 두기</button><button class="btn" data-act="dropOk" data-h="${k}" data-k="dropOk">내보내기</button></div>`); },
  dropOk: b => { CORE.drop(G.run, b.dataset.h); $('ov').hidden = true; G.ovId = ''; shop(); },
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!G.run || G.run.over || (G.L && G.L.over)) { ST.end('quit'); return title(); } ov('quit', (G.L ? '<h2>따라 풀기를 그만둘까요?</h2><p class="lead">따라 풀기는 이어 하지 않습니다. 다음에는 처음부터 다시 합니다.</p>' : '<h2>판을 그만둘까요?</h2><p class="lead">여기까지 한 것은 저장되어, 첫 화면에서 이 판을 누르면 이어 할 수 있습니다.</p>') + '<div class="row end"><button class="big" data-act="close" data-k="close">계속 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; if (G.call) { $('call').hidden = true; G.call = null; } title(); },
};
// 내기 직전에 손패의 가장 좋은 족보를 적어 둔다(족보 없이 냈을 때 귀띔)
const before = () => { if (G.run && G.run.B && G.run.B.state === 'play') hadBest = CORE.best(G.run); };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['card', 'ans', 'buy', 'play'].includes(b.dataset.act)) { snd('wood', { g: .2 }); feel('tap'); } if (b.dataset.act === 'play') before(); const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : G.call ? $('call') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.call) { /* 부르기는 답해야 넘어간다 */ } else if (G.sel.length) { e.preventDefault(); unsel(); } else if (G.run) { e.preventDefault(); ACT.quit(); } return; }
  if (!$('ov').hidden) return;
  if (G.call) { if (/^[1-3]$/.test(k) && !G.call.done) answer(+k - 1); else if (k === 'Enter' && G.call.done && document.querySelector('[data-act="callGo"]')) { e.preventDefault(); finishCall('bad'); } return; }
  if (G.mode !== 'play') return;
  if (/^[1-9]$/.test(k)) { const u = (G.order || [])[+k - 1]; if (u) toggle(u); }
  else if (k === 'Enter' && document.activeElement && document.activeElement.closest && document.activeElement.closest('button') && document.activeElement.dataset.act !== 'play') { /* 짚은 단추가 받는다 */ }
  else if (k === 'Enter') { e.preventDefault(); before(); playSel(); }
  else if ((k === 'd' || k === 'D' || k === 'ㅇ') && !e.repeat) discardSel();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl,
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : G.call ? 'c' + (G.call.done ? 1 : 0) : G.mode === 'shop' ? 's' + G.run.blind : G.L ? 'pL' + G.L.turn + '_' + (G.run.B ? G.run.B.discards : 0) : 'p' + G.run.blind + '_' + (G.run.B ? G.run.B.hands + G.run.B.discards : 0),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('ante')) || ls[0] : ctx[0] === 'c' ? ls.find(e => e.classList.contains('big')) || ls.find(e => e.classList.contains('opt')) || ls[0] : ctx[0] === 's' ? ls.find(e => e.classList.contains('ware') && !e.disabled) || ls.find(e => e.dataset.act === 'leave') || ls[0] : ls.find(e => e.classList.contains('card')) || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#side') ? 'side' : e.closest('#helpers') ? 'help' : e.closest('#hand') ? 'hand' : e.closest('#acts') ? 'acts' : e.closest('.mine') ? 'mine' : e.closest('.wares') ? 'wares' : e.closest('.shopActs') ? 'sacts' : e.closest('.foot') ? 'foot' : '',
  wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (fixed() ? PD.wait : ovClose) : G.call ? (G.call.wrong ? () => finishCall('bad') : PD.wait) : G.sel.length ? unsel : G.busy ? PD.wait : null,
  on: { x: () => { if (G.mode === 'play' && $('ov').hidden && !G.call) { before(); playSel(); } }, y: () => { if (G.mode === 'play' && $('ov').hidden && !G.call) discardSel(); }, plus: () => { if ($('ov').hidden && !G.call) dex(); }, minus: () => { if ($('ov').hidden && !G.call) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) start(+Q.get('go') || 1, !OLD && Q.has('learn'));
}
window.JB = { G, db: () => db, start, title, toggle, play: () => { before(); return playSel(); }, discard: discardSel, answer, shop, test: { how, dex, deckView, won, lost, clear, intro, render, learnEnd, lturn }, CORE, DATA, OLD };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
