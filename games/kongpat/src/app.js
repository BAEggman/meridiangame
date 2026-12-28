/* 콩팥 수비대 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js · care.js(DATA), 입체 판은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>').replace(/⁻/g, '<sup>−</sup>').replace(/₃/g, '<sub>3</sub>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { T, SEG, MEM, ITEM, HORM, DRUG, STAGES, PATIENTS, CARE, PERK, COST } = DATA, KEY = 'kongpat.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, stars: {}, blind: {}, miss: {}, tut: false, seen: {}, perk: {}, best: 0 };
const G = { S: null, W: null, M: null, stage: null, ovId: '', ovDone: null, pause: false, speed: 1, slow: 1, ring: null, aim: '', blind: false, tut: -1, asked: 0, off: {}, wrong: [], t0: 0, coinAt: 0, coinN: 0, leakAt: {} };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
let st = null, IMG = {};
const short = id => T[id].s || T[id].n, placeName = (seg, side) => `${SEG[seg].n} · ${MEM[side]}`;
// 이 수송체의 집을 글로. 자리가 여럿이면 다 적는다
const homeOf = id => T[id].where;
// 판 번호: 1 ~ 8 은 수, 환자는 'c1' ~ 'c6', 끝없이 버티기는 'x'
const idOf = v => /^\d+$/.test(v) ? +v : v, sick = id => PATIENTS.find(p => p.id === id), starsOf = ids => ids.reduce((a, id) => a + (db.stars[id] || 0), 0);
// 짝마다 틀린 정도. 틀리면 하나 오르고 맞히면 조금씩 내려간다. 도감의 붉은 테 · 끝없이 버티기에서 나오는 차례가 이것을 본다
const err = k => { db.miss[k] = Math.min(6, (db.miss[k] || 0) + 1); save(); }, fit = k => { if (!db.miss[k]) return; db.miss[k] = Math.round((db.miss[k] - .34) * 100) / 100; if (db.miss[k] < .1) delete db.miss[k]; save(); };
// 별로 키운 단. 쓴 별 · 남은 별
const spent = () => Object.keys(PERK).reduce((a, k) => a + COST.slice(0, db.perk[k] || 0).reduce((x, y) => x + y, 0), 0), purse = () => Math.max(0, starsOf([...STAGES, ...PATIENTS].map(s => s.id)) - spent());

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
  if (G.S) leave(); G.trail = null; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true;
  const tall = st.h > st.w * 1.05; if (G.M && G.M.tall !== tall) { G.M.free(); G.M = null; } if (!G.M) G.M = WORLD.atlas(st, tall); const M = G.M; st.scene.background.set('#a64a4a'); st.shade(M.box.x0, M.box.x1, M.box.z0, M.box.z1); st.tilt = 58;
  const next = STAGES.find(s => !db.stars[s.id]) || STAGES[STAGES.length - 1];
  $('nodes').innerHTML = STAGES.map(s => { const n = db.stars[s.id] || 0; return `<li data-n="${s.id}"><button class="node${s === next ? ' next' : ''}${n ? ' done' : ''}" data-act="stage" data-id="${s.id}" data-k="n${s.id}" aria-label="${esc(`${s.id}번째 판 ${s.n} · 별 ${n}개`)}"><b>${s.id}</b>${db.blind[s.id] ? '<u title="이름표 없이 깸"></u>' : ''}</button><span class="nm">${esc(s.n)}</span><span class="st" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('');
  const w = $('ways').children, cs = PATIENTS.map(p => p.id), left = purse(); [IMG['p:c3'], IMG.raft, IMG.pump].forEach((u, i) => { w[i].querySelector('img').src = u; });
  w[0].querySelector('span').innerHTML = `<i class="s1"></i>${starsOf(cs)} / ${cs.length * 3}`; w[1].querySelector('span').textContent = db.best ? `최고 물결 ${db.best}` : '기록 없음'; w[2].querySelector('span').innerHTML = `쓸 수 있는 <i class="s1"></i>${left}`; w[2].classList.toggle('hot', left > 0 && Object.keys(PERK).some(k => (db.perk[k] || 0) < 3 && COST[db.perk[k] || 0] <= left));
  toggles(); layout(); PD.sync();
}
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기` : ''; }

// ---------- 창 ----------
function ov(id, html, done) { closeRing(); aimOff(); G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
const ovBack = () => G.ovId === 'case' ? ward() : ovClose();      // 환자 하나를 보다가 물러서면 환자 목록으로
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const card = id => `<li class="card"><img src="${IMG[id]}" alt=""><div><b>${chem(T[id].n)}</b><em>${esc(homeOf(id))}</em><p>${chem(T[id].does)}</p></div></li>`;
function intro(id) {
  G.seat = ''; const s = STAGES[id - 1], h = (s.horm || []).filter(x => !STAGES.slice(0, id - 1).some(p => (p.horm || []).includes(x)));
  ov('intro', `<p class="over">${id}번째 판</p><h2>${esc(s.n)}</h2><p class="lead">${chem(s.lead)}</p>${s.fresh.length || h.length ? `<h3>새로 나오는 ${[s.fresh.length && '수송체', h.length && '호르몬'].filter(Boolean).join(' · ')}</h3><ul class="cards${s.fresh.length + h.length > 4 ? ' many' : ''}">${s.fresh.map(card).join('')}${h.map(x => `<li class="card horm"><img src="${IMG['h:' + x]}" alt=""><div><b>${esc(HORM[x].n)}</b><p>${chem(HORM[x].does)}</p></div></li>`).join('')}</ul>` : ''}
    <div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">시작</button><button class="btn" data-act="goBlind" data-id="${id}" data-k="blind">이름표 가리고 시작</button><button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
// 환자의 얼굴은 처음 쓸 때 뽑는다(열두 장)
function faces(ids) { const need = (ids || PATIENTS.map(p => p.who)).flatMap(id => ids ? [[id, 0]] : [[id, 0], [id, 1]]).filter(([id, ok]) => !IMG['p:' + id + (ok ? '+' : '')]); if (need.length) Object.assign(IMG, WORLD.shots(st, need.map(([id, ok]) => ['p:' + id + (ok ? '+' : ''), [[PROPS.patient(id, !!ok)]], [-.12, .7, 4.3]]), 220)); return false; }
const starRow = n => `<span class="st3" aria-label="별 ${n}개">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function ward() {
  faces(); G.seat = 'ward'; if (G.S) title(); ov('ward', `<h2>환자 돌보기</h2><p class="lead">이 몸에서는 무엇을 늘리고 무엇을 줄일까요?</p><ul class="ward">${PATIENTS.map(p => { const n = db.stars[p.id] || 0; return `<li><button class="bed${n ? ' done' : ''}" data-act="case" data-id="${p.id}" data-k="${p.id}"><img src="${who(n, p.who)}" alt=""><b>${esc(p.n)}</b><em>${n ? esc(p.state) : '?'}</em>${starRow(n)}</button></li>`; }).join('')}</ul><div class="row end"><button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
// 먼저 해 보면 좋은 판
const FIRST = { c1: [2, 6], c2: [6, 5], c3: [3, 5], c4: [2, 5], c5: [3, 5], c6: [1, 6] };
function caseIntro(id) {
  const p = sick(id), V = p.vital, pc = v => (v - V.min) / (V.max - V.min) * 100, todo = FIRST[id].filter(i => !db.stars[i]); faces();
  ov('case', `<div class="ask"><img src="${who(false, p.who)}" alt=""><div><p class="over">${esc(p.n)}</p><h2 class="talk">${esc(p.say)}</h2></div></div><p class="lead">${chem(p.lead)}</p>
    <div class="chart"><b>${esc(V.n)}</b><i><u style="left:${pc(V.lo)}%;right:${100 - pc(V.hi)}%"><span>정상 ${V.lo} ~ ${V.hi}</span></u><s style="left:${pc(V.from)}%"><span>${V.from}</span></s></i></div><p class="fine">바늘을 초록 칸에 넣으면 낫습니다. 벗어나 있는 동안은 기력이 줄어듭니다. 물결마다 처방을 고르고, 맞는 수송체를 세우세요.${todo.length ? `<br>${todo.map(i => `${i}번째 판`).join(' · ')}을 먼저 해 보면 쉽습니다.` : ''}</p>
    <div class="row end"><button class="big" data-act="go" data-id="${id}" data-k="go">시작</button><button class="btn" data-act="goBlind" data-id="${id}" data-k="blind">이름표 가리고 시작</button><button class="btn" data-act="ward" data-k="ward">뒤로</button></div>`);
}
// 틀린 정도가 큰 짝부터. 열쇠: 수송체 · h:호르몬 · d:약 · c:처방
const ASKS = {}; [...PATIENTS, ...STAGES].forEach(p => (p.asks || []).forEach(a => { ASKS[a.key] = { ask: a, state: p.state }; }));
const weakest = n => Object.keys(db.miss).filter(k => db.miss[k] >= .5).sort((a, b) => db.miss[b] - db.miss[a]).map(k => T[k] ? { id: k } : k.startsWith('h:') && HORM[k.slice(2)] ? { horm: k.slice(2) } : k.startsWith('d:') && DRUG[k.slice(2)] ? { drug: k.slice(2) } : ASKS[k]).filter(Boolean).slice(0, n);
function rush() {
  const w = weakest(6); G.seat = 'rush'; ov('rush', `<img class="mug" src="${IMG.raft}" alt=""><h2>끝없이 버티기</h2><p class="lead">콩팥 전체에 물결이 끝없이 밀려오고 갈수록 세집니다. 틀렸던 짝이 더 자주 나옵니다.<br>다섯째 물결부터는 낡은 수송체가 빠져 다시 세워야 합니다.</p><p class="best">최고 기록 <b>${db.best || 0}</b></p>${w.length ? `<h3>요즘 틀린 짝</h3><ul class="wrongs">${w.map(wrongLine).join('')}</ul>` : ''}
    <div class="row end"><button class="big" data-act="go" data-id="x" data-k="go">시작</button><button class="btn" data-act="goBlind" data-id="x" data-k="blind">이름표 가리고 시작</button><button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
function grow() {
  const left = purse(); G.seat = 'grow'; ov('grow', `<h2>수송체 키우기</h2><p class="lead">판에서 모은 별로 키웁니다. 어느 판에서나 효과가 있습니다.</p><p class="best">쓸 수 있는 별 <i class="s1"></i><b>${left}</b></p><ul class="grow">${Object.entries(PERK).map(([k, p]) => { const n = db.perk[k] || 0, c = COST[n]; return `<li><img src="${IMG[p.img]}" alt=""><div><b>${esc(p.n)}</b><span>${esc(p.does[0])} <u>${n ? esc(p.does[1][n - 1]) : p.base || '그대로'}</u>${n < 3 ? ` → ${esc(p.does[1][n])}` : ''}</span><em>${chem(p.tip)}</em></div><span class="lv" aria-label="${n}단">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>${n < 3 ? `<button class="btn${left < c ? ' poor' : ''}" data-act="buy" data-id="${k}" data-k="b${k}" aria-label="${esc(p.n)} 키우기 별 ${c}개"><i class="s1"></i>${c}</button>` : '<span class="btn full">끝</span>'}</li>`; }).join('')}</ul>
    <div class="row end"><button class="big" data-act="close" data-k="close">닫기</button><button class="btn" data-act="refund" data-k="refund"${spent() ? '' : ' disabled'}>다시 나누기</button></div>`, title);
}
function buy(k) { const n = db.perk[k] || 0; if (n >= 3) return; if (purse() < COST[n]) { snd('clack', { g: .3 }); feel('deny'); return JU.shake($('ovBox'), {}); } db.perk[k] = n + 1; save(); snd('run', { notes: [5, 9, 12, 16], g: .16 }); feel('good'); grow(); const b = document.querySelector(`#ovBody [data-k="b${k}"]`); if (b) b.focus(); PD.sync(); }
const GUIDE = [['na', '물길로 떠내려오는 짐을 건져 핏줄로 돌려보냅니다. 튜브를 낀 짐이 오줌으로 새면 체액이 줄어듭니다.'], ['sglt2', '물길 쪽 벽은 관강막입니다. 짐을 건져 들이는 수송체를 세웁니다. 짝이 다 모여야 건집니다.'], ['pump', '핏줄 쪽 벽은 기저외측막입니다. 방에 쌓인 짐을 핏줄로 내보내는 수송체를 세웁니다. 없으면 방이 꽉 차서 앞쪽이 멈춥니다.'], ['nkcc2', '구간마다 맞는 수송체가 다릅니다. 틀리면 튕겨 나오고 값의 일부를 잃습니다.'], ['drug', '이뇨제는 정해진 수송체만 잠급니다. 물결이 오기 전에 방패를 씌우고, 잠기면 두드려 풉니다.'], ['raft', '큰 뗏목은 짐을 가득 싣고 천천히 옵니다. 맞는 수송체 여럿이 붙어야 다 건집니다.'], ['p:c4', '환자 돌보기에서는 바늘을 초록 칸에 넣어야 합니다. 무엇을 늘리고 줄일지 물결마다 고릅니다.']];
const how = () => faces() || ov('how', `<h2>놀이법</h2><ol class="guide">${GUIDE.map(([k, t]) => `<li><img src="${IMG[k] || IMG['i:' + k]}" alt=""><p>${chem(t)}</p></li>`).join('')}</ol><p class="fine padonly">컨트롤러: 방향으로 고르기 · A 누르기 · B 뒤로 · X 물결 부르기 · Y 빠르기 · ZL ZR 호르몬 · + 멈춤 · − 도감</p><p class="fine nopad">자판: 화살표로 자리 옮기기 · Enter 고르기 · 숫자 1 ~ 8 수송체 · Space 물결 부르기 · F 빠르기 · P 멈춤 · Esc 뒤로</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
const BOOK = [['p1', [], ['pump', 'glut', 'oat'], '안지오텐신 II'], ['p2', [], ['pump', 'glut', 'oat'], '안지오텐신 II'], ['dl', [], [], ''], ['tal', [], ['pump', 'clc'], ''], ['dct', [], ['pump'], 'PTH'], ['pc', [], ['pump', 'aqp34'], '알도스테론 · ADH'], ['ia', [], ['ae'], ''], ['ib', [], ['hatp'], '']];
const AP = { p1: ['sglt2', 'nhe3', 'napi', 'aqp1'], p2: ['sglt1', 'nhe3', 'napi', 'aqp1'], dl: ['aqp1'], tal: ['nkcc2', 'romk'], dct: ['ncc'], pc: ['enac', 'romk', 'aqp2'], ia: ['hatp', 'hkatp'], ib: ['ae'] }, DR = { p1: 'SGLT2 억제제', tal: '푸로세미드', dct: '티아지드', pc: '아밀로라이드' };
// 서로 거꾸로인 것
const PAIRS = [['h:ang', 'h:anp', '안지오텐신 II는 Na⁺을 붙잡고 세동맥을 조여 혈압을 올린다. ANP는 그 반대로 Na⁺과 물을 버린다.'], ['i:inu', 'i:pah', '이눌린은 걸러지기만 해서 GFR을 재고, PAH는 분비까지 되어 신혈장유량을 잰다. 크레아티닌은 조금만 분비된다.'], ['c:ia', 'c:ib', '산증에는 α 사이세포가 H⁺을 버리고, 알칼리증에는 β 사이세포가 HCO₃⁻을 버린다.']];
function book() {
  const cell = l => l.map(id => `<span class="tc${db.miss[id] >= .5 ? ' weak' : ''}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b></span>`).join('') || '<span class="none">없음</span>';
  ov('book', `<h2>수송체 도감</h2><div class="scroll"><table><thead><tr><th>구간</th><th>관강막(물길 쪽)</th><th>기저외측막(핏줄 쪽)</th><th>호르몬</th><th>막는 약</th></tr></thead><tbody>${BOOK.map(([s, , b, h]) => `<tr><th>${esc(SEG[s].n)}</th><td>${cell(AP[s])}</td><td>${s === 'dl' ? '<span class="none">AQP1이 양쪽에</span>' : cell(b)}</td><td>${esc(h || '')}</td><td>${esc(DR[s] || '')}</td></tr>`).join('')}</tbody></table></div><p class="fine">붉은 테는 요즘 틀린 수송체입니다. 다시 맞히면 사라집니다.</p><ul class="pairs">${PAIRS.map(([a, b, t]) => `<li><img src="${IMG[a]}" alt=""><img src="${IMG[b]}" alt=""><p>${chem(t)}</p></li>`).join('')}</ul><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 판 ----------
function start(id, blind) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (G.S) leave(); if (G.M) { G.M.free(); G.M = null; }
  faces(); const seed = Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6), s = DATA.stageOf(id, db.miss, CORE.rng(seed)); Object.assign(G, { stage: s, S: CORE.game(s, { seed, perk: db.perk }), sick: s.vital ? s : null, inside: false, trail: null, openT: .9, callAfter: false, worn: [], told: {}, pause: false, slow: 1, ring: null, aim: '', blind: !!blind, asked: 0, off: {}, wrong: [], t0: performance.now(), coinN: 0, leakAt: {}, tut: s.id === 1 && !db.tut ? 0 : -1, ended: false, why: {} });
  document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('toast').innerHTML = ''; st.scene.background.set('#8e3f3c'); st.tilt = 54;
  world(); hormBtns(); $('salt').hidden = !s.salt || !!s.vital; $('hold').hidden = true; const hp = $('hp'), V = s.vital; hp.querySelector('img').src = V ? IMG['p:' + s.who] : IMG['i:h2o']; hp.classList.toggle('face', !!V); hp.setAttribute('aria-label', V ? '기력' : '체액'); $('vital').hidden = !V;
  if (V) { const e = $('vital'), pc = v => (v - V.min) / (V.max - V.min) * 100; e.querySelector('em').textContent = V.n; e.querySelector('u').style.cssText = `left:${pc(V.lo)}%;right:${100 - pc(V.hi)}%`; e.setAttribute('aria-label', V.n); }
  ST.begin('kongpat', { mode: (V ? '환자' : s.endless ? '끝없이' : blind ? '이름표 없이' : '이름표 보며') + ((V || s.endless) && blind ? ' · 이름표 없이' : ''), name: s.n, n: V ? 10 + PATIENTS.indexOf(s) + 1 : s.endless ? 20 : s.id });
  toast(chem(s.lead), 'info', 3600); snd('whoosh', { up: 1, g: .3 }); hud(true); layout(); PD.sync();
}
function leave() { closeRing(); aimOff(); if (G.W) G.W.free(); G.W = G.S = null; $('tags').innerHTML = $('socks').innerHTML = $('says').innerHTML = $('aims').innerHTML = $('horms').innerHTML = $('boats').innerHTML = ''; }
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
    st.look(st.fit(W.box, tall ? { t: (G.sick ? 150 : 104) * u, b: 112 * u, l: 4, r: 4 } : { t: (st.h < 470 ? 76 : 50) * u, b: 14 * u, l: 0, r: G.stage.horm || G.sick ? 66 * u : 0 }));
    const k = px(1, .2, 0).x - px(0, .2, 0).x, size = Math.max(38, k * .98);
    W.socks.forEach((s, i) => { const p = px(s.x, .2, s.z * kz), b = $('socks').children[i]; s.px = p; b.style.cssText = `left:${p.x}px;top:${p.y}px;width:${size}px;height:${size}px`; });
    W.tags.forEach((t, i) => { const p = px(t.x, t.y, t.z * kz), e = $('tags').children[i]; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; });
    G.S.cells.forEach((c, i) => { const v = c.view, w = tall ? 1.1 : 1.35, d = tall ? 1.35 : 1.1, a = px(v.x - w, .2, (v.z - d) * kz), b = px(v.x + w, .2, (v.z + d) * kz), m = px(v.x, .3, v.z * kz), e = $('aims').children[i], q = $('says').children[i]; e.style.cssText = `left:${a.x}px;top:${a.y}px;width:${b.x - a.x}px;height:${b.y - a.y}px`; q.style.left = m.x + 'px'; q.style.top = m.y + 'px'; });
    // 물결 단추는 물길의 첫머리에. 세운 화면은 거기에 자리가 없어 엄지가 닿는 아래 구석에 둔다(호르몬 단추의 맞은쪽)
    const low = tall && st.w < 760, p = tall ? { x: low ? st.w - 50 * u : 52 * u, y: st.h - 58 * u } : px(W.start.x, .3, W.start.z * kz), c = $('call'); c.style.left = Math.max(44 * u, p.x) + 'px'; c.style.top = p.y + 'px'; c.classList.toggle('flip', low); if (G.ring) openRing(G.ring.i, true);
  } else if (G.M) {
    const wide = st.h <= st.w * 1.05; if (G.M.tall === wide) return title(); const B = G.M.box, low = st.h - document.querySelector('.foot').getBoundingClientRect().top; st.look(st.fit(B, wide ? { t: 96 * u, b: low + 41 * u, l: 10, r: 10 } : { t: 142 * u, b: st.h - $('ways').getBoundingClientRect().top + 18 * u, l: 6, r: 6 }));
    G.M.node.forEach((n, i) => { const p = px(n[0], .3, n[1]), e = $('nodes').children[i]; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; });
  }
}

// ---------- 자리 · 고르기 고리 ----------
function socks() {
  const S = G.S; if (!S) return; G.W.socks.forEach((s, i) => {
    const w = S.cells[s.ci][s.side][s.si], b = $('socks').children[i], seg = G.blind ? '?' : SEG[S.cells[s.ci].seg].n, cheap = Math.min(...S.bag(s.ci, s.side).map(id => T[id].cost)), can = !w && S.gold >= cheap, up = w && w.lv < 2 && S.gold >= S.upCost(w), k = (w ? 'full' : can ? 'can' : 'no') + (up ? ' up' : '') + (w && w.lock ? ' locked' : w && w.hush > 0 ? ' hush' : '');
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
    html = `<div class="about${s.px.y > st.h * .5 ? ' above' : ''}"><b>${chem(T[w.id].n)}</b><em aria-label="${w.lv + 1}단">${[0, 1, 2].map(i => `<i class="${i <= w.lv ? 'on' : ''}"></i>`).join('')}</em><span>${chem(T[w.id].does)}</span></div><button class="ri up${!up ? ' max' : S.gold < up ? ' poor' : ''}" data-act="upgrade" data-k="rup" style="left:${-R * 1.12}px;top:0"${up ? '' : ' disabled'}><i class="arrow"></i><b>${up ? '빠르게' : '끝까지 올림'}</b>${up ? `<span class="cost">${up}</span>` : ''}</button>${w.born ? '' : `<button class="ri" data-act="sell" data-k="rsell" style="left:${R * 1.12}px;top:0"><i class="trash"></i><b>치우기</b><span class="cost plus">+${S.sellFor(w)}</span></button>`}`;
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
  if (r.ok) { ST.ask({ right: [name], hint: G.tut >= 0, q: ask, a: T[id].n }); if (!Object.keys(G.ring.tried).length) fit(id); closeRing(); }
  else if (r.why === 'home') {
    ST.ask({ wrong: [name], shown: [name], q: ask, a: T[id].n }); err(id); G.wrong.push({ id, seg: c.seg, side: s.side }); G.ring.tried[id] = 1;
    toast(`<img src="${IMG[id]}" alt=""><span><b>${chem(T[id].n)}</b>의 집은 <b>${esc(homeOf(id))}</b></span>`, 'bad', 3400); openRing(G.ring.i, true); JU.shake($('ring'), {});
  }
}
function pry(i) { const s = G.W.socks[i]; G.S.pry(s.ci, s.side, s.si); }

// ---------- 호르몬 ----------
function hormBtns() { $('horms').innerHTML = Object.keys(G.S.horm).map((h, i) => `<button class="hb" data-act="horm" data-h="${h}" data-k="h${h}" style="--c:${HORM[h].c}" aria-label="${esc(HORM[h].n)}"><img src="${IMG['h:' + h]}" alt=""><i class="cool"></i><b>${esc(HORM[h].s || HORM[h].n)}</b><kbd class="padonly">${['ZL', 'ZR', 'L', 'R'][i]}</kbd></button>`).join(''); }
function aim(h) {
  if (!G.S || !G.S.horm[h] || G.S.horm[h].cool > 0) { snd('clack', { g: .25 }); feel('deny'); return; } if (G.aim === h) return aimOff(); closeRing(); if (HORM[h].all) { aimOff(); G.aim = h; return cast(0); } G.aim = h; $('aims').hidden = false; $('scrGame').classList.add('aiming');
  document.querySelectorAll('.hb').forEach(b => b.classList.toggle('on', b.dataset.h === h)); toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> · 듣는 방을 고르세요</span>`, 'info', 60000); snd('pluck', { f: JU.note(7), g: .2 }); PD.sync();
}
function aimOff() { if (!G.aim) return; G.aim = ''; $('aims').hidden = true; $('scrGame').classList.remove('aiming'); document.querySelectorAll('.hb.on').forEach(b => b.classList.remove('on')); $('toast').innerHTML = ''; PD.sync(); }
function cast(ci) {
  const h = G.aim, c = G.S.cells[ci], r = G.S.cast(h, ci), name = [`kp:${h}`, `${HORM[h].n} → ${HORM[h].does}`]; aimOff(); if (!r.ok) return;
  if (r.hit) { if (!HORM[h].all) { ST.ask({ right: [name], q: `${HORM[h].n}이 듣는 곳`, a: SEG[c.seg].n }); fit('h:' + h); } toast(`<img src="${IMG['h:' + h]}" alt=""><span>${chem(HORM[h].does)}</span>`, 'good', 2600); snd('run', { notes: [5, 7, 9, 12], inst: 'pluck', g: .16 }); feel('horm'); }
  else { ST.ask({ wrong: [name], shown: [name], q: `${HORM[h].n}이 듣는 곳`, a: SEG[c.seg].n }); err('h:' + h); G.wrong.push({ horm: h, seg: c.seg }); toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b>은(는) ${chem(HORM[h].does)}</span>`, 'bad', 3400); snd('thud', { g: .5 }); feel('wrong'); }
}

// ---------- 처방 · 의뢰: 물결 앞에 하나씩 묻는다 ----------
const who = (well, id) => IMG['p:' + (id || G.sick.who) + (well ? '+' : '')], verbOf = (c, v) => (c.verb || ['늘린다', '줄인다'])[v > 0 ? 0 : 1], OPT = { 'c:aff': '수입세동맥', 'c:eff': '원심세동맥' }, optName = o => OPT[o] || (o.startsWith('i:') ? ITEM[o.slice(2)].n : o);
const askName = a => a.opts ? a.name : `${a.state || G.stage.state} → ${CARE[a.id].n} ${verbOf(CARE[a.id], a.a)}`;
const due = () => { const S = G.S; return S && !G.ended && !G.pause && $('ov').hidden && !G.ring && !G.aim && S.canCall() && (S.wave ? S.next > 0 && S.next < G.stage.wait - .6 : G.openT <= 0) && (S.nextAsk() || S.nextDrugs().length && G.asked !== S.wave + 1); };
function prompt() { const a = G.S.nextAsk(); return a ? askRx(a) : askGuard(); }
function askRx(a) {
  const st0 = a.state || G.stage.state, c = CARE[a.id], b = (v, cls) => `<button class="${cls}" data-act="rx" data-v="${v}" data-k="${cls}"><i></i><b>${verbOf(c, v)}</b></button>`;
  ov('rx', a.opts ? `<p class="over">검사 의뢰</p><h2>${chem(a.q)}</h2><p class="lead">${chem(a.line)}</p><div class="opts">${a.opts.map((o, i) => `<button class="opt${IMG[o] ? '' : ' word'}" data-act="rx" data-i="${i}" data-k="q${i}">${IMG[o] ? `<img src="${IMG[o]}" alt="">` : ''}<b>${chem(optName(o))}</b></button>`).join('')}</div>`
    : `<div class="ask">${G.sick ? `<img src="${who()}" alt="">` : ''}<div><p class="over">${G.sick ? '' : '환자가 왔습니다 · '}${chem(st0)}</p><h2>${chem(a.line)}</h2></div></div><div class="duo">${b(-1, 'down')}<div class="thing"><img src="${IMG[c.img]}" alt=""><b>${chem(c.n)}</b></div>${b(1, 'up')}</div>`);
  G.askNow = a; snd('gong', { f: 132, g: .26, dur: 1.2 }); return true;
}
function answer(btn) {
  const a = G.askNow, S = G.S; if (!a || !S) return; const pick = a.opts ? a.opts[+btn.dataset.i] : +btn.dataset.v, r = S.answer(pick), nm = [`kp:${a.key}`, askName(a)], right = a.opts ? optName(a.a) : verbOf(CARE[a.id], a.a), fx = a.fx || {}; G.askNow = null; if (!r) return ovClose();
  ST.ask(r.ok ? { right: [nm], q: a.q || a.line, a: right } : { wrong: [nm], shown: [nm], q: a.q || a.line, a: a.opts ? optName(pick) : verbOf(CARE[a.id], pick) }); if (r.ok) fit(a.key); else { err(a.key); G.wrong.push({ ask: a, state: a.state || G.stage.state }); }
  if (Object.keys(S.horm).length !== $('horms').children.length) hormBtns();
  const img = a.opts ? IMG[a.a] : IMG[CARE[a.id].img], gift = [fx.spell && `<img src="${IMG['h:' + fx.spell]}" alt=""><span>새로 쓸 수 있는 것: <b>${esc(HORM[fx.spell].n)}</b></span>`, r.ok && fx.gold && `코인 <b>+${fx.gold}</b>`].filter(Boolean), next = () => { gift.forEach(g => toast(g, 'good', 4200)); if (G.callAfter) { G.callAfter = false; callWave(); } };
  if (r.ok) { snd('run', { notes: [7, 9, 12, 14], inst: 'pluck', g: .18 }); feel('good'); $('ov').hidden = true; G.ovId = ''; toast(`${img ? `<img src="${img}" alt="">` : ''}<span>${chem(a.why)}</span>`, 'good', 5600); next(); return PD.sync(); }
  snd('thud', { g: .6 }); feel('wrong'); ov('why', `<div class="ask">${img ? `<img src="${img}" alt="">` : ''}<div><p class="over no">${a.opts ? '아닙니다' : '반대입니다'}</p><h2>${a.opts ? chem(right) : `${chem(CARE[a.id].n)} · ${right}`}</h2></div></div><p class="lead">${a.opts && a.bad && a.bad[pick] ? chem(a.bad[pick]) + '.<br>' : ''}${chem(a.why)}.</p><div class="row end"><button class="big" data-act="close" data-k="close">확인</button></div>`, next);
}

// ---------- 방패: 약이 오기 전에 한 번 묻는다 ----------
function askGuard() {
  const d = G.S.nextDrugs()[0]; if (!d || G.asked === G.S.wave + 1 || G.ended) return false; G.asked = G.S.wave + 1; const hit = DRUG[d].hit, R = CORE.rng(G.S.wave * 7 + (+G.stage.id || 11));
  const pool = [...new Set([...(G.stage.bag || []), 'sglt2', 'nkcc2', 'ncc', 'enac', 'romk', 'pump'])].filter(x => x !== hit && ['sglt2', 'sglt1', 'nkcc2', 'ncc', 'enac', 'romk', 'nhe3', 'aqp2', 'pump'].includes(x)), opts = [hit]; while (opts.length < 4 && pool.length) opts.push(pool.splice(Math.floor(R() * pool.length), 1)[0]); opts.sort((a, b) => Object.keys(T).indexOf(a) - Object.keys(T).indexOf(b));
  ov('guard', `<div class="drug"><img src="${IMG.drug}" alt=""><div><p class="over">다음 물결에 약이 섞여 옵니다</p><h2>${esc(DRUG[d].n)}</h2></div></div><p class="lead">어느 수송체를 잠글까요? 그 수송체에 방패를 씌웁니다.</p><div class="opts">${opts.map(id => `<button class="opt" data-act="guard" data-id="${id}" data-d="${d}" data-k="g${id}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b></button>`).join('')}</div>`);
  snd('gong', { f: 110, g: .3, dur: 1.4 }); return true;
}
function guard(id, d) {
  const ok = DRUG[d].hit === id, name = [`kp:${d}`, `${DRUG[d].n} → ${T[DRUG[d].hit].n}`]; ST.ask({ right: ok ? [name] : [], wrong: ok ? [] : [name], q: `${DRUG[d].n}의 표적`, a: T[id].n }); if (ok) fit('d:' + d); else { err('d:' + d); G.wrong.push({ drug: d, id }); } G.S.setGuard(id); G.guardD = d; snd('bell', { g: .16 }); feel('guard'); ovClose(); toast(`<img src="${IMG.shield}" alt=""><span><b>${chem(short(id))}</b>에 방패를 씌웁니다</span>`, 'info', 2200);
  if (G.callAfter) { G.callAfter = false; callWave(); }
}

// ---------- 물결 ----------
function callWave() { const S = G.S; if (!S || !S.canCall() || G.ended) return; if (S.nextAsk() || S.nextDrugs().length && G.asked !== S.wave + 1) { G.callAfter = true; if (prompt()) return; } if (G.S.call()) { JU.unlock(); if (G.tut >= 0) { G.tut = -1; db.tut = true; save(); } } }
const KIND = w => w.startsWith('v:') ? w.slice(2) : w.startsWith('drug:') ? 'drug' : w;
function callBtn() {
  const S = G.S, el = $('call'), show = S.canCall() && !G.ended; if (!show) { if (!el.hidden) { el.hidden = true; G.callKey = ''; PD.sync(); } return; }
  const key = S.wave + ':' + S.gold % 1; if (G.callKey !== key) {
    G.callKey = key; const n = S.peek(), list = Object.keys(n).sort((a, b) => (b.startsWith('drug') - a.startsWith('drug')) || ((b === 'big') - (a === 'big')) || n[b] - n[a]);
    el.innerHTML = `<button class="go" data-act="call" data-k="call" aria-label="물결 ${S.wave + 1} 부르기"><i class="ringer"></i><b>물결 ${S.wave + 1}</b><span></span><kbd class="padonly">X</kbd></button><div class="peek">${list.map(k => k === 'big' ? `<span class="pk raft" title="큰 뗏목"><img src="${IMG.raft}" alt="큰 뗏목"></span>` : `<span class="pk${k.startsWith('v:') ? ' vein' : ''}${k.startsWith('drug') ? ' med' : ''}" title="${esc(k.startsWith('drug') ? DRUG[k.slice(5)].n : ITEM[KIND(k)].n + (k.startsWith('v:') ? ' · 핏줄' : ''))}"><img src="${IMG[k.startsWith('drug') ? 'drug' : 'i:' + KIND(k)]}" alt=""><b>${k.startsWith('drug') ? esc(DRUG[k.slice(5)].n) : n[k]}</b></span>`).join('')}</div>`; el.hidden = false; PD.sync();
  }
  const s = el.querySelector('.go span'), left = S.next > 0 ? Math.ceil(S.next) : 0, tx = left ? `${left}초` : '시작'; if (s.textContent !== tx) s.textContent = tx; el.querySelector('.ringer').style.setProperty('--p', S.next > 0 ? 1 - S.next / G.stage.wait : 0); el.classList.toggle('first', !S.wave);
}

// ---------- 머리줄 ----------
const HU = {};
const put = (k, v, f) => { if (HU[k] !== v) { HU[k] = v; f(v); } };
function hud(force) {
  const S = G.S; if (!S) return; if (force) for (const k in HU) delete HU[k];
  put('hp', Math.ceil(S.hp), v => { const e = $('hp'); e.querySelector('b').style.width = v + '%'; e.querySelector('span').textContent = v; e.classList.toggle('low', v < 40); e.setAttribute('aria-valuenow', v); });
  put('gold', S.gold, v => { $('gold').querySelector('span').textContent = v; }); put('wave', S.wave, v => { $('wave').innerHTML = `물결 <b>${v}</b>${G.stage.endless ? '' : `<i>/ ${G.stage.waves.length}</i>`}`; });
  if (S.vital) vital();
  if (G.stage.salt) put('salt', Math.round(S.grad * 40), v => { const e = $('salt'); e.querySelector('b').style.width = v / .4 + '%'; e.lastElementChild.textContent = 300 + Math.round(v / 40 * 18) * 50; });
  for (const b of $('horms').children) { const h = S.horm[b.dataset.h], k = h.cool / (h.full || HORM[b.dataset.h].cool); b.style.setProperty('--p', k); b.classList.toggle('ready', !h.cool); }
  socks(); callBtn(); bubbles(); rafts(); tutorial();
}
// 환자의 바늘. 초록 칸에 들어오고 나갈 때 한 번씩 알린다
function vital() {
  const q = G.S.vital, V = G.stage.vital, off = G.S.off(), e = $('vital');
  put('v', q.v.toFixed(Math.max(1, V.fix)), () => { e.querySelector('b').style.left = (q.v - q.min) / (q.max - q.min) * 100 + '%'; e.lastElementChild.innerHTML = `${q.v.toFixed(V.fix)}${V.unit ? `<small>${V.unit}</small>` : ''}`; e.setAttribute('aria-valuenow', q.v.toFixed(V.fix)); });
  put('vt', Math.abs(q.trend) < (q.max - q.min) * .0016 ? '' : q.trend > 0 ? 'hi' : 'lo', v => { e.dataset.to = v; });
  put('vo', off ? 'off' : 'ok', v => { const was = G.inside; G.inside = v === 'ok'; e.classList.toggle('ok', G.inside); $('hp').querySelector('img').src = who(G.inside); if (was === G.inside) return; toast(`<img src="${who(G.inside)}" alt=""><span><b>${esc(V.n)}</b> ${G.inside ? '정상으로 돌아왔습니다' : '다시 벗어났습니다'}</span>`, G.inside ? 'good' : 'bad', 2600); snd(G.inside ? 'run' : 'drum', G.inside ? { notes: [5, 9, 12, 16], g: .15 } : { f: 70, g: .5 }); feel(G.inside ? 'good' : 'leak'); });
}
// 큰 뗏목에 남은 짐
function rafts() {
  const L = G.S.rafts, el = $('boats'); while (el.children.length < L.length) el.insertAdjacentHTML('beforeend', '<span class="boat"><i><b></b></i></span>'); while (el.children.length > L.length) el.lastChild.remove();
  L.forEach((r, i) => { const p = G.W.raftAt(r), q = px(p.x, 1.5, p.z * G.W.kz), e = el.children[i]; e.style.left = q.x + 'px'; e.style.top = q.y + 'px'; e.hidden = r.s < 0; e.querySelector('b').style.width = r.left / r.n * 100 + '%'; });
}
// 방이 멈춘 까닭을 물건으로 알린다. 무엇을 세우라고는 하지 않는다
const WHY = { na: ['na', '꽉 참'], glu: ['glu', '꽉 참'], cl: ['cl', '꽉 참'], k: ['k', '꽉 참'], h2o: ['h2o', '꽉 참'], lackK: ['k', '모자람'], salt: ['h2o', '속질이 싱겁다'], adh: ['h2o', '창이 닫힘'], osm: ['h2o', '용질이 먼저'], neg: ['k', 'Na⁺이 먼저'], ae: ['hco3', '나갈 길이 없음'], hb: ['h', '나갈 길이 없음'], rest: ['', '쉬는 중'] };
function bubbles() {
  const S = G.S; for (const c of S.cells) {
    let y = c.why; if (y === 'k' && c.stock.k < CORE.CAP.k) y = 'lackK'; if (y === 'lock') y = null; if (S.boost[c.seg] === 0) y = 'rest'; const m = G.why[c.i] || (G.why[c.i] = { y: null, t: 0, off: 0 });
    if (y) { if (m.y !== y) { m.y = y; m.t = S.t; } m.off = S.t; } else if (m.y && S.t - m.off > 1.1) m.y = null;
    const e = $('says').children[c.i], on = m.y && S.t - m.t > 1.3; if (on && e.dataset.y !== m.y) { e.dataset.y = m.y; e.innerHTML = `${WHY[m.y][0] ? `<img src="${IMG['i:' + WHY[m.y][0]]}" alt="">` : ''}<b>${chem(WHY[m.y][1])}</b>`; e.hidden = false; } else if (!on && !e.hidden) { e.hidden = true; e.dataset.y = ''; }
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
  else if (e.t === 'wave') { banner(e.i === G.stage.waves.length ? '마지막 물결' : `물결 ${e.i}`); G.waveAt = now; snd('drum', { f: 88, g: .7 }); snd('drum', { f: 118, g: .5, at: .16 }); snd('whoosh', { g: .3, at: .1, dur: .5 }); feel('flood'); closeRingIfDead(); }
  else if (e.t === 'early') { toast(`일찍 불러 코인 <b>+${e.gold}</b>`, 'good', 1500); snd('coin', { g: .24 }); }
  else if (e.t === 'drug') { banner(DRUG[e.drug].n); snd('gong', { f: 98, g: .4, dur: 1.8 }); feel('gong'); }
  else if (e.t === 'lock') { snd('kkwaeng', { g: .22 }); feel('lockon'); if (now - (G.lockT || 0) > 1500) { G.lockT = now; toast(`<img src="${IMG.drug}" alt=""><span><b>${chem(short(DRUG[e.drug].hit))}</b>가 잠겼습니다. 두드려 푸세요</span>`, 'bad', 3200); } }
  else if (e.t === 'pry') { snd('clack', { g: .4, f: 1250 - e.left * 90 }); feel('pry'); if (!e.left) { snd('run', { notes: [7, 9, 12], inst: 'pluck', g: .14 }); } socks(); }
  else if (e.t === 'block') { snd('bell', { g: .2 }); snd('stamp', { g: .4 }); feel('guard'); if (now - (G.blockT || 0) > 1500) { G.blockT = now; toast(`<img src="${IMG.shield}" alt=""><span>막았습니다! ${chem(DRUG[e.drug].tip)}</span>`, 'good', 3600); } }
  else if (e.t === 'clear') { snd('run', { notes: [5, 7, 9, 10, 12], g: .13 }); feel('good'); toast(`물결 ${e.i}을 막아 코인 <b>+${e.gold}</b>`, 'good', 1900); }
  else if (e.t === 'raft') { banner('큰 뗏목'); snd('gong', { f: 82, g: .5, dur: 1.8 }); feel('flood'); }
  else if (e.t === 'sunk') { snd('run', { notes: [5, 9, 12, 16, 19], g: .16 }); snd('coin', { g: .3, at: .2 }); feel('gong'); toast(`<img src="${IMG.raft}" alt=""><span>뗏목을 비워 코인 <b>+${e.gold}</b></span>`, 'good', 2600); }
  else if (e.t === 'worn') { G.worn.push(e.id); snd('clack', { g: .3 }); }
  else if (e.t === 'hush') { if (now - (G.hushT || 0) > 700) { G.hushT = now; snd('kkwaeng', { g: .18 }); feel('lockon'); } }
  else if (e.t === 'spit') { if (now - (G.grabAt || 0) > 90) { G.grabAt = now; snd('tick', { f: JU.note(4), g: .08, dur: .1 }); } }
  else if (e.t === 'exit') { if (e.gold && now - G.coinAt > 110) { G.coinAt = now; snd('coin', { g: .08 }); } }
  else if (e.t === 'stay') { if (!G.leakAt['v' + e.k] || now - G.leakAt['v' + e.k] > (e.bad ? 9000 : 1e9)) { G.leakAt['v' + e.k] = now; toast(`<img src="${IMG['i:' + e.k]}" alt=""><span><b>${chem(ITEM[e.k].n)}</b> 핏줄에 남았습니다${e.bad ? '' : e.k === 'inu' ? '. 분비되지 않습니다' : '. 조금만 분비됩니다'}</span>`, e.bad ? 'bad' : 'info', e.bad ? 2000 : 3200); } }
  else if (e.t === 'win') finish(true, e.stars); else if (e.t === 'lose') finish(false, 0, e.sick);
}
function closeRingIfDead() { if (G.ring) { const s = G.W.socks[G.ring.i], w = G.S.cells[s.ci][s.side][s.si]; if ((w ? w.id : null) !== G.ring.w) closeRing(); } }

// ---------- 끝 ----------
const wrongLine = w => w.ask ? `<li><img src="${w.ask.opts ? IMG[w.ask.a] || IMG.albumin : IMG[CARE[w.ask.id].img]}" alt=""><span>${w.ask.opts ? chem(w.ask.name) : `${chem(w.state)} → <b>${chem(CARE[w.ask.id].n)}</b> ${verbOf(CARE[w.ask.id], w.ask.a)}`}</span></li>` : w.horm ? `<li><img src="${IMG['h:' + w.horm]}" alt=""><span><b>${esc(HORM[w.horm].n)}</b> → ${chem(HORM[w.horm].does)}</span></li>` : w.drug ? `<li><img src="${IMG.drug}" alt=""><span><b>${esc(DRUG[w.drug].n)}</b> → ${chem(T[DRUG[w.drug].hit].n)}</span></li>` : `<li><img src="${IMG[w.id]}" alt=""><span><b>${chem(T[w.id].n)}</b> → ${esc(homeOf(w.id))}</span></li>`;
// sick: 물결은 다 막았는데 환자의 바늘이 정상에서 멀다
function finish(win, stars, sick) {
  if (G.ended) return; G.ended = true; closeRing(); aimOff(); const S = G.S, id = G.stage.id, old = db.stars[id] || 0, far = G.stage.endless, best = db.best || 0, record = far && S.wave > best, P = G.sick, V = P && P.vital; ST.end(win || record ? 'clear' : 'loss', { points: far ? S.wave : Math.round(S.hp) }); if (record) { db.best = S.wave; save(); }
  if (win) { db.stars[id] = Math.max(old, stars); if (G.blind) db.blind[id] = 1; save(); } snd(win ? 'run' : 'drum', win ? { notes: [5, 7, 9, 10, 12, 14], g: .16, gap: .09 } : { f: 62, g: .8, dur: .9 }); feel(win ? 'gong' : 'lose');
  const seen = {}, ws = G.wrong.filter(w => { const k = w.ask ? w.ask.key : w.horm || w.drug || w.id; if (seen[k]) return false; seen[k] = 1; return true; }), sv = Object.entries(S.saved).sort((a, b) => b[1] - a[1]);
  setTimeout(() => { if (!G.S || G.S !== S) return; ov('end', `${P ? `<img class="mug" src="${who(win && !S.off())}" alt="">` : ''}<h2>${P ? win ? S.off() ? '고비를 넘겼습니다' : '나았습니다' : sick ? '아직 낫지 않았습니다' : '기력이 다했습니다' : far ? `${S.wave}번째 물결까지 버텼습니다` : win ? '막아 냈습니다' : '체액이 바닥났습니다'}</h2>${far ? `<p class="best${record ? ' new' : ''}">${record ? '새 기록' : '최고 기록'} <b>${Math.max(best, S.wave)}</b></p>` : ''}${win ? `<div class="stars" aria-label="별 ${stars}개">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * .22}s"></i>`).join('')}</div>` : ''}<p class="lead">${P && win ? `${chem(P.ends)}<br>` : ''}${[P ? `${V.n} ${S.vital.v.toFixed(V.fix)}${V.unit ? ' ' + V.unit : ''}${S.off() ? `(정상 ${V.lo} ~ ${V.hi})` : ''}` : '', win ? `남은 ${P ? '기력' : '체액'} ${Math.ceil(S.hp)}` : far ? '' : sick ? '바늘이 초록 칸에 들어오지 못했습니다' : `${S.wave}번째 물결까지 버텼습니다`, S.tried ? `자리 맞힘 ${S.right} · 틀림 ${S.tried - S.right}` : ''].filter(Boolean).join(' · ')}</p>
    <ul class="saved">${sv.map(([k, n]) => `<li><img src="${IMG['i:' + k]}" alt="${esc(ITEM[k].n)}"><b>${n}</b></li>`).join('')}</ul>${ws.length ? `<h3>다시 볼 자리</h3><ul class="wrongs">${ws.map(wrongLine).join('')}</ul>` : win ? '<p class="fine">한 번도 틀리지 않았습니다.</p>' : ''}
    <div class="row end">${win && P ? `<button class="big" data-act="ward" data-k="nextst">다른 환자</button><button class="btn" data-act="go" data-id="${id}" data-k="again">다시</button>` : win && id < STAGES.length ? `<button class="big" data-act="stage" data-id="${id + 1}" data-k="nextst">다음 판</button><button class="btn" data-act="go" data-id="${id}" data-k="again">다시</button>` : `<button class="big" data-act="go" data-id="${id}" data-k="again">다시</button>`}<button class="btn" data-act="home" data-k="home">지도</button></div>`); if (win) for (let i = 1; i <= stars; i++) { snd('chime', { f: JU.note(6 + i * 2), g: .2, at: i * .22 }); } }, JU.fast ? 0 : 1300);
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
  stage: b => intro(+b.dataset.id), ward, case: b => caseIntro(b.dataset.id), rush, grow, buy: b => buy(b.dataset.id), refund: () => { db.perk = {}; save(); grow(); }, rx: answer, go: b => start(idOf(b.dataset.id), false), goBlind: b => start(idOf(b.dataset.id), true), close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how, book,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  sock: (b, e) => { if (G.ended) return; let i = +b.dataset.i; if (e && e.detail && e.clientX) { let d = 1e9; G.W.socks.forEach((s, j) => { const q = Math.hypot(s.px.x - e.clientX, s.px.y - e.clientY); if (q < d) { d = q; i = j; } }); } if (G.ring && G.ring.i === i) closeRing(); else openRing(i); }, pick: b => pick(b.dataset.id), upgrade: () => { const s = G.W.socks[G.ring.i]; if (G.S.upgrade(s.ci, s.side, s.si)) closeRing(); else { snd('clack', { g: .3 }); feel('deny'); toast('코인이 모자랍니다', 'bad', 1200); } }, sell: () => { const s = G.W.socks[G.ring.i]; G.S.sell(s.ci, s.side, s.si); closeRing(); },
  horm: b => aim(b.dataset.h), aim: b => cast(+b.dataset.ci), guard: b => guard(b.dataset.id, b.dataset.d), call: callWave,
  speed: () => { G.speed = G.speed === 1 ? 2 : 1; document.querySelector('[data-act="speed"] span').textContent = '×' + G.speed; snd('tick', { g: .1 }); }, pause: () => { G.pause = !G.pause; $('hold').hidden = !G.pause; closeRing(); PD.sync(); },
  quit: () => { if (G.ended || !ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>판을 그만둘까요?</h2><p class="lead">이 판의 별은 남지 않습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['sock', 'pick', 'upgrade', 'sell', 'horm', 'aim', 'call', 'speed', 'guard', 'rx', 'buy'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
$('shade').addEventListener('pointerdown', () => closeRing());
$('scrGame').addEventListener('pointerdown', e => { JU.unlock(); if (G.aim && !e.target.closest('button')) aimOff(); });
// 자판 화살표 · 컨트롤러 방향: 그쪽에 보이는 가장 가까운 단추로
const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : G.pause ? $('hold') : G.ring ? $('ring') : G.aim ? $('aims') : $('scrGame');
// 첫 화면에서 처음 짚는 곳: 방금 열었던 푯말, 아니면 다음 판
const seatOf = ls => ls.find(e => nameOf(e) === G.seat) || ls.find(e => e.classList.contains('next')) || ls[0];
const zoneOf = e => e.closest('#hud') ? 'hud' : e.closest('#horms') ? 'horm' : e.closest('#call') ? 'call' : e.closest('#socks') ? 'socks' : e.closest('#ways') ? 'ways' : e.closest('.foot') ? 'foot' : '', nameOf = e => e.id || e.dataset.k, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent);
/* d 1 왼 · 2 오 · 3 위 · 4 아래. 줄 단위로 옮기면(pad.js 의 보통 방식) 구불구불한 지도와 둥근 고르기에서 눈앞의 단추를 건너뛴다:
   1번 판에서 아래를 누르면 바로 밑의 푯말이 아니라 오른쪽 끝 5번으로 갔다(2026-12-28 사용자). 갔다가 반대로 누르면 떠난 단추로 돌아온다. */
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
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : !G.S && $('ov').hidden ? seatOf(ls) : ls[0]; if (to) to.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!['end', 'guard', 'rx'].includes(G.ovId)) { e.preventDefault(); ovBack(); } } else if (G.ring) { e.preventDefault(); closeRing(); } else if (G.aim) { e.preventDefault(); aimOff(); } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (!G.S || !$('ov').hidden) return;
  if (k === ' ') { e.preventDefault(); if (!e.repeat) callWave(); } else if (/^[1-8]$/.test(k) && G.ring) { const b = $('ring').querySelectorAll('.ri')[+k - 1]; if (b && !b.disabled) b.click(); } else if (k === 'p' || k === 'P' || k === 'ㅔ') ACT.pause(); else if (k === 'f' || k === 'F' || k === 'ㄹ') ACT.speed(); else if ('qwer'.includes(k.toLowerCase()) && !G.ring) { const h = Object.keys(G.S.horm)['qwer'.indexOf(k.toLowerCase())]; if (h) aim(h); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
const hormAt = i => () => { const h = G.S && $('ov').hidden && !G.ring && Object.keys(G.S.horm)[i]; if (h) aim(h); }, sign = k => { if (!G.S && $('ov').hidden) document.querySelector(`#ways [data-act="${k}"]`).click(); };      // 첫 화면의 푯말 셋은 단추로도 바로 연다
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.pause ? 'p' : G.ring ? 'r' + G.ring.i : G.aim ? 'a' : 'g',
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.dataset.act === 'buy' && !e.classList.contains('poor')) || ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? seatOf(ls) : ctx === 'g' ? ls.find(e => e.classList.contains('sk')) || ls[0] : ls[0],
  zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : ['guard', 'rx'].includes(G.ovId) ? PD.wait : ovBack) : G.ring ? closeRing : G.aim ? aimOff : G.pause ? ACT.pause : null,
  on: { x: () => { if (!G.S) sign('rush'); else if ($('ov').hidden && !G.pause) callWave(); }, y: () => { if (!G.S) sign('ward'); else ACT.speed(); }, zl: hormAt(0), zr: hormAt(1), l: hormAt(2), r: () => { if (!G.S) sign('grow'); else hormAt(3)(); }, plus: () => { if (!$('ov').hidden) return; if (G.S) ACT.pause(); else book(); }, minus: () => { if ($('ov').hidden) { if (G.S) book(); else how(); } } },
});

// ---------- 한 장면 ----------
let last = 0;
function frame(dt, blank) {
  if (st.size()) layout();
  S3.tick(dt);
  if (G.S) {
    const stop = G.pause || !$('ov').hidden || PD.held() || document.hidden, to = stop ? 0 : G.ring || G.aim ? .18 : 1; G.slow = to ? G.slow + (to - G.slow) * Math.min(1, dt * 9) : 0; let d = dt * G.slow * (G.ring || G.aim ? 1 : G.speed); const whole = d;
    if (!G.ended || G.S.state === 'win') while (d > 1e-5) { const q = Math.min(d, 1 / 30); G.S.step(q); d -= q; if (G.S.ev.length > 60) break; } G.S.take().forEach(on); if (G.worn && G.worn.length) { toast(`${G.worn.map(id => `<img src="${IMG[id]}" alt="">`).join('')}<span>낡아서 빠졌습니다. 빈자리를 다시 채우세요</span>`, 'bad', 3200); G.worn = []; } if (!stop) G.openT -= dt; if (due()) prompt(); if (G.S) { G.W.step(whole, stop && !G.ended ? 0 : dt); hud(); }
  } else if (G.M) G.M.step(dt);
  if (!blank) st.draw(dt);
}
function loop(t) { if (!window.KP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  try { st = S3.stage($('cv'), { back: '#a64a4a', tilt: 58, keep: Q.has('keep') }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); IMG = WORLD.shots(st, [...Object.keys(T).map(id => [id, WORLD.towerParts(id)]), ...Object.keys(PROPS.cargo).map(k => ['i:' + k, [[PROPS.cargo[k].bare]]]), ...Object.keys(PROPS.horm).map(h => ['h:' + h, [[PROPS.horm[h]]]]), ...Object.keys(PROPS.cards).map(k => ['c:' + k, [[PROPS.cards[k]]]]), ['drug', [[PROPS.drug]]], ['shield', [[PROPS.shield]]], ['albumin', [[PROPS.albumin]]], ['raft', [[PROPS.barge], [PROPS.flag], [PROPS.cargo.na.bare, [-.3, .27, -.2]], [PROPS.cargo.glu.bare, [.3, .27, .1]], [PROPS.cargo.na.bare, [-.2, .27, .4]]]]]);
  for (const d in DRUG) IMG['h:' + d] = IMG.drug; IMG.coin = IMG['c:coin']; faces(['c3']);
  title(); if (Q.has('go')) start(idOf(Q.get('go') || '1'), Q.has('blind')); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); }); new ResizeObserver(() => { if (!G.S && G.M) layout(); }).observe(document.querySelector('.foot'));      // 컨트롤러를 이으면 아랫줄이 커진다
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.KP = { G, skip, st: () => st, db: () => db, frame, start, title, intro, openRing, closeRing, pick, callWave, askGuard, prompt, answer, caseIntro, purse, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
