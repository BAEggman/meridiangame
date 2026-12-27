/* 캘빈 주방 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 부엌은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/₂/g, '<sub>2</sub>').replace(/₆/g, '<sub>6</sub>').replace(/₄/g, '<sub>4</sub>').replace(/⁺/g, '<sup>+</sup>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { ITEM, MAKE, CHAIN, ORDER, INFO, LEVELS } = DATA, KEY = 'calvin.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, stars: {}, best: {}, blind: {}, miss: {}, seen: {}, tips: {} };
const G = { S: null, W: null, lv: null, demo: null, ovId: '', ovDone: null, pause: false, blind: false, tut: false, ended: false, coinN: 0, bubs: [], aim: null, mute: true, inp: {}, was: {}, seen: {} };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
let st = null, IMG = {};

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);

// ---------- 음악 ----------
// 통통 튀는 두 마디짜리 주방 가락. 마지막 서른 초에는 빨라진다
const TUNE = [[5, 0, 0, 7, 0, 9, 0, 7, 5, 0, 7, 0, 4, 0, 5, 0], [5, 0, 0, 7, 0, 9, 0, 10, 12, 0, 10, 0, 9, 0, 7, 0], [6, 0, 0, 8, 0, 10, 0, 8, 6, 0, 8, 0, 5, 0, 6, 0], [7, 9, 10, 0, 9, 0, 7, 0, 5, 0, 4, 0, 5, 0, 0, 0]], BASS = [0, 0, 1, 2];
function band(A, t, i) {
  const b = i % 16, bar = Math.floor(i / 16), m = TUNE[bar % 4][b], play = G.S && !G.ended, v = play ? .82 : .62, rt = BASS[bar % 4];
  if (m) { const f = JU.note(m); JU.osc(A, t, { f, dur: .19, g: .06 * v, a: .002 }); JU.osc(A, t, { f: f * 4, dur: .045, g: .016 * v, a: .001 }); if (bar % 8 > 3) JU.osc(A, t, { f: f * 2, dur: .12, g: .018 * v, a: .002, type: 'triangle' }); }
  if (b % 8 === 0) JU.osc(A, t, { f: JU.note(rt - 5), dur: .2, g: .09 * v, a: .003, type: 'triangle', lp: 800 }); if (b % 8 === 4) JU.osc(A, t, { f: JU.note(rt - 2), dur: .14, g: .06 * v, a: .003, type: 'triangle', lp: 900 });
  if (b % 4 === 2) JU.nz(A, t, { type: 'highpass', f: 5400, dur: .04, g: .026 * v }); if (play && b % 2) JU.nz(A, t, { type: 'highpass', f: 8200, dur: .018, g: .013 });
  if (play) { if (b % 8 === 0) JU.osc(A, t, { f: 130, f2: 54, glide: .05, dur: .13, g: .1, a: .002, drive: 1.5 }); if (b % 8 === 4) JU.nz(A, t, { f: 1900, dur: .06, g: .04, q: .8 }); }
}
let tempo = 0;
function music() { const bpm = G.S && !G.ended && G.S.left < 30 && !G.tut ? 4 * 142 : 4 * 116; if (db.sound && db.music && !JU.fast && !G.pause) { if (!JU.bed.on || tempo !== bpm) { if (JU.bed.on) JU.bed.stop(); tempo = bpm; JU.bed.start(band, bpm); } } else JU.bed.stop(); }

// ---------- 첫 화면 ----------
const FACE = ['rice', 'rice', 'rice', 'corn', 'cactus'];
function title() {
  if (G.S) leave(); document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; const next = LEVELS.find(s => !db.stars[s.id]) || LEVELS[LEVELS.length - 1]; scene(next.id);
  $('nodes').innerHTML = LEVELS.map(s => { const n = db.stars[s.id] || 0; return `<li><button class="menu${s === next ? ' next' : ''}" data-act="stage" data-id="${s.id}" data-k="n${s.id}" aria-label="${esc(`${s.id}번째 판 ${s.n} · 별 ${n}개`)}"><span class="pic l${s.id}"><img src="${IMG['c:' + FACE[s.id - 1]]}" alt=""></span><b>${esc(s.n)}</b><em>${['캘빈 회로', 'ADP · 전자전달', '기공 · 광호흡', 'C<sub>4</sub>', 'CAM'][s.id - 1]}</em><span class="st" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>${db.blind[s.id] ? '<u title="개수 가리고 깸"></u>' : ''}</button></li>`; }).join('');
  toggles(); layout(); music(); PD.sync();
}
// 첫 화면 뒤에 보이는 부엌
function scene(id) { if (G.demo && G.demo.id === id && G.demo.tall === tall()) return; if (G.demo) G.demo.W.free(); const S = CORE.game(mapOf(LEVELS[id - 1])); G.demo = { id, tall: tall(), S, W: WORLD.build(st, S) }; }
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; if (PD.note) PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · 스틱 걷기 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · A 집기와 놓기 · X 일하기 · B 달리기 · + 멈춤` : ''; }
// 세로로 긴 화면에서는 부엌을 눕혀 가로 · 세로를 바꾼다
const tall = () => st.h > st.w * 1.05;
function mapOf(L) { if (!tall()) return L; const m = L.map, map = []; for (let c = 0; c < m[0].length; c++) map.push(m.map(r => r[c]).join('')); return Object.assign({}, L, { map }); }

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); G.mute = true; PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; G.mute = true; if (f) f(); PD.sync(); }
const card = k => `<li class="card"><img src="${IMG['s:' + k]}" alt=""><div><b>${chem(INFO[k].n)}</b><p>${chem(INFO[k].d)}</p></div></li>`;
function intro(id) {
  const s = LEVELS[id - 1];
  ov('intro', `<p class="over">${id}번째 판 · ${esc(s.place)}</p><h2>${esc(s.n)}</h2><p class="lead">${chem(s.lead)}</p><ul class="cards">${s.fresh.map(card).join('')}</ul><p class="fine">개수는 처음 한 번만 보여 줍니다. 틀리면 다시 보여 줍니다.${s.note ? '<br>' + chem(s.note) : ''}</p>
    <div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">시작</button><button class="btn" data-act="goBlind" data-id="${id}" data-k="blind">개수 가리고 시작</button><button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
const im = (k, n) => `<span class="it"><img src="${IMG[k]}" alt="${esc(ITEM[k].n)}">${n ? `<b>${n}</b>` : ''}</span>`;
const eq = (a, b) => `<span class="eq">${a.map(([k, n]) => im(k, n) + `<small>${chem(ITEM[k].n)}</small>`).join('<i>+</i>')}<i>→</i>${b.map(([k, n]) => im(k, n) + `<small>${chem(ITEM[k].n)}</small>`).join('<i>+</i>')}</span>`;
const GUIDE = [['co2', '걸어가서 집고, 다른 조리대에 놓습니다. 누르고 있으면 하나씩 이어서 집고 놓습니다.'], ['pga', '재료를 개수대로 넣고 「일하기」를 누르면 익기 시작합니다. 개수가 틀리면 다시 보여 줍니다.'], ['g3p', '주문표를 보고 G3P를 내보내는 창에 놓습니다. 여섯 개 가운데 나가는 것은 하나뿐입니다.'], ['adp', '쓰고 남은 ADP와 NADP⁺는 만든 자리에 돌려놓아야 다시 채워집니다.'], ['pq', '벽의 전자 줄이 끊기면 빠진 운반체를 고치는 자리에 끼웁니다.']];
const how = () => ov('how', `<h2>놀이법</h2><ol class="guide">${GUIDE.map(([k, t]) => `<li><img src="${IMG[k]}" alt=""><p>${chem(t)}</p></li>`).join('')}</ol><p class="fine">자판: 화살표 · WASD 걷기 / Space 집기 · 놓기 / E 일하기 / Shift 달리기 / Q 요리사 바꾸기 / P 멈춤<br>컨트롤러: 스틱 걷기 / A 집기 · 놓기 / X 일하기 / B 달리기 / L · R 요리사 바꾸기 / + 멈춤</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
// 줄마다 어느 부엌에서 쓰는지: r 벼 · c 옥수수 · n 선인장. 장사하다 펴면 그 부엌 것만 보인다
const ROWS = () => [
  ['r', 'fix', '탄소고정', '루비스코', eq([['co2', 3], ['rubp', 3]], [['pga', 6]])],
  ['r', 'red1', '환원 1', '환원 그릴', eq([['pga', 6], ['atp', 6]], [['bpg', 6]])],
  ['r', 'red2', '환원 2', '환원 그릴', eq([['bpg', 6], ['nadph', 6]], [['g3p', 6]])],
  ['r', 'one', '나누기', '', `<span class="eq">${im('g3p', 6)}<i>→</i>${im('g3p', 1)}<small>내보내기</small><i>+</i>${im('g3p', 5)}<small>재생</small></span>`],
  ['r', 'regen', '재생', '재생 솥', eq([['g3p', 5], ['atp', 3]], [['rubp', 3]])],
  ['rcn', 'sum', '합치면', '', '<p>CO<sub>2</sub> 3 · ATP 9 · NADPH 6 → G3P 1</p><p>CO<sub>2</sub> 6 · ATP 18 · NADPH 12 → 포도당 1</p>'],
  ['r', 'chain', '전자전달', '', '<p>PSII → <b>PQ</b> → b<sub>6</sub>f → <b>PC</b> → PSI → <b>Fd</b> → NADP<sup>+</sup> 환원효소</p>'],
  ['cn', 'pepc', '첫 고정', 'PEP 카르복실화효소', eq([['co2', 3], ['pep', 3]], [['mal', 3]]) + '<small class="nl">먼저 옥살아세트산(4탄소)이 되고 말산으로 바뀐다</small>'],
  ['cn', 'split', 'CO<sub>2</sub> 풀기', '말산 도마', eq([['mal', 3]], [['co2', 3], ['pyr', 3]])],
  ['c', 'ppdk', 'PEP 재생', '엽육세포', eq([['pyr', 3], ['atp', 3]], [['pep', 3]])],
];
function book() {
  const L = G.S && !G.ended ? G.lv : null, at = L ? (L.two ? 'c' : L.night ? 'n' : 'r') : ''; if (L) ST.hint('레시피'); const bad = k => k === 'chain' ? db.miss['chain-pq'] || db.miss['chain-pc'] || db.miss['chain-fd'] : db.miss[k];
  ov('book', `<h2>레시피</h2><div class="scroll"><table><tbody>${ROWS().filter(r => !at || r[0].includes(at) && (r[1] !== 'chain' || L.breaks)).map(([, k, n, w, h]) => `<tr class="${k === 'sum' ? 'sum' : ''}${bad(k) ? ' weak' : ''}"><th>${n}${w ? `<em>${w}</em>` : ''}</th><td>${h}</td></tr>`).join('')}</tbody></table></div><p class="fine">${at ? '' : 'C<sub>4</sub>는 두 세포로(공간), CAM은 밤낮으로(시간) 나눕니다. '}붉은 줄은 틀린 적이 있는 것입니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 판 ----------
function start(id, blind) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (G.S) leave(); if (G.demo) { G.demo.W.free(); G.demo = null; }
  const s = LEVELS[id - 1], S = CORE.game(mapOf(s), { seed: Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6), blind });
  Object.assign(G, { lv: s, S, W: WORLD.build(st, S), tall: tall(), pause: false, blind: !!blind, ended: false, coinN: 0, tut: !!(s.lesson && !db.seen[s.id] && !blind), aim: null, mute: true, was: {}, seen: {}, warn: 99, coachK: '' });
  document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('toast').innerHTML = $('tix').innerHTML = $('says').innerHTML = ''; $('hold').hidden = true; $('sky').hidden = !(s.night || s.air); $('tS').hidden = S.chefs.length < 2; $('coach').hidden = true;
  tags(); ST.begin('calvin', { mode: blind ? '개수 가리고' : '개수 보며', name: s.n, n: s.id });
  if (!G.tut) banner(s.n); snd('bell', { g: .2 }); layout(); hud(true); music(); PD.sync();
}
function leave() { if (G.W) G.W.free(); G.W = G.S = null; for (const k of ['tags', 'bubs', 'says', 'tix']) $(k).innerHTML = ''; }

// ---------- 조리대 위에 얹는 글 ----------
const NM = { rub: '루비스코', grill: '환원 그릴', pot: '재생 솥', atp: 'ATP', nad: 'NADPH', serve: '내보내는 창', air: '기공', pepc: 'PEP 카르복실화효소', split: '말산 도마', ppdk: 'PEP 재생', calvin: '캘빈 회로', vac: '액포', starch: '녹말', chain: '고치는 자리', pq: 'PQ', pc: 'PC', fd: 'Fd' }, DOIT = { rub: '붙이기', grill: '굽기', pot: '끓이기', pepc: '붙이기', split: '가르기', ppdk: '되살리기', calvin: '돌리기' };
function tags() {
  $('tags').innerHTML = G.S.st.filter(s => NM[s.type]).map(s => `<span class="tag t-${s.type}" data-i="${s.i}">${chem(NM[s.type])}</span>`).join('') + (G.lv.rooms || []).map((r, i) => `<span class="room" data-r="${i}">${esc(r)}</span>`).join('') + '<span class="gap" hidden>?</span>';
  $('bubs').innerHTML = G.S.st.filter(s => s.make).map(s => `<div class="bub" data-i="${s.i}" hidden></div>`).join(''); G.bubs = [...$('bubs').children].map(el => ({ el, s: G.S.st[+el.dataset.i], key: '' }));
}
const keyName = k => document.body.classList.contains('padon') ? { a: 'A', x: 'X', b: 'B', s: 'L' }[k] : document.body.classList.contains('touch') ? { a: '집기', x: '하기', b: '달리기', s: '바꾸기' }[k] : { a: 'Space', x: 'E', b: 'Shift', s: 'Q' }[k];
function held1() { const c = G.S.chefs[G.S.me], el = $('cnt'), n = c.hold && !ITEM[c.hold.k].part && !G.ended ? c.hold.n : 0; if (!n) { if (!el.hidden) el.hidden = true; return; } const p = st.px(c.x, 2.05, c.z); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; if (el.textContent !== String(n) || el.hidden) { el.textContent = n; el.hidden = false; JU.punch(el, { s: 1.4 }); } }
// 말풍선 자리. 화면 가장자리에 걸리면 안으로 밀고 꼬리만 제자리에 둔다
function place(b) { if (b.x === undefined) return; const w = b.el.offsetWidth / 2 + 4, x = Math.max(w, Math.min(st.w - w, b.x)); b.el.style.left = x + 'px'; b.el.style.top = b.y + 'px'; b.el.style.setProperty('--tail', b.x - x + 'px'); }
function bubbles() {
  for (const b of G.bubs) {
    const s = b.s, stp = s.make.steps[s.step], ks = Object.keys(stp.need), on = G.aim === s, any = ks.some(k => s.in[k] > 0) || s.in.o2 > 0, full = ks.every(k => (s.in[k] || 0) === stp.need[k]), key = [s.step, s.run > 0, s.show, on, JSON.stringify(s.in), s.out.map(q => q.k + q.n), s.lock > 0, document.body.className].join();
    if (s.run > 0) b.el.style.setProperty('--p', s.prog || 0); if (key === b.key) continue; b.key = key; let h = '';
    if (s.run > 0) h = `<i class="bar"><b></b></i>${stp.hold ? `<em><kbd>${keyName('x')}</kbd>누르고 있기</em>` : ''}`;
    else if (s.out.length && !(s.type === 'pot' && any)) h = s.out.map(q => `<span class="it ok"><img src="${IMG[q.k]}" alt=""><b>${q.n}</b></span>`).join('');
    else if (s.show || any) { h = ks.filter(k => s.show || s.in[k] > 0).map(k => `<span class="it${s.show && (s.in[k] || 0) === stp.need[k] ? ' ok' : ''}"><img src="${IMG[k]}" alt=""><b>${s.in[k] || 0}${s.show ? `<small>/${stp.need[k]}</small>` : ''}</b></span>`).join('') + (s.in.o2 > 0 ? `<span class="it"><img src="${IMG.o2}" alt=""><b>${s.in.o2}</b></span>` : ''); if (s.show ? full : any && on) h += `<em><kbd>${keyName('x')}</kbd>${DOIT[s.type]}</em>`; }
    b.el.hidden = !h; b.el.innerHTML = h; place(b); b.el.classList.toggle('bad', s.lock > 0); b.el.classList.toggle('go', !s.run && s.show && full); b.el.classList.toggle('out', !s.run && s.out.length > 0 && !(s.type === 'pot' && any));
  }
}
function layout() {
  const u = JU.unit(), W = G.S ? G.W : G.demo && G.demo.W; if (!W) return; const t = tall(), touch = document.body.classList.contains('touch') && G.S;
  if (!G.S) { const b = W.box; st.look(st.fit({ x0: b.x0 + .6, x1: b.x1 - .6, z0: b.z0, z1: b.z1 + (t ? 3 : 1.5), y0: 0, y1: 1.6 }, { l: 0, r: 0, t: t ? st.h * .12 : 66 * u, b: 0 }, 52)); return; }
  const low = st.h < 430; st.look(st.fit(W.box, t ? { l: 5, r: 5, t: 116 * u, b: 178 * u } : { l: (touch ? 118 : 12) * u, r: (touch ? 118 : 12) * u, t: (low ? 30 : 44) * u, b: 10 * u }, t ? 60 : 57));
  for (const el of $('tags').children) {
    if (el.dataset.i !== undefined) { const s = G.S.st[+el.dataset.i], side = s.nx && !s.nz, zs = s.tiles.map(q => G.S.wz(q[1])), z1 = Math.max(...zs), low1 = s.type === 'serve' || s.type === 'air', p = side ? st.px(s.x, .85, z1 + (low1 ? .8 : .62)) : st.px(s.x, .42, z1 + .52); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; }
    else if (el.dataset.r !== undefined) { const i = +el.dataset.r, H = G.S.H, wd = G.S.W, p = t ? st.px(-wd / 2 + 1.15, .9, -H / 2 + (i ? H - .5 : .5)) : st.px((i ? 1 : -1) * wd * .27, 0, -H / 2 + 1.55); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; }
  }
  for (const b of G.bubs) { const p = st.px(...G.W.top(b.s)); b.x = p.x; b.y = p.y; place(b); }
}
function say(st0, html, cls, up) { const e = document.createElement('div'), p = st0 ? st.px(...G.W.top(st0)) : st.px(G.S.chefs[G.S.me].x, 1.7, G.S.chefs[G.S.me].z); e.className = 'say ' + (cls || ''); e.innerHTML = html; const w = 150 * JU.unit(); e.style.left = Math.max(w, Math.min(st.w - w, p.x)) + 'px'; e.style.top = Math.max(120 * JU.unit(), p.y - (up || 0)) + 'px'; $('says').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 50 : cls === 'bad' ? 2600 : cls === 'no' ? 1100 : 1900); while ($('says').children.length > 5) $('says').firstChild.remove(); }

// ---------- 머리줄 · 주문표 ----------
const clock = s => { const c = Math.ceil(s); return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`; };
function hud(force) {
  const S = G.S; if (!S) return; const c = $('coins').querySelector('span'), ck = $('clock'), tx = clock(S.left); if (G.coinN !== S.score || force) { G.coinN = S.score; c.textContent = S.score; } const em = $('coins').querySelector('em'), sk = S.streak > 1 ? '×' + S.streak : ''; if (em.textContent !== sk) { em.textContent = sk; em.hidden = !sk; if (sk) JU.punch(em); }
  if (ck.textContent !== tx) { ck.textContent = tx; ck.classList.toggle('low', S.left <= 30 && !G.tut); if (S.left <= 10 && !G.tut && S.left > 0) snd('tick', { g: .16 }); }
  if (G.lv.night || G.lv.air) { const el = $('sky'), k = G.lv.night ? (S.night ? '밤' : '낮') : S.air ? '열림' : '닫힘', t = `${k} ${Math.ceil(S.phase)}`; if (el.dataset.t !== t) { el.dataset.t = t; el.innerHTML = (G.lv.night ? '' : '<span class="lg">기공 </span>') + t; el.classList.toggle('dark', S.night || !S.air && !G.lv.night); } }
  // 주문표
  const box = $('tix'), have = new Set(S.tix.map(t => String(t.id))); for (const el of [...box.children]) if (!have.has(el.dataset.id) && !el.dataset.out) { el.dataset.out = 1; el.classList.add('gone'); setTimeout(() => el.remove(), JU.fast ? 0 : 380); }
  for (const t of S.tix) { let el = box.querySelector(`[data-id="${t.id}"]`); if (!el) { el = document.createElement('li'); el.dataset.id = t.id; el.className = 'tk'; const q = ORDER[t.k], tell = t.k === 'glc' && !(S.count.glc > 0) && !G.blind; el.innerHTML = `<i class="bar"><b></b></i><img src="${IMG[t.k === 'glc' ? 'glc' : 'g3p']}" alt=""><b class="nm">${esc(q.n)}</b>${q.need > 1 ? `<span class="need">${tell ? `G3P ×${q.need}` : 'G3P ×?'}</span>` : ''}`; box.appendChild(el); JU.enter(el, { y: -30 }); }
    const k = t.t / t.T; el.style.setProperty('--p', k.toFixed(3)); el.classList.toggle('late', k < .28); if (t.got && !el.dataset.got) { el.dataset.got = 1; el.querySelector('.need').textContent = 'G3P 하나 더'; } }
}
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html.startsWith('<img') ? html : `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2400); }
function banner(text, sub) { const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; if (sub) { const p = document.createElement('p'); p.innerHTML = sub; e.appendChild(p); } $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : sub ? 2800 : 1500); if (sub) e.style.animationDuration = '2.8s'; }

// ---------- 일어난 일 ----------
const NO = { hand: '손에 든 것부터 내려놓으세요', home: '여기에 넣는 것이 아닙니다', dry: '다 떨어졌습니다. 빈 것을 돌려놓으세요', dark: '밤에는 빛이 없어 만들지 못합니다', broken: '전자가 끊겨 멈췄습니다', shut: '낮에는 기공이 닫혀 있습니다', night: '낮이 되면 꺼냅니다', order: '아직 주문이 없습니다', tray: '다 된 것부터 꺼내세요', full: '더 놓을 자리가 없습니다', max: '아홉 개까지 듭니다', nothing: '재료부터 넣으세요', fine: '지금은 고칠 곳이 없습니다', part: '빠진 운반체를 가져오세요' };
const PITCH = i => JU.note(4 + Math.min(i, 9)), OF = k => k === 'atp' || k === 'adp' ? 'coin' : k === 'nadph' || k === 'nadp' ? 'clack' : k === 'co2' || k === 'o2' ? 'pop' : 'wood';
function on(e) {
  const S = G.S, s = e.st >= 0 ? S.st[e.st] : null, W = G.W;
  switch (e.t) {
    case 'pick': snd(OF(e.k), { g: .2, f: PITCH(e.n) }); feel('grab'); break;
    case 'put': if (e.serve) { snd('bell', { g: .3 }); const o = W.S[e.st]; if (o) o.ring = .5; feel('serve'); } else { snd(OF(e.k), { g: .17, f: PITCH(e.left) * .75 }); feel('drop'); if (e.back && ITEM[e.k].empty && !e.left && !db.tips.back) { db.tips.back = 1; save(); } } break;
    case 'no': if (NO[e.why]) { snd('clack', { g: .14 }); feel('deny'); if (!$('says').querySelector('.no')) say(null, NO[e.why], 'no'); } break;
    case 'start': snd({ rub: 'stamp', grill: 'fire', pot: 'pot', pepc: 'stamp', split: 'clack', ppdk: 'thud', calvin: 'fan' }[s.type], { g: .3, dur: 1.4 }); feel('chop'); break;
    case 'done': W.pop(s, { n: 14, colors: ['#ffffff', '#ffe08a', '#ffd0a0'], speed: 1.8, up: 3.4, size: .07, life: .7 }); snd('chime', { f: JU.note(9), g: .2 }); feel('ready'); break;
    case 'right': {
      const nm = [`cv:${e.key}`, e.text]; ST.ask({ right: [nm], hint: e.hint || G.tut, q: e.key.startsWith('chain') ? `${CHAIN[e.key.slice(6)].a} 다음 운반체` : e.key === 'glc' ? '포도당 하나에 드는 G3P' : `${nm[1].split('→').pop().trim()}을 만드는 재료와 개수`, a: e.text });
      if (s) say(s, `<span>${chem(e.text)}</span>${e.pay ? `<i class="coin"></i><b>+${e.pay}</b>` : ''}`, 'good'); else if (e.key === 'glc') toast(`<img src="${IMG.glc}" alt=""><span>포도당 1 = <b>CO<sub>2</sub> 6 · ATP 18 · NADPH 12</b></span>`, 'good', 3400); else if (e.key.startsWith('chain')) toast(`<span><b>${chem(e.text)}</b></span>`, 'good', 3000); else if (e.key === 'one' && e.first) toast('<span>G3P 여섯 개 가운데 <b>하나</b>가 나가고 <b>다섯</b>은 RuBP로 돌아갑니다</span>', 'good', 3200); break;
    }
    case 'oops': {
      const nm = [`cv:${e.key}`, e.text]; ST.ask({ wrong: [nm], shown: [nm], q: s ? `${NM[s.type]}에 넣을 개수` : e.key, a: s && s.make ? Object.entries(s.in).map(([k, n]) => `${ITEM[k].n} ${n}`).join(' · ') : e.key }); const mk = e.key === 'order' ? 'red2' : e.key; db.miss[mk] = (db.miss[mk] || 0) + 1; save();
      if (e.key !== 'photo') say(s && s.make ? s : null, `<b>${chem(e.text)}</b>`, 'bad', 8); snd('thud', { g: .5 }); snd('gong', { g: .12, f: 180 }); feel('wrong'); st.shake = Math.max(st.shake, .16); if (s) W.pop(s, { n: 12, colors: ['#4a4038', '#8a7a6a'], speed: 1.6, up: 2, size: .1, life: .6, grav: 2 }); break;
    }
    case 'photo': W.pop(s, { n: 26, colors: ['#ffffff', '#cfe8ff'], speed: 3, up: 4, size: .1, life: .8 }); banner('광호흡', '루비스코가 O<sub>2</sub>를 붙였습니다. ATP만 쓰고 당은 만들지 못합니다'); break;
    case 'paid': { snd('coin', { g: .4 }); snd('run', { notes: [7, 9, 10, 12, 14].slice(0, 3 + Math.min(2, e.streak)), g: .15, gap: .07 }); feel('coin'); const v = S.at('serve')[0]; W.pop(v, { n: 16, chip: true, colors: ['#ffc531', '#ffe08a'], speed: 2.4, up: 5, size: .09, life: .9 }); say(v, `<i class="coin"></i><b>+${e.pay}</b>${e.streak > 1 ? `<small>연속 ${e.streak}</small>` : ''}`, 'good', 20); break; }
    case 'half': snd('chime', { f: JU.note(7), g: .16 }); break;
    case 'order': snd('bell', { g: .16 }); break;
    case 'late': snd('drum', { f: 70, g: .5 }); feel('lose'); toast('손님이 그냥 갔습니다', 'bad', 1800); break;
    case 'break': { const c = CHAIN[e.part]; snd('snap', { g: .5 }); feel('cut'); st.shake = .2; const g = $('tags').querySelector('.gap'), ch = W.chain, i = ['pq', 'pc', 'fd'].indexOf(e.part), p = st.px((ch.xs[i] + ch.xs[i + 1]) / 2, ch.y + .1, ch.z + .2); if (g) { g.hidden = false; g.style.left = p.x + 'px'; g.style.top = p.y + 'px'; } if (db.tips.chain) toast(`<span>전자가 끊겼습니다. <b>${chem(c.a)}</b>와 <b>${chem(c.b)}</b> 사이</span>`, 'bad', 4200); break; }
    case 'fix': { db.tips.chain = 1; save(); const g = $('tags').querySelector('.gap'); if (g) g.hidden = true; snd('run', { notes: [5, 9, 12], g: .16, gap: .06 }); feel('good'); break; }
    case 'air': snd('whoosh', { up: e.open ? 1 : 0, g: .24 }); feel('page'); toast(e.open ? '<span>기공이 열렸습니다. <b>CO<sub>2</sub></b>를 모으세요</span>' : '<span>기공이 닫혔습니다. 잎 안에 CO<sub>2</sub>가 줄고 <b>O<sub>2</sub></b>가 늘어납니다</span>', e.open ? 'good' : 'bad', 3000); break;
    case 'dusk': snd('gong', { g: .2 }); feel('night'); toast('<span>밤입니다. 기공이 열립니다. <b>CO<sub>2</sub></b>를 말산으로 모으세요</span>', 'night', 3400); break;
    case 'dawn': snd('chime', { f: JU.note(12), g: .2 }); feel('night'); toast('<span>낮입니다. 기공이 닫힙니다. <b>액포</b>에서 말산을 꺼내세요</span>', 'good', 3400); break;
    case 'swap': snd('tick', { g: .2, f: JU.note(e.me ? 9 : 6) }); feel('tap'); break;
    case 'dash': snd('whoosh', { up: 1, g: .1 }); feel('dashy'); break;
    case 'charge': if (Math.random() < .5) snd(e.k === 'atp' ? 'coin' : 'clack', { g: .05 }); break;
    case 'end': finish(e.stars); break;
  }
}

// ---------- 끝 ----------
const RIGHT = { fix: 'CO₂ 3 + RuBP 3 → 3-PGA 6', red1: '3-PGA 6 + ATP 6 → 1,3-BPG 6', red2: '1,3-BPG 6 + NADPH 6 → G3P 6', order: 'ATP로 1,3-BPG를 만든 다음에 NADPH를 쓴다', regen: 'G3P 5 + ATP 3 → RuBP 3', one: 'G3P 여섯 가운데 하나만 나간다', sum: 'CO₂ 3 + ATP 9 + NADPH 6 → G3P 1', pepc: 'CO₂ 3 + PEP 3 → 옥살아세트산 → 말산 3', split: '말산 3 → CO₂ 3 + 피루브산 3', ppdk: '피루브산 3 + ATP 3 → PEP 3', photo: '기공이 닫혀 CO₂가 줄면 루비스코가 O₂를 붙인다(광호흡)', 'chain-pq': 'PSII → PQ → 시토크롬 b₆f', 'chain-pc': '시토크롬 b₆f → PC → PSI', 'chain-fd': 'PSI → Fd → NADP⁺ 환원효소' };
function finish(stars) {
  if (G.ended) return; G.ended = true; music(); const S = G.S, id = G.lv.id, old = db.stars[id] || 0, best = db.best[id] || 0; ST.end(stars ? 'clear' : 'loss', { points: S.score }); db.stars[id] = Math.max(old, stars); db.best[id] = Math.max(best, S.score); if (stars && G.blind) db.blind[id] = 1; save(); banner('영업 끝');
  snd(stars ? 'run' : 'drum', stars ? { notes: [5, 7, 9, 10, 12, 14], g: .16, gap: .09 } : { f: 62, g: .8, dur: .9 }); feel(stars ? 'gong' : 'lose');
  const seen = {}, ws = S.wrong.filter(w => RIGHT[w.key] && !seen[w.key] && (seen[w.key] = 1)), u = S.used, next = G.lv.star.find(x => S.score < x);
  setTimeout(() => { if (G.S !== S) return; ov('end', `<h2>${stars ? '장사 끝' : '오늘은 손해입니다'}</h2><div class="stars" aria-label="별 ${stars}개">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * .22}s"></i>`).join('')}</div><p class="lead"><i class="coin"></i><b class="won">${S.score}</b>${S.score > best && best ? ' 새 기록' : ''}${next ? ` · 다음 별까지 ${next - S.score}` : ''}</p>
    <ul class="saved"><li>${im('g3p')}<b>낸 G3P ${S.sent}</b></li>${u.co2 ? `<li>${im('co2')}<b>CO<sub>2</sub> ${u.co2}</b></li>` : ''}<li>${im('atp')}<b>ATP ${u.atp}</b></li><li>${im('nadph')}<b>NADPH ${u.nadph}</b></li></ul>${ws.length ? `<h3>다시 볼 것</h3><ul class="wrongs">${ws.map(w => `<li><img src="${IMG[ITEM[w.k] ? w.k : 'co2']}" alt=""><span>${chem(RIGHT[w.key])}</span></li>`).join('')}</ul>` : S.right ? '<p class="fine">개수를 한 번도 틀리지 않았습니다.</p>' : ''}
    <div class="row end">${stars && id < LEVELS.length ? `<button class="big" data-act="stage" data-id="${id + 1}" data-k="nextst">다음 판</button><button class="btn" data-act="go" data-id="${id}" data-k="again">다시</button>` : `<button class="big" data-act="go" data-id="${id}" data-k="again">다시</button>`}<button class="btn" data-act="home" data-k="home">차림표</button></div>`); for (let i = 1; i <= stars; i++) snd('chime', { f: JU.note(6 + i * 2), g: .2, at: i * .22 }); }, JU.fast ? 0 : 1500);
}

// ---------- 연습: 새 부엌에서는 한 바퀴를 화살표와 글로 따라가게 한다. 그동안 시계와 손님은 멈춘다 ----------
const CNT = { 3: '세 개', 5: '다섯 개', 6: '여섯 개', 9: '아홉 개' };
// 다음에 할 일 하나를 [조리대, 글] 로 돌려준다. 다른 요리사가 할 일이면 [null, 글]. 한 바퀴를 마쳤으면 null
function lesson() {
  const S = G.S, L = G.lv, a = k => S.at(k).find(s => s.who[S.me]) || S.at(k)[0], h = S.chefs[S.me].hold, k = h && h.k, inn = (s, q) => s.in[q] || 0, has = (s, q) => s.out.some(o => o.k === q), A = `<kbd>${keyName('a')}</kbd>`, X = `<kbd>${keyName('x')}</kbd>`, nm = q => `<b>${ITEM[q].n}</b>`, to = s => `${A}${s.make ? ' 누르고 있기:' : ''} ${NM[s.type] || (s.type === 'hatch' ? '들창' : '빈 조리대')}에 놓기`;
  const free = t => S.st.filter(s => s.type === t && !s.put && s.who && s.who[S.me]).sort((p, q) => Math.hypot(p.x - S.chefs[S.me].x, p.z - S.chefs[S.me].z) - Math.hypot(q.x - S.chefs[S.me].x, q.z - S.chefs[S.me].z))[0], laid = q => S.st.find(s => s.put && s.put.k === q && s.who && s.who[S.me]) || S.st.find(s => s.put && s.put.k === q);
  const away = () => { const s = k === 'adp' ? a('atp') : k === 'nadp' && S.at('nad').some(n => n.who[S.me]) ? a('nad') : k === 'pyr' && L.night ? a('starch') : L.two && k !== 'g3p' && free('hatch') || free('shelf'); return [s, k === 'adp' || k === 'nadp' ? `${A} 빈 ${nm(k)} 돌려놓기. 그래야 다시 채워집니다` : to(s)]; };
  // 조리대 s 에 재료 q 를 n 개까지. from 에서 집는다
  const bring = (s, q, n, from, why) => { if (inn(s, q) >= n) return null; if (k === q) return from && from.give === q && inn(s, q) + h.n < n ? [from, `${A} 누르고 있기: ${nm(q)} ${CNT[n]}`] : [s, to(s)]; if (h) return away(); const l = laid(q), f = l || from; return [f, (from && from.give === q && !l ? `${A} 누르고 있기: ${NM[from.type] === ITEM[q].n ? '' : NM[from.type] + '에서 '}${nm(q)} ${CNT[n]}` : `${A} ${nm(q)} 가져오기`) + (why ? `. ${why}` : '')]; };
  const cook = (s, word) => h ? away() : [s, `${X} ${s.make.steps[s.step].hold ? '누르고 있기: ' : ''}${word}`]; let r;
  const rice = () => {
    const rub = a('rub'), gr = a('grill'), pot = a('pot'); if (rub.run) return [rub, `${X} 누르고 있기: CO₂가 RuBP에 붙습니다`]; if (gr.run) return [gr, gr.step ? 'NADPH가 1,3-BPG를 G3P로 환원합니다' : 'ATP가 3-PGA를 1,3-BPG로 바꿉니다']; if (pot.run) return [pot, 'G3P 다섯이 RuBP 셋으로 돌아갑니다'];
    if (S.count.regen > 0) return null; if (k === 'g3p') return S.sent < 1 ? [a('serve'), `${A} <b>한 번만</b> 누르기: 여섯 가운데 <b>하나만</b> 나갑니다`] : [pot, `${A} 누르고 있기: 남은 <b>다섯 개</b>는 재생 솥에`];
    if (inn(pot, 'g3p') >= 5) return bring(pot, 'atp', 3, a('atp')) || cook(pot, '끓이기'); if (has(gr, 'g3p')) return h ? away() : [gr, `${A} 다 구운 ${nm('g3p')} 꺼내기`]; if (gr.keep.length) return bring(gr, 'nadph', 6, a('nad'), '이 단계에만 씁니다') || cook(gr, '굽기');
    if (inn(gr, 'pga') >= 6) return bring(gr, 'atp', 6, a('atp')) || cook(gr, '굽기'); if (k === 'pga') return [gr, to(gr)]; if (has(rub, 'pga')) return h ? away() : [rub, `${A} ${nm('pga')} 여섯 개 꺼내기`];
    return bring(rub, 'co2', 3, a('air')) || bring(rub, 'rubp', 3, pot, 'CO₂를 받는 것은 RuBP입니다') || cook(rub, '붙이기');
  };
  // 캘빈 회로가 한 솥으로 도는 부엌의 뒷부분
  const oven = () => { const o = a('calvin'), d = a('split'); if (k === 'g3p') return [a('serve'), `${A} ${nm('g3p')} 내보내기`]; if (o.run) return [o, 'CO₂ 3 · ATP 9 · NADPH 6이 G3P 하나가 됩니다']; if (has(o, 'g3p')) return h ? away() : [o, `${A} ${nm('g3p')} 꺼내기`]; if (S.sent > 0) return null;
    if (d.run) return [d, '말산에서 CO₂가 떨어져 나옵니다']; if (inn(d, 'mal') >= 3) return cook(d, '가르기'); if (k === 'mal') return [d, to(d)]; if (inn(o, 'co2') < 3) { if (k === 'co2') return [o, to(o)]; if (has(d, 'co2')) return h ? away() : [d, `${A} ${nm('co2')} 꺼내기`]; return null; }
    return bring(o, 'atp', 9, a('atp')) || bring(o, 'nadph', 6, S.at('nad').find(n => n.who[S.me])) || cook(o, '돌리기'); };
  const fix = src => { const e = S.at('pepc')[0]; if (e.run) return [e, `${X} 누르고 있기: 옥살아세트산이 되었다가 말산으로 바뀝니다`]; if (has(e, 'mal')) return h ? away() : [e, `${A} ${nm('mal')} 꺼내기`]; return bring(e, 'pep', 3, src) || bring(e, 'co2', 3, S.at('air')[0]) || cook(e, '붙이기'); };
  if (!L.two && !L.night) return rice();
  if (L.night) {
    const v = a('vac'); if (S.night) { if (k === 'mal') return [v, `${A} 누르고 있기: 말산을 <b>액포</b>에 넣어 둡니다`]; if (v.stock >= 3 && !h) { S.turn(); return [v, '낮이 되었습니다']; } return fix(a('starch')); }
    r = oven(); if (r) return r; if (S.sent > 0) return null; return h ? away() : [v, `${A} 액포에서 ${nm('mal')} 꺼내기`];
  }
  // 옥수수: 두 방. 닿지 않는 조리대면 요리사를 바꾸라고 한다
  const e = S.at('pepc')[0], d = S.at('split')[0], o = S.at('calvin')[0], p = S.at('ppdk')[0], me = S.me, on = q => S.at('hatch').find(s => s.put && s.put.k === q), other = w => [null, `<kbd>${keyName('s')}</kbd> 요리사 바꾸기: ${w}`]; if (S.count.ppdk > 0 && S.sent > 0) return null;
  const left = () => { if (k === 'nadph' && inn(o, 'nadph') + h.n < 6) return [a('nad'), `${A} 누르고 있기: ${nm('nadph')} ${CNT[6]}`]; if (k === 'mal') return [free('hatch'), `${A} 들창에 놓기. 말산은 <b>원형질연락사</b>로 건너갑니다`]; if (k === 'nadph') return [free('hatch'), `${A} 들창에 놓기`]; if (k === 'nadp' || k === 'adp') return away(); if (S.count.split > 0 && !(S.count.sum > 0) && !on('nadph') && inn(o, 'nadph') < 6 && !o.run) return bring(o, 'nadph', 6, a('nad'), '유관속초세포에서는 거의 만들지 않습니다'); if (on('pyr') || k === 'pyr' || inn(p, 'pyr') || p.run) return p.run ? [p, '피루브산이 ATP를 써서 PEP가 됩니다'] : bring(p, 'pyr', 3, null, '엽육세포로 돌아온 것') || bring(p, 'atp', 3, a('atp')) || cook(p, '되살리기'); if (!(S.count.split > 0) && !on('mal') && !inn(d, 'mal')) return fix(p); return null; };
  const right = () => { if (k === 'pyr') return [free('hatch'), `${A} 들창에 놓기. 피루브산은 엽육세포로 돌아갑니다`]; if (!(S.count.split > 0) && !d.run && !inn(d, 'mal') && k !== 'mal') return on('mal') ? [on('mal'), `${A} ${nm('mal')} 받기`] : null; if (k === 'nadph') return [o, to(o)]; if (inn(o, 'co2') >= 3 && inn(o, 'atp') >= 9 && inn(o, 'nadph') < 6 && !o.run) return on('nadph') ? (h ? away() : [on('nadph'), `${A} ${nm('nadph')} 받기`]) : null; r = oven(); if (r) return r; if (has(d, 'pyr')) return h ? away() : [d, `${A} 남은 ${nm('pyr')} 꺼내기`]; return null; };
  r = me ? right() : left(); if (r) return r; if (h) return away(); S.me = 1 - me; r = me ? 1 : 0; S.me = me; return other(me ? '엽육세포 쪽' : '유관속초세포 쪽');
}
// 한 번만 보여 주는 도움말(시계는 그대로 간다)
function tip() {
  const S = G.S, h = S.chefs[S.me].hold, gr = S.at('grill')[0], c = S.at('chain')[0];
  if (S.broken && c && !db.tips.chain) return ['chain', c, `전자가 끊겼습니다. <b>${CHAIN[S.broken.part].a}</b>와 <b>${CHAIN[S.broken.part].b}</b> 사이의 운반체를 화살표 자리에 끼우세요`]; if (!S.L.auto && !db.tips.back) { if (h && ITEM[h.k].empty) return ['back', S.at(h.k === 'adp' ? 'atp' : 'nad').find(s => s.who[S.me]) || null, `빈 <b>${ITEM[h.k].n}</b>는 만든 자리에 돌려놓아야 다시 채워집니다`]; if (gr && gr.back.length && !gr.out.length && !h) return ['back', gr, `쓰고 남은 <b>${ITEM[gr.back[0].k].n}</b>를 꺼내세요`]; }
  return null;
}
function coach() {
  const el = $('coach'), hide = () => { if (!el.hidden) { el.hidden = true; G.W.guide(null); } }; if (G.ended || !$('ov').hidden) return hide(); let st0, t;
  el.classList.toggle('tip', !G.tut); if (G.tut) { const r = lesson(); if (!r) { G.tut = false; db.seen[G.lv.id] = 1; save(); hide(); banner('이제 손님이 옵니다'); snd('run', { notes: [5, 7, 9, 12], g: .16, gap: .08 }); feel('gong'); music(); return; } [st0, t] = r; } else { const r = tip(); if (!r) return hide(); [, st0, t] = r; }
  G.W.guide(st0, !st0 && G.S.chefs.length > 1 && G.tut ? G.S.chefs[1 - G.S.me] : null); const h = t.replace(/₂/g, '<sub>2</sub>').replace(/₆/g, '<sub>6</sub>').replace(/⁺/g, '<sup>+</sup>'); if (G.coachK !== h || el.hidden) { G.coachK = h; el.querySelector('p').innerHTML = h; el.hidden = false; }
}

// ---------- 조작 ----------
const ACT = {
  stage: b => intro(+b.dataset.id), go: b => start(+b.dataset.id, false), goBlind: b => start(+b.dataset.id, true), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how, book,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  pause: () => { if (!G.S || G.ended) return; G.pause = !G.pause; $('hold').hidden = !G.pause; G.mute = true; music(); PD.sync(); },
  quit: () => { if (G.ended || !ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>장사를 그만둘까요?</h2><p class="lead">이 판의 별은 남지 않습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); snd('wood', { g: .22 }); feel('tap'); const f = ACT[b.dataset.act]; if (f) f(b, e); if (b.dataset.act !== 'music' && b.dataset.act !== 'sound') music(); b.blur(); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : G.pause ? $('hold') : $('play');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return (ls.find(b => b.classList.contains('next') || b.classList.contains('big')) || ls[0]).focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
const playing = () => G.S && $('ov').hidden && !G.pause && !G.ended, KM = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'a', Enter: 'a', KeyJ: 'a', KeyE: 'x', KeyK: 'x', KeyX: 'x', ShiftLeft: 'b', ShiftRight: 'b', KeyL: 'b', KeyQ: 's', Tab: 's' }, held = {};
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code, k = KM[c]; document.body.classList.add('keys'); document.body.classList.remove('touch');
  if (c === 'Escape') { if (!$('ov').hidden) { if (G.ovId !== 'end') { e.preventDefault(); ovClose(); } } else if (G.S) { e.preventDefault(); if (G.pause) ACT.pause(); ACT.quit(); } return; }
  if (playing()) { if (k) { e.preventDefault(); held[k + ':' + c] = 1; JU.unlock(); } else if (c === 'KeyP' && !e.repeat) ACT.pause(); return; }
  if (c === 'KeyP' && G.pause && !e.repeat) return ACT.pause(); const ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; if (ar) { e.preventDefault(); step(...ar); }
});
document.addEventListener('keyup', e => { const k = KM[e.code]; if (k) delete held[k + ':' + e.code]; });
addEventListener('blur', () => { for (const k in held) delete held[k]; });
const key = k => { for (const q in held) if (q[0] === k) return 1; return 0; };
// 손가락: 왼쪽 아무 데나 대면 그 자리가 스틱이 된다
const T = { id: null, x: 0, z: 0, ox: 0, oy: 0, b: {} };
document.addEventListener('pointerdown', e => { document.body.classList.remove('keys'); if (e.pointerType === 'touch' && !document.body.classList.contains('touch')) { document.body.classList.add('touch'); layout(); } }, true);
$('pads').addEventListener('pointerdown', e => { JU.unlock(); const b = e.target.closest('[data-t]'); if (b) { T.b[b.dataset.t] = e.pointerId; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* 시험용 가짜 손가락 */ } e.preventDefault(); } });
$('scrGame').addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !playing() || T.id !== null || e.target.closest('button') || e.clientX > st.w * .56) return; T.id = e.pointerId; T.ox = e.clientX; T.oy = e.clientY; const s = $('stick'); s.classList.add('on'); s.style.left = T.ox + 'px'; s.style.top = T.oy + 'px'; });
addEventListener('pointermove', e => { if (e.pointerId !== T.id) return; const R = 46 * JU.unit(), dx = e.clientX - T.ox, dy = e.clientY - T.oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R); T.x = dx / d * k; T.z = dy / d * k; $('stick').firstElementChild.style.transform = `translate(${T.x * R}px, ${T.z * R}px)`; });
const up = e => { if (e.pointerId === T.id) { T.id = null; T.x = T.z = 0; const s = $('stick'); s.classList.remove('on'); s.style.left = s.style.top = ''; s.firstElementChild.style.transform = ''; } for (const k in T.b) if (T.b[k] === e.pointerId) { delete T.b[k]; const b = document.querySelector(`[data-t="${k}"]`); if (b) b.classList.remove('on'); } };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
// 컨트롤러는 판을 하는 동안 여기서 바로 읽는다(스틱을 눌러 기울인 만큼 걷는다). 단추 자리는 pad.js 와 같다
function pads() {
  const o = { x: 0, z: 0, a: 0, w: 0, b: 0, s: 0 }; let ls = []; try { ls = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return o; } const f = db.aBelow;
  for (const p of Array.from(ls || [])) { if (!p || p.connected === false || !p.buttons) continue; const dn = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .55) ? 1 : 0; let x = p.axes[0] || 0, z = p.axes[1] || 0; const m = Math.hypot(x, z); if (m < .2) x = z = 0; else { const k = Math.min(1, (m - .2) / .65) / m; x *= k; z *= k; } if (dn(14)) x = -1; if (dn(15)) x = 1; if (dn(12)) z = -1; if (dn(13)) z = 1; if (x || z) { o.x = x; o.z = z; } o.a |= dn(f ? 0 : 1); o.b |= dn(f ? 1 : 0); o.w |= dn(f ? 2 : 3); o.s |= dn(4) | dn(5) | dn(f ? 3 : 2); }
  return o;
}
function input() {
  const p = pads(), i = { x: key('r') - key('l') || p.x || T.x, z: key('d') - key('u') || p.z || T.z, a: key('a') || p.a || (T.b.a !== undefined ? 1 : 0), w: key('x') || p.w || (T.b.x !== undefined ? 1 : 0), b: key('b') || p.b || (T.b.b !== undefined ? 1 : 0), s: key('s') || p.s || (T.b.s !== undefined ? 1 : 0) }, m = Math.hypot(i.x, i.z); if (m > 1) { i.x /= m; i.z /= m; }
  if (G.mute) { if (!i.a && !i.w && !i.b && !i.s) G.mute = false; G.was = { a: 1, w: 1, b: 1, s: 1 }; return { x: 0, z: 0 }; }      // 창을 닫느라 누른 단추는 놓을 때까지 치지 않는다
  const w = G.was, r = { x: i.x, z: i.z, a: i.a, aHit: i.a && !w.a, w: i.w, wHit: i.w && !w.w, dash: i.b && !w.b, swap: i.s && !w.s }; G.was = i; return r;
}
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.pause ? 'p' : 'g',
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls[0] : ls[0] || null,
  zone: e => e.closest('.foot') ? 'foot' : '', wrap: () => false, scroll: () => !$('ov').hidden ? ($('ovBody').querySelector('.scroll') || $('ovBody')) : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); document.body.classList.remove('touch'); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? PD.wait : ovClose) : G.pause ? ACT.pause : G.S && !G.ended ? PD.wait : null,      // 판을 하는 동안 B 는 달리기다. 그만두려면 + 로 멈추거나 「그만」
  on: { plus: () => { if (!$('ov').hidden) return; if (G.S) ACT.pause(); else book(); }, minus: () => { if ($('ov').hidden) { if (G.S) book(); else how(); } } },
});

// ---------- 한 장면 ----------
let last = 0;
function frame(dt, blank, play) {
  if (st.size()) { if (G.demo && G.demo.tall !== tall()) { const id = G.demo.id; G.demo.W.free(); G.demo = null; scene(id); } layout(); }
  S3.tick(dt); const S = G.S;
  if (S) {
    const stop = G.pause || !$('ov').hidden || PD.held() || document.hidden, i = play || (stop || G.ended ? { x: 0, z: 0 } : input()); if (i.swap) S.swap();
    if (!stop && !G.ended) { let d = dt, f = true; while (d > 1e-5) { const q = Math.min(d, 1 / 30); S.step(q, Object.assign({}, i, { calm: G.tut, aHit: f && i.aHit, wHit: f && i.wHit, dash: f && i.dash })); f = false; d -= q; } }
    S.take().forEach(on); if (G.S === S) { const a = G.ended ? null : S.aim(S.chefs[S.me]); G.aim = a; G.W.aim(a); G.W.step(stop && !G.ended ? 0 : dt); hud(); bubbles(); held1(); coach(); if (S.left < 30 && tempo && tempo < 500 && !G.tut) music(); }
  } else if (G.demo) G.demo.W.step(dt);
  if (!blank) st.draw(dt);
}
function loop(t) { if (!window.KP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx }); if (window.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  try { st = S3.stage($('cv'), { back: '#8fcf72', tilt: 57, fov: 26, keep: Q.has('keep') }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); const P = PROPS.P, one = (f, p) => [f(), p || [0, 0, 0]], cook = k => { const c = PROPS.cook(k); return [[c.body], [c.head, [0, .55, 0]], [c.hat, [0, 1, -.02]]]; }, glc = (() => { const M = S3.make(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; M.ball(.1, '#c97428', { x: Math.cos(a) * .22, y: Math.sin(a) * .22, n: 14, r: .2 }).cyl(.03, .03, .2, '#e9cf9c', { x: Math.cos(a + .52) * .19, y: Math.sin(a + .52) * .19, rz: a + .52, n: 6 }); } return M.done(); })();
  const pics = [...Object.keys(ITEM).map(k => PROPS.LK[k] === 'stick' ? [k, [[PROPS.G[k].clone().rotateY(.62).scale(1, 1.25, 1.25)]], [0, 3.1, 1.7]] : [k, [[PROPS.G[k]]], ['nadph', 'nadp', 'pc'].includes(k) ? [-.3, .8, 3.7] : [-.1, 3, 2.2]]), ['glc', [[glc]], [0, .4, 4.6]], ...['rice', 'corn', 'cactus'].map(k => ['c:' + k, cook(k), [-.2, .7, 4.3]]),
    ['s:rub', [one(P.scoop)], [-.3, 1.4, 3.6]], ['s:grill', [one(P.grill), one(P.heat)]], ['s:pot', [one(P.pot), one(P.soup), one(P.ladle, [0, .46, 0])]], ['s:atp', [one(P.wheel, [0, .5, 0]), [PROPS.G.atp, [.5, 0, .5]]]], ['s:nad', [[PROPS.G.nadph]], [-.3, 1, 4.4]], ['s:chain', [[P.castle()]], [-.4, 1, 4.2]], ['s:air', (() => { const b = P.guard(); return [one(P.pore), [b], [b.clone().rotateY(Math.PI)]]; })()], ['s:pepc', [one(P.magnet)], [-.3, .8, 4.3]], ['s:split', [one(P.block), one(P.cleaver, [-.2, .42, 0])]], ['s:ppdk', [one(P.press), one(P.ram, [0, .5, -.06])]], ['s:calvin', [one(P.oven), one(P.disc)]], ['s:vac', [one(P.crock), one(P.stone, [0, .72, 0])]]];
  IMG = S3.shots(st, pics, 132, '#1f3a30'); title(); if (Q.has('go')) start(+Q.get('go') || 1, Q.has('blind')); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); });
}
const skip = (s, i) => { for (let n = 0; n < s * 30; n++) frame(1 / 30, true, i || { x: 0, z: 0 }); frame(1 / 30, false, i || { x: 0, z: 0 }); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.KP = { G, T, held, skip, st: () => st, db: () => db, frame, start, title, intro, input, lesson, keyName, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
