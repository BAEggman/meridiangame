/* 활동전위 박자 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART).
   ?fast=1 이면 시계가 스스로 가지 않는다: 검사가 SH.adv(ms) · SH.toNote() 로 흘린다(늘 같은 결과). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/GABA_A/g, 'GABA<sub>A</sub>').replace(/E_([A-Za-z]+)/g, 'E<sub>$1</sub>').replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>').replace(/⁻/g, '<sup>−</sup>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { STAGES, CARDS, TIME } = DATA, KEY = 'bakja.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, slow: false, how: false, clear: {}, cards: {}, miss: {}, learn: {} };
const G = { mode: 'title', S: null, st: null, ovId: '', ovDone: null, last: 0, beat: null, dirT: {}, pdown: null, eLine: null, peek: false, flash: {}, dw: 1000, link: 0, learn: null };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);
const OLD = Q.get('lv') === '2';      // 예전 흐름(판 소개 → 시작 · 따라 풀기 없음). 검사(test/ui.cjs)가 쓴다
// 따라 풀기: 첫 바퀴는 표마다 멈춰 기다리고(정확히 먼저), 둘째 바퀴는 느린 박에서 시작해 한 번에 맞힐 때마다 제 빠르기로 다가간다(빠르게는 나중)
const RATE = { lo: .6, min: .5, down: .1 };
const guideOn = (S, n) => n.guide && !S.o.noGuide && !S.guided[n.i];      // 연습판의 기다려 주는 표인가
const GRADE = { perfect: ['딱!', 'good'], good: ['좋아요', 'good'], ok: ['괜찮아요', 'ok'], guide: ['좋아요', 'good'] };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const stageOf = id => STAGES.find(s => s.id === id);
const opened = st => st.id === 1 || !!db.clear[st.id - 1] || !!db.clear[st.id] || (!OLD && (!!db.learn[st.id - 1] || !!db.learn[st.id])) || Q.has('all');      // 앞 판을 풀면(따라 풀기만 끝내도) 다음 판이 열린다
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelector('[data-act="sound"]').textContent = db.sound ? '소리 켬' : '소리 끔';
  document.querySelector('[data-act="music"]').textContent = db.music ? '박 소리 켬' : '박 소리 끔';
  document.querySelector('[data-act="slow"]').textContent = db.slow ? '박자 느리게' : '박자 보통';
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 판에서는 Y · X · A(또는 ← ↑ →)가 세 단추 · B 멈춤 · − 도감` : ''; }
function title() {
  G.mode = 'title'; G.S = null; G.st = null; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  const firstOpen = STAGES.find(s => opened(s) && !db.clear[s.id]);
  $('stages').innerHTML = STAGES.map(st => { const on = opened(st), c = db.clear[st.id]; return `<li><button class="stage${firstOpen === st ? ' next' : ''}" data-act="stage" data-id="${st.id}" data-k="st${st.id}" ${on ? '' : 'disabled'} style="--a:${st.tone[0]};--b:${st.tone[1]}"><span class="no">${st.id}</span><b>${chem(st.n)}${st.extra ? '<span class="opt">선택</span>' : ''}</b><em>${on ? chem(st.lead) : '앞 판을 풀면 열립니다'}</em><span class="rec">${c ? starTxt(c.stars) : !OLD && db.learn[st.id] ? '<i class="lrn">따라 풂</i>' : ''}</span></button></li>`; }).join('');
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; G.last = performance.now(); if (f) f(); PD.sync(); }
const fixed = () => ['end'].includes(G.ovId);
const lanePre = st => { const ls = st.lanes || [['다음에 올 것', '셋 가운데 하나']]; return `<div class="pre">${ls.map((l, i) => `<span><kbd>${['Y', 'X', 'A'][i] || ''}</kbd>${chem(l[0])}</span>`).join('')}</div>`; };
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>그래프가 오른쪽에서 흘러옵니다.</b> 동그라미(표)가 흰 세로줄에 닿는 박에 맞춰 아래 세 단추 가운데 하나를 누릅니다.</li>
<li><b>단추:</b> 화면을 누르거나, 자판 ← ↑ → (또는 1 2 3), 컨트롤러 Y · X · A(또는 방향 ← ↑ →).</li>
<li><b>판정은 넓습니다.</b> 표보다 0.55초 일찍부터 0.75초 늦게까지 받습니다. 놓치거나 틀리면 그 자리 조금 앞으로 되감아 다시 합니다.</li>
<li><b>틀리면</b> 왜 틀렸는지 한 줄이 나오고, 틀린 단추가 만든 그래프가 잠깐 그려집니다. 같은 표에서 두 번 막히면 바른 단추가 빛납니다(귀띔).</li>
<li><b>별 셋:</b> 다시 한 것이 한 번 이하 · 귀띔 없이 · 제때 끝내기. 판을 풀면 <b>핵심직관 카드</b>가 도감에 모입니다.</li>
<li>Esc · 컨트롤러 B 는 멈춤입니다. 「박자 느리게」를 켜면 모든 판이 느려집니다.</li>${OLD ? '' : '<li><b>처음이면 「따라 풀기」부터.</b> 첫 바퀴는 표마다 멈춰서 기다리고, 둘째 바퀴는 느린 박에서 시작해 맞힐수록 제 빠르기로 돌아옵니다. 별은 없습니다.</li>'}</ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
// 판 앞 창: 그 판의 핵심직관 카드를 먼저 보이고, 따라 풀기 · 혼자 풀기를 고른다(?lv=2 는 예전 소개 창)
function intro(id) {
  const st = stageOf(id), c = db.clear[id], did = db.learn[id] || c, sec = Math.round(CORE.chart(id, { slow: db.slow }).end / 1000 + 4);
  if (!OLD) return ov('intro', `<p class="over">${id}판${st.extra ? ' · 선택' : ''} · ${chem(st.n)}</p><h2>먼저 보는 카드</h2><p class="lead">${chem(st.intro)}</p>${st.cards.map(k => cardHTML(k)).join('')}
<p class="fine wd">${chem(st.words)}</p>${lanePre(st)}
<ul class="ways"><li><b>따라 풀기</b>첫 바퀴는 표마다 멈춰서 기다리고, 처음 나온 것은 카드의 그 줄을 곁에 보여 줍니다. 둘째 바퀴는 느린 박에서 시작해 맞힐수록 제 빠르기로 돌아옵니다. 별은 없습니다.</li><li><b>혼자 풀기</b>제 빠르기로 풉니다. 별 셋 · 표 ${st.steps.length}개 · 약 ${sec}초${c ? ' · 지난 기록 ' + starTxt(c.stars) : ''}</li></ul>
<div class="row end"><button class="${did ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">따라 풀기</button><button class="${did ? 'big' : 'btn'}" data-act="go" data-id="${id}" data-k="go">혼자 풀기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.mode === 'end' ? title : null);      // 끝난 판 위에서 열었으면 닫을 때 첫 화면으로
  ov('intro', `<p class="over">${id}판${st.extra ? ' · 선택' : ''}</p><h2>${chem(st.n)}</h2><p class="lead">${chem(st.intro)}</p><p class="fine">${chem(st.words)}</p>${lanePre(st)}
<p class="fine">표 ${st.steps.length}개 · 약 ${Math.round(CORE.chart(id, { slow: db.slow }).end / 1000 + 4)}초${c ? ' · 지난 기록 ' + starTxt(c.stars) : ''}</p>
<div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">시작</button>${c ? `<button class="btn" data-act="cardOf" data-id="${id}" data-k="seecard">핵심직관 보기</button>` : ''}<button class="btn" data-act="close" data-k="close">닫기</button></div>`);
}
// 핵심직관 카드 한 장
function cardHTML(k, lock) {
  const c = CARDS[k], st = STAGES.find(s => s.cards.includes(k));
  if (lock) return `<section class="card lock"><div class="tt"><p class="over">${st.id}판</p><h3>${chem(c.n)}</h3></div><p class="cut">? — ${st.id}판을 풀면 열립니다</p></section>`;
  return `<section class="card" data-card="${k}"><div class="tt"><p class="over">${st.id}판 · 핵심직관</p><h3>${chem(c.n)}</h3></div><p class="cut">${chem(c.cut)}</p>${ART.pic(c.pic)}
<table><thead><tr>${c.head.map(h => `<th>${chem(h)}</th>`).join('')}</tr></thead><tbody>${c.rows.map(r => `<tr>${r.map(x => `<td>${chem(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${c.note ? `<p class="nt">${chem(c.note)}</p>` : ''}</section>`;
}
function book(only) {
  if (G.mode === 'play' && !G.peek) { G.peek = true; ST.hint('도감'); if (G.S) G.S.helped.book = true; }
  const ks = only ? stageOf(only).cards : Object.keys(CARDS), have = ks.filter(k => db.cards[k]).length;
  const miss = Object.entries(db.miss).filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1]).slice(0, 6);
  ov('book', `<h2>핵심직관 도감</h2><p class="lead">${only ? '' : `모은 카드 ${have} / ${ks.length}`}${G.mode === 'play' && !G.learn ? ' · 판 중에 펴면 「도움 없음」 별은 빠집니다' : ''}</p>${ks.map(k => cardHTML(k, !db.cards[k] && !(G.learn && G.mode === 'play' && G.st.cards.includes(k)))).join('')}
${miss.length && !only ? `<h3>자주 틀린 것</h3><ul class="miss">${miss.map(([k]) => { const [s, n] = k.split(':'), stp = stageOf(+s).steps.find(x => x.k === n); return stp ? `<li>${+s}판 · ${chem(stp.q)}</li>` : ''; }).join('')}</ul>` : ''}
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
function pause() {
  if (G.mode !== 'play' || !$('ov').hidden) return;
  snd('slide', { g: .2 });
  ov('pause', `<h2>멈춤</h2><p class="lead">${chem(G.st.n)} · 표 ${G.S.i} / ${G.S.C.notes.length}</p>
<div class="row end"><button class="big" data-act="close" data-k="resume">이어 하기</button><button class="btn" data-act="${G.learn ? 'learn' : 'go'}" data-id="${G.st.id}" data-k="again">처음부터</button><button class="btn" data-act="leave" data-k="leave">판 고르기</button></div>`);
}

// ---------- 한 판 ----------
// learn = 따라 풀기(lap 1 첫 바퀴: 표마다 멈춤 · lap 2 둘째 바퀴: 느린 박에서 점점 빠르게). 혼자 풀기의 규칙 · 별은 그대로다
function start(id, learn, lap) {
  lap = learn ? (lap === 2 ? 2 : 1) : 0;
  const st = stageOf(id), keep = lap === 2 && !!G.learn && G.st === st && ST.open();      // 둘째 바퀴는 첫 바퀴의 기록에 이어 적는다
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (!keep && ST.open()) ST.end('quit');
  const known = !OLD && !!(db.learn[id] || db.clear[id]);      // 따라 풀었거나 푼 판의 혼자 풀기에서는 연습판의 기다림(바른 단추 화살표)을 끈다
  G.st = st; G.S = CORE.start(id, { slow: db.slow, waitAll: lap === 1, noGuide: lap === 2 || (!lap && known) }); G.mode = 'play'; G.peek = false; G.eLine = null; G.beat = null; G.flash = {};
  G.learn = lap ? { lap, rate: lap === 2 ? RATE.lo : 1, up: (1 - RATE.lo) / Math.max(2, st.steps.length - 2), seen: {}, lit: -1, first: 0 } : null;
  $('scrTitle').hidden = true; $('scrGame').hidden = false; document.body.dataset.mode = 'play';
  $('scrGame').style.setProperty('--a', st.tone[0]);
  $('where').innerHTML = `<b>${id}판</b>${lap ? '따라 풀기' : chem(st.n)}`;
  G.link = 0; diag();
  $('said').innerHTML = ''; $('ask').innerHTML = '';
  if (!keep) ST.begin('bakja', { mode: lap ? '따라 풀기' : db.slow ? '느리게' : '판', name: st.n, n: id });
  G.last = performance.now(); fitGraph(); lanes(); draw(); PD.sync();
  say('info', lap === 1 ? '<b>첫 바퀴</b>표가 흰 줄에 닿으면 멈춰서 기다립니다. 천천히 고르세요.' : lap === 2 ? '<b>둘째 바퀴</b>이번에는 멈추지 않습니다. 느린 박에서 시작해 맞힐수록 빨라집니다.' : id === 1 && !G.S.o.noGuide && !db.clear[1] ? '동그라미가 흰 세로줄에 닿을 때 누릅니다. 처음 세 번은 기다려 줍니다.' : '박에 맞춰 누르세요.');
}
// 따라 풀기 첫 바퀴의 귀띔: 처음 나온 줄은 카드의 그 줄을 곁에 보이고, 다시 나온 줄은 떠올려 보게 한 뒤 틀리면 보인다
function clueHTML(n) {
  const L = G.learn, m = (DATA.CLUE[G.st.id] || {})[n.k], strip = !m && $('diag').offsetParent !== null, rk = m ? m.join(':') : strip ? 'strip' : n.k;      // 차례 띠가 안 보이는 낮은 화면에서는 차례를 글로 적는다
  if (!(rk in L.seen)) L.seen[rk] = n.i;
  const open = L.seen[rk] === n.i || L.lit === n.i;
  if (!m) return !open || !n.s.link ? '' : strip ? '<span class="g clue"><b>귀띔</b><i>위의 차례 띠에서 금빛 점선 칸이 다음에 올 것입니다</i></span>' : `<span class="g clue"><b>차례</b><i>${chem(DATA.CHAIN[n.s.link - 1])} → ${chem(DATA.CHAIN[n.s.link])}</i></span>`;
  if (!open) return '<span class="g clue shut">앞에서 본 줄입니다. 떠올려 고르세요(틀리면 그 줄을 다시 보여 줍니다)</span>';
  const c = CARDS[m[0]], cells = m[1] === 'note' ? [c.note] : c.rows[m[1]];
  return `<span class="g clue"><b>카드</b>${cells.map(x => `<i>${chem(x)}</i>`).join('')}</span>`;
}
// 그래프 귀퉁이의 글: 몇째 바퀴인지 · 지금 빠르기
function tempo() {
  const L = G.learn, el = $('tempo'); el.hidden = !L; if (!L) return;
  el.innerHTML = L.lap === 1 ? `<b>첫 바퀴</b>${G.S.phase === 'wait' ? '기다리는 중 · 천천히 고르세요' : '표마다 멈춥니다'}` : `<b>둘째 바퀴</b>빠르기 ${Math.round(L.rate * 100)}%`;
}
// 위의 띠 그림: 좁은 화면(띠 폭이 설계 700px 아래)이면 좁은 꼴(폭 420)로 그려 글자가 작아지지 않게 한다
const diagW = () => { const r = $('diag').getBoundingClientRect(), u = JU.unit() || 1; return r.width && r.width / u < 700 ? 420 : 1000; };
function diag() {
  const st = G.st; if (!st) return; G.dw = diagW();
  $('diag').innerHTML = st.diag === 'mem' ? ART.mem(st.id === 5 ? ['na', 'k', 'cl'] : ['na', 'k', 'pump'], G.dw) : st.diag === 'nmj' ? ART.nmj(G.dw) : ART.chain(DATA.CHAIN, G.link, G.dw);
}
// SVG 는 상자가 창 배율(--u)만큼 이미 커지므로, 그 안의 글자 · 선은 --gu(= 1 ÷ 배율)를 곱해 두 번 커지지 않게 한다(style.css)
const setGu = () => document.documentElement.style.setProperty('--gu', String(+(1 / (JU.unit() || 1)).toFixed(4)));
const cur = () => G.S && CORE.cur(G.S);
const laneEl = k => document.querySelector(`.lane[data-lane="${k}"]`);
// 세 단추의 이름: 지금 표가 바꾸면 그것, 아니면 판의 것
function lanes() {
  const n = cur() || G.S.C.notes[G.S.C.notes.length - 1], ls = n.lanes, S = G.S, L = G.learn, wait = S.phase === 'wait' || (guideOn(S, n) && S.phase === 'play');
  const show = wait && cur() === n && (!L || L.lap !== 1 || n.guide || L.lit === n.i);      // 따라 풀기의 첫 바퀴는 기다리기만 하고, 틀린 뒤에야 바른 단추를 밝힌다(연습판의 처음 세 표는 본디 밝힌다)
  [0, 1, 2].forEach(k => { const el = laneEl(k), l = ls[k] || ['', '']; el.querySelector('b').innerHTML = chem(l[0]); el.querySelector('em').innerHTML = chem(l[1] || ''); el.classList.toggle('long', l[0].length > 9);
    el.classList.toggle('hint', S.hint === k); el.classList.toggle('guide', show && n.ok === k); });
  $('lanes').classList.toggle('wait', !!L && S.phase === 'wait'); tempo();
  const q = cur();
  $('ask').innerHTML = q ? `<span>${chem(q.s.q)}</span>${guideOn(S, q) && q.s.guide ? `<span class="g">${chem(q.s.guide)}</span>` : L && L.lap === 1 ? clueHTML(q) : ''}` : '';
  $('prog').innerHTML = `<b>표</b>${S.i} / ${S.C.notes.length}`;
  const g = S.res.reduce((a, r) => { a[r.grade] = (a[r.grade] || 0) + 1; return a; }, {});
  $('score').innerHTML = `딱 ${g.perfect || 0} · 좋아요 ${(g.good || 0) + (g.guide || 0)} · 다시 ${S.tries}`;
}
function say(cls, html) { $('said').innerHTML = `<p class="${cls}">${html}</p>`; JU.enter($('said').firstChild, { y: 6 }); }
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 1600); }
function pop(text, cls) { if (JU.fast) return; const el = document.createElement('div'), r = $('scope').getBoundingClientRect(); el.className = 'pop ' + cls; el.textContent = text; el.style.left = (PX() / ART.S.W * r.width) + 'px'; el.style.top = (r.height * .3) + 'px'; $('pop').appendChild(el); setTimeout(() => el.remove(), 850); }

// 그래프 상자의 꼴에 맞춰 SVG 크기를 정한다(창 배율 JU.unit() 로 나눠, 큰 창에서는 글자도 함께 커진다)
function fitGraph() {
  if (!G.st) return; const r = $('scope').getBoundingClientRect(), u = JU.unit() || 1;
  const w = r.width ? Math.max(400, Math.min(1100, r.width / u)) : 1000, h = r.width ? Math.max(170, Math.min(700, w * r.height / r.width)) : 300;      // 휴대폰(폭 400 안팎)에서도 SVG 를 줄이지 않아 글자가 그대로 보인다
  ART.size(w, h); $('graph').setAttribute('viewBox', `0 0 ${ART.S.W} ${ART.S.GH}`); $('gAxis').innerHTML = ART.axis(G.st.kind);
  const hd = $('gHead'); hd.setAttribute('x1', PX()); hd.setAttribute('x2', PX()); hd.setAttribute('y2', ART.S.GH - 8);
}
// 그래프 그리기: 지금(흰 줄)까지의 선 · 다가오는 표 · 이름 · 흐린 정상 선
const PX = () => Math.round(ART.S.W * .34), PPB = () => ART.S.W >= 700 ? 105 : Math.round(105 * Math.max(.7, ART.S.W / 700));      // 지금 줄의 자리 · 한 박의 폭(SVG 단위 · 좁은 화면에서는 줄여 앞으로 올 표가 3박 넘게 보이게)
function draw() {
  const S = G.S; if (!S) return;
  const C = S.C, t = S.t, ppm = PPB() / C.bm, ax = ART.AX[G.st.kind], Y = v => ART.Y(ax, v).toFixed(1), px = PX(), X = tt => (px + (tt - t) * ppm).toFixed(1);
  const t0 = Math.max(C.start, t - (px - ART.PAD.l - 4) / ppm), step = C.bm / 18, pts = [];
  for (let u = t0; u < t; u += step) pts.push(X(u) + ',' + Y(CORE.vAt(S, u)));
  pts.push(X(t) + ',' + Y(CORE.vAt(S, t)));
  $('gTrace').setAttribute('points', pts.join(' ')); $('gGlow').setAttribute('points', pts.join(' '));
  $('scope').classList.toggle('fail', S.phase === 'fail' && S.fail && S.fail.kind === 'wrong');
  // 연습판의 따라 할 길: 기다려 주는 표까지 흐린 노란 선
  const n = cur(), fut = [];
  if (n && guideOn(S, n) && S.phase !== 'fail') { for (let u = t; u <= n.tn + C.bm * 1.6; u += step) fut.push(X(u) + ',' + Y(CORE.at(C.tl, u, C.st.v0))); }
  $('gFut').setAttribute('points', fut.join(' '));
  // 흐린 정상 선(독 · 증상 판): 지금 줄까지만
  $('gGhost').innerHTML = C.ghosts.map(g => { if (!g.length || g[0].t0 > t || g[g.length - 1].t1 < t0) return ''; const a = Math.max(g[0].t0, t0), b = Math.min(g[g.length - 1].t1, t), ps = []; for (let u = a; u <= b; u += step) ps.push(X(u) + ',' + Y(CORE.at(g, u, C.st.v0))); return ps.length > 1 ? `<polyline class="gh" points="${ps.join(' ')}"/>` : ''; }).join('');
  // 이름표(탈분극 · 재분극 …) · 자극 ⚡ · 평형전위 줄
  const upto = n ? Math.min(t, n.tn) : t;
  let lab = C.labels.filter(L => L.t0 < upto && L.t1 > t0).map(L => { if (L.text === '자극') return L.t0 < t0 ? '' : `<text class="zap" x="${X(L.t0)}" y="${ART.S.GH - 6}" text-anchor="middle">⚡</text>`; if (L.t1 > upto || (L.t0 + L.t1) / 2 < t0 + 300) return ''; const m = (L.t0 + L.t1) / 2, v = (L.v0 + L.v1) / 2, above = L.v1 >= L.v0 || v < ax.lo + (ax.hi - ax.lo) * .25; return `<text class="lab" x="${X(m)}" y="${(+Y(v) + (above ? -12 : 22)).toFixed(1)}" text-anchor="middle">${ART.sx(L.text)}</text>`; }).join('');
  if (G.eLine) lab += `<line class="eline" x1="${ART.PAD.l}" x2="${ART.S.W - 8}" y1="${Y(G.eLine.v)}" y2="${Y(G.eLine.v)}"/><text class="etext" x="${ART.S.W - 14}" y="${+Y(G.eLine.v) - 8}" text-anchor="end">${ART.sx(G.eLine.text)}</text>`;
  $('gLab').innerHTML = lab;
  // 표
  const far = t + (ART.S.W - px) / ppm + 200;
  $('gNotes').innerHTML = C.notes.filter(m => m.tn > t0 + 120 && m.tn < far).map(m => {
    const cls = m.i < S.i ? 'done' : m.i === S.i ? (S.phase === 'fail' ? 'bad' : 'cur') : 'next', x = X(m.tn), y = +Y(m.vn), ty = y < 50 ? y + 36 : y - 24;
    const ring = cls === 'cur' && m.tn > t ? Math.min(2.2, (m.tn - t) / C.bm) * 18 + 16 : 0;
    return `<g class="note ${cls}">${cls === 'cur' ? `<line class="vl" x1="${x}" x2="${x}" y1="10" y2="${ART.S.GH - 10}"/>` : ''}${ring ? `<circle class="ring" cx="${x}" cy="${y}" r="${ring.toFixed(1)}"/>` : ''}<circle class="dot" cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${ty}" text-anchor="middle">${m.i < S.i ? '✓ ' : ''}${ART.sx(m.s.tag)}</text></g>`;
  }).join('');
}

// 규칙이 알려 준 일 → 소리 · 떨림 · 글 · 기록
function flush() {
  const S = G.S, L = G.learn; if (!S) return;
  for (const e of CORE.take(S)) {
    const n = S.C.notes[e.i], stp = n && n.s, key = stp ? `${G.st.id}:${stp.k}` : '', name = stp ? [['bj:' + key, `${G.st.id}판 · ${stp.q} → ${(n.lanes[n.ok] || [''])[0]}`]] : [];
    if (e.t === 'hit') {
      const [word, cls] = GRADE[e.grade], el = laneEl(e.lane);
      snd('pluck', { f: JU.note([9, 6, 3][e.lane] + (e.grade === 'perfect' ? 2 : 0)), g: .3 }); snd('clack', { g: .25 }); if (e.grade === 'perfect') snd('chime', { g: .12, at: .04 });
      feel(e.grade === 'perfect' ? 'hit2' : 'hit', { on: el }); pop(word, cls); flashLane(e.lane, 'ok');
      say('good', `<b>✓ ${word}</b>${chem(stp.say)}`);
      ST.ask({ right: name, hint: e.help || G.peek || !!(L && L.lap === 1), q: stp.q, a: (n.lanes[n.ok] || [''])[0] });      // 첫 바퀴(멈춰서 · 카드의 줄을 보고)의 답은 「도움」으로 적힌다
      if (L) { L.lit = -1; if (L.lap === 2 && !e.fails) { L.first++; L.rate = Math.min(1, L.rate + L.up); } }      // 둘째 바퀴: 한 번에 맞히면 빨라진다
      if (db.miss[key] && !e.fails) { db.miss[key] = Math.round((db.miss[key] - .34) * 100) / 100; if (db.miss[key] < .1) delete db.miss[key]; save(); }
      after(n);
    } else if (e.t === 'wrong' || e.t === 'miss') {
      const el = e.lane >= 0 ? laneEl(e.lane) : null;
      if (e.t === 'wrong') { snd('thud', { g: .5 }); feel('wrong', { on: el }); if (el) JU.shake(el, { n: 5, d: 7 }); flashLane(e.lane, 'no'); pop('✗', 'bad');
        say('bad', `<b>✗</b>${chem(e.why || '여기에는 맞지 않습니다.')}${e.guide ? '' : ' <em>— 조금 앞에서 다시</em>'}`);
        ST.ask({ wrong: name, q: stp.q, a: (n.lanes[e.lane] || [''])[0] }); db.miss[key] = Math.min(6, (db.miss[key] || 0) + 1); save();
        if (G.st.diag === 'mem') oops(e.lane);
      } else { snd('thud', { g: .25 }); feel('deny'); pop('놓침', 'bad'); say('info', '<b>놓쳤습니다</b>조금 앞으로 되감아 다시 갑니다 — 표가 흰 줄에 닿을 때 누르세요'); }
      if (L) { if (L.lap === 1) L.lit = e.i; else L.rate = Math.max(RATE.min, L.rate - RATE.down); }      // 첫 바퀴: 틀리면 카드의 줄과 바른 단추를 보인다 · 둘째 바퀴: 틀리거나 놓치면 느려진다
    } else if (e.t === 'hint') { ST.hint('귀띔'); toast('귀띔: 빛나는 단추가 바른 답입니다', 'info', 2200); }
    else if (e.t === 'retry') { snd('whoosh', { g: .15, up: true }); G.beat = null; }
    else if (e.t === 'wait') { snd('tick', { g: .15, f: JU.note(10) }); }
    else if (e.t === 'done') finish();
  }
  lanes();
}
function flashLane(k, cls) { const el = laneEl(k); if (!el) return; el.classList.remove('ok', 'no'); el.classList.add(cls); clearTimeout(G.flash[k]); G.flash[k] = setTimeout(() => el.classList.remove(cls), JU.fast ? 0 : 380); }
// 맞힌 뒤: 막 띠의 이온이 지나가고 · 막힌 곳 표시 · 차례 띠가 켜지고 · 평형전위 줄
function after(n) {
  const s = n.s, st = G.st;
  if (st.diag === 'mem') {
    document.querySelectorAll('#diag .ch').forEach(g => g.classList.remove('block', 'lit', 'oops'));
    if (st.id === 2) { const ch = ['na', 'k', 'pump'][s.ok], g = document.querySelector(`#diag .c-${ch}`); if (g) g.classList.add('block'); }
    if (s.ion) { const [ion, dir] = s.ion, g = document.querySelector(`#diag .c-${ion}`); if (g) { g.classList.add(dir === 'stop' ? 'block' : 'lit'); g.querySelector('.flow').innerHTML = ART.flow(ion, dir); } }
  } else if (st.diag === 'nmj') {
    document.querySelectorAll('#diag .step').forEach(g => { g.classList.remove('block'); g.querySelector('.who').textContent = ''; });
    if (s.mark !== undefined) { const g = document.querySelector(`#diag .step[data-step="${s.mark}"]`); if (g) { g.classList.add('block'); g.querySelector('.who').textContent = '✕ ' + (G.dw < 700 ? s.who.replace(/\(.*\)/, '') : s.who); } }      // 좁은 띠에서는 괄호 풀이를 뺀다
  } else if (st.diag === 'chain' && s.link) { G.link = s.link; diag(); }
  if (s.line !== undefined) G.eLine = { v: s.line, text: `${s.calc.z < 0 ? 'E_Cl' : 'E_Ca'} = ${s.line > 0 ? '+' : '−'}${Math.abs(s.line)} mV` }; else if (st.id === 5) G.eLine = null;
}
function oops(k) { const ch = (G.st.id === 1 ? ['na', 'k', ''] : G.st.id === 2 ? ['na', 'k', 'pump'] : [])[k], g = ch && document.querySelector(`#diag .c-${ch}`); if (!g) return; g.classList.add('oops'); setTimeout(() => g.classList.remove('oops'), JU.fast ? 0 : 600); }

// 첫 바퀴 끝: 이 창을 닫으면(단추 · B · Esc) 둘째 바퀴가 시작된다
function lapEnd() {
  const st = G.st; snd('chime', { g: .2 }); feel('hit2');
  ov('lap', `<p class="over">${st.id}판 · 따라 풀기</p><h2>첫 바퀴 끝</h2><p class="lead">이제 같은 표를 박자에 맞춰 한 번 더 갑니다.</p>
<ul class="ways"><li><b>둘째 바퀴</b>멈추지 않고, 카드의 줄도 없습니다. 느린 박(빠르기 ${Math.round(RATE.lo * 100)}%)에서 시작해 한 번에 맞힐 때마다 빨라지고, 틀리거나 놓치면 조금 느려집니다.</li></ul>
<div class="row end"><button class="big" data-act="close" data-k="lap2">둘째 바퀴 시작</button><button class="btn" data-act="leave" data-k="leave">판 고르기</button></div>`, () => start(st.id, true, 2));
}
// 따라 풀기 끝: 별은 없고, 카드가 도감에 들어가고 다음 판이 열린다
function learnEnd() {
  const S = G.S, st = G.st, L = G.learn, nextSt = STAGES.find(s => s.id === st.id + 1);
  G.mode = 'end'; ST.end('clear', { points: 0 });
  const fresh = st.cards.filter(k => !db.cards[k]); st.cards.forEach(k => { db.cards[k] = 1; }); db.learn[st.id] = 1; save();
  snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('done');
  ov('end', `<p class="over">${st.id}판 · ${chem(st.n)}</p><h2>따라 풀기 끝</h2><p class="lead">둘째 바퀴에서 한 번에 맞힌 표 ${L.first} / ${S.C.notes.length} · 끝날 때 빠르기 ${Math.round(L.rate * 100)}%</p>
<p class="fine">이제 제 빠르기로 혼자 풉니다. 막히면 언제든 다시 따라 풀 수 있습니다.${fresh.length ? ' 핵심직관 카드가 도감에 들어갔습니다.' : ''}</p>
${st.cards.map(k => cardHTML(k)).join('')}
<div class="row end"><button class="big" data-act="go" data-id="${st.id}" data-k="go">혼자 풀기</button>${nextSt ? `<button class="btn" data-act="stage" data-id="${nextSt.id}" data-k="nextst">${nextSt.id}판${nextSt.extra ? '(선택)' : ''}</button>` : ''}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}
function finish() {
  if (G.learn) return G.learn.lap === 1 ? lapEnd() : learnEnd();
  const S = G.S, st = G.st, sr = S.stars, old = db.clear[st.id];
  G.mode = 'end';
  ST.end('clear', { points: sr.n });
  if (!old || sr.n > old.stars || (sr.n === old.stars && S.tries < old.tries)) db.clear[st.id] = { stars: sr.n, tries: S.tries, ms: Math.round(S.real) };
  const fresh = st.cards.filter(k => !db.cards[k]); st.cards.forEach(k => { db.cards[k] = 1; }); save();
  const g = S.res.reduce((a, r) => { a[r.grade] = (a[r.grade] || 0) + 1; return a; }, {}), nextSt = STAGES.find(s => s.id === st.id + 1);
  snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('done'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: [st.tone[0], '#fff', '#f2c04d'] });
  ov('end', `<p class="over">${st.id}판 · ${chem(st.n)}</p><h2>풀었습니다</h2><div class="stars">${[sr.tries, sr.help, sr.time].map(on => `<span class="${on ? '' : 'off'}">★</span>`).join('')}</div>
<div class="why3"><span class="${sr.tries ? 'on' : ''}">다시 ${S.tries}번${sr.tries ? '' : ' (한 번 이하면 ★)'}</span><span class="${sr.help ? 'on' : ''}">${sr.help ? '귀띔 없이' : '귀띔 · 도감을 씀'}</span><span class="${sr.time ? 'on' : ''}">${Math.round(S.real / 1000)}초${sr.time ? '' : ` (${Math.round(S.C.par / 1000)}초 안이면 ★)`}</span></div>
<p class="fine">딱 ${g.perfect || 0} · 좋아요 ${(g.good || 0) + (g.guide || 0)} · 괜찮아요 ${g.ok || 0}${fresh.length ? ' · 새 핵심직관 카드가 도감에 들어갔습니다' : ''}</p>
${st.cards.map(k => cardHTML(k)).join('')}
<div class="row end">${nextSt ? `<button class="big" data-act="${OLD ? 'go' : 'stage'}" data-id="${nextSt.id}" data-k="nextst">${nextSt.id}판${nextSt.extra ? '(선택)' : ''}</button>` : ''}<button class="${nextSt ? 'btn' : 'big'}" data-act="go" data-id="${st.id}" data-k="again">다시</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}

// ---------- 시계 ----------
function adv(ms) {
  const S = G.S; if (!S || G.mode !== 'play') return;
  CORE.tick(S, ms * (G.learn ? G.learn.rate : 1)); beats(); flush(); if (G.S === S && G.mode === 'play') draw();      // 둘째 바퀴는 시계를 느리게 흘린다(판정의 폭도 그만큼 넉넉해진다)
}
// 박 소리: 박의 경계를 넘을 때 하나(다음 표가 있는 박은 조금 세게)
function beats() {
  const S = G.S; if (!S || S.phase === 'wait') return;
  const b = Math.floor(S.t / S.C.bm);
  if (G.beat !== null && b > G.beat && S.phase === 'play' && db.music) { const n = cur(), near = n && Math.abs(n.tn - b * S.C.bm) < S.C.bm * .5; snd(near ? 'rim' : 'tick', { g: near ? .16 : .06, f: JU.note(near ? 9 : 5) }); }
  G.beat = b;
}
function loop(now) {
  const dt = Math.min(100, Math.max(0, now - G.last)); G.last = now;      // 느린 기기(10 장면/초)에서도 박이 제 빠르기로 간다. 더 긴 멈춤(탭 바꿈 등)만 자른다
  if (G.mode === 'play' && $('ov').hidden && !JU.fast && !PD.held() && !document.hidden) adv(dt);
  requestAnimationFrame(loop);
}

// ---------- 조작 ----------
function lane(k) {
  if (G.mode !== 'play' || !$('ov').hidden || !G.S) return;
  JU.unlock();
  const el = laneEl(k); if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 90); }
  const r = CORE.press(G.S, k);
  if (r.ignored) { if (r.ignored === 'early') { snd('tick', { g: .06 }); feel('tick', { on: el }); } return; }
  flush(); if (G.mode === 'play') draw();
}
const playing = () => G.mode === 'play' && $('ov').hidden;
const leave = () => { if (ST.open()) ST.end('quit'); $('ov').hidden = true; G.ovId = ''; G.ovDone = null; title(); };
const begin = (id, learn) => { if (db.how) return start(id, learn); db.how = true; save(); how(() => start(id, learn)); };      // 처음에는 놀이법부터. 창을 닫아야 판이 열린다
const ACT = {
  stage: b => intro(+b.dataset.id), go: b => begin(+b.dataset.id, false), learn: b => begin(+b.dataset.id, true),
  close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, leave, how: () => how(), bookAll: () => book(0), book: () => book(0), cardOf: b => book(+b.dataset.id), pause,
  lane: b => lane(+b.dataset.lane),
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, music: () => { db.music = !db.music; save(); toggles(); }, slow: () => { db.slow = !db.slow; save(); toggles(); },
  buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
// 단추는 누르는 순간(pointerdown)에 받는다: 박을 맞추는 놀이라 손을 뗄 때까지 기다리지 않는다. 뒤따르는 click 은 버린다
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.lane'); if (!b || b.disabled) return; G.pdown = { k: +b.dataset.lane, t: performance.now() }; lane(+b.dataset.lane); }, true);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock();
  if (b.dataset.act === 'lane') { const p = G.pdown; G.pdown = null; if (p && p.k === +b.dataset.lane && performance.now() - p.t < 900) return; }
  else { snd('wood', { g: .22 }); feel('tap'); }
  const f = ACT[b.dataset.act]; if (f) f(b, e);
});
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) { ls[0].focus(); return true; } const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); return !!best; }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; document.body.classList.add('keys');
  if (playing()) {
    const L = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, 1: 0, 2: 1, 3: 2, j: 0, k: 1, l: 2 }[k];
    if (L !== undefined) { e.preventDefault(); if (!e.repeat) lane(L); return; }
    if (k === 'ArrowDown' || k === ' ') { e.preventDefault(); return; }
    if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); pause(); return; }
    return;
  }
  const ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (ar) { e.preventDefault(); if (!step(...ar) && ar[1] && !$('ov').hidden) $('ovBody').scrollTop += ar[1] * 70; return; }      // 긴 창에서 더 갈 단추가 없으면 굴린다
  if (k === 'Escape' && !$('ov').hidden) { e.preventDefault(); if (G.ovId === 'end') ACT.home(); else ovClose(); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('resize', () => requestAnimationFrame(() => { setGu(); if (G.S) { if (diagW() !== G.dw) diag(); fitGraph(); draw(); } }));      // 한 장면 뒤에: kit 의 배율(JU.unit)이 먼저 새로 재어지게
if (window.ResizeObserver) new ResizeObserver(() => { if (G.S && G.mode !== 'title') { fitGraph(); draw(); } }).observe($('scope'));      // 물음 줄이 두 줄이 되는 것처럼 상자가 바뀌어도 그래프 꼴을 맞춘다

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode,
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 'title' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0] : ctx === 'play' ? ls.find(e => e.dataset.k === 'lane2') || ls[0] : ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#lanes') ? 'lanes' : e.closest('.foot') ? 'foot' : '', wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  // 판에서는 방향 ← ↑ → 가 세 단추다(누르고 있는 동안 저절로 되풀이되는 것은 버린다). A 는 늘 오른쪽 단추에 서 있다
  dir: d => { if (!playing()) return null; const now = performance.now(), fresh = now - (G.dirT[d] || 0) > 420; G.dirT[d] = now; if (fresh && d !== 4) lane({ 1: 0, 3: 1, 2: 2 }[d]); return laneEl(2); },
  move: () => { if (!playing()) { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); } }, any: () => JU.unlock(),
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? ACT.home : ovClose) : G.mode === 'play' ? pause : null,
  on: { x: () => { if (playing()) lane(1); }, y: () => { if (playing()) lane(0); }, plus: () => { if (!$('ov').hidden) return; if (G.mode === 'play') pause(); else book(0); }, minus: () => { if (!$('ov').hidden) return; if (G.mode === 'play') book(0); else how(); } },
});

function boot(d) {
  load(d); setGu(); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); requestAnimationFrame(t => { G.last = t; loop(t); });
  if (Q.has('go')) start(+Q.get('go') || 1, Q.has('learn'), +Q.get('lap'));      // ?go=2&learn = 2판 따라 풀기로 바로(&lap=2 는 둘째 바퀴)
}
// 검사 · 시연용
window.SH = { G, db: () => db, start, title, adv, lane, CORE, DATA, ART, OLD, RATE, toNote: off => { const S = G.S; if (!S) return; if (CORE.cur(S)) CORE.toNote(S, off); else CORE.tick(S, S.C.end - S.t + 1); beats(); flush(); if (G.mode === 'play') draw(); }, test: { finish, book, how, pause, intro, draw } };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
