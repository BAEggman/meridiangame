/* 복불복 장독대 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 마당은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const { EL, ORG, ORDER, BEN, RX, STAGE, line } = DATA, KEY = 'dok.v1';
// lv 처방마다 알려 주는 정도(0 보고 놓음 · 1 자리를 스스로 고름 · 2 이름만 보고 고름) · ok 그 단에서 이어 맞힌 수 · sure 이름만 보고 맞힌 수
let db = { v: 1, sound: true, music: true, read: true, buzz: true, aBelow: false, level: 'easy', stage: 'jung', help: 'auto', lv: {}, ok: {}, sure: {}, tut: false, runs: 0, wins: {}, tips: {} };
const G = { S: null, W: null, at: 'title', pl: null, tut: -1, speed: 1, ovId: '', ovDone: null, said: '', trail: null, skip: false, hush: 0, rep: null, last: '' };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot; let st = null, IMG = {};
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0 ? a : b), jo = (han, ko, a, b) => han + josa(ko, a, b).slice(ko.length);      // 한자 뒤의 조사는 읽는 소리로 고른다
function load(d) { const take = o => { if (o && typeof o === 'object') db = Object.assign(db, o, { v: 1 }); }; try { take(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ } if (d && d.db) take(d.db); if (!STAGE[db.stage]) db.stage = 'jung'; if (!CORE.LEVEL[db.level]) db.level = 'easy'; JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 음악 · 읽어 주기 ----------
const TUNE = [[5, 0, 7, 0, 9, 7, 0, 5, 0, 4, 0, 0], [7, 0, 9, 0, 10, 9, 0, 7, 0, 5, 0, 0], [9, 0, 10, 12, 0, 10, 9, 0, 7, 0, 9, 0], [7, 0, 5, 0, 4, 5, 0, 2, 0, 5, 0, 0]];      // 자진모리 열두 칸
function band(A, t, i) {
  const b = i % 12, bar = Math.floor(i / 12), m = TUNE[[0, 1, 0, 3, 2, 1, 2, 3][bar % 8]][b], war = G.at === 'play' && G.S && G.S.wave >= 0, v = (performance.now() < G.hush ? .25 : 1) * (G.at === 'place' ? .55 : .8);
  if (m) { const f = JU.note(m); JU.osc(A, t, { f: f * 1.015, f2: f, glide: .02, dur: .42, g: .05 * v, a: .002, type: 'triangle' }); JU.osc(A, t, { f: f * 3, dur: .06, g: .01 * v, a: .001 }); }
  if (b === 0 || (war && b === 6)) JU.osc(A, t, { f: 128, f2: 60, glide: .06, dur: .22, g: (war ? .11 : .05) * v, a: .002, drive: 1.6 }); if (b === 3 || b === 9 || (war && (b === 4 || b === 10))) JU.nz(A, t, { f: 1800, dur: .045, g: (war ? .032 : .014) * v, q: 1.1 });
}
function music() { if (db.sound && db.music && !JU.fast) { const bpm = G.at === 'play' ? 430 : 340; if (!JU.bed.on) JU.bed.start(band, bpm); else JU.bed.bpm = bpm; } else JU.bed.stop(); }
// 처방을 놓으면 노래 한 줄을 읽어 준다(기기에 든 한국어 목소리). 목소리가 없으면 조용히 넘어간다
function read(text) { G.said = text; const sy = window.speechSynthesis; if (!db.sound || !db.read || JU.fast || !sy) return; try { const u = new SpeechSynthesisUtterance(text), v = sy.getVoices().find(x => /^ko/i.test(x.lang)); u.lang = 'ko-KR'; u.rate = .95; if (v) u.voice = v; sy.cancel(); sy.speak(u); G.hush = performance.now() + 4200; } catch (e) { /* 목소리가 없는 곳 */ } }

// ---------- 작은 조각들 ----------
const seal = (o, cls = '') => `<b class="seal${EL[ORG[o].el].lt ? ' lt' : ''}${ORG[o].han.length > 1 ? ' two' : ''} ${cls}" style="--h:${EL[ORG[o].el].hue}">${ORG[o].han}</b>`, coins = n => `<i class="won">${n}</i>`, hj = (p, cls = '') => `<span class="hj ${cls}"><b>${p.han}</b><i>${p.ko}</i></span>`;
const el5 = e => `<b class="e5${EL[e].lt ? ' lt' : ''}" style="--h:${EL[e].hue}">${EL[e].han}</b>`, stars = n => '★'.repeat(n), helpOf = k => db.help === 'on' ? 0 : db.help === 'off' ? 2 : db.lv[k] || 0, set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; };
const RULE = { '+': ['한 칸 뒤', '두 칸 뒤'], '-': ['두 칸 뒤', '한 칸 앞'] }, KIN = { '+': ['어미', '벼슬'], '-': ['벼슬', '자식'] }, sg = k => k.slice(-1);
const songRow = k => { const r = RX[k]; return `<span class="song"><span class="bu">${hj(r.ben[0])}${hj(r.own[0])}<em>補<small>보</small></em></span><span class="xi">${hj(r.ben[1])}${hj(r.own[1])}<em>瀉<small>사</small></em></span></span>`; };
// 처방 고리: 다섯 자리를 둥글게 놓고 채움 · 쏟음을 화살표로. k 가 처방, full 이면 혈 이름까지
function ringSvg(k, o = {}) {
  const r = RX[k], me = ORG[r.org].el, C = 210, R = 146, q = o.full ? 65 : 46, P = e => { const a = (e - 1) * Math.PI * .4; return [C + Math.sin(a) * R, C - Math.cos(a) * R]; }, f = v => v.toFixed(1);
  // 내 자리에서 그 자리 쪽으로 굽은 화살표. 마당에서 보이는 것과 같은 꼴이다
  const arrow = (e, c, rr, w) => { const d = (e - me + 5) % 5, go = d > 2 ? d - 5 : d, s = go > 0 ? 1 : -1, a0 = (me - 1) * 72 + s * 10, a1 = (e - 1) * 72 - s * 14 + (Math.abs((e - me)) > 2 ? -Math.sign(e - me) * 360 : 0), at = (a, r2) => { const z = a * Math.PI / 180; return [C + Math.sin(z) * r2, C - Math.cos(z) * r2]; }, head = 17 / rr * 57.3 * 1.25, b = a1 - s * head, p0 = at(a0, rr), p1 = at(b, rr), tip = at(a1 + s * 2, rr), l = at(b, rr + w * 1.35), m = at(b, rr - w * 1.35); return `<path d="M${f(p0[0])} ${f(p0[1])} A${rr} ${rr} 0 0 ${s > 0 ? 1 : 0} ${f(p1[0])} ${f(p1[1])}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M${f(tip[0])} ${f(tip[1])}L${f(l[0])} ${f(l[1])}L${f(m[0])} ${f(m[1])}z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`; };
  const seat = e => { const [x, y] = P(e).map(v => +v.toFixed(1)), on = e === r.bu || e === r.xi, c = e === r.bu ? '#2f7fd0' : e === r.xi ? '#d8402f' : '#cbb98f', own = ORG[r.org].pts[e], mine = e === me, T = (dy, cls, z, fill, t) => `<text x="${x}" y="${f(y + dy)}" class="${cls}" font-size="${z}" fill="${fill}">${t}</text>`; return `<g><circle cx="${x}" cy="${y}" r="${q}" fill="${on ? '#fffaf0' : '#efe3c6'}" stroke="${c}" stroke-width="${on ? 7 : 3}" ${mine ? 'stroke-dasharray="7 6"' : ''}/>${mine ? T(14, 'h', ORG[r.org].han.length > 1 ? 32 : 42, '#241d22', ORG[r.org].han) + T(38, 's', 17, '#6d5d55', ORG[r.org].ko) : o.full ? `<g opacity="${on ? 1 : .5}">${T(-15, 'h', 26, '#241d22', BEN[e].han)}${T(1, 's', 14, '#6d5d55', BEN[e].ko)}${T(29, 'h', 26, '#241d22', own.han)}${T(45, 's', 14, '#6d5d55', own.ko)}</g>` : on ? T(15, 'h', 42, c, e === r.bu ? '補' : '瀉') : ''}<circle cx="${x}" cy="${f(y - q)}" r="16" fill="${EL[e].hue}" stroke="#241d22" stroke-width="2.500"/>${T(-q + 6, 'h', 18, EL[e].lt ? '#241d22' : '#fff', EL[e].han)}</g>`; };
  return `<svg class="ring" viewBox="-18 -22 456 456" role="img" aria-label="${line(k)}"><circle cx="210" cy="210" r="${R}" fill="none" stroke="#dccda9" stroke-width="14"/>${[0, 1, 2, 3, 4].map(seat).join('')}${arrow(r.bu, '#2f7fd0', o.full ? 66 : 82, 12)}${arrow(r.xi, '#d8402f', o.full ? 38 : 50, 12)}</svg>`;
}

// ---------- 첫 화면 ----------
function title() { G.S = null; $('scrGame').classList.remove('tiled', 'placing'); G.pl = null; G.at = 'title'; G.tut = -1; G.trail = null; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; $('ask').hidden = true; $('hand').hidden = true; $('toast').innerHTML = ''; G.W.start(null); segs(); toggles(); layout(); music(); PD.sync(); }
const known = k => (db.sure[k] || 0) > 0, grade = k => known(k) ? 3 : db.lv[k] || 0;
function segs() {
  $('stages').innerHTML = Object.entries(STAGE).map(([s, x]) => { const n = x.rx.filter(known).length; return `<button class="stage${db.stage === s ? ' on' : ''}" data-act="stage" data-v="${s}" data-k="st${s}" aria-pressed="${db.stage === s}"><h3>${x.n}</h3><p>${{ jung: '虛한 장부를 채웁니다', seung: '實한 장부를 덜어 냅니다', all: '正格 · 勝格 · 心包까지' }[s]}</p><span class="dots5${x.rx.length > 6 ? ' many' : ''}">${x.rx.map(k => `<i class="g${grade(k)}" title="${ORG[RX[k].org].ko} ${RX[k].gek}"></i>`).join('')}</span><small>이름만 보고 놓은 처방 ${n} / ${x.rx.length}</small></button>`; }).join('');
  $('segLevel').innerHTML = Object.entries(CORE.LEVEL).map(([k, l]) => `<button class="${db.level === k ? 'on' : ''}" data-act="level" data-v="${k}" data-k="lv${k}" aria-pressed="${db.level === k}">${l.n}</button>`).join(''); $('segHelp').innerHTML = [['auto', '맞힐수록 덜 알려 줌'], ['on', '늘 알려 줌'], ['off', '안 알려 줌']].map(([v, n]) => `<button class="${db.help === v ? 'on' : ''}" data-act="help" data-v="${v}" data-k="hp${v}" aria-pressed="${db.help === v}">${n}</button>`).join('');
}
function toggles() { const put = (a, t) => document.querySelectorAll(`[data-act="${a}"]`).forEach(b => { b.textContent = t; }); put('sound', db.sound ? '소리 켬' : '소리 끔'); put('music', db.music ? '음악 켬' : '음악 끔'); put('read', db.read ? '읽어 주기 켬' : '읽어 주기 끔'); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기` : ''; }

// ---------- 한 판 ----------
function start(o = {}) {
  const tut = !db.tut && !Q.has('notut'), stage = tut ? 'jung' : o.stage || db.stage, seed = o.seed || (Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6) + 1); G.S = CORE.run({ seed, level: o.level || db.level, stage, hold: tut, first: tut ? 'LU+' : null, script: tut ? [2, 2, 2, 2, 1, 1, 1, 1] : null, weak: k => grade(k) }); if (tut) G.S.coins = 32;
  G.tut = tut ? 0 : -1; G.pl = null; G.speed = 1; G.at = 'play'; G.made = []; db.runs++; save(); document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('ov').hidden = true; $('ask').hidden = true; $('scrGame').classList.remove('tiled', 'placing'); G.W.start(G.S); cells(); render(); layout(); music(); banner(tut ? '연습부터' : STAGE[stage].n); snd('drum', { f: 92, g: .7 }); snd('drum', { f: 120, g: .5, at: .2 }); PD.sync();
}
// 마당 위의 단추: 다섯 자리와 장부
function cells() { const S = G.S, os = ORDER.filter(o => o !== 'PC' || S.stage === 'all'); $('cells').innerHTML = [0, 1, 2, 3, 4].map(e => `<button class="hx pad" data-act="pad" data-e="${e}" data-k="p${e}" aria-label="${EL[e].ko} 자리 ${BEN[e].ko}"><span class="bub" hidden>합치기</span></button>`).join('') + os.map(o => `<button class="hx org" data-act="org" data-id="${o}" data-k="o${o}" aria-label="${ORG[o].ko}"><span class="bub go" hidden>처방 놓기</span></button>`).join(''); place(); }
const padBtn = e => $('cells').querySelector(`[data-k="p${e}"]`), orgBtn = o => $('cells').querySelector(`[data-k="o${o}"]`);
function place() { if (!G.S) return; const W = G.W, box = (b, x, z, rx, z0, z1, y = 0) => { const a = st.px(x - rx, .05, z), c = st.px(x + rx, .05, z), t = st.px(x, y, z0), d = st.px(x, .05, z1); b.style.cssText = `left:${((a.x + c.x) / 2).toFixed(1)}px;top:${((t.y + d.y) / 2).toFixed(1)}px;width:${Math.max(40, c.x - a.x).toFixed(1)}px;height:${Math.max(42, d.y - t.y).toFixed(1)}px`; }; for (let e = 0; e < 5; e++) { const p = W.pad(e); box(padBtn(e), p.x, p.z, W.R.PAD, p.z - W.R.PAD, p.z + W.R.PAD + .2); } for (const b of $('cells').querySelectorAll('.org')) { const p = W.hero(b.dataset.id); box(b, p.x, p.z, .52, p.z, p.z + .62, 1.15); } }

// ---------- 그리기 ----------
function render() {
  const S = G.S; if (!S) return; const play = G.at === 'play', n = Math.round(S.count()), g = S.goal(), next = S.nextBoss();
  set($('wave'), `<b>물결 ${Math.max(1, S.wave + 1)}</b><i>/ ${S.waves}</i><u>${S.plan.map(p => `<s class="${p.done ? 'on' : p.wave <= S.wave ? 'now' : ''}"></s>`).join('')}</u>`); const y = $('yard'); y.querySelector('b').style.width = Math.min(100, n / CORE.K.cap * 100) + '%'; set(y.querySelector('span'), `${n}<small>/${CORE.K.cap}</small>`); y.classList.toggle('low', n >= CORE.K.cap * .7); y.setAttribute('aria-valuenow', n);
  set($('gold'), `<i class="won big2">엽</i><b>${S.coins}</b>`); const P = $('pull'), K = $('stick'); set(P, `뽑기 ${coins(S.price())}<kbd class="padonly">X</kbd><kbd class="keyonly">Space</kbd>`); P.classList.toggle('poor', S.coins < S.price()); set(K, `<span>산통 ${coins(S.stickPrice())}</span><small>흰 독이 잘 나옴</small><kbd class="padonly">Y</kbd>`); K.classList.toggle('poor', S.coins < S.stickPrice()); K.hidden = G.tut >= 0;
  document.querySelector('[data-act="speed"] span').textContent = '×' + G.speed; for (const b of [P, K]) b.disabled = !play; const stuck = G.pl && !G.pl.busy && G.pl.step !== 'done' && G.pl.view > 0; for (const b of $('hud').querySelectorAll('button')) b.disabled = !play && b.dataset.act !== 'quit' && !(stuck && b.dataset.act === 'hint');
  for (let e = 0; e < 5; e++) { const b = padBtn(e), on = play && S.ben[e] >= 3; b.firstChild.hidden = !on; b.classList.toggle('can', on); } for (const b of $('cells').querySelectorAll('.org')) { const o = b.dataset.id, on = play && ready(o).length > 0; b.firstChild.hidden = !on; b.classList.toggle('can', on); b.disabled = !play; }
  // 기다리는 처방: 이름표와 자리의 금테
  G.W.show.org = g ? RX[g].org : ''; const r = g && RX[g]; G.W.glow = g && play && helpOf(g) === 0 && !S.ready(g) ? [r.bu, r.xi].filter(e => !(S.ben[e] && S.hasOwn(r.org, e))) : []; if (set($('goal'), goalHtml(g, next))) $('goal').hidden = !$('goal')._h; todo();
}
const ready = o => [o + '+', o + '-'].filter(k => G.S.st.rx.includes(k) && G.S.ready(k) && G.S.star(k) < 5);
function goalHtml(g, next) {
  const S = G.S; if (!g || G.at === 'end') return ''; const r = RX[g], boss = next && next.k === g && !S.star(g), here = boss && next.wave <= S.wave, w = boss ? next.wave - Math.max(0, S.wave) : 0, h = S.have(g), lv = helpOf(g), n = h.filter(Boolean).length, slot = (p, on) => `<span class="slot${on ? ' on' : ''}">${hj(p)}</span>`;
  const when = !boss ? S.star(g) ? '별을 더 올릴 처방' : '다음에 놓을 처방' : here ? '큰 도깨비가 돌고 있습니다' : w > 1 ? `${w} 물결 뒤 큰 도깨비` : '다음 물결에 큰 도깨비';
  return `<div class="g-top"><img src="${IMG[boss ? r.g > 0 ? 'huh' : 'sil' : r.org]}" alt=""><div><p class="when${here ? ' here' : ''}">${when}</p><h3>${ORG[r.org].han}${r.ill}<small>${ORG[r.org].ko}${r.illk}</small></h3><p class="need"><b>${ORG[r.org].han} ${r.ge}</b><span>으로 다스립니다</span></p></div></div>` + (lv === 0 ? `<div class="g2"><p class="bu"><em>補 채움</em>${el5(r.bu)} ${RULE[sg(g)][0]}</p>${slot(r.ben[0], h[0])}${slot(r.own[0], h[1])}<p class="xi"><em>瀉 쏟음</em>${el5(r.xi)} ${RULE[sg(g)][1]}</p>${slot(r.ben[1], h[2])}${slot(r.own[1], h[3])}</div>` : `<p class="cnt">모은 독 <b>${n}</b> / 4 <span>${[0, 1, 2, 3].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></p><p class="fine">어느 두 자리인지 떠올려 보세요</p>`);
}
// 할 일 한 줄
function todo() {
  const S = G.S, el = $('todo'); if (G.at !== 'play') { set(el, ''); return hand(); } const t = TUT[G.tut]; let s = '', cls = '';
  if (t) s = t.text; else {
    const g = S.goal(), rs = S.st.rx.filter(k => S.ready(k) && S.star(k) < 5), k = rs.includes(g) ? g : rs[0], full = S.count() >= CORE.K.cap * .7, r = g && RX[g], m = [0, 1, 2, 3, 4].filter(e => S.ben[e] >= 3), need = m.find(e => r && (e === r.bu || e === r.xi) && !S.hasOwn(r.org, e));
    if (k) s = `네 독이 다 모였습니다. ${jo(ORG[RX[k].org].han, ORG[RX[k].org].ko, '을', '를')} 누르세요`; else if (need !== undefined || m.length) { const e = need !== undefined ? need : m[0]; s = `${josa(BEN[e].ko, '이', '가')} 셋입니다. ${EL[e].han} 자리를 눌러 합치세요`; } else if (S.coins >= S.price()) s = '엽전이 있습니다. 뽑기를 누르세요'; else s = '도깨비를 잡으면 엽전이 생깁니다'; if (full) { cls = 'hot'; s = '마당이 넘칩니다! ' + s; }
  }
  if (set(el, s)) el.className = cls; hand();
}

// ---------- 하는 일 ----------
const deny = (text, el) => { snd('clack', { g: .3 }); feel('deny'); if (text) toast(`<span>${text}</span>`, 'bad', 1900); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } return false; }, lim = {}, every = (k, ms) => { const n = performance.now(); if (n - (lim[k] || 0) < ms) return false; lim[k] = n; return true; };
const tutOk = a => { const t = TUT[G.tut]; return !t || t.act === a || deny(t.text); };
function pull(quiet) { const S = G.S; if (!S || G.at !== 'play') return false; if (!tutOk('pull')) return false; if (!S.pull()) { if (!quiet) deny('엽전이 모자랍니다', $('gold')); return false; } snd('slide', { g: .16 }); events(); tutNext(); render(); return true; }
function stick() { const S = G.S; if (!S || G.at !== 'play') return; if (!tutOk('stick')) return; const g = S.stick(); if (!g) return deny('엽전이 모자랍니다', $('gold')); snd('fan', { g: .3 }); snd('rim', { g: .2, at: .12 }); if (!g.list.length) { toast(`<span>꽝! 엽전 ${CORE.K.stick.back}냥을 돌려받았습니다</span>`, '', 1500); feel('deny'); } events(); render(); }
function pad(e) { if (G.at === 'place') return pickPlace(e); const S = G.S; if (G.at !== 'play') return; if (S.ben[e] < 3) { const t = TUT[G.tut]; if (t) return deny(t.text); snd('tick', { g: .14 }); return toast(`<span>${el5(e)} <b>${BEN[e].han}</b> ${BEN[e].ko} ${S.ben[e]}개 · 셋이 모이면 합칩니다</span>`, '', 1700); } if (!tutOk('merge') || (TUT[G.tut] && TUT[G.tut].pad !== e && deny(TUT[G.tut].text) === false)) return; S.merge(e); events(); tutNext(); render(); }
function org(o) {
  const S = G.S; if (G.at !== 'play') return; const rs = ready(o); if (TUT[G.tut] && TUT[G.tut].act !== 'org') return deny(TUT[G.tut].text); if (rs.length === 1) return openPlace(rs[0]); if (rs.length > 1) return which(o, rs);
  const ks = [o + '+', o + '-'].filter(k => S.st.rx.includes(k) && S.star(k) < 5), k = ks.includes(S.goal()) ? S.goal() : ks[0]; if (!k) return toast(`<span>${seal(o)} 별이 다 찼습니다</span>`, 'good', 1500); const h = S.have(k), r = RX[k], miss = [r.ben[0], r.own[0], r.ben[1], r.own[1]].filter((_, i) => !h[i]); snd('tick', { g: .14 }); toast(helpOf(k) === 0 ? `<span>${seal(o)} ${r.ge}에 <b>${miss.map(p => p.ko).join(' · ')}</b>${josa(miss[miss.length - 1].ko, '이', '가').slice(-1)} 더 있어야 합니다</span>` : `<span>${seal(o)} ${r.ge}에 독이 <b>${miss.length}개</b> 모자랍니다</span>`, '', 2200);
}
// 한 장부의 두 처방이 다 모였을 때: 虛면 正格, 實이면 勝格
function which(o, rs) { const b = G.S.plan.find(p => !p.done && rs.includes(p.k)); ov('which', `<p class="over">${ORG[o].han}의 두 처방이 다 모였습니다</p><h2>어느 처방을 놓을까요?</h2><div class="opts">${rs.map((k, i) => `<button class="opt" data-act="which" data-v="${k}" data-k="w${i}"><img src="${IMG[RX[k].g > 0 ? 'huh' : 'sil']}" alt=""><b>${ORG[o].han}${RX[k].ill}</b><small>${ORG[o].ko}${RX[k].illk} · ${RX[k].ge}</small>${b && b.k === k ? '<em>큰 도깨비</em>' : ''}</button>`).join('')}</div>`); }

const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 처방 놓기 ----------
// 놀이의 시간이 멈추고 마당이 가까워진다. 채울 자리, 쏟을 자리 둘만 고른다
const nap = ms => new Promise(r => { if (JU.fast) return r(); const t0 = performance.now(); G.skip = false; const id = setInterval(() => { if (!G.skip && !JU.rush && performance.now() - t0 < ms) return; clearInterval(id); r(); }, 30); });
function openPlace(k, hint) {
  const r = RX[k], tut = G.tut >= 0, lv = hint || tut ? 0 : helpOf(k), W = G.W; G.at = 'place'; $('scrGame').classList.add('placing'); G.pl = { k, lv, view: lv, step: 'bu', miss: 0, hint: !!hint, busy: false, order: mix([0, 1, 2, 3, 4].filter(e => e !== ORG[r.org].el)) }; W.place = { org: r.org, k, rings: [], arcs: [], pots: [], done: [], dark: false }; $('todo')._h = null; render(); snd('gong', { f: 146, g: .22, dur: 1 }); feel('press'); aim(); layout(true); music(); PD.sync();
}
// 지금 단계의 물음과 표시
function aim() {
  const p = G.pl, W = G.W.place, r = RX[p.k], me = ORG[r.org].el, bu = p.step === 'bu', i = bu ? 0 : 1, want = bu ? r.bu : r.xi, c = bu ? '#2f7fd0' : '#d8402f', s = sg(p.k), show = p.view === 0;
  W.dark = p.view === 2; W.arcs = show ? [{ e: want, color: c, label: RULE[s][i], r: 2.02 }] : []; W.rings = show ? [{ e: want, k: bu ? 'bu' : 'xi' }] : p.view === 1 ? [0, 1, 2, 3, 4].filter(e => e !== me && !W.pots.includes(e)).map(e => ({ e, k: 'pick' })) : [];
  for (let e = 0; e < 5; e++) padBtn(e).disabled = p.view === 2 || e === me || W.pots.includes(e);
  const head = `<p class="who">${seal(r.org)} <b>${r.ge}</b><small>${ORG[r.org].ko} ${r.gek}</small> · ${jo(ORG[r.org].han, ORG[r.org].ko, '이', '가')} ${r.ill}할 때</p>`, rule = `${r.ge}은 <b>${RULE[s][i]}</b>(${KIN[s][i]})를 ${bu ? '채웁니다' : '쏟습니다'}`;
  const why = p.no !== undefined ? `<p class="why no">아닙니다. ${rule}. ${EL[me].han}의 ${RULE[s][i]}는 ${EL[want].han}입니다</p>` : show ? `<p class="why">${rule}</p>` : p.view === 1 ? '<p class="why">자리를 떠올려 골라 보세요. 맞히면 별 둘</p>' : '<p class="why">이름만 보고 고르세요. 맞히면 별 셋</p>';
  ask(`<div class="q"><div>${head}<h2 class="${bu ? 'bu' : 'xi'}">${bu ? '채울' : '쏟을'} 자리는?</h2>${why}</div>${p.hint || G.tut >= 0 || p.step !== 'bu' ? '' : '<button class="pill" data-act="later" data-k="later">나중에<kbd class="padonly">B</kbd></button>'}</div>${p.view === 2 ? `<div class="tiles">${p.order.filter(e => !W.pots.includes(e)).map((e, j) => `<button class="tile" data-act="tile" data-e="${e}" data-k="t${j}">${hj(BEN[e])}${hj(ORG[r.org].pts[e])}<kbd class="keyonly">${j + 1}</kbd></button>`).join('')}</div>` : ''}`); hand();
}
function ask(html) { $('ask').hidden = false; set($('ask'), html); $('scrGame').classList.toggle('tiled', !!$('ask').querySelector('.tiles')); if (G.keyed) { const f = seatOf(buttons()); if (f) f.focus(); } PD.sync(); }
async function pickPlace(e) {
  const p = G.pl, S = G.S; if (!p || p.busy || p.step === 'done') { G.skip = true; return; } const r = RX[p.k], W = G.W, bu = p.step === 'bu', want = bu ? r.bu : r.xi; if (e === ORG[r.org].el || W.place.pots.includes(e)) return;
  if (e !== want) { p.miss++; p.no = e; p.view = 0; snd('thud', { g: .5 }); feel('wrong'); aim(); const q = $('ask').querySelector('.q'); q.classList.add('no'); return; }
  p.no = undefined; p.busy = true; W.place.arcs = []; W.place.rings = [{ e, k: bu ? 'bu' : 'xi' }]; W.place.dark = false; $('scrGame').classList.remove('tiled'); const tl = $('ask').querySelector('.tiles'); if (tl) tl.remove(); W.place.pots.push(e); W.place.done.push({ e, k: p.step, a: r.ben[bu ? 0 : 1], b: r.own[bu ? 0 : 1] }); $('hand').hidden = true;
  if (bu) { W.pour(e, 1.5); snd('pour', { dur: .7, g: .34 }); snd('pour', { dur: .6, g: .34, at: .78, seed: 31 }); feel('bu'); feel('bu', { at: 780 }); } else { W.tip(e, 1.5); snd('whoosh', { g: .22, dur: .3, at: .25 }); snd('pour', { dur: 1, g: .42, at: .5, seed: 5 }); feel('xi', { at: 480 }); }
  await nap(1650); if (G.pl !== p || G.S !== S) return; p.view = p.lv; p.busy = false; if (bu) { p.step = 'xi'; aim(); if (p.view !== 2) PD.sync(); return; } finishPlace(p);
}
function finishPlace(p) {
  const S = G.S, W = G.W, r = RX[p.k], star = p.hint || p.lv === 0 || p.miss ? 1 : p.lv + 1; p.step = 'done'; p.busy = true; S.craft(p.k, star); const up = learn(p, star); G.made.push({ k: p.k, star }); W.place.rings = []; W.wake(r.org, star); snd('gong', { f: 110, g: .4, dur: 1.6 }); snd('drum', { f: 74, g: .8 }); snd('run', { notes: [5, 7, 9, 12, 14].slice(0, 2 + star), inst: 'chime', g: .16, gap: .09, at: .15 }); feel('wake'); JU.flash('#fff3c4', { a: .3 }); read(line(p.k));
  ask(`<div class="q done"><div><p class="who">${seal(r.org)} <b>${r.ge}</b> <span class="gst">${stars(star)}</span>${up ? `<em>${up}</em>` : ''}</p>${songRow(p.k)}</div><button class="big" data-act="go" data-k="go">이어 하기</button></div>`); events(); render();
  if (p.lv || p.hint) nap(3600).then(() => { if (G.pl === p && !p.hint) closePlace(); });      // 처음 놓아 본 처방은 누를 때까지 기다린다
}
const leave = () => { G.pl = null; G.W.potsOff(); G.W.place = null; $('ask').hidden = true; $('ask')._h = null; $('scrGame').classList.remove('tiled', 'placing'); for (let e = 0; e < 5; e++) padBtn(e).disabled = false; };
function closePlace() { if (!G.pl) return; leave(); if (G.S.over) return finish(); G.at = 'play'; $('todo')._h = null; tutNext(); layout(true); music(); render(); PD.sync(); }
// 알려 주는 정도를 처방마다 옮긴다. 맞히면 덜, 틀리면 다시 조금 더
function learn(p, star) {
  const k = p.k; if (p.hint) return ''; const lv = db.lv[k] || 0; let say = ''; if (star === 3) db.sure[k] = (db.sure[k] || 0) + 1; if (p.miss) { db.ok[k] = 0; if (db.help === 'auto' && lv) { db.lv[k] = lv - 1; say = '다음에는 다시 조금 더 알려 드립니다'; } }
  else if (db.help === 'auto') { db.ok[k] = (db.ok[k] || 0) + 1; if (lv === 0) { db.lv[k] = 1; db.ok[k] = 0; say = '다음부터는 자리를 스스로 고릅니다'; } else if (lv === 1 && db.ok[k] > 1) { db.lv[k] = 2; db.ok[k] = 0; say = '다음부터는 이름만 보고 고릅니다'; } else if (lv === 2 && db.sure[k] === 1) say = '이름만 보고 처음 맞혔습니다'; } else if (db.help === 'off') db.lv[k] = 2;
  save(); return say;
}

// ---------- 일어난 일 ----------
const PIT = [5, 7, 9, 10, 12];
function events() { const S = G.S; if (!S) return; for (const e of S.take()) on(e); }
function on(e) {
  const W = G.W, S = G.S; W.on(e);
  if (e.t === 'gain') { e.list.forEach((x, i) => { const at = i * .12 + .24, p = W.pad(x.e); snd('hollow', { f: 150 + PIT[x.e] * 9, g: x.org ? .3 : .4, at }); if (x.org) snd('chime', { f: JU.note(PIT[x.e] + 2), g: .15, at: at + .04 }); else snd('pluck', { f: JU.note(PIT[x.e] - 5), g: .12, at }); W.word(p.x + (x.org ? .3 : -.2), 1.15 + i * .1, p.z, x.org ? `${ORG[x.org].ko} ${ORG[x.org].pts[x.e].ko}` : BEN[x.e].ko, { size: x.org ? 20 : 15, color: x.org ? '#ffd23a' : '#fff', d: x.org ? 1.5 : .9, up: .7 }); });
    if (e.from === 'merge') { const x = e.list[0]; W.poof(x.e); snd('pot', { g: .3 }); feel('merge'); toast(`<span><b>${BEN[x.e].ko}</b> 셋이 ${seal(x.org)} <b>${ORG[x.org].pts[x.e].han}</b> ${josa(ORG[x.org].pts[x.e].ko, '이', '가')} 되었습니다</span>`, 'good', 2000); }
    else if (e.what === 'own') { feel('lucky'); const x = e.list[0]; toast(`<span>흰 독! ${seal(x.org)} <b>${ORG[x.org].pts[x.e].han}</b> ${ORG[x.org].pts[x.e].ko}</span>`, 'good', 1600); } else if (e.what === 'pair') { feel('jackpot'); banner('온 짝!', 'win'); snd('run', { notes: [7, 9, 12, 14], inst: 'chime', g: .18, gap: .07, at: .3 }); JU.flash('#ffe98a', { a: .25 }); } else if (e.what === 'all') { feel('jackpot'); banner('한 처방이 통째로!', 'win'); snd('gong', { f: 132, g: .5, dur: 2 }); snd('run', { notes: [5, 7, 9, 12, 14, 17], inst: 'chime', g: .2, gap: .08, at: .2 }); JU.flash('#ffe98a', { a: .45 }); } else if (e.list.length && every('jar', 60)) feel('jar'); }
  else if (e.t === 'hit') { if (every('hit', 70)) snd('tick', { g: .025, f: JU.note(3 + Math.floor(Math.random() * 3)) }); } else if (e.t === 'die') { if (e.boss) { snd('run', { notes: [5, 9, 12, 14, 17], inst: 'chime', g: .2, gap: .07 }); snd('gong', { f: 98, g: .4, dur: 1.6 }); feel('gong'); toast(`<span>${ORG[RX[e.k].org].han}${RX[e.k].ill} 큰 도깨비가 나았습니다 <b>+${e.pay}냥</b></span>`, 'good', 2200); } else if (e.kind === 'gold') { snd('coin', { g: .3, i: 2 }); snd('coin', { g: .26, i: 4, at: .08 }); feel('coin'); } else if (every('pop', 80)) snd('pop', { f: 300 + Math.random() * 160, g: .14 }); }
  else if (e.t === 'wave') { snd('drum', { f: 88, g: .5 }); snd('drum', { f: 118, g: .4, at: .16 }); if (!e.boss) banner(`물결 ${e.i + 1}`); } else if (e.t === 'boss') { const r = RX[e.k]; banner(`${ORG[r.org].han}${r.ill}`, 'boss', S.star(e.k) ? '놓아 둔 처방이 듣습니다' : `${ORG[r.org].han} ${r.ge}을 놓으세요`); snd('gong', { f: 70, g: .5, dur: 2 }); feel('boss'); if (!db.tips.boss && !S.star(e.k)) { db.tips.boss = 1; save(); setTimeout(() => { if (G.at === 'play' && G.S === S) toast('<span>큰 도깨비는 제 처방을 놓아야 껍질이 벗겨집니다</span>', 'info', 4200); }, JU.fast ? 0 : 1700); } }
  else if (e.t === 'cure') { snd('pour', { dur: .6, g: .3 }); snd('run', { notes: [9, 12, 14], inst: 'chime', g: .16, at: .3 }); feel('bu'); } else if (e.t === 'skill') { if (every('sk' + e.org, 200)) CRY[e.org](); } else if (e.t === 'brood') { snd('pop', { f: 180, g: .3 }); } else if (e.t === 'end') { G.at = G.pl ? G.at : 'end'; if (!G.pl) setTimeout(() => { if (G.S === S) finish(); }, JU.fast ? 0 : 900); }
}
const CRY = { LR: () => snd('whoosh', { g: .2, dur: .16 }), HT: () => snd('stamp', { g: .34, at: .28 }), PC: () => snd('rim', { g: .16, at: .16 }), SP: () => snd('coin', { g: .12, i: 1 }), LU: () => snd('whoosh', { g: .22, dur: .5, up: 1 }), KI: () => snd('drum', { f: 60, g: .5 }) };
function finish() {
  const S = G.S; if (G.ovId === 'end') return; G.at = 'end'; const win = S.won, lv = Object.keys(CORE.LEVEL), up = win && lv[lv.indexOf(S.level) + 1], sts = Object.keys(STAGE), nx = win && sts[sts.indexOf(S.stage) + 1], cnt = {}; if (win && !S.logged) { S.logged = true; db.wins[S.stage + '.' + S.level] = (db.wins[S.stage + '.' + S.level] || 0) + 1; save(); } G.made.forEach(m => { cnt[m.k] = Math.max(cnt[m.k] || 0, m.star); }); const ks = S.st.rx.filter(k => cnt[k]), rest = S.st.rx.filter(k => !known(k)), left = S.plan.find(p => !p.done);
  snd(win ? 'run' : 'gong', win ? { notes: [5, 7, 9, 10, 12, 14, 17], g: .16, gap: .09 } : { f: 82, g: .5, dur: 2 }); feel(win ? 'gong' : 'lose'); render();
  ov('end', `<h2>${win ? '마당을 지켰습니다' : `${S.wave + 1}째 물결에서 마당이 넘쳤습니다`}</h2><p class="lead">${[`잡은 도깨비 ${S.killed}`, `뽑기 ${S.pulls}번`, !win && left ? `다음에 놓을 처방 ${ORG[RX[left.k].org].han} ${RX[left.k].ge}` : ''].filter(Boolean).join(' · ')}</p>${ks.length ? `<ul class="made">${ks.map(k => `<li>${seal(RX[k].org)}<b>${RX[k].ge}</b><span class="gst">${stars(cnt[k])}</span>${songRow(k)}</li>`).join('')}</ul>` : '<p class="lead">아직 처방을 못 놓았습니다</p>'}<p class="fine">${rest.length ? `이름만 보고 놓아 본 처방 ${S.st.rx.length - rest.length} / ${S.st.rx.length}` : `${S.st.n}을 모두 이름만 보고 놓았습니다`}</p><div class="row end">${nx && !rest.length ? `<button class="big" data-act="stageGo" data-v="${nx}" data-k="nx">${STAGE[nx].n}으로</button><button class="btn" data-act="start" data-k="again">한 판 더</button>` : `<button class="big" data-act="start" data-k="again">한 판 더</button>${up ? `<button class="btn" data-act="harder" data-v="${up}" data-k="harder">${CORE.LEVEL[up].n}으로</button>` : ''}`}<button class="btn" data-act="book" data-k="ebook">처방 고리</button><button class="btn" data-act="home" data-k="home">처음으로</button></div>`);
}

// ---------- 첫 판 길잡이 ----------
const TUT = [
  { text: '뽑기를 누르세요. 길게 누르면 이어서 뽑힙니다', act: 'pull', el: () => $('pull'), done: S => S.ben[2] > 3 || S.hasOwn('LU', 2) },
  { text: '태백이 셋 넘게 모였습니다. 土 자리를 눌러 합치세요', act: 'merge', pad: 2, el: () => padBtn(2), done: S => S.hasOwn('LU', 2) > 0 },
  { text: '흰 독, 폐의 태연이 되었습니다. 이번에는 소부를 뽑으세요', act: 'pull', el: () => $('pull'), done: S => S.ben[1] > 3 || S.hasOwn('LU', 1) },
  { text: '火 자리를 눌러 소부 셋을 합치세요', act: 'merge', pad: 1, el: () => padBtn(1), done: S => S.hasOwn('LU', 1) > 0 },
  { text: '네 독이 다 모였습니다. 돌이 된 폐를 누르세요', act: 'org', el: () => orgBtn('LU'), done: S => S.star('LU+') > 0 },
];
function tutNext() { if (G.tut < 0) return; while (TUT[G.tut] && TUT[G.tut].done(G.S)) G.tut++; if (TUT[G.tut]) return; G.tut = -1; db.tut = true; save(); G.S.coins += 16; G.S.go(); banner('이제 도깨비가 옵니다'); toast('<span>독은 저절로 싸웁니다. 계속 뽑아서 다음 처방을 모으세요</span>', 'info', 5200); }
// 짚어 주는 손
function hand() { const h = $('hand'), p = G.pl, t = TUT[G.tut]; let e = null; if (G.S && $('ov').hidden && !SH.on) { if (G.at === 'place' && p && !p.busy && p.view === 0 && p.step !== 'done' && (G.tut >= 0 || p.no !== undefined)) e = padBtn(p.step === 'bu' ? RX[p.k].bu : RX[p.k].xi); else if (G.at === 'play' && t) e = t.el(); } if (!e) { h.hidden = true; return; } const r = e.getBoundingClientRect(); h.hidden = false; h.style.left = r.left + r.width * (r.width > r.height * 2 ? .88 : .56) + 'px'; h.style.top = r.top + r.height * .55 + 'px'; }

// ---------- 힌트: 손이 다음 수를 대신 둔다(틀은 games/kit/show.js) ----------
// 처방 하나를 놓을 때까지, 또는 엽전이 떨어질 때까지 까닭을 적으며 둔다. 놀이의 시간은 멈춰 있다
function hint() {
  if (!G.S || SH.on || !$('ov').hidden) return; if (G.at === 'place') return peek(); if (G.at !== 'play') return; $('hand').hidden = true;
  SH.start({ script: showMoves, done: () => { JU.rush = false; if (G.pl) { if (G.pl.step === 'done') closePlace(); else later(); } layout(); render(); PD.sync(); } });
}
async function showMoves(s) {
  const S = G.S, told = {}, first = k => !told[k] && (told[k] = true); let pulls = 0, sticks = 0;
  for (let n = 0; n < 40 && !S.over; n++) {
    const m = S.best(), g = S.goal(); if (!m) return s.say('엽전이 다 떨어졌습니다. 도깨비를 잡으면 다시 뽑을 수 있습니다', { at: $('gold') });
    if (m.a === 'brew') return showBrew(s, m.k);
    if (m.a === 'merge') {
      const e = m.e, r = m.k && RX[m.k], why = r ? `${ORG[r.org].han} ${r.ge}에 ${EL[e].han}의 흰 독이 있어야 하니 합칩니다` : '남는 것 셋도 합쳐서 흰 독으로 바꿉니다';
      if (r || first('spare')) await s.say(`<b>${BEN[e].ko}</b>${josa(BEN[e].ko, '이', '가').slice(-1)} 셋입니다. ${why}`, { at: padBtn(e), hand: padBtn(e) }); await s.press(padBtn(e), () => pad(e), !r);
    } else if (m.a === 'stick') { if (sticks > 3) return s.say('안 나올 때도 있습니다. 엽전이 모이면 다시 뽑으세요', { at: $('gold') }); if (first('stick')) await s.say('독 하나만 모자랍니다. <b>산통</b>은 비싸지만 흰 독이 잘 나옵니다', { at: $('stick'), hand: $('stick') }); sticks++; await s.press($('stick'), () => stick()); await s.rest(350); }
    else { if (pulls > 13) return s.say('이렇게 네 독이 모일 때까지 뽑고 합칩니다. 뽑기는 길게 누르면 이어집니다', { at: $('pull') }); if (first('pull')) await s.say(`${g ? `지금 모으는 것은 <b>${ORG[RX[g].org].han} ${RX[g].ge}</b>의 네 독입니다. ` : ''}엽전이 있으니 뽑습니다`, { at: $('goal').hidden ? $('pull') : [$('goal'), $('pull')], hand: $('pull') }); pulls++; await s.press($('pull'), () => pull(true), true); }
  }
}
async function showBrew(s, k) {
  const r = RX[k], me = ORG[r.org].el, w = RULE[sg(k)], o = orgBtn(r.org), name = `${ORG[r.org].han} ${r.ge}`, step = async (e, text) => { await s.say(text, { at: padBtn(e), hand: padBtn(e) }); await s.press(padBtn(e), () => pickPlace(e)); };
  await s.say(`네 독이 다 모였으니 <b>${name}</b>을 놓습니다`, { at: o, hand: o }); await s.press(o, () => openPlace(k, true)); await s.rest(500);
  await step(r.bu, `${ORG[r.org].han}의 자리는 ${EL[me].han}입니다. ${r.ge}은 <b>${w[0]}</b>를 채우니 ${EL[r.bu].han} 자리입니다`); await s.until(() => !G.pl || (G.pl.step === 'xi' && !G.pl.busy));
  await step(r.xi, `그리고 <b>${w[1]}</b>를 쏟으니 ${EL[r.xi].han} 자리입니다`); await s.until(() => !G.pl || G.pl.step === 'done'); await s.say(`${line(k)}. 이렇게 자리 둘만 고르면 됩니다`, { at: $('ask') });
}
// 처방을 놓다가 막히면: 맞는 자리를 알려 준다(별 하나로 친다)
function peek() { const p = G.pl; if (!p || p.busy || p.step === 'done' || p.view === 0) return; p.miss++; p.no = undefined; p.view = 0; feel('press'); aim(); layout(true); }
// 처방 놓기를 그만두고 마당으로. 독은 그대로 남는다
function later() { const p = G.pl; if (!p || p.step === 'done') return; leave(); G.at = G.S.over ? 'end' : 'play'; $('todo')._h = null; layout(true); music(); render(); PD.sync(); }

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; $('hand').hidden = true; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
function how() { ov('how', `<h2>놀이법</h2><div class="hw"><ol class="how"><li><img src="${IMG.b2}" alt=""><p><b>독을 뽑습니다.</b> 무엇이 나올지는 복불복. 뽑힌 독은 제 자리에서 저절로 싸웁니다.</p></li><li><img src="${IMG.wLU}" alt=""><p><b>같은 독 셋을 합칩니다.</b> 자리를 누르면 그 오행의 흰 독 하나가 됩니다. 흰 독은 장부마다 제 경의 혈입니다. 태백 셋이 폐의 태연이 되는 식입니다.</p></li><li><img src="${IMG.LU}" alt=""><p><b>돌이 된 장부를 깨웁니다.</b> 네 독이 모이면 장부를 누르고 채울 자리, 쏟을 자리 둘을 고릅니다.</p></li><li><img src="${IMG.sil}" alt=""><p><b>큰 도깨비는 처방으로만 낫습니다.</b> 虛는 正格, 實은 勝格. 마당에 서른이 차면 집니다.</p></li></ol><div><div class="two"><figure>${ringSvg('LU+')}<figcaption><b>正格</b> 한 칸 뒤 채우고 두 칸 뒤 쏟기</figcaption></figure><figure>${ringSvg('LU-')}<figcaption><b>勝格</b> 두 칸 뒤 채우고 한 칸 앞 쏟기</figcaption></figure></div><p class="lead">외울 것은 이 모양 둘입니다. 장부가 달라져도 고리를 돌리면 같은 모양입니다</p></div></div><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`); }
function book(k) {
  G.bk = k || G.bk || (G.S && G.S.goal()) || 'LU+'; const r = RX[G.bk], done = G.ovId === 'end' ? () => { G.ovId = ''; finish(); } : G.ovId === 'book' ? G.ovDone : null, s = sg(G.bk);
  ov('book', `<div class="bk"><div>${ringSvg(G.bk, { full: true })}</div><div class="det"><div class="seg2">${ORDER.map(o => `<button class="${o === r.org ? 'on' : ''}" data-act="bk" data-v="${o + s}" data-k="b${o}">${seal(o)}</button>`).join('')}</div><div class="seg">${['+', '-'].map(x => `<button class="${x === s ? 'on' : ''}" data-act="bk" data-v="${r.org + x}" data-k="bg${x}">${x === '+' ? '正格' : '勝格'}</button>`).join('')}</div><h3>${ORG[r.org].han} ${r.ge} <small>${ORG[r.org].ko} ${r.gek}</small></h3><p class="ln"><b>${r.ill}할 때</b>${RULE[s][0]} 채우고 ${RULE[s][1]} 쏟습니다</p>${songRow(G.bk)}<button class="btn" data-act="say" data-k="say">읽어 주기</button><p class="fine">한 자리에서 쓰는 혈은 늘 둘입니다. 위는 本穴이라 어느 장부나 빌려 쓰고, 아래는 제 경의 같은 오행 혈입니다</p></div></div><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`, done);
}
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => t.remove(), JU.fast ? 60 : ms || 2200); }
function banner(text, cls, sub) { document.querySelectorAll('.banner').forEach(b => b.remove()); const e = document.createElement('div'); e.className = 'banner ' + (cls || ''); e.innerHTML = `${text}${sub ? `<small>${sub}</small>` : ''}`; $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : sub ? 2200 : 1400); }

// ---------- 누르기 ----------
const ACT = {
  start: () => start(), stage: b => { db.stage = b.dataset.v; save(); segs(); keepFocus(b); }, stageGo: b => { db.stage = b.dataset.v; save(); start(); }, level: b => { db.level = b.dataset.v; save(); segs(); keepFocus(b); }, harder: b => { db.level = b.dataset.v; save(); start(); }, help: b => { db.help = b.dataset.v; save(); segs(); keepFocus(b); }, home: () => { $('ov').hidden = true; G.ovId = ''; G.ovDone = null; title(); }, how, book: () => book(), bk: b => { const k = b.dataset.k; book(b.dataset.v); keepFocus({ dataset: { k } }); }, say: () => read(line(G.bk)), close: ovClose,
  pull: () => pull(), stick, pad: b => pad(+b.dataset.e), tile: b => pickPlace(+b.dataset.e), org: b => org(b.dataset.id), which: b => { const k = b.dataset.v; $('ov').hidden = true; G.ovId = ''; openPlace(k); }, later, go: () => { if (G.pl && G.pl.step === 'done') closePlace(); }, hint, speed: () => { G.speed = G.speed === 1 ? 2 : 1; render(); },
  quit: () => ov('quit', '<h2>이 판을 그만둘까요?</h2><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="home" data-k="home">그만두기</button></div>'), sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, read: () => { db.read = !db.read; save(); toggles(); if (db.read) read('폐 정격, 태백 태연 보'); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
function keepFocus(b) { const e = document.querySelector(`[data-k="${b.dataset.k}"]`); if (e && document.body.classList.contains('keys')) e.focus(); PD.sync(); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (G.noClick) { G.noClick = false; if (b && b.dataset.act === 'pull') return; } if (!b || b.disabled) { if (G.pl && (G.pl.busy || G.pl.step === 'done')) G.skip = true; return; } JU.unlock(); music(); const a = b.dataset.act; if (!['pull', 'stick', 'pad', 'tile', 'org'].includes(a)) { snd('wood', { g: .22 }); feel('tap'); } if (ACT[a]) ACT[a](b, e); });
// 뽑기를 길게 누르면 이어서 뽑는다
const stopRep = () => { clearTimeout(G.rep); G.rep = null; };
document.addEventListener('pointerdown', e => { G.noClick = false; document.body.classList.remove('keys'); G.keyed = false; const b = e.target.closest && e.target.closest('#pull'); if (!b || b.disabled || e.button) return; JU.unlock(); stopRep(); const go = () => { if (G.at !== 'play') return stopRep(); G.noClick = true; if (pull(true)) G.rep = setTimeout(go, 170); else { stopRep(); if (G.S && G.S.coins < G.S.price()) deny('', $('gold')); } }; G.rep = setTimeout(go, 380); }, true);
for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, stopRep, true);

const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : $('scrGame');
const zoneOf = e => e.closest('#hud') ? 'hud' : e.closest('#bar') ? 'bar' : e.closest('#cells') ? 'yard' : e.closest('#ask') ? 'ask' : e.closest('.foot') ? 'foot' : e.closest('#stages') ? 'stages' : '', nameOf = e => e.id || e.dataset.k, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
// 처음 짚을 단추. 처방을 놓을 때는 답이 아닌 자리(내 자리에서 두 칸 앞)를 짚어 귀띔이 되지 않게 한다
function seatOf(ls) { if (!$('ov').hidden) return ls.find(e => e.classList.contains('opt')) || ls.find(e => e.classList.contains('big')) || ls[0]; if (!G.S) return ls.find(e => nameOf(e) === 'start') || ls[0]; if (G.pl) { if (G.pl.step === 'done') return ls.find(e => nameOf(e) === 'go') || ls[0]; if (G.pl.view === 2) return ls.find(e => e.classList.contains('tile')) || ls[0]; const e = (ORG[RX[G.pl.k].org].el + 2) % 5; return ls.find(b => nameOf(b) === 'p' + e) || ls[0]; } return ls.find(e => e.id === 'pull') || ls[0]; }
// 자판 화살표 · 컨트롤러 방향(d 1 왼 · 2 오 · 3 위 · 4 아래): 그쪽에 보이는 가장 가까운 단추로(장부 장기의 것과 같다)
function toward(cur, d) {
  const dx = [0, -1, 1, 0, 0][d], dy = [0, 0, 0, -1, 1][d], ls = buttons(), box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; }, p = box(cur), z = zoneOf(cur), from = G.trail; let best = null, bs = Infinity; if (from && from.to === nameOf(cur) && from.d === [0, 2, 1, 4, 3][d]) best = ls.find(e => nameOf(e) === from.at) || null;
  if (!best) for (const e of ls) { if (e === cur) continue; const q = box(e), f = (q.x - p.x) * dx + (q.y - p.y) * dy, s = dx ? Math.abs(q.y - p.y) : Math.abs(q.x - p.x), beside = s < (dx ? p.h + q.h : p.w + q.w) * .8, same = zoneOf(e) === z; if (f < 6) continue; if (!beside && s > f * (dx ? same ? 1.4 : .35 : 3)) continue; const off = dy ? Math.max(0, s - Math.max(p.w, q.w)) + s * .1 : s, k = (f + off * 1.5) * (beside ? 1 : 1 + s / f / 2) * (same ? .86 : zoneOf(e) === 'foot' ? 1.6 : 1) + (beside || s <= f * 1.4 ? 0 : 1e5); if (k < bs) { bs = k; best = e; } }
  G.trail = best && { at: nameOf(cur), to: nameOf(best), d }; return best;
}
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : seatOf(ls); if (to) to.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k], lo = k.toLowerCase(); document.body.classList.add('keys'); G.keyed = true; if (ar) { e.preventDefault(); return step(ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (G.ovId !== 'end') { e.preventDefault(); ovClose(); } } else if (G.pl) { e.preventDefault(); if (G.pl.step === 'bu' && !G.pl.busy && G.tut < 0) later(); else G.skip = true; } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (!G.S || !$('ov').hidden) return; if (G.pl) { if (lo === 'e' || k === 'ㄷ') hint(); else if ('1234'.includes(k)) { const t = $('ask').querySelectorAll('.tile')[+k - 1]; if (t) t.click(); } else if (k === ' ') { e.preventDefault(); if (G.pl.busy || G.pl.step === 'done') { if (G.pl.step === 'done') closePlace(); else G.skip = true; } } return; }
  if (k === ' ') { e.preventDefault(); JU.unlock(); music(); if (!e.repeat || every('rep', 150)) pull(e.repeat); } else if (lo === 'e' || k === 'ㄷ') hint(); else if (lo === 'd' || k === 'ㅇ') stick(); else if (lo === 's' || k === 'ㄴ') ACT.speed(); else if (lo === 'b' || k === 'ㅠ') book();
});
// Space 는 늘 뽑기다: 짚은 단추가 함께 눌리지 않게
document.addEventListener('keyup', e => { if (e.key === ' ' && G.S && $('ov').hidden) e.preventDefault(); });
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.pl ? 'p' + G.pl.k + G.pl.step + G.pl.view : 'g', pick: ls => seatOf(ls), zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote, move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? ACT.home : ovClose) : G.pl ? (G.pl.step === 'bu' && !G.pl.busy && G.tut < 0 ? later : PD.wait) : G.S ? ACT.quit : null,
  on: { x: () => { if (G.S && $('ov').hidden) pull(); }, y: () => { if (G.S && $('ov').hidden) stick(); }, zl: hint, zr: () => { if (G.S && $('ov').hidden) ACT.speed(); }, plus: () => { if (!$('ov').hidden) return; if (!G.S) start(); else if (G.pl && G.pl.step === 'done') ACT.go(); }, minus: () => { if (!$('ov').hidden) return; if (G.S && !G.pl) book(); else if (!G.S) how(); } },
});

// ---------- 한 장면 ----------
let camA = null, camB = null, camK = 0;
function layout(soft) {
  if (!st) return; const u = JU.unit(), tall = st.h > st.w, W = G.W, { RR, RP, PAD, HALF } = WORLD, low = !tall && (st.h < 470 || st.w < 760); W.shape(tall ? 1 : 1.24, tall ? Math.round(Math.max(1, Math.min(1.36, (st.h - 300 * u) / st.w * 1.08)) * 20) / 20 : 1); const ax = W.ax, az = W.az, R = RR + HALF + .15, z = RP + PAD + .2; let pad, box = { x0: -R * ax, x1: R * ax, z0: -R * az, z1: R * az, y0: 0, y1: .5 }, tilt = tall ? 60 : 43; const rect = id => $(id).getBoundingClientRect(), top = $('app').getBoundingClientRect().top;
  if (!G.S) { const m = $('scrTitle').querySelector('.mast').getBoundingClientRect(), s = $('scrTitle').querySelector('.sheet').getBoundingClientRect(); pad = { l: 8, r: 8, t: m.bottom - top + 2 * u, b: st.h - (s.top - top) + 2 * u }; box = { x0: -(R + .6) * ax, x1: (R + .6) * ax, z0: -(z + .4) * az, z1: z * az, y0: 0, y1: 1 }; tilt = tall ? 52 : 38; }
  else if (G.pl) { const q = rect('ask'), t = $('ask').querySelector('.q'), tb = t ? t.getBoundingClientRect().bottom - top : q.bottom - top; box = { x0: -z * ax, x1: z * ax, z0: -(RP + PAD) * az, z1: (z + .1) * az, y0: 0, y1: 1.6 }; pad = { l: 10, r: 10, t: tb + 14 * u, b: 14 * u }; }
  else { const g = $('goal'), gr = g.hidden ? null : g.getBoundingClientRect(), b = $('bar').offsetHeight, tr = rect('todo'); pad = tall ? { l: 4, r: 4, t: (gr ? gr.bottom - top : 46 * u) + 40 * u, b: b + 8 * u } : { l: 6 * u, r: gr ? st.w - gr.left + 4 * u : 8 * u, t: (low ? 44 : 84) * u, b: b + 8 * u }; $('todo').style.top = (tall || low) && gr ? gr.bottom - top + 6 * u + 'px' : ''; }
  const from = soft && !JU.fast && { pos: st.base.clone(), at: st.at.clone() }, f = st.fit(box, pad, tilt); st.look(f); place(); hand(); if (from) { camA = from; camB = f; camK = 0; st.look(from); } else camB = null;
}
let last = 0, seenGoal = 0;
function frame(dt, blank) {
  if (st.size()) layout(); S3.tick(dt); const S = G.S; let d = 0; if (camB) { camK = Math.min(1, camK + dt / .5); const k = S3.ease.io(camK); st.look({ pos: camA.pos.clone().lerp(camB.pos, k), at: camA.at.clone().lerp(camB.at, k) }); if (camK >= 1) camB = null; }
  if (S && G.at === 'play' && $('ov').hidden && !SH.on && !PD.held() && !document.hidden) { d = dt * G.speed; for (let q = d; q > 1e-4 && !S.over; q -= .05) S.step(Math.min(q, .05)); events(); if (S.count() >= CORE.K.cap * .75 && every('crowd', 2200)) { snd('drum', { f: 66, g: .4 }); feel('crowd'); } }
  if (S && G.at !== 'end') render(); const h = $('goal').hidden ? 0 : $('goal').offsetHeight; if (S && G.at === 'play' && Math.abs(h - seenGoal) > 1 && st.h > st.w) { seenGoal = h; layout(true); }
  G.W.step(d, dt); if (!blank) { st.draw(dt); G.W.ink(); }
}
function loop(t) { if (!window.MK_APP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx }); try { st = S3.stage($('cv'), { back: '#6c9a48', tilt: 43, keep: Q.has('keep'), env: .34, hemi: 1.2, sky: '#fff6e0', earth: '#8a7a4a' }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); IMG = S3.shots(st, [...ORDER.map(o => [o, [[PROPS.folk(o)]], [-.25, .85, 4.3]]), ['huh', [[PROPS.foe('huh')]], [-.2, .9, 4.3]], ['sil', [[PROPS.foe('sil')]], [-.2, .9, 4.3]], ...[0, 1, 2, 3, 4].map(e => ['b' + e, [[PROPS.ben(e)]], [-.2, 1.1, 4.3]]), ['wLU', [[PROPS.own('LU')]], [-.2, 1.3, 4.3]]], 148, '#241d22'); G.W = WORLD.make(st, $('ink'));
  if (document.fonts && document.fonts.load) { const h = Object.values(ORG).flatMap(o => [o.han, ...o.pts.map(p => p.han)]).join('') + EL.map(e => e.han).join('') + '虛實補瀉', k = Object.values(ORG).flatMap(o => [o.ko, o.skill, ...o.pts.map(p => p.ko)]).join('') + '허실채움쏟음한두칸앞뒤0123456789+×★'; document.fonts.load('900 16px "Noto Serif KR"', h).catch(() => {}); document.fonts.load('400 16px Jua', k).catch(() => {}); }      // 마당 위의 글(#ink)에만 나오는 글자는 미리 불러 둔다
  title(); if (Q.has('go')) start(); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); }); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => layout());
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.MK_APP = { G, skip, st: () => st, db: () => db, frame, start, title, render, pull, stick, pad, org, openPlace, pickPlace, closePlace, later, which, finish, book, how, hint, layout, ringSvg, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
