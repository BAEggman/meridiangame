/* 세포 상성전 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/²⁺/g, '<sup>2+</sup>').replace(/³⁻/g, '<sup>3−</sup>').replace(/⁻/g, '<sup>−</sup>').replace(/⁺/g, '<sup>+</sup>');      // 글꼴에 없는 위 글자를 태그로
const { SLOT, ABBR, BUNDLES, GYMS, INTENT, line } = DATA, KEY = 'sangseong.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, how: false, guided: false, clear: {}, miss: {}, seen: {}, cards: {}, caught: {}, learn: {} };
const G = { run: null, B: null, mode: 'title', ovId: '', ovDone: null, busy: false, peek: false, help: false, guide: false, t0: 0, msgs: [], pendWrong: null, tally: null, drill: null };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const OLD = Q.get('lv') === '2';      // 예전 흐름(도장 소개 → 도전 · 허수아비 수련 없음). 검사(test/ui.cjs)가 쓴다
const short = b => BUNDLES[b].n.split(':')[0];
// 허수아비 수련(따라 풀기)의 조각: 결마다 하나 + 끝의 「섞어서」. db.learn[도장][조각] = 1 이면 끝낸 것
const partsOf = id => GYMS[id - 1].b.length + 1;
const partDone = (id, j) => !!(db.learn[id] && db.learn[id][j]);
const partsDone = id => { let n = 0; for (let j = 0; j < partsOf(id); j++) if (partDone(id, j)) n++; return n; };
const learned = id => partsDone(id) === partsOf(id);
const firstPart = id => { for (let j = 0; j < partsOf(id); j++) if (!partDone(id, j)) return j; return 0; };
const mvName = (b, m) => BUNDLES[b].mv[m];
const gymOf = id => GYMS[id - 1];
const slotOfB = (g, b) => gymOf(g).b.indexOf(b);
const mark = (g, b) => { const s = SLOT[slotOfB(g, b)]; return `<span class="mk" style="--c:${s.c}">${s.s}</span>`; };
const keyOf = id => 'ss:' + id, textOf = id => { const l = line(id); return `${l.o} → ${mvName(l.b, l.a)}`; };
// 줄마다 틀린 정도. 틀리면 하나 오르고 맞히면 조금씩 내려간다(도감의 붉은 표 · 다음 판의 차례가 본다)
const err = id => { db.miss[id] = Math.min(6, (db.miss[id] || 0) + 1); save(); }, fit = id => { if (!db.miss[id]) return; db.miss[id] = Math.round((db.miss[id] - .34) * 100) / 100; if (db.miss[id] < .1) delete db.miss[id]; save(); };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), wait = ms => JU.wait(ms);
// 약어 풀이: 글 속에 나온 약어를 찾아 「OTC = 오르니틴 …」 으로
function gloss(txt, max) {
  const out = [], keys = Object.keys(ABBR).sort((a, b) => b.length - a.length); let t = ' ' + txt + ' ';
  for (const k of keys) { const i = t.indexOf(k); if (i < 0) continue; const pre = t[i - 1], post = t[i + k.length]; if (/[A-Za-z0-9]/.test(pre || '') || /[A-Za-z]/.test(post || '')) continue; out.push(k); t = t.split(k).join(' '); }
  return out.slice(0, max || 9).map(k => `<span><b>${chem(k)}</b> ${esc(ABBR[k])}</span>`).join('');
}

// ---------- 음악 ----------
const TUNE = [[5, 0, 7, 0, 8, 0, 7, 5, 3, 0, 5, 0, 7, 0, 0, 0], [5, 0, 8, 0, 10, 0, 8, 7, 5, 0, 7, 0, 5, 0, 0, 0], [3, 0, 5, 0, 7, 0, 5, 3, 2, 0, 3, 0, 5, 0, 0, 0], [7, 8, 10, 0, 12, 0, 10, 8, 7, 0, 5, 0, 7, 0, 0, 0]], BASS = [0, -2, 1, -1];
function band(A, t, i) {
  const b = i % 16, bar = Math.floor(i / 16), m = TUNE[[0, 1, 0, 2, 0, 1, 3, 2][bar % 8]][b], play = G.mode === 'fight', boss = G.B && G.B.ft.boss, v = G.run ? .8 : .6;
  if (m) JU.osc(A, t, { f: JU.note(m), dur: .26, g: .045 * v, a: .004, type: 'triangle' });
  if (b % 4 === 0) JU.osc(A, t, { f: JU.note(BASS[bar % 4] - 5), dur: .34, g: .07 * v, a: .004, type: 'triangle', lp: 620 });
  if (play) { if (b % 8 === 0) JU.osc(A, t, { f: 110, f2: 52, glide: .06, dur: .15, g: .1, a: .002, drive: 1.5 }); if (b % 8 === 4) JU.nz(A, t, { f: 1700, dur: .05, g: .04, q: .8 }); if (boss && b % 2 === 1) JU.nz(A, t, { type: 'highpass', f: 7000, dur: .02, g: .014 }); }
}
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 4 * 100); } else JU.bed.stop(); }

// ---------- 핵심직관 카드 ----------
// 지름길 한 줄 · 비교표(헷갈리는 같은 계열) · 도해 · 약어 풀이. hot = 붉게 칠할 비교표 줄
function rowOf(l) { const b = BUNDLES[l.b], words = [l.a, ...l.f].map(m => b.mv[m]).join(' ').split(/[\s()·]+/).filter(w => w.length >= 2); let best = -1, bs = 0; b.rows.forEach((r, i) => { const t = r.join(' '), s = words.filter(w => t.includes(w)).length; if (s > bs) { bs = s; best = i; } }); return best; }
function kcard(no, o) {
  o = o || {}; const b = BUNDLES[no], g = GYMS.find(x => x.b.includes(no)), s = SLOT[g.b.indexOf(no)], txt = [b.cut, ...b.rows.flat(), ...b.ln.map(l => l.o)].join(' ');
  return `<article class="kc" style="--c:${s.c};--d:${s.d}"><header><i class="mini">${ART.mon(no, g.b.indexOf(no))}</i><span><em>묶음 ${no} · ${esc(b.mon)}</em><b>${chem(b.n)}</b></span></header>
<p class="cut">${chem(b.cut)}</p>
<table><thead><tr><th>헷갈리는 것</th><th>가르는 기준</th><th>정답 쪽 신호</th></tr></thead><tbody>${b.rows.map((r, i) => `<tr class="${o.hot === i ? 'hot' : ''}">${r.map(c => `<td>${chem(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
${o.pic === false ? '' : ART.dia(no)}${o.gloss === false ? '' : `<p class="abbr">${gloss(txt, 8)}</p>`}</article>`;
}
const lockCard = no => { const b = BUNDLES[no], g = GYMS.find(x => x.b.includes(no)); return `<article class="kc lock"><header><span><em>묶음 ${no}</em><b>${chem(b.n)}</b></span></header><p class="fine">${esc(g.n)}에서 이 결의 관찰을 처음 맞히면 열립니다</p></article>`; };

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기 · A 누르기 · B 닫기 · + 도감 · − 놀이법` : ''; }
const opened = i => i === 0 || db.clear[i] || (!OLD && learned(i)) || Q.has('all');      // 앞 도장을 깨면(수련만 다 끝내도) 다음이 열린다
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function title() {
  G.run = null; G.B = null; G.drill = null; G.mode = 'title'; G.busy = false; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('gyms').innerHTML = GYMS.map((g, i) => { const c = db.clear[g.id], on = opened(i); return `<li><button class="gym${c ? ' done' : ''}${on && !c ? ' next' : ''}" data-act="gym" data-id="${g.id}" data-k="g${g.id}" ${on ? '' : 'disabled'} style="--t:${g.tone}"><span class="no">${g.id}</span><b>${esc(g.n)}</b><span class="types">${g.b.map((b, j) => `<i class="tm" style="--c:${SLOT[j].c}">${ART.mon(b, j)}</i>`).join('')}</span><em>${on ? esc(g.lead) : '앞 도장을 깨면 열립니다'}</em><span class="rec">${c ? starTxt(c.stars) : !OLD && on && partsDone(g.id) ? (learned(g.id) ? '따라 풂' : `수련 ${partsDone(g.id)}/${partsOf(g.id)}`) : on ? (i === 0 ? '연습' : '도전') : '잠김'}</span></button></li>`; }).join('');
  toggles(); music(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => ['fork', 'end'].includes(G.ovId);      // B · Esc 로 닫히지 않는 창(단추로 답해야 한다)
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>상대는 관찰 하나를 띱니다.</b> 예: 「Km↑ · Vmax 그대로」. 관찰의 색과 모양(● ▲ ■ ◆)은 그 관찰을 아는 내 정령의 결입니다.</li>
<li><b>결이 맞는 정령의 기술 넷 가운데 맞는 것을 누르세요.</b> 맞으면 <em class="g">정곡</em>(피해 20) — 관찰이 깨지고 다음 관찰이 나옵니다.</li>
<li>같은 계열의 틀린 기술은 <em class="r">헛짚음</em>(피해 5). 지름길 한 줄과 비교표를 보여 주고, 맞는 기술이 빛납니다. 그 줄은 곧 다시 나옵니다.</li>
<li><b>결이 다르면 기술이 안 듭니다.</b> 아래 「바꿔 내기」로 정령을 바꾸세요(턴을 씁니다 · 상대가 새로 나온 첫 턴은 공짜). 아니면 들이받기(피해 5).</li>
<li><b>상대가 할 일이 미리 보입니다.</b> 치기 · 세게 치기(세 배) · 웅크리기(이번 턴엔 정답도 반만 들고 관찰이 안 깨짐) · 관찰 바꾸기. 웅크린 턴은 바꾸거나 회복약을 먹을 틈입니다.</li>
<li>기술마다 쓸 수 있는 횟수가 있고 체력과 함께 도장 끝까지 이어집니다. 배틀 사이에 <b>쉼터</b>(체력) · <b>샘</b>(기술 횟수) · <b>상자</b>(회복약) 가운데 하나를 고릅니다.</li>
<li>도장마다 배틀 넷(사범까지). 깨면 그 결들의 <b>핵심직관 카드</b>가 도감에 모입니다. 배틀 중에 도감을 펴면 그 배틀의 정답은 「도움 받음」입니다.</li>${OLD ? '' : '<li><b>처음이면 「허수아비 수련」부터.</b> 치지 않는 허수아비를 상대로, 줄마다 빛나는 기술로 배운 뒤 두세 수 뒤에 빛 없이 다시 맞힙니다. 별은 없습니다.</li>'}</ol>
<p class="fine">자판: 1 ~ 4 기술 · 5 들이받기 · 6 회복약 · 7 · 8 · 9 바꿔 내기 · Esc 닫기</p>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
const cutsHTML = g => `<ul class="cuts">${g.b.map((b, j) => `<li style="--c:${SLOT[j].c}"><i class="tm">${ART.mon(b, j)}</i><span class="tx"><em><span class="mk" style="--c:${SLOT[j].c}">${SLOT[j].s}</span> ${esc(BUNDLES[b].mon)} · ${chem(short(b))}</em><b>${chem(BUNDLES[b].cut)}</b></span></li>`).join('')}</ul>`;
const partName = (g, j) => j < g.b.length ? `<span class="mk" style="--c:${SLOT[j].c}">${SLOT[j].s}</span> ${esc(BUNDLES[g.b[j]].mon)}` : '섞어서';
// 도장 앞 창: 결마다의 지름길 한 줄을 먼저 보이고, 허수아비 수련(따라 풀기) · 도전(혼자 풀기)을 고른다(?lv=2 는 예전 소개 창)
function intro(id) {
  const g = gymOf(id), c = db.clear[id], did = learned(id) || c, np = partsOf(id);
  if (!OLD) return ov('intro', `<p class="over">${id}번째 도장 · ${esc(g.n)}</p><h2>먼저 보는 카드</h2><p class="lead">이 도장의 결 ${g.b.length}개와 지름길 한 줄. 카드 전체는 수련에서 결마다 먼저 나옵니다.</p>${cutsHTML(g)}
<ul class="ways"><li><b>따라 풀기 · 허수아비 수련</b>치지 않는 허수아비를 상대로 결 하나씩 익힙니다. 줄마다 빛나는 기술로 한 번 배우고, 두세 수 뒤에 빛 없이 다시 맞힙니다. 마지막은 모든 결을 섞어서. 별은 없습니다.</li><li><b>혼자 풀기 · 도전</b>배틀 넷(수련생 · 조교 · 선배 · 사범 ${esc(g.boss)}). 별 셋.${c ? ` 지난 기록 ${starTxt(c.stars)}` : ''}</li></ul>
<div class="parts"><span>수련 고르기</span>${Array.from({ length: np }, (x, j) => `<button class="pt${partDone(id, j) ? ' done' : ''}" data-act="drill" data-id="${id}" data-part="${j}" data-k="dp${j}">${partName(g, j)}${partDone(id, j) ? ' ✓' : ''}</button>`).join('')}</div>
<div class="row end"><button class="${did ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">허수아비 수련</button><button class="${did ? 'big' : 'btn'}" data-act="go" data-id="${id}" data-k="go">도전</button><button class="btn" data-act="bookOf" data-id="${id}" data-k="peek">카드 자세히</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.mode === 'end' ? title : null);      // 끝난 판 위에서 열었으면 닫을 때 첫 화면으로
  ov('intro', `<p class="over">${id}번째 도장</p><h2>${esc(g.n)}</h2><p class="lead">${esc(g.lead)}</p>
<ul class="team">${g.b.map((b, j) => `<li style="--c:${SLOT[j].c}"><i class="tm">${ART.mon(b, j)}</i><span class="tx"><b>${esc(BUNDLES[b].mon)}</b><em><span class="mk" style="--c:${SLOT[j].c}">${SLOT[j].s}</span> ${chem(BUNDLES[b].n)}</em></span></li>`).join('')}</ul>
<p class="fine">배틀 넷: 수련생 · 조교 · 선배 · 사범 ${esc(g.boss)}. ${g.b.length === 4 ? '이곳은 정령 넷이 함께 갑니다. ' : ''}${id === 1 ? '첫 배틀은 따라 하는 연습입니다.' : ''}${c ? ` 지난 기록 ${starTxt(c.stars)}` : ''}</p>
<div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">도전</button><button class="btn" data-act="bookOf" data-id="${id}" data-k="peek">카드 미리 보기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`);
}
// 도감: 핵심직관 카드 · 잡은 상대 · 자주 틀린 줄
function book(tab, gym) {
  if (G.mode === 'fight' && !G.peek) { G.peek = true; G.help = true; ST.hint('도감'); }
  tab = tab || 'cards'; G.bookTab = tab; G.bookGym = gym || 0;
  const gs = gym ? [gymOf(gym)] : GYMS;
  let body = '';
  if (tab === 'cards') body = gs.map(g => `<section><h3>${g.id} · ${esc(g.n)}</h3><div class="kcs">${g.b.map(no => db.cards[no] || Q.has('all') || gym ? kcard(no) : lockCard(no)).join('')}</div></section>`).join('');
  else if (tab === 'foes') { const ks = Object.keys(db.caught); body = ks.length ? `<ul class="caught">${ks.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p class="fine">아직 쓰러뜨린 상대가 없습니다.</p>'; }
  else { const ks = Object.keys(db.miss).filter(id => line(id)).sort((a, b) => db.miss[b] - db.miss[a]); body = ks.length ? `<ul class="facts">${ks.map(id => { const l = line(id); return `<li class="hot"><b>${chem(l.o)}</b> → ${chem(mvName(l.b, l.a))}<span>${chem(l.w)}</span></li>`; }).join('')}</ul>` : '<p class="fine">요즘 틀린 줄이 없습니다.</p>'; }
  ov('book', `<h2>도감</h2><div class="row tabs">${[['cards', '핵심직관 카드'], ['foes', `잡은 상대 ${Object.keys(db.caught).length}`], ['miss', `자주 틀린 줄 ${Object.keys(db.miss).length}`]].map(([k, n]) => `<button class="pill${k === tab ? ' on' : ''}" data-act="tab" data-tab="${k}" data-k="tab-${k}">${n}</button>`).join('')}</div>${G.mode === 'fight' && !G.drill ? '<p class="fine">배틀 중에 펴서 이 배틀의 정답은 「도움 받음」으로 적힙니다.</p>' : ''}<div class="bookBody">${body}</div><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 도장 ----------
function start(id) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; G.drill = null; if (ST.open()) ST.end('quit');
  G.run = CORE.newRun(id, Math.floor(Math.random() * 2 ** 31), { miss: db.miss, seen: db.seen }); G.help = false; G.t0 = performance.now(); G.tally = { first: [], cards: [], miss: new Set() };
  ST.begin('sangseong', { mode: '도장', name: gymOf(id).n, n: id });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; fight();
}
function fight() {
  const run = G.run; G.B = CORE.battle(run, Math.floor(Math.random() * 2 ** 31)); G.mode = 'fight'; G.peek = false; G.busy = false; G.msgs = []; G.pendWrong = null;
  G.guide = G.B.practice && !db.guided;
  document.body.dataset.mode = 'fight'; $('scrGame').style.setProperty('--t', gymOf(run.gym).tone);
  snd('drum', { g: .5 }); music(); G.B.take();
  msg('info', `<b>${esc(G.B.ft.n)}</b> — 상대 ${G.B.ft.foes.length}`);
  render(); JU.enter($('foeBox'), { x: 40 }); JU.enter($('meBox'), { x: -40 });
}
// ---------- 허수아비 수련(따라 풀기) ----------
// 수련 앞 창의 몸: 결 하나의 수련이면 그 결의 카드를 먼저, 「섞어서」면 하는 법과 지름길들
function partHTML(id, part) {
  const g = gymOf(id), n = CORE.drillPlan(id, part, 1).length;
  if (part < g.b.length) return `${kcard(g.b[part])}<p class="fine">허수아비는 치지 않습니다. 줄마다 빛나는 기술로 한 번 배우고, 두세 수 뒤에 빛 없이 다시 맞힙니다(줄 ${BUNDLES[g.b[part]].ln.length}개 · ${n}수).</p>`;
  return `<p class="lead">이 도장의 모든 줄이 결마다 두세 줄씩 섞여 나옵니다. 빛나는 기술은 없습니다(${n}수).</p>
<ul class="ways"><li><b>바꿔 내기</b>관찰의 색 · 모양(${g.b.map((b, j) => SLOT[j].s).join(' ')})이 내 정령과 다르면 기술이 안 듭니다. 「바꿔 내기」에서 같은 결의 정령을 고르세요. 수련에서는 턴을 쓰지 않습니다.</li><li><b>틀리면</b>까닭과 카드가 나오고, 그 줄은 두 줄 뒤에 다시 나옵니다.</li></ul>${cutsHTML(g)}`;
}
function drillCard(id, part) {
  const g = gymOf(id);
  ov('dcard', `<p class="over">${id}. ${esc(g.n)} · 수련 ${part + 1} / ${partsOf(id)}</p><h2>${part < g.b.length ? '먼저 보는 카드' : '섞어 수련'}</h2>${partHTML(id, part)}
<div class="row end"><button class="big" data-act="drillGo" data-id="${id}" data-part="${part}" data-k="dgo">수련 시작</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.mode === 'end' ? title : null);
}
function drillGo(id, part) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (ST.open()) ST.end('quit');
  const g = gymOf(id), mix = part >= g.b.length, seed = Math.floor(Math.random() * 2 ** 31);
  G.run = CORE.newRun(id, seed, { miss: db.miss, seen: db.seen }); G.drill = { id, part, mix }; G.help = false; G.t0 = performance.now(); G.tally = { first: [], cards: [], miss: new Set() };
  ST.begin('sangseong', { mode: '수련', name: g.n + ' · ' + (mix ? '섞어서' : BUNDLES[g.b[part]].mon), n: id });
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  G.B = CORE.drill(G.run, CORE.drillPlan(id, part, seed), { seed, mix }); G.mode = 'fight'; G.peek = false; G.busy = false; G.msgs = []; G.pendWrong = null; G.guide = false;
  document.body.dataset.mode = 'fight'; $('scrGame').style.setProperty('--t', g.tone);
  snd('drum', { g: .4 }); music(); G.B.take();
  render(); JU.enter($('foeBox'), { x: 40 }); JU.enter($('meBox'), { x: -40 });
}
// 수련 한 조각을 끝냈다: 남기고, 다음 조각의 카드를 바로 보인다. 마지막(섞어서)이면 수련 끝 창
function drillWon() {
  const { id, part } = G.drill, g = gymOf(id), B = G.B, np = partsOf(id), mix = part >= g.b.length;
  snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('good'); ST.end('clear', { points: 0 });
  (db.learn[id] = db.learn[id] || {})[part] = 1; if (!mix) db.cards[g.b[part]] = 1; if (id === 1 && learned(1)) db.guided = true; save();      // 1번 도장의 수련을 다 끝냈으면 도전의 첫 배틀에서 따라 하기 화살표를 띄우지 않는다
  G.mode = 'end'; G.busy = false;
  const sum = `빛 없이 한 번에 맞힌 줄 ${B.clean} / ${B.total}`, missed = [...G.tally.miss].slice(0, 8);
  const missHTML = missed.length ? `<h3>헷갈린 줄</h3><ul class="facts">${missed.map(x => { const l = line(x); return `<li class="hot"><b>${chem(l.o)}</b> → ${chem(mvName(l.b, l.a))}</li>`; }).join('')}</ul>` : '';
  if (part + 1 < np) return ov('dnext', `<p class="over">${id}. ${esc(g.n)} · 수련 ${part + 1} / ${np} 끝</p><h2>${esc(BUNDLES[g.b[part]].mon)} 수련 끝</h2><p class="lead">${sum}</p>${missHTML}
<h3>다음 수련 ${part + 2} / ${np}: ${partName(g, part + 1)}${part + 1 < g.b.length ? ' — 먼저 보는 카드' : ''}</h3>${partHTML(id, part + 1)}
<div class="row end"><button class="big" data-act="drillGo" data-id="${id}" data-part="${part + 1}" data-k="dgo">이어서 수련</button><button class="btn" data-act="home" data-k="home">여기까지</button></div>`, title);
  const nextG = GYMS[id];
  ov('end', `<p class="over">${esc(g.n)}</p><h2>허수아비 수련 끝</h2><p class="lead">섞어 수련에서 ${sum}</p>
<p class="fine">이제 도전에서 배틀 넷을 혼자 풉니다. 헷갈린 줄은 도전에서 먼저 나옵니다. 막히면 언제든 다시 수련할 수 있습니다.</p>${missHTML}${cutsHTML(g)}
<div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">도전</button>${nextG ? `<button class="btn" data-act="next" data-id="${nextG.id}" data-k="nextg">${nextG.id}. ${esc(nextG.n)}</button>` : ''}<button class="btn" data-act="home" data-k="home">지도</button></div>`);
}
function steps() {
  if (G.drill) { const g = gymOf(G.drill.id); $('steps').innerHTML = Array.from({ length: partsOf(g.id) }, (x, j) => `<span class="st${j === G.drill.part ? ' now' : partDone(g.id, j) ? ' done' : ''}" title="수련 ${j + 1}">${j < g.b.length ? SLOT[j].s : '섞'}</span>`).join(''); return; }
  const r = G.run, F = DATA.fights(gymOf(r.gym)); $('steps').innerHTML = F.map((f, i) => `<span class="st${i < r.step ? ' done' : i === r.step ? ' now' : ''}" title="${esc(f.n)}">${i === 3 ? '사범' : i + 1}</span>`).join(''); }
function hud() {
  const r = G.run, g = gymOf(r.gym);
  $('where').innerHTML = `<b>${g.id}</b> ${G.drill ? '허수아비 수련' : esc(g.n)}`; steps();
  $('potChip').hidden = !!G.drill; $('potChip').innerHTML = `${ART.icon.pot} 회복약 ${r.pots}`;
}
const bar = (hp, max, cls) => `<span class="bar ${cls || ''}${hp <= max * .3 ? ' low' : ''}"><i style="width:${Math.max(0, 100 * hp / max)}%"></i><span>${hp} / ${max}</span></span>`;
function render() {
  const B = G.B, run = G.run; if (!B) return; hud();
  const me = B.me(), l = B.obs(), slot = l ? B.slotOf(l.id) : -1, mySlot = slotOfB(run.gym, me.b), P = B.panel(), it = B.intent(), f = B.foe;
  $('meBox').innerHTML = `<i class="art">${ART.mon(me.b, mySlot)}</i><div class="info"><b class="nm">${esc(BUNDLES[me.b].mon)}</b><em>${mark(run.gym, me.b)} ${chem(short(me.b))}</em>${bar(me.hp, me.max)}</div>`;
  if (f) {
    const S = SLOT[slot];
    const D = B.drill, teach = D && B.teach(), badge = D ? `<span class="dk${teach ? ' t' : ''}">${teach ? '배우기' : B.mix ? '섞어서' : '다시'}</span> ` : '';
    $('foeBox').innerHTML = D ? `<div class="intent k-${it.k}">${ART.icon[it.k]}<b>${INTENT[it.k].n}</b><em>${esc(INTENT[it.k].say)}</em></div><i class="art">${ART.dummy(slot)}</i><div class="info"><b class="nm">${esc(f.n)}</b><span class="bar foe"><i style="width:${Math.max(0, 100 * f.hp / f.max)}%"></i><span>남은 줄 ${f.obs.length - f.oi}</span></span></div>`
      : `<div class="intent k-${it.k}">${ART.icon[it.k]}<b>${INTENT[it.k].n}${it.n ? ' ' + it.n : ''}</b><em>${esc(INTENT[it.k].say)}</em></div><i class="art">${ART.foe(f.i + run.step * 3, slot, f.boss)}</i><div class="info"><b class="nm">${esc(f.n)}</b><span class="pips" aria-label="남은 관찰">${f.obs.map((x, i) => `<i class="${i < f.oi ? 'gone' : ''}" style="--c:${SLOT[B.slotOf(x)].c}"></i>`).join('')}</span>${bar(f.hp, f.max, 'foe')}</div><span class="left">${B.ft.foes.length - f.i - 1 ? `뒤에 ${B.ft.foes.length - f.i - 1}` : '마지막'}</span>`;
    const nx = B.next(), g = gloss(l.o, 2);
    $('obsBox').innerHTML = `<p class="tag" style="--c:${S.c}">${badge}<span class="mk" style="--c:${S.c}">${S.s}</span> ${esc(S.n)} 결 · ${esc(BUNDLES[l.b].mon)} <span class="bn2">(${chem(short(l.b))})</span></p><p class="obs">${chem(l.o)}</p>${g ? `<p class="gl">${g}</p>` : ''}<p class="next">${nx ? `다음 ${D ? '줄' : '관찰'}: <span class="mk" style="--c:${SLOT[B.slotOf(nx.id)].c}">${SLOT[B.slotOf(nx.id)].s}</span> ${esc(BUNDLES[nx.b].mon)}의 결` : D ? '마지막 줄' : '마지막 관찰'}</p>`;
    $('obsBox').style.setProperty('--c', S.c);
  } else { $('foeBox').innerHTML = ''; $('obsBox').innerHTML = ''; }
  // 기술 넷
  const lock = B.state !== 'play' || B.need === 'swap';
  const glowM = B.glow && l && B.glow.line === l.id ? B.glow.m : G.guide && P.on && l ? l.a : '';
  $('moves').innerHTML = !P.on && l && !lock ? `<div class="note"><i class="tm">${ART.mon(l.b, slot)}</i><p>${mark(run.gym, l.b)} 결이 달라 <b>${esc(BUNDLES[me.b].mon)}</b>의 기술이 안 듭니다.<br>「바꿔 내기」에서 <b>${esc(BUNDLES[l.b].mon)}</b>${B.drill ? '(수련에서는 턴을 쓰지 않습니다).' : ' · 또는 들이받기.'}</p></div>` : P.keys.map((m, i) => { const pp = run.pp[CORE.moveKey(me.b, m)], dis = lock || !P.on || !(pp > 0); return `<button class="mv${m === glowM && !dis ? ' glow' : ''}${G.guide && m === glowM && !dis ? ' point' : ''}" data-act="move" data-m="${m}" data-k="m${i}" ${dis ? 'disabled' : ''} style="--c:${SLOT[mySlot].c}"><b class="mn">${chem(mvName(me.b, m))}</b>${B.drill ? '' : `<span class="pp${pp <= 1 ? ' low' : ''}">남은 횟수 ${pp} / ${run.ppMax}</span>`}<kbd class="keyonly">${i + 1}</kbd></button>`; }).join('')
;
  // 바꿔 내기
  const others = run.team.map((m, i) => i).filter(i => i !== run.active);
  $('bench').classList.toggle('many', others.length > 2); $('bench').innerHTML = `<p class="lab">바꿔 내기${B.free || B.need === 'swap' ? ' <em class="free">턴을 쓰지 않음</em>' : ''}</p>` + others.map((i, k) => { const m = run.team[i], s = slotOfB(run.gym, m.b), match = l && m.b === l.b, dis = B.state !== 'play' || m.hp <= 0; return `<button class="bn${match && !dis ? ' match' : ''}${G.guide && match && !dis && !P.on ? ' point' : ''}${B.need === 'swap' && !dis ? ' glow' : ''}" data-act="swap" data-i="${i}" data-k="s${i}" ${dis ? 'disabled' : ''} style="--c:${SLOT[s].c}"><i class="tm">${ART.mon(m.b, s)}</i><span class="tx"><b>${esc(BUNDLES[m.b].mon)}</b><em>${SLOT[s].s} ${chem(short(m.b))}</em>${m.hp > 0 ? bar(m.hp, m.max) : '<span class="out">쓰러짐</span>'}</span><kbd class="keyonly">${k + 7}</kbd></button>`; }).join('');
  const bb = document.querySelector('[data-act="basic"]'), pb = document.querySelector('[data-act="pot"]');
  bb.disabled = lock || !!B.drill; pb.disabled = lock || !!B.drill || run.pots <= 0 || me.hp >= me.max; $('potN').textContent = `${run.pots}개 · +${CORE.TUNE.potion}`; pb.querySelector('.ic').innerHTML = ART.icon.pot;      // 수련에서는 기술과 바꿔 내기만
  drawMsgs(); PD.sync();
}
// 알림 줄: 이번 턴에 일어난 일 두셋. 연습판에서는 따라 할 말
function msg(cls, html) { G.msgs.push({ cls, html }); if (G.msgs.length > 3) G.msgs.shift(); }
function drawMsgs() {
  const B = G.B, l = B && B.obs();
  let g = '';
  if (G.guide && B && B.state === 'play' && l) { const P = B.panel(); const m0 = `<span class="mk" style="--c:${SLOT[0].c}">${SLOT[0].s}</span>`, m1 = `<span class="mk" style="--c:${SLOT[1].c}">${SLOT[1].s}</span>`; g = P.on ? (l.id === '12a' ? `① 관찰의 색 ${m0} 은 곡선여우의 결. ② 이 관찰에 맞는 기술(빛나는 것)을 누르세요.` : '④ 맞는 기술을 누르세요 — 오로트산이 넘친다면 어느 효소?') : `③ 다음 관찰은 ${m1} 둑쥐의 결. 지금 정령은 기술이 안 듭니다 — 빛나는 둑쥐로 바꿔 내세요.`; }
  if (B && B.drill && B.state === 'play' && l) {      // 수련: 지금 할 일 한 줄을 맨 아래에(배우기에는 답과 까닭을 미리 적는다)
    const P = B.panel(), d = B.teach() ? `<b>배우기</b> 답은 「${chem(mvName(l.b, l.a))}」 — ${chem(l.w)} <em>빛나는 기술을 누르세요</em>` : B.glow ? '<b>다시 배우기</b> 빛나는 기술을 누르세요. 이 줄은 두 줄 뒤에 다시 나옵니다' : !P.on ? '<b>바꿔 내기</b> 관찰의 색 · 모양과 같은 결의 정령을 고르세요' : B.mix ? '<b>섞어서</b> 빛나는 것 없이 고르세요' : '<b>다시</b> 조금 전에 배운 줄입니다. 빛나는 것 없이 골라 보세요';
    $('said').innerHTML = G.msgs.slice(-1).map(m => `<p class="${m.cls}">${m.html}</p>`).join('') + `<p class="guide dg">${d}</p>`; return;
  }
  $('said').innerHTML = (g ? `<p class="guide">${g}</p>` : '') + G.msgs.slice(g ? -1 : -2).map(m => `<p class="${m.cls}">${m.html}</p>`).join('');
}
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2400); }
const pop = (el, html, cls) => { if (!el) return; const p = JU.mid(el); JU.float(p.x + (Math.random() - .5) * 30 * JU.unit(), p.y - 30 * JU.unit(), html, { cls }); };

// 한 수
const WHY = { type: '결이 달라 기술이 안 듭니다 — 바꿔 내세요', pp: '이 기술은 횟수를 다 썼습니다', nopot: '회복약이 없습니다', full: '체력이 가득합니다', need: '쓰러졌습니다 — 바꿔 낼 정령을 고르세요', swap: '그 정령은 낼 수 없습니다', drill: '수련에서는 기술과 바꿔 내기만 씁니다' };
async function act(a) {
  const B = G.B; if (!B || G.busy || B.state !== 'play' || !$('ov').hidden) return;
  const r = B.act(a);
  if (!r.ok) { snd('clack', { g: .3 }); feel('deny'); toast(WHY[r.why] || '지금은 못 합니다', 'bad', 1500); return; }
  G.msgs = []; G.busy = true; await flush(); G.busy = false;
  if (G.B !== B) return;
  if (B.state === 'win') return won();
  if (B.state === 'lose') return finish(false);
  render();
  if (G.pendWrong) { const w = G.pendWrong; G.pendWrong = null; wrongCard(w); }
}
async function flush() {
  const B = G.B, run = G.run, foeEl = () => $('foeBox').querySelector('.art'), meEl = () => $('meBox').querySelector('.art');
  for (const e of B.take()) {
    if (e.t === 'super') {
      const l = line(e.line), help = e.helped || G.peek || G.guide;
      snd('pluck', { f: JU.note(9), g: .3 }); snd('snap', { g: .35, at: .04 }); feel('super', { on: foeEl() }); pop(foeEl(), e.drill ? '✓' : `-${e.n}`, 'dmg'); JU.shake($('foeBox'), { n: 4, d: 8 });
      msg('good', e.drill ? `<b>${e.teach ? '배웠다' : e.helped ? '맞았다' : '정곡을 찔렀다!'}</b> ✓ ${chem(l.o)} → ${chem(mvName(l.b, e.m))}${e.teach ? '' : ' — ' + chem(l.w)}` : `<b>정곡을 찔렀다!</b> ✓ ${chem(mvName(l.b, e.m))} — ${chem(l.w)}${e.guard ? ' <em>(웅크려서 반만 · 관찰은 그대로)</em>' : ' <em>관찰이 깨졌다</em>'}`);
      ST.ask({ right: [[keyOf(l.id), textOf(l.id)]], hint: help, q: l.o, a: mvName(l.b, e.m) });
      if (!help) fit(l.id);
      if (!db.seen[l.id]) { db.seen[l.id] = 1; G.tally.first.push(l.id); }
      if (!db.cards[l.b]) { db.cards[l.b] = 1; G.tally.cards.push(l.b); toast(`도감에 핵심직관 카드 추가: <b>${chem(BUNDLES[l.b].n)}</b>`, 'info', 2600); }
      save(); await wait(260);
    } else if (e.t === 'weak') {
      const l = line(e.line);
      snd('thud', { g: .5 }); feel('wrong'); pop(foeEl(), e.drill ? '✗' : `-${e.n}`, 'blocked'); JU.shake($('moves'), { n: 4, d: 6 });
      msg('bad', `<b>헛짚었다…</b> ✗ ${chem(mvName(l.b, e.m))} 말고 <b>${chem(mvName(l.b, e.want))}</b>`);
      const names = [[keyOf(l.id), textOf(l.id)]]; ST.ask({ wrong: names, shown: names, q: l.o, a: mvName(l.b, e.m) });
      err(l.id); G.tally.miss.add(l.id); G.pendWrong = { line: l.id, m: e.m }; await wait(260);
    } else if (e.t === 'basic') { snd('thud', { g: .35 }); feel('press', { on: foeEl() }); pop(foeEl(), `-${e.n}`, 'blocked'); msg('info', `들이받기 — 피해 ${e.n}${e.guard ? '(웅크림)' : ''}`); await wait(160); }
    else if (e.t === 'break') { snd('chime', { g: .2 }); const ob = $('obsBox'); if (ob) JU.punch(ob, { s: 1.06 }); }
    else if (e.t === 'swap') { snd('slide', { g: .3 }); feel('swap'); msg('info', `<b>${esc(BUNDLES[run.team[e.to].b].mon)}</b>, 나와라!${e.free ? ' <em>(턴을 쓰지 않음)</em>' : ''}`); render(); JU.enter($('meBox'), { x: -50 }); await wait(220); }
    else if (e.t === 'pot') { snd('coin', { g: .3 }); feel('coin'); pop(meEl(), `+${e.n}`, 'heal'); msg('info', `회복약 — 체력 +${e.n}`); await wait(160); }
    else if (e.t === 'down') {
      snd('drum', { g: .6 }); feel('down', { on: foeEl() }); const el = foeEl(); if (el) { const p = JU.mid(el); JU.burst(p.x, p.y, { n: 24, colors: ['#fff', '#f2c04d', SLOT[0].c] }); }
      db.caught[e.n] = 1; save(); msg('good', `<b>${esc(e.n)}</b> 쓰러짐 · 도감에 넣었다`); await wait(420);
      if (B.foe) { render(); JU.enter($('foeBox'), { x: 50 }); msg('info', `<b>${esc(B.foe.n)}</b> 등장 — 첫 턴의 바꾸기는 공짜`); }
    }
    else if (e.t === 'act') { const fb = $('foeBox'); if (fb) JU.punch(fb, { s: 1.05 }); await wait(e.k === 'big' ? 320 : 200); }
    else if (e.t === 'hurt') { render(); pop(meEl(), `-${e.n}`, 'dmg'); JU.shake($('meBox'), { n: 5, d: Math.min(14, 4 + e.n) }); JU.flash('#d9483b', { a: e.big ? .3 : .16 }); snd('drum', { g: e.big ? .7 : .45 }); feel('hurt', { on: meEl(), k: e.big ? 1 : .7 }); if (e.big) msg('bad', `세게 맞았다 — ${e.n}`); await wait(200); }
    else if (e.t === 'shift') { snd('whoosh', { g: .25 }); msg('info', '상대가 관찰을 바꿨다'); }
    else if (e.t === 'faint') { snd('gong', { g: .3 }); feel('lose'); msg('bad', `<b>${esc(BUNDLES[run.team[e.who].b].mon)}</b> 쓰러짐 — 바꿔 낼 정령을 고르세요(턴을 쓰지 않음)`); }
  }
  render();
}
// 틀린 뒤: 왜 틀렸는지 한 문장 · 지름길 · 비교표(그 줄을 붉게)
function wrongCard(w) {
  const l = line(w.line);
  ov('wrong', `<p class="over r">헛짚었다…</p><h2>${chem(mvName(l.b, w.m))} 말고 ${chem(mvName(l.b, l.a))}</h2><p class="obsQ">${chem(l.o)}</p><p class="why">${chem(l.w)}</p>${kcard(l.b, { hot: rowOf(l), pic: false })}<p class="fine">관찰은 그대로입니다 — 빛나는 기술을 누르세요. 이 줄은 ${G.drill ? '두 줄 뒤에' : '곧'} 다시 나옵니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`);
}
function won() {
  if (G.drill) return drillWon();
  const run = G.run; snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('good');
  if (G.guide) { db.guided = true; save(); G.guide = false; }
  CORE.advance(run);
  if (run.over === 'clear') return finish(true);
  const t = run.team, low = Object.values(run.pp).filter(v => v <= 1).length;
  ov('fork', `<p class="over">${run.step} / 4 배틀을 이겼습니다</p><h2>다음 배틀 전에 하나를 고르세요</h2>
<ul class="team now">${t.map((m, i) => { const s = slotOfB(run.gym, m.b); return `<li style="--c:${SLOT[s].c}"><i class="tm">${ART.mon(m.b, s)}</i><span class="tx"><b>${esc(BUNDLES[m.b].mon)}</b>${m.hp > 0 ? bar(m.hp, m.max) : '<span class="out">쓰러짐</span>'}</span></li>`; }).join('')}</ul>
<div class="forks">${Object.entries(CORE.CHOICE).map(([k, c]) => `<button class="fork" data-act="fork" data-c="${k}" data-k="f-${k}"><i>${ART.icon[k]}</i><b>${c.n}</b><em>${esc(c.say)}</em><span class="now">${k === 'rest' ? `체력 ${t.reduce((s, m) => s + m.hp, 0)} / ${t.reduce((s, m) => s + m.max, 0)}` : k === 'well' ? `횟수 1 이하 기술 ${low}개` : `회복약 ${run.pots}개`}</span></button>`).join('')}</div>
<p class="fine">다음: ${esc(DATA.fights(gymOf(run.gym))[run.step].n)}</p>`);
}
function finish(win) {
  const run = G.run, g = gymOf(run.gym), ms = JU.fast ? 0 : performance.now() - G.t0, st = CORE.stars(run, { help: G.help, ms }), n = (st.few ? 1 : 0) + (st.solo ? 1 : 0) + (st.fast ? 1 : 0), old = db.clear[run.gym];
  ST.end(win ? 'clear' : 'loss', { points: win ? n : 0 });
  if (win) { if (!old || n > old.stars) db.clear[run.gym] = { stars: n, wrong: run.wrong, ms: Math.round(ms) }; g.b.forEach(b => { db.cards[b] = 1; }); }
  save(); G.mode = 'end'; G.busy = false;
  if (win) { snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('clear'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 40, colors: [g.tone, '#fff', '#f2c04d'] }); } else { snd('gong', { g: .4 }); feel('lose'); }
  const missed = [...G.tally.miss].slice(0, 8), nextG = GYMS[run.gym];
  const mm = Math.floor(ms / 60000), ss = Math.round(ms / 1000) % 60;
  ov('end', `<p class="over">${esc(g.n)}</p><h2>${win ? '도장을 깼습니다!' : '모두 쓰러졌습니다'}</h2>
${win ? `<p class="stars"><span class="${st.few ? 'on' : ''}">★ 틀림 두 번 이하 (${run.wrong})</span><span class="${st.solo ? 'on' : ''}">★ 도감 없이</span><span class="${st.fast ? 'on' : ''}">★ ${CORE.PAR[run.gym - 1]}분 안 (${mm}분 ${ss}초)</span></p>` : `<p class="lead">${run.step + 1}번째 배틀에서 · 맞힘 ${run.right + run.helped} · 틀림 ${run.wrong}</p>`}
<h3>핵심직관 카드</h3><div class="kcs">${g.b.map(no => kcard(no)).join('')}</div>
${missed.length ? `<h3>헷갈린 줄</h3><ul class="facts">${missed.map(id => { const l = line(id); return `<li class="hot"><b>${chem(l.o)}</b> → ${chem(mvName(l.b, l.a))}</li>`; }).join('')}</ul>` : ''}
<div class="row end">${win && nextG ? `<button class="big" data-act="next" data-id="${nextG.id}" data-k="nextg">${nextG.id}. ${esc(nextG.n)}</button><button class="btn" data-act="go" data-id="${g.id}" data-k="again">다시</button>` : OLD ? `<button class="big" data-act="go" data-id="${g.id}" data-k="again">다시 도전</button>` : `<button class="${learned(g.id) ? 'btn' : 'big'}" data-act="learn" data-id="${g.id}" data-k="learn">허수아비 수련</button><button class="${learned(g.id) ? 'big' : 'btn'}" data-act="go" data-id="${g.id}" data-k="again">다시 도전</button>`}<button class="btn" data-act="home" data-k="home">지도</button></div>`);      // 쓰러졌으면 수련으로 돌아가는 길을 먼저 보인다
}

// ---------- 조작 ----------
const ACT = {
  learn: b => drillCard(+b.dataset.id, firstPart(+b.dataset.id)), drill: b => drillCard(+b.dataset.id, +b.dataset.part), drillGo: b => drillGo(+b.dataset.id, +b.dataset.part),
  gym: b => intro(+b.dataset.id), go: b => { const id = +b.dataset.id; if (db.how) return start(id); db.how = true; save(); how(() => start(id)); },      // 처음에는 놀이법부터. 창을 닫아야 판이 열린다
  next: b => intro(+b.dataset.id), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), bookAll: () => book('cards'), book: () => book('cards', G.drill ? G.drill.id : 0), bookOf: b => book('cards', +b.dataset.id), tab: b => book(b.dataset.tab, G.bookGym),
  move: b => act({ t: 'move', m: b.dataset.m }), swap: b => act({ t: 'swap', i: +b.dataset.i }), basic: () => act({ t: 'basic' }), pot: () => act({ t: 'pot' }),
  fork: b => { const r = CORE.choose(G.run, b.dataset.c); snd(b.dataset.c === 'box' ? 'coin' : 'chime', { g: .3 }); feel('good'); $('ov').hidden = true; G.ovId = ''; fight(); toast(`${CORE.CHOICE[r.k].n} — ${r.k === 'rest' ? `체력 +${r.n}` : r.k === 'well' ? `기술 횟수 +${r.n}` : '회복약 +1'}`, 'info', 1800); },
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swapAB: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!ST.open() && !(G.run && (G.run.step > 0 || (G.B && G.B.turn > 0)))) { ST.end('quit'); return title(); } ov('quit', (G.drill ? '<h2>수련을 그만둘까요?</h2><p class="lead">이 조각은 처음부터 다시 합니다. 앞에서 끝낸 조각은 남아 있습니다.</p>' : '<h2>도장을 그만둘까요?</h2><p class="lead">이 도장의 기록은 남지 않습니다(틀린 줄은 남습니다).</p>') + '<div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['move', 'swap', 'basic', 'pot', 'fork'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.run && G.mode === 'fight') { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'fight' || !$('ov').hidden || e.repeat) return;
  if (/^[1-4]$/.test(k)) { const b = $('moves').querySelectorAll('.mv')[+k - 1]; if (b && !b.disabled) b.click(); }
  else if (k === '5') act({ t: 'basic' }); else if (k === '6') act({ t: 'pot' });
  else if (/^[7-9]$/.test(k)) { const b = $('bench').querySelectorAll('.bn')[+k - 7]; if (b && !b.disabled) b.click(); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId + (G.ovId === 'book' ? G.bookTab : '') : G.mode === 'title' ? 't' : 'b' + (G.B ? G.B.turn + ':' + (G.B.foe ? G.B.foe.i + ':' + G.B.foe.oi : '') + G.B.need : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('gym')) || ls[0] : ls.find(e => e.classList.contains('point')) || ls.find(e => e.classList.contains('glow')) || ls.find(e => e.classList.contains('mv')) || ls.find(e => e.classList.contains('match')) || ls.find(e => e.classList.contains('bn')) || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#moves') ? 'moves' : e.closest('#sideCmd') ? 'side' : e.closest('#gyms') ? 'gyms' : e.closest('.foot') ? 'foot' : e.closest('.forks') ? 'forks' : e.closest('.tabs') ? 'tabs' : '', wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : fixed() ? PD.wait : ovClose) : G.busy ? PD.wait : null,
  on: { plus: () => { if ($('ov').hidden) book('cards', G.drill ? G.drill.id : 0); }, minus: () => { if ($('ov').hidden) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) { const id = +Q.get('go') || 1; if (Q.has('learn')) drillGo(id, Q.has('part') ? Math.min(partsOf(id) - 1, +Q.get('part') || 0) : firstPart(id)); else start(id); }      // ?go=2&learn = 2번 도장의 수련으로 바로(&part=3 은 넷째 조각)
}
window.SH = { G, db: () => db, start, title, act, fight, OLD, drillGo, drillCard, partsOf, test: { how, book, intro, finish, wrongCard, won, render }, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
