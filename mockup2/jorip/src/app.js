/* 유전자 조립 공장 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 도해는 art.js(ART). */
const $ = id => document.getElementById(id);
const { esc, tx } = ART, { STAGES, CARDS, TYPES } = DATA, KEY = 'jorip.v1';
let db = { sound: true, buzz: true, aBelow: false, how: false, clear: {}, learn: {}, cards: {}, miss: {} };
const G = { mode: 'title', P: null, fin: null, sel: [], t0: 0, ms: 0, ovId: '', ovDone: null, busy: false, peek: false, tick: 0, learn: false, rung: 0, at: '', cur: null, lt: null };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), now = () => performance.now();
const OLD = Q.get('lv') === '2';      // 예전 흐름(판을 누르면 바로 시작 · 따라 풀기 없음). 원래 검사가 쓴다

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const open = id => id === 1 || Q.has('all') || !!db.clear[id - 1] || !!db.clear[id] || (!OLD && (!!db.learn[id - 1] || !!db.learn[id]));      // 앞 판을 풀거나 따라 풀면 다음 판이 열린다
const starTxt = b => b ? [0, 1, 2].map(i => i < b ? '★' : '☆').join('') : '';

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기 · A 누르기 · B 거두기 · X 코돈표 · Y 귀띔 · + 도감` : ''; }
function title() {
  G.mode = 'title'; G.P = null; G.fin = null; G.busy = false; clearInterval(G.tick); $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('stages').innerHTML = STAGES.map(S => { const on = open(S.id), c = db.clear[S.id], next = on && !c; return `<li><button class="stage${c ? ' done' : ''}${next ? ' next' : ''}" data-act="stage" data-id="${S.id}" data-k="stg${S.id}" ${on ? '' : 'disabled'} style="--a:${S.tone[0]};--b:${S.tone[1]}"><span class="no">${S.id}판</span><b>${esc(S.n)}${S.tag ? `<small>${esc(S.tag)}</small>` : ''}</b><em>${on ? esc(S.lead) : '앞 판을 풀면 열립니다'}</em><span class="rec">${c ? `<i>${starTxt(c.stars)}</i>${Math.round(c.ms / 1000)}초` : !OLD && db.learn[S.id] ? '<u class="lrn">따라 풂</u>' : ''}</span></button></li>`; }).join('');
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => ['card', 'end'].includes(G.ovId);      // 단추로 답해야 닫히는 창
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>작업 지시서를 받아 부품을 끼웁니다.</b> 가닥 · 염기 · 조각 · 코돈 · 보기를 누르면 기계가 다음 단계로 갑니다.</li>
<li><b>방향이 전부입니다.</b> RNA 중합효소는 주형 가닥을 3′→5′ 로 읽고 mRNA 를 5′→3′ 로 만듭니다. mRNA 는 비주형 가닥과 같고 T 만 U 입니다.</li>
<li><b>틀리면 왜 틀렸는지 한 줄로 알려 줍니다.</b> 한 단계에서 두 번 틀리면 귀띔이 저절로 열립니다.</li>
<li><b>별 셋:</b> 틀림 한 번까지 · 귀띔 없이 · 정한 시간 안. 1판은 화살표를 따라 하는 연습판입니다.</li>
<li><b>판을 풀면 핵심직관 카드</b>(지름길 한 줄 + 헷갈리는 것 비교표)가 도감에 모입니다.</li>${OLD ? '' : '<li><b>따라 풀기:</b> 판을 누르면 카드가 먼저 나옵니다. 따라 풀기는 풀이 석 줄을 적어 둔 예부터 시작해 갈수록 줄을 비웁니다. 별과 시간은 재지 않습니다.</li>'}</ol>
<p class="fine">자판: 방향키 · Enter · 숫자(보기) · A U G C T(염기) · H 귀띔 · K 코돈표 · Esc · 컨트롤러: A 누르기 · B 거두기 · X 코돈표 · Y 귀띔 · + 도감 · − 놀이법</p>
<div class="row acts"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
const cardHTML = (id, lock) => { const c = CARDS[id]; if (lock) return `<article class="kcard lock"><p class="over">${c.stage}판</p><h3>${esc(c.n)}</h3><p class="fine">${c.stage}판을 풀면 열립니다</p></article>`; return `<article class="kcard"><p class="over">${c.stage}판 · 핵심직관</p><h3>${esc(c.n)}</h3><p class="line">${tx(c.line)}</p><table><thead><tr><th>헷갈리는 것</th><th>가르는 기준</th><th>정답 쪽 신호</th></tr></thead><tbody>${c.rows.map(r => `<tr>${r.map(x => `<td>${tx(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></article>`; };
function book() {
  if (G.P && !G.P.done && !G.peek) { G.peek = true; G.P.help++; ST.hint('도감'); }      // 판 도중에 편 도감은 도움으로 센다
  const miss = Object.keys(db.miss).sort((a, b) => db.miss[b] - db.miss[a]).slice(0, 6).map(id => { for (const S of STAGES) for (const O of S.orders) for (const T of O.steps) if (T.id === id) return { S, T }; }).filter(Boolean);
  ov('book', `<h2>핵심직관 도감</h2><p class="lead">판을 풀 때마다 카드가 모입니다 · ${Object.keys(db.cards).length} / ${Object.keys(CARDS).length}</p><div class="kcards">${Object.keys(CARDS).map(id => cardHTML(id, !db.cards[id])).join('')}</div>
${miss.length ? `<h3>자주 틀린 자리</h3><ul class="facts">${miss.map(m => `<li class="hot"><b>${m.S.id}판</b> ${tx(m.T.q)} <em>— ${tx(m.T.hint)}</em></li>`).join('')}</ul>` : ''}
<div class="row acts"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
function codes() { ov('codes', `<h2>코돈표</h2><p class="lead">mRNA 코돈(5′→3′) · 첫째 글자는 줄, 둘째 글자는 칸, 셋째 글자는 칸 안</p>${ART.codes()}<div class="row acts"><button class="big" data-act="close" data-k="close">닫기</button></div>`); }
// 판 앞 창: 그 판의 카드를 먼저 보고 따라 풀기 · 혼자 풀기를 고른다
function intro(id) {
  if (!open(id)) return; const S = CORE.stage(id), c = db.clear[id], did = c || db.learn[id], n = S.orders.reduce((a, o) => a + o.steps.length, 0);
  ov('intro', `<p class="over">${S.id}판 · ${esc(S.n)}${S.tag ? ` · ${esc(S.tag)}` : ''}</p><h2>먼저 보는 카드</h2><p class="lead">${esc(S.lead)}</p>
<div class="kcards one">${S.cards.map(k => cardHTML(k)).join('')}</div>
<ul class="ways"><li><b>따라 풀기</b>단계 ${n}개를 시간을 재지 않고 풉니다. 단계마다 <em>풀이 석 줄</em>(어디를 볼까 · 풀이 · 답)이 붙습니다. 처음에는 다 적어 둔 예를 따라 누르고, 갈수록 줄이 비워집니다. 귀띔은 빈 줄을 하나씩 엽니다. 별은 없습니다.</li><li><b>혼자 풀기</b>같은 작업을 풀이 줄 없이 풉니다. 별 셋.${c ? ` 지난 기록 ${starTxt(c.stars)} · ${Math.round(c.ms / 1000)}초` : ''}</li></ul>
<div class="row acts"><button class="${did ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">따라 풀기</button><button class="${did ? 'big' : 'btn'}" data-act="solo" data-id="${id}" data-k="solo">혼자 풀기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.P && G.P.done ? title : null);      // 끝난 판 위에서 열었으면 닫을 때 첫 화면으로
}
function enter(id, learn) { $('ov').hidden = true; G.ovId = ''; if (db.how) return start(id, learn); db.how = true; save(); how(() => start(id, learn)); }      // 처음에는 놀이법부터

// ---------- 한 판 ----------
function start(id, learn) {
  $('ov').hidden = true; G.ovId = ''; G.P = CORE.newPlay(id); G.fin = null; G.sel = []; G.peek = false; G.busy = false; G.t0 = now(); G.mode = 'play';
  G.learn = !!learn; G.at = ''; G.cur = null; G.rung = 0; G.lt = { n: 0, ex: 0, self: 0, opened: 0 };
  ST.begin('jorip', { mode: G.learn ? '따라 풀기' : '판', name: CORE.stage(id).n, n: id });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; document.body.dataset.mode = 'play'; $('said').innerHTML = '';
  $('clock').hidden = G.learn; clearInterval(G.tick); if (!G.learn) { G.tick = setInterval(clock, 1000); clock(); }      // 따라 풀기는 시간을 재지 않는다
  draw(); if (G.learn) say('info', '따라 풀기입니다. 풀이 석 줄을 읽고 답을 누르세요. 갈수록 줄이 비워집니다.'); else if (id === 1 && (OLD || !db.learn[1])) say('info', '연습판입니다. 노란 화살표와 글을 따라 해 보세요.');
}
// 따라 풀기: 새 단계(붙이기는 새 염기)에 들어서면 처음에 적어 둘 줄 수를 정한다
function stepIn(P, T) {
  const k = `${P.o}.${P.s}.${P.sub.i}`; if (G.at === k) return; G.at = k; G.rung = CORE.fade(P);
  if (!G.cur || G.cur.id !== T.id) G.cur = { id: T.id, start: G.rung, wrong: 0, opened: 0 };
}
const SOLN = ['빈칸 셋', '빈칸 둘', '빈칸 하나', '풀어 둔 예'];
function solHTML(P) {
  const w = CORE.worked(P), r = G.rung, base = Math.min(r, CORE.fade(P)), rows = [['어디를 볼까', w.look], ['풀이', w.key], ['답', w.concl]];
  return `<div class="sol s${base}"><span class="st">${SOLN[base]}</span><ol>${rows.map(([n, t], i) => i < r ? `<li${i >= base ? ' class="hinted"' : ''}><b>${n}</b><span>${tx(t)}${i >= base ? '<em>귀띔</em>' : ''}</span></li>` : `<li class="off"><b>${n}</b><span><i>□ □ □</i>${i === r ? `<em>${i ? '' : '스스로 채워 보세요 · '}막히면 귀띔</em>` : ''}</span></li>`).join('')}</ol></div>`;
}
// 답에 표시(풀어 둔 예 · 연습판 화살표)
function mark(T, w) {
  const add = q => { const e = document.querySelector(q); if (e) e.classList.add('tut'); };
  if (T.kind === 'build' || T.kind === 'pick' || T.kind === 'mut') add(`#opts [data-v="${w}"]`);
  else if (T.kind === 'multi') w.forEach(i => add(`#opts [data-v="${i}"]`));
  else if (T.kind === 'segs') w.forEach(i => add(`#bench [data-k="sg${i}"]`));
  else if (T.kind === 'codon') (T.want === 'start' ? [w, w + 1, w + 2] : [w]).forEach(i => add(`#bench [data-k="${T.want === 'start' ? 'nt' : 'cd'}${i}"]`));
}
function clock() { if (G.mode !== 'play' || !G.P) return; const S = CORE.stage(G.P.sid), s = Math.round(((G.P.done ? G.ms : now() - G.t0)) / 1000); $('clock').innerHTML = `${s}초<i> / ${S.par}</i>`; $('clock').classList.toggle('over', s > S.par); }
function hud(S, oi) {
  $('where').innerHTML = `<b>${S.id}판</b> ${esc(S.n)}${S.tag ? ` · ${esc(S.tag)}` : ''}`;
  $('prog').innerHTML = `작업 ${Math.min(oi + 1, S.orders.length)} / ${S.orders.length} <i>${S.orders.map((o, i) => i < oi || (i === oi && G.fin) ? '●' : i === oi ? '◉' : '○').join('')}</i>`;
}
// 지금 단계(또는 다 된 작업)를 그린다
function draw() {
  const P = G.P; if (!P) return;
  const S = CORE.stage(P.sid), fin = G.fin, oi = fin ? fin.o : P.o, O = S.orders[oi], T = fin ? null : O.steps[P.s];
  if (G.learn && T) stepIn(P, T);
  const lead = G.learn ? G.rung >= CORE.RUNGS : !!O.tut && (OLD || !db.learn[P.sid]);      // 답에 표시하나: 따라 풀기는 석 줄이 다 열렸을 때 · 혼자 풀기는 연습판 첫 작업(따라 푼 적이 없을 때만)
  const c = { got: fin ? fin.got : P.got, i: P.sub.i, sel: G.sel, tut: lead && !fin, tight: G.learn && !fin };
  hud(S, oi);
  $('order').innerHTML = `작업 ${oi + 1} · ${esc(O.n)}`;
  $('bench').innerHTML = ART.fig(O, T, c);
  { const cur = document.querySelector('#bench .cx.pol'), box = cur && cur.closest('.dna');      // 아주 좁은 화면: 가닥이 옆으로 넘치면 중합효소 칸이 보이게 굴린다
    if (box && box.scrollWidth > box.clientWidth + 1) { const a = cur.getBoundingClientRect(), r = box.getBoundingClientRect(), m = 34; if (a.right + m > r.left + box.clientWidth) box.scrollLeft += a.right + m - r.left - box.clientWidth; else if (a.left - m < r.left) box.scrollLeft -= r.left - a.left + m; } }
  if (fin) {
    $('ask').innerHTML = `<h2 class="q ok">✓ 작업 완료</h2><p class="done">${tx(O.done)}</p>`;
    $('opts').innerHTML = `<button class="big" data-act="next" data-k="next">${P.done ? '판 끝내기' : '다음 작업'} ▶</button>`;
  } else {
    $('ask').innerHTML = `<h2 class="q">${tx(T.q)}</h2>${G.learn ? solHTML(P) : S.id === 1 && T.guide && (OLD || !db.learn[1]) ? `<p class="guide">${tx(T.guide)}</p>` : ''}`;
    $('opts').innerHTML = opts(O, T, c);
  }
  const w = !fin && c.tut ? CORE.want(P) : null;      // 연습판의 길잡이 화살표 · 풀어 둔 예의 답 표시
  if (w !== null) mark(T, w);
  document.querySelector('#hud [data-act="hint"]').disabled = G.learn && (!!fin || G.rung >= CORE.RUNGS); $('hintN').textContent = G.learn && !fin ? ` ${G.rung}/${CORE.RUNGS}` : '';      // 따라 풀기: 석 줄 가운데 몇 줄이 열렸나
  document.body.dataset.kind = fin ? 'fin' : T.kind; PD.sync();
}
function opts(O, T, c) {
  const k = (v, i) => `data-v="${v}" data-k="op${i}" data-opt="${i + 1}"`, n = i => `<kbd class="keyonly">${i + 1}</kbd>`;
  if (T.kind === 'build') return ['A', 'U', 'G', 'C', 'T'].map(x => `<button class="base b-${x}" data-act="base" data-v="${x}" data-k="b${x}">${x}<kbd class="keyonly">${x.toLowerCase()}</kbd></button>`).join('');
  if (T.kind === 'pick') return T.opts.map((o, i) => `<button class="opt${/[35]′-/.test(o.t) ? ' seq' : ''}" data-act="pick" ${k(i, i)}>${n(i)}${tx(o.t)}</button>`).join('');
  if (T.kind === 'mut') return TYPES.map((t, i) => `<button class="opt" data-act="pick" ${k(i, i)}>${n(i)}${t[1]}</button>`).join('');
  if (T.kind === 'segs') return `<button class="big" data-act="go" data-k="go" ${G.sel.length ? '' : 'disabled'}>✂ 자르기 · 고른 조각 ${G.sel.length}</button>`;
  if (T.kind === 'multi') return T.codons.map((cd, i) => `<button class="opt seq tog${G.sel.includes(i) ? ' on' : ''}" data-act="tog" ${k(i, i)}>${n(i)}${cd}${G.sel.includes(i) ? ' ✓' : ''}</button>`).join('') + `<button class="big" data-act="go" data-k="go" ${G.sel.length ? '' : 'disabled'}>확인</button>`;
  return '';      // 가닥 · 코돈은 작업대 위의 것을 누른다
}
function say(cls, html) { $('said').innerHTML = `<p class="${cls}">${html}</p>`; JU.enter($('said').firstChild, { y: 8 }); }
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2000); }
const ansText = (T, v) => T.kind === 'pick' ? T.opts[v] && T.opts[v].t : T.kind === 'mut' ? TYPES[v] && TYPES[v][1] : T.kind === 'strand' ? (v === 'top' ? '위 가닥' : '아래 가닥') : Array.isArray(v) ? v.map(i => (T.codons ? T.codons[i] : '조각 ' + (i + 1))).join(' · ') : String(v);
// 맞았을 때의 한 줄
function goodLine(O, T, v, r) {
  if (T.kind === 'strand') return '주형 가닥에 RNA 중합효소를 얹었습니다. +1 부터 읽습니다.';
  if (T.kind === 'build') { const L = CORE.layout(O.gene), i = r.built - 1; return `주형 ${L.read[i]} → ${L.mrna[i]}${r.step ? ' · mRNA 를 다 붙였습니다' : ''}`; }
  if (T.kind === 'segs') return '인트론 둘을 잘라 내고 엑손을 이었습니다.';
  if (T.kind === 'codon') return T.want === 'start' ? 'AUG — 여기서 Met 로 시작해 세 칸씩 읽습니다.' : '종결 코돈 — 여기서 멈춥니다. 아미노산은 넣지 않습니다.';
  if (T.kind === 'mut') { const o = CORE.mutInfo(DATA.LAB, T.m); return `${TYPES[v][1]} · 아미노산 ${o.mt.aa.length}개${o.type === 'inframe' ? ' · 틀은 그대로' : o.type === 'frameshift' ? ' · 뒤가 바뀌고 일찍 끝남' : ''}`; }
  if (T.kind === 'multi') return T.codons.filter((cd, i) => v.includes(i)).join(' · ') + ' — 이노신 하나로 셋을 읽습니다.';
  return tx(T.opts[v].t);
}
// 답 하나를 낸다
function give(v, el) {
  const P = G.P; if (!P || G.busy || G.fin || P.done || !$('ov').hidden) return;
  const S = CORE.stage(P.sid), O = S.orders[P.o], T = O.steps[P.s], helped = P.hinted || G.peek || (G.learn && G.rung > 0), r = CORE.answer(P, v), key = [['jr:' + T.id, `${S.id}판 · ${T.q}`]];
  if (!r.ok) {
    snd('thud', { g: .5 }); feel('wrong', { on: el }); if (el) JU.shake(el, { n: 5, d: 7 });
    ST.ask({ wrong: key, q: T.q, a: ansText(T, v) }); db.miss[T.id] = Math.min(9, (db.miss[T.id] || 0) + 1); save();
    say('bad', `<b>✗</b> ${tx(r.why)}${r.hint && !G.learn ? `<br><span class="hint">귀띔 · ${tx(r.hint)}</span>` : ''}`); if (r.hint && !G.learn) ST.hint('귀띔');
    if (T.kind === 'segs' || T.kind === 'multi') G.sel = [];
    if (G.learn) { if (G.cur) G.cur.wrong++; if (G.rung < CORE.RUNGS) { G.rung++; G.lt.opened++; if (G.cur) G.cur.opened++; } }      // 따라 풀기: 틀릴 때마다 빈 줄이 하나 저절로 열린다
    draw(); return;
  }
  if (r.step) { ST.ask({ right: key, hint: helped, q: T.q, a: ansText(T, v) }); if (!helped && db.miss[T.id]) { db.miss[T.id] -= .5; if (db.miss[T.id] <= 0) delete db.miss[T.id]; save(); } }
  if (G.learn && r.step) { const k = G.cur || { start: 0, wrong: 0, opened: 0 }; G.lt.n++; if (k.start >= CORE.RUNGS) G.lt.ex++; else if (!k.wrong && !k.opened) G.lt.self++; }      // 풀어 둔 예였나 · 빈칸을 귀띔 없이 한 번에 채웠나
  if (T.kind === 'build') snd('pluck', { f: JU.note(3 + r.built), g: .26 }); else if (T.kind === 'segs') snd('snap', { g: .4 }); else snd('wood', { g: .28 });
  feel(T.kind === 'segs' ? 'cut' : 'click', { on: el });
  say('good', `<b>✓</b> ${goodLine(O, T, v, r)}`); G.sel = [];
  if (r.order) { G.fin = P.prev; if (P.done) G.ms = now() - G.t0; setTimeout(() => { snd('run', { notes: [5, 7, 9], g: .14 }); feel('ship'); }, JU.fast ? 0 : 120); }
  draw();
  if (r.order) { const b = document.querySelector('#bench'); if (b) JU.enter(b, { y: 10, s: .98 }); }
}
function nextOrder() { if (!G.fin) return; G.fin = null; if (G.P.done) return finish(); $('said').innerHTML = ''; draw(); }
function finish() {
  if (G.learn) return learnEnd();
  const P = G.P, S = CORE.stage(P.sid), st = CORE.stars(P, G.ms), n = st.filter(Boolean).length, old = db.clear[S.id];
  clearInterval(G.tick); clock(); ST.end('clear', { points: n });
  if (!old || n > old.stars || (n === old.stars && G.ms < old.ms)) db.clear[S.id] = { stars: n, wrong: P.wrong, help: P.help, ms: Math.round(G.ms) };
  const fresh = S.cards.filter(id => !db.cards[id]); S.cards.forEach(id => { db.cards[id] = 1; }); save();
  snd('run', { notes: [5, 7, 9, 12, 14], g: .18 }); feel('clear'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: S.tone.concat('#fff') });
  ov('card', `<p class="over">${S.id}판 · ${esc(S.n)} · 핵심직관 카드${fresh.length ? ' · 새로 얻음' : ''}</p><div class="kcards one">${S.cards.map(id => cardHTML(id)).join('')}</div><div class="row acts"><button class="big" data-act="cardOk" data-k="cardOk">도감에 넣기</button></div>`);
}
function ending() {
  const P = G.P, S = CORE.stage(P.sid), st = CORE.stars(P, G.ms), nx = STAGES.find(x => x.id === S.id + 1), miss = Object.keys(P.miss);
  const why = [`틀림 ${P.wrong}번(한 번까지)`, `귀띔 · 도감 ${P.help}번(없이)`, `${Math.round(G.ms / 1000)}초(${S.par}초 안)`];
  const rows = miss.map(id => S.orders.flatMap(o => o.steps).find(t => t.id === id)).filter(Boolean);
  ov('end', `<p class="over">${S.id}판 · ${esc(S.n)}</p><h2>판을 풀었습니다</h2><p class="stars">${st.map(b => `<i class="${b ? 'on' : ''}">★</i>`).join('')}</p><ul class="crit">${st.map((b, i) => `<li class="${b ? 'on' : ''}">${b ? '★' : '☆'} ${why[i]}</li>`).join('')}</ul>
${rows.length ? `<h3>틀린 자리</h3><ul class="facts">${rows.map(t => `<li class="hot">${tx(t.q)} <em>— ${tx(t.hint)}</em></li>`).join('')}</ul>` : '<p class="fine">한 번도 틀리지 않았습니다.</p>'}
<div class="row acts">${nx ? `<button class="big" data-act="stage" data-id="${nx.id}" data-k="nextS">${nx.id}판 ${esc(nx.n)} ▶</button>` : ''}<button class="${nx ? 'btn' : 'big'}" data-act="${OLD ? 'stage' : 'solo'}" data-id="${S.id}" data-k="again">다시 하기</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}
// 따라 풀기의 끝: 별 없음 · 카드는 도감에 · 다음 판이 열린다
function learnEnd() {
  const P = G.P, S = CORE.stage(P.sid), nx = STAGES.find(x => x.id === S.id + 1), t = G.lt;
  clearInterval(G.tick); ST.end('clear', { points: 0 });
  db.learn[S.id] = 1; S.cards.forEach(id => { db.cards[id] = 1; }); save();
  snd('run', { notes: [5, 7, 9, 12], g: .16 }); feel('clear');
  ov('end', `<p class="over">${S.id}판 · ${esc(S.n)}</p><h2>따라 풀기 끝</h2><p class="lead">단계 ${t.n}개 · 풀어 둔 예 ${t.ex}개 · 빈칸을 귀띔 없이 한 번에 채운 것 ${t.self}개 · 귀띔으로 연 줄 ${t.opened}줄</p><p class="fine">이제 풀이 줄 없이 혼자 풉니다. 막히면 언제든 다시 따라 풀 수 있습니다.</p>
<div class="kcards one">${S.cards.map(id => cardHTML(id)).join('')}</div>
<div class="row acts"><button class="big" data-act="solo" data-id="${S.id}" data-k="solo">혼자 풀기</button>${nx ? `<button class="btn" data-act="stage" data-id="${nx.id}" data-k="nextS">${nx.id}판 ${esc(nx.n)} ▶</button>` : ''}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
}
// 따라 풀기의 귀띔: 빈 줄을 하나 연다(어디를 볼까 → 풀이 → 답)
function climb() { const P = G.P; if (!P || G.fin || P.done || G.rung >= CORE.RUNGS) return; G.rung++; G.lt.opened++; if (G.cur) G.cur.opened++; ST.hint('귀띔'); snd('bell', { g: .2 }); feel('tap'); draw(); }
function hint() { const P = G.P; if (!P || G.fin || P.done) return; if (G.learn) return climb(); const h = CORE.hint(P); ST.hint('귀띔'); snd('bell', { g: .2 }); feel('tap'); say('info', `<b>귀띔</b> · ${tx(h)}`); }

// ---------- 조작 ----------
const ACT = {
  stage: b => OLD ? enter(+b.dataset.id) : intro(+b.dataset.id), solo: b => enter(+b.dataset.id), learn: b => enter(+b.dataset.id, true),      // 판을 누르면 카드 먼저(예전 흐름은 바로 시작)
  close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), bookAll: book, book, codes,
  strand: b => give(b.dataset.v, b), base: b => give(b.dataset.v, b), pick: b => give(+b.dataset.v, b),
  nt: b => give(+b.dataset.v, b), cod: b => give(+b.dataset.v, b),
  seg: b => { const i = +b.dataset.v; G.sel = G.sel.includes(i) ? G.sel.filter(x => x !== i) : G.sel.concat(i); snd('tick', { g: .2 }); feel('tap', { on: b }); draw(); },
  tog: b => ACT.seg(b), go: b => { if (G.sel.length) give(G.sel.slice().sort((a, c) => a - c), b); },
  next: nextOrder, cardOk: () => { $('ov').hidden = true; G.ovId = ''; ending(); }, hint,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!ST.open() || (G.P && G.P.done)) { if (G.P && !G.P.done) ST.end('quit'); return title(); } ov('quit', '<h2>그만둘까요?</h2><p class="lead">이 판은 처음부터 다시 합니다.</p><div class="row acts"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
const QUIET = ['strand', 'base', 'pick', 'nt', 'cod', 'seg', 'tog', 'go'];      // 제 소리를 내는 단추
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!QUIET.includes(b.dataset.act)) { snd('wood', { g: .2 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const unsel = () => { G.sel = []; draw(); };
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.sel.length) { e.preventDefault(); unsel(); } else if (G.mode === 'play') { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'play' || !$('ov').hidden || e.repeat) return;
  const low = k.toLowerCase();
  if (/^[1-9]$/.test(k)) { const b = document.querySelector(`#scrGame [data-opt="${k}"]`); if (b && !b.disabled) b.click(); }
  else if (document.body.dataset.kind === 'build' && 'augct'.includes(low) && low) { const b = document.querySelector(`#opts [data-v="${low.toUpperCase()}"]`); if (b) b.click(); }
  else if (low === 'h' || k === 'ㅗ') hint(); else if (low === 'k' || k === 'ㅏ') codes();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl,
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : G.fin ? 'f' + G.fin.o : G.P ? `p${G.P.o}.${G.P.s}` : 'p',
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0] : ctx[0] === 'f' ? ls.find(e => e.dataset.act === 'next') || ls[0] : ls.find(e => e.closest('#opts') && !e.disabled && e.dataset.act !== 'go') || ls.find(e => e.closest('#bench')) || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#bench') ? 'bench' : e.closest('#opts') ? 'opts' : e.closest('.foot') ? 'foot' : e.closest('#stages') ? 'stages' : '',
  wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => JU.unlock(),
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : fixed() ? PD.wait : ovClose) : G.sel.length ? unsel : null,
  on: { x: () => { if ($('ov').hidden) codes(); }, y: () => { if ($('ov').hidden && G.mode === 'play') hint(); }, plus: () => { if ($('ov').hidden) book(); }, minus: () => { if ($('ov').hidden) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) start(+Q.get('go') || 1, Q.has('learn'));
}
window.JR = { G, db: () => db, start, title, give, draw, next: nextOrder, test: { finish, ending, how, book, codes, hint }, CORE, DATA, OLD, intro, enter, climb };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
