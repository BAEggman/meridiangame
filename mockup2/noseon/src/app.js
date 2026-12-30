/* 대사 노선도 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const marks = s => String(s).replace(/[₀-₉]+/g, m => '<sub>' + [...m].map(c => SUB.indexOf(c)).join('') + '</sub>').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => '<sup>' + [...m].map(c => c === '⁺' ? '+' : c === '⁻' ? '−' : SUP.indexOf(c)).join('') + '</sup>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const chem = s => marks(esc(s)), html = s => marks(s);      // html: 자료에 적어 둔 <b> 만 쓰는 글
const { STAGES, TK } = DATA, KEY = 'noseon.v1';
let db = { sound: true, buzz: true, aBelow: false, how: false, clear: {}, seen: {}, miss: {} };
const G = { mode: 'title', st: null, ri: 0, r: null, picked: [], solved: false, rw: 0, helped: false, bad: null, tkOn: new Set(), tally: null, ovId: '', ovDone: null, guide: false, clock: 0 };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);
const keyOf = r => 'ns:' + r.id, nameOf = r => { const st = DATA.stageOf(r.id); return `${st.n} · ${r.card.k}`; };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const open = id => id === 1 || !!db.clear[1] || Q.has('all');      // 연습판을 풀면 모두 열린다
const tkText = tk => Object.keys(tk || {}).map(t => `${TK[t]} ${tk[t] > 0 ? '+' : '−'}${Math.abs(tk[t])}`).join(' · ');
const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const LVW = { up: '↑', down: '↓', norm: '그대로' };

// ---------- 첫 화면 ----------
function toggles() { document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 역 고르기 · A 누르기 · X 다음 · Y 귀띔 · + 도감 · − 놀이법` : ''; }
function title() {
  G.mode = 'title'; G.st = null; G.r = null; stopClock(); $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('stages').innerHTML = STAGES.map(s => { const c = db.clear[s.id], on = open(s.id); return `<li><button class="stage${c ? ' done' : ''}${on && !c ? ' next' : ''}" data-act="stage" data-id="${s.id}" data-k="sg${s.id}" ${on ? '' : 'disabled'} style="--a:${s.tone}"><span class="no">${s.id}</span><b>${chem(s.n)}${s.practice ? ' <em class="tag">연습</em>' : ''}</b><em>${on ? chem(s.lead) : '연습판을 풀면 열립니다'}</em><span class="rec"><span class="ss">${[0, 1, 2].map(i => ART.star(c && c.stars > i)).join('')}</span><small>${c ? fmt(c.ms) : `물음 ${s.rounds.length}`}</small></span></button></li>`; }).join('');
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, body, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = body; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => G.ovId === 'end';
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>노선도</b>: 선 위를 흐르는 점이 승객(대사물), 동그라미가 역(효소), 마름모가 전원(조효소 · 빛)입니다.</li>
<li><b>역을 누르거나 보기를 고릅니다.</b> 판마다 짧은 물음이 서넛 있고, 한 판은 1 ~ 2분이면 끝납니다.</li>
<li><b>닫힌 역 앞에는 승객이 쌓이고(↑) 뒤는 빕니다(↓).</b> 검사표의 ↑ · ↓ 사이가 막힌 자리입니다.</li>
<li><b>표</b>: ATP · NADH · FADH₂ 는 역을 지날 때 들어오고 나가는 표입니다. 승객이 둘이면 표도 두 배입니다.</li>
<li>틀리면 왜 틀렸는지 한 줄로 알려 줍니다. 두 번 틀리면 귀띔이 저절로 나옵니다.</li>
<li>풀면 <b>핵심직관 카드</b>(지름길 한 줄 + 헷갈리는 것 비교표)가 나오고 도감에 모입니다.</li>
<li><b>별 셋</b>: 틀림 1번까지 · 귀띔 · 도감 없이 · 기준 시간 안.</li>
<li class="fine">ATP 환산: NADH 2.5 · FADH₂ 1.5 · GTP 1 (레닝거 관행). 세포질 NADH 는 글리세롤-3-인산 셔틀(1.5)로 셉니다.</li></ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
const cardHTML = (r, o) => { const c = r.card, miss = db.miss[r.id]; return `<div class="kcard${miss && o && o.book ? ' hot' : ''}"><p class="kk"><span>핵심직관</span>${chem(c.k)}</p><table><thead><tr>${c.h.map(h => `<th>${chem(h)}</th>`).join('')}</tr></thead><tbody>${c.t.map(row => `<tr>${row.map(x => `<td>${chem(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
function book() {
  if (G.mode === 'play' && !G.solved && G.r) { G.helped = true; G.tally.help++; ST.hint('도감'); }
  const n = STAGES.reduce((a, s) => a + s.rounds.filter(r => db.seen[r.id]).length, 0), all = STAGES.reduce((a, s) => a + s.rounds.length, 0);
  ov('book', `<h2>핵심직관 도감</h2><p class="lead">모은 카드 ${n} / ${all} · 붉은 테는 자주 틀린 것</p>${STAGES.map(s => `<section><h3>${s.id} · ${chem(s.n)}</h3><div class="kcards">${s.rounds.map(r => db.seen[r.id] || Q.has('all') ? cardHTML(r, { book: 1 }) : '<div class="kcard lock"><p class="kk">아직 못 푼 물음</p></div>').join('')}</div></section>`).join('')}
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 한 판 ----------
function go(id) { if (!open(id)) return; if (db.how) return begin(id); db.how = true; save(); how(() => begin(id)); }      // 처음에는 놀이법부터
function begin(id) {
  $('ov').hidden = true; G.ovId = ''; G.st = STAGES[id - 1]; G.ri = 0; G.tkOn = new Set(); G.tally = { wrong: 0, help: 0, shown: 0, t0: Date.now(), ms: 0 }; G.guide = !!G.st.practice && !db.clear[id] && !Q.has('noguide');
  G.mode = 'play'; document.body.dataset.mode = 'play'; $('scrTitle').hidden = true; $('scrGame').hidden = false;
  ST.begin('noseon', { mode: '판', name: G.st.n, n: id }); startClock(); round();
}
function round() {
  G.r = G.st.rounds[G.ri]; G.picked = []; G.solved = false; G.rw = 0; G.helped = false; G.bad = null;
  if (G.r.map === 'gly' && G.r.skip) ['hk', 'pfk', 'gapdh', 'pgk', 'pk'].forEach(e => G.tkOn.add(e));      // 우회로 물음은 해당 장부를 펴 두고 시작한다
  $('said').innerHTML = G.guide && G.r.guide ? `<p class="info">${html(G.r.guide)}</p>` : ''; $('card').innerHTML = '';
  render(); snd('slide', { g: .2 });
}
function startClock() { stopClock(); G.clock = setInterval(() => { if (G.mode === 'play' && !PD.held()) $('clock').textContent = fmt(Date.now() - G.tally.t0); }, 500); }
function stopClock() { if (G.clock) clearInterval(G.clock); G.clock = 0; }
function mapState() {
  const r = G.r, M = DATA.map(r.map), mk = {}; (r.mk || []).forEach(([m, l, note]) => { mk[m] = [l, note]; });
  const cut = new Set(r.cut || (G.solved && r.mk ? r.ans : [])), tk = {};
  G.tkOn.forEach(e => { if (M.e[e] && M.e[e].tk) tk[e] = tkText(M.e[e].tk); });
  const target = G.guide && r.type === 'pick' && !G.solved ? r.ans.find(a => !G.picked.includes(a)) : G.rw >= 3 && !G.solved && r.type === 'pick' ? r.ans.find(a => !G.picked.includes(a)) : null;
  return { lv: G.solved ? CORE.after(r) : null, cut, show: (r.show || []).concat(G.solved ? r.showAfter || [] : []), alt: r.alt, mk, tk, can: new Set(r.type === 'pick' && !G.solved ? CORE.cands(r) : []), picked: new Set(G.picked), guide: target, bad: G.bad };
}
function drawMap() { const r = G.r; $('mapBox').innerHTML = r.map === 'kin' ? ART.kin(r, G.solved) : ART.board(DATA.map(r.map), mapState()); }
// 장부: 이 판에서 드러난 표를 승객 수만큼 곱해 더한다
function drawLed() {
  const r = G.r, el = $('led');
  if (r.map === 'all') { const g = CORE.glucose(); el.innerHTML = `<table class="ledger"><thead><tr><th>구간</th>${['atp', 'nadh', 'fadh', 'gtp', 'co2'].map(t => `<th>${chem(TK[t])}</th>`).join('')}</tr></thead><tbody>${g.rows.map(([n, v]) => `<tr><td>${chem(n)}</td>${['atp', 'nadh', 'fadh', 'gtp', 'co2'].map(t => `<td>${v[t] ? (v[t] > 0 ? '+' : '') + v[t] : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`; return; }
  if (!['gly', 'tca'].includes(r.map) || !G.tkOn.size) { el.innerHTML = ''; return; }
  const L = CORE.ledger(r.map, { from: r.map === 'tca' ? 'acoa' : undefined, skip: G.solved ? r.skip : null }), rows = [];
  [...G.tkOn].filter(e => L.by[e]).forEach(e => { const b = L.by[e], E = DATA.map(r.map).e[e]; for (const t in b.tk) rows.push(`<span class="lchip ${b.tk[t] < 0 ? 'neg' : ''}${b.k < 1 ? ' skip' : ''}"><b>${chem(E.n)}</b> ${chem(TK[t])} ${b.tk[t] > 0 ? '+' : '−'}${Math.abs(b.tk[t])}${b.n > 1 ? ` × ${b.n}` : ''}${b.k < 1 ? ' → 0' : ''}</span>`); });
  const done = r.map === 'gly' && ['hk', 'pfk', 'pgk', 'pk', 'gapdh'].every(e => G.tkOn.has(e)), tot = L.tot;
  el.innerHTML = `<span class="ltitle">장부${r.map === 'tca' ? ' · 아세틸-CoA 1분자' : ' · 포도당 1분자'}</span>${rows.join('')}${done ? `<span class="lsum">순 ATP <b>${tot.atp > 0 ? '+' : ''}${tot.atp}</b> · NADH <b>+${tot.nadh}</b></span>` : ''}`;
}
function render() {
  const r = G.r, st = G.st;
  $('where').innerHTML = `<b>${st.id}</b> ${chem(st.n)}`;
  $('dots').innerHTML = st.rounds.map((x, i) => `<li class="${i < G.ri || (i === G.ri && G.solved) ? 'ok' : i === G.ri ? 'now' : ''}"></li>`).join('');
  drawMap(); drawLed();
  $('q').innerHTML = html(r.q);
  $('mk').innerHTML = r.mk ? `<span class="mt">검사표</span>${r.mk.map(([m, l, note]) => `<span class="mc ${l}">${chem(DATA.map(r.map).m[m].n)} <b>${LVW[l]}</b>${note ? `<em>${chem(note)}</em>` : ''}</span>`).join('')}` : '';
  const kind = r.graph === 'dr' ? 'dr' : 'lb';
  $('chs').innerHTML = r.type === 'choose' ? r.ch.map((c, i) => G.solved && i !== r.ans ? '' : `<button class="ch${c.g ? ' g' : ''}${G.solved ? ' right' : ''}" data-act="ch" data-i="${i}" data-k="ch${i}" ${G.solved ? 'disabled' : ''}><kbd class="keyonly">${i + 1}</kbd>${c.g ? ART.thumb(kind, c.g) : ''}<span>${html(c.t)}</span></button>`).join('') : '';
  if (G.solved) $('card').innerHTML = cardHTML(r) + `<div class="row end"><button class="big" data-act="next" data-k="next">${G.ri + 1 < st.rounds.length ? '다음 물음' : '판 마치기'}<kbd class="padonly">X</kbd></button></div>`;
  document.querySelector('[data-act="hint"]').disabled = G.solved;
  PD.sync();
}
function say(cls, h) { $('said').innerHTML = `<p class="${cls}">${h}</p>`; JU.enter($('said').firstChild, { y: 8 }); }
function wrong(r, why, what) {
  G.rw++; G.tally.wrong++; db.miss[r.id] = Math.min(6, (db.miss[r.id] || 0) + 1); save();
  ST.ask({ wrong: [[keyOf(r), nameOf(r)]], q: r.q.replace(/<[^>]+>/g, ''), a: what });
  snd('thud', { g: .5 }); feel('wrong');
  let h = `<b>✗</b> ${why}`;
  if (G.rw === 2 && !G.helped) { G.helped = true; G.tally.help++; ST.hint('귀띔'); h += `<br><span class="hn">귀띔 · ${html(r.hint)}</span>`; }
  if (G.rw >= 3 && r.type === 'choose') h += `<br><span class="hn">답: ${html(r.ch[r.ans].t)}</span>`;
  if (G.rw === 3) { G.tally.shown++; ST.show([[keyOf(r), nameOf(r)]]); }
  say('bad', h);
}
function solve() {
  const r = G.r; G.solved = true; db.seen[r.id] = 1;
  if (!G.helped && db.miss[r.id]) { db.miss[r.id] = Math.round((db.miss[r.id] - .5) * 10) / 10; if (db.miss[r.id] <= 0) delete db.miss[r.id]; }
  save();
  ST.ask({ right: [[keyOf(r), nameOf(r)]], hint: G.helped || (G.guide && !!r.guide), q: r.q.replace(/<[^>]+>/g, ''), a: r.type === 'choose' ? r.ch[r.ans].t.replace(/<[^>]+>/g, '') : r.ans.join(',') });
  if (r.tk) { const M = DATA.map(r.map); Object.keys(M.e).filter(e => r.map === 'tca' ? M.e[e].tk && e !== 'pdh' : CORE.tkFits(r, e)).forEach(e => G.tkOn.add(e)); }
  if (r.id === 'g4') ['hk', 'pfk', 'gapdh', 'pgk', 'pk'].forEach(e => G.tkOn.add(e));
  const lv = CORE.after(r), up = lv ? Object.keys(lv).filter(m => lv[m] === 'up').length : 0;
  snd('pluck', { f: JU.note(9), g: .3 }); snd('pluck', { f: JU.note(12), g: .2, at: .08 }); feel(up ? 'jam' : 'good');
  say('good', `<b>✓</b> ${r.type === 'pick' && r.mk ? '맞습니다. 닫힌 곳 앞이 쌓이고 뒤가 비었습니다.' : '맞습니다.'}`);
  render(); const c = $('card').firstChild; if (c) JU.enter(c, { y: 14 });
  const sd = $('side'), nb = $('card').querySelector('[data-act="next"]');      // 옆 칸이 길면 옆 칸만 내려 다음 단추를 보인다(휴대폰은 쪽 전체가 내려가므로 노선도를 그대로 둔다)
  if (nb && getComputedStyle(sd).overflowY === 'auto' && sd.scrollHeight > sd.clientHeight + 1) { const d = nb.getBoundingClientRect().bottom - sd.getBoundingClientRect().bottom + 8; if (d > 0) sd.scrollTop += d; }
}
function pickAt(id) {
  const r = G.r; if (G.mode !== 'play' || G.solved || r.type !== 'pick' || !$('ov').hidden) return;
  const M = DATA.map(r.map), res = CORE.pick(r, id, G.picked), E = M.e[id] || M.p[id];
  if (res.none || res.again) return;
  if (res.ok) {
    G.picked.push(id); if (r.tk) G.tkOn.add(id); G.bad = null;
    snd('coin', { g: .25 }); feel('ticket');
    if (res.done) return solve();
    say('good', `<b>✓</b> ${chem(E.n)} — ${chem(E.say || '')} <em>${r.ans.length - G.picked.length}곳 더</em>`); render();
    if (G.guide && PD.on) { const t = document.querySelector('#mapBox .st.guide'); if (t) PD.set(t); }      // 연습판: 컨트롤러 자리도 화살표를 따라간다
    return;
  }
  G.bad = id;
  const what = M.p && M.p[id] ? `「${chem(E.n)}」 전원을 끊으면` : `「${chem(E.n)}」 역을 닫으면`;
  const why = res.miss ? `${what} → ${res.miss.map(([m, got]) => `${chem(M.m[m].n)} ${LVW[got]}`).join(' · ')}. 검사표는 ${res.miss.map(([m, , want]) => `${chem(M.m[m].n)} ${LVW[want]}`).join(' · ')} 입니다.`
    : `${chem(E.n)} — ${chem(E.say || '')}${r.tk ? ` <em>표: ${E.tk ? chem(tkText(E.tk)) : '없음'}</em>` : ''}`;
  wrong(r, why, E.n); render();
  const el = document.querySelector(`[data-id="${id}"]`); if (el) JU.shake(el, { n: 4, d: 6 });
}
function chooseAt(i) {
  const r = G.r; if (G.mode !== 'play' || G.solved || r.type !== 'choose' || !$('ov').hidden || !r.ch[i]) return;
  const res = CORE.choose(r, i);
  if (res.ok) return solve();
  const el = document.querySelector(`[data-i="${i}"]`); if (el) { el.classList.add('no'); JU.shake(el, { n: 4, d: 6 }); }
  wrong(r, html(res.why), r.ch[i].t.replace(/<[^>]+>/g, ''));
  if (el) setTimeout(() => el.isConnected && el.classList.remove('no'), JU.fast ? 0 : 900);
}
function hint() { const r = G.r; if (G.mode !== 'play' || G.solved || !r) return; if (!G.helped) { G.helped = true; G.tally.help++; ST.hint('귀띔'); } snd('bell', { g: .2 }); say('info', `귀띔 · ${html(r.hint)}`); }
function next() { if (G.mode !== 'play' || !G.solved || !$('ov').hidden) return; G.ri++; if (G.ri >= G.st.rounds.length) return finish(); round(); }
function finish() {
  const st = G.st, t = G.tally; t.ms = Date.now() - t.t0; stopClock();
  const s = CORE.stars(st, t), old = db.clear[st.id], first = !db.clear[1] && st.id === 1;
  if (!old || s.n > old.stars || (s.n === old.stars && t.ms < old.ms)) db.clear[st.id] = { stars: s.n, ms: t.ms, wrong: t.wrong };
  save(); ST.end('clear', { points: s.n });
  snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('clear'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: [st.tone, '#fff', '#f2c04d'] });
  const nx = STAGES[st.id];
  ov('end', `<p class="over">${st.id} · ${chem(st.n)}</p><h2>판을 풀었습니다</h2><div class="stars">${[0, 1, 2].map(i => ART.star(s.n > i)).join('')}</div>
<ul class="why"><li class="${s.few ? 'on' : ''}">적은 시도 · 틀림 ${t.wrong}번</li><li class="${s.alone ? 'on' : ''}">도움 없음 · 귀띔 · 도감 ${t.help}번</li><li class="${s.fast ? 'on' : ''}">시간 · ${fmt(t.ms)} (기준 ${fmt(st.par * 1000)})</li></ul>
${first ? '<p class="lead">연습판을 풀어 나머지 판이 모두 열렸습니다.</p>' : ''}
<h3>이 판의 지름길</h3><ul class="facts">${st.rounds.map(r => `<li class="${db.miss[r.id] ? 'hot' : ''}">${chem(r.card.k)}</li>`).join('')}</ul>
<div class="row end">${nx ? `<button class="big" data-act="stage" data-id="${nx.id}" data-k="nextst">${nx.id} · ${chem(nx.n)}</button>` : ''}<button class="${nx ? 'btn' : 'big'}" data-act="stage" data-id="${st.id}" data-k="again">다시 하기</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
  G.mode = 'end';
}

// ---------- 조작 ----------
const ACT = {
  stage: b => go(+b.dataset.id), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), book,
  st: b => pickAt(b.dataset.id), ch: b => chooseAt(+b.dataset.i), next, hint,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { const busy = G.mode === 'play' && (ST.open() || G.ri > 0 || G.picked.length || G.rw); if (!busy) { if (G.mode === 'play') ST.end('quit'); return title(); } ov('quit', '<h2>이 판을 그만둘까요?</h2><p class="lead">푼 물음의 카드는 도감에 남습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!['st', 'ch'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
const padList = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && (b.id || b.dataset.k));
// 그 방향으로 나란히(겹쳐) 놓인 단추 가운데 가장 가까운 것. 없으면 null(틀이 줄 · 구역으로 옮긴다)
function ahead(d, cur) {
  if (!cur) return null; const p = cur.getBoundingClientRect(), px = p.left + p.width / 2, py = p.top + p.height / 2; let best = null, bs = 1e9;
  for (const q of padList()) { if (q === cur) continue; const r = q.getBoundingClientRect(), qx = r.left + r.width / 2, qy = r.top + r.height / 2, along = d === 1 ? px - qx : d === 2 ? qx - px : d === 3 ? py - qy : qy - py, lap = d < 3 ? Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top) : Math.min(p.right, r.right) - Math.max(p.left, r.left), size = d < 3 ? Math.min(p.width, r.width) : Math.min(p.height, r.height);
    if (along <= Math.max(6, size * .4) || lap <= 4) continue; const sc = along + Math.abs(d < 3 ? qy - py : qx - px) * .05; if (sc < bs) { bs = sc; best = q; } }
  return best;
}
function step(dx, dy) {      // 자판 화살표: 나란히 놓인 것이 없으면 그쪽 반쪽에서 가장 가까운 것
  const ls = padList(), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus();
  let to = ahead(dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : 4, cur);
  if (!to) { const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, sd = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f > 6 && f + sd * 2.2 < bs) { bs = f + sd * 2.2; to = e; } } }
  if (to) to.focus();
}
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.mode === 'play') { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'play' || !$('ov').hidden) return;
  if (/^[1-9]$/.test(k)) chooseAt(+k - 1);
  else if (k === 'h' || k === 'H' || k === 'ㅗ') hint();
  else if ((k === 'n' || k === 'N' || k === 'ㅜ') && G.solved) next();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : 'r' + (G.r ? G.r.id : '') + (G.solved ? 's' : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0]
    : G.solved ? ls.find(e => e.dataset.act === 'next') || ls[0] : ls.find(e => e.classList.contains('guide')) || ls.find(e => e.dataset.act === 'ch') || ls.find(e => e.dataset.act === 'st') || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#mapBox') ? 'map' : e.closest('#side') ? 'side' : e.closest('.foot') ? 'foot' : '', wrap: () => false, dir: ahead,
  scroll: () => !$('ov').hidden ? $('ovBody') : G.mode === 'play' ? $('side') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => JU.unlock(),
  back: () => !$('ov').hidden ? (fixed() ? null : ovClose) : null,
  on: { x: () => { if ($('ov').hidden) next(); }, y: () => { if ($('ov').hidden) hint(); }, plus: () => { if ($('ov').hidden) book(); }, minus: () => { if ($('ov').hidden) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) { db.how = true; begin(+Q.get('go') || 1); }
}
window.NS = { G, db: () => db, begin, title, pick: pickAt, choose: chooseAt, next, hint, ahead, test: { finish, book, how, render }, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
