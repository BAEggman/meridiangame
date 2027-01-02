/* 섬의 무리 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = s => String(s).replace(/<[^>]+>/g, '');
const { STAGES, CARDS } = DATA, KEY = 'muri.v1';
let db = { sound: true, buzz: true, aBelow: false, clear: {}, cards: {}, miss: {}, learn: {} };      // learn[판] = 따라 풀기를 끝냈다
const G = { S: null, mode: 'title', ovId: '', ovDone: null, busy: false, ms: 0, last: 0, said: null, picked: -1, learn: false };      // learn = 지금 판이 따라 풀기인가
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const OLD = Q.get('lv') === '2';      // 예전 흐름(검사가 쓴다): 판 앞 창에 카드 · 따라 풀기 없이 「시작」 하나
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), wait = ms => JU.wait(ms);
const unlocked = i => i === 0 || !!db.clear[i] || !OLD && !!db.learn[i] || Q.has('all');      // 앞 판을 풀면(따라 풀어도) 다음 판이 열린다(db.clear · db.learn 은 판 번호로 적힌다: i 번째 자리 = i 판)

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 첫 화면 ----------
function toggles() { document.querySelector('[data-act="sound"]').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기 · A 누르기 · Y 귀띔 · X 그림 보기 · + 도감 · − 놀이법` : ''; }
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function title() {
  clearInterval(G.tick); G.S = null; G.mode = 'title'; G.busy = false; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('stages').innerHTML = STAGES.map((st, i) => { const c = db.clear[st.id], on = unlocked(i); return `<li><button class="stage${c ? ' done' : ''}${on && !c ? ' next' : ''}" data-act="stage" data-id="${st.id}" data-k="st${st.id}" ${on ? '' : 'disabled'} style="--a:${st.tone[0]};--b:${st.tone[1]}"><span class="no">${st.id}판</span><b>${esc(st.n)}</b><em>${on ? esc(st.lead) : '앞 판을 풀면 열립니다'}</em><span class="tg">${esc(st.tag)}</span><span class="rec">${c ? `<i class="stars">${starTxt(c.stars)}</i>` : !OLD && db.learn[st.id] ? '<i class="lrn">따라 풂</i>' : ''}</span></button></li>`; }).join('');
  $('stages').dataset.cards = Object.keys(db.cards).length;
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => ['clear'].includes(G.ovId);      // B · Esc 로 닫히지 않는 창(단추로 답한다)
function how() {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>섬의 무리를 보고 물음에 답합니다.</b> 판마다 물음 넷(연습판은 다섯). 보기를 누르거나 숫자 1 ~ 4 를 누릅니다.</li>
<li><b>맞히면 섬에서 일이 일어납니다.</b> 유전자 아이콘이 드러나고, 짝을 짓고, 올빼미가 옵니다. 오른쪽 막대에서 기댓값과 실제를 견줍니다.</li>
<li><b>틀리면 왜 틀렸는지 한 문장</b>을 보여 주고 그 보기는 꺼집니다. 한 번 틀리면 「귀띔」을 열 수 있고, 두 번 틀리면 귀띔이 저절로 열립니다.</li>
<li><b>첫 판은 연습판</b>입니다. 화살표가 가리키는 대로 한 번 따라 해 봅니다.</li>
<li><b>별 셋</b>: 틀림 한 번 이하 · 귀띔 없이 · 정한 시간 안에. 판을 풀면 <b>핵심직관 카드</b>가 도감에 모입니다.</li>${OLD ? '' : '<li>판을 누르면 <b>카드를 먼저</b> 봅니다. <b>따라 풀기</b>는 무리를 줄 세운 그림과 네모 그림, 물음 밑의 <b>풀어 둔 셈</b>을 보며 빈칸만 채웁니다. 빈칸은 뒤로 갈수록 늘어납니다(별 없음). <b>혼자 풀기</b>는 위의 규칙 그대로입니다.</li>'}</ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`);
}
function legend() {
  const one = o => ART.one(Object.assign({ genes: true }, o));
  ov('legend', `<h2>그림 보기</h2><ul class="leg">
<li>${one({ g: 'AA' })}<span><b>갈색 털 · ● ●</b> AA. 갈색(A)이 우성입니다.</span></li>
<li>${one({ g: 'Aa' })}<span><b>갈색 털 · ● ○</b> Aa(보인자). 겉으로는 AA 와 같습니다.</span></li>
<li>${one({ g: 'aa' })}<span><b>흰 털 · ○ ○</b> aa. 열성은 둘 다 a 일 때만 보입니다.</span></li>
<li>${one({ g: 'a', sex: 'm', x: true })}<span><b>줄무늬 수컷 · ○ 하나</b> X<sup>a</sup>Y. 수컷은 X 가 하나라 a 하나로 줄무늬가 됩니다.</span></li>
<li>${one({ g: 'Aa', sex: 'f', x: true })}<span><b>암컷 보인자 · ● ○</b> X<sup>A</sup>X<sup>a</sup>. 암컷은 X 둘이 모두 a 여야 줄무늬입니다.</span></li></ul>
<p class="fine">막대: 테두리만 있는 것이 기댓값(p² · 2pq · q²), 꽉 찬 것이 실제 · 「?」는 아직 셈하지 않은 값</p>
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
const cardHTML = c => `<div class="kcard" style="--a:${STAGES[c.stage - 1].tone[0]}"><p class="kh">핵심직관 · ${c.stage}판 · ${esc(c.n)}</p><p class="short">${esc(c.short)}</p><table><thead><tr>${c.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${c.rows.map(r => `<tr>${r.map((x, i) => `<td${i ? '' : ' class="k"'}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function book() {
  const got = CARDS.filter(c => db.cards[c.id]).length;
  ov('book', `<h2>핵심직관 도감 · ${got} / ${CARDS.length}</h2><div class="cards">${CARDS.map(c => db.cards[c.id] ? cardHTML(c) : `<div class="kcard locked"><p class="kh">${c.stage}판 · ${esc(STAGES[c.stage - 1].n)}</p><p class="short">${OLD ? '판을 풀면' : '따라 풀거나 혼자 풀면'} 열립니다</p></div>`).join('')}</div>
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
function intro(id) {
  const st = STAGES[id - 1], c = db.clear[id];
  if (!OLD) {      // 카드를 먼저 보고, 따라 풀지 혼자 풀지 고른다. 끝난 판 위에서 열었으면 닫을 때 첫 화면으로 간다
    const did = c || db.learn[id], par = Math.round(st.par / 60 * 10) / 10;
    return ov('intro', `<p class="over">${id}판 · ${esc(st.tag)}</p><h2>${esc(st.n)}</h2><p class="lead">${esc(st.intro)}</p>
<p class="kfirst">먼저 보는 카드</p>${cardHTML(CARDS.find(x => x.stage === id))}
<ul class="ways"><li><b>따라 풀기</b> 무리를 줄 세운 그림과 「풀어 둔 셈」을 보며 빈칸을 채웁니다. 빈칸은 물음마다 늘어납니다. 별은 없습니다.</li><li><b>혼자 풀기</b> 그림과 셈 없이 풉니다. 별 셋: 틀림 한 번 이하 · 귀띔 없이 · ${par}분 안에${c ? ` · 지난 기록 ${starTxt(c.stars)}` : ''}</li></ul>
<div class="row end"><button class="${did ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">따라 풀기</button><button class="${did ? 'big' : 'btn'}" data-act="go" data-id="${id}" data-k="go">혼자 풀기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.S && G.S.done ? title : null);
  }
  ov('intro', `<p class="over">${id}판 · ${esc(st.tag)}</p><h2>${esc(st.n)}</h2><p class="lead">${esc(st.intro)}</p><div class="pics">${id === 5 ? ART.one({ g: 'a', sex: 'm', x: true, genes: true }) + ART.one({ g: 'Aa', sex: 'f', x: true, genes: true }) : ART.one({ g: 'AA' }) + ART.one({ g: 'Aa' }) + ART.one({ g: 'aa' })}</div>
<p class="fine">물음 ${st.steps.length}개${st.guide ? ' · 처음 셋은 화살표를 따라 합니다' : ''} · 별 셋: 틀림 한 번 이하 · 귀띔 없이 · ${Math.round(st.par / 60 * 10) / 10}분 안에${c ? ` · 지난 기록 ${starTxt(c.stars)}` : ''}</p>
<div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">시작</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 한 판 ----------
// 따라 풀기: 무리를 줄 세운다(같은 유전자형끼리). 1판은 평형 그대로(36 · 48 · 16)라 가로세로 6 : 4 의 네모가 된다 — 구석 4 × 4 가 흰 털, 띠 둘이 보인자
function lineUp(v, S) {
  if (v.big) return v;
  const ord = { AA: 0, A: 0, Aa: 1, aa: 2, a: 2 }, by = (a, b) => ord[a.g] - ord[b.g], pool = { AA: [], Aa: [], aa: [] };
  if (S.id === 1) v.cells.forEach(c => pool[c.g].push(c));
  if (S.id === 1 && pool.AA.length === 36 && pool.Aa.length === 48 && pool.aa.length === 16) {
    const out = []; for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) out.push(pool[r < 6 && c < 6 ? 'AA' : r >= 6 && c >= 6 ? 'aa' : 'Aa'].pop());
    v.cells = out; v.sq = { n: 6, mark: S.done ? '' : S.step < 2 ? 'aa' : S.step === 2 ? 'Aa' : '' };
    if (!S.genes) v.cap = S.step < 2 ? '줄 세운 무리 · 흰 털 16마리 = 4 × 4' : '보인자는 띠 둘 = 6 × 4 + 4 × 6';
  } else v.cells = v.split ? v.cells.slice(0, 50).sort(by).concat(v.cells.slice(50).sort(by)) : v.cells.slice().sort(by);
  return v;
}
const workHTML = s => esc(s).replace(/□/g, '<i class="bl">?</i>');
function learnEnd() {
  const S = G.S, st = S.st, card = CARDS.find(c => c.stage === st.id), fresh = !db.cards[card.id], next = STAGES[st.id];
  ST.end('clear', { points: 0 }); db.learn[st.id] = 1; db.cards[card.id] = 1; save(); hud(); render();
  snd('run', { notes: [5, 9, 12], g: .18 }); feel('flock');
  ov('clear', `<p class="over">${st.id}판 · ${esc(st.n)}</p><h2>따라 풀기 끝</h2><p class="lead">이제 그림과 셈 없이 같은 물음을 풉니다. 막히면 언제든 다시 따라 풀 수 있습니다.</p>
<p class="fine">틀림 ${S.wrong}번${fresh ? ' · 새 카드를 도감에 넣었습니다' : ''}</p>
${cardHTML(card)}
<div class="row end"><button class="big" data-act="go" data-id="${st.id}" data-k="go">혼자 풀기</button>${next ? `<button class="btn" data-act="stage" data-id="${next.id}" data-k="nextst">${next.id}판 보기</button>` : ''}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}
function start(id, learn) {
  $('ov').hidden = true; G.ovId = ''; const seed = +Q.get('seed') || 0;
  G.learn = !!learn;
  G.S = CORE.newStage(id, seed, { noGuide: !OLD && (G.learn || !!db.learn[id] || !!db.clear[id]) }); G.mode = 'game'; G.busy = false; G.ms = 0; G.last = performance.now(); G.said = null; G.picked = -1;      // 연습판 화살표는 처음 온 사람이 혼자 풀기를 고를 때만
  $('said').innerHTML = ''; $('owlFly').className = ''; $('owlFly').innerHTML = '';      // 앞 판의 말(✓ 문장 · 올빼미)이 새 판에 남지 않게
  ST.begin('muri', { mode: G.learn ? '따라 풀기' : '판', name: G.S.st.n, n: id }); $('clock').hidden = G.learn;      // 따라 풀기는 시간을 재지 않는다
  $('scrTitle').hidden = true; $('scrGame').hidden = false; document.body.dataset.mode = 'game';
  const tn = G.S.st.tone; $('scrGame').style.setProperty('--a', tn[0]); $('scrGame').style.setProperty('--b', tn[1]);
  clearInterval(G.tick); G.tick = setInterval(clock, 250);
  render({ fresh: true }); snd('drum', { g: .35 });
  if (G.S.st.open === 'eat') { const S = G.S; G.busy = true; owl(true).then(() => { if (G.S === S) { G.busy = false; PD.sync(); } }); }
  else if (G.S.guided()) guide();
}
// 시계: 창이 덮이지 않고 화면이 보이는 동안만 간다
function clock() { const t = performance.now(); if (G.mode === 'game' && G.S && !G.S.done && $('ov').hidden && !document.hidden && !PD.held()) G.ms += Math.min(1000, t - G.last); G.last = t; const s = Math.floor(G.ms / 1000); $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function hud() {
  const S = G.S, st = S.st;
  $('where').innerHTML = `<b>${st.id}판</b> ${esc(st.n)}${G.learn ? ' · 따라 풀기' : ''}`;
  $('dots').innerHTML = st.steps.map((_, i) => `<i class="${i < S.step ? 'on' : i === S.step && !S.done ? 'now' : ''}"></i>`).join('');
}
function render(o) {
  const S = G.S; if (!S) return; const v = CORE.view(S), sp = S.cur(), L = G.learn;
  hud(); $('isle').innerHTML = ART.herd(L ? lineUp(v.herd, S) : v.herd); $('chart').innerHTML = L && sp && sp.pic ? ART.square(sp.pic) : ART.chart(v.chart);      // 따라 풀기: 줄 세운 무리 · 물음에 맞는 네모 그림
  if (!sp) { $('q').innerHTML = ''; $('choices').innerHTML = ''; PD.sync(); return; }
  $('q').innerHTML = `<span class="qn">${S.step + 1}</span>${sp.q}` + (L && sp.work ? `<span class="work"><b>풀어 둔 셈</b>${workHTML(sp.work)}</span>` : '');
  const txt = sp.unit === 'text', g = S.guided(), left = sp.ch.map((_, i) => i).filter(i => !S.off.includes(i));
  $('choices').className = txt ? 'txt' : 'num'; $('choices').style.setProperty('--n', sp.ch.length);
  $('choices').innerHTML = sp.ch.map((c, i) => { const off = S.off.includes(i), lit = g && i === sp.a || left.length === 1 && i === left[0] && S.off.length; return `<button class="ch${off ? ' off' : ''}${lit ? ' guide' : ''}" data-act="pick" data-i="${i}" data-k="ch${i}" ${off ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${c.t}</span>${lit ? '<i class="arrow" aria-hidden="true">▼</i>' : ''}</button>`; }).join('')
    + (S.canHint() || S.stepHint ? `<button class="hint${S.stepHint ? ' used' : ''}" data-act="hint" data-k="hint" ${S.stepHint ? 'disabled' : ''}>귀띔<kbd class="padonly">Y</kbd><kbd class="keyonly">H</kbd></button>` : '');
  if (o && o.fresh) { [...$('choices').children].forEach((el, i) => JU.enter(el, { y: 14, delay: i * 40 })); JU.enter($('q'), { y: 8 }); }
  PD.sync();
}
function say(cls, html) { $('said').innerHTML = `<p class="${cls}">${html}</p>`; JU.enter($('said').firstChild, { y: 6 }); G.said = cls; }
function guide() { const sp = G.S.cur(); if (sp && G.S.guided()) say('info', `<b>따라 하기</b> ${sp.guide}`); }
const keyOf = sp => `mr:${G.S.id}.${sp.k}`, nameOf = sp => [keyOf(sp), `${G.S.id}판 · ${strip(sp.q).slice(0, 48)}`];

async function pick(i) {
  const S = G.S; if (!S || S.done || G.busy || !$('ov').hidden) return;
  const sp = S.cur(), c = sp.ch[i], el = document.querySelector(`.ch[data-i="${i}"]`); const r = S.answer(i); if (r.off) return;
  if (!r.ok) {
    snd('thud', { g: .5 }); feel('wrong', { on: el }); if (el) JU.shake(el, { n: 5, d: 7 });
    db.miss[keyOf(sp)] = (db.miss[keyOf(sp)] || 0) + 1; save();
    ST.ask({ wrong: [nameOf(sp)], q: strip(sp.q), a: strip(c.t) }); if (r.shown) ST.show([nameOf(sp)]);
    say('bad', `<b>✗</b> ${r.why}${r.auto ? `<span class="hn"><b>귀띔</b> ${sp.hint}</span>` : ''}${r.shown ? ' <em>남은 보기를 누르세요.</em>' : ''}`);
    if (r.auto) ST.hint('귀띔');
    render(); return;
  }
  ST.ask({ right: [nameOf(sp)], hint: r.helped || G.learn, q: strip(sp.q), a: strip(c.t) });      // 따라 풀기의 답은 「도움」으로 적힌다
  snd('pluck', { f: JU.note(8 + S.step), g: .32 }); feel('tak', { on: el }); if (el) { el.classList.add('yes'); JU.punch(el, { s: 1.08 }); }
  say('good', `<b>✓</b> ${sp.done}`);
  G.busy = true;
  for (const f of r.fx) { await show(f); if (G.S !== S) return; }      // 그만두고 나갔으면 여기서 멈춘다
  G.busy = false;
  if (r.end) return G.learn ? learnEnd() : finish();
  render({ fresh: true }); if (S.guided()) $('said').insertAdjacentHTML('beforeend', `<p class="info"><b>따라 하기</b> ${S.cur().guide}</p>`);
}
// 맞힌 뒤 섬에서 일어나는 일을 보여 준다(규칙은 이미 CORE 가 바꿔 두었다)
async function show(f) {
  if (f === 'reveal') { render(); document.querySelectorAll('#isle .al').forEach((e, i) => { if (i < 80) JU.enter(e, { s: .2, y: 0, delay: i * 4 }); }); snd('chime', { g: .25 }); feel('hop'); await wait(700); }
  else if (f === 'mate' || f === 'run') { await wait(350); render(); if (f === 'mate' && G.S.id === 3 && !JU.fast) document.querySelectorAll('#isle .an.gone').forEach(e => e.classList.remove('gone')); [...document.querySelectorAll('#isle .an')].forEach((e, i) => JU.enter(e, { y: -10, s: .6, delay: (i % 10) * 18 + Math.floor(i / 10) * 10 })); snd('pop', { g: .25 }); feel('hop'); await wait(f === 'run' ? 900 : 650); }
  else if (f === 'eat') await owl(false);
  else if (f === 'inbreed') { await wait(300); render(); [...document.querySelectorAll('#isle .an')].forEach((e, i) => JU.enter(e, { y: -8, delay: i * 20 })); snd('pop', { g: .25 }); feel('hop'); await wait(600); }
}
// 올빼미: 흰 털이 사라진다. first 면 판을 열 때(이미 CORE 가 잡아먹게 해 두었다 · 화면에서만 차례로 보여 준다)
async function owl(first) {
  const S = G.S, gone = [...document.querySelectorAll('#isle .an.gone')];
  if (!JU.fast) { gone.forEach(e => e.classList.remove('gone')); $('owlFly').innerHTML = ART.owl; $('owlFly').className = 'fly'; snd('whoosh', { g: .35 }); feel('swoop'); await wait(500); }
  gone.forEach((e, i) => setTimeout(() => e.classList.add('gone'), JU.fast ? 0 : i * 60));
  await wait(500); if (G.S !== S) return;      // 그사이 다른 판으로 갔으면 아무것도 덧그리지 않는다
  $('owlFly').className = ''; $('owlFly').innerHTML = '';
  render(); if (first) say('info', `<b>올빼미</b> 흰 털 ${G.S.eaten}마리를 잡아먹었습니다. 갈색은 무사합니다.`);
}
function hint() {
  const S = G.S; if (!S || G.busy || !$('ov').hidden || !S.canHint()) return;
  const h = S.hint(); ST.hint('귀띔'); snd('bell', { g: .2 }); feel('press');
  say('info', `<b>귀띔</b> ${h}`); render();
}
function finish() {
  const S = G.S, st = S.st, sec = Math.round(G.ms / 1000), stars = S.stars(sec), n = stars.filter(Boolean).length, card = CARDS.find(c => c.stage === st.id), old = db.clear[st.id];
  ST.end('clear', { points: n });
  if (!old || n > old.stars || n === old.stars && S.wrong < old.wrong) db.clear[st.id] = { stars: n, wrong: S.wrong, sec };
  const fresh = !db.cards[card.id]; db.cards[card.id] = 1; save(); hud(); render();
  snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('flock'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: st.tone.concat('#fff'), speed: 480 });
  const next = STAGES[st.id];
  const why = ['틀림 한 번 이하', '귀띔 없이', `${Math.round(st.par / 60 * 10) / 10}분 안에`];
  ov('clear', `<p class="over">${st.id}판 · ${esc(st.n)}</p><h2>판을 풀었습니다</h2>
<ul class="starrow">${stars.map((s, i) => `<li class="${s ? 'on' : ''}"><b>${s ? '★' : '☆'}</b><span>${why[i]}</span></li>`).join('')}</ul>
<p class="fine">틀림 ${S.wrong}번 · 귀띔 ${S.hints}번 · ${Math.floor(sec / 60)}분 ${sec % 60}초${fresh ? ' · 새 카드를 도감에 넣었습니다' : ''}</p>
${cardHTML(card)}
<div class="row end">${next ? `<button class="big" data-act="${OLD ? 'go' : 'stage'}" data-id="${next.id}" data-k="nextst">${next.id}판 ${OLD ? '하기' : '보기'}</button><button class="btn" data-act="go" data-id="${st.id}" data-k="again">다시 하기</button>` : `<button class="big" data-act="go" data-id="${st.id}" data-k="again">다시 하기</button>`}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}

// ---------- 조작 ----------
const inGame = () => G.mode === 'game' && G.S && !G.S.done;
const ACT = {
  stage: b => intro(+b.dataset.id), go: b => start(+b.dataset.id), learn: b => start(+b.dataset.id, true), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); },
  how, book, legend, pick: b => pick(+b.dataset.i), hint,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!inGame() || !G.S.log.length) { ST.end('quit'); return title(); } ov('quit', '<h2>이 판을 그만둘까요?</h2><p class="lead">처음 물음부터 다시 하게 됩니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!['pick', 'hint'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.mode === 'game') { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'game' || !$('ov').hidden) return;
  if (/^[1-4]$/.test(k)) { e.preventDefault(); pick(+k - 1); } else if (k === 'h' || k === 'H' || k === 'ㅗ') hint();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : 'g' + (G.S ? G.S.id + '.' + G.S.step + '.' + G.S.off.length : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0] : ls.find(e => e.classList.contains('guide')) || ls.find(e => e.classList.contains('ch')) || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#choices') ? 'ch' : e.closest('#stages') ? 'list' : e.closest('.foot') ? 'foot' : '', wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => JU.unlock(),
  back: () => !$('ov').hidden ? (fixed() ? null : ovClose) : G.busy ? PD.wait : null,
  on: { y: () => { if (G.mode === 'game' && $('ov').hidden) hint(); }, x: () => { if (G.mode === 'game' && $('ov').hidden) legend(); }, plus: () => { if ($('ov').hidden) book(); }, minus: () => { if ($('ov').hidden) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) start(+Q.get('go') || 1, Q.has('learn'));
}
window.MURI = { G, db: () => db, start, title, pick, hint, finish, how, book, legend, intro, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
