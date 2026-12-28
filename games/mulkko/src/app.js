/* 콩팥 물꼬지기 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 판은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>').replace(/⁻/g, '<sup>−</sup>').replace(/₃/g, '<sub>3</sub>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { SEG, ORDER, COLS, HALF, T, ITEM, HORM, DRUG, STAGES } = DATA, KEY = 'mulkko.v1', KEYS = '1234567890';
let db = { sound: true, music: true, buzz: true, aBelow: false, stars: {}, miss: {}, tut: false };
const G = { S: null, W: null, M: null, stage: null, ovId: '', ovDone: null, pause: false, speed: 1, slow: 1, card: '', aim: '', wrong: [], told: {}, done: {}, leakAt: {}, tut: -1, ended: false, askNow: null, askOpts: null, callAfter: false, callKey: '', why: {} };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
let st = null, IMG = {};
const short = id => T[id].s || T[id].n, stageOf = id => STAGES.find(s => s.id === +id);
// 짝마다 틀린 정도. 틀리면 하나 오르고 맞히면 조금씩 내려간다. 도감의 붉은 테가 이것을 본다
const err = k => { db.miss[k] = Math.min(6, (db.miss[k] || 0) + 1); save(); }, fit = k => { if (!db.miss[k]) return; db.miss[k] = Math.round((db.miss[k] - .34) * 100) / 100; if (db.miss[k] < .1) delete db.miss[k]; save(); };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);

// ---------- 음악 ----------
// 다섯 음으로 도는 짧은 가락. 물결이 오면 북이 붙고, 체액이 줄면 낮은 음이 깔린다
const TUNE = [[7, 0, 9, 0, 12, 0, 9, 7, 5, 0, 7, 0, 9, 0, 0, 0], [7, 0, 9, 0, 12, 14, 12, 0, 9, 0, 7, 0, 5, 0, 0, 0], [5, 0, 7, 0, 9, 0, 7, 5, 4, 0, 5, 0, 7, 0, 0, 0], [9, 7, 5, 0, 7, 0, 9, 0, 12, 0, 9, 0, 7, 0, 0, 0]], BASS = [0, 2, 1, 3];
function band(A, t, i) {
  const b = i % 16, bar = Math.floor(i / 16), m = TUNE[[0, 1, 2, 1, 0, 3, 2, 1][bar % 8]][b], play = G.S && G.S.state === 'run', low = G.S && G.S.hp < 35, v = G.S ? .8 : .62;
  if (m) { const f = JU.note(m); JU.osc(A, t, { f, dur: .24, g: .05 * v, a: .003 }); JU.osc(A, t, { f: f * 4, dur: .05, g: .011 * v, a: .001 }); }
  if (b % 4 === 0) JU.osc(A, t, { f: JU.note(BASS[bar % 4] - (b === 8 ? 3 : 5)), dur: .34, g: .07 * v, a: .004, type: 'triangle', lp: 700 });
  if (b % 4 === 2) JU.nz(A, t, { type: 'highpass', f: 6200, dur: .035, g: .02 * v });
  if (play) { if (b % 8 === 0) JU.osc(A, t, { f: 120, f2: 52, glide: .06, dur: .16, g: .1, a: .002, drive: 1.6 }); if (b % 8 === 4) JU.nz(A, t, { f: 1700, dur: .07, g: .04, q: .8 }); if (b % 2) JU.nz(A, t, { type: 'highpass', f: 7600, dur: .02, g: .011 }); }
  if (low && b % 8 === 0) JU.osc(A, t, { f: 98, dur: .5, g: .06, type: 'sawtooth', lp: 300 });
}
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 4 * 108); } else JU.bed.stop(); }

// ---------- 첫 화면 ----------
// 뒤에 깔리는 그림: 다섯 줄이 저절로 돌아간다(물음도 끝도 없는 판)
function demo() {
  const S = CORE.game({ ...STAGES[4], id: 0, pow: 1e6, salt: 1, wait: 9, waves: [{ flow: [['p', 'glu', 900, 2.6, 0], ['p', 'h2o', 900, 3.4, 1], ['dl', 'h2o', 900, 2.4, .5], ['tal', 'na', 900, 2.2, 0], ['dct', 'na', 900, 2.4, .8], ['pc', 'na', 900, 2.6, .3], ['pc', 'h2o', 900, 3, 1.2]] }] }, { seed: 4 });
  [[0, 7, 'pump'], [0, 0, 'sglt2'], [0, 1, 'aqp1'], [1, 0, 'aqp1'], [1, 6, 'aqp1'], [2, 7, 'pump'], [2, 0, 'nkcc2'], [2, 1, 'romk'], [3, 7, 'pump'], [3, 0, 'ncc'], [4, 7, 'pump'], [4, 0, 'enac'], [4, 1, 'aqp2'], [4, 6, 'romk']].forEach(([l, c, id]) => { S.cards[id].cool = 0; S.place(l, c, id); });
  S.call(); S.lanes[4].buff.adh = 1e9; S.take(); return S;
}
const starRow = n => `<span class="st" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function title() {
  if (G.S) leave(); G.trail = null; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; st.scene.background.set('#a64a4a'); st.tilt = 60;
  if (!G.M) { const S = demo(); G.M = WORLD.build(st, S, { xs: xsNow() }); G.M.S = S; st.shade(G.M.box.x0, G.M.box.x1, G.M.box.z0, G.M.box.z1); }
  const next = STAGES.find(s => !db.stars[s.id]) || STAGES[STAGES.length - 1];
  $('nodes').innerHTML = STAGES.map(s => { const n = db.stars[s.id] || 0; return `<li><button class="node${s === next ? ' next' : ''}${n ? ' done' : ''}" data-act="stage" data-id="${s.id}" data-k="n${s.id}" aria-label="${esc(`${s.id}번째 판 ${s.n} · 별 ${n}개`)}"><b>${s.id}</b><span class="nm">${esc(s.n)}</span><span class="ln">${esc(s.tag)}</span>${starRow(n)}</button></li>`; }).join('');
  toggles(); layout(); PD.sync();
}
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기` : ''; }

// ---------- 창 ----------
function ov(id, html, done) { aimOff(); G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const card = id => `<li class="card"><img src="${IMG[id]}" alt=""><div><b>${chem(T[id].n)}</b><em>${esc(T[id].where)}</em><p>${chem(T[id].does)}</p></div></li>`;
function intro(id) {
  G.seat = 'n' + id; const s = stageOf(id), before = STAGES.filter(p => p.id < s.id), h = s.horm.filter(x => !before.some(p => p.horm.includes(x))), n = s.learn.length + h.length;
  ov('intro', `<p class="over">${s.id}번째 판 · ${esc(s.lanes.map(x => SEG[x].n).join(' · '))}</p><h2>${esc(s.n)}</h2><p class="lead">${chem(s.lead)}</p>${n ? `<h3>이 판에서 익힐 ${[s.learn.length && '수송체', h.length && '호르몬'].filter(Boolean).join(' · ')}</h3><ul class="cards${n > 4 ? ' many' : ''}">${s.learn.map(card).join('')}${h.map(x => `<li class="card horm"><img src="${IMG['h:' + x]}" alt=""><div><b>${esc(HORM[x].n)}</b><em>${esc(HORM[x].hit.map(q => SEG[q].n).join(' · '))}</em><p>${chem(HORM[x].does)}</p></div></li>`).join('')}</ul>` : ''}
    <div class="row end"><button class="big" data-act="go" data-id="${s.id}" data-k="go">시작</button><button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
const GUIDE = [['i:glu', '물길로 떠내려오는 것을 건져 핏줄로 돌려보냅니다. 줄 끝까지 가서 오줌으로 새면 체액이 줄어듭니다.'], ['pump', '위쪽 카드를 고르고 빈칸에 세웁니다. 먼저 <b>Na⁺/K⁺ 펌프</b>를 세우세요. 펌프가 만드는 <b>Na⁺ 기울기</b>가 다른 카드의 값입니다. Na⁺을 함께 들이는 수송체는 그 줄에 펌프가 있어야 돕니다.'], ['nkcc2', '수송체마다 제 줄이 있습니다. 틀린 줄에 놓으면 튕겨 나가고 값의 반을 잃습니다. 그때 나오는 한 줄이 외울 것입니다.'], ['i:h2o', '물은 저절로 못 나갑니다. 근위세뇨관에서는 건진 용질을 따라, 하행각과 집합관에서는 속질의 소금에 끌려 나갑니다.'], ['h:adh', '호르몬은 고른 뒤 줄을 누릅니다. 듣는 줄이어야 듣습니다. 물결 앞에 몸 상태를 물으면 나올 호르몬을 맞히세요.'], ['drug', '이뇨제가 떠내려오면 제 표적을 잠급니다. 미리 표적을 맞히면 방패가 막아 줍니다. 잠긴 것은 세 번 두드리면 풀립니다.']];
const how = () => ov('how', `<h2>놀이법</h2><ol class="guide">${GUIDE.map(([k, t]) => `<li><img src="${IMG[k]}" alt=""><span>${chem(t).replace(/&lt;(\/?b)&gt;/g, '<$1>')}</span></li>`).join('')}</ol><p class="fine padonly">컨트롤러: 방향으로 칸 고르기 · A 세우기 · L R 카드 바꾸기 · ZL ZR 호르몬 · X 물결 부르기 · Y 빠르기 · + 멈춤 · − 도감 · B 뒤로</p><p class="fine nopad">자판: 화살표로 칸 고르기 · Enter 세우기 · 숫자 카드 · Q W E R 호르몬 · Space 물결 부르기 · F 빠르기 · P 멈춤 · Esc 뒤로</p><div class="row end"><button class="big" data-act="close" data-k="close">알겠어요</button></div>`);
// 도감: 줄마다 무엇이 있나. 자주 틀린 것은 붉은 테
function book() {
  const tc = (id, img, nm, k, sub) => `<span class="tc${db.miss[k || id] >= 1 ? ' weak' : ''}"><img src="${img}" alt=""><b>${chem(nm)}</b>${sub ? `<small>${sub}</small>` : ''}</span>`, none = '<span class="none">없음</span>';
  const rows = ORDER.map(seg => { const lum = Object.keys(T).filter(id => id !== 'pump' && T[id].home.includes(seg)), hs = Object.keys(HORM).filter(h => HORM[h].hit.includes(seg)), ds = Object.keys(DRUG).filter(d => DRUG[d].seg === seg);
    return `<tr><th>${esc(SEG[seg].n)}</th><td>${lum.map(id => tc(id, IMG[id], short(id), id, T[id].zone && seg === 'p' ? (T[id].zone === 'a' ? '앞부분' : '뒷부분') : '')).join('') || none}</td><td>${SEG[seg].pump ? tc('pump', IMG.pump, '펌프') : none}</td><td class="${SEG[seg].water ? '' : 'no'}">${SEG[seg].water ? '지나간다' : '못 지나간다'}</td><td>${hs.map(h => tc(h, IMG['h:' + h], HORM[h].n, 'h:' + h)).join('') || none}</td><td>${ds.map(d => tc(d, IMG.drug, DRUG[d].n, 'd:' + d)).join('') || none}</td></tr>`; }).join('');
  ov('book', `<h2>구간 도감</h2><div class="scroll"><table><thead><tr><th>줄</th><th>관강막(물길 쪽)</th><th>기저외측막</th><th>물</th><th>듣는 호르몬</th><th>잠그는 약</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3>호르몬은 언제 나오나</h3><ul class="whens">${Object.keys(HORM).map(h => `<li><img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> · ${chem(HORM[h].when)}<br>${chem(HORM[h].does)}</span></li>`).join('')}<li><img src="${IMG['h:anp']}" alt=""><span><b>ANP</b> · 체액이 넘쳐 심방이 늘어날 때<br>Na⁺ 재흡수와 RAAS를 억제해 Na⁺과 물의 배설을 늘린다</span></li>${Object.keys(DRUG).map(d => `<li class="med"><img src="${IMG.drug}" alt=""><span><b>${esc(DRUG[d].n)}</b> → ${chem(T[DRUG[d].hit].n)}<br>${chem(DRUG[d].tip)}</span></li>`).join('')}</ul>
    <p class="fine">붉은 테는 자주 틀린 것입니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 판 ----------
function start(id) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (G.S) leave(); if (G.M) { G.M.free(); G.M = null; }
  const s = stageOf(id), seed = Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6);
  Object.assign(G, { stage: s, S: CORE.game(s, { seed }), pause: false, slow: 1, card: s.bag[0], aim: '', wrong: [], told: {}, done: {}, leakAt: {}, why: {}, tut: s.id === 1 && !db.tut ? 0 : -1, ended: false, askNow: null, callAfter: false, callKey: '' });
  document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('toast').innerHTML = ''; st.scene.background.set('#8e3f3c'); st.tilt = 60;
  cardBtns(); hormBtns(); $('salt').hidden = s.salt === undefined; $('hold').hidden = true; world(); $('hp').querySelector('img').src = IMG['i:h2o']; $('pow').querySelector('img').src = IMG.pow;
  ST.begin('mulkko', { mode: '판', name: s.n, n: s.id });
  toast(chem(s.lead), 'info', 4200); if (PD.on && s.id > 1) toast('<b>L R</b> 카드 · ' + (s.horm.length ? '<b>ZL ZR</b> 호르몬 · ' : '') + '<b>A</b> 세우기 · <b>X</b> 물결', 'info', 6000); snd('whoosh', { up: 1, g: .3 }); hud(true); layout(); PD.sync();
}
function leave() { aimOff(); if (G.W) G.W.free(); G.W = G.S = null; $('tags').innerHTML = $('tiles').innerHTML = $('says').innerHTML = $('aims').innerHTML = $('horms').innerHTML = $('cards').innerHTML = ''; $('call').hidden = true; $('tut').hidden = true; }
// 판이 놓일 자리(카드 줄 아래) · 거기에 맞는 가로 배
function room() {
  const u = JU.unit(), tall = st.h > st.w * 1.05, low = st.h < 470; if (!G.S) return { u, tall, top: 0, t: (tall ? 60 : 30) * u, b: (tall ? 60 : 30) * u, l: 0, r: 0 };
  const top = $('bar').getBoundingClientRect().bottom || 138 * u, tw = Math.max(0, ...[...$('tags').querySelectorAll('.tag')].map(e => e.offsetWidth)) || (low ? 118 : 152) * u;
  return { u, tall, top, t: top + (low ? 30 : 46) * u, b: (tall ? 100 : 10) * u, l: tall ? 2 : tw + 6 * u, r: tall ? 2 : (low ? 74 : 96) * u };      // 왼쪽은 줄 이름, 오른쪽은 물결 단추의 자리
}
// 판이 가로 · 세로 어느 쪽에도 남지 않게 하는 가로 배: 세로에 걸려 있는 동안은 늘려도 작아지지 않으니, 작아지기 바로 앞까지 늘린다
function xsNow() { const r = room(); let best = .8; const d0 = st.fit(WORLD.boxOf(.8), r).dist; for (let xs = .9; xs < 2.35; xs += .1) { if (st.fit(WORLD.boxOf(xs), r).dist > d0 * 1.02) break; best = xs; } return Math.round(best * 10) / 10; }
function world() {
  if (G.W) G.W.free(); const W = G.W = WORLD.build(st, G.S, { xs: xsNow() }), S = G.S; st.shade(W.box.x0, W.box.x1, W.box.z0, W.box.z1);
  $('tags').innerHTML = W.tags.map(t => `<span class="tag" data-seg="${t.seg}">${esc(SEG[t.seg].n)}<small>${esc(SEG[t.seg].hint)}</small></span>`).join('') + W.ghosts.map(t => `<span class="tag off">${esc(SEG[t.seg].n)}<small>${STAGES.find(q => q.lanes.includes(t.seg)).id}번째 판에서 열림</small></span>`).join('');
  $('tiles').innerHTML = W.tiles.map((t, i) => `<button class="tl" data-act="tile" data-i="${i}" data-k="t${t.li}_${t.col}" aria-label="${esc(`${SEG[S.lanes[t.li].seg].n} ${t.col + 1}번째 칸`)}"></button>`).join('');
  $('aims').innerHTML = S.lanes.map(L => `<button class="aim" data-act="aim" data-li="${L.i}" data-k="a${L.i}" aria-label="${esc(SEG[L.seg].n)}"></button>`).join('');
  $('says').innerHTML = S.lanes.map(L => `<span class="say" data-li="${L.i}" hidden></span>`).join('');
}
const px = (x, y, z) => st.px(x, y, z);
function layout() {
  let R = room(); const { u, tall } = R; document.body.classList.toggle('tall', tall);
  if (G.S) {
    if (Math.abs(xsNow() - G.W.xs) > .15) { world(); PD.sync(); R = room(); }      // 창의 비가 크게 바뀌면 판을 다시 깐다
    const W = G.W; $('toast').style.top = R.top + 3 * u + 'px';      // 카드 줄 바로 아래 한 줄은 알림 자리
    st.look(st.fit(W.box, R));
    W.tiles.forEach((t, i) => { const zl = W.zOf(t.li), zm = zl + (W.half.z0 + W.half.z1) / 2, a = { x: px(t.x - W.half.x, .2, zm).x, y: px(t.x, .2, zl + W.half.z0).y }, b = { x: px(t.x + W.half.x, .2, zm).x, y: px(t.x, .2, zl + W.half.z1).y }, e = $('tiles').children[i]; t.px = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; e.style.cssText = `left:${t.px.x}px;top:${t.px.y}px;width:${Math.max(20, b.x - a.x)}px;height:${Math.max(26, b.y - a.y)}px`; });
    [...W.tags, ...W.ghosts].forEach((t, i) => { const p = px(t.x, .2, t.z), e = $('tags').children[i]; e.style.left = (tall ? 2 : Math.max(e.offsetWidth + 2, p.x)) + 'px'; e.style.top = (tall ? px(t.x, .2, t.z - .8).y : p.y) + 'px'; });
    G.S.lanes.forEach((L, i) => { const r = W.aim(i), a = px(r.x0, .2, r.z0), b = px(r.x1, .2, r.z1), e = $('aims').children[i], q = $('says').children[i], sa = W.sayAt(i), m = px(sa.x, .4, sa.z); e.style.cssText = `left:${a.x}px;top:${a.y}px;width:${b.x - a.x}px;height:${b.y - a.y}px`; q.style.left = m.x + 'px'; q.style.top = m.y + 'px'; });
  } else if (G.M) st.look(st.fit(G.M.box, R));
}

// ---------- 카드 ----------
function cardBtns() {
  $('cards').innerHTML = G.stage.bag.map((id, i) => `<button class="cd" data-act="card" data-id="${id}" data-k="c${id}" aria-label="${esc(`${T[id].n} · 값 ${T[id].cost}`)}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b><u><img src="${IMG.pow}" alt="">${T[id].cost}</u><i class="cool"></i><kbd class="keyonly">${KEYS[i]}</kbd></button>`).join('') + `<button class="cd dig" data-act="card" data-id="dig" data-k="cdig" aria-label="삽: 세운 것을 치운다"><img src="${IMG.spade}" alt=""><b>치우기</b><u>&nbsp;</u></button>`;
  pickCard(G.card, true);
}
function pickCard(id, quiet) { if (!G.S) return; aimOff(); G.card = id; document.querySelectorAll('.cd').forEach(b => b.classList.toggle('on', b.dataset.id === id)); if (!quiet) { snd('tick', { g: .12, f: JU.note(9) }); feel('tick'); } }
const cardStep = d => { if (!G.S || !$('ov').hidden) return; const ls = [...G.stage.bag, 'dig'], i = ls.indexOf(G.card); pickCard(ls[(i + d + ls.length) % ls.length]); };
const deny = (text, el) => { snd('clack', { g: .3 }); feel('deny'); if (text) toast(text, 'bad', 1500); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } };
// 칸을 눌렀다: 호르몬을 고른 중이면 그 줄에 쓰고, 잠긴 것은 두드리고, 빈칸이면 고른 카드를 세운다
function tile(i) {
  const S = G.S; if (!S || G.ended) return; const t = G.W.tiles[i], L = S.lanes[t.li], w = L.tiles[t.col]; if (G.aim) return cast(t.li);
  if (w) { if (w.lock > 0) return void S.pry(t.li, t.col); if (G.card === 'dig') return void S.dig(t.li, t.col); return deny('자리가 찼습니다. 삽으로 치울 수 있습니다'); }
  if (G.card === 'dig') return deny(); const id = G.card, r = S.place(t.li, t.col, id), name = [`mk:${id}`, `${T[id].n} → ${T[id].where}`], q = SEG[L.seg].n + (L.seg === 'p' ? (t.col < HALF ? ' 앞부분' : ' 뒷부분') : '');
  if (r === 'poor') return deny('Na⁺ 기울기가 모자랍니다', $('pow')); if (r === 'cool') return deny('이 카드는 아직 쉬는 중입니다');
  if (r === 'ok') { if (!G.done[id + L.seg]) { G.done[id + L.seg] = 1; ST.ask({ right: [name], hint: G.tut >= 0, q, a: T[id].n }); fit(id); } }
  else if (r === 'bounce') { ST.ask({ wrong: [name], shown: [name], q, a: T[id].n }); err(id); G.wrong.push({ id }); }
}

// ---------- 호르몬 ----------
function hormBtns() { $('horms').innerHTML = Object.keys(G.S.horm).map((h, i) => `<button class="hb" data-act="horm" data-h="${h}" data-k="h${h}" style="--c:${HORM[h].c}" aria-label="${esc(HORM[h].n)}"><img src="${IMG['h:' + h]}" alt=""><i class="cool"></i><b>${esc(HORM[h].s || HORM[h].n)}</b><kbd class="keyonly">${'QWER'[i]}</kbd></button>`).join(''); }
function aim(h) {
  if (!G.S || G.ended || !G.S.horm[h]) return; if (G.S.horm[h].cool > 0) return deny('이 호르몬은 아직 쉬는 중입니다'); if (G.aim === h) return aimOff(); aimOff(); G.aim = h; $('aims').hidden = false; $('scrGame').classList.add('aiming');
  document.querySelectorAll('.hb').forEach(b => b.classList.toggle('on', b.dataset.h === h)); toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> · 듣는 줄을 고르세요</span>`, 'info', 60000); snd('pluck', { f: JU.note(7), g: .2 }); PD.sync();
}
function aimOff() { if (!G.aim) return; G.aim = ''; $('aims').hidden = true; $('scrGame').classList.remove('aiming'); document.querySelectorAll('.hb.on').forEach(b => b.classList.remove('on')); $('toast').innerHTML = ''; PD.sync(); }
function cast(li) {
  const h = G.aim, S = G.S, L = S.lanes[li], name = [`mk:h:${h}`, `${HORM[h].n} → ${HORM[h].hit.map(q => SEG[q].n).join(' · ')}`]; aimOff(); const hit = S.cast(h, li); if (hit === null) return;
  if (hit) { ST.ask({ right: [name], q: `${HORM[h].n} · 듣는 줄`, a: SEG[L.seg].n }); fit('h:' + h); } else { ST.ask({ wrong: [name], shown: [name], q: `${HORM[h].n} · 듣는 줄`, a: SEG[L.seg].n }); err('h:' + h); G.wrong.push({ horm: h }); }
}
const hormStep = d => { if (!G.S || !$('ov').hidden || G.pause) return; const ls = Object.keys(G.S.horm).filter(h => G.S.horm[h].cool <= 0); if (!ls.length) return deny(Object.keys(G.S.horm).length ? '쓸 수 있는 호르몬이 없습니다' : ''); const i = ls.indexOf(G.aim), to = ls[i < 0 ? (d > 0 ? 0 : ls.length - 1) : i + d]; if (to) aim(to); else aimOff(); };

// ---------- 물결 앞의 물음: 몸 상태 → 호르몬 · 약 → 표적 ----------
const optName = o => o.startsWith('h:') ? (HORM[o.slice(2)] || { n: 'ANP' }).n : o, shuf = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const due = () => { const S = G.S; return S && !G.ended && !G.pause && $('ov').hidden && !G.aim && S.canCall() && S.next > 0 && S.next < (S.wave ? G.stage.wait - .6 : CORE.K.open - 1.5) && (S.nextAsk() || S.needGuard()); };
function prompt() { const a = G.S.nextAsk(); return a ? askState(a) : askGuard(); }
function askState(a) {
  const R = CORE.rng(G.S.wave * 11 + G.stage.id * 5 + 1), opts = G.askOpts = shuf(a.opts, R), word = opts.some(o => !o.startsWith('h:')); G.askNow = a;      // 글로만 된 것이 하나라도 있으면 모두 글로
  ov('rx', `<p class="over">몸 상태가 바뀌었습니다</p><h2>${chem(a.q)}</h2><p class="lead">${chem(a.line)}</p><div class="opts">${opts.map((o, i) => `<button class="opt${word ? ' word' : ''}" data-act="rx" data-i="${i}" data-k="q${i}">${word ? '' : `<img src="${IMG[o]}" alt="">`}<b>${chem(optName(o))}</b></button>`).join('')}</div>`);
  snd('gong', { f: 132, g: .26, dur: 1.2 }); return true;
}
function answer(btn) {
  const a = G.askNow, S = G.S; if (!a || !S) return; const pick = G.askOpts[+btn.dataset.i], r = S.answer(pick), nm = [`mk:${a.key}`, a.name], fx = a.fx || {}; G.askNow = null; if (!r) return ovClose();
  ST.ask(r.ok ? { right: [nm], q: a.q, a: optName(a.a) } : { wrong: [nm], shown: [nm], q: a.q, a: optName(pick) }); if (r.ok) fit(a.key); else { err(a.key); G.wrong.push({ ask: a }); }
  const next = () => { if (G.callAfter && !S.needGuard()) { G.callAfter = false; callWave(); } }, img = a.a.startsWith('h:') ? IMG[a.a] : '';
  if (r.ok) { snd('run', { notes: [7, 9, 12, 14], inst: 'pluck', g: .18 }); feel('good'); $('ov').hidden = true; G.ovId = ''; toast(`${img ? `<img src="${img}" alt="">` : ''}<span>${chem(a.why)}</span>`, 'good', 6000); (fx.ready || []).filter(h => S.horm[h]).forEach(h => toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> 준비됨 · 지금 바로 쓸 수 있습니다</span>`, 'good', 4200)); next(); return PD.sync(); }
  snd('thud', { g: .6 }); feel('wrong'); ov('why', `<div class="ask">${img ? `<img src="${img}" alt="">` : ''}<div><p class="over no">아닙니다</p><h2>${chem(optName(a.a))}</h2></div></div><p class="lead">${a.bad && a.bad[pick] ? chem(a.bad[pick]) + '.<br>' : ''}${chem(a.why)}.</p><div class="row end"><button class="big" data-act="close" data-k="close">확인</button></div>`, next);
}
function askGuard() {
  const S = G.S, d = S.nextDrugs()[0]; if (!d || !S.needGuard() || G.ended) return false; const hit = DRUG[d].hit, R = CORE.rng(S.wave * 7 + G.stage.id * 13 + 3), all = ['sglt2', 'nhe3', 'aqp1', 'nkcc2', 'romk', 'ncc', 'enac', 'aqp2'].filter(x => x !== hit);
  const mine = shuf(all.filter(x => G.stage.bag.includes(x)), R), rest = shuf(all.filter(x => !G.stage.bag.includes(x)), R), opts = shuf([hit, ...[...mine, ...rest].slice(0, 3)], R);
  ov('guard', `<div class="drug"><img src="${IMG.drug}" alt=""><div><p class="over">다음 물결에 약이 떠내려옵니다</p><h2>${esc(DRUG[d].n)}${DRUG[d].sub ? `<small>${esc(DRUG[d].sub)}</small>` : ''}</h2></div></div><p class="lead">어느 수송체를 잠글까요? 맞히면 그 수송체에 방패가 씌워집니다.</p><div class="opts">${opts.map(id => `<button class="opt" data-act="guard" data-id="${id}" data-d="${d}" data-k="g${id}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b></button>`).join('')}</div>`);
  snd('gong', { f: 110, g: .3, dur: 1.4 }); return true;
}
function guard(id, d) {
  const S = G.S, ok = DRUG[d].hit === id, name = [`mk:d:${d}`, `${DRUG[d].n} → ${T[DRUG[d].hit].n}`]; ST.ask(ok ? { right: [name], q: `${DRUG[d].n}의 표적`, a: T[id].n } : { wrong: [name], shown: [name], q: `${DRUG[d].n}의 표적`, a: T[id].n }); S.setGuard(ok ? id : '');
  const next = () => { if (G.callAfter) { G.callAfter = false; callWave(); } };
  if (ok) { fit('d:' + d); snd('bell', { g: .16 }); feel('guard'); ovClose(); toast(`<img src="${IMG.shield}" alt=""><span><b>${chem(short(id))}</b>에 방패를 씌웁니다</span>`, 'good', 2600); return next(); }
  err('d:' + d); G.wrong.push({ drug: d }); snd('thud', { g: .6 }); feel('wrong');
  ov('why', `<div class="ask"><img src="${IMG[DRUG[d].hit]}" alt=""><div><p class="over no">아닙니다</p><h2>${esc(DRUG[d].n)} → ${chem(T[DRUG[d].hit].n)}</h2></div></div><p class="lead">${chem(DRUG[d].tip)}. 이번에는 방패가 없습니다. 잠기면 세 번 두드려 푸세요.</p><div class="row end"><button class="big" data-act="close" data-k="close">확인</button></div>`, next);
}

// ---------- 물결 ----------
function callWave() { const S = G.S; if (!S || !S.canCall() || G.ended || G.pause) return; if (S.nextAsk() || S.needGuard()) { G.callAfter = true; if (prompt()) return; } if (S.call()) { JU.unlock(); if (G.tut >= 0) { G.tut = -1; db.tut = true; save(); } } }
function callBtn() {
  const S = G.S, el = $('call'), show = S.canCall() && !G.ended; if (!show) { if (!el.hidden) { el.hidden = true; G.callKey = ''; PD.sync(); } return; }
  const key = String(S.wave); if (G.callKey !== key) {
    G.callKey = key; const n = S.peek(), list = Object.keys(n).sort((a, b) => (b.startsWith('drug') - a.startsWith('drug')) || n[b] - n[a]);
    el.innerHTML = `<button class="go" data-act="call" data-k="call" aria-label="물결 ${S.wave + 1} 부르기"><i class="ringer"></i><b>물결 ${S.wave + 1}</b><span></span><kbd class="padonly">X</kbd></button><div class="peek">${list.map(k => `<span class="pk${k.startsWith('drug') ? ' med' : ''}" title="${esc(k.startsWith('drug') ? DRUG[k.slice(5)].n : ITEM[k].n)}"><img src="${IMG[k.startsWith('drug') ? 'drug' : 'i:' + k]}" alt=""><b>${k.startsWith('drug') ? esc(DRUG[k.slice(5)].n) : n[k]}</b></span>`).join('')}</div>`; el.hidden = false; PD.sync();
  }
  const s = el.querySelector('.go span'), left = S.next > 0 ? Math.ceil(S.next) : 0, tx = left ? `${left}초` : '시작', full = S.wave ? G.stage.wait : CORE.K.open; if (s.textContent !== tx) s.textContent = tx; el.querySelector('.ringer').style.setProperty('--p', S.next > 0 ? 1 - S.next / full : 0); el.classList.toggle('first', !S.wave);
}

// ---------- 머리줄 · 카드 줄 ----------
const HU = {};
const put = (k, v, f) => { if (HU[k] !== v) { HU[k] = v; f(v); } };
// 줄이 멈춘 까닭. 무엇을 세우라고는 하지 않는다
const WHY = { pump: ['pump', '펌프가 없어 멈춤'], pull: ['i:h2o', '건진 용질이 없어 물이 안 따라옴'], salt: ['i:na', '속질이 싱거워 물이 안 끌려 나옴'], adh: ['h:adh', 'ADH가 없어 닫혀 있음'], pth: ['h:pth', 'PTH가 없어 Ca²⁺을 못 붙잡음'], nkcc2: ['nkcc2', 'NKCC2가 돌아야 밀려 나옴'], enac: ['enac', 'ENaC가 돌아야 분비됨'] };
function hud(force) {
  const S = G.S; if (!S) return; if (force) for (const k in HU) delete HU[k];
  put('hp', Math.ceil(S.hp), v => { const e = $('hp'); e.querySelector('b').style.width = v + '%'; e.querySelector('span').textContent = v; e.classList.toggle('low', v < 40); e.setAttribute('aria-valuenow', v); });
  put('pow', Math.floor(S.pow), v => { $('pow').querySelector('span').textContent = v; }); put('wave', S.wave, v => { $('wave').innerHTML = `물결 <b>${v}</b><i>/ ${G.stage.waves.length}</i>`; });
  if (G.stage.salt !== undefined) put('salt', Math.round(S.salt * 40), v => { const e = $('salt'); e.querySelector('b').style.width = v / .4 + '%'; e.lastElementChild.textContent = 300 + Math.round(v / 40 * 18) * 50; });
  for (const b of $('cards').children) { const id = b.dataset.id; if (id === 'dig') continue; const c = S.cards[id], p = Math.ceil(c.cool / c.full * 20) / 20, poor = S.pow < T[id].cost; if (b._p !== p) { b._p = p; b.style.setProperty('--p', p); } if (b._q !== poor) { b._q = poor; b.classList.toggle('poor', poor); } }
  for (const b of $('horms').children) { const h = S.horm[b.dataset.h], p = Math.ceil(h.cool / h.full * 30) / 30; if (b._p !== p) { b._p = p; b.style.setProperty('--p', p); b.classList.toggle('ready', !h.cool); } }
  // 잠긴 칸: 두드릴 번
  S.lanes.forEach(L => L.tiles.forEach((w, c) => { const b = $('tiles').children[L.i * COLS + c], k = w && w.lock > 0 ? w.pry : 0; if ((b._k || 0) !== k) { b._k = k; b.innerHTML = k ? `<em>두드리기 ${k}</em>` : ''; } }));
  S.lanes.forEach(L => { const e = $('says').children[L.i], now = performance.now(), y = G.why[L.i] || (G.why[L.i] = { k: '', t: 0, on: '' }); if (L.why !== y.k) { y.k = L.why; y.t = now; } const want = y.k && (JU.fast || now - y.t > 350) ? y.k : !y.k && now - y.t < 1300 ? y.on : y.k ? y.on : ''; if (want !== y.on) { y.on = want; e.hidden = !want; if (want) e.innerHTML = `<img src="${IMG[WHY[want][0]]}" alt="">${chem(WHY[want][1])}`; } });
  callBtn(); tutorial();
}
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html.startsWith('<img') ? html : `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2200); }
function banner(text) { document.querySelectorAll('.banner').forEach(b => b.remove()); const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : 1500); }

// ---------- 규칙이 알려 준 일 → 소리 · 글 ----------
const NOTE = { na: 5, glu: 9, hco3: 8, h2o: 7, pi: 10, ca: 4, k: 3 };
// 다음 줄로 넘어갈 때 한 번씩 알려 준다
const PASS = { h2o: { p: '근위세뇨관에서 못 건진 물은 하행각으로 넘어갑니다', dl: '하행각을 지난 물은 굵은 상행각과 초기 원위세뇨관에서는 못 나가고 집합관까지 갑니다' }, na: { tal: '굵은 상행각에서 못 건진 Na⁺은 초기 원위세뇨관으로 넘어갑니다', dct: '초기 원위세뇨관에서 못 건진 Na⁺은 집합관으로 넘어갑니다' }, ca: { tal: '굵은 상행각에서 못 건진 Ca²⁺은 초기 원위세뇨관으로 넘어갑니다' } };
function on(e) {
  G.W.on(e); const now = performance.now(), S = G.S;
  if (e.t === 'place') { snd('stamp', { g: .55 }); snd('pluck', { f: JU.note(7), g: .16, at: .05 }); feel('plant'); }
  else if (e.t === 'bounce') { snd('thud', { g: .6 }); feel('wrong'); toast(`<img src="${IMG[e.id]}" alt=""><span>${chem(e.why)}. <b>기울기 −${e.fee}</b></span>`, 'bad', 4600); const p = $('pow'); p.classList.remove('no'); void p.offsetWidth; p.classList.add('no'); }
  else if (e.t === 'dig') { snd('paper', { g: .3 }); feel('press'); }
  else if (e.t === 'grab' || e.t === 'side' || e.t === 'spit') { if (now - (G.grabAt || 0) > 90) { G.grabAt = now; snd('tick', { f: JU.note(NOTE[e.k] || 5), g: .07, dur: .09 }); } }
  else if (e.t === 'make') { if (now - (G.coinAt || 0) > 140) { G.coinAt = now; snd('coin', { g: .1 }); } }
  else if (e.t === 'pass') { const say = PASS[e.k] && PASS[e.k][S.lanes[e.from].seg]; if (say && !G.told[e.k + e.from]) { G.told[e.k + e.from] = 1; toast(`<img src="${IMG['i:' + e.k]}" alt=""><span>${chem(say)}</span>`, 'info', 4200); } }
  else if (e.t === 'leak') {
    if (now - (G.leakT || 0) > 160) { G.leakT = now; snd('drum', { f: 74, g: .4, dur: .22 }); feel('leak'); JU.flash('#ff3a2a', { a: .16 }); } const el = $('hp'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
    if (!G.leakAt[e.k] || now - G.leakAt[e.k] > 9000) { G.leakAt[e.k] = now; toast(`<img src="${IMG['i:' + e.k]}" alt=""><span><b>${chem(ITEM[e.k].n)}</b> 놓침 · ${e.v ? '핏줄에 그대로 남았습니다' : '오줌으로 샜습니다'}</span>`, 'bad', 2000); }
  }
  else if (e.t === 'wave') { banner(e.say || (e.last ? '마지막 물결' : `물결 ${e.i}`)); snd('drum', { f: 88, g: .7 }); snd('drum', { f: 118, g: .5, at: .16 }); snd('whoosh', { g: .3, at: .1, dur: .5 }); feel('flood'); }
  else if (e.t === 'early') { toast(`일찍 불러 기울기 <b>+${e.pow}</b>`, 'good', 1500); snd('coin', { g: .24 }); }
  else if (e.t === 'drug') { banner(DRUG[e.drug].n); snd('gong', { f: 98, g: .4, dur: 1.8 }); feel('gong'); }
  else if (e.t === 'lock') { snd('kkwaeng', { g: .22 }); feel('lockon'); if (now - (G.lockT || 0) > 1500) { G.lockT = now; toast(`<img src="${IMG.drug}" alt=""><span><b>${chem(short(DRUG[e.drug].hit))}</b> 잠김 · 세 번 두드려 푸세요</span>`, 'bad', 3200); } }
  else if (e.t === 'pry') { snd('clack', { g: .4, f: 1250 - e.left * 90 }); feel('pry'); if (!e.left) snd('run', { notes: [7, 9, 12], inst: 'pluck', g: .14 }); }
  else if (e.t === 'block') { snd('bell', { g: .2 }); snd('stamp', { g: .4 }); feel('guard'); toast(`<img src="${IMG.shield}" alt=""><span>막았습니다! ${chem(DRUG[e.drug].tip)}</span>`, 'good', 3800); }
  else if (e.t === 'cast') {
    if (e.hit) { toast(`<img src="${IMG['h:' + e.h]}" alt=""><span>${chem(HORM[e.h].does)}</span>`, 'good', 3000); snd('run', { notes: [5, 7, 9, 12], inst: 'pluck', g: .16 }); feel('horm'); }
    else { toast(`<img src="${IMG['h:' + e.h]}" alt=""><span>${chem(e.why)}</span>`, 'bad', 4600); snd('thud', { g: .5 }); feel('wrong'); }
  }
  else if (e.t === 'win') finish(true, e.stars); else if (e.t === 'lose') finish(false, 0);
}

// ---------- 끝 ----------
const wrongLine = w => w.ask ? `<li><img src="${w.ask.a.startsWith('h:') ? IMG[w.ask.a] : IMG['h:anp']}" alt=""><span>${chem(w.ask.name)}</span></li>` : w.horm ? `<li><img src="${IMG['h:' + w.horm]}" alt=""><span><b>${esc(HORM[w.horm].n)}</b> → ${esc(HORM[w.horm].hit.map(q => SEG[q].n).join(' · '))}</span></li>` : w.drug ? `<li><img src="${IMG.drug}" alt=""><span><b>${esc(DRUG[w.drug].n)}</b> → ${chem(T[DRUG[w.drug].hit].n)}</span></li>` : `<li><img src="${IMG[w.id]}" alt=""><span><b>${chem(T[w.id].n)}</b> → ${esc(T[w.id].where)}</span></li>`;
function finish(win, stars) {
  if (G.ended) return; G.ended = true; aimOff(); const S = G.S, id = G.stage.id, old = db.stars[id] || 0; ST.end(win ? 'clear' : 'loss', { points: Math.round(S.hp) });
  if (win) { db.stars[id] = Math.max(old, stars); save(); } snd(win ? 'run' : 'drum', win ? { notes: [5, 7, 9, 10, 12, 14], g: .16, gap: .09 } : { f: 62, g: .8, dur: .9 }); feel(win ? 'gong' : 'lose');
  const seen = {}, ws = G.wrong.filter(w => { const k = w.ask ? w.ask.key : w.horm ? 'h' + w.horm : w.drug ? 'd' + w.drug : w.id; if (seen[k]) return false; seen[k] = 1; return true; }), sv = Object.entries(S.saved).sort((a, b) => b[1] - a[1]), lost = Object.entries(S.lost);
  setTimeout(() => { if (!G.S || G.S !== S) return; ov('end', `<h2>${win ? '물꼬를 지켰습니다' : '체액이 바닥났습니다'}</h2>${win ? `<div class="stars" aria-label="별 ${stars}개">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * .22}s"></i>`).join('')}</div>` : ''}<p class="lead">${[win ? `남은 체액 ${Math.ceil(S.hp)}` : `${S.wave}번째 물결까지 버텼습니다`, S.tried ? `줄 맞힘 ${S.right} · 틀림 ${S.tried - S.right}` : '', lost.length ? `샌 것 ${lost.map(([k, n]) => `${ITEM[k].n} ${n}`).join(' · ')}` : ''].filter(Boolean).map(chem).join(' · ')}</p>
    <ul class="saved">${sv.map(([k, n]) => `<li><img src="${IMG['i:' + k]}" alt="${esc(ITEM[k].n)}"><b>${n}</b></li>`).join('')}</ul>${ws.length ? `<h3>다시 볼 것</h3><ul class="wrongs">${ws.map(wrongLine).join('')}</ul>` : win ? '<p class="fine">한 번도 틀리지 않았습니다.</p>' : ''}
    <div class="row end">${win && stageOf(id + 1) ? `<button class="big" data-act="stage" data-id="${id + 1}" data-k="nextst">다음 판</button><button class="btn" data-act="go" data-id="${id}" data-k="again">다시</button>` : `<button class="big" data-act="go" data-id="${id}" data-k="again">다시</button>`}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`); if (win) for (let i = 1; i <= stars; i++) snd('chime', { f: JU.note(6 + i * 2), g: .2, at: i * .22 }); }, JU.fast ? 0 : 1300);
}

// ---------- 첫 판 연습: 손가락이 다음에 누를 곳을 짚는다 ----------
function tutorial() {
  const el = $('tut'); if (G.tut < 0 || !$('ov').hidden || G.ended || G.pause) { if (!el.hidden) el.hidden = true; return; }
  const L = G.S.lanes[0], has = id => L.tiles.some(w => w && w.id === id); let key, text, pad = '';      // pad: 컨트롤러를 이었을 때만 보이는 단추 이름
  if (!has('pump')) { if (G.card !== 'pump') { key = 'cpump'; text = '펌프 카드를 고르세요'; pad = 'L'; } else { key = 't0_7'; text = '빈칸에 세우세요. 펌프가 Na⁺ 기울기를 만듭니다'; pad = 'A'; } }
  else if (!has('sglt2')) { if (G.card !== 'sglt2') { key = 'csglt2'; text = '이제 SGLT2 카드를 고르세요'; pad = 'R'; } else if (!G.S.can('sglt2')) { key = 'csglt2'; text = '기울기가 모일 때까지 기다리세요'; } else { key = 't0_0'; text = 'SGLT2는 앞부분(들어오는 쪽)에 세웁니다'; pad = 'A'; } }
  else { key = 'call'; text = '준비됐으면 물결을 부르세요'; pad = 'X'; }
  const t = document.querySelector(`#scrGame [data-k="${key}"]`); if (!t) { el.hidden = true; return; } const b = t.getBoundingClientRect(), left = b.left + b.width / 2 > st.w * .6, x = b.left + b.width / 2, y = b.top + b.height * .7, k = key + text;
  if (G.tutKey !== k || el.hidden) { G.tutKey = k; el.querySelector('p').innerHTML = chem(text) + (pad && `<kbd class="padonly">${pad}</kbd>`); el.hidden = false; } el.style.left = x + 'px'; el.style.top = y + 'px'; el.classList.toggle('left', left); el.classList.toggle('upside', y > st.h * .72);
}

// ---------- 조작 ----------
const ACT = {
  stage: b => intro(+b.dataset.id), go: b => start(+b.dataset.id), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how, book, rx: answer, guard: b => guard(b.dataset.id, b.dataset.d),
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  card: b => pickCard(b.dataset.id), tile: b => tile(+b.dataset.i), horm: b => aim(b.dataset.h), aim: b => cast(+b.dataset.li), call: callWave,
  speed: () => { G.speed = G.speed === 1 ? 2 : 1; document.querySelector('[data-act="speed"] span').textContent = '×' + G.speed; snd('tick', { g: .1 }); }, pause: () => { if (!G.S || G.ended) return; G.pause = !G.pause; $('hold').hidden = !G.pause; aimOff(); PD.sync(); },
  quit: () => { if (G.ended || !ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>판을 그만둘까요?</h2><p class="lead">이 판의 별은 남지 않습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['tile', 'card', 'horm', 'aim', 'call', 'speed', 'guard', 'rx'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
$('scrGame').addEventListener('pointerdown', e => { JU.unlock(); if (G.aim && !e.target.closest('button')) aimOff(); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : G.pause ? $('hold') : G.aim ? $('aims') : $('scrGame');
const zoneOf = e => e.closest('#hud') ? 'hud' : e.closest('#cards') ? 'cards' : e.closest('#horms') ? 'horm' : e.closest('#call') ? 'call' : e.closest('#tiles') ? 'tiles' : e.closest('#nodes') ? 'nodes' : e.closest('.foot') ? 'foot' : '', nameOf = e => e.id || e.dataset.k, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent);
// 처음 짚는 곳: 첫 화면은 방금 열었던 판(없으면 다음 판), 놀이 중에는 칸
const seatOf = ls => !G.S && $('ov').hidden ? ls.find(e => nameOf(e) === G.seat) || ls.find(e => e.classList.contains('next')) || ls[0] : !$('ov').hidden ? ls.find(e => e.classList.contains('big')) || ls[0] : ls.find(e => nameOf(e) === (G.tut >= 0 ? 't0_7' : 't0_0')) || ls[0];
/* 자판 화살표 · 컨트롤러 방향(d 1 왼 · 2 오 · 3 위 · 4 아래): 그쪽에 보이는 가장 가까운 단추로. 줄 단위로 옮기는 pad.js 의 보통 방식은 눈앞의 단추를 건너뛸 때가 있어
   콩팥 수비대에서 고쳐 쓴 것(2026-12-28)을 그대로 쓴다. 갔다가 반대로 누르면 떠난 단추로 돌아온다. */
function toward(cur, d) {
  const dx = [0, -1, 1, 0, 0][d], dy = [0, 0, 0, -1, 1][d], ls = buttons(), box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; }, p = box(cur), z = zoneOf(cur), from = G.trail; let best = null, bs = Infinity;
  if (from && from.to === nameOf(cur) && from.d === [0, 2, 1, 4, 3][d]) best = ls.find(e => nameOf(e) === from.at) || null;
  if (!best) for (const e of ls) {
    if (e === cur) continue; const q = box(e), f = (q.x - p.x) * dx + (q.y - p.y) * dy, s = dx ? Math.abs(q.y - p.y) : Math.abs(q.x - p.x), beside = s < (dx ? p.h + q.h : p.w + q.w) * .8, same = zoneOf(e) === z; if (f < 6) continue;
    if (!beside && s > f * (dx ? same ? 1 : .35 : 3)) continue;      // 맨 끝에서 더 눌러도 딴 데로 튀지 않는다. 옆으로는 거의 나란한 것만
    const k = (f + s * 1.5) * (beside ? 1 : 1 + s / f / 2) * (same ? .86 : zoneOf(e) === 'foot' ? 1.6 : 1) + (beside || s <= f * 1.1 ? 0 : 1e5); if (k < bs) { bs = k; best = e; }      // 비스듬할수록 멀게 친다. 아주 비스듬한 것은 곧은 것이 없을 때만
  }
  G.trail = best && { at: nameOf(cur), to: nameOf(best), d }; return best;
}
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : seatOf(ls); if (to) to.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!['end', 'guard', 'rx'].includes(G.ovId)) { e.preventDefault(); ovClose(); } } else if (G.aim) { e.preventDefault(); aimOff(); } else if (G.pause) { e.preventDefault(); ACT.pause(); } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (!G.S || !$('ov').hidden) return; const lo = k.toLowerCase();
  if (k === ' ') { e.preventDefault(); if (!e.repeat) callWave(); } else if (KEYS.includes(k)) { const id = [...G.stage.bag, 'dig'][KEYS.indexOf(k)]; if (id) pickCard(id); } else if (k === 'Backspace' || k === 'Delete') pickCard('dig'); else if (lo === 'p' || k === 'ㅔ') ACT.pause(); else if (lo === 'f' || k === 'ㄹ') ACT.speed(); else if ('qwer'.includes(lo) || 'ㅂㅈㄷㄱ'.includes(k)) { const h = Object.keys(G.S.horm)[Math.max('qwer'.indexOf(lo), 'ㅂㅈㄷㄱ'.indexOf(k))]; if (h) aim(h); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.pause ? 'p' : G.aim ? 'a' : 'g',
  pick: ls => seatOf(ls), zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : ['guard', 'rx'].includes(G.ovId) ? PD.wait : ovClose) : G.aim ? aimOff : G.pause ? ACT.pause : null,
  on: { x: () => { if (G.S && $('ov').hidden && !G.pause) callWave(); }, y: () => { if (G.S) ACT.speed(); }, l: () => cardStep(-1), r: () => cardStep(1), zl: () => hormStep(-1), zr: () => hormStep(1), plus: () => { if (!$('ov').hidden) return; if (G.S) ACT.pause(); else book(); }, minus: () => { if ($('ov').hidden) { if (G.S) book(); else how(); } } },
});

// ---------- 한 장면 ----------
let last = 0;
function frame(dt, blank) {
  if (st.size()) layout();
  S3.tick(dt);
  if (G.S) {
    const stop = G.pause || !$('ov').hidden || PD.held() || document.hidden, to = stop ? 0 : G.aim ? .2 : 1; G.slow = to ? G.slow + (to - G.slow) * Math.min(1, dt * 9) : 0; let d = dt * G.slow * (G.aim ? 1 : G.speed); const whole = d;
    if (!G.ended) while (d > 1e-5) { const q = Math.min(d, 1 / 30); G.S.step(q); d -= q; if (G.S.ev.length > 80) break; }
    G.S.take().forEach(on); if (due()) prompt(); if (G.S) { G.W.step(whole, stop && !G.ended ? 0 : dt); hud(); }
  } else if (G.M) { const S = G.M.S; S.hp = 100; S.salt = 1; S.step(Math.min(dt, .05)); S.take().forEach(e => { if (['grab', 'side', 'spit', 'make'].includes(e.t)) G.M.on(e); }); G.M.step(dt, dt); }
  if (!blank) st.draw(dt);
}
function loop(t) { if (!window.MK_APP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  try { st = S3.stage($('cv'), { back: '#a64a4a', tilt: 60, keep: Q.has('keep') }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); IMG = WORLD.shots(st, [...Object.keys(T).map(id => [id, WORLD.towerParts(id)]), ...Object.keys(ITEM).map(k => ['i:' + k, [[PROPS.cargo[k].bare]]]), ...['ang', 'pth', 'ald', 'adh', 'anp'].map(h => ['h:' + h, [[PROPS.horm[h]]]]), ['drug', [[PROPS.drug]]], ['shield', [[PROPS.shield]]], ['pow', [[MK.slope]]], ['spade', [[MK.spade]]]]);
  title(); if (Q.has('go')) start(+Q.get('go') || 1); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => layout());      // 글꼴이 늦게 오면 줄 이름의 너비가 바뀐다
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.MK_APP = { G, skip, st: () => st, db: () => db, frame, start, title, intro, tile, pickCard, aim, cast, callWave, prompt, answer, book, how, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
