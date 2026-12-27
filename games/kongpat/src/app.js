/* 콩팥 수비대 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 판은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>').replace(/⁻/g, '<sup>−</sup>').replace(/₃/g, '<sub>3</sub>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { T, SEG, MEM, ITEM, HORM, DRUG, STAGES } = DATA, KEY = 'kongpat.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, stars: {}, blind: {}, miss: {}, tut: false, seen: {} };
const G = { S: null, W: null, M: null, stage: null, ovId: '', ovDone: null, pause: false, speed: 1, slow: 1, ring: null, aim: '', blind: false, tut: -1, asked: 0, off: {}, wrong: [], t0: 0, coinAt: 0, coinN: 0, leakAt: {} };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
let st = null, IMG = {};
const short = id => T[id].s || T[id].n, placeName = (seg, side) => `${SEG[seg].n} · ${MEM[side]}`;
// 이 수송체의 집을 글로. 자리가 여럿이면 다 적는다
const homeOf = id => T[id].where;

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);

// ---------- 음악 ----------
// 다섯 음으로 도는 짧은 가락. 물결이 오면 북이 붙고, 체액이 줄면 낮은 음이 깔린다
const TUNE = [[5, 0, 7, 0, 9, 7, 5, 0, 6, 0, 8, 0, 7, 5, 4, 0], [5, 0, 7, 0, 10, 9, 7, 0, 8, 7, 6, 0, 5, 0, 0, 0], [3, 0, 5, 0, 7, 5, 3, 0, 4, 0, 6, 0, 8, 6, 4, 0], [5, 7, 9, 0, 10, 0, 9, 7, 6, 0, 7, 0, 5, 0, 0, 0]], BASS = [0, 3, 1, 2];
function band(A, t, i) {
  const b = i % 16, bar = Math.floor(i / 16), m = TUNE[[0, 0, 2, 1, 0, 3, 2, 1][bar % 8]][b], play = G.S && G.S.state === 'run', low = G.S && G.S.hp < 35, v = G.S ? .8 : .62;
  if (m) { const f = JU.note(m); JU.osc(A, t, { f, dur: .26, g: .055 * v, a: .003 }); JU.osc(A, t, { f: f * 4, dur: .05, g: .012 * v, a: .001 }); }
  if (b % 4 === 0) JU.osc(A, t, { f: JU.note(BASS[bar % 4] - (b === 8 ? 3 : 5)) / 1, dur: .34, g: .07 * v, a: .004, type: 'triangle', lp: 700 });
  if (b % 4 === 2) JU.nz(A, t, { type: 'highpass', f: 6200, dur: .035, g: .02 * v });
  if (play) { if (b % 8 === 0) JU.osc(A, t, { f: 120, f2: 52, glide: .06, dur: .16, g: .11, a: .002, drive: 1.6 }); if (b % 8 === 4) JU.nz(A, t, { f: 1700, dur: .07, g: .045, q: .8 }); if (b % 2) JU.nz(A, t, { type: 'highpass', f: 7600, dur: .02, g: .012 }); }
  if (low && b % 8 === 0) JU.osc(A, t, { f: 98, dur: .5, g: .06, type: 'sawtooth', lp: 300 });
}
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 4 * 104); } else JU.bed.stop(); }

// ---------- 첫 화면 ----------
function title() {
  if (G.S) leave(); document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true;
  const tall = st.h > st.w * 1.05; if (G.M && G.M.tall !== tall) { G.M.free(); G.M = null; } if (!G.M) G.M = WORLD.atlas(st, tall); const M = G.M; st.scene.background.set('#a64a4a'); st.shade(M.box.x0, M.box.x1, M.box.z0, M.box.z1); st.tilt = 58;
  const next = STAGES.find(s => !db.stars[s.id]) || STAGES[STAGES.length - 1];
  $('nodes').innerHTML = STAGES.map(s => { const n = db.stars[s.id] || 0; return `<li data-n="${s.id}"><button class="node${s === next ? ' next' : ''}${n ? ' done' : ''}" data-act="stage" data-id="${s.id}" data-k="n${s.id}" aria-label="${esc(`${s.id}번째 판 ${s.n} · 별 ${n}개`)}"><b>${s.id}</b>${db.blind[s.id] ? '<u title="이름표 없이 깸"></u>' : ''}</button><span class="nm">${esc(s.n)}</span><span class="st" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('');
  toggles(); layout(); PD.sync();
}
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 자리 고르기 · X 물결 부르기 · Y 빠르기 · ZL ZR 호르몬 · + 멈춤` : ''; }

// ---------- 창 ----------
function ov(id, html, done) { closeRing(); aimOff(); G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const card = id => `<li class="card"><img src="${IMG[id]}" alt=""><div><b>${chem(T[id].n)}</b><em>${esc(homeOf(id))}</em><p>${chem(T[id].does)}</p></div></li>`;
function intro(id) {
  const s = STAGES[id - 1], h = (s.horm || []).filter(x => !STAGES.slice(0, id - 1).some(p => (p.horm || []).includes(x)));
  ov('intro', `<p class="over">${id}번째 판</p><h2>${esc(s.n)}</h2><p class="lead">${chem(s.lead)}</p>${s.fresh.length || h.length ? `<h3>새로 나오는 ${[s.fresh.length && '수송체', h.length && '호르몬'].filter(Boolean).join(' · ')}</h3><ul class="cards${s.fresh.length + h.length > 4 ? ' many' : ''}">${s.fresh.map(card).join('')}${h.map(x => `<li class="card horm"><img src="${IMG['h:' + x]}" alt=""><div><b>${esc(HORM[x].n)}</b><p>${chem(HORM[x].does)}</p></div></li>`).join('')}</ul>` : ''}
    <div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">시작</button><button class="btn" data-act="goBlind" data-id="${id}" data-k="blind">이름표 가리고 시작</button><button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
const GUIDE = [['na', '물길로 떠내려오는 짐을 건져 핏줄로 돌려보냅니다. 튜브를 낀 짐이 오줌으로 새면 체액이 줄어듭니다.'], ['sglt2', '물길 쪽 벽은 관강막입니다. 짐을 건져 들이는 수송체를 세웁니다. 짝이 다 모여야 건집니다.'], ['pump', '핏줄 쪽 벽은 기저외측막입니다. 방에 쌓인 짐을 핏줄로 내보내는 수송체를 세웁니다. 없으면 방이 꽉 차서 앞쪽이 멈춥니다.'], ['nkcc2', '구간마다 맞는 수송체가 다릅니다. 틀리면 튕겨 나오고 값의 일부를 잃습니다.'], ['drug', '이뇨제는 정해진 수송체만 잠급니다. 물결이 오기 전에 방패를 씌우고, 잠기면 두드려 풉니다.']];
const how = () => ov('how', `<h2>놀이법</h2><ol class="guide">${GUIDE.map(([k, t]) => `<li><img src="${IMG[k] || IMG['i:' + k]}" alt=""><p>${chem(t)}</p></li>`).join('')}</ol><p class="fine">자판: 화살표로 자리 옮기기 · Enter 고르기 · 숫자 1 ~ 8 수송체 · Space 물결 부르기 · F 빠르기 · P 멈춤 · Esc 뒤로</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
const BOOK = [['p1', ['SGLT2', 'NHE3', '인산 공동수송체', 'AQP1'], ['pump', 'glut'], '안지오텐신 II'], ['p2', [], ['pump', 'glut'], ''], ['dl', [], [], ''], ['tal', [], ['pump', 'clc'], ''], ['dct', [], ['pump'], 'PTH'], ['pc', [], ['pump', 'aqp34'], '알도스테론 · ADH'], ['ia', [], ['ae'], ''], ['ib', [], ['hatp'], '']];
const AP = { p1: ['sglt2', 'nhe3', 'napi', 'aqp1'], p2: ['sglt1', 'nhe3', 'napi', 'aqp1'], dl: ['aqp1'], tal: ['nkcc2', 'romk'], dct: ['ncc'], pc: ['enac', 'romk', 'aqp2'], ia: ['hatp', 'hkatp'], ib: ['ae'] }, DR = { p1: 'SGLT2 억제제', tal: '푸로세미드', dct: '티아지드', pc: '아밀로라이드' };
function book() {
  const cell = l => l.map(id => `<span class="tc${db.miss[id] ? ' weak' : ''}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b></span>`).join('') || '<span class="none">없음</span>';
  ov('book', `<h2>수송체 도감</h2><div class="scroll"><table><thead><tr><th>구간</th><th>관강막(물길 쪽)</th><th>기저외측막(핏줄 쪽)</th><th>호르몬</th><th>막는 약</th></tr></thead><tbody>${BOOK.map(([s, , b, h]) => `<tr><th>${esc(SEG[s].n)}</th><td>${cell(AP[s])}</td><td>${s === 'dl' ? '<span class="none">AQP1이 양쪽에</span>' : cell(b)}</td><td>${esc(h || '')}</td><td>${esc(DR[s] || '')}</td></tr>`).join('')}</tbody></table></div><p class="fine">붉은 테는 틀린 적이 있는 수송체입니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 판 ----------
function start(id, blind) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (G.S) leave(); if (G.M) { G.M.free(); G.M = null; }
  const s = STAGES[id - 1]; Object.assign(G, { stage: s, S: CORE.game(s, { seed: Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6) }), pause: false, slow: 1, ring: null, aim: '', blind: !!blind, asked: 0, off: {}, wrong: [], t0: performance.now(), coinN: 0, leakAt: {}, tut: s.id === 1 && !db.tut ? 0 : -1, ended: false, why: {} });
  document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('toast').innerHTML = ''; st.scene.background.set('#8e3f3c'); st.tilt = 54;
  world(); hormBtns(); $('salt').hidden = !s.salt; $('hold').hidden = true; $('hp').querySelector('img').src = IMG['i:h2o'];
  ST.begin('kongpat', { mode: blind ? '이름표 없이' : '이름표 보며', name: s.n, n: s.id });
  toast(chem(s.lead), 'info', 3600); snd('whoosh', { up: 1, g: .3 }); hud(true); layout(); PD.sync();
}
function leave() { closeRing(); aimOff(); if (G.W) G.W.free(); G.W = G.S = null; $('tags').innerHTML = $('socks').innerHTML = $('says').innerHTML = $('aims').innerHTML = $('horms').innerHTML = ''; }
function world() {
  if (G.W) G.W.free(); const W = G.W = WORLD.build(st, G.S, { tall: st.h > st.w * 1.05 }); st.shade(W.box.x0, W.box.x1, W.box.z0, W.box.z1);
  $('tags').innerHTML = W.tags.map(t => `<span class="tag" data-seg="${t.seg}">${G.blind ? '?' : esc(SEG[t.seg].n)}</span>`).join('');
  $('socks').innerHTML = W.socks.map((s, i) => `<button class="sk ${s.side}" data-act="sock" data-i="${i}" data-k="s${s.ci}${s.side}${s.si}"></button>`).join('');
  $('aims').innerHTML = G.S.cells.map(c => `<button class="aim" data-act="aim" data-ci="${c.i}" data-k="c${c.i}" aria-label="${esc(SEG[c.seg].n)}"></button>`).join('');
  $('says').innerHTML = G.S.cells.map(c => `<span class="say" data-ci="${c.i}" hidden></span>`).join(''); socks();
}
const px = (x, y, z) => st.px(x, y, z);
function layout() {
  const u = JU.unit();
  if (G.S) {
    const tall = st.h > st.w * 1.05; if (G.W.tall !== tall) world(); const W = G.W, kz = W.kz;
    st.look(st.fit(W.box, tall ? { t: 104 * u, b: 96 * u, l: 4, r: 4 } : { t: 50 * u, b: 14 * u, l: 0, r: G.stage.horm ? 66 * u : 0 }));
    const k = px(1, .2, 0).x - px(0, .2, 0).x, size = Math.max(38, k * .98);
    W.socks.forEach((s, i) => { const p = px(s.x, .2, s.z * kz), b = $('socks').children[i]; s.px = p; b.style.cssText = `left:${p.x}px;top:${p.y}px;width:${size}px;height:${size}px`; });
    W.tags.forEach((t, i) => { const p = px(t.x, t.y, t.z * kz), e = $('tags').children[i]; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; });
    G.S.cells.forEach((c, i) => { const v = c.view, w = tall ? 1.1 : 1.35, d = tall ? 1.35 : 1.1, a = px(v.x - w, .2, (v.z - d) * kz), b = px(v.x + w, .2, (v.z + d) * kz), m = px(v.x, .3, v.z * kz), e = $('aims').children[i], q = $('says').children[i]; e.style.cssText = `left:${a.x}px;top:${a.y}px;width:${b.x - a.x}px;height:${b.y - a.y}px`; q.style.left = m.x + 'px'; q.style.top = m.y + 'px'; });
    const p = px(W.start.x, .3, W.start.z * kz), c = $('call'); c.style.left = Math.max(44 * u, p.x) + 'px'; c.style.top = p.y + 'px'; if (G.ring) openRing(G.ring.i, true);
  } else if (G.M) {
    const wide = st.h <= st.w * 1.05; if (G.M.tall === wide) return title(); const B = G.M.box; st.look(st.fit(B, wide ? { t: 96 * u, b: 96 * u, l: 10, r: 10 } : { t: 118 * u, b: 176 * u, l: 6, r: 6 }));
    G.M.node.forEach((n, i) => { const p = px(n[0], .3, n[1]), e = $('nodes').children[i]; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; });
  }
}

// ---------- 자리 · 고르기 고리 ----------
function socks() {
  const S = G.S; if (!S) return; G.W.socks.forEach((s, i) => {
    const w = S.cells[s.ci][s.side][s.si], b = $('socks').children[i], seg = G.blind ? '?' : SEG[S.cells[s.ci].seg].n, cheap = Math.min(...S.bag(s.ci, s.side).map(id => T[id].cost)), can = !w && S.gold >= cheap, up = w && w.lv < 2 && S.gold >= S.upCost(w), k = (w ? 'full' : can ? 'can' : 'no') + (up ? ' up' : '') + (w && w.lock ? ' locked' : '');
    if (s.cls !== k) { s.cls = k; b.className = `sk ${s.side} ${k}`; b.innerHTML = w ? (w.lock ? '<em>두드리기</em>' : up ? '<u></u>' : '') : '<i>+</i>'; b.setAttribute('aria-label', `${seg} ${MEM[s.side]} ${s.si + 1} · ${w ? T[w.id].n + ' ' + (w.lv + 1) + '단' + (w.lock ? ' 잠김' : '') : '비어 있음'}`); }
  });
}
function openRing(i, again) {
  const s = G.W.socks[i], S = G.S, c = S.cells[s.ci], w = c[s.side][s.si], u = JU.unit(), el = $('ring'); if (w && w.lock) return pry(i); aimOff();
  G.ring = { i, w: w ? w.id : null, tried: again && G.ring && G.ring.i === i ? G.ring.tried : {} }; G.W.reach(c);
  const where = G.blind ? `어느 구간일까요? · ${MEM[s.side]}` : placeName(c.seg, s.side); let html;
  if (!w) {
    const bag = S.bag(s.ci, s.side), n = bag.length, R = (n > 6 ? 118 : 104) * u; G.ring.R = R;
    html = `<div class="hub"><b>${esc(G.blind ? '?' : SEG[c.seg].s)}</b><span>${MEM[s.side]}</span></div>` + bag.map((id, j) => { const a = -PI2 / 4 + j / n * PI2, bad = G.ring.tried[id]; return `<button class="ri${bad ? ' bad' : S.gold < T[id].cost ? ' poor' : ''}" data-act="pick" data-id="${id}" data-k="r${id}" style="left:${Math.cos(a) * R}px;top:${Math.sin(a) * R}px"${bad ? ' disabled' : ''} aria-label="${esc(T[id].n)} ${T[id].cost}코인"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b><span class="cost">${T[id].cost}</span><kbd class="keyonly">${j + 1}</kbd></button>`; }).join('');
  } else {
    const up = S.upCost(w), R = 92 * u; G.ring.R = R;
    html = `<div class="about${s.px.y > st.h * .5 ? ' above' : ''}"><b>${chem(T[w.id].n)}</b><em aria-label="${w.lv + 1}단">${[0, 1, 2].map(i => `<i class="${i <= w.lv ? 'on' : ''}"></i>`).join('')}</em><span>${chem(T[w.id].does)}</span></div><button class="ri up${!up ? ' max' : S.gold < up ? ' poor' : ''}" data-act="upgrade" data-k="rup" style="left:${-R * 1.12}px;top:0"${up ? '' : ' disabled'}><i class="arrow"></i><b>${up ? '빠르게' : '끝까지 올림'}</b>${up ? `<span class="cost">${up}</span>` : ''}</button><button class="ri" data-act="sell" data-k="rsell" style="left:${R * 1.12}px;top:0"><i class="trash"></i><b>치우기</b><span class="cost plus">+${S.sellFor(w)}</span></button>`;
  }
  el.innerHTML = html; el.dataset.where = where; el.hidden = $('shade').hidden = false; const m = G.ring.R + 46 * u, top = (st.h > st.w ? 100 : 52) * u, x = st.w < m * 2 ? st.w / 2 : S3.clamp(s.px.x, m, st.w - m), y = st.h - top < m * 2 ? (st.h + top) / 2 : S3.clamp(s.px.y, m + top, st.h - m + 6 * u); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.setProperty('--fx', s.px.x - x + 'px'); el.style.setProperty('--fy', s.px.y - y + 'px');
  document.querySelectorAll('.sk.pick').forEach(e => e.classList.remove('pick')); $('socks').children[i].classList.add('pick');
  if (!again) { snd('pop', { f: 520, g: .2 }); feel('tap'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); } PD.sync();
}
const PI2 = Math.PI * 2;
function closeRing() { if (!G.ring) return; G.ring = null; $('ring').hidden = $('shade').hidden = true; $('ring').innerHTML = ''; document.querySelectorAll('.sk.pick').forEach(e => e.classList.remove('pick')); if (G.W) G.W.reach(null); PD.sync(); }
function pick(id) {
  if (!G.ring || !G.S) return; const s = G.W.socks[G.ring.i], S = G.S, c = S.cells[s.ci], ask = placeName(c.seg, s.side), name = [`kp:${id}`, `${T[id].n} → ${homeOf(id)}`];
  if (S.gold < T[id].cost) { snd('clack', { g: .3 }); feel('deny'); return toast('코인이 모자랍니다', 'bad', 1200); }
  const r = S.place(s.ci, s.side, s.si, id);
  if (r.ok) { ST.ask({ right: [name], hint: G.tut >= 0, q: ask, a: T[id].n }); closeRing(); }
  else if (r.why === 'home') {
    ST.ask({ wrong: [name], shown: [name], q: ask, a: T[id].n }); db.miss[id] = (db.miss[id] || 0) + 1; save(); G.wrong.push({ id, seg: c.seg, side: s.side }); G.ring.tried[id] = 1;
    toast(`<img src="${IMG[id]}" alt=""><span><b>${chem(T[id].n)}</b>의 집은 <b>${esc(homeOf(id))}</b></span>`, 'bad', 3400); openRing(G.ring.i, true); JU.shake($('ring'), {});
  }
}
function pry(i) { const s = G.W.socks[i]; G.S.pry(s.ci, s.side, s.si); }

// ---------- 호르몬 ----------
function hormBtns() { $('horms').innerHTML = (G.stage.horm || []).map((h, i) => `<button class="hb" data-act="horm" data-h="${h}" data-k="h${h}" style="--c:${HORM[h].c}" aria-label="${esc(HORM[h].n)}"><img src="${IMG['h:' + h]}" alt=""><i class="cool"></i><b>${esc(HORM[h].s || HORM[h].n)}</b><kbd class="padonly">${['ZL', 'ZR', 'L', 'R'][i]}</kbd></button>`).join(''); }
function aim(h) {
  if (!G.S || !G.S.horm[h] || G.S.horm[h].cool > 0) { snd('clack', { g: .25 }); feel('deny'); return; } if (G.aim === h) return aimOff(); closeRing(); G.aim = h; $('aims').hidden = false; $('scrGame').classList.add('aiming');
  document.querySelectorAll('.hb').forEach(b => b.classList.toggle('on', b.dataset.h === h)); toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> · 듣는 방을 고르세요</span>`, 'info', 60000); snd('pluck', { f: JU.note(7), g: .2 }); PD.sync();
}
function aimOff() { if (!G.aim) return; G.aim = ''; $('aims').hidden = true; $('scrGame').classList.remove('aiming'); document.querySelectorAll('.hb.on').forEach(b => b.classList.remove('on')); $('toast').innerHTML = ''; PD.sync(); }
function cast(ci) {
  const h = G.aim, c = G.S.cells[ci], r = G.S.cast(h, ci), name = [`kp:${h}`, `${HORM[h].n} → ${HORM[h].does}`]; aimOff(); if (!r.ok) return;
  if (r.hit) { ST.ask({ right: [name], q: `${HORM[h].n}이 듣는 곳`, a: SEG[c.seg].n }); toast(`<img src="${IMG['h:' + h]}" alt=""><span>${chem(HORM[h].does)}</span>`, 'good', 2600); snd('run', { notes: [5, 7, 9, 12], inst: 'pluck', g: .16 }); feel('horm'); }
  else { ST.ask({ wrong: [name], shown: [name], q: `${HORM[h].n}이 듣는 곳`, a: SEG[c.seg].n }); G.wrong.push({ horm: h, seg: c.seg }); toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b>은(는) ${chem(HORM[h].does)}</span>`, 'bad', 3400); snd('thud', { g: .5 }); feel('wrong'); }
}

// ---------- 방패: 약이 오기 전에 한 번 묻는다 ----------
function askGuard() {
  const d = G.S.nextDrugs()[0]; if (!d || G.asked === G.S.wave + 1 || G.ended) return false; G.asked = G.S.wave + 1; const hit = DRUG[d].hit, R = CORE.rng(G.S.wave * 7 + G.stage.id);
  const pool = [...new Set([...(G.stage.bag || []), 'sglt2', 'nkcc2', 'ncc', 'enac', 'romk', 'pump'])].filter(x => x !== hit && ['sglt2', 'sglt1', 'nkcc2', 'ncc', 'enac', 'romk', 'nhe3', 'aqp2', 'pump'].includes(x)), opts = [hit]; while (opts.length < 4 && pool.length) opts.push(pool.splice(Math.floor(R() * pool.length), 1)[0]); opts.sort((a, b) => Object.keys(T).indexOf(a) - Object.keys(T).indexOf(b));
  ov('guard', `<div class="drug"><img src="${IMG.drug}" alt=""><div><p class="over">다음 물결에 약이 섞여 옵니다</p><h2>${esc(DRUG[d].n)}</h2></div></div><p class="lead">어느 수송체를 잠글까요? 그 수송체에 방패를 씌웁니다.</p><div class="opts">${opts.map(id => `<button class="opt" data-act="guard" data-id="${id}" data-d="${d}" data-k="g${id}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b></button>`).join('')}</div>`);
  snd('gong', { f: 110, g: .3, dur: 1.4 }); return true;
}
function guard(id, d) {
  const ok = DRUG[d].hit === id, name = [`kp:${d}`, `${DRUG[d].n} → ${T[DRUG[d].hit].n}`]; ST.ask({ right: ok ? [name] : [], wrong: ok ? [] : [name], q: `${DRUG[d].n}의 표적`, a: T[id].n }); if (!ok) G.wrong.push({ drug: d, id }); G.S.setGuard(id); G.guardD = d; snd('bell', { g: .16 }); feel('guard'); ovClose(); toast(`<img src="${IMG.shield}" alt=""><span><b>${chem(short(id))}</b>에 방패를 씌웁니다</span>`, 'info', 2200);
  if (G.callAfter) { G.callAfter = false; callWave(); }
}

// ---------- 물결 ----------
function callWave() { const S = G.S; if (!S || !S.canCall() || G.ended) return; if (S.nextDrugs().length && G.asked !== S.wave + 1) { G.callAfter = true; if (askGuard()) return; } if (G.S.call()) { JU.unlock(); if (G.tut >= 0) { G.tut = -1; db.tut = true; save(); } } }
const KIND = w => w.startsWith('v:') ? w.slice(2) : w.startsWith('drug:') ? 'drug' : w;
function callBtn() {
  const S = G.S, el = $('call'), show = S.canCall() && !G.ended; if (!show) { if (!el.hidden) { el.hidden = true; G.callKey = ''; PD.sync(); } return; }
  const key = S.wave + ':' + S.gold % 1; if (G.callKey !== key) {
    G.callKey = key; const n = S.peek(), list = Object.keys(n).sort((a, b) => (b.startsWith('drug') - a.startsWith('drug')) || n[b] - n[a]);
    el.innerHTML = `<button class="go" data-act="call" data-k="call" aria-label="물결 ${S.wave + 1} 부르기"><i class="ringer"></i><b>물결 ${S.wave + 1}</b><span></span><kbd class="padonly">X</kbd></button><div class="peek">${list.map(k => `<span class="pk${k.startsWith('v:') ? ' vein' : ''}${k.startsWith('drug') ? ' med' : ''}" title="${esc(k.startsWith('drug') ? DRUG[k.slice(5)].n : ITEM[KIND(k)].n + (k.startsWith('v:') ? ' · 핏줄' : ''))}"><img src="${IMG[k.startsWith('drug') ? 'drug' : 'i:' + KIND(k)]}" alt=""><b>${k.startsWith('drug') ? esc(DRUG[k.slice(5)].n) : n[k]}</b></span>`).join('')}</div>`; el.hidden = false; PD.sync();
  }
  const s = el.querySelector('.go span'), left = S.next > 0 ? Math.ceil(S.next) : 0, tx = left ? `${left}초` : '시작'; if (s.textContent !== tx) s.textContent = tx; el.querySelector('.ringer').style.setProperty('--p', S.next > 0 ? 1 - S.next / G.stage.wait : 0); el.classList.toggle('first', !S.wave);
}

// ---------- 머리줄 ----------
const HU = {};
const put = (k, v, f) => { if (HU[k] !== v) { HU[k] = v; f(v); } };
function hud(force) {
  const S = G.S; if (!S) return; if (force) for (const k in HU) delete HU[k];
  put('hp', Math.ceil(S.hp), v => { const e = $('hp'); e.querySelector('b').style.width = v + '%'; e.querySelector('span').textContent = v; e.classList.toggle('low', v < 40); e.setAttribute('aria-valuenow', v); });
  put('gold', S.gold, v => { $('gold').querySelector('span').textContent = v; }); put('wave', S.wave, v => { $('wave').innerHTML = `물결 <b>${v}</b><i>/ ${G.stage.waves.length}</i>`; });
  if (G.stage.salt) put('salt', Math.round(S.grad * 40), v => { const e = $('salt'); e.querySelector('b').style.width = v / .4 + '%'; e.lastElementChild.textContent = 300 + Math.round(v / 40 * 18) * 50; });
  for (const b of $('horms').children) { const h = S.horm[b.dataset.h], k = h.cool / HORM[b.dataset.h].cool; b.style.setProperty('--p', k); b.classList.toggle('ready', !h.cool); }
  socks(); callBtn(); bubbles(); tutorial();
}
// 방이 멈춘 까닭을 물건으로 알린다. 무엇을 세우라고는 하지 않는다
const WHY = { na: ['na', '꽉 참'], glu: ['glu', '꽉 참'], cl: ['cl', '꽉 참'], k: ['k', '꽉 참'], h2o: ['h2o', '꽉 참'], lackK: ['k', '모자람'], salt: ['h2o', '속질이 싱겁다'], adh: ['h2o', '창이 닫힘'], osm: ['h2o', '용질이 먼저'], neg: ['k', 'Na⁺이 먼저'], ae: ['hco3', '나갈 길이 없음'], hb: ['h', '나갈 길이 없음'] };
function bubbles() {
  const S = G.S; for (const c of S.cells) {
    let y = c.why; if (y === 'k' && c.stock.k < CORE.CAP.k) y = 'lackK'; if (y === 'lock') y = null; const m = G.why[c.i] || (G.why[c.i] = { y: null, t: 0, off: 0 });
    if (y) { if (m.y !== y) { m.y = y; m.t = S.t; } m.off = S.t; } else if (m.y && S.t - m.off > 1.1) m.y = null;
    const e = $('says').children[c.i], on = m.y && S.t - m.t > 1.3; if (on && e.dataset.y !== m.y) { e.dataset.y = m.y; e.innerHTML = `<img src="${IMG['i:' + WHY[m.y][0]]}" alt=""><b>${chem(WHY[m.y][1])}</b>`; e.hidden = false; } else if (!on && !e.hidden) { e.hidden = true; e.dataset.y = ''; }
  }
}
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html.startsWith('<img') ? html : `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2200); }
function banner(text) { const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : 1500); }

// ---------- 규칙이 알려 준 일 → 소리 · 글 ----------
const NOTE = { na: 5, glu: 9, cl: 6, hco3: 8, h2o: 7, pi: 10, ca: 4, k: 3 };
function on(e) {
  G.W.on(e); const now = performance.now();
  if (e.t === 'place') { snd('stamp', { g: .55 }); snd('pluck', { f: JU.note(7), g: .16, at: .05 }); feel('plant'); socks(); }
  else if (e.t === 'bounce') { snd('thud', { g: .6 }); feel('wrong'); }
  else if (e.t === 'up') { snd('run', { notes: [5, 7, 9 + e.lv], inst: 'pluck', g: .16, gap: .06 }); feel('good'); }
  else if (e.t === 'sell') { snd('paper', { g: .3 }); snd('coin', { g: .2, at: .08 }); feel('press'); }
  else if (e.t === 'grab') { if (now - (G.grabAt || 0) > 90) { G.grabAt = now; const k = e.ids[0].k === 'na' && e.ids[1] ? e.ids[1].k : e.ids[0].k; snd('tick', { f: JU.note(NOTE[k] || 5), g: .07, dur: .09 }); } }
  else if (e.t === 'out' || e.t === 'fizz' || e.t === 'side' || e.t === 'acid') { G.coinN = now - G.coinAt < 700 ? G.coinN + 1 : 0; if (now - G.coinAt > 110) snd('coin', { g: .1, i: G.coinN % 5 }); G.coinAt = now; if (e.t !== 'out' && now - (G.fizzAt || 0) > 200) { G.fizzAt = now; const A = JU.A; if (A && !JU.muted && A.ctx.state === 'running') JU.nz(A, A.ctx.currentTime, { type: 'highpass', f: 3000, dur: .18, g: .05 }); } }
  else if (e.t === 'leak') { if (now - (G.leakT || 0) > 160) { G.leakT = now; snd('drum', { f: 74, g: .4, dur: .22 }); feel('leak'); JU.flash('#ff3a2a', { a: .16 }); } const el = $('hp'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); if (!G.leakAt[e.k] || now - G.leakAt[e.k] > 9000) { G.leakAt[e.k] = now; toast(`<img src="${IMG['i:' + e.k]}" alt=""><span><b>${chem(ITEM[e.k].n)}</b> ${e.v ? '이(가) 핏줄에 남았습니다' : '이(가) 오줌으로 샜습니다'}</span>`, 'bad', 2000); } }
  else if (e.t === 'wave') { banner(e.i === G.stage.waves.length ? '마지막 물결' : `물결 ${e.i}`); snd('drum', { f: 88, g: .7 }); snd('drum', { f: 118, g: .5, at: .16 }); snd('whoosh', { g: .3, at: .1, dur: .5 }); feel('flood'); closeRingIfDead(); }
  else if (e.t === 'early') { toast(`일찍 불러 코인 <b>+${e.gold}</b>`, 'good', 1500); snd('coin', { g: .24 }); }
  else if (e.t === 'drug') { banner(DRUG[e.drug].n); snd('gong', { f: 98, g: .4, dur: 1.8 }); feel('gong'); }
  else if (e.t === 'lock') { snd('kkwaeng', { g: .22 }); feel('lockon'); if (now - (G.lockT || 0) > 1500) { G.lockT = now; toast(`<img src="${IMG.drug}" alt=""><span><b>${chem(short(DRUG[e.drug].hit))}</b>가 잠겼습니다. 두드려 푸세요</span>`, 'bad', 3200); } }
  else if (e.t === 'pry') { snd('clack', { g: .4, f: 1250 - e.left * 90 }); feel('pry'); if (!e.left) { snd('run', { notes: [7, 9, 12], inst: 'pluck', g: .14 }); } socks(); }
  else if (e.t === 'block') { snd('bell', { g: .2 }); snd('stamp', { g: .4 }); feel('guard'); if (now - (G.blockT || 0) > 1500) { G.blockT = now; toast(`<img src="${IMG.shield}" alt=""><span>막았습니다! ${chem(DRUG[e.drug].tip)}</span>`, 'good', 3600); } }
  else if (e.t === 'clear') { snd('run', { notes: [5, 7, 9, 10, 12], g: .13 }); feel('good'); toast(`물결 ${e.i}을 막아 코인 <b>+${e.gold}</b>`, 'good', 1900); if (!G.stage.wait && G.S.nextDrugs().length) askGuard(); }
  else if (e.t === 'soon') { if (G.S.nextDrugs().length) S3.tw(.6, () => {}, { done: () => { if (G.S && $('ov').hidden) askGuard(); } }); }
  else if (e.t === 'win') finish(true, e.stars); else if (e.t === 'lose') finish(false, 0);
}
function closeRingIfDead() { if (G.ring) { const s = G.W.socks[G.ring.i], w = G.S.cells[s.ci][s.side][s.si]; if ((w ? w.id : null) !== G.ring.w) closeRing(); } }

// ---------- 끝 ----------
const wrongLine = w => w.horm ? `<li><img src="${IMG['h:' + w.horm]}" alt=""><span><b>${esc(HORM[w.horm].n)}</b> → ${chem(HORM[w.horm].does)}</span></li>` : w.drug ? `<li><img src="${IMG.drug}" alt=""><span><b>${esc(DRUG[w.drug].n)}</b> → ${chem(T[DRUG[w.drug].hit].n)}</span></li>` : `<li><img src="${IMG[w.id]}" alt=""><span><b>${chem(T[w.id].n)}</b> → ${esc(homeOf(w.id))}</span></li>`;
function finish(win, stars) {
  if (G.ended) return; G.ended = true; closeRing(); aimOff(); const S = G.S, id = G.stage.id, old = db.stars[id] || 0; ST.end(win ? 'clear' : 'loss', { points: Math.round(S.hp) });
  if (win) { db.stars[id] = Math.max(old, stars); if (G.blind) db.blind[id] = 1; save(); } snd(win ? 'run' : 'drum', win ? { notes: [5, 7, 9, 10, 12, 14], g: .16, gap: .09 } : { f: 62, g: .8, dur: .9 }); feel(win ? 'gong' : 'lose');
  const seen = {}, ws = G.wrong.filter(w => { const k = w.horm || w.drug || w.id; if (seen[k]) return false; seen[k] = 1; return true; }), sv = Object.entries(S.saved).sort((a, b) => b[1] - a[1]);
  setTimeout(() => { if (!G.S || G.S !== S) return; ov('end', `<h2>${win ? '막아 냈습니다' : '체액이 바닥났습니다'}</h2>${win ? `<div class="stars" aria-label="별 ${stars}개">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * .22}s"></i>`).join('')}</div>` : ''}<p class="lead">${win ? `남은 체액 ${Math.ceil(S.hp)}` : `${S.wave}번째 물결까지 버텼습니다`} · 자리 ${S.right + ws.filter(w => w.id && !w.drug).length ? `맞힘 ${S.right} · 틀림 ${S.tried - S.right}` : ''}</p>
    <ul class="saved">${sv.map(([k, n]) => `<li><img src="${IMG['i:' + k]}" alt="${esc(ITEM[k].n)}"><b>${n}</b></li>`).join('')}</ul>${ws.length ? `<h3>다시 볼 자리</h3><ul class="wrongs">${ws.map(wrongLine).join('')}</ul>` : win ? '<p class="fine">한 번도 틀리지 않았습니다.</p>' : ''}
    <div class="row end">${win && id < STAGES.length ? `<button class="big" data-act="stage" data-id="${id + 1}" data-k="nextst">다음 판</button><button class="btn" data-act="go" data-id="${id}" data-k="again">다시</button>` : `<button class="big" data-act="go" data-id="${id}" data-k="again">다시</button>`}<button class="btn" data-act="home" data-k="home">지도</button></div>`); if (win) for (let i = 1; i <= stars; i++) { snd('chime', { f: JU.note(6 + i * 2), g: .2, at: i * .22 }); } }, JU.fast ? 0 : 1300);
}

// ---------- 첫 판 연습 ----------
const TUT = [['s0f0', '물길 쪽 벽의 빈자리를 누르세요'], ['rsglt2', 'SGLT2: Na⁺과 포도당을 함께 건집니다'], ['s0b0', '이제 핏줄 쪽 벽의 빈자리'], ['rglut', 'GLUT: 포도당을 핏줄로 보냅니다'], ['s0b1', '하나 더 세웁니다'], ['rpump', '펌프: Na⁺을 핏줄로 보냅니다'], ['call', '준비됐으면 물결을 부르세요']];
function tutorial() {
  const el = $('tut'); if (G.tut < 0 || !$('ov').hidden || G.ended) { if (!el.hidden) el.hidden = true; return; }
  const c = G.S.cells[0], has = (sd, id) => c[sd].some(w => w && w.id === id), r = G.ring && G.W.socks[G.ring.i]; let k = !has('f', 'sglt2') ? (r && r.side === 'f' ? 1 : 0) : !has('b', 'glut') ? (r && r.side === 'b' ? 3 : 2) : !has('b', 'pump') ? (r && r.side === 'b' ? 5 : 4) : 6; if (k === 2 && c.b[0]) k = 4; if (r && (k === 0 || k === 2 || k === 4 || k === 6)) { el.hidden = true; return; }
  const key = k === 2 || k === 4 ? 's0b' + Math.max(0, c.b.indexOf(null)) : TUT[k][0], t = document.querySelector(`#scrGame [data-k="${key}"]`); if (!t) { el.hidden = true; return; } const b = t.getBoundingClientRect(), ring = key[0] === 'r', left = b.left + b.width / 2 > st.w * .62, x = !ring ? b.left + b.width / 2 : left ? b.left - 2 : b.right + 2, y = b.top + b.height * (ring ? .5 : .72);
  if (G.tut !== k + 1 || el.hidden) { G.tut = k + 1; el.querySelector('p').innerHTML = chem(TUT[k][1]); el.hidden = false; } el.style.left = x + 'px'; el.style.top = y + 'px'; el.classList.toggle('left', left); el.classList.toggle('side', ring); el.classList.toggle('upside', !ring && y > st.h * .72);
}

// ---------- 조작 ----------
const ACT = {
  stage: b => intro(+b.dataset.id), go: b => start(+b.dataset.id, false), goBlind: b => start(+b.dataset.id, true), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how, book,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  sock: (b, e) => { if (G.ended) return; let i = +b.dataset.i; if (e && e.detail && e.clientX) { let d = 1e9; G.W.socks.forEach((s, j) => { const q = Math.hypot(s.px.x - e.clientX, s.px.y - e.clientY); if (q < d) { d = q; i = j; } }); } if (G.ring && G.ring.i === i) closeRing(); else openRing(i); }, pick: b => pick(b.dataset.id), upgrade: () => { const s = G.W.socks[G.ring.i]; if (G.S.upgrade(s.ci, s.side, s.si)) closeRing(); else { snd('clack', { g: .3 }); feel('deny'); toast('코인이 모자랍니다', 'bad', 1200); } }, sell: () => { const s = G.W.socks[G.ring.i]; G.S.sell(s.ci, s.side, s.si); closeRing(); },
  horm: b => aim(b.dataset.h), aim: b => cast(+b.dataset.ci), guard: b => guard(b.dataset.id, b.dataset.d), call: callWave,
  speed: () => { G.speed = G.speed === 1 ? 2 : 1; document.querySelector('[data-act="speed"]').textContent = '×' + G.speed; snd('tick', { g: .1 }); }, pause: () => { G.pause = !G.pause; $('hold').hidden = !G.pause; closeRing(); PD.sync(); },
  quit: () => { if (G.ended || !ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>판을 그만둘까요?</h2><p class="lead">이 판의 별은 남지 않습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['sock', 'pick', 'upgrade', 'sell', 'horm', 'aim', 'call', 'speed', 'guard'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
$('shade').addEventListener('pointerdown', () => closeRing());
$('scrGame').addEventListener('pointerdown', e => { JU.unlock(); if (G.aim && !e.target.closest('button')) aimOff(); });
// 자판: 화살표는 그쪽에 있는 가장 가까운 단추로
const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : G.pause ? $('hold') : G.ring ? $('ring') : G.aim ? $('aims') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!['end', 'guard'].includes(G.ovId)) { e.preventDefault(); ovClose(); } } else if (G.ring) { e.preventDefault(); closeRing(); } else if (G.aim) { e.preventDefault(); aimOff(); } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (!G.S || !$('ov').hidden) return;
  if (k === ' ') { e.preventDefault(); if (!e.repeat) callWave(); } else if (/^[1-8]$/.test(k) && G.ring) { const b = $('ring').querySelectorAll('.ri')[+k - 1]; if (b && !b.disabled) b.click(); } else if (k === 'p' || k === 'P' || k === 'ㅔ') ACT.pause(); else if (k === 'f' || k === 'F' || k === 'ㄹ') ACT.speed(); else if ('qwer'.includes(k.toLowerCase()) && !G.ring) { const h = (G.stage.horm || [])['qwer'.indexOf(k.toLowerCase())]; if (h) aim(h); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
const hormAt = i => () => { const h = G.S && $('ov').hidden && !G.ring && (G.stage.horm || [])[i]; if (h) aim(h); };
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.pause ? 'p' : G.ring ? 'r' + G.ring.i : G.aim ? 'a' : 'g',
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls[0] : ctx === 'g' ? ls.find(e => e.classList.contains('sk')) || ls[0] : ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#horms') ? 'horm' : e.closest('#call') ? 'call' : e.closest('#socks') ? 'socks' : e.closest('.foot') ? 'foot' : '', wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : G.ovId === 'guard' ? PD.wait : ovClose) : G.ring ? closeRing : G.aim ? aimOff : G.pause ? ACT.pause : null,
  on: { x: () => { if (G.S && $('ov').hidden && !G.pause) callWave(); }, y: () => { if (G.S) ACT.speed(); }, zl: hormAt(0), zr: hormAt(1), l: hormAt(2), r: hormAt(3), plus: () => { if (!$('ov').hidden) return; if (G.S) ACT.pause(); else book(); }, minus: () => { if ($('ov').hidden) { if (G.S) book(); else how(); } } },
});

// ---------- 한 장면 ----------
let last = 0;
function frame(dt, blank) {
  if (st.size()) layout();
  S3.tick(dt);
  if (G.S) {
    const stop = G.pause || !$('ov').hidden || PD.held() || document.hidden, to = stop ? 0 : G.ring || G.aim ? .18 : 1; G.slow = to ? G.slow + (to - G.slow) * Math.min(1, dt * 9) : 0; let d = dt * G.slow * (G.ring || G.aim ? 1 : G.speed); const whole = d;
    if (!G.ended || G.S.state === 'win') while (d > 1e-5) { const q = Math.min(d, 1 / 30); G.S.step(q); d -= q; if (G.S.ev.length > 60) break; } G.S.take().forEach(on); if (G.S) { G.W.step(whole, stop && !G.ended ? 0 : dt); hud(); }
  } else if (G.M) G.M.step(dt);
  if (!blank) st.draw(dt);
}
function loop(t) { if (!window.KP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  try { st = S3.stage($('cv'), { back: '#a64a4a', tilt: 58, keep: Q.has('keep') }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); IMG = WORLD.shots(st, [...Object.keys(T).map(id => [id, WORLD.towerParts(id)]), ...Object.keys(PROPS.cargo).map(k => ['i:' + k, [[PROPS.cargo[k].bare]]]), ...Object.keys(PROPS.horm).map(h => ['h:' + h, [[PROPS.horm[h]]]]), ['drug', [[PROPS.drug]]], ['shield', [[PROPS.shield]]]]);
  title(); if (Q.has('go')) start(+Q.get('go') || 1, Q.has('blind')); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); });
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.KP = { G, skip, st: () => st, db: () => db, frame, start, title, intro, openRing, closeRing, pick, callWave, askGuard, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
