/* 콩팥 물꼬지기 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 판은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>').replace(/⁻/g, '<sup>−</sup>').replace(/₃/g, '<sub>3</sub>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { MEM, SEG, ORDER, COLS, T, ITEM, HORM, DRUG, CH, RULE, STAGES, ENDLESS, SHOP, GIFT, fits } = DATA, KEY = 'mulkko.v1', KEYS = '1234567890';
// stars 판마다 별 · miss 짝마다 틀린 정도 · atp 가게에서 쓰는 돈 · shop 산 단계 · pick 가져간 카드(판마다 · 장마다) · fail 잇달아 진 번 · best 끝없이 버틴 물결 · seen 소개를 본 판 · tut · tut2 연습을 마쳤나
let db = { v: 3, sound: true, music: true, buzz: true, aBelow: false, stars: {}, miss: {}, tut: false, tut2: false, atp: 0, shop: {}, pick: {}, fail: {}, best: 0, seen: {}, gave: 0 };
const G = { S: null, W: null, M: null, stage: null, ovId: '', ovDone: null, pause: false, speed: 1, slow: 1, card: '', aim: '', wrong: [], told: {}, done: {}, leakAt: {}, tut: -1, ended: false, askNow: null, askOpts: null, callAfter: false, callKey: '', why: {}, far: null, picks: [], pickS: null, warned: '' };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const TILT = 62;
let st = null, IMG = {};
// 콩팥 단위를 한 붓으로 그린 그림. 그 구간만 붉게 밝힌다
const NEPH = { p1: 'M17 13C22 3 34 3 32 12S20 17 22 23', p2: 'M22 23C24 31 31 26 30 36', dl: 'M30 36V58', lo: 'M30 58Q30 64 34.5 64T39 58V48', tal: 'M39 48V23', dct: 'M39 23C39 8 50 7 50 17', pc: 'M50 17V22Q55 23 55 29V65' }, NEPH_OF = { ia: 'pc', ib: 'pc' };
const neph = segs => { const on = [].concat(segs).map(x => NEPH_OF[x] || x), p = (k, c) => `<path class="${c}" d="${NEPH[k]}"/>`, ks = Object.keys(NEPH); return `<svg class="neph" viewBox="0 0 62 70" aria-hidden="true">${ks.map(k => p(k, 'o')).join('')}<circle class="g" cx="11" cy="13" r="7"/>${ks.map(k => p(k, 'n')).join('')}${ks.filter(k => on.includes(k)).map(k => p(k, 'h')).join('')}</svg>`; };
// 수송체의 자리 그림: 어느 구간 · 어느 막. 두 세포에서 막이 다르면(H⁺ 펌프 · 교환체) 따로 그린다
const cellPic = side => `<svg class="cell" viewBox="0 0 46 46" aria-hidden="true"><rect x="0" y="1" width="46" height="9" rx="3" fill="#d8392f"/><rect x="2" y="11" width="42" height="24" rx="5" fill="#f6cf96"/><rect x="0" y="36" width="46" height="9" rx="3" fill="#3aa0ee"/>${side.includes('b') ? '<rect class="m" x="1" y="9.5" width="44" height="5" rx="2.5"/>' : ''}${side.includes('f') ? '<rect class="m" x="1" y="31.5" width="44" height="5" rx="2.5"/>' : ''}</svg>`;
const spot = id => { const by = {}; for (const [g, m] of Object.entries(T[id].home)) (by[m] = by[m] || []).push(g); return `<span class="spots">${Object.entries(by).map(([m, gs]) => `<span class="spot">${neph(gs)}${cellPic(m)}<i>${Object.keys(by).length > 1 ? `${esc(SEG[gs[0]].l[1].replace(/\(.\)/, ''))}<br>` : ''}${m === 'fb' ? '양쪽 막' : MEM[m].n}</i></span>`).join('')}</span>`; };
const short = id => T[id].s || T[id].n, stageOf = id => +id === ENDLESS ? G.far || (G.far = DATA.endless(CORE.rng(Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6) + 1))) : STAGES.find(s => s.id === +id);
const nth = s => s.ch ? `${s.ch}-${s.no}` : '', isOpen = s => s.no === 1 || !!db.stars[s.id] || !!db.stars[s.id - 1], nextOf = s => s.ch ? STAGES[STAGES.indexOf(s) + 1] || null : null;      // 장마다 첫 판은 늘 열려 있다
const slots = s => Math.max(8, s.need.length + 1) + (db.shop.slot || 0), choosy = s => !s.belt && s.pool.length > slots(s);      // 가진 카드가 자리보다 많을 때만 고른다
const josa = (w, a, b) => { const c = w[w.length - 1]; return w + (/[a-zA-Z0-9⁺⁻₃]/.test(c) ? (/[⁺⁻₃lmnr]/.test(c) ? a : b) : (c.charCodeAt(0) - 0xac00) % 28 > 0 ? a : b); };
// 짝마다 틀린 정도. 틀리면 하나 오르고 맞히면 조금씩 내려간다. 도감의 붉은 테가 이것을 본다
const err = k => { db.miss[k] = Math.min(6, (db.miss[k] || 0) + 1); save(); }, fit = k => { if (!db.miss[k]) return; db.miss[k] = Math.round((db.miss[k] - .34) * 100) / 100; if (db.miss[k] < .1) delete db.miss[k]; save(); };

function load(d) {
  const take = o => { if (!o || typeof o !== 'object') return; const old = o.v !== 3 && o.stars; db = Object.assign(db, o, { v: 3 }); if (old) { const n = Object.values(old).reduce((a, b) => a + b, 0); db.stars = {}; db.gave = n * 20; db.atp += db.gave; } };      // 판이 여섯이던 때의 별은 ATP 로 바꿔 준다
  try { take(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) take(d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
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
// 뒤에 깔리는 그림: 세 구간 여섯 줄이 저절로 돌아간다(물음도 끝도 없는 판)
function demo() {
  const S = CORE.game({ id: 0, segs: ['p1', 'tal', 'pc'], stream: [], bag: Object.keys(T), horm: [], pow: 1e6, salt: 1, wait: 9, w: 1, waves: [{ flow: [['p1', 'glu', 900, 1.9, 0], ['p1', 'hco3!', 900, 5.4, 1], ['tal', 'na', 900, 2, 0], ['tal', 'na*12', 40, 46, 5], ['pc', 'na', 900, 2.3, .3], ['pc', 'h2o', 900, 3, 1.2], ['pc', 'v:k', 900, 3.2, .6]] }] }, { seed: 4 });
  for (const [seg, side, col, id, lv] of [['p1', 'b', 7, 'pump', 2], ['p1', 'b', 4, 'glut', 2], ['p1', 'b', 1, 'glut', 1], ['p1', 'f', 0, 'sglt2', 1], ['p1', 'f', 2, 'nhe3', 2], ['p1', 'f', 5, 'sglt2', 3], ['tal', 'b', 7, 'pump', 3], ['tal', 'b', 4, 'clc', 1], ['tal', 'b', 2, 'clc', 2], ['tal', 'f', 0, 'nkcc2', 1], ['tal', 'f', 1, 'romk', 1], ['tal', 'f', 5, 'nkcc2', 3], ['pc', 'b', 7, 'pump', 2], ['pc', 'b', 3, 'aqp34', 1], ['pc', 'b', 1, 'pump', 1], ['pc', 'f', 0, 'enac', 1], ['pc', 'f', 2, 'aqp2', 1], ['pc', 'f', 5, 'romk', 2], ['pc', 'f', 6, 'enac', 2]]) for (let i = 0; i < lv; i++) { S.cards[id].cool = 0; S.place(S.laneOf(seg, side).i, col, id); }
  S.call(); S.blocks[2].buff.adh = 1e9; S.take(); return S;
}
const starRow = n => `<span class="st" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function title() {
  if (G.S) leave(); G.trail = null; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; st.scene.background.set('#a64a4a'); st.tilt = TILT;
  if (!G.M) { const S = demo(); G.M = WORLD.build(st, S, { ...shape(), tone: 'whole' }); G.M.S = S; st.shade(G.M.box.x0, G.M.box.x1, G.M.box.z0, G.M.box.z1); }
  const next = STAGES.find(s => !db.stars[s.id] && isOpen(s)) || STAGES[STAGES.length - 1]; G.nextId = next.id; if (!G.seat || !G.seat.startsWith('n')) G.seat = 'next';
  $('nodes').innerHTML = CH.map(c => { const ls = STAGES.filter(s => s.ch === c.id), sum = ls.reduce((n, s) => n + (db.stars[s.id] || 0), 0);
    return `<li class="ch${ls.includes(next) ? ' now' : ''}"><h2>${neph(c.at)}<span>${esc(c.n)}</span><em><i class="s1"></i>${sum}</em></h2><div class="sts">${ls.map(s => { const n = db.stars[s.id] || 0, open = isOpen(s); return `<button class="nd${s === next ? ' next' : ''}${n ? ' done' : ''}" data-act="stage" data-id="${s.id}" data-k="n${s.id}"${open ? '' : ' disabled'} aria-label="${esc(`${nth(s)} ${s.n} · ${open ? `별 ${n}개` : '앞 판을 깨면 열림'}`)}"><b>${s.no}</b>${starRow(n)}</button>`; }).join('')}</div></li>`; }).join('');
  $('play').innerHTML = `<button class="big" data-act="stage" data-id="${next.id}" data-k="next"><span>${db.stars[11] ? '이어 하기' : '시작하기'} <i>${nth(next)}</i> ${chem(next.n)}</span><kbd class="padonly">X</kbd></button><button class="pill" data-act="stage" data-id="${ENDLESS}" data-k="n${ENDLESS}"><img src="${IMG.ship}" alt="">끝없이 버티기${db.best ? `<small>최고 ${db.best}물결</small>` : ''}</button><button class="pill" data-act="shop" data-k="shop"><img src="${IMG.atp}" alt="">가게<small>ATP ${db.atp}</small><kbd class="padonly">Y</kbd></button>`;
  if (db.gave) { const n = db.gave; db.gave = 0; save(); setTimeout(() => { if (!G.S && $('ov').hidden) ov('why', `<div class="ask"><img src="${IMG.atp}" alt=""><div><h2>판이 서른여섯으로 늘었습니다</h2></div></div><p class="lead">전에 모은 별은 ATP ${n}으로 바꿔 두었습니다. 가게에서 업그레이드를 살 수 있습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">확인</button></div>`); }, 0); }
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
const card = id => `<li class="card"><img src="${IMG[id]}" alt=""><b>${chem(T[id].n)}</b>${spot(id)}<em>${esc(T[id].where)}</em><p>${chem(T[id].does)}</p></li>`;
const rulesOf = s => [...(s.rule || []), ...['belt', 'blind', 'fast', 'dive', 'ship'].filter(k => s[k])], RIMG = { up: 'pump', belt: 'deck', blind: 'tag', fast: 'sail', dive: 'pipe', ship: 'ship' };
const headOf = s => `<p class="over">${s.ch ? `${esc(CH[s.ch - 1].n)} · ${s.no}번째 판` : '구간 넷 · 여덟 줄'}</p><h2>${chem(s.n)}</h2><p class="lead">${chem(s.lead)}</p>`;
// 구간마다 무엇이 떠내려오나. 붉은 바탕은 핏줄로 오는 것
function preview(s) {
  const extra = [['fast', 'sail', '빠른 배'], ['dive', 'pipe', '숨은 것'], ['ship', 'ship', '큰 배']];
  return `<ul class="pre">${s.segs.map(g => { const seen = {}, ks = s.stream.filter(f => f.seg === g && !seen[f.v + f.k] && (seen[f.v + f.k] = 1)), ds = [...new Set(Object.values(s.drug || {}).flat())].filter(d => DRUG[d].seg === g), more = extra.filter(([k]) => (s[k] || '').split(' ').some(q => q.startsWith(g + ':')));
    return `<li>${neph(g)}<b>${s.blind ? '?' : SEG[g].l.map(esc).join(' ')}</b><span>${ks.map(f => `<img class="${f.v ? 'v' : ''}" src="${IMG['i:' + f.k]}" alt="${esc(ITEM[f.k].n)}${f.v ? '(핏줄)' : ''}">`).join('')}${ds.length ? `<img class="d" src="${IMG.drug}" alt="약">` : ''}${more.map(([, im, n]) => `<img class="x" src="${IMG[im]}" alt="${n}">`).join('')}</span></li>`; }).join('')}</ul>`;
}
// 판 단추를 눌렀다: 새로 배울 것이 있으면 소개부터, 아니면 바로 카드 고르기
function intro(id) {
  if (+id === ENDLESS) G.far = null; G.seat = 'n' + id; const s = stageOf(id), n = s.learn.length + s.newHorm.length, rs = rulesOf(s); if (s.ch && !isOpen(s)) return; if (choosy(s) && (db.seen[id] || !(n || rs.length))) return choose(s);
  ov('intro', `${headOf(s)}${n ? `<h3>새로 받는 ${[s.learn.length && '카드', s.newHorm.length && '호르몬'].filter(Boolean).join(' · ')}</h3><ul class="cards${n > 5 ? ' many six' : n > 3 ? ' many' : ''}">${s.learn.map(card).join('')}${s.newHorm.map(x => `<li class="card horm"><img src="${IMG['h:' + x]}" alt=""><b>${esc(HORM[x].n)}</b><span class="spots"><span class="spot">${neph(HORM[x].hit)}</span></span><em>${esc(HORM[x].hit.map(q => SEG[q].n).join(' · '))}</em><p>${chem(HORM[x].does)}</p></li>`).join('')}</ul>` : ''}
    ${rs.length ? `<ul class="rules">${rs.map(k => `<li><img src="${IMG[RIMG[k]]}" alt=""><span><b>${RULE[k].n}</b>${chem(RULE[k].tx)}</span></li>`).join('')}</ul>` : ''}${n > 3 ? '' : preview(s)}
    <div class="row end">${choosy(s) ? `<button class="big" data-act="choose" data-id="${s.id}" data-k="go">카드 고르기</button>` : `<button class="big" data-act="go" data-id="${s.id}" data-k="go">시작</button>`}<button class="btn" data-act="close" data-k="close">뒤로</button></div>`);
}
// 카드 고르기. 지난번에 이 판(없으면 이 장)에서 가져간 것과 새 카드가 골라져 있다
function choose(s) {
  G.pickS = s; G.warned = ''; const n = slots(s), was = db.pick[s.id] || db.pick['c' + s.ch] || []; G.picks = [...new Set(['pump', ...s.learn, ...was])].filter(id => s.pool.includes(id)).slice(0, n); if (s.ch) { db.seen[s.id] = 1; save(); }
  ov('pick', `${headOf(s)}${preview(s)}<h3>올 것을 보고 카드를 고르세요 <b id="pkN"></b> / ${n}</h3><div class="pool">${s.pool.map(id => `<button class="pc" data-act="pick" data-id="${id}" data-k="p${id}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b><u><img src="${IMG.pow}" alt="">${T[id].cost}</u>${s.learn.includes(id) ? '<i>새 카드</i>' : ''}</button>`).join('')}</div><p class="warn" id="pkW" role="status"></p>
    <div class="row end"><button class="big" data-act="go2" data-k="go">시작<kbd class="padonly">X</kbd></button><button class="btn" data-act="close" data-k="close">뒤로</button></div>`); picked();
}
function picked() { const n = G.picks.length; $('pkN').textContent = n; document.querySelectorAll('.pc').forEach(b => { const on = G.picks.includes(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
function pick(b) {
  const id = b.dataset.id, i = G.picks.indexOf(id); $('pkW').textContent = ''; if (i >= 0) G.picks.splice(i, 1); else if (G.picks.length >= slots(G.pickS)) { $('pkW').textContent = '자리가 다 찼습니다. 하나를 빼고 고르세요'; snd('clack', { g: .3 }); return feel('deny'); } else G.picks.push(id); snd('tick', { g: .14, f: JU.note(i >= 0 ? 5 : 9) }); feel('tick'); picked();
}
// 이 카드들로는 길이 없는 것 하나를 말해 준다(무슨 카드인지는 말하지 않는다)
function lackLine(s, l, more) {
  const it = ITEM[l.k].n, at = s.blind ? '' : `${SEG[l.seg].n}의 `, v = s.stream.some(f => f.seg === l.seg && f.k === l.k && f.v), tx = l.how === 'pump' ? `${s.blind ? 'Na⁺을 타는 수송체' : SEG[l.seg].n}를 돌릴 펌프가 없습니다`.replace(/(각|뒷부분|앞부분|관)를 /, '$1을 ') : l.how === 'in' ? `${at}${josa(it, '을', '를')} ${v ? '핏줄에서 붙잡을' : '건질'} 카드가 없습니다` : `${at}세포에 들어온 ${josa(it, '이', '가')} 나갈 길이 없습니다`;
  return tx + (more > 1 ? ` (그 밖에 ${more - 1}가지)` : '') + '. 그대로 가려면 시작을 한 번 더 누르세요';
}
function goPicked() {
  const s = G.pickS, key = G.picks.slice().sort().join(), ls = DATA.lacks(s.stream, G.picks); if (!G.picks.length) { $('pkW').textContent = '카드를 골라 주세요'; return feel('deny'); }
  if (ls.length && G.warned !== key) { G.warned = key; $('pkW').innerHTML = chem(lackLine(s, ls[0], ls.length)); snd('thud', { g: .4 }); return feel('deny'); } db.pick[s.id] = db.pick['c' + s.ch] = G.picks.slice(); save(); start(s.id, G.picks);
}
// ---------- 가게 ----------
function shop() {
  ov('shop', `<h2>가게</h2><p class="lead"><img class="coin" src="${IMG.atp}" alt="">ATP <b id="purse">${db.atp}</b> · 판을 깨고 별을 모으면 받습니다. 산 것은 모든 판에서 계속 남습니다</p><ul class="wares">${SHOP.map(w => { const lv = db.shop[w.id] || 0, top = lv >= w.price.length, cost = w.price[lv]; return `<li class="${top ? 'top' : ''}"><img src="${IMG[w.img]}" alt=""><span><b>${esc(w.n)}<i class="pips">${w.price.map((_, i) => `<u class="${i < lv ? 'on' : ''}"></u>`).join('')}</i></b>${chem(w.tx(Math.min(lv + 1, w.price.length)))}</span><button class="btn${!top && db.atp >= cost ? ' can' : ''}" data-act="buy" data-id="${w.id}" data-k="b${w.id}"${top ? ' disabled' : ''}>${top ? '다 샀음' : `<img src="${IMG.atp}" alt="">${cost}`}</button></li>`; }).join('')}</ul><p class="warn" id="pkW" role="status"></p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`, () => { if (!G.S) title(); else if (G.after) G.after(); });
}
function buy(b) {
  const w = SHOP.find(x => x.id === b.dataset.id), lv = db.shop[w.id] || 0, cost = w.price[lv]; if (cost === undefined) return; if (db.atp < cost) { $('pkW').textContent = `ATP가 ${cost - db.atp} 모자랍니다`; snd('clack', { g: .3 }); return feel('deny'); }
  db.atp -= cost; db.shop[w.id] = lv + 1; save(); snd('coin', { g: .3 }); snd('run', { notes: [7, 9, 12], inst: 'pluck', g: .16, at: .08 }); feel('good'); const f = G.ovDone, top = $('ovBody').scrollTop; shop(); G.ovDone = f || G.ovDone; $('ovBody').scrollTop = top; PD.sync(); const e = [...document.querySelectorAll('.wares button')].find(x => x.dataset.id === w.id && !x.disabled); if (e && document.body.classList.contains('keys')) e.focus();
}
const GUIDE = [['up', '세운 것 위에 <b>같은 카드를 한 번 더</b> 놓으면 2단계, 또 놓으면 3단계로 큽니다. 펌프는 기울기를 두 배, 세 배로 내고, 그 구간에서 Na⁺을 함께 들이는 수송체도 빨라집니다.'], ['i:glu', '구간마다 줄이 둘입니다. 물길 쪽이 <b>관강막</b>, 핏줄 쪽이 <b>기저외측막</b>입니다. 관강막의 수송체가 세포 안으로 들이고, 기저외측막의 수송체가 핏줄로 내보냅니다.'], ['glut', '내보낼 길이 없으면 세포에 쌓이고, 가득 차면 관강막도 멈춥니다. 줄 끝까지 흘러간 것은 오줌으로 새어 체액이 줄어듭니다. 구간마다 한 번은 물꼬가 닫혀 막아 줍니다.'], ['pump', '위쪽 카드를 고르고 빈칸에 세웁니다. <b>Na⁺/K⁺ 펌프</b>가 만드는 <b>Na⁺ 기울기</b>가 카드의 값입니다. Na⁺을 함께 들이는 수송체는 그 구간에 펌프가 있어야 돕니다.'], ['nkcc2', '구간이나 막이 틀리면 튕겨 나가고 값의 반을 잃습니다. 그때 나오는 한 줄이 외울 것이고, 맞는 줄이 잠깐 빛납니다.'], ['h:adh', '호르몬은 고른 뒤 구간을 누릅니다. 물결 앞에 몸 상태를 물으면 나올 호르몬을 맞히세요.'], ['drug', '약이 떠내려오면 제 표적을 잠급니다. 미리 표적을 맞히면 방패가 막아 줍니다. 잠긴 것은 세 번 두드리면 풀립니다.'], ['atp', '판을 깨고 별을 모으면 ATP를 받습니다. 가게에서 모든 판에 계속 남는 업그레이드를 삽니다.']];
const how = () => ov('how', `<h2>놀이법</h2><ol class="guide">${[...GUIDE.slice(1, 4), GUIDE[0], ...GUIDE.slice(4)].map(([k, t]) => `<li><img src="${IMG[RIMG[k] || k]}" alt=""><span>${chem(t).replace(/&lt;(\/?b)&gt;/g, '<$1>')}</span></li>`).join('')}</ol><p class="fine padonly">컨트롤러: 방향으로 칸 고르기 · A 세우기 · L R 카드 바꾸기 · ZL ZR 호르몬 · X 물결 부르기 · Y 빠르기 · + 멈춤 · − 도감 · B 뒤로</p><p class="fine nopad">자판: 화살표로 칸 고르기 · Enter 세우기 · 숫자 카드 · Q W E R 호르몬 · Space 물결 부르기 · F 빠르기 · P 멈춤 · Esc 뒤로</p><div class="row end"><button class="big" data-act="close" data-k="close">알겠어요</button></div>`);
// 도감: 구간 × 막에 무엇이 있나. 자주 틀린 것은 붉은 테
function book() {
  const tc = (id, img, nm, k, sub) => `<span class="tc${db.miss[k || id] >= 1 ? ' weak' : ''}"><img src="${img}" alt=""><b>${chem(nm)}</b>${sub ? `<small>${sub}</small>` : ''}</span>`, none = '<span class="none">없음</span>';
  const at = (seg, m) => Object.keys(T).filter(id => fits(id, seg, m)).map(id => tc(id, IMG[id], short(id), id)).join('') || none;
  const rows = ORDER.map(seg => { const hs = Object.keys(HORM).filter(h => HORM[h].hit.includes(seg)), ds = Object.keys(DRUG).filter(d => DRUG[d].seg === seg), wt = SEG[seg].water;
    return `<tr><th>${neph(seg)}<span>${SEG[seg].l.map(esc).join('<br>')}</span></th><td class="mf">${at(seg, 'f')}</td><td class="mb">${at(seg, 'b')}</td><td class="${wt ? '' : 'no'}">${wt || '못 지나간다'}</td><td>${[...hs.map(h => tc(h, IMG['h:' + h], HORM[h].s || HORM[h].n, 'h:' + h)), ...ds.map(d => tc(d, IMG.drug, DRUG[d].n, 'd:' + d))].join('') || none}</td></tr>`; }).join('');
  ov('book', `<h2>구간 도감</h2><div class="scroll"><table><thead><tr><th>구간</th><th class="mf">관강막(물길 쪽)</th><th class="mb">기저외측막(핏줄 쪽)</th><th>물</th><th>호르몬 · 약</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3>호르몬은 언제 나오나</h3><ul class="whens">${Object.keys(HORM).map(h => `<li><img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> · ${chem(HORM[h].when)}<br>${chem(HORM[h].does)}</span></li>`).join('')}<li><img src="${IMG['h:anp']}" alt=""><span><b>ANP</b> · 체액이 넘쳐 심방이 늘어날 때<br>Na⁺ 재흡수와 RAAS를 억제해 Na⁺과 물의 배설을 늘린다</span></li>${Object.keys(DRUG).map(d => `<li class="med"><img src="${IMG.drug}" alt=""><span><b>${esc(DRUG[d].n)}</b> → ${chem(T[DRUG[d].hit].n)}<br>${chem(DRUG[d].tip)}</span></li>`).join('')}</ul>
    <p class="fine">붉은 테는 자주 틀린 것입니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 판 ----------
function start(id, bag) {
  $('ov').hidden = true; G.ovId = ''; G.ovDone = null; G.after = null; if (G.S) leave(); if (G.M) { G.M.free(); G.M = null; }
  const s0 = stageOf(id), s = Object.assign({}, s0, { bag: bag ? DATA.sorted(bag) : s0.belt || choosy(s0) ? s0.need : s0.pool }), seed = Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6), help = Math.min(3, db.fail[id] || 0) * 50; db.seen[id] = 1; save();
  Object.assign(G, { stage: s, S: CORE.game(s, { seed, perk: db.shop, pow: help }), pause: false, slow: 1, card: s.belt ? '' : s.bag[0], uid: 0, aim: '', wrong: [], told: {}, done: {}, leakAt: {}, why: {}, tut: s.id === 11 && !db.tut ? 0 : s.id === 12 && !db.tut2 ? 2 : -1, ended: false, askNow: null, callAfter: false, callKey: '', peekKey: '', shields: [] });
  document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('toast').innerHTML = ''; st.scene.background.set({ medulla: '#7a3440', duct: '#85465a', whole: '#8f4d33' }[toneOf(s)] || '#8e3f3c'); st.tilt = TILT;
  cardBtns(); hormBtns(); $('salt').hidden = !G.S.salting; $('pow').hidden = !!s.belt; $('hold').hidden = true; world(); $('hp').querySelector('img').src = IMG['i:h2o']; $('pow').querySelector('img').src = IMG.pow;
  ST.begin('mulkko', { mode: s.ch ? '판' : '끝없이', name: s.ch ? `${nth(s)} ${s.n}` : s.n, n: s.id });
  toast(chem(s.belt ? RULE.belt.tx : s.lead), 'info', 4600); if (help && !s.belt) toast(`<img src="${IMG.pow}" alt=""><span>다시 도전합니다 · 처음 기울기 <b>+${help}</b></span>`, 'good', 4600); else if (PD.on && s.id > 11) toast('<b>L R</b> 카드 · ' + (s.horm.length ? '<b>ZL ZR</b> 호르몬 · ' : '') + '<b>A</b> 세우기 · <b>X</b> 물결', 'info', 6000); snd('whoosh', { up: 1, g: .3 }); hud(true); layout(); PD.sync();
}
const toneOf = s => s.ch ? CH[s.ch - 1].tone : 'whole';
function leave() { aimOff(); if (G.W) G.W.free(); G.W = G.S = null; $('tags').innerHTML = $('tiles').innerHTML = $('says').innerHTML = $('aims').innerHTML = $('peeks').innerHTML = $('horms').innerHTML = $('cards').innerHTML = ''; $('cards').className = ''; $('call').hidden = true; $('tut').hidden = true; }
// 판이 놓일 자리(카드 줄 아래) · 거기에 맞는 가로 배
function room() {
  const u = JU.unit(), tall = st.h > st.w * 1.05, low = st.h < 470; if (!G.S) return { u, tall, n: 3, top: 0, t: (tall ? 60 : 24) * u, b: (tall ? 60 : 24) * u, l: 0, r: 0 };
  const top = $('bar').getBoundingClientRect().bottom || 138 * u, tw = Math.max(0, ...[...$('tags').children].map(e => e.offsetLeft + e.offsetWidth)) || (low ? 118 : 168) * u;
  return { u, tall, low, n: G.S.blocks.length, top, t: top + (low ? 8 : 12) * u, b: (tall ? 104 : 8) * u, l: tall ? 40 : (low ? 122 : 176) * u, r: tall ? 4 : (low ? 72 : 92) * u, tw };      // 왼쪽은 구간 이름과 막 이름, 오른쪽은 물결 단추의 자리
}
// 판이 가로 · 세로 어느 쪽에도 남지 않게 하는 모양: 세로에 걸려 있는 동안은 가로로 늘려도 작아지지 않으니, 작아지기 바로 앞까지 늘린다. 세운 화면은 거꾸로 구간 사이를 벌린다(그 틈에 구간 이름이 놓인다)
function shape() {
  const r = room(), far = (xs, gap) => st.fit(WORLD.boxOf(xs, r.n, gap), r).dist, round = v => Math.round(v * 10) / 10; let xs = .7, gap = WORLD.GAP; const d0 = far(xs, gap); for (let x = .8; x < 2.65; x += .1) { if (far(x, gap) > d0 * 1.02) break; xs = round(x); }
  if (r.tall) { const d1 = far(xs, gap); for (let g = .5; g < 1.25; g += .1) { if (g > .75 && far(xs, g) > d1 * 1.01) break; gap = round(g); } } return { xs, gap };
}
const laneName = L => `${SEG[L.seg].n} ${MEM[L.side].n}`;
function world() {
  if (G.W) G.W.free(); const W = G.W = WORLD.build(st, G.S, { ...shape(), tone: toneOf(G.stage) }), S = G.S, blind = G.stage.blind; st.shade(W.box.x0, W.box.x1, W.box.z0, W.box.z1);
  $('tags').dataset.n = S.blocks.length; $('tags').innerHTML = W.tags.map(t => `<div class="tag${blind ? ' q' : ''}" data-seg="${t.seg}">${neph(t.seg)}<span>${blind ? '?' : SEG[t.seg].l.map(x => esc(x).replace(/\([αβ]\)/, '<i class="gk">$&</i>')).join('<br> ')}</span></div><span class="mem mb">${blind ? '<b>?</b>' : '<b>기저</b><b>외측막</b>'}</span><span class="mem mf"><b>${blind ? '?' : '관강막'}</b></span>`).join('');
  $('tiles').innerHTML = W.tiles.map((t, i) => `<button class="tl" data-act="tile" data-i="${i}" data-k="t${t.li}_${t.col}" aria-label="${esc(`${laneName(S.lanes[t.li])} ${t.col + 1}번째 칸`)}"></button>`).join('');
  $('aims').innerHTML = S.blocks.map(B => `<button class="aim" data-act="aim" data-bi="${B.i}" data-k="a${B.i}" aria-label="${esc(SEG[B.seg].n)}"></button>`).join('');
  $('says').innerHTML = S.blocks.map(B => `<span class="say" data-bi="${B.i}" hidden></span>`).join(''); G.peekKey = ''; $('peeks').innerHTML = '';
}
const px = (x, y, z) => st.px(x, y, z);
function layout() {
  let R = room(); const { u, tall } = R; document.body.classList.toggle('tall', tall);
  if (G.S) {
    const f = shape(); if (Math.abs(f.xs - G.W.xs) > .15 || Math.abs(f.gap - G.W.gap) > .15) { world(); PD.sync(); R = room(); }      // 창의 비가 크게 바뀌면 판을 다시 깐다
    const W = G.W; $('toast').style.top = R.top + 3 * u + 'px';      // 카드 줄 바로 아래 한 줄은 알림 자리
    st.look(st.fit(W.box, R));
    W.tiles.forEach((t, i) => { const [z0, z1] = W.span(t.li), zm = (z0 + z1) / 2, a = { x: px(t.x - W.half.x, .2, zm).x, y: px(t.x, .1, z0).y }, b = { x: px(t.x + W.half.x, .2, zm).x, y: px(t.x, .1, z1).y }, e = $('tiles').children[i]; t.px = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; e.style.cssText = `left:${t.px.x}px;top:${t.px.y}px;width:${Math.max(20, b.x - a.x)}px;height:${Math.max(24, b.y - a.y)}px`; });
    W.tags.forEach((t, i) => { const [e, mb, mf] = [0, 1, 2].map(j => $('tags').children[i * 3 + j]), at = (x, z) => px(x, .2, z), pb = at(t.x, t.zb), pf = at(t.x, t.zf), p = at(t.x, t.z); [[mb, pb], [mf, pf]].forEach(([m, q]) => { m.style.left = (tall ? 2 : q.x - m.offsetWidth - 3 * u) + 'px'; m.style.top = q.y + 'px'; }); e.style.left = (tall ? 2 : Math.max(2, p.x - mb.offsetWidth - e.offsetWidth - 8 * u)) + 'px'; e.style.top = (tall ? at(t.x, t.z0).y : p.y) + 'px'; });
    G.S.blocks.forEach((B, i) => { const r = W.aim(i), a = px(r.x0, .2, r.z0), b = px(r.x1, .2, r.z1), e = $('aims').children[i], q = $('says').children[i], sa = W.sayAt(i), m = px(sa.x, .4, sa.z); e.style.cssText = `left:${a.x}px;top:${a.y}px;width:${b.x - a.x}px;height:${b.y - a.y}px`; q.style.left = m.x + 'px'; q.style.top = m.y + 'px'; });
    const ps = [...$('peeks').children].map(e => { const q = W.edge(+e.dataset.bi, e.dataset.at), m = px(q.x, .2, q.z); return { e, x: m.x, y: m.y, h: e.offsetHeight }; }).sort((a, b) => a.y - b.y);
    for (let k = 0; k < 5; k++) ps.forEach((b, i) => { const a = ps[i - 1], d = a ? (a.h + b.h) / 2 + 2 * u - (b.y - a.y) : 0; if (d > 0) { a.y -= d / 2; b.y += d / 2; } });      // 구간 사이의 좁은 틈에서 위 물길과 아래 핏줄의 알림이 겹치면 반씩 비켜 놓는다
    ps.forEach(p => { p.e.style.left = p.x + 'px'; p.e.style.top = p.y + 'px'; });
  } else if (G.M) st.look(st.fit(G.M.box, R));
}

// ---------- 카드 ----------
const cdBtn = (id, key, i, more = '') => `<button class="cd" data-act="card" data-id="${id}" data-k="${key}" ${more}aria-label="${esc(`${T[id].n}${G.S.belt ? '' : ` · 값 ${T[id].cost}`}`)}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b><u>${G.S.belt ? '&nbsp;' : `<img src="${IMG.pow}" alt="">${T[id].cost}`}</u><i class="cool"></i>${KEYS[i] ? `<kbd class="keyonly">${KEYS[i]}</kbd>` : ''}</button>`;
function cardBtns() {
  const B = G.S.belt; $('cards').className = B ? 'belt' : G.stage.bag.length > 11 ? 'many' : ''; $('cards').innerHTML = (B ? B.map((c, i) => cdBtn(c.id, 'c' + c.uid, i, `data-u="${c.uid}" `)) : G.stage.bag.map((id, i) => cdBtn(id, 'c' + id, i))).join('') + `<button class="cd dig" data-act="card" data-id="dig" data-k="cdig" aria-label="삽: 세운 것을 치운다"><img src="${IMG.spade}" alt=""><b>치우기</b><u>&nbsp;</u></button>`;
  if (B && G.card && G.card !== 'dig' && !B.some(c => c.uid === G.uid)) { const c = (PD.on || document.body.classList.contains('keys')) && B[0]; G.card = c ? c.id : ''; G.uid = c ? c.uid : 0; }      // 띠에서 쓴 카드는 사라진다. 컨트롤러 · 자판이면 다음 카드를 바로 든다
  mark();
}
const mark = () => document.querySelectorAll('.cd').forEach(b => b.classList.toggle('on', b.dataset.id === G.card && (!b.dataset.u || +b.dataset.u === G.uid)));
function pickCard(id, quiet, uid) { if (!G.S) return; aimOff(); if (G.S.belt && id && id !== 'dig') { const c = G.S.belt.find(x => uid ? x.uid === uid : x.id === id); if (!c) return; G.uid = c.uid; } G.card = id; mark(); if (!quiet) { snd('tick', { g: .12, f: JU.note(9) }); feel('tick'); } }
const cardStep = d => { if (!G.S || !$('ov').hidden) return; const B = G.S.belt, ls = [...(B ? B.map(c => c.uid) : G.stage.bag), 'dig'], i = ls.indexOf(B && G.card !== 'dig' ? G.uid : G.card), to = ls[i < 0 ? (d > 0 ? 0 : ls.length - 1) : (i + d + ls.length) % ls.length]; if (B && to !== 'dig') pickCard(B.find(c => c.uid === to).id, false, to); else pickCard(to); };
const deny = (text, el) => { snd('clack', { g: .3 }); feel('deny'); if (text) toast(text, 'bad', 1500); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } };
// 칸을 눌렀다: 호르몬을 고른 중이면 그 줄에 쓰고, 잠긴 것은 두드리고, 빈칸이면 고른 카드를 세운다
function tile(i) {
  const S = G.S; if (!S || G.ended) return; const t = G.W.tiles[i], L = S.lanes[t.li], w = L.tiles[t.col]; if (G.aim) return cast(t.bi);
  if (w) { if (w.lock > 0) return void S.pry(t.li, t.col); if (G.card === 'dig') return void S.dig(t.li, t.col); if (w.id !== G.card) return deny(G.card ? '자리가 찼습니다. 같은 카드를 놓으면 크고, 삽으로는 치웁니다' : `${T[w.id].n} ${w.lv}단계`); }
  if (G.card === 'dig') return deny(); if (!G.card) return deny('위에서 카드를 먼저 고르세요'); const id = G.card, r = S.place(t.li, t.col, id, S.belt ? G.uid : 0), name = [`mk:${id}`, `${T[id].n} → ${T[id].where}`], q = laneName(L);
  if (r === 'poor') return deny(`Na⁺ 기울기가 모자랍니다${w ? ` · 키우는 값 ${S.cost(id, w.lv)}` : ''}`, $('pow')); if (r === 'cool') return deny('이 카드는 아직 쉬는 중입니다'); if (r === 'top') return deny('이미 3단계까지 컸습니다'); if (S.belt) cardBtns(); if (r === 'grow') return;
  if (r === 'ok') { if (!G.done[id + L.i]) { G.done[id + L.i] = 1; ST.ask({ right: [name], hint: G.tut >= 0, q, a: T[id].n }); fit(id); } }
  else if (r === 'bounce') { ST.ask({ wrong: [name], shown: [name], q, a: T[id].n }); err(id); G.wrong.push({ id }); glow(id); }
}
// 틀린 뒤: 그 수송체가 설 줄을 잠깐 빛낸다
function glow(id) { const on = G.S.lanes.filter(L => fits(id, L.seg, L.side)).map(L => L.i); [...$('tiles').children].forEach((b, i) => { b.classList.toggle('here', on.includes(Math.floor(i / COLS))); }); clearTimeout(G.glowT); G.glowT = setTimeout(() => document.querySelectorAll('.tl.here').forEach(b => b.classList.remove('here')), JU.fast ? 400 : 2600); }

// ---------- 호르몬 ----------
function hormBtns() { $('horms').innerHTML = Object.keys(G.S.horm).map((h, i) => `<button class="hb" data-act="horm" data-h="${h}" data-k="h${h}" style="--c:${HORM[h].c}" aria-label="${esc(HORM[h].n)}"><img src="${IMG['h:' + h]}" alt=""><i class="cool"></i><b>${esc(HORM[h].s || HORM[h].n)}</b><kbd class="keyonly">${'QWER'[i]}</kbd></button>`).join(''); }
function aim(h) {
  if (!G.S || G.ended || !G.S.horm[h]) return; if (G.S.horm[h].cool > 0) return deny('이 호르몬은 아직 쉬는 중입니다'); if (G.aim === h) return aimOff(); aimOff(); G.aim = h; $('aims').hidden = false; $('scrGame').classList.add('aiming');
  document.querySelectorAll('.hb').forEach(b => b.classList.toggle('on', b.dataset.h === h)); toast(`<img src="${IMG['h:' + h]}" alt=""><span><b>${esc(HORM[h].n)}</b> · 듣는 구간을 고르세요</span>`, 'info', 60000); snd('pluck', { f: JU.note(7), g: .2 }); PD.sync();
}
function aimOff() { if (!G.aim) return; G.aim = ''; $('aims').hidden = true; $('scrGame').classList.remove('aiming'); document.querySelectorAll('.hb.on').forEach(b => b.classList.remove('on')); $('toast').innerHTML = ''; PD.sync(); }
function cast(bi) {
  const h = G.aim, S = G.S, B = S.blocks[bi], name = [`mk:h:${h}`, `${HORM[h].n} → ${HORM[h].hit.map(q => SEG[q].n).join(' · ')}`]; aimOff(); const hit = S.cast(h, bi); if (hit === null) return;
  if (hit) { ST.ask({ right: [name], q: `${HORM[h].n} · 듣는 구간`, a: SEG[B.seg].n }); fit('h:' + h); } else { ST.ask({ wrong: [name], shown: [name], q: `${HORM[h].n} · 듣는 구간`, a: SEG[B.seg].n }); err('h:' + h); G.wrong.push({ horm: h }); }
}
const hormStep = d => { if (!G.S || !$('ov').hidden || G.pause) return; const ls = Object.keys(G.S.horm).filter(h => G.S.horm[h].cool <= 0); if (!ls.length) return deny(Object.keys(G.S.horm).length ? '쓸 수 있는 호르몬이 없습니다' : ''); const i = ls.indexOf(G.aim), to = ls[i < 0 ? (d > 0 ? 0 : ls.length - 1) : i + d]; if (to) aim(to); else aimOff(); };

// ---------- 물결 앞의 물음: 몸 상태 → 호르몬 · 약 → 표적 ----------
const optName = o => o.startsWith('h:') ? (HORM[o.slice(2)] || { n: 'ANP' }).n : o, shuf = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const due = () => { const S = G.S; return S && !G.ended && !G.pause && $('ov').hidden && !G.aim && !S.gift && S.canCall() && S.next > 0 && S.next < (S.wave ? G.stage.wait - .6 : CORE.K.open - 1.5) && (S.nextAsk() || S.needGuard()); };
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
  const S = G.S, ds = S.nextDrugs(), d = ds[G.shields.length]; if (!d || !S.needGuard() || G.ended) return false; const hit = DRUG[d].hit, R = CORE.rng(S.wave * 7 + G.stage.id * 13 + 3 + G.shields.length), all = ['sglt2', 'nhe3', 'aqp1', 'nkcc2', 'romk', 'ncc', 'enac', 'aqp2'].filter(x => x !== hit);
  const mine = shuf(all.filter(x => G.stage.bag.includes(x)), R), rest = shuf(all.filter(x => !G.stage.bag.includes(x)), R), opts = shuf([hit, ...[...mine, ...rest].slice(0, 3)], R);
  ov('guard', `<div class="drug"><img src="${IMG.drug}" alt=""><div><p class="over">다음 물결에 약이 떠내려옵니다${ds.length > 1 ? ` · ${G.shields.length + 1} / ${ds.length}` : ''}</p><h2>${esc(DRUG[d].n)}${DRUG[d].sub ? `<small>${esc(DRUG[d].sub)}</small>` : ''}</h2></div></div><p class="lead">어느 수송체를 잠글까요? 맞히면 그 수송체에 방패가 씌워집니다.</p><div class="opts">${opts.map(id => `<button class="opt" data-act="guard" data-id="${id}" data-d="${d}" data-k="g${id}"><img src="${IMG[id]}" alt=""><b>${chem(short(id))}</b></button>`).join('')}</div>`);
  snd('gong', { f: 110, g: .3, dur: 1.4 }); return true;
}
function guard(id, d) {
  const S = G.S, ok = DRUG[d].hit === id, name = [`mk:d:${d}`, `${DRUG[d].n} → ${T[DRUG[d].hit].n}`]; ST.ask(ok ? { right: [name], q: `${DRUG[d].n}의 표적`, a: T[id].n } : { wrong: [name], shown: [name], q: `${DRUG[d].n}의 표적`, a: T[id].n });
  G.shields.push(ok ? id : ''); if (G.shields.length >= S.nextDrugs().length) { S.setGuard(G.shields.filter(Boolean)); G.shields = []; }
  const next = () => { if (S.needGuard()) { askGuard(); return; } if (G.callAfter) { G.callAfter = false; callWave(); } };
  if (ok) { fit('d:' + d); snd('bell', { g: .16 }); feel('guard'); ovClose(); toast(`<img src="${IMG.shield}" alt=""><span><b>${chem(short(id))}</b>에 방패를 씌웁니다</span>`, 'good', 2600); return next(); }
  err('d:' + d); G.wrong.push({ drug: d }); snd('thud', { g: .6 }); feel('wrong');
  ov('why', `<div class="ask"><img src="${IMG[DRUG[d].hit]}" alt=""><div><p class="over no">아닙니다</p><h2>${esc(DRUG[d].n)} → ${chem(T[DRUG[d].hit].n)}</h2></div></div><p class="lead">${chem(DRUG[d].tip)}. 이번에는 방패가 없습니다. 잠기면 세 번 두드려 푸세요.</p><div class="row end"><button class="big" data-act="close" data-k="close">확인</button></div>`, next);
}

// 끝없이 버티기: 다섯 물결마다 셋 가운데 하나
function gift() {
  const S = G.S, R = CORE.rng(S.wave * 17 + 3), can = Object.keys(GIFT).filter(k => k !== 'horm' || Object.keys(S.horm).length), ls = shuf(can, R).slice(0, 3); ov('gift', `<p class="over">${S.wave}물결을 버텼습니다</p><h2>도움을 하나 고르세요</h2><div class="opts">${ls.map(k => `<button class="opt gift" data-act="gift" data-id="${k}" data-k="f${k}"><img src="${IMG[GIFT[k].img]}" alt=""><b>${esc(GIFT[k].n)}</b><small>${chem(GIFT[k].tx)}</small></button>`).join('')}</div>`); snd('run', { notes: [5, 7, 9, 12], g: .14, gap: .07 }); feel('good');
}
// ---------- 물결 ----------
function callWave() { const S = G.S; if (!S || !S.canCall() || G.ended || G.pause) return; if (S.nextAsk() || S.needGuard()) { G.callAfter = true; if (prompt()) return; } if (S.call()) { JU.unlock(); if (G.tut === 0) { G.tut = -1; db.tut = true; save(); } } }
function callBtn() {
  const S = G.S, el = $('call'), show = S.canCall() && !G.ended; peeks(show); if (!show) { if (!el.hidden) { el.hidden = true; G.callKey = ''; PD.sync(); } return; }
  const key = String(S.wave); if (G.callKey !== key) { G.callKey = key; el.innerHTML = `<button class="go" data-act="call" data-k="call" aria-label="물결 ${S.wave + 1} 부르기"><i class="ringer"></i><b>물결 ${S.wave + 1}</b><span></span><kbd class="padonly">X</kbd></button>`; el.hidden = false; PD.sync(); }
  const s = el.querySelector('.go span'), left = S.next > 0 ? Math.ceil(S.next) : 0, tx = left ? `${left}초` : '시작', full = S.wave ? G.stage.wait : CORE.K.open; if (s.textContent !== tx) s.textContent = tx; el.querySelector('.ringer').style.setProperty('--p', S.next > 0 ? 1 - S.next / full : 0); el.classList.toggle('first', !S.wave);
}
// 물결 앞: 줄마다 들어오는 쪽 끝에 무엇이 몇 개 올지 붙인다
function peeks(show) {
  const S = G.S, key = show ? 'w' + S.wave : ''; if (G.peekKey === key) return; G.peekKey = key; const box = {}; if (show) { S.peek().forEach(p => { const k = p.bi + (p.v ? 'v' : 'l'); (box[k] = box[k] || []).push(`<span class="pk"><img src="${IMG['i:' + p.k]}" alt="${esc(ITEM[p.k].n)}"><b>${p.n}</b></span>`); }); S.nextDrugs().forEach(d => { const bi = S.blocks.find(B => B.seg === DRUG[d].seg).i; (box[bi + 'l'] = box[bi + 'l'] || []).unshift(`<span class="pk med"><img src="${IMG.drug}" alt=""><b>${esc(DRUG[d].n)}</b></span>`); }); }
  $('peeks').innerHTML = Object.entries(box).map(([k, v]) => `<span class="peek" data-bi="${k.slice(0, -1)}" data-at="${k.slice(-1)}">${v.join('')}</span>`).join(''); if (show) layout();
}

// ---------- 머리줄 · 카드 줄 ----------
const HU = {};
const put = (k, v, f) => { if (HU[k] !== v) { HU[k] = v; f(v); } };
// 줄이 멈춘 까닭. 무엇을 세우라고는 하지 않는다
const WHY = { pump: ['pump', '펌프가 없어 멈춤'], pull: ['i:h2o', '건진 용질이 없어 물이 안 따라옴'], salt: ['i:na', '속질이 싱거워 물이 안 끌려 나옴'], adh: ['h:adh', 'ADH가 없어 닫혀 있음'], pth: ['h:pth', 'PTH가 없어 Ca²⁺을 못 붙잡음'], nkcc2: ['nkcc2', 'NKCC2가 돌아야 밀려 나옴'], enac: ['enac', 'ENaC가 돌아야 분비됨'] };
const whyOf = (k, B) => {      // 세포가 가득 찼으면: 내보내는 것이 없나, 있는데 모자라나
  if (!k.startsWith('full:')) return WHY[k]; const i = k.slice(5), outs = ['b', 'f'].flatMap(m => Object.keys(T).filter(id => fits(id, B.seg, m)).flatMap(id => CORE.legsOf(id, B.seg, m).filter(l => l.from === 'c' && l.k === i).map(l => ({ id, m, to: l.to }))));
  return ['i:' + i, `세포에 ${josa(ITEM[i].n, '이', '가')} 가득 · ${outs.some(o => G.S.laneOf(B.seg, o.m).tiles.some(w => w && w.id === o.id)) ? '내보내는 것이 모자람' : `${outs[0] && outs[0].to === 'l' ? '물길로' : '핏줄로'} 내보낼 길이 없음`}`];
};
function hud(force) {
  const S = G.S; if (!S) return; if (force) for (const k in HU) delete HU[k];
  put('hp', Math.ceil(S.hp), v => { const e = $('hp'); e.querySelector('b').style.width = v + '%'; e.querySelector('span').textContent = v; e.classList.toggle('low', v < 40); e.setAttribute('aria-valuenow', v); });
  put('pow', Math.floor(S.pow), v => { $('pow').querySelector('span').textContent = v; }); put('wave', S.wave, v => { const n = G.stage.w, all = G.stage.waves; $('wave').innerHTML = `물결 <b>${v}</b>${G.stage.more ? '' : `<i>/ ${n}</i><u class="flags" aria-hidden="true">${all.map((w, i) => `<s class="${i < v ? 'on' : ''}${w.big ? ' flag' : ''}"></s>`).join('')}</u>`}`; });
  if (S.salting) put('salt', Math.round(S.salt * 40), v => { const e = $('salt'); e.querySelector('b').style.width = v / .4 + '%'; e.lastElementChild.textContent = 300 + Math.round(v / 40 * 18) * 50; });
  if (!S.belt) for (const b of $('cards').children) { const id = b.dataset.id; if (id === 'dig') continue; const c = S.cards[id], p = Math.ceil(c.cool / c.full * 20) / 20, poor = S.pow < T[id].cost; if (b._p !== p) { b._p = p; b.style.setProperty('--p', p); } if (b._q !== poor) { b._q = poor; b.classList.toggle('poor', poor); } }
  for (const b of $('horms').children) { const h = S.horm[b.dataset.h], p = Math.ceil(h.cool / h.full * 30) / 30; if (b._p !== p) { b._p = p; b.style.setProperty('--p', p); b.classList.toggle('ready', !h.cool); } }
  // 잠긴 칸: 두드릴 번 · 든 카드로 키울 수 있는 칸: 키우는 값
  S.lanes.forEach(L => L.tiles.forEach((w, c) => { const b = $('tiles').children[L.i * COLS + c], up = w && w.id === G.card && w.lv < CORE.K.top && !G.ended, cost = up ? S.cost(w.id, w.lv) : 0, k = w && w.lock > 0 ? w.pry : up ? `u${cost}${S.pow >= cost ? 'y' : ''}` : 0; if ((b._k || 0) !== k) { b._k = k; b.innerHTML = !k ? '' : up && !(w.lock > 0) ? `<em class="up${S.pow >= cost ? ' can' : ''}">▲${cost || ''}</em>` : `<em>두드리기 ${k}</em>`; } }));
  S.blocks.forEach(B => { const e = $('says').children[B.i], now = performance.now(), y = G.why[B.i] || (G.why[B.i] = { k: '', t: 0, on: '' }); if (B.why !== y.k) { y.k = B.why; y.t = now; } const want = y.k && (JU.fast || now - y.t > 350) ? y.k : !y.k && now - y.t < 1300 ? y.on : y.k ? y.on : ''; if (want !== y.on) { y.on = want; e.hidden = !want; if (want) { const [im, tx] = whyOf(want, B); e.innerHTML = `<img src="${IMG[im]}" alt="">${chem(tx)}`; } } });
  callBtn(); tutorial();
}
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html.startsWith('<img') ? html : `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2200); }
function banner(text) { document.querySelectorAll('.banner').forEach(b => b.remove()); const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : 1500); }

// ---------- 규칙이 알려 준 일 → 소리 · 글 ----------
const NOTE = { na: 5, glu: 9, hco3: 8, h2o: 7, cl: 6, ca: 4, k: 3, h: 10, pah: 2 };
// 다음 구간으로 넘어갈 때 한 번씩 알려 준다
const PASS = { glu: { p1: '앞부분에서 못 건진 포도당은 뒷부분으로 넘어갑니다' }, hco3: { p1: '앞부분에서 못 건진 HCO₃⁻은 뒷부분으로 넘어갑니다' }, h2o: { p1: '앞부분에서 못 건진 물은 뒷부분으로 넘어갑니다', p2: '근위세뇨관에서 못 건진 물은 하행각으로 넘어갑니다', dl: '하행각을 지난 물은 굵은 상행각과 초기 원위세뇨관에서는 못 나가고 집합관까지 갑니다' }, na: { tal: '굵은 상행각에서 못 건진 Na⁺은 초기 원위세뇨관으로 넘어갑니다', dct: '초기 원위세뇨관에서 못 건진 Na⁺은 집합관으로 넘어갑니다' }, ca: { tal: '굵은 상행각에서 못 건진 Ca²⁺은 초기 원위세뇨관으로 넘어갑니다' } };
function on(e) {
  G.W.on(e); const now = performance.now(), S = G.S;
  if (e.t === 'place') { snd('stamp', { g: .55 }); snd('pluck', { f: JU.note(7), g: .16, at: .05 }); feel('plant'); }
  else if (e.t === 'grow') { snd('stamp', { g: .4 }); snd('run', { notes: e.lv > 2 ? [7, 9, 12, 14, 17] : [7, 9, 12], inst: 'pluck', g: .16, gap: .06 }); feel('good'); if (!e.gift && !G.told['g' + (e.id === 'pump') + e.lv]) { G.told['g' + (e.id === 'pump') + e.lv] = 1; toast(`<img src="${IMG[e.id]}" alt=""><span><b>${e.lv}단계</b> · ${e.id === 'pump' ? `${S.belt ? '' : `기울기 ${e.lv === 2 ? '두' : '세'} 배, `}이 구간에서 Na⁺을 함께 들이는 수송체도 빨라집니다` : `${e.lv === 2 ? '두' : '세'} 배 빨리 나릅니다`}</span>`, 'good', 3200); } }
  else if (e.t === 'deal') { cardBtns(); snd('paper', { g: .16 }); }
  else if (e.t === 'gift') gift();
  else if (e.t === 'ship') { banner('큰 배'); snd('gong', { f: 74, g: .45, dur: 2 }); feel('gong'); toast(`<img src="${IMG.ship}" alt=""><span><b>${chem(ITEM[e.k].n)}</b> 열둘을 실었습니다. 지나가는 동안 다 내리세요</span>`, 'bad', 4600); }
  else if (e.t === 'rise') { if (now - (G.riseT || 0) > 400) { G.riseT = now; snd('pop', { f: 300, g: .16 }); } }
  else if (e.t === 'bounce') { snd('thud', { g: .6 }); feel('wrong'); toast(`<img src="${IMG[e.id]}" alt=""><span>${chem(e.why)}. <b>${S.belt ? '카드를 잃었습니다' : `기울기 −${e.fee}`}</b></span>`, 'bad', 4600); const p = $('pow'); p.classList.remove('no'); void p.offsetWidth; p.classList.add('no'); }
  else if (e.t === 'dig') { snd('paper', { g: .3 }); feel('press'); }
  else if (e.t === 'carry') { if (e.to !== 'c' && now - (G.grabAt || 0) > 90) { G.grabAt = now; snd('tick', { f: JU.note(NOTE[e.k] || 5), g: .07, dur: .09 }); } }
  else if (e.t === 'make') { if (now - (G.coinAt || 0) > 140) { G.coinAt = now; snd('coin', { g: .1 }); } }
  else if (e.t === 'pass') { const say = PASS[e.k] && PASS[e.k][S.blocks[e.from].seg]; if (say && !G.stage.blind && !G.told[e.k + e.from]) { G.told[e.k + e.from] = 1; toast(`<img src="${IMG['i:' + e.k]}" alt=""><span>${chem(say)}</span>`, 'info', 4200); } }
  else if (e.t === 'gate') { snd('clack', { g: .5, f: 420 }); snd('whoosh', { up: 1, g: .3, at: .08 }); feel('guard'); toast(`<img src="${IMG.gate}" alt=""><span><b>물꼬가 닫혔습니다</b> · ${e.left ? `이 구간에 ${e.left}개 남았습니다` : `${G.stage.blind ? '이 구간' : esc(SEG[S.blocks[e.bi].seg].n)}은 이제 새면 체액이 줄어듭니다`}</span>`, 'info', 4200); }
  else if (e.t === 'leak') {
    if (now - (G.leakT || 0) > 160) { G.leakT = now; snd('drum', { f: 74, g: .4, dur: .22 }); feel('leak'); JU.flash('#ff3a2a', { a: .16 }); } const el = $('hp'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
    if (!G.leakAt[e.k] || now - G.leakAt[e.k] > 9000) { G.leakAt[e.k] = now; toast(`<img src="${IMG['i:' + e.k]}" alt=""><span><b>${chem(ITEM[e.k].n)}</b> 놓침 · ${e.v ? '핏줄에 그대로 남았습니다' : '오줌으로 샜습니다'}</span>`, 'bad', 2000); }
  }
  else if (e.t === 'wave') { banner(e.say || (e.last ? '마지막 물결' : e.big ? '큰 물결' : `물결 ${e.i}`)); snd('drum', { f: 88, g: .7 }); snd('drum', { f: 118, g: .5, at: .16 }); snd('whoosh', { g: .3, at: .1, dur: .5 }); feel('flood'); }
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
  if (G.ended) return; G.ended = true; aimOff(); const S = G.S, s = G.stage, id = s.id, far = !s.ch, old = db.stars[id] || 0, best = far && S.wave > db.best; ST.end(win ? 'clear' : 'loss', { points: far ? S.wave : Math.round(S.hp) });
  // ATP: 처음 깨면 40, 다시 깨면 15, 새로 얻은 별마다 15. 져도 버틴 물결만큼 조금 받는다. 잇달아 지면 다음에 처음 기울기를 더 준다
  const pay = far ? S.wave * 5 : win ? (old ? 15 : 40) + Math.max(0, stars - old) * 15 : S.wave * 2; db.atp += pay; if (far) db.best = Math.max(db.best, S.wave); else if (win) { db.stars[id] = Math.max(old, stars); delete db.fail[id]; } else db.fail[id] = (db.fail[id] || 0) + 1; save();
  snd(win || best ? 'run' : 'drum', win || best ? { notes: [5, 7, 9, 10, 12, 14], g: .16, gap: .09 } : { f: 62, g: .8, dur: .9 }); feel(win || best ? 'gong' : 'lose');
  const seen = {}, ws = G.wrong.filter(w => { const k = w.ask ? w.ask.key : w.horm ? 'h' + w.horm : w.drug ? 'd' + w.drug : w.id; if (seen[k]) return false; seen[k] = 1; return true; }), sv = Object.entries(S.saved).sort((a, b) => b[1] - a[1]), lost = Object.entries(S.lost), next = nextOf(stageOf(id)), news = win && !old && next && next.ch === s.ch ? [...next.learn.map(c => [IMG[c], T[c].n, T[c].where]), ...next.newHorm.map(h => [IMG['h:' + h], HORM[h].n, HORM[h].hit.map(q => SEG[q].n).join(' · ')])] : [];
  const show = () => ov('end', `<h2>${far ? `${S.wave}물결까지 버텼습니다` : win ? '물꼬를 지켰습니다' : '체액이 바닥났습니다'}</h2>${win ? `<div class="stars" aria-label="별 ${stars}개">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}" style="--d:${i * .22}s"></i>`).join('')}</div>` : ''}<p class="lead">${[far ? (best ? '새 기록입니다' : `최고 ${db.best}물결`) : win ? `남은 체액 ${Math.ceil(S.hp)}` : `${S.wave}번째 물결까지 버텼습니다`, S.tried ? `자리 맞힘 ${S.right} · 틀림 ${S.tried - S.right}` : '', S.grown ? `키움 ${S.grown}` : '', lost.length ? `샌 것 ${lost.map(([k, n]) => `${ITEM[k].n} ${n}`).join(' · ')}` : ''].filter(Boolean).map(chem).join(' · ')}</p>
    <p class="gain"><img src="${IMG.atp}" alt="">ATP <b>+${pay}</b><small>모두 ${db.atp}</small></p>${news.length ? `<h3>다음 판에서 받는 것</h3><ul class="news">${news.map(([im, n, w]) => `<li><img src="${im}" alt=""><span><b>${chem(n)}</b>${esc(w)}</span></li>`).join('')}</ul>` : `<ul class="saved">${sv.map(([k, n]) => `<li><img src="${IMG['i:' + k]}" alt="${esc(ITEM[k].n)}"><b>${n}</b></li>`).join('')}</ul>`}${ws.length ? `<h3>다시 볼 것</h3><ul class="wrongs">${ws.map(wrongLine).join('')}</ul>` : win ? '<p class="fine">한 번도 틀리지 않았습니다.</p>' : ''}
    <div class="row end">${win && next ? `<button class="big" data-act="stage" data-id="${next.id}" data-k="nextst">다음 판</button><button class="btn" data-act="again" data-id="${id}" data-k="again">다시</button>` : `<button class="big" data-act="again" data-id="${id}" data-k="again">다시</button>`}<button class="btn" data-act="shop" data-k="shop">가게</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
  setTimeout(() => { if (!G.S || G.S !== S) return; G.after = show; show(); if (win) for (let i = 1; i <= stars; i++) snd('chime', { f: JU.note(6 + i * 2), g: .2, at: i * .22 }); }, JU.fast ? 0 : 1300);
}

// ---------- 첫 판 연습: 손가락이 다음에 누를 곳을 짚는다 ----------
const LESSON = [['pump', 0, 7, '먼저 펌프 카드를 고르세요', '펌프는 핏줄 쪽 기저외측막 줄에'], ['sglt2', 1, 0, '이제 SGLT2 카드', 'SGLT2는 물길 쪽 관강막 줄에. 포도당을 들입니다'], ['glut', 0, 4, '이제 GLUT 카드', 'GLUT는 기저외측막 줄에. 포도당을 핏줄로 내보냅니다'], ['pump', 2, 7, '뒷부분에도 펌프부터', '구간마다 펌프가 있어야 돕니다'], ['sglt1', 3, 0, '뒷부분은 SGLT1', 'SGLT1은 뒷부분의 관강막 줄에'], ['glut', 2, 4, 'GLUT는 뒷부분에도', '기저외측막 줄에 세우세요']];
function tutorial() {
  const el = $('tut'); if (G.tut < 0 || !$('ov').hidden || G.ended || G.pause) { if (!el.hidden) el.hidden = true; return; }
  const S = G.S, todo = G.tut === 2 ? null : LESSON.find(([id, li]) => !S.lanes[li].tiles.some(w => w && w.id === id)); let key, text, pad = '';      // pad: 컨트롤러를 이었을 때만 보이는 단추 이름
  if (G.tut === 2) {      // 둘째 판: 펌프 키우기
    let at = -1; S.lanes.forEach(L => L.tiles.forEach((w, c) => { if (!w || w.id !== 'pump') return; if (w.lv > 1) at = -2; else if (at === -1) at = L.i * COLS + c; })); if (at === -2) { G.tut = -1; db.tut2 = true; save(); el.hidden = true; return; }
    if (at < 0 || !S.wave || S.pow < S.cost('pump', 1)) { el.hidden = true; return; } if (G.card !== 'pump') { key = 'cpump'; text = '펌프를 키워 봅시다. 펌프 카드를 고르세요'; pad = 'L'; } else { const t = G.W.tiles[at]; key = `t${t.li}_${t.col}`; text = '세운 펌프 위에 한 번 더'; pad = 'A'; }
  } else if (todo) { const [id, li, col, t1, t2] = todo; if (G.card !== id) { key = 'c' + id; text = t1; pad = G.stage.bag.indexOf(id) < [...G.stage.bag, 'dig'].indexOf(G.card) ? 'L' : 'R'; } else if (!S.can(id)) { key = 'c' + id; text = S.pow < T[id].cost ? '기울기가 모일 때까지 기다리세요' : '카드가 다시 준비될 때까지 기다리세요'; } else { key = `t${li}_${S.lanes[li].tiles[col] ? S.lanes[li].tiles.findIndex(w => !w) : col}`; text = t2; pad = 'A'; } }
  else { key = 'call'; text = '준비됐으면 물결을 부르세요'; pad = 'X'; }
  const t = document.querySelector(`#scrGame [data-k="${key}"]`); if (!t) { el.hidden = true; return; } const b = t.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height * .7, k = key + text;
  if (G.tutKey !== k || el.hidden) { G.tutKey = k; el.querySelector('p').innerHTML = chem(text) + (pad && `<kbd class="padonly">${pad}</kbd>`); el.hidden = false; } el.style.left = x + 'px'; el.style.top = y + 'px';
  // 말은 손가락 옆에 붙인다. 그쪽이 좁으면 반대쪽, 둘 다 좁으면 손가락의 위나 아래에 놓고 화면 안으로 민다
  const u = JU.unit(), w = el.querySelector('p').offsetWidth, fits = [x + 36 * u + w < st.w - 4, x - 22 * u - w > 4], far = x > st.w * .6 ? 1 : 0, side = fits[far] ? far : fits[1 - far] ? 1 - far : 2;
  el.classList.toggle('left', side === 1); el.classList.toggle('mid', side === 2); el.classList.toggle('upside', y > st.h * .72); el.style.setProperty('--dx', side === 2 ? Math.max(4 - x + w / 2, Math.min(0, st.w - 4 - x - w / 2)) + 'px' : '0px');
}

// ---------- 조작 ----------
const ACT = {
  stage: b => intro(+b.dataset.id), go: b => start(+b.dataset.id), choose: b => choose(stageOf(b.dataset.id)), pick, go2: goPicked, again: b => { const s = stageOf(b.dataset.id); if (!s.ch) return intro(ENDLESS); start(s.id, choosy(s) ? G.stage.bag : null); }, shop, buy, gift: b => { G.S.give(b.dataset.id); snd('bell', { g: .2 }); feel('good'); ovClose(); hud(true); }, close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how, book, rx: answer, guard: b => guard(b.dataset.id, b.dataset.d),
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  card: b => pickCard(b.dataset.id, false, +b.dataset.u || 0), tile: b => tile(+b.dataset.i), horm: b => aim(b.dataset.h), aim: b => cast(+b.dataset.bi), call: callWave,
  speed: () => { G.speed = G.speed === 1 ? 2 : 1; document.querySelector('[data-act="speed"] span').textContent = '×' + G.speed; snd('tick', { g: .1 }); }, pause: () => { if (!G.S || G.ended) return; G.pause = !G.pause; $('hold').hidden = !G.pause; aimOff(); PD.sync(); },
  quit: () => { if (G.ended || !ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>판을 그만둘까요?</h2><p class="lead">이 판의 별은 남지 않습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['tile', 'card', 'horm', 'aim', 'call', 'speed', 'guard', 'rx', 'pick', 'go2', 'buy', 'gift'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
$('scrGame').addEventListener('pointerdown', e => { JU.unlock(); if (G.aim && !e.target.closest('button')) aimOff(); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : G.pause ? $('hold') : G.aim ? $('aims') : $('scrGame');
const zoneOf = e => e.closest('#hud') ? 'hud' : e.closest('#cards') ? 'cards' : e.closest('#horms') ? 'horm' : e.closest('#call') ? 'call' : e.closest('#tiles') ? 'tiles' : e.closest('#nodes') ? 'nodes' : e.closest('#play') ? 'play' : e.closest('.foot') ? 'foot' : e.closest('.pool') ? 'pool' : '', nameOf = e => e.id || e.dataset.k, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent);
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
    const off = dy ? Math.max(0, s - Math.max(p.w, q.w)) + s * .1 : s, k = (f + off * 1.5) * (beside ? 1 : 1 + s / f / 2) * (same ? .86 : zoneOf(e) === 'foot' ? 1.6 : 1) + (beside || s <= f * 1.1 ? 0 : 1e5); if (k < bs) { bs = k; best = e; }      // 비스듬할수록 멀게 친다. 아주 비스듬한 것은 곧은 것이 없을 때만. 위아래로는 넓은 단추에 걸쳐 있으면 나란한 것으로 친다
  }
  G.trail = best && { at: nameOf(cur), to: nameOf(best), d }; return best;
}
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : seatOf(ls); if (to) to.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!['end', 'guard', 'rx', 'gift'].includes(G.ovId)) { e.preventDefault(); ovClose(); } } else if (G.aim) { e.preventDefault(); aimOff(); } else if (G.pause) { e.preventDefault(); ACT.pause(); } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (!G.S || !$('ov').hidden) return; const lo = k.toLowerCase();
  if (k === ' ') { e.preventDefault(); if (!e.repeat) callWave(); } else if (KEYS.includes(k)) { const i = KEYS.indexOf(k), B = G.S.belt; if (B) { if (B[i]) pickCard(B[i].id, false, B[i].uid); } else if ([...G.stage.bag, 'dig'][i]) pickCard([...G.stage.bag, 'dig'][i]); } else if (k === 'Backspace' || k === 'Delete') pickCard('dig'); else if (lo === 'p' || k === 'ㅔ') ACT.pause(); else if (lo === 'f' || k === 'ㄹ') ACT.speed(); else if ('qwer'.includes(lo) || 'ㅂㅈㄷㄱ'.includes(k)) { const h = Object.keys(G.S.horm)[Math.max('qwer'.indexOf(lo), 'ㅂㅈㄷㄱ'.indexOf(k))]; if (h) aim(h); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.pause ? 'p' : G.aim ? 'a' : 'g',
  pick: ls => seatOf(ls), zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : ['guard', 'rx', 'gift'].includes(G.ovId) ? PD.wait : ovClose) : G.aim ? aimOff : G.pause ? ACT.pause : null,
  on: { x: () => { if (G.ovId === 'pick') return goPicked(); if (!$('ov').hidden) return; if (!G.S) intro(G.nextId); else if (!G.pause) callWave(); }, y: () => { if (G.S) ACT.speed(); else if ($('ov').hidden) shop(); }, l: () => cardStep(-1), r: () => cardStep(1), zl: () => hormStep(-1), zr: () => hormStep(1), plus: () => { if (!$('ov').hidden) return; if (G.S) ACT.pause(); else book(); }, minus: () => { if ($('ov').hidden) { if (G.S) book(); else how(); } } },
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
  } else if (G.M) { const S = G.M.S; S.hp = 100; S.salt = 1; S.step(Math.min(dt, .05)); S.take().forEach(e => { if (['carry', 'make'].includes(e.t)) G.M.on(e); }); G.M.step(dt, dt); }
  if (!blank) st.draw(dt);
}
function loop(t) { if (!window.MK_APP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  try { st = S3.stage($('cv'), { back: '#a64a4a', tilt: 60, keep: Q.has('keep') }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); IMG = WORLD.shots(st, [...Object.keys(T).map(id => [id, WORLD.towerParts(id)]), ...Object.keys(ITEM).map(k => ['i:' + k, [[PROPS.cargo[k].bare]]]), ...['ang', 'pth', 'ald', 'adh', 'anp'].map(h => ['h:' + h, [[PROPS.horm[h]]]]), ['drug', [[PROPS.drug]]], ['shield', [[PROPS.shield]]], ['pow', [[MK.slope]]], ['spade', [[MK.spade]]], ['gate', [[MK.gate]]], ...['sail', 'pipe', 'ship', 'atp', 'deck'].map(k => [k, [[MK[k]]]]), ['cards', [[MK.quick]]]]);
  IMG.tag = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="rotate(-12 32 32)"><rect x="6" y="16" width="52" height="32" rx="8" fill="#fff8e8" stroke="#3b1c14" stroke-width="4"/><text x="32" y="41" font-size="28" font-family="Jua,sans-serif" text-anchor="middle" fill="#e2402f">?</text></g></svg>')}`;
  title(); if (Q.has('go')) start(+Q.get('go') || 11); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => layout());      // 글꼴이 늦게 오면 줄 이름의 너비가 바뀐다
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.MK_APP = { G, skip, st: () => st, db: () => db, frame, start, title, intro, choose, shop, tile, pickCard, aim, cast, callWave, prompt, answer, book, how, save, gift, finish, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
