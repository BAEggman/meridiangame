/* 진천뢰 해체 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 폭탄은 world.js(WORLD), 대신 풀어 보이기는 hint.js. */
const $ = id => document.getElementById(id);
const { MER, POST, SET, COND, KIND, DEV, COL, LAP } = DATA, KEY = 'jincheon.v1', Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot; let st = null;
// mode 난이도 · done 맞춤으로 해체한 수 · pace 맞춤의 시간 배수 · xp 장치마다 익은 정도 · know 설명서 칸마다 안 보고 맞힌 수 · met 만나 본 장치 · total 해체한 수
let db = { v: 1, sound: true, music: true, buzz: true, aBelow: false, mode: 'fit', done: 0, pace: CORE.K.pace.first, xp: {}, know: {}, met: {}, total: 0, boom: 0, blind: 0 };
const G = { at: 'title', B: null, W: null, foc: null, sel: null, only: null, plan: null, demo: false, ovId: '', ovDone: null, page: 'thread', trail: null, wait: 0, sec: -1, ink: [], res: null };
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), tall = () => innerHeight > innerWidth, later = (ms, f) => { const B = G.B; if (JU.fast) return f(); setTimeout(() => { if (G.B === B) f(); }, ms); };
function load(d) { const take = o => { if (o && typeof o === 'object') db = Object.assign(db, o, { v: 1 }); }; try { take(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ } if (d && d.db) take(d.db); JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 글 속 한자에 독음 ----------
const LEX = {}; [...DATA.READ, ['絡穴', '낙혈'], ['原穴', '원혈'], ['郄穴', '극혈'], ['募穴', '모혈'], ['井穴', '정혈'], ['滎穴', '형혈'], ['兪穴', '수혈'], ['經穴', '경혈'], ['合穴', '합혈'], ['木火土金水', '목화토금수'], ['金水木火土', '금수목화토'], ['井滎兪經合', '정형수경합'], ['手', '수'], ['足', '족'], ['陰', '음'], ['陽', '양'], ['五行', '오행'], ['六經', '육경']].forEach(([h, k]) => { h = h.replace(/\s/g, ''); k = k.replace(/\s/g, ''); if (!LEX[h]) LEX[h] = k; HN.learn(h, k); });
const LEXR = new RegExp('(' + Object.keys(LEX).sort((a, b) => b.length - a.length).join('|') + '|[\\u3400-\\u9fff\\uf900-\\ufaff])', 'g');
const say = t => String(t).split(LEXR).map((w, i) => i % 2 ? HN.rb(w, LEX[w] || HN.RD[w] || '') : HN.esc(w)).join('');
const mer = m => HN.rb(MER[m].han, MER[m].ko), pair = f => HN.rb(f[0], f[1]);
const tagOf = w => w.tag === 'six' ? MER[w.m].six : w.tag === 'hour' ? MER[w.m].hour + '時' : MER[w.m].han, tagKo = w => w.tag === 'six' ? MER[w.m].sko : w.tag === 'hour' ? MER[w.m].hko + '시' : MER[w.m].ko;

// ---------- 음악: 낮은 줄 가락. 심지가 짧아지면 빨라지고 북이 붙는다 ----------
const TUNE = [[0, 0, 3, 0, 5, 0, 3, 0], [0, 0, 3, 0, 6, 5, 3, 0], [2, 0, 5, 0, 7, 0, 5, 0], [0, 0, 3, 5, 3, 0, 2, 0]];
const haste = () => G.at === 'play' && G.B && G.B.time ? 1 - G.B.left / G.B.time : 0;
function band(A, t, i) {
  const b = i % 8, bar = Math.floor(i / 8), m = TUNE[[0, 1, 0, 2, 0, 1, 3, 2][bar % 8]][b], h = haste(); if (m) { const f = JU.note(m - 3, true); JU.osc(A, t, { f: f * 1.01, f2: f, glide: .03, dur: .42, g: .05, a: .002, type: 'triangle' }); JU.osc(A, t, { f: f / 2, dur: .3, g: .03, a: .003 }); }
  if (b === 0 || (h > .5 && b === 4) || (h > .8 && b % 2 === 0)) JU.osc(A, t, { f: 110, f2: 52, glide: .06, dur: .2, g: .07 + h * .08, a: .002, drive: 1.7 }); if (h > .35 && b % 4 === 2) JU.nz(A, t, { f: 2100, dur: .04, g: .012 + h * .02, q: 1.1 });
  JU.bed.bpm = 250 + h * 170;
}
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 250); } else JU.bed.stop(); }

// ---------- 첫 화면 ----------
const FACTS = [...MER.flatMap(m => ['t' + m.i, 'm' + m.i, 'o' + m.i]), ...Object.entries(SET).flatMap(([k, s]) => s.list.map((_, i) => k + i)), ...COND.filter(c => c.t !== 'col' && c.t !== 'six').map(c => 'c' + c.id), ...MER.flatMap(m => [0, 1, 2, 3, 4].map(k => `s${m.i}_${k}`)), ...MER.flatMap(m => [0, 1, 2, 3].map(k => `u${m.i}_${k}`))];
const inked = id => (db.know[id] || 0) >= CORE.K.ink, inkN = () => FACTS.filter(inked).length, mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, hanN = n => ['', '하나', '둘', '셋', '넷'][n];
function title() {
  G.at = 'title'; G.foc = null; G.sel = null; G.demo = false; G.trail = null; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; $('ov').hidden = true; G.ovId = ''; $('hand').hidden = true; $('toast').innerHTML = ''; $('cells').innerHTML = '';
  G.B = CORE.bomb({ mods: CORE.KEYS.map(k => [k, 1]), time: 100, seed: 12, hour: 6 }); G.B.left = 88; G.W.build(G.B, tall()); G.W.sync(); segs(); toggles(); layout(); music(); PD.sync();
}
function segs() {
  $('segMode').innerHTML = Object.entries(CORE.MODE).map(([k, n]) => `<button class="${db.mode === k ? 'on' : ''}" data-act="mode" data-v="${k}" data-k="md${k}" aria-pressed="${db.mode === k}">${n}</button>`).join('');
  const p = CORE.plan(db), lv = p.mods.map(([k, l]) => `${DEV[k].n} ${l}단`).join(' · '); $('startText').textContent = db.mode === 'fit' ? db.done ? `${db.done + 1}번째 폭탄` : '첫 폭탄' : '시작';
  $('planNote').textContent = p.time ? `장치 ${hanN(p.mods.length)} (${lv}) · 심지 ${mmss(p.time)}` : '장치 하나, 심지에 불이 없는 연습 폭탄입니다. 풀 때마다 새 장치가 하나씩 붙습니다';
  $('solo').innerHTML = '하나만 연습(시간 없음)' + CORE.KEYS.map(k => `<button class="pill" data-act="solo" data-v="${k}" data-k="so${k}">${DEV[k].n} · ${DEV[k].what}</button>`).join('');
  $('record').textContent = db.total || inkN() ? `해체한 폭탄 ${db.total}개 · 설명서에서 지운 칸 ${inkN()} / ${FACTS.length}${db.blind ? ` · 설명서 없이 해체 ${db.blind}번` : ''}` : '';
}
function toggles() { document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기` : ''; }

// ---------- 폭탄 하나 ----------
function start(o = {}) {
  JU.unlock(); const plan = o.plan || CORE.plan(db, o.only), seed = o.seed || (Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e9) + 1); G.plan = plan; G.only = plan.only || null; G.B = CORE.bomb(Object.assign({ seed, know: db.know }, plan));
  Object.assign(G, { at: 'play', foc: null, sel: null, demo: false, ink: [], res: null, sec: -1, wait: G.B.time ? 1.5 : 0, trail: null }); document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('ov').hidden = true; G.ovId = ''; $('toast').innerHTML = ''; G.W.build(G.B, tall()); cells(); hud(); todo(); layout(); music(); PD.sync();
  const n = G.B.mods.length; banner(G.only ? `${DEV[G.only].n} 연습` : db.mode === 'fit' ? `${db.done + 1}번째 폭탄` : '폭탄', G.B.time ? `장치 ${hanN(n)} · 심지 ${mmss(G.B.time)}` : '시간은 안 갑니다'); snd('drum', { f: 74, g: .7 }); if (G.B.time) { snd('fire', { g: .3, at: .5 }); feel('forge'); } else feel('press');
  if (n === 1) later(700, () => { if (G.foc === null) focus(0); });
}
const mod = () => G.foc === null ? null : G.B.mods[G.foc], dev = () => G.foc === null ? null : G.W.devs[G.foc], live = () => G.at === 'play' && ($('ov').hidden);
function focus(i) {
  if (G.at !== 'play' || !G.B.mods[i]) return; const was = dev(); if (was && was.stopShow) was.stopShow(); G.foc = i; G.sel = null; G.trail = null; cells(); hud(); todo(); layout(true); snd('slide', { g: .2 }); feel('slide'); PD.sync(); wake();
  const D = mod(); if (!db.met[D.k] && !G.demo) { db.met[D.k] = 1; save(); toast(`새 장치 <b>${DEV[D.k].n}</b>: ${DEV[D.k].say}`, 'info', 5200); }
}
function wake() { const D = mod(), i = G.foc; if (D && D.k === 'pin' && !D.done && !G.demo) later(650, () => { if (G.foc === i && !G.demo && dev().play) dev().play(); }); }
function away() { const v = dev(); if (v && v.stopShow) v.stopShow(); G.foc = null; G.sel = null; G.trail = null; cells(); hud(); todo(); layout(true); snd('whoosh', { g: .12 }); PD.sync(); }

// 한 일을 규칙에 넘기고, 그 답을 그림 · 소리 · 글로 보인다
function act(i, a) {
  const B = G.B, D = B.mods[i], set0 = D.k === 'pin' && D.rounds[D.r] ? D.rounds[D.r].set : '', r = CORE.act(B, i, a); if (!r) return null; G.W.did(i, a, r);
  if (!G.demo) r.facts.forEach(f => { if (!r.ok) db.know[f] = 0; else if (!r.seen) { const n = Math.min(CORE.K.ink, (db.know[f] || 0) + 1); if (n === CORE.K.ink && !inked(f)) G.ink.push(f); db.know[f] = n; } });
  if (r.quiet) { if (a.t === 'flip') { snd('flip', { g: .3, up: D.up[a.m] }); feel('flip'); } else { snd('notch', { g: .2, k: 1 + a.w * .06 }); feel('notch'); } }
  else if (r.ok) {
    if (D.k === 'thread') { snd('clack', { g: .5 }); snd('pluck', { f: JU.note(5 + a.p % 12), g: .3, at: .05 }); feel('plug'); } else if (D.k === 'pin') { const x = SET[set0].list[D.order[set0][a.h]]; snd('snap', { g: .16 }); snd('chime', { f: JU.note(5 + D.order[set0][a.h]), g: .26 }); feel('prick'); void x; } else { snd('clack', { g: .6, f: 700 }); feel('haul'); }
    if (r.round && !r.solved) { snd('run', { notes: [5, 7, 9], g: .16, gap: .08, at: .25 }); } if (!G.demo) toast(say(r.why), 'good', D.k === 'pin' ? 1500 : 2600);
  } else { snd('steam', { g: .3 }); snd('thud', { g: .6 }); feel('vent'); JU.flash('#ff3d1a', { a: .22 }); const c = $('clock'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); toast(`<b>${B.free ? '틀림' : `실수 ${B.miss}`}</b>${say(r.why)}`, 'bad', 5200); }
  if (a.t !== 'flip' && a.t !== 'roll') G.sel = null;
  if (r.solved) { later(260, () => { snd('run', { notes: [5, 7, 9, 12], inst: 'chime', g: .2, gap: .07 }); feel('solved'); }); if (!r.won && !G.demo) later(1250, () => { if (G.foc === i && G.at === 'play') away(); }); }
  if (!G.demo) { save(); if (r.won) win(); else if (r.boom) boom(); }
  cells(); hud(); todo(); if (D.k === 'pin' && !r.solved && (!r.ok || r.round) && !G.demo && G.at === 'play') later(r.ok ? 1050 : 1300, () => { if (G.foc === i && !D.done && !D.n && !G.demo) dev().play(); }); PD.sync(); return r;
}
function pickCord(j) { G.sel = G.sel === j ? null : j; G.anew = true; snd('tick', { f: JU.note(7), g: .14 }); feel('grab'); cells(); todo(); PD.sync(); }
function plug(p) { const D = mod(); let j = G.sel; if (j === null) { const left = D.cords.map((w, i) => w.b === null ? i : -1).filter(i => i >= 0); if (left.length === 1) j = left[0]; else return deny('먼저 밑에서 실을 고르세요'); } G.anew = true; act(G.foc, { t: 'plug', c: j, p }); }
function mainAct() { const D = mod(); if (!D || D.done) return; if (D.k === 'pin') { if (dev().play) { D.n = 0; G.W.sync(G.foc); dev().play(); snd('tick', { g: .1 }); todo(); } } else if (D.k === 'lever') act(G.foc, { t: 'pull' }); else if (D.k === 'dial') act(G.foc, { t: 'open' }); }
function deny(t) { snd('thud', { g: .3 }); feel('deny'); toast(t, '', 1700); const e = $('todo'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
function closing() { G.res = CORE.grade(db, G.B, G.only); if (G.B.won && !G.only) { db.total++; if (!G.B.opened) db.blind++; } if (G.B.boom) db.boom++; save(); }
function win() { G.at = 'won'; closing(); later(700, () => { G.foc = null; cells(); layout(true); G.W.win(); banner('해체했습니다', G.B.time ? `심지가 ${mmss(G.B.left)} 남았습니다` : '', 'good'); snd('gong', { f: 131, g: .4, dur: 2 }); snd('run', { notes: [5, 7, 9, 10, 12, 14], g: .18, gap: .09, at: .1 }); feel('gong'); later(1900, result); }); }
function boom() { G.at = 'lost'; closing(); G.foc = null; cells(); todo(); $('ov').hidden = true; G.ovId = ''; layout(true); later(280, () => { G.W.boom(); JU.flash('#fff4d6', { a: 1, ms: 700 }); snd('blast', { g: .95 }); feel('boomBig'); banner('펑!', G.B.why === 'time' ? '심지가 다 탔습니다' : '실수가 셋이 되었습니다', 'bad'); later(2100, result); }); }
function result() {
  const B = G.B, R = G.res, kinds = Object.keys(R.now).filter(k => db.mode === 'fit' && R.now[k] !== R.was[k]), list = [...new Map(B.wrongs.map(w => [w.why, w])).values()];
  ov('end', `<h2>${B.won ? (B.opened ? '해체했습니다' : '설명서 없이 해체했습니다') : '터졌습니다'}</h2><div class="stat">${B.time ? `<div><b>${mmss(B.left)}</b>남은 심지</div>` : ''}<div><b>${B.miss}</b>실수</div><div><b>${B.opened}</b>설명서 편 횟수</div><div><b>${inkN()} / ${FACTS.length}</b>지운 칸${G.ink.length ? ` (+${G.ink.length})` : ''}</div></div>
    ${kinds.length ? `<div class="ups">${kinds.map(k => `<span class="${R.now[k] > R.was[k] ? 'up' : 'dn'}">${DEV[k].n} ${R.now[k]}단으로 ${R.now[k] > R.was[k] ? '오름' : '내림'}</span>`).join('')}</div>` : ''}${list.length ? `<ul class="wrongs">${list.slice(0, 6).map(w => `<li><small>${DEV[w.k].n}</small>${say(w.why)}</li>`).join('')}</ul>` : B.won ? '<p class="fine">틀린 것이 없습니다.</p>' : ''}
    <div class="row end"><button class="big" data-act="again" data-k="again">${G.only ? '한 번 더' : B.won ? '다음 폭탄' : '다시 도전'}</button><button class="btn" data-act="book" data-k="ebook">설명서 보기</button><button class="btn" data-act="home" data-k="home">처음으로</button></div>`);
}

// ---------- 머리줄 · 할 일 · 밑의 장치 ----------
function hud() {
  const B = G.B; if (!B) return; clock(); $('miss').innerHTML = B.free ? `틀린 것 ${B.miss}` : '실수 ' + Array.from({ length: CORE.K.miss }, (_, i) => `<i class="${i < B.miss ? 'x' : ''}">${i < B.miss ? '×' : ''}</i>`).join(''); $('miss').setAttribute('aria-label', `실수 ${B.miss}`);
  const need = B.mods.some(D => D.k === 'dial' && D.ask !== 'm'); $('hour').hidden = !need; if (need) $('hour').innerHTML = `새긴 시각 ${HN.rb(MER[B.hour].hour + '時', MER[B.hour].hko + '시')}`;
  const D = mod(), main = D && !D.done ? { pin: '차례 다시 보기', lever: '당기기', dial: '열기' }[D.k] : '';
  $('tabs').innerHTML = (B.mods.length > 1 && G.foc !== null ? `<button class="btn" data-act="away" data-k="away">폭탄 전체<kbd class="keyonly">Esc</kbd><kbd class="padonly">B</kbd></button>` : '') + (B.mods.length > 1 && G.foc !== null ? B.mods.map((d, i) => `<button class="btn${d.done ? ' done' : ''}${i === G.foc ? ' on' : ''}" data-act="focus" data-i="${i}" data-k="tab${i}">${DEV[d.k].n}${d.done ? ' ✓' : ''}<kbd class="keyonly">${i + 1}</kbd></button>`).join('') : '') + (main ? `<button class="btn main" data-act="main" data-k="main">${main}<kbd class="keyonly">Space</kbd><kbd class="padonly">Y</kbd></button>` : '');
}
function clock() { const B = G.B, t = B.time ? mmss(Math.ceil(B.left)) : '<small>시간 없음</small>', c = $('clock'); if (c._s !== t) { c.innerHTML = c._s = t; } c.classList.toggle('low', !!B.time && B.left < 60 && G.at === 'play'); }
function todo() {
  const D = mod(), e = $('todo'); let t = ''; if (G.at === 'play') {
    if (!D) t = G.B.mods.length > 1 ? `풀 장치를 누르세요 (${G.B.mods.filter(x => !x.done).length}개 남음)` : ''; else if (D.done) t = '풀렸습니다';
    else if (D.k === 'thread') { const w = G.sel === null ? null : D.cords[G.sel]; t = w ? `${say(tagOf(w))} 실의 <b>${w.a === null ? '시작' : '끝'}</b>을 꽂을 구멍을 누르세요` : D.lv === 1 ? '밑의 실을 끌어다 <b>다음 경락으로 넘어가는 자리</b>에 꽂으세요' : '실마다 <b>시작</b>을 먼저, <b>끝</b>을 나중에 꽂으세요'; }
    else if (D.k === 'pin') { const r = D.rounds[D.r]; t = `등에 뜬 차례대로 <b>${SET[r.set].n}</b> ${HN.rb(SET[r.set].han, SET[r.set].ko)}을 누르세요 (${D.n} / ${r.seq.length})`; }
    else if (D.k === 'lever') { const q = CORE.condOf(D.qs[D.q]); t = `<b>${say(q.say)}</b>만 올리고 당기세요 (${D.q + 1} / ${D.qs.length})`; }
    else { const K = HN.rb(KIND[D.kind].han, KIND[D.kind].ko), h = HN.rb(MER[G.B.hour].hour + '時', MER[G.B.hour].hko + '시'); t = D.ask === 'm' ? `${mer(D.m)}의 ${K}을 왼쪽부터 차례대로 맞추고 여세요` : `새긴 시각 ${h}의 경락${D.ask === 'pair' ? `과 ${say('表裏')} 짝인 경락` : D.ask === 'next' ? '의 다음 경락' : ''}을 찾아 ${K}을 맞추세요`; }
  }
  if (e._s !== t) { e.innerHTML = e._s = t; } tutor();
}
// 첫 폭탄의 길잡이: 설명서를 한 번 펴 보게 하고, 첫 실을 어디로 끌지 짚어 준다
function tutor() { const h = $('hand'), D = mod(), on = G.at === 'play' && !G.demo && !SH.on && $('ov').hidden && !db.done && db.mode === 'fit' && !G.only && D && D.k === 'thread' && !D.done && D.cords.filter(w => w.b === null).length === D.cords.length; G.tut = on ? G.B.opened ? 'cord' : 'book' : ''; if (!on) h.hidden = true; if (G.tut === 'book' && $('todo')._s !== 'tb') { $('todo').innerHTML = '먼저 <b>설명서</b>를 펴서 실마다 끝나는 자리를 보세요'; $('todo')._s = 'tb'; } }
function point() {
  const h = $('hand'); if (!G.tut) return; if (!$('ov').hidden) { h.hidden = true; return; } let e; if (G.tut === 'book') e = $('btnBook'); else { const n = CORE.next(G.B, G.foc); e = document.querySelector(`#cells [data-k="${G.sel !== null || performance.now() % 2600 > 1300 ? 'p' + n.a.p : 'w' + n.a.c}"]`); if (G.sel !== null && G.sel !== n.a.c) e = null; } if (!e) { h.hidden = true; return; }
  const r = e.getBoundingClientRect(); h.hidden = false; h.style.left = r.left + r.width * .5 + 'px'; h.style.top = r.top + r.height * .55 + 'px';
}
// 폭탄 위의 단추들
function cells() {
  const B = G.B, D = mod(), box = $('cells'); if (G.at !== 'play') { box.innerHTML = ''; G.cell = []; return; } let ls;
  if (!D) ls = B.mods.map((d, i) => Object.assign(G.W.well(i), { k: 'm' + i, cls: 'well' + (d.done ? ' done' : ''), act: 'focus', i, label: `${DEV[d.k].n} 장치${d.done ? ' 풀림' : ''}`, html: `<span><b>${DEV[d.k].n}</b> ${d.done ? '풀림 ✓' : DEV[d.k].what}</span>` }));
  else ls = D.done ? [] : G.W.cells(G.foc).map(c => Object.assign(c, { cls: `hx ${c.kind}${c.kind === 'cord' && c.j === G.sel ? ' sel' : ''}${c.ok ? ' lock' : ''}`, act: 'cell' }));
  G.cell = ls; box.innerHTML = ls.map(c => `<button class="${c.cls}" data-act="${c.act}" data-k="${c.k}"${c.i !== undefined ? ` data-i="${c.i}"` : ''} aria-label="${c.label}">${c.html || ''}</button>`).join('') + (D && D.k === 'pin' ? '<i class="mk" hidden></i>' : D && D.k === 'lever' ? '<i class="mk" hidden></i>' : ''); place(); seat(true);
}
const spotPx = c => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const sx of [-.5, .5]) for (const sz of [-.5, .5]) { const p = st.px(c.x + sx * c.w, c.y || 0, c.z + sz * c.d); l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); b = Math.max(b, p.y); } return `left:${l.toFixed(1)}px;top:${t.toFixed(1)}px;width:${(r - l).toFixed(1)}px;height:${(b - t).toFixed(1)}px`; };
function place() { if (!G.cell) return; const bs = $('cells').children; G.cell.forEach((c, i) => { if (bs[i]) bs[i].style.cssText = spotPx(c); }); const m = $('cells').querySelector('.mk'), v = dev(); if (m && v) { m.hidden = false; m.style.cssText = 'position:absolute;pointer-events:none;' + spotPx(v.D.k === 'pin' ? { x: v.x, z: v.z, w: 1.3, d: 1.3, y: .2 } : { x: v.x, z: v.z - 1.2, w: 4, d: .84, y: .1 }); } }
const cellOf = b => G.cell && G.cell.find(c => c.k === b.dataset.k);
function press(b, e) {
  const c = cellOf(b), D = mod(); if (!c || !D) return; if (c.kind === 'cord') return pickCord(c.j); if (c.kind === 'post') return plug(c.p); if (c.kind === 'hole') return act(G.foc, { t: 'press', h: c.h }); if (c.kind === 'flip') return act(G.foc, { t: 'flip', m: c.m }); if (c.kind === 'pull') return act(G.foc, { t: 'pull' }); if (c.kind === 'open') return act(G.foc, { t: 'open' });
  if (c.kind === 'wheel') { const r = b.getBoundingClientRect(); act(G.foc, { t: 'roll', w: c.w_, d: e && e.clientY && e.clientY < r.top + r.height * .42 ? -1 : 1 }); }
}

// ---------- 설명서 ----------
const mc = (id, html) => inked(id) ? `<button class="mc inked" data-act="scrape" data-id="${id}" data-k="x${id}" aria-label="지운 칸, 누르면 다시 보입니다"></button>` : `<span class="mc${db.know[id] ? ' once' : ''}">${html}</span>`;
const PAGE = {
  thread() {
    const deep = G.at === 'title' || (G.B.mods.find(D => D.k === 'thread') || {}).lv > 2, top = (G.B.mods.find(D => D.k === 'thread') || {}).lv > 3;
    return `<p class="rule">실 하나가 경락 하나입니다. 유주는 <b>가슴 → 손끝 → 얼굴 → 발끝 → 가슴</b>으로 돌고, 이렇게 세 바퀴를 돕니다. 실은 앞 경락이 끝난 자리에서 <b>시작</b>하고, 칸에 적힌 자리에서 <b>끝</b>나 다음 칸으로 넘어갑니다.</p>
      <div class="g12"><span class="hd">차례</span>${['손끝', '얼굴', '발끝', '가슴'].map((a, i) => `<span class="hd">${a}에서 끝남 · ${pair(COL[i])}</span>`).join('')}${LAP.map((l, r) => `<span class="lap">${l}</span>` + [0, 1, 2, 3].map(c => { const m = MER[r * 4 + c]; return `<div class="cel bar5" style="--h:${m.hue}"><span class="nm">${mer(m.i)}</span><span class="to">${mc('t' + m.i, POST[m.i].say)}</span>${top ? `<small>${HN.rb(m.six, m.sko)}${inked('o' + m.i) ? '' : HN.rb(m.hour + '時', m.hko + '시')}</small>` : ''}</div>`; }).join('')).join('')}</div>
      ${deep ? `<p class="note">${say('가짜 구멍: 少商(엄지손가락) · 中衝(가운뎃손가락) · 厲兌(둘째 발가락) · 足竅陰(넷째 발가락)은 경락이 끝나는 혈이지만, 다음 경락으로 넘기는 가지는 위에 적힌 자리로 갑니다.')}</p>` : ''}`;
  },
  pin() { return `<p class="rule">가운데 등에 글자가 차례로 뜹니다. <b>뜬 차례대로</b> 맞는 혈을 누릅니다. 틀리면 그 차례를 처음부터 다시 합니다.</p><div class="sets">${Object.entries(SET).map(([k, s]) => `<section><h3>${HN.rb(s.han, s.ko)}${s.n}</h3>${s.list.map((r, i) => `<p class="pr"><span>${HN.rb(r[0], r[1])}</span><em>→</em>${mc(k + i, HN.rb(r[2], r[3]))}</p>`).join('')}</section>`).join('')}</div>`; },
  lever() {
    const row = c => `<p><span>${c.han ? `${HN.rb(c.han, c.ko)}${c.mean ? ` ${c.mean}` : ''}${c.t === 'own' ? `${say('을 是主')}` : ''}` : c.big.replace('\n', ' ')}</span>${mc('c' + c.id, c.t === 'own' && c.also ? say(c.also) : c.set.length > 4 ? say(c.also) : c.set.map(mer).join('·'))}</p>`;
    return `<p class="rule">종이에 적힌 경락의 스위치만 올리고 손잡이를 당깁니다. 두 가지가 적혀 있으면 <b>둘 다 맞는 것만</b> 올립니다.</p><div class="lev"><div><div class="t34">${COL.map((c, i) => `<div class="hd">${pair(c)}${mc('cway' + i, c[2])}</div>`).join('')}${MER.map(m => `<div class="cel bar5" style="--h:${m.hue}"><span class="nm">${mer(m.i)}</span>${mc('m' + m.i, HN.rb(m.six.slice(1), m.sko.slice(1)))}</div>`).join('')}</div></div><div><div class="cond">${COND.filter(c => ['gb', 'row', 'org', 'own'].includes(c.t)).map(row).join('')}</div><p class="note">다리 안쪽은 복사뼈 위 8촌 아래에서만 ${say('肝')}이 앞, ${say('脾')}가 가운데로 바뀝니다.</p></div></div>`;
  },
  dial() {
    const S = KIND.su.slot, U = KIND.tk.slot, tr = (m, a) => `<tr class="${m.i % 2 ? '' : 'pr2'}" style="--h:${m.hue}"><td class="nm">${mer(m.i)}</td>${a}</tr>`, su = m => `<td>${mc('o' + m.i, HN.rb(m.hour + '時', m.hko + '시'))}</td>${S.map((_, k) => `<td>${mc(`s${m.i}_${k}`, pair(DATA.SU[m.i][k]))}</td>`).join('')}`, tk = m => U.map((_, k) => `<td class="${k ? '' : 'gap'}">${mc(`u${m.i}_${k}`, pair(DATA.TK[m.i][k]))}</td>`).join('');
    const h1 = `<th></th><th>시각</th>${S.map(s => `<th>${pair(s)}</th>`).join('')}`, h2 = U.map((s, k) => `<th class="${k ? '' : 'gap'}">${pair(s)}</th>`).join('');
    const more = `<p class="note">${say('五行')}: ${say('陰經은 木火土金水, 陽經은 金水木火土')} 차례입니다. ${say('主治')}: ${KIND.su.ill.map(([h, k], i) => `${pair(S[i])} ${HN.rb(h.replace('\n', ''), k.replace('\n', ''))}`).join(' · ')}</p>`;
    return `<p class="rule">바퀴를 돌려 그 경락의 혈을 맞추고 엽니다. 굵은 줄 사이의 두 경락이 ${say('表裏')} 짝입니다.</p>${tall() ? `<table class="wide"><tr>${h1}</tr>${MER.map(m => tr(m, su(m))).join('')}</table>${more}<table class="wide"><tr><th></th>${h2}</tr>${MER.map(m => tr(m, tk(m))).join('')}</table>` : `<table class="wide"><tr>${h1}${h2}</tr>${MER.map(m => tr(m, su(m) + tk(m))).join('')}</table>${more}`}`;
  },
};
function book(k) {
  const first = G.ovId !== 'book', D = mod(); if (first && G.at === 'play') { if (D) k = k || D.k; const i = D ? G.foc : -1; CORE.open(G.B, i); if (dev() && dev().stopShow) dev().stopShow(); } G.page = k || G.page; if (!first && G.at === 'play') { const i = G.B.mods.findIndex(d => d.k === G.page && !d.done); if (i >= 0) { G.B.mods[i].looked = true; if (i !== G.foc) G.B.mods[i].opened++; } }
  const back = G.ovId === 'end' || G.bkEnd ? (G.bkEnd = true, () => { G.bkEnd = false; result(); }) : null; snd('paper', { g: .35 }); feel('page');
  const ks = CORE.KEYS; ov('book', `<div class="bkhead">${ks.map(x => `<button class="tb${x === G.page ? ' on' : ''}" data-act="page" data-v="${x}" data-k="pg${x}">${DEV[x].n}</button>`).join('')}<span class="sp"></span><span class="cnt">지운 칸 ${inkN()} / ${FACTS.length}</span><button class="btn" data-act="close" data-k="close">덮기<kbd class="keyonly">R</kbd><kbd class="padonly">X</kbd></button></div><div class="pg">${PAGE[G.page]()}<p class="note">검게 지운 칸은 설명서를 안 펴고 두 번 맞힌 것입니다. 누르면 ${G.at === 'play' && G.B.time ? `심지 ${CORE.K.peek}초를 쓰고 ` : ''}다시 보입니다.</p></div>`, back, !first); $('ov').classList.toggle('free', G.at !== 'play');
}
function scrape(id) { db.know[id] = 0; save(); if (G.at === 'play' && G.B.time) { G.B.left = Math.max(1, G.B.left - CORE.K.peek); G.B.scraped++; clock(); } snd('brush', { g: .3 }); feel('ink'); const y = $('ovBody').scrollTop; book(G.page); $('ovBody').scrollTop = y; }

// ---------- 창 ----------
function ov(id, html, done, stay) { G.ovId = id; G.ovDone = done || null; $('ov').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('hand').hidden = true; if (!stay) { $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); } PD.sync(); }
function ovClose() { const f = G.ovDone, was = G.ovId; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); else if (was === 'book' && G.at === 'play') { snd('paper', { g: .25 }); $('todo')._s = ''; todo(); wake(); } PD.sync(); seat(); }
function how() { ov('how', `<h2>놀이법</h2><ul class="how"><li><b>목표</b><span>심지가 다 타기 전에 폭탄에 달린 장치를 모두 풉니다. 장치를 누르면 가까이 갑니다.</span></li><li><b>실수</b><span>틀리면 김이 새면서 심지가 더 빨리 탑니다. 세 번 틀리면 터집니다.</span></li><li><b>설명서</b><span>답은 모두 설명서에 있습니다. 펴 보는 동안에도 심지는 탑니다. 안 펴고 두 번 맞힌 칸은 검게 지워집니다.</span></li>${CORE.KEYS.map(k => `<li><b>${DEV[k].n}</b><span>${DEV[k].say}. (${DEV[k].what})</span></li>`).join('')}<li><b>힌트</b><span>손이 장치를 대신 풀어 보이면서 까닭을 적어 줍니다. 그동안 심지는 멈추고, 끝나면 하던 그대로 돌아옵니다.</span></li></ul><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`); }
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html; const b = $('toast'); if (cls === 'bad' || cls === 'good') b.querySelectorAll('.good,.bad').forEach(x => x.remove()); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: 10 }); setTimeout(() => t.remove(), JU.fast ? 400 : ms || 2200); }
function banner(text, sub, cls) { document.querySelectorAll('.banner').forEach(b => b.remove()); const e = document.createElement('div'); e.className = 'banner ' + (cls || ''); e.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : 1700); }

// ---------- 누르기 · 끌기 ----------
const ACT = {
  start: () => start(), solo: b => start({ only: b.dataset.v }), again: () => start(G.only ? { only: G.only } : {}), home: () => title(), mode: b => { db.mode = b.dataset.v; save(); segs(); PD.sync(); }, how, book: () => { if (G.ovId === 'book') ovClose(); else book(); }, page: b => book(b.dataset.v), scrape: b => scrape(b.dataset.id), close: ovClose, hint, focus: b => { const i = +b.dataset.i; if (i !== G.foc) focus(i); }, away, main: mainAct, cell: press,
  quit: () => ov('quit', '<h2>이 폭탄을 그만둘까요?</h2><p class="lead">묻는 동안 심지는 멈춰 있습니다</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="home" data-k="home">그만두기</button></div>'),
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (G.noClick) { G.noClick = false; return; } if (!b || b.disabled) { if (G.ovId === 'book' && e.target.id === 'ov') ovClose(); else if (G.sel !== null && live()) { G.sel = null; cells(); todo(); } return; } JU.unlock(); music(); const a = b.dataset.act; if (!['cell', 'focus', 'away', 'book', 'page', 'scrape', 'main'].includes(a)) { snd('wood', { g: .22 }); feel('tap'); } if (ACT[a]) ACT[a](b, e); });
let grab = null; const ray = new THREE.Raycaster(), planeOf = y => new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), hit = new THREE.Vector3();
const ground = (x, y, h) => { ray.setFromCamera(new THREE.Vector2(x / st.w * 2 - 1, 1 - y / st.h * 2), st.cam); return ray.ray.intersectPlane(planeOf(h), hit) ? { x: hit.x, z: hit.z } : null; };
$('cells').addEventListener('pointerdown', e => { G.noClick = false; const b = e.target.closest('.hx'), c = b && cellOf(b); if (!c || !e.isPrimary || e.button || G.at !== 'play' || (c.kind !== 'cord' && c.kind !== 'wheel') || c.ok) return; const r = b.getBoundingClientRect(); grab = { c, x: e.clientX, y: e.clientY, y0: e.clientY, p: e.pointerId, on: false, face: r.height * .62, post: -1 }; });
document.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.p) return; const { c } = grab; if (!grab.on) { if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7 * JU.unit()) return; grab.on = true; if (c.kind === 'cord') { G.sel = c.j; snd('tick', { f: JU.note(7), g: .14 }); feel('grab'); todo(); document.body.style.cursor = 'grabbing'; } }
  if (c.kind === 'cord') { const g = ground(e.clientX, e.clientY, .45), q = g && G.W.local(G.foc, g.x, g.z), v = dev(); if (!q || !v || !v.drag) return; v.drag(c.j, q.x, q.z); const n = v.near(q.x, q.z); if (n !== grab.post) { grab.post = n; v.mark(n); document.querySelectorAll('.hx.post.hot').forEach(x => x.classList.remove('hot')); const h = document.querySelector(`#cells [data-k="p${n}"]`); if (h) { h.classList.add('hot'); feel('tick'); } } }
  else { const D = mod(), F = D.wheels[c.w_].faces.length; let dy = e.clientY - grab.y0; while (Math.abs(dy) > grab.face * .55) { const s = dy < 0 ? 1 : -1; act(G.foc, { t: 'roll', w: c.w_, d: s }); grab.y0 -= s * grab.face; dy = e.clientY - grab.y0; } if (dev() && dev().slip && JU.fast === false) dev().slip(c.w_, dy / grab.face * Math.PI * 2 / F); }
});
const letGo = e => { if (!grab || e.pointerId !== grab.p) return; const g = grab; grab = null; document.body.style.cursor = ''; if (!g.on) return; G.noClick = true; setTimeout(() => { G.noClick = false; }, 60); const v = dev(); if (!v) return; if (g.c.kind === 'wheel') { v.did({ t: 'roll', w: g.c.w_, d: 0 }, { ok: true, quiet: true }); return; } v.mark(-1); if (e.type === 'pointerup' && g.post >= 0) plug(g.post); else { G.sel = null; v.sync(); cells(); todo(); } };
document.addEventListener('pointerup', letGo); document.addEventListener('pointercancel', letGo);
$('cells').addEventListener('wheel', e => { const b = e.target.closest('.hx'), c = b && cellOf(b); if (!c || c.kind !== 'wheel' || c.ok) return; e.preventDefault(); const t = performance.now(); if (t - (G.wh || 0) < 90) return; G.wh = t; act(G.foc, { t: 'roll', w: c.w_, d: e.deltaY > 0 ? 1 : -1 }); }, { passive: false });

const rootEl = () => !$('ov').hidden ? $('ovBody') : G.at === 'title' ? $('scrTitle') : $('scrGame');
const zoneOf = e => e.closest('#hud') ? 'hud' : e.closest('#tabs') ? 'tabs' : e.closest('#cells') ? (e.classList.contains('cord') ? 'cord' : 'cell') : e.closest('.foot') ? 'foot' : e.closest('.bkhead') ? 'bkhead' : '', nameOf = e => e.id || e.dataset.k, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
const seatOf = ls => { if (!$('ov').hidden) return ls.find(e => e.classList.contains('big')) || ls.find(e => e.classList.contains('on')) || ls[0]; if (G.at === 'title') return ls.find(e => nameOf(e) === 'start') || ls[0]; const D = mod(), c = ls.filter(e => e.closest('#cells')); if (!D) return c.find(e => !e.classList.contains('done')) || c[0] || ls[0]; const w = D.k === 'thread' && G.sel !== null && D.cords[G.sel]; return (w ? c.find(e => nameOf(e) === 'p' + (w.a === null ? 3 : w.a)) : D.k === 'thread' ? c.find(e => e.classList.contains('cord')) : null) || c[0] || ls.find(e => nameOf(e) === 'away') || ls[0]; };
let kept = '';
function seat(redrawn) { const anew = G.anew; G.anew = false; if (!document.body.classList.contains('keys')) return; const ls = buttons(), a = document.activeElement; if (!anew && a && a.isConnected && ls.includes(a)) return; const e = (redrawn && !anew && ls.find(x => nameOf(x) === kept)) || seatOf(ls); if (e) e.focus(); }
// 자판 화살표 · 컨트롤러 방향(d 1 왼 · 2 오 · 3 위 · 4 아래): 그쪽에 보이는 가장 가까운 단추로. 다이얼 바퀴에서는 위아래가 돌리기다
function toward(cur, d) {
  const w = cur.classList.contains('wheel') && cellOf(cur); if (w && !w.ok && d > 2) { act(G.foc, { t: 'roll', w: w.w_, d: d === 4 ? 1 : -1 }); return document.querySelector(`#cells [data-k="${w.k}"]`); }
  const dx = [0, -1, 1, 0, 0][d], dy = [0, 0, 0, -1, 1][d], ls = buttons(), box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; }, p = box(cur), z = zoneOf(cur), from = G.trail; let best = null, bs = Infinity; if (from && from.to === nameOf(cur) && from.d === [0, 2, 1, 4, 3][d]) best = ls.find(e => nameOf(e) === from.at) || null;
  if (!best) for (const e of ls) { if (e === cur) continue; const q = box(e), f = (q.x - p.x) * dx + (q.y - p.y) * dy, s = dx ? Math.abs(q.y - p.y) : Math.abs(q.x - p.x), beside = s < (dx ? p.h + q.h : p.w + q.w) * .8, same = zoneOf(e) === z; if (f < 6) continue; if (!beside && s > f * (dx ? same ? 1.4 : .35 : 3)) continue; const off = dy ? Math.max(0, s - Math.max(p.w, q.w)) + s * .1 : s, k = (f + off * 1.5) * (beside ? 1 : 1 + s / f / 2) * (same ? .86 : zoneOf(e) === 'foot' ? 1.6 : 1) + (beside || s <= f * 1.4 ? 0 : 1e5); if (k < bs) { bs = k; best = e; } }
  G.trail = best && { at: nameOf(cur), to: nameOf(best), d }; return best;
}
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : seatOf(ls); if (to) { to.focus(); kept = nameOf(to); } }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || SH.on) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k], lo = k.toLowerCase(); document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(ar); }
  if (G.ovId === 'book' && (lo === 'r' || k === 'ㄱ' || k === 'Escape')) { e.preventDefault(); return ovClose(); }
  if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); if (!$('ov').hidden) { if (G.ovId !== 'end') ovClose(); } else if (G.sel !== null) { G.sel = null; cells(); todo(); } else if (G.at === 'play') { if (G.foc !== null && G.B.mods.length > 1) away(); else ACT.quit(); } return; }
  if (!live()) return; if (k === ' ') { e.preventDefault(); if (!e.repeat) mainAct(); } else if ('1234'.includes(k)) { if (G.B.mods[+k - 1] && +k - 1 !== G.foc) focus(+k - 1); } else if (lo === 'r' || k === 'ㄱ') { e.preventDefault(); book(); } else if (lo === 'e' || k === 'ㄷ') hint();
});
document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.k) kept = nameOf(e.target); });
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
const hop = d => { if (!live()) return; const n = G.B.mods.length; for (let j = 1; j <= n; j++) { const i = ((G.foc === null ? (d > 0 ? -1 : 0) : G.foc) + d * j + n * 2) % n; if (!G.B.mods[i].done && i !== G.foc) return focus(i); } };
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId + (G.ovId === 'book' ? G.page : '') : G.at === 'title' ? 't' : `g${G.at}${G.foc}${G.sel === null ? '' : 's'}`, pick: ls => seatOf(ls), zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? ACT.home : ovClose) : G.at === 'title' ? null : G.sel !== null ? () => { G.sel = null; cells(); todo(); PD.sync(); } : G.at !== 'play' ? PD.wait : G.foc !== null && G.B.mods.length > 1 ? away : ACT.quit,
  on: { x: () => { if (G.ovId === 'book') ovClose(); else if (G.at === 'title' || live()) book(); }, y: () => { if (live()) mainAct(); }, l: () => { if (G.ovId === 'book') turn(-1); else hop(-1); }, r: () => { if (G.ovId === 'book') turn(1); else hop(1); }, zl: () => { if (live()) hint(); }, plus: () => { if ($('ov').hidden) { if (G.at === 'title') start(); } else if (G.ovId === 'end') ACT.again(); }, minus: () => { if ($('ov').hidden) how(); } },
});
const turn = d => { const ks = CORE.KEYS; book(ks[(ks.indexOf(G.page) + d + 4) % 4]); };

// ---------- 한 장면 ----------
let camA = null, camB = null, camK = 0, camN = null, swing = 0;
function layout(soft) {
  if (!st || !G.W.B) return; const u = JU.unit(), T = tall(); let pad, tilt, box;
  if (G.at === 'title') { box = G.W.area(); tilt = T ? 60 : 50; const m = $('scrTitle').querySelector('.mast').getBoundingClientRect(), s = $('scrTitle').querySelector('.sheet').getBoundingClientRect(); pad = { l: 14, r: 14, t: Math.min(m.bottom + 4 * u, st.h * .3), b: Math.max(8, st.h - s.top - 26 * u) }; }
  else { const low = st.h < 470 && !T, bar = SH.on ? document.getElementById('showBar').offsetHeight + 6 * u : 0, top = $('todo').offsetHeight + $('todo').offsetTop; box = G.W.area(G.foc); tilt = G.foc === null ? T ? 66 : 62 : T ? 76 : 70; pad = { l: 8, r: low ? 96 : 8, t: Math.max(top, (T ? 134 : low ? 76 : 96) * u) + 6 * u, b: bar || (low ? 8 : (T ? 122 : 56) * u) }; if (T && !SH.on) { const w = st.w - 16, need = w * (box.z1 - box.z0) / (box.x1 - box.x0), room = st.h - pad.t - pad.b; if (room > need * 1.12) pad.b += (room - need * 1.12) * .45; } }
  const from = soft && !JU.fast && { pos: st.base.clone(), at: st.at.clone() }, f = st.fit(box, pad, tilt); st.look(f); camN = f; place(); if (from) { camA = from; camB = f; camK = 0; st.look(from); place(); } else camB = null;
}
let last = 0, wasTall = null;
function frame(dt, blank) {
  if (st.size()) { if (wasTall !== null && wasTall !== tall() && G.B) { G.W.build(G.B, tall()); if (G.at === 'play') cells(); } layout(); } wasTall = tall(); S3.tick(dt);
  if (camB) { camK = Math.min(1, camK + dt / .42); const k = S3.ease.io(camK); st.look({ pos: camA.pos.clone().lerp(camB.pos, k), at: camA.at.clone().lerp(camB.at, k) }); if (camK >= 1) camB = null; place(); }
  else if (G.at === 'title' && camN && !JU.calm && !JU.fast) { swing += dt; const p = camN.pos.clone(); p.x += Math.sin(swing * .32) * 2.4; st.look({ pos: p, at: camN.at }); }
  const B = G.B; if (B && G.at === 'play' && !G.demo && !SH.on && (G.ovId === 'book' || $('ov').hidden) && !PD.held() && !document.hidden) { if (G.wait > 0) G.wait -= dt; else if (B.time) { if (CORE.tick(B, dt)) boom(); else tickSound(B); } }
  if (B && B.time) G.W.burn(1 - B.left / B.time); G.W.step(dt); if (G.tut) point(); if (!blank) st.draw(dt);
}
function tickSound(B) { const s = Math.ceil(B.left); if (s === G.sec) return; G.sec = s; clock(); const hot2 = s <= 30; snd('clack', { g: hot2 ? .16 : .05, f: s % 2 ? 1250 : 1050 }); if (s % 3 === 0) snd('hiss', { g: .02 + haste() * .02, i: s, crack: s % 2 }); if (hot2) { snd('drum', { f: 62, g: .3 }); feel('heart'); } if (s === 60 || s === 30) { snd('kkwaeng', { g: .2 }); toast(`심지가 ${s}초 남았습니다`, 'info', 1800); } }
function loop(t) { if (!window.MK_APP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx }); try { st = S3.stage($('cv'), { back: '#17110d', tilt: 60, fov: 30, keep: Q.has('keep'), env: .55, hemi: .95, sky: '#ffe9c8', earth: '#4a3024', sun: '#ffe2b0', sunk: 2.3 }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead" style="color:#fff;padding:40px;text-align:center">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); G.W = WORLD.make(st); G.W.onLamp = (set, x) => { snd('chime', { f: JU.note(5 + x), g: .24 }); feel('tick'); }; G.W.onShown = () => { todo(); }; PROPS.fonts(); title(); if (Q.has('go')) start(); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); }); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => layout());
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.MK_APP = { G, skip, st: () => st, db: () => db, frame, start, title, focus, away, act, pickCord, plug, mainAct, book, result, how, hint, layout, cells, hud, todo, toward, nameOf, FACTS, inked, say, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
