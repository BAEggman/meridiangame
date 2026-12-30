/* 유전 감별기 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sub = s => esc(s).replace(/ × (?=\d)/g, '\u00a0×\u00a0').replace(/₁/g, '<sub>1</sub>').replace(/₂/g, '<sub>2</sub>').replace(/²/g, '<sup>2</sup>').replace(/³/g, '<sup>3</sup>');      // 「× 2」 같은 꼬리가 줄 끝에서 홀로 떨어지지 않게 붙인다
const { STAGES, CARDS, SETS } = DATA, KEY = 'gambyeol.v1', F = CORE.F;
let db = { sound: true, buzz: true, aBelow: false, best: {}, cards: {}, miss: {}, guided: 0 };
const G = { mode: 'title', T: null, ovId: '', ovDone: null, guide: 0, last: 0, sec: -1 };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const clk = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// 통계의 열쇠: 이 문제가 묻는 사실 · 틀린 답이 헷갈린 사실
const factKey = S => S.type === 'table' ? [`gb:${S.def.set}:${S.hidden}`, `${S.names[S.hidden]} 감별`] : S.type === 'tiles' ? ['gb:mid', '3점 검정교배: 가장 적은 무리에서 혼자 바뀐 유전자가 가운데'] : S.type === 'interf' ? ['gb:interf', '간섭 = 1 − 관찰 ÷ 기대 이중교차'] : [`gb:${S.st}-${S.ri}`, S.def.ask.slice(0, 44)];
const wrongKey = (S, c) => S.type === 'table' ? [`gb:${S.def.set}:${c}`, `${CORE.jo(S.names[c], '이', '가')} 내는 결과`] : factKey(S);
const miss = k => { db.miss[k] = Math.min(9, (db.miss[k] || 0) + 1); save(); };

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기 · A 누르기 · Y 기계 ↔ 후보 · X 귀띔 · + 도감 · − 놀이법` : ''; }
function title() {
  G.mode = 'title'; G.T = null; G.guide = 0; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('stages').innerHTML = STAGES.map(st => { const b = db.best[st.id], first = st.id === 1 && !db.guided; return `<li><button class="stage${b ? ' done' : ''}${first ? ' next' : ''}" data-act="stage" data-id="${st.id}" data-k="st${st.id}" style="--a:${st.tone[0]};--b:${st.tone[1]}"><span class="no">${st.id}판</span><b>${esc(st.n)}</b><em>${esc(st.lead)}${first ? ' · 연습판' : ''}</em><span class="rec">${b ? `<i class="st">${starStr(b.stars)}</i>${db.cards[st.id] ? '카드 있음' : ''}` : `문제 ${st.rounds.length}`}</span></button></li>`; }).join('');
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => G.ovId === 'end';      // B · Esc 로 닫히지 않는 창(단추로 답한다)
function how() {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>숨은 답이 하나 있습니다.</b> 오른쪽 후보 가운데 하나입니다.</li>
<li><b>왼쪽 기계를 누르면</b> 숨은 답이 내는 결과가 나옵니다. 한 번 누르기 = 시험 한 번.</li>
<li>결과와 안 맞는 후보를 머릿속에서 지우고, <b>하나만 남으면 그 후보를 누릅니다.</b></li>
<li>결과와 어긋난 후보를 누르면 틀림 — 왜 틀렸는지 한 줄로 알려 줍니다. 아직 둘 이상 맞으면 「아직 정할 수 없습니다」.</li>
<li><b>계산 문제</b>는 기계 없이 바로 답을 고릅니다. 기계는 중간값을 알려 주는 탐침이고 시도로 셉니다.</li>
<li>별 셋: 적은 시도 · 귀띔 없이 · 시간 안에. 귀띔은 한 번 막힌 뒤에 나타납니다. 판을 풀면 <b>핵심직관 카드</b>가 도감에 모입니다.</li></ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`);
}
function cardHTML(id) {
  const c = CARDS[id], st = STAGES[id - 1];
  return `<section class="kcard" style="--a:${st.tone[0]}"><p class="over">${id}판 · ${esc(st.n)}</p><p class="cut">${sub(c.cut)}</p><table><thead><tr>${c.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${c.rows.map(r => `<tr>${r.map((x, i) => `<td data-h="${esc(c.head[i])}">${sub(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
}
function book() {
  const got = STAGES.filter(st => db.cards[st.id]).length;
  ov('book', `<h2>핵심직관 도감 · ${got} / ${STAGES.length}</h2><p class="lead">판을 풀면 카드가 모입니다. 지름길 한 줄과 헷갈리는 것끼리의 비교표.</p>${STAGES.map(st => db.cards[st.id] ? cardHTML(st.id) : `<section class="kcard lock"><p class="over">${st.id}판 · ${esc(st.n)}</p><p class="cut">판을 풀면 열립니다</p></section>`).join('')}
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 한 판 ----------
function start(id) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null;
  const guide = id === 1 && !db.guided;
  G.T = CORE.stage(id, { seed: Q.has('seed') ? +Q.get('seed') * 10 + id : undefined, guide });
  G.guide = G.T.S.guide ? 1 : 0; G.last = performance.now(); G.sec = -1;
  ST.begin('gambyeol', { mode: guide ? '연습' : '감별', name: STAGES[id - 1].n, n: id });
  G.mode = 'play'; $('scrTitle').hidden = true; $('scrGame').hidden = false; document.body.dataset.mode = 'play';
  { const tn = STAGES[id - 1].tone; $('scrGame').style.setProperty('--a', tn[0]); $('scrGame').style.setProperty('--b', tn[1]); }
  snd('drum', { g: .35 }); draw();
  if (G.guide) guideSay(); else say('info', opener(G.T.S));
}
const opener = S => S.kind === 'calc' ? '계산 문제입니다. 바로 답을 골라도 되고, 왼쪽 탐침으로 중간값을 볼 수도 있습니다(시도로 셉니다).' : S.type === 'tiles' ? '타일 하나를 열면 그 무리의 마릿수가 나옵니다. 가장 적은 두 무리를 찾으세요.' : '기계를 눌러 결과를 보고, 하나만 남으면 그 후보를 누르세요.';
const hintOn = S => S.step !== 'done' && !G.guide && (S.wrong + S.early > 0 || S.hint);
function hud() {
  const T = G.T, S = T.S, st = STAGES[T.id - 1];
  $('where').innerHTML = `<b>${T.id}판</b><span class="wn"> ${esc(st.n)} ·</span> 문제 ${T.ri + 1} / ${T.rounds}`;
  const tr = CORE.tries(T), pr = CORE.par(T); $('tries').textContent = `시도 ${tr} · 기준 ${pr}`; $('tries').classList.toggle('over', tr > pr);
  $('clock').textContent = clk(T.t); $('clock').classList.toggle('over', T.t > st.time * 1000);
  document.querySelector('[data-act="hint"]').hidden = !hintOn(S);
}
const M = (S, m) => S.type === 'table' ? S.set.mach.find(x => x.id === m) : S.mach.find(x => x.id === m);
const geno = t => [...t].map(ch => ch === ch.toUpperCase() ? `<i class="up">${ch}</i>` : `<i>${ch}</i>`).join('');
function machHTML(S) {
  const live = S.step === 'ask';
  if (S.type === 'tiles') {
    const par = Object.entries(S.ds.par).map(([t, n]) => `<div class="tile par"><b>${geno(t)}</b><span>${n}</span><em>부모형</em></div>`).join('');
    return `<h3>자손 무리 <em>· 눌러서 세기</em></h3><div class="tiles">${par}${S.mach.map(m => { const open = m.id in S.runs, show = open || !live; return `<button class="tile${open ? ' open' : ''}${show ? ' shown' : ''}" data-act="run" data-m="${m.id}" data-k="m-${m.id}" ${live ? '' : 'disabled'}><b>${geno(m.id)}</b><span>${show ? S.ds.tiles[m.id] : '?'}</span></button>`; }).join('')}</div>`;
  }
  const head = S.kind === 'calc' ? `<h3>탐침 <em>· 원하면 · 시도로 셉니다</em></h3>` : `<h3>기계 <em>· 눌러서 시험</em></h3>`;
  const broken = S.broken ? `<div class="mach broken"><b>${esc(DATA.INTERF_MACH[S.broken].n)}</b><span>고장 · 이번에는 못 씁니다</span></div>` : '';
  return head + S.mach.map(m => { const ran = m.id in S.runs; return `<button class="mach${ran ? ' ran' : ''}" data-act="run" data-m="${m.id}" data-k="m-${m.id}" ${live ? '' : 'disabled'}><b>${esc(m.n)}</b>${m.q ? `<span>${esc(m.q)}</span>` : ''}${ran ? `<em>${esc(CORE.label(S, m.id, S.runs[m.id]))}</em>` : ''}</button>`; }).join('') + broken;
}
function figOf(S, m, key) { const d = M(S, m); return d.fig === 'fam' ? ART.fam(d, key) : d.fig === 'sex' ? ART.sex(key) : ART.tube(d, key); }
function boardHTML(S) {
  const done = S.step === 'done';
  const sol = done ? `<div class="sol"><h3>풀이</h3><ul>${solLines(S).map(([ok, n, w]) => `<li class="${ok ? 'ok' : 'no'}"><b>${ok ? '✓' : '✗'} ${esc(n)}</b> ${sub(w || '')}</li>`).join('')}</ul></div>` : '';
  if (S.type === 'table') {
    const runs = S.order.map(m => `<figure class="run" data-m="${m}"><figcaption>${esc(M(S, m).n)}</figcaption>${figOf(S, m, S.runs[m])}<p>${esc(CORE.label(S, m, S.runs[m]))}</p></figure>`).join('');
    return sol + (runs ? `<div class="runs">${runs}</div>` : `<p class="empty">기계를 누르면 결과가 여기에 나옵니다.<br>후보 ${S.cands.length} 가지 가운데 하나가 숨어 있습니다.</p>`);
  }
  if (S.type === 'tiles') {
    const I = S.info, P = Object.keys(S.ds.par), on = S.step !== 'ask';
    const map = ART.map({ order: on ? I.order : ['?', '?', '?'], d1: done ? F.str(I.d1) + ' cM' : '', d2: done ? F.str(I.d2) + ' cM' : '', all: done ? F.str(I.all) + ' cM' : '', wide: true });
    const calc = done ? `<p class="calc">${I.order[0]}–${I.order[1]} = (${I.s[I.order[0]]} + ${I.s[I.mid]}) ÷ ${I.N} = ${F.str(I.d1)} cM · ${I.order[1]}–${I.order[2]} = (${I.s[I.order[2]]} + ${I.s[I.mid]}) ÷ ${I.N} = ${F.str(I.d2)} cM</p>` : '';
    return sol + `<p class="female">암컷의 두 염색체: <b>${geno(P[0])}</b> 와 <b>${geno(P[1])}</b> · 수컷은 abc / abc(검정교배)</p><p class="fine">무리 이름 = 자손이 암컷에게서 받은 대립유전자(대문자 = 우성). 알파벳 차례는 염색체 위 차례가 아닙니다.</p>${map}${calc}`;
  }
  if (S.type === 'interf') {
    const d = S.def, runs = S.order.map(m => `<li><b>${esc(M(S, m).n)}</b> ${esc(S.runs[m])} 마리</li>`).join('');
    return sol + ART.map({ order: ['A', 'B', 'C'], d1: d.d1 + ' cM', d2: d.d2 + ' cM' }) + `<p class="fine">삼중 이형접합체를 검정교배한 자손 ${d.N} 마리 · 기대 이중교차 = d₁ × d₂ × N</p>` + (runs ? `<ul class="counts">${runs}</ul>` : '<p class="empty">기계를 누르면 센 수가 여기에 나옵니다.</p>');
  }
  const bd = {}; S.order.forEach(m => { const p = S.def.probes.find(x => x.id === m); if (p.at) bd[p.at] = (bd[p.at] ? bd[p.at] + ' · ' : '') + (p.tag || '') + p.v; });
  return sol + ART.calc(S.def.fig, bd, done, S.def) + (S.order.length ? `<ul class="counts">${S.order.map(m => { const p = S.def.probes.find(x => x.id === m); return `<li><b>${esc(p.n)}</b> ${esc(p.v)}${p.say ? ` <em>${esc(p.say)}</em>` : ''}</li>`; }).join('')}</ul>` : '');
}
// 풀고 나서: 답은 왜 답이고 나머지는 왜 아닌가
function solLines(S) {
  const out = [[true, S.names[S.hidden], CORE.because(S)]];
  S.cands.filter(c => c !== S.hidden).forEach(c => out.push([false, S.names[c], CORE.why(S, c)]));
  if (S.type === 'tiles') out.push([true, `양 끝 ${F.str(S.info.all)} cM`, CORE.DIST_SAY.ok(S.info)]);
  return out;
}
function candHTML(S) {
  if (S.step === 'dist') return `<h3>양 끝 사이 거리는?</h3><p class="fine">가운데 ${S.hidden} · 차례 ${S.info.order.join('–')}</p>${S.dist.map((d, i) => `<button class="cand${S.crossed['d-' + d.id] ? ' gone' : ''}" data-act="dist" data-d="${d.id}" data-k="d-${d.id}" ${S.crossed['d-' + d.id] ? 'disabled' : ''}><kbd class="keyonly">${i + 1}</kbd><b>${F.str(d.v)} cM</b></button>`).join('')}`;
  if (S.step === 'done') {
    const last = G.T.ri + 1 >= G.T.rounds;
    return `<h3>풀었습니다</h3><ul class="marks">${S.cands.map(c => `<li class="${c === S.hidden ? 'ok' : 'no'}">${c === S.hidden ? '✓' : '✗'} ${esc(S.names[c])}</li>`).join('')}</ul><button class="big" data-act="next" data-k="next">${last ? '판 마치기' : '다음 문제'}</button>`;
  }
  return `<h3>후보 <em>· 답이면 누르기</em></h3>${S.cands.map((c, i) => `<button class="cand${S.crossed[c] ? ' gone' : ''}" data-act="ans" data-c="${esc(c)}" data-k="c-${esc(c)}" ${S.crossed[c] ? 'disabled' : ''}><kbd class="keyonly">${i + 1}</kbd><b>${esc(S.names[c])}</b></button>`).join('')}`;
}
function draw() {
  const S = G.T.S;
  hud(); $('askQ').textContent = S.def.ask; $('askNote').textContent = S.assume || '';
  $('mach').innerHTML = machHTML(S); $('board').innerHTML = boardHTML(S); $('cand').innerHTML = candHTML(S);
  $('main').dataset.type = S.type; $('main').dataset.step = S.step;
  guideMark(); PD.sync();
}
function say(cls, html) { $('said').innerHTML = `<p class="${cls}">${html}</p>`; JU.enter($('said').firstChild, { y: 8 }); }

// 연습판: 화살표가 가리키는 것만 받는다
const GUIDE = { 1: 'm-mo', 2: 'c-XR' };
function guideSay() {
  if (G.guide === 1) say('info', '<b>연습판</b> · 숨은 유전 방식은 여섯 가운데 하나입니다. 기계에 가족을 넣으면 아이들이 나옵니다. <b>「환자 어머니」</b> 기계(◀ 여기)를 눌러 보세요.');
  else say('info', '아들은 <b>모두</b> 환자, 딸은 <b>0</b>. 미토콘드리아라면 딸도 모두, 우성이라면 절반이었겠지요. 이 결과를 내는 후보는 하나뿐 — <b>X 연관 열성</b>(◀ 여기)을 누르세요.');
}
function guideMark() { document.querySelectorAll('.guide').forEach(e => e.classList.remove('guide')); if (!G.guide) return; const el = document.querySelector(`[data-k="${GUIDE[G.guide]}"]`); if (el) el.classList.add('guide'); }
function guideOk(k) { if (!G.guide || k === GUIDE[G.guide]) return true; feel('deny'); snd('clack', { g: .25 }); say('info', '연습판입니다. 화살표 <b>◀ 여기</b>가 가리키는 것을 눌러 보세요.'); return false; }

function runM(m) {
  const T = G.T, S = T && T.S; if (!S || S.step !== 'ask' || !$('ov').hidden) return;
  if (!guideOk('m-' + m)) return;
  const r = CORE.run(S, m); if (!r.ok) return;
  const name = M(S, m).n;
  if (!r.fresh) { say('info', `이미 본 결과입니다 — <b>${esc(name)}</b>: ${esc(CORE.label(S, m, r.out))}`); return; }
  if (S.type === 'tiles') { snd('paper', { g: .3 }); feel('flip'); } else { snd('pluck', { f: JU.note(5 + S.order.length), g: .3 }); feel('reveal'); }
  draw();
  const el = document.querySelector(`.run[data-m="${CSS.escape(m)}"]`) || document.querySelector(`[data-k="m-${CSS.escape(m)}"]`); if (el) JU.enter(el, { y: -10, s: .9 });
  if (S.type === 'tiles') say('info', `<b>${geno(m)}</b> 무리 ${esc(r.out)} 마리`);
  else say('info', `<b>${esc(name)}</b> → ${esc(CORE.label(S, m, r.out))}`);
  if (G.guide === 1) { G.guide = 2; guideMark(); guideSay(); PD.sync(); }
}
function ans(c) {
  const T = G.T, S = T && T.S; if (!S || S.step !== 'ask' || !$('ov').hidden) return;
  if (!guideOk('c-' + c)) return;
  const r = CORE.answer(S, c), el = document.querySelector(`[data-k="c-${CSS.escape(c)}"]`), q = S.def.ask, a = S.names[S.hidden];
  if (r.t === 'wrong') {
    const k = wrongKey(S, c); ST.ask({ wrong: [k], shown: [factKey(S)], q, a: S.names[c] }); miss(k[0]);
    snd('thud', { g: .5 }); feel('wrong', { on: el }); if (el) JU.shake(el, { n: 5, d: 7 });
    draw(); say('bad', `<b>✗ ${esc(S.names[c])}</b> — ${sub(r.why)}`);
  } else if (r.t === 'early') {
    snd('clack', { g: .35 }); feel('deny', { on: el }); if (el) JU.shake(el, { n: 3, d: 4 });
    draw(); say('warn', `아직 정할 수 없습니다. 지금까지의 결과와 맞는 후보가 <b>${r.n}</b> 개 더 있습니다. 기계를 더 눌러 보세요.`);
  } else if (r.t === 'solved') {
    ST.ask({ right: [factKey(S)], hint: S.hint || S.guide, q, a });
    snd('bell', { g: .3 }); feel('good', { on: el });
    if (S.guide) { G.guide = 0; db.guided = 1; save(); }
    draw();
    if (S.step === 'dist') say('good', `<b>✓ 가운데는 ${esc(S.hidden)}</b> — 가장 적은 무리에서 혼자 바뀐 유전자. 이제 양 끝 사이 거리를 고르세요.`);
    else say('good', `<b>✓ ${esc(a)}</b> — ${sub(CORE.because(S))}`);
    const p = JU.mid($('cand')); JU.burst(p.x, p.y, { n: 18, colors: ['#fff', STAGES[T.id - 1].tone[0]] });
  }
}
function dist(id) {
  const S = G.T && G.T.S; if (!S || S.step !== 'dist' || !$('ov').hidden) return;
  const r = CORE.pickDist(S, id), el = document.querySelector(`[data-k="d-${id}"]`), k = ['gb:dist', '양 끝 거리 = 두 구간의 합(이중교차 × 2)'], q = '3점 검정교배의 양 끝 거리';
  if (r.t === 'wrong') { ST.ask({ wrong: [k], shown: [k], q, a: F.str(S.dist.find(d => d.id === id).v) + ' cM' }); miss(k[0]); snd('thud', { g: .5 }); feel('wrong', { on: el }); draw(); say('bad', `<b>✗</b> ${esc(r.why)}`); }
  else if (r.t === 'solved') { ST.ask({ right: [k], hint: S.hint, q, a: F.str(S.info.all) + ' cM' }); snd('bell', { g: .3 }); feel('good', { on: el }); draw(); say('good', `<b>✓</b> ${esc(r.why)}`); }
}
function nextRound() {
  const T = G.T; if (!T || T.S.step !== 'done') return;
  CORE.next(T); if (T.over) return finish();
  snd('slide', { g: .3 }); draw(); say('info', opener(T.S)); JU.enter($('main'), { x: 30, y: 0 });
}
function hintAct() {
  const S = G.T && G.T.S; if (!S || !hintOn(S) || !$('ov').hidden) return;
  const h = CORE.hint(S); ST.hint('귀띔'); snd('chime', { g: .25 }); feel('press'); hud(); say('hint', '💡 ' + sub(h));
}
function finish() {
  const T = G.T, st = STAGES[T.id - 1], s = CORE.stars(T), old = db.best[T.id], tr = CORE.tries(T), pr = CORE.par(T), fresh = !db.cards[T.id];
  ST.end('clear', { points: s.n }); db.cards[T.id] = 1;
  if (!old || s.n > old.stars || (s.n === old.stars && tr < old.tries)) db.best[T.id] = { stars: s.n, tries: tr, t: Math.round(T.t / 1000) };
  save(); snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('clear'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: st.tone.concat('#fff'), speed: 480 });
  const nx = STAGES[T.id];
  ov('end', `<p class="over">${T.id}판 · ${esc(st.n)}</p><h2>풀었습니다</h2><p class="stars">${[s.a, s.b, s.c].map(x => `<span class="${x ? 'on' : ''}">★</span>`).join('')}</p>
<ul class="tally"><li class="${s.a ? 'on' : ''}">적은 시도 · ${tr} / 기준 ${pr}</li><li class="${s.b ? 'on' : ''}">귀띔 없이</li><li class="${s.c ? 'on' : ''}">시간 ${clk(T.t)} / ${clk(st.time * 1000)}</li></ul>
<h3>핵심직관 카드${fresh ? ' <em class="new">새로 얻음</em>' : ''}</h3>${cardHTML(T.id)}
<div class="row end">${nx ? `<button class="big" data-act="stage" data-id="${nx.id}" data-k="nexts">${nx.id}판 · ${esc(nx.n)}</button>` : `<button class="big" data-act="home" data-k="home">판 고르기</button>`}<button class="btn" data-act="stage" data-id="${T.id}" data-k="again">다시</button>${nx ? '<button class="btn" data-act="home" data-k="home">판 고르기</button>' : ''}</div>`);
  G.mode = 'end';
}

// ---------- 조작 ----------
const ACT = {
  stage: b => start(+b.dataset.id), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how, book,
  run: b => runM(b.dataset.m), ans: b => ans(b.dataset.c), dist: b => dist(b.dataset.d), next: nextRound, hint: hintAct,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!ST.open() && !(G.T && CORE.tries(G.T))) { ST.end('quit'); return title(); } ov('quit', '<h2>이 판을 그만둘까요?</h2><p class="lead">별과 카드는 판을 끝까지 풀어야 남습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!['run', 'ans', 'dist', 'next'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.mode === 'play') { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'play' || !$('ov').hidden) return;
  const S = G.T.S;
  if (/^[1-9]$/.test(k)) { const i = +k - 1; if (S.step === 'ask' && S.cands[i] && !S.crossed[S.cands[i]]) ans(S.cands[i]); else if (S.step === 'dist' && S.dist[i]) dist(S.dist[i].id); }
  else if (k === 'h' || k === 'H' || k === 'ㅗ') hintAct();
  else if (k === 'Enter' && S.step === 'done' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('button'))) { e.preventDefault(); nextRound(); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : `p${G.T.id}-${G.T.ri}-${G.T.S.step}-${G.guide}`,
  pick: (ls, ctx) => {
    if (ctx[0] === 'o') return ls.find(e => e.classList.contains('big')) || ls[0];
    if (ctx === 't') return ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0];
    if (G.guide) return ls.find(e => e.dataset.k === GUIDE[G.guide]) || ls[0];
    const S = G.T.S;
    if (S.step === 'done') return ls.find(e => e.dataset.act === 'next') || ls[0];
    if (S.step === 'dist') return ls.find(e => e.dataset.act === 'dist') || ls[0];
    if (S.kind === 'calc') return ls.find(e => e.dataset.act === 'ans') || ls[0];
    return ls.find(e => e.dataset.act === 'run' && !(e.dataset.m in S.runs)) || ls.find(e => e.dataset.act === 'ans') || ls[0];
  },
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#mach') ? 'mach' : e.closest('#cand') ? 'cand' : e.closest('#board') ? 'board' : e.closest('.foot') ? 'foot' : e.closest('#stages') ? 'stages' : '',
  wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : G.mode === 'play' ? $('main') : $('scrTitle'), swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); },
  back: () => !$('ov').hidden ? (fixed() ? null : ovClose) : null,
  on: {
    x: () => { if ($('ov').hidden && G.mode === 'play') hintAct(); },
    y: () => { if (!$('ov').hidden || G.mode !== 'play') return; const cur = PD.cur(), z = cur && cur.closest('#mach') ? 'cand' : 'mach'; if (!PD.jump(z)) PD.jump(z === 'cand' ? 'mach' : 'cand'); },
    plus: () => { if ($('ov').hidden) book(); },
    minus: () => { if ($('ov').hidden) how(); },
  },
});

// 시계: 화면이 보이고 창이 없고 첫 화면이 묻지 않는 동안만 간다
setInterval(() => {
  const now = performance.now(), dt = Math.min(1000, now - G.last); G.last = now;
  const T = G.T; if (G.mode !== 'play' || !T || T.over || document.hidden || !$('ov').hidden || PD.held()) return;
  T.t += dt; const s = Math.floor(T.t / 1000); if (s !== G.sec) { G.sec = s; hud(); }
}, 250);

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) start(+Q.get('go') || 1);
}
window.GB = { G, db: () => db, start, title, run: runM, ans, dist, next: nextRound, hint: hintAct, test: { how, book, finish, draw }, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
