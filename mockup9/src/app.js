/* 사기꾼 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 화면은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const { ORDER, M, P, LUO, INN, SIXX, EIGHT, GROW, DEEP, HOUR, HOURK, TALK } = DATA, KEY = 'sagikkun.v1';
// level 난이도 · tut 첫 연습을 마쳤나 · wins · best 난이도마다 이긴 판과 가장 적게 진행된 처방 · miss 틀린 것(n:혈 · s:병증 · r:길). 틀린 혈은 다음 판에 더 자주 온다
let db = { v: 1, sound: true, music: true, buzz: true, aBelow: false, level: 'mid', tut: false, runs: 0, wins: {}, best: {}, miss: {} };
const G = { S: null, at: 'title', sel: null, hot: null, grow: false, tab: 0, pick: null, pause: false, speed: 1, tut: -1, ovId: '', ovDone: null, news: [], newsT: 0, got: [], told: {}, demo: null, order: [], hintRun: false, over: 0, trail: null };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot; let W = null;
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);
function load(d) { const take = o => { if (o && typeof o === 'object') db = Object.assign(db, o, { v: 1 }); }; try { take(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ } if (d && d.db) take(d.db); JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 글: 한자 밑에는 늘 작은 독음 ----------
[['絡穴', '낙혈'], ['經穴', '경혈'], ['井穴', '정혈'], ['滎穴', '형혈'], ['兪穴', '수혈'], ['合穴', '합혈'], ['原穴', '원혈'], ['郄穴', '극혈'], ['募穴', '모혈'], ['起穴', '기혈'], ['止穴', '지혈'], ['背', '배'], ['脈會', '맥회'], ['筋骨髓血臟', '근골수혈장'], ['總穴', '총혈'], ['頭項', '두항'], ['腰', '요'], ['肚腹', '두복'], ['面口', '면구'], ['胸脇', '흉협'], ['任衝帶督', '임충대독'], ['陽維', '양유'], ['陰蹻', '음교'], ['正氣', '정기'], ['邪氣', '사기'], ['表裏', '표리'], ['同名', '동명'], ['奇經', '기경'], ['流注', '유주'], ['八脈交會穴', '팔맥교회혈'], ['目內眥', '목내자'], ['目銳眥', '목예자'], ['鼻旁', '비방'], ['食指', '식지'], ['小指', '소지'], ['無名指', '무명지'], ['足大趾', '족대지'], ['足小趾', '족소지'], ['叢毛', '총모'], ['心中', '심중'], ['肺中', '폐중'], ['氣街', '기가'], ['從胸走手', '종흉주수'], ['寸', '촌'], ['時', '시'], ['多少', '다소'], ['風濕火', '풍습화'], ['皮絡經腑臟', '피락경부장'], ['是主', '시주'], ['口乾', '구건'], ['陰器', '음기'], ['善行數變', '선행삭변'], ['重濁粘滯', '중탁점체'], ['耗氣傷津', '모기상진']].forEach(([h, k]) => HN.learn(h, k));
ORDER.forEach(id => { const m = M[id]; HN.learn(m.gb, m.gb.replace(/多/g, '다').replace(/少/g, '소').replace(/氣/g, '기').replace(/血/g, '혈')); HN.learn(m.h, m.k); HN.learn(m.full, m.fk); HN.learn(m.six, m.fk.slice(1, 3)); [...m.easy, ...m.hard].forEach(x => HN.learn(x[0], x[1])); }); HOUR.forEach((h, i) => HN.learn(h, HOURK[i])); Object.values(P).forEach(p => HN.learn(p.n, p.k));
const HAN = /[\u3400-\u9fff]/, an1 = t => t.split(/(大絡|懸鍾|膻中)/).map((w, i) => i % 2 ? HN.rb(w, { 大絡: '대락', 懸鍾: '현종', 膻中: '전중' }[w]) : HN.annot(w)).join('');
const an = t => String(t).split(' ').map(w => HAN.test(w) ? `<span class="w">${an1(w)}</span>` : w).join(' ');      // 한자와 뒤에 붙은 토씨는 줄이 갈려도 함께 간다
const kor = id => M[id].k, jo = (id, a, b) => M[id].h + HN.pp(kor(id), a, b), josa = (h, k, a, b) => h + HN.pp(k, a, b);
const syms = id => G.S && G.S.L.set === 'hard' ? M[id].hard : M[id].easy, symT = id => syms(id).map(x => x[0]).join(' · ');
const pName = n => P[n].t.map(t => t).join(' · ');

// ---------- 음악: 심장 박동 위에 드문드문한 가락. 正氣가 줄수록 빨라지고 어두워진다 ----------
const TUNE = [9, 0, 0, 7, 0, 5, 0, 0, 7, 0, 0, 4, 0, 0, 0, 0, 5, 0, 7, 0, 9, 0, 0, 12, 0, 0, 9, 0, 7, 0, 0, 0];
function band(A, t, i) {
  const S = G.S, ill = S && G.at !== 'title' ? 1 - S.gi / 100 : 0, b = i % 8, m = TUNE[i % 32], dark = ill > .3 || (S && S.doc);
  if (b === 0 || b === 1) JU.osc(A, t, { f: b ? 74 : 92, f2: 44, glide: .07, dur: .24, g: (b ? .07 : .11) * (.6 + ill), a: .003, drive: 1.6 });
  if (m) { const f = JU.note(m - (dark ? 5 : 0), dark); JU.osc(A, t, { f, dur: 1.1, g: .028, a: .004, type: 'triangle' }); JU.osc(A, t, { f: f * 2.01, dur: .5, g: .008, a: .002 }); } if (S && S.needle && b % 2 === 0) JU.nz(A, t, { type: 'highpass', f: 6200, dur: .02, g: .02 });
}
function music() { const S = G.S, ill = S ? 1 - S.gi / 100 : 0; if (db.sound && db.music && !JU.fast) { const bpm = 200 + ill * 110 + (S && S.needle ? 60 : 0); if (!JU.bed.on) JU.bed.start(band, bpm); else JU.bed.bpm = bpm; } else JU.bed.stop(); }

// ---------- 첫 화면 ----------
const NOTE = { easy: '이름표와 다음에 번질 길이 보입니다', mid: '이름표만 보입니다. 어디로 이어지는지는 스스로 떠올립니다', hard: '이름표가 없고, 의원이 혈을 「筋會」처럼 하는 일로 부릅니다' };
function title() { G.S = null; G.at = 'title'; G.sel = G.hot = G.pick = null; G.grow = false; G.tut = -1; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; $('ov').hidden = true; hand(null); W.clear(); demo(); segs(); toggles(); layout(); music(); PD.sync(); }
function demo() { G.demo = CORE.run({ seed: 1, level: 'easy', hour: 0 }); G.demo.calm = true; G.demo.enter('lu'); G.demoT = 0; }
function segs() { $('segLevel').innerHTML = Object.entries(CORE.LEVEL).map(([k, l]) => `<button class="${db.level === k ? 'on' : ''}" data-act="level" data-v="${k}" data-k="lv${k}" aria-pressed="${db.level === k}">${l.n}</button>`).join(''); $('lvNote').innerHTML = an(NOTE[db.level]); const w = Object.entries(db.wins).filter(x => x[1]).map(([k, n]) => `${CORE.LEVEL[k].n} ${n}번 이김(처방 ${Math.round(db.best[k])}%까지)`).join(' · '); $('record').textContent = w; }
function toggles() { document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기` : ''; }

// ---------- 한 판 ----------
function start(o = {}) {
  const tut = o.tut !== undefined ? o.tut : !db.tut && !Q.has('notut'), seed = o.seed || (Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6) + 1), cfg = { seed, level: db.level, miss: db.miss }; if (tut) cfg.hour = 0; const S = G.S = CORE.run(cfg); G.demo = null; db.runs++; save();
  Object.assign(G, { at: 'play', sel: null, hot: null, grow: false, tab: 0, pick: null, pause: false, speed: 1, tut: -1, news: [], newsT: 0, got: [], told: {}, over: 0, hintRun: false, lowSaid: 0, nT: 0 }); const R = CORE.rng(seed + 5); G.order = ORDER.map(id => [R(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('ov').hidden = true; $('toast').innerHTML = ''; $('call').hidden = true; $('news').innerHTML = $('pins').innerHTML = ''; pins = []; seen = {}; W.clear(); $('scrGame').classList.remove('growing'); tags(); tagLook(); layout(); panel(); hud(); snd('gong', { g: .4 }); if (tut) { S.calm = true; tutGo(0); } else { news(an(TALK.calm[1])); todo(); } music(); PD.sync();
}
const running = () => G.at === 'play' && G.S.started && !G.S.over && !G.pause && !G.grow && $('ov').hidden && (!SH.on || G.hintRun) && !PD.held() && !document.hidden && !(TUT[G.tut] && TUT[G.tut].stop);

// ---------- 몸 위의 이름표 ----------
const SEAT = { lu: [-30, 4], pc: [-8, 37], ht: [36, 24], li: [26, 18], sj: [4, 39], si: [-37, 22] }, ROW = { gb: [0, -1.75], st: [0, -.95], ki: [0, -.02], sp: [0, .78], lv: [0, 1.6], bl: [1, 1.35] };
function tags() { $('tags').innerHTML = ORDER.map(id => `<button class="tag" data-act="hit" data-id="${id}" data-k="m${id}"></button>`).join(''); $('lead').innerHTML = ORDER.map(id => `<path data-id="${id}"/>`).join(''); }
const tagOf = id => $('tags').querySelector(`[data-id="${id}"]`);
function place() {
  if (!G.S) return; const u = JU.unit(), tall = st().h > st().w, k = tall ? .82 : 1, box = $('scrGame').getBoundingClientRect(), edge = tall ? box.right : $('side').getBoundingClientRect().left, wide = tagOf('sp').offsetWidth, room = Math.max(1, (wide + 4 * u) / (.8 * W.k));      // room 발 이름표끼리 겹치지 않을 만큼
  for (const id of ORDER) {
    const t = W.tip(id), s = SEAT[id], e = tagOf(id), half = e.offsetWidth / 2 + 3 * u; let x, y; if (tall && id === 'li') { x = t.x + 12 * u; y = t.y - 26 * u; } else if (s) { x = t.x + s[0] * u * k; y = t.y + s[1] * u * k + (tall && id === 'pc' ? 12 * u : 0); } else { const r = ROW[id], q = W.foot(r[0], r[0] ? r[1] : r[1] * room); x = q.x; y = q.y + u; }
    x = Math.max(box.left + half, Math.min(edge - half, x)); e.style.left = x.toFixed(1) + 'px'; e.style.top = y.toFixed(1) + 'px'; $('lead').querySelector(`[data-id="${id}"]`).setAttribute('d', `M${t.x.toFixed(1)} ${t.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const m = W.mid(); $('call').style.left = $('toast').style.left = m.x.toFixed(1) + 'px'; under1();
}
// 할 일이 두 줄이 되면 침 알림과 알림말이 그만큼 내려간다
const under1 = () => { const u = JU.unit(), y = $('todo').getBoundingClientRect().bottom + 9 * u, c = $('call'), h = c.hidden ? 118 * u : c.offsetHeight; c.style.top = y.toFixed(1) + 'px'; $('toast').style.top = (y + h + 8 * u).toFixed(1) + 'px'; };
let seen = {}; const put = (k, v, f) => { if (seen[k] !== v) { seen[k] = v; f(v); } };
function tagLook() {
  const S = G.S, step = TUT[G.tut]; for (const id of ORDER) {
    const lv = S.lv(id), has = S.has(id), blank = !S.L.tag && !has && G.at === 'play' && S.started, bub = S.bub && S.bub.m === id && S.bubSeen() && !S.needle, e = tagOf(id), aim = G.aims && G.aims.includes(id);
    const cls = `tag${blank ? ' blank' : ''}${!blank && M[id].h.length > 1 ? ' two' : ''}${has ? ' inf' : ''}${lv > .97 ? ' full' : ''}${G.sel === id ? ' sel' : ''}${G.hot === id ? ' hot' : ''}${aim ? ' aim' : ''}${S.sym[id] !== undefined ? ' sick' : ''}`;
    put('c' + id, cls, v => { e.className = v + (e.classList.contains('padc') ? ' padc' : ''); $('lead').querySelector(`[data-id="${id}"]`).setAttribute('class', has ? 'inf' : ''); }); put('t' + id, (blank ? '' : M[id].h) + (bub ? '|' + S.bub.v : ''), () => { e.innerHTML = (blank ? '' : `<span>${M[id].h}</span>`) + (bub ? `<i class="drop">+${S.bub.v}</i>` : ''); }); put('p' + id, Math.round(lv * 50), v => e.style.setProperty('--p', v * 2 + '%'));
    put('l' + id, blank ? '이름 가린 경락' : `${M[id].k} ${has ? Math.round(lv * 100) + '% 번짐' : '아직 안 번짐'}`, v => e.setAttribute('aria-label', v));
  }
  W.mark({ sel: G.sel, hot: G.hot, aim: G.aims });
}

// ---------- 재는 줄 · 시계 · 오른쪽 ----------
function gauge(id, v, txt) { put('g' + id, Math.ceil(v * 2), () => { const e = $(id); e.querySelector('i > b').style.width = Math.max(0, Math.min(100, v)) + '%'; e.setAttribute('aria-valuenow', Math.round(v)); }); put('gt' + id, txt, t => { $(id).lastElementChild.textContent = t; }); }
function dial() {
  const S = G.S, h = S.hour, c = S.hourT || 0, a = i => (i / 12 * 360 - 60) * Math.PI / 180, X = (i, r) => 64 + Math.sin(a(i)) * r, Y = (i, r) => 64 - Math.cos(a(i)) * r;      // 子時가 맨 위에 오게(寅 = 0 은 60도)
  const p = i => { const q = (i + 2) % 12 / 12 * Math.PI * 2; return [64 + Math.sin(q) * 47, 64 - Math.cos(q) * 47]; }, len = 2 * Math.PI * 30;
  $('dial').innerHTML = `<svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="62" fill="#fbfcfa" stroke="#24489a" stroke-width="1.6"/><circle cx="64" cy="64" r="58.5" fill="none" stroke="#b9c8e6" stroke-width="1"/><circle cx="64" cy="64" r="30" fill="none" stroke="#dfe5ee" stroke-width="4"/><circle id="hand0" cx="64" cy="64" r="30" fill="none" stroke="#c8321f" stroke-width="4" stroke-dasharray="${(c / CORE.K.hour * len).toFixed(1)} 999" transform="rotate(-90 64 64)"/>${HOUR.map((n, i) => { const [x, y] = p(i); return (i === h ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10.5" fill="#b82c1d"/>` : '') + `<text class="n${i === h ? ' on' : ''}" x="${x.toFixed(1)}" y="${(y + 4.6).toFixed(1)}">${n}</text>`; }).join('')}<text class="mid" x="64" y="70">${HOUR[h]}時</text><text class="sub" x="64" y="84">${S.L.way && S.started ? M[S.hourId()].h + '의 때' : HOURK[h] + '시'}</text></svg>`;
}
function hud() {
  const S = G.S; gauge('gi', S.gi, String(Math.ceil(S.gi))); gauge('cure', S.cure, S.doc ? Math.floor(S.cure) + '%' : '아직'); put('hurry', S.cure > 70, v => $('cure').classList.toggle('hurry', v)); put('dna', S.dna, v => { $('dna').innerHTML = `${an('邪氣')}<b>${v}</b>`; }); put('dial', S.hour + '|' + S.started, dial); const c = $('hand0'); if (c) c.setAttribute('stroke-dasharray', `${((S.hourT || 0) / CORE.K.hour * 188.5).toFixed(1)} 999`);
  put('spd', G.speed + '|' + G.pause, () => { document.querySelector('[data-act="speed"] span').textContent = '×' + G.speed; document.querySelector('[data-act="pause"] span').textContent = G.pause ? '이어서' : '멈춤'; }); const can = cheap(); put('glow', !!can && !G.grow && G.tut < 0 && S.started, v => $('btnGrow').classList.toggle('glow', v)); put('btnG', G.grow, v => { $('btnGrow').firstChild.textContent = v ? '닫기' : '키우기'; });
  if (!G.grow) { const s = susText(); put('sus', s[0] + Math.round(S.susp), () => { const e = $('panel').querySelector('.sus'); if (!e) return; e.classList.toggle('on', S.doc); e.firstChild.style.width = Math.min(100, S.susp) + '%'; $('panel').querySelector('.doc p').textContent = s[0]; }); put('cnt', ORDER.map(id => S.has(id) ? 1 : 0).join('') + G.sel, flow); }
}
const cheap = () => { const S = G.S, d = S.dna; if (Object.keys(GROW).some(id => S.canGrow(id) && GROW[id].cost <= d && (GROW[id].tab === 0 ? S.count() < 12 : S.syms() > 0))) return 'grow'; if (S.syms() < 12 && S.symCost() <= d && ORDER.some(id => !S.sym[id] && S.lv(id) > .3)) return 'sym'; return ''; };
const susText = () => { const S = G.S; return [S.doc ? S.cure > 70 ? '처방이 거의 다 되었습니다' : '처방을 짓고 침을 놓습니다' : S.susp > 12 ? '고개를 갸웃합니다' : '아직 모릅니다']; };
function flow() { const S = G.S, e = $('panel').querySelector('.count'); if (e) e.innerHTML = S.L.way ? `<div class="flow">${ORDER.map((id, i) => `<span class="${S.has(id) ? 'on' : S.has(M[id].prev) ? 'nx' : ''}">${M[id].h}</span>${i < 11 ? '<i>→</i>' : ''}`).join('')}</div>` : `<h3>번진 경락 ${S.count()} / 12</h3>`; }
function panel() {
  const S = G.S, el = $('panel'); delete seen.sus; delete seen.cnt; delete seen.info; if (G.grow) return growPanel(el); el.className = '';
  el.innerHTML = `<div class="doc"><h3>의원의 눈치</h3><div class="sus"><b></b><u></u></div><p></p></div><div class="count"></div><div class="pick"></div><div class="got"><h3>지나온 길</h3><ul></ul></div>`; gotList();
}
function gotList() { const ul = $('panel').querySelector('.got ul'); if (ul) ul.innerHTML = G.got.length ? G.got.slice(0, 7).map(g => `<li class="${g.bad ? 'bad' : ''}">${g.html}</li>`).join('') : '<li class="none">번지고 피한 것이 여기에 적힙니다</li>'; }
function got(html, bad) { G.got.unshift({ html, bad }); if (G.got.length > 12) G.got.pop(); if (!G.grow) gotList(); }

// ---------- 키우기 ----------
const TABS = ['길', '병증', '깊이'], HEX = { wide: [{ flow: [0, 1], in: [1, 0], six: [1, 1], eight: [2, 1], wind: [3, 1] }, null, { d0: [0, 0], d1: [1, 0], d2: [2, 1], d3: [3, 1], d4: [3, 2], damp: [0, 2], fire: [1, 2] }], tall: [{ flow: [0, 0], in: [1, 0], six: [2, 0], eight: [3, 0], wind: [4, 0] }, null, { d0: [0, 0], d1: [1, 0], d2: [2, 0], d3: [3, 0], d4: [4, 0], damp: [1, 1], fire: [3, 1] }] };
function openGrow(on) { const S = G.S; if (!S || S.over || !S.started || G.at !== 'play') return; if (on && S.needle) return deny('침부터 피하세요'); if (G.grow === on) return; G.grow = on; $('scrGame').classList.toggle('growing', on); G.pick = null; if (on) { G.sel = null; G.tab = G.tab === 0 && S.grown.in && S.count() > 3 ? 1 : G.tab; } snd(on ? 'paper' : 'slide', { g: .3 }); feel('page'); panel(); refresh(); tutEv(on ? 'open' : 'shut'); PD.sync(); }
// 육각형은 가운데가 넓다: 네 글자까지 한 줄, 다섯 글자는 셋과 둘로
const hexText = id => { const w = syms(id).flatMap(x => x[0].split(' ')), cut = x => x.length < 5 ? [x] : x.length === 5 ? [x.slice(0, 3), x.slice(3)] : [x.slice(0, 4), x.slice(4)]; let out = w.flatMap(cut); if (out.length > 3) out = w.flatMap(x => x.length < 6 ? [x] : cut(x)); return out.slice(0, 3).join('<br>'); };
function growPanel(el) {
  const S = G.S, tall = st().h > st().w, cols = tall ? 6 : 4, at = (c, r) => `style="--c:${c};--r:${r + (c % 2) / 2}"`, cur = (k, id) => G.pick && G.pick.k === k && G.pick.id === id; let h = '';
  if (G.tab === 1) h = G.order.map((id, i) => { const own = S.sym[id] !== undefined, can = !own && S.dna >= S.symCost(), name = own || S.shown[id] || S.L.symName; const tx = hexText(id); return `<button class="hex${tx.split('<br>').length > 2 ? ' l3' : ''}${own ? ' own' : can ? ' can' : ''}${cur('sym', id) ? ' cur' : ''}" data-act="hexSym" data-id="${id}" data-k="y${id}" ${at(i % cols, Math.floor(i / cols))} aria-label="${syms(id).map(x => x[1]).join(', ')}${own ? ' 들었음' : ''}"><span><b>${tx}</b>${name ? `<small>${M[id].h}</small>` : ''}</span></button>`; }).join('');
  else { const map = HEX[tall ? 'tall' : 'wide'][G.tab]; h = Object.entries(map).map(([id, [c, r]]) => { const base = id === 'flow' ? { h: '流注', n: '처음부터' } : id === 'd0' ? { h: '皮', n: '깊이 1' } : null, g = base || GROW[id], own = !!base || S.grown[id], can = !own && S.canGrow(id), lock = !own && !can; return `<button class="hex${own ? ' own' : can && S.dna >= g.cost ? ' can' : lock ? ' lock' : ''}${cur('grow', id) ? ' cur' : ''}" data-act="hexGrow" data-id="${id}" data-k="z${id}" ${at(c, r)} aria-label="${g.k || g.n}"><span><b class="h1">${g.h}</b><small>${g.n}</small></span></button>`; }).join(''); }
  el.innerHTML = `<div class="tabs" role="tablist">${TABS.map((t, i) => `<button class="${G.tab === i ? 'on' : ''}" data-act="tab" data-i="${i}" data-k="tab${i}" role="tab" aria-selected="${G.tab === i}">${t}</button>`).join('')}</div><div class="hexes">${h}</div><div class="det">${detail()}</div>`;
}
function detail() {
  const S = G.S, p = G.pick; if (!p) return `<p class="dim">${['경락에서 경락으로 건너가는 길을 엽니다. 流注는 처음부터 열려 있습니다', '환자의 말입니다. 번진 경락의 병을 고른 다음, 몸에서 그 경락을 누르세요', '皮에서 臟까지 깊어질수록 병증 하나하나가 正氣를 더 많이 깎습니다'].map(an)[G.tab]}</p>`;
  if (p.k === 'sym') { const own = S.sym[p.id] !== undefined; return `<h3>${syms(p.id).map(x => HN.rb(x[0], x[1])).join(' ')}</h3><p>「${M[p.id].say}」</p>${own ? `<p class="dim">${an(M[p.id].h + '에 들었습니다')}</p>` : S.dna < S.symCost() ? `<p class="dim">${an(`邪氣 ${S.symCost()}이 있어야 합니다`)}</p>` : `<p class="cost">${an(`邪氣 ${S.symCost()} · 이 병이 드는 경락을 몸에서 누르세요`)}</p>`}`; }
  if (p.id === 'flow') return `<h3>${HN.rb('流注', '유주')}</h3><p>한 경락이 끝까지 번지면 다음 차례의 경락으로 넘어갑니다</p>`; if (p.id === 'd0') return `<h3>${HN.rb('皮', '피')}</h3><p>병이 살갗에 머뭅니다</p>`;
  const g = GROW[p.id], own = S.grown[p.id], can = S.canGrow(p.id); return `<h3>${HN.rb(g.h, g.k)} <span class="dim">${an(g.n)}</span></h3><p>${an(g.does)}</p>${g.eg ? `<p class="dim">${an(g.eg)}</p>` : ''}<div class="row"><span class="cost">${an(`邪氣 ${g.cost}`)}</span>${own ? '<span class="dim">키웠습니다</span>' : !can ? `<span class="dim">${an(`${DEEP[g.deep - 1]} 다음입니다`)}</span>` : `<button class="big${S.dna < g.cost ? ' off' : ''}" data-act="buy" data-id="${p.id}" data-k="buy">키우기</button>`}</div>`;
}
function pickHex(k, id) { const step = TUT[G.tut]; if (step && step.sym && !(k === 'sym' && id === step.sym)) return deny(step.text); G.pick = G.pick && G.pick.k === k && G.pick.id === id ? null : { k, id }; snd('tick', { g: .14, f: JU.note(9) }); feel('press'); const top = $('panel').scrollTop; panel(); $('panel').scrollTop = G.pick ? 999 : top; refresh(); if (G.pick && k === 'sym') tutEv('hex'); PD.sync(); }
function buy(id) { const S = G.S, r = S.grow(id); if (r === 'poor') return deny(`邪氣가 ${GROW[id].cost - S.dna} 모자랍니다`, $('dna')); if (r !== 'ok') return; drain(); panel(); refresh(); tutEv('buy'); PD.sync(); }

// ---------- 누르기: 무엇이든 「맞는 경락」을 누르는 것이 이 놀이의 전부 ----------
function hit(id, from) {
  const S = G.S; if (!S || S.over || G.at !== 'play') return; const step = TUT[G.tut]; if (step && step.only && !step.only.includes(id)) return deny(step.text); JU.unlock(); if (G.pause) togglePause();
  if (!S.started) { S.enter(id); G.sel = id; drain(); refresh(); return; }
  if (S.needle) { S.answer(id); drain(); refresh(); return; }
  if (G.grow) { if (G.pick && G.pick.k === 'sym' && S.sym[G.pick.id] === undefined) return giveSym(id); openGrow(false); }
  const src = from || G.sel;
  if (!from && S.has(id)) { const v = S.collect(id); G.sel = v || G.sel !== id ? id : null; if (!v) { snd('tick', { g: .14, f: JU.note(8) }); feel('press'); } drain(); refresh(); return; }
  if (!src) return deny('먼저 붉게 번진 경락을 고르세요'); if (src === id) return;
  const c = S.spread(src, id); if (c.ok) { G.sel = id; drain(); } else if (c.no === 'has') { G.sel = id; } else if (c.no === 'shut') deny(`${GROW[c.road.k].h} 길입니다. 「키우기」에서 먼저 여세요`); else if (c.no === 'far') deny(farText(src, c.road)); else drain(); refresh();
}
const farText = (a, r) => r.k === 'flow' ? `${jo(a, '이', '가')} 아직 끝까지 안 번졌습니다` : Array.isArray(r.via) ? `붉은 기운이 아직 ${r.via[0]}까지 못 갔습니다` : `붉은 기운이 아직 ${M[a].yin ? '가슴' : '얼굴'}까지 못 갔습니다`;
function giveSym(id) { const S = G.S, s = G.pick.id, r = S.place(s, id); if (r === 'poor') return deny(`邪氣가 ${S.symCost() - S.dna} 모자랍니다`, $('dna')); if (r === 'far') return deny(`맞습니다. 그런데 ${jo(id, '이', '가')} 아직 덜 번졌습니다`); G.pick = null; drain(); panel(); refresh(); }
const deny = (text, el) => { snd('clack', { g: .3 }); feel('deny'); if (text) toast(an(text), 'bad', 2300); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } };
const nope = () => { snd('clack', { g: .45 }); snd('run', { notes: [4, 1], inst: 'pluck', dark: true, g: .18, gap: .1 }); feel('deny'); };
function togglePause() { if (!G.S || G.S.over || G.at !== 'play') return; G.pause = !G.pause; snd('tick', { g: .14 }); refresh(); }

// ---------- 일어난 일 ----------
const KIND = { flow: '流注', in: '表裏', six: '同名', eight: '奇經' };
function why(e) {      // 어떤 길로 건너갔나
  const { a, b, k, via } = e; if (k === 'flow') return `${via}에서 만남`; if (k === 'in') return `${via[0]} → ${via[1]}`; if (k === 'six') return `둘 다 ${via}`; const x = EIGHT.find(q => q.includes(via[0]) && q.includes(via[1])), f = x[1] === via[0]; return f ? `${via[0]}(${x[2]}) → ${via[1]}(${x[5]})` : `${via[0]}(${x[5]}) → ${via[1]}(${x[2]})`;
}
const miss = k => { db.miss[k] = Math.min(4, (db.miss[k] || 0) + 1); }, right = k => { if (db.miss[k]) { db.miss[k] -= .5; if (db.miss[k] <= 0) delete db.miss[k]; } };
function gain(n, id) { if (!n) return; const r = (id ? tagOf(id) : $('dna')).getBoundingClientRect(); JU.float(r.left + r.width / 2, r.top - 4, `<b style="font:900 ${22 * JU.unit()}px 'Noto Sans KR';color:#c8321f;-webkit-text-stroke:${5 * JU.unit()}px #fff;paint-order:stroke fill">+${n}</b>`, { ms: 950 }); JU.punch($('dna')); }
function drain() { for (const e of G.S.take()) on(e); }
function on(e) {
  const S = G.S; switch (e.t) {
    case 'enter': W.ring(e.id); W.puff(e.id, ['#e33a22', '#ff8a5a'], 5); snd('drum', { f: 78, g: .8 }); snd('whoosh', { g: .25, dur: .5 }); feel('creep'); got(an(`${M[e.id].from}에서 ${M[e.id].h}로 들어감`)); news(an(`살갗이 스르르합니다. 붉은 기운이 ${M[e.id].from}에서 ${M[e.id].to}으로 흐릅니다`)); tutEv('enter'); break;
    case 'spread': W.travel(e.a, e.b, e.road, () => { feel('creep'); }); snd('whoosh', { g: .22, dur: .4, up: 1 }); [0, 1, 2].forEach(i => snd('pluck', { f: JU.note(5 + i * 2 + Math.min(4, S.count() / 3 | 0)), g: .18, at: .5 + i * .07 })); gain(e.gain, e.b); if (!e.seep) right('r:' + e.a + e.b); { const s = `<b>${M[e.a].h} → ${M[e.b].h}</b> ${KIND[e.k]} · ${why(e)}`; got(rich(s)); toast(rich(s) + (e.seep ? '<br>저절로 넘어갔습니다' : ''), 'good', 2600); } if (Array.isArray(e.via)) { spotPin(e.via[0]); spotPin(e.via[1], '', .75); } else if (e.k === 'flow') pin(() => W.meet(e.a), an(e.via)); if (S.count() === 12) { banner('온몸에 번졌습니다'); snd('gong', { g: .5 }); feel('doom'); } tutEv('spread', e.b); break;
    case 'nospread': { const nx = M[e.a].next, s = `${M[e.a].h}와 ${M[e.b].h}는 이어지는 길이 없습니다. ${M[e.a].h}의 다음은 ${nx === e.b ? '' : M[nx].h}`; miss('r:' + e.a + nx); nope(); const t = `${josa(M[e.a].h, kor(e.a), '과', '와')} ${josa(M[e.b].h, kor(e.b), '은', '는')} 이어지는 길이 없습니다. ${M[e.a].h}의 다음은 ${M[nx].h}, 짝은 ${M[INN[e.a]].h}`; toast(an(t), 'bad', 4200); got(an(t), true); break; }
    case 'end': if (!S.has(M[e.id].next)) news(an(`${jo(e.id, '이', '가')} ${M[e.id].to}까지 다 번졌습니다`)); tutEv('end', e.id); break;
    case 'hour': snd('rim', { g: .07 }); break;
    case 'see': snd('pop', { f: 520, g: .16 }); break;
    case 'collect': snd('pop', { f: 380, g: .3 }); snd('coin', { g: .16, i: e.v, at: .05 }); feel('sip'); gain(e.v, e.m); if (e.early) toast(an(`${HOUR[M[e.m].i]}時는 ${M[e.m].h}의 때. 먼저 짚어 하나 더`), 'good', 1700); tutEv('collect'); break;
    case 'grow': { const g = GROW[e.id]; snd('gong', { g: .4 }); snd('run', { notes: g.deep ? [7, 5, 3, 0] : [4, 7, 9, 12], inst: 'pluck', g: .16 }); feel(g.deep ? 'doom' : 'good'); if (g.deep) { W.deep(S.deep); W.shiver(1); banner(`${DEEP[S.deep]}까지 들어감`); news(an(`병이 ${DEEP[S.deep - 1]}에서 ${josa(DEEP[S.deep], '락경부장'[S.deep - 1], '으로', '로')} 깊어졌습니다`)); } else toast(an(`${g.h} · ${g.does}`), 'good', 2200); break; }
    case 'sym': { const s = `${HN.annot(M[e.s].h)} ${syms(e.s).map(x => HN.rb(x[0], x[1])).join(' · ')}`; snd('thud', { g: .6 }); snd('run', { notes: [6, 4, 1], inst: 'pluck', dark: true, g: .18 }); feel('sick'); W.shiver(1.3); W.puff(e.s, ['#e33a22', '#7a1408']); right('s:' + e.s); got(s); toast(s, 'good', 2600); news(`환자 「${M[e.s].say}」`); tutEv('sym'); break; }
    case 'nosym': { const s = `${syms(e.s).map(x => HN.rb(x[0], x[1])).join(' · ')}${an(`${HN.pp(syms(e.s)[1][1], '은', '는')} ${M[e.s].h}의 병입니다`)}`; miss('s:' + e.s); nope(); toast(s, 'bad', 4200); got(s, true); break; }
    case 'doctor': banner('의원이 왔습니다'); snd('drum', { f: 96, g: .7 }); snd('drum', { f: 72, g: .8, at: .22 }); snd('gong', { g: .35, at: .4 }); feel('doom'); news('의원이 문을 열고 들어와 침통을 내려놓습니다'); break;
    case 'needle': call(); W.hover(S.L.way ? e.p : null); snd('chime', { f: JU.note(14), g: .2 }); snd('chime', { f: JU.note(16), g: .2, at: .12 }); feel('needle'); break;
    case 'dodge': { uncall(); spotPin(e.p, 'ok', .2); W.drop(e.p, true); snd('clack', { g: .5, f: 1500, at: .3 }); snd('chime', { f: JU.note(12), g: .16, at: .32 }); feel('clink', { at: 300 }); gain(1, e.m); right('n:' + e.p); const s = `<b>${e.p}</b> ${M[e.m].h} · ${pName(e.p)}`; got(rich(s)); toast('빗맞았습니다<br>' + rich(s), 'good', 3000); tutEv('dodge'); break; }
    case 'strike': { uncall(); spotPin(e.p, '', .2); W.drop(e.p, false, () => { W.puff(e.m, ['#ffffff', '#dbe7ff', '#e33a22'], 20); }); snd('stamp', { g: .6, at: .32 }); snd('snap', { g: .4, at: .33 }); feel('stab', { at: 320 }); miss('n:' + e.p); const s = `<b>${e.p}</b> ${M[e.m].h} · ${pName(e.p)}`; got(rich(s), true); toast((e.said ? '틀렸습니다. ' : '늦었습니다. ') + rich(s) + '<br>붉은 기운이 씻겨 나갔습니다', 'bad', 4600); if (G.sel === e.m) G.sel = null; break; }
    case 'over': G.over = 1.9; G.sel = null; uncall(); if (e.r === 'win') { banner('몸져누웠습니다'); snd('gong', { g: .7 }); snd('run', { notes: [9, 7, 5, 4, 2, 0], inst: 'pluck', dark: true, g: .2, gap: .12 }); W.shiver(2); feel('doom'); } else { banner(e.why === 'clean' ? '말끔히 씻겼습니다' : '탕약이 다 되었습니다'); snd('bell', { g: .3 }); snd('run', { notes: [5, 7, 9, 12, 14], inst: 'chime', g: .14, gap: .1 }); feel('good'); } break;
    default:
  }
}
// 혈이 몸의 어디인지: 이름을 그 자리에 잠깐 꽂아 둔다(인형이 살짝 돌아도 따라간다)
let pins = []; const pin = (at, html, cls, wait = 0) => { const e = document.createElement('div'); e.className = 'pin ' + (cls || ''); e.innerHTML = html; e.hidden = true; $('pins').appendChild(e); pins.push({ e, at, t: -wait }); if (pins.length > 4) pins.shift().e.remove(); }, spotPin = (n, cls, wait) => pin(() => W.spot(n), HN.rb(P[n].n, P[n].k), cls, wait);
function movePins(dt) { pins = pins.filter(p => { p.t += dt; if (p.t > 3.4) { p.e.remove(); return false; } if (p.t >= 0) { const q = p.at(); p.e.hidden = false; p.e.style.left = q.x.toFixed(1) + 'px'; p.e.style.top = q.y.toFixed(1) + 'px'; if (!p.set) { p.set = true; seatPin(p.e); } } return true; }); }
// 혈 이름을 위 · 오른쪽 · 왼쪽 · 아래 · 더 위 가운데 경락 이름표나 다른 이름을 덜 가리는 쪽에 붙인다
function seatPin(e) {
  const SIDE = ['', 'pr', 'pl', 'pd', 'ph'], put = c => { e.classList.remove('pr', 'pl', 'pd', 'ph'); if (c) e.classList.add(c); }, box = [...document.querySelectorAll('#tags .tag, #pins .pin, #call, #toast, #todo')].filter(o => o !== e).map(o => o.getBoundingClientRect()).filter(r => r.width), all = $('cv').getBoundingClientRect(); let best = '', least = 1e9;
  for (const c of SIDE) { put(c); const r = e.getBoundingClientRect(); let v = Math.max(0, all.left - r.left, r.right - all.right, r.bottom - all.bottom) * 200; for (const b of box) v += Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)); if (v < least - 1) { least = v; best = c; } if (!least) break; }
  put(best);
}
const rich = s => s.split(/(<[^>]+>)/).map((w, i) => i % 2 ? w : an(w)).join('');
function call() { const d = G.S.needle, p = P[d.p], c = $('call'), t = d.call; c.innerHTML = `<p>의원이 침을 놓습니다</p><span class="big1${t ? ' long' : ''}">${t ? an(t) : HN.rb(p.n, p.k)}</span><div class="bar"><b></b></div>`; c.hidden = false; under1(); JU.enter(c, { y: -16 }); G.sel = null; if (G.grow) openGrow(false); }
const uncall = () => { $('call').hidden = true; };
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html; const b = $('toast'); while (b.children.length > 0) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => t.remove(), JU.fast ? 60 : ms || 2200); }
function banner(text) { document.querySelectorAll('.banner').forEach(b => b.remove()); const e = document.createElement('div'); e.className = 'banner'; e.textContent = text; $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : 1700); }
// 소문: 새 소식이 먼저, 없으면 한가한 이야기
function news(html) { G.news.push(html); if (G.news.length > 4) G.news.shift(); if (G.newsT > 1.5) G.newsT = 1.5; }
function gossip(dt) {
  const S = G.S; for (const id of ORDER) { const v = S.inf[id]; M[id].road.forEach(([f, h, k, m], i) => { const key = id + i; if (!G.told[key] && v[CORE.node(f)] > .6 && v[0] > .5) { G.told[key] = 1; news(`${HN.rb(h, k)}<em>${an(`${M[id].h} · ${m}`)}</em>`); } }); }
  G.newsT -= dt; if (G.newsT > 0) return; let h = G.news.shift(); if (!h) { const p = S.gi < 35 ? 'weak' : S.cure > 65 ? 'late' : S.doc ? 'busy' : S.susp > 10 ? 'hint' : 'calm', ls = TALK[p]; h = ls[(G.nT = (G.nT || 0) + 1) % ls.length]; } $('news').innerHTML = `<span>${h}</span>`; G.newsT = 5.2;
}

// ---------- 할 일 한 줄 ----------
function todo() {
  const S = G.S; if (!S) return; const t = TUT[G.tut], names = S.L.way; let s = '', now = false; G.aims = null;
  if (t) { s = t.text; G.aims = t.aim || null; now = !!t.stop; } else if (S.over) s = '';
  else if (!S.started) { s = names ? `지금은 ${HOUR[S.hour]}時, ${M[S.hourId()].h}의 때입니다. ${jo(S.hourId(), '을', '를')} 눌러 몸에 들어가세요` : `지금은 ${HOUR[S.hour]}時입니다. 이 때의 경락으로 들어가면 邪氣를 바로 얻습니다`; if (names) G.aims = [S.hourId()]; }
  else if (S.needle) { const d = S.needle; s = names ? `침이 옵니다. ${josa(P[d.p].n, P[d.p].k, '은', '는')} ${M[d.m].h}의 혈입니다. ${jo(d.m, '을', '를')} 눌러 피하세요` : '침이 옵니다. 그 혈이 있는 경락을 눌러 피하세요'; now = true; if (names) G.aims = [d.m]; }
  else if (G.grow) s = G.pick && G.pick.k === 'sym' && S.sym[G.pick.id] === undefined ? names ? `${jo(G.pick.id, '을', '를')} 누르면 이 병이 듭니다` : '이 병이 드는 경락을 몸에서 누르세요' : ['번질 길을 고르세요. 시간은 멈춰 있습니다', '번진 경락의 병증을 고르세요. 시간은 멈춰 있습니다', '병을 더 깊이 들이세요. 시간은 멈춰 있습니다'][G.tab];
  else if (G.pause) s = '멈췄습니다. 이어 하려면 「이어서」를 누르세요';
  else {
    const op = S.options(), c = cheap(), n = S.count(), sel = G.sel; if (G.grow && G.pick && names) G.aims = [G.pick.id];
    if (S.bub && S.bubSeen()) { s = `${HOUR[S.hour]}時, ${M[S.bub.m].h}에 邪氣가 맺혔습니다. 누르세요`; G.aims = [S.bub.m]; }
    else if (sel && op.some(o => o.a === sel)) { const to = op.filter(o => o.a === sel); s = names ? `${M[sel].h}에서 ${to.map(o => M[o.b].h).join(' · ')}로 번질 수 있습니다. 끌어가거나 누르세요` : `${M[sel].h}에서 이어지는 경락을 누르세요`; if (names) G.aims = to.map(o => o.b); }
    else if (op.length) { s = names ? `${M[op[0].a].h}에서 ${M[op[0].b].h}로 끌어가세요` : '건너갈 길이 있습니다. 붉은 경락에서 이어질 경락으로 끌어가세요'; if (names) G.aims = [op[0].a, op[0].b]; }
    else if (S.bub && !S.bubSeen()) s = `${HOUR[S.hour]}時입니다. 이 때의 경락을 먼저 누르면 邪氣를 하나 더 얻습니다`;
    else if (c === 'sym' && (n > 7 || S.doc)) s = `邪氣 ${S.dna}. 「키우기」에서 병증을 들이면 正氣가 깎입니다`; else if (c) s = `邪氣 ${S.dna}. 「키우기」를 눌러 길을 열거나 병증을 들이세요`;
    else s = S.syms() ? '正氣가 깎이는 중입니다. 邪氣를 모아 병증과 깊이를 더하세요' : '붉은 기운이 흐르는 중입니다';
  }
  put('todo', s + now, () => { $('todo').innerHTML = `<span>${an(s)}</span>`; $('todo').classList.toggle('now', now); under1(); });
}
function info() { const id = G.sel; put('info', (G.grow ? '' : id) + '|' + G.at, () => { const e = $('panel').querySelector('.pick'); if (!e) return; const m = id && M[id]; e.innerHTML = m ? `<h3>${HN.rb(m.full, m.fk)}</h3><p><span>${an(m.way)}</span><span>${an(m.gb)}</span><span>${an(`${m.from} → ${m.to}`)}</span></p>` : ''; }); }
function refresh() { if (!G.S) return; todo(); tagLook(); hud(); info(); hand(); }

// ---------- 첫 연습: 한 가지씩 해 보며 배운다. stop 이면 시간이 멎는다 ----------
const TUT = [
  { stop: 1, only: ['lu'], aim: ['lu'], hand: ['lu'], on: 'enter', text: '당신은 邪氣, 병입니다. 肺를 눌러 몸에 들어가세요' },
  { till: S => S.bub && S.lv('lu') > .28, text: '붉은 기운이 가슴에서 손으로 흐릅니다. 肺는 從胸走手입니다' },
  { stop: 1, only: ['lu'], aim: ['lu'], hand: ['lu'], on: 'collect', text: '지금은 寅時, 肺의 때입니다. 肺를 눌러 邪氣를 모으세요' },
  { till: S => !!S.full.lu, text: '엄지손가락 끝까지 번지기를 기다립니다' },
  { stop: 1, only: ['lu', 'li'], aim: ['lu', 'li'], hand: ['lu', 'li'], on: 'spread', text: '다 번졌습니다. 유주의 다음인 大腸으로 肺에서 끌어가세요' },
  { till: S => S.lv('li') > .2, text: '食指 끝에서 大腸으로 넘어갔습니다. 이제 손에서 얼굴로 오릅니다' },
  { stop: 1, only: [], hand: ['#btnGrow'], on: 'open', tab: 1, text: '邪氣가 모였습니다. 「키우기」를 누르세요' },
  { stop: 1, only: [], hand: ['.hex[data-id="lu"]'], on: 'hex', sym: 'lu', text: '환자의 말 가운데 肺의 병을 고르세요: 缺盆中痛 · 膨膨喘咳' },
  { stop: 1, only: ['lu'], aim: ['lu'], hand: ['lu'], on: 'sym', sym: 'lu', text: '이제 몸에서 肺를 누르면 그 병이 듭니다' },
  { till: S => S.t > G.tutT + 1.6, text: '병증이 들면 正氣가 깎이기 시작합니다' },
  { stop: 1, only: ['lu'], aim: ['lu'], hand: ['lu'], on: 'dodge', needle: '列缺', text: '列缺은 肺의 혈입니다. 침이 꽂히기 전에 肺를 누르세요' },
];
function tutGo(n) {
  G.tut = n; const S = G.S, t = TUT[n]; if (!t) { G.tut = -1; S.calm = false; db.tut = true; save(); toast('이제 마음껏 번지세요', 'good', 2600); news(an('처방이 다 되기 전에 正氣를 바닥내면 이깁니다')); refresh(); return; }
  G.tutT = S.t; if (t.tab !== undefined) G.tab = t.tab; if (t.needle) { if (G.grow) openGrow(false); S.needleAt(t.needle); drain(); } if (t.on === 'collect') G.sel = null; if (n === 9 && G.grow) { G.grow = false; $('scrGame').classList.remove('growing'); G.pick = null; panel(); } refresh(); PD.sync();
}
function tutEv(k, x) { const t = TUT[G.tut]; if (t && t.on === k) tutGo(G.tut + 1); }
// 가르치는 손. 두 곳이면 하나에서 다른 하나로 끌어 보인다
function hand(off) { let e = document.getElementById('hand'); const t = off === null ? null : TUT[G.tut], want = t && t.hand && G.at === 'play' && $('ov').hidden; if (!want) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'hand'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<svg viewBox="0 0 48 60" width="100%" height="100%"><path d="M19 3c-3.200 0-5.500 2.400-5.500 5.600v24.200l-3.300-3.500c-2.300-2.400-5.700-2.500-7.700-.6-2 2-1.900 4.800-.2 7.300l9.900 14.600C15 54.500 18.800 57 24 57h6.500C39 57 45 51 45 42.500V27.800c0-3-2.100-5-4.700-5-1.500 0-2.800.6-3.700 1.700-.6-2.400-2.500-3.900-4.900-3.900-1.600 0-3 .7-3.900 1.900-.7-1.500-2-2.400-3.300-2.600V8.600C24.500 5.400 22.200 3 19 3z"/></svg>'; $('scrGame').appendChild(e); } const i = t.hand.length > 1 ? Math.floor(performance.now() / 1000) % 2 : 0, h = t.hand[i], el = M[h] ? tagOf(h) : document.querySelector(h); if (!el) return; const r = el.getBoundingClientRect(), u = JU.unit(); e.style.left = r.left + r.width / 2 - 8 * u + 'px'; e.style.top = r.top + r.height * (r.height > 50 * u ? .62 : .78) + 'px'; }

// ---------- 힌트: 손이 대신 몇 수를 두며 까닭을 말한다(kit/show.js) ----------
function reason(a) {
  const S = G.S, m = a.m && M[a.m]; if (a.do === 'enter') return `지금은 ${HOUR[S.hour]}時입니다. 이 때의 경락인 ${josa(m.h, m.k, '으로', '로')} 들어가면 邪氣를 바로 얻습니다`;
  if (a.do === 'answer') { const p = P[S.needle.p]; return `${S.needle.call ? S.needle.call + '은 ' : ''}${josa(p.n, p.k, '은', '는')} ${m.h}의 ${p.t[0]}입니다. ${josa(m.h, m.k, '을', '를')} 눌러 피합니다`; }
  if (a.do === 'collect') return `${HOUR[S.hour]}時는 ${m.h}의 때입니다. ${josa(m.h, m.k, '을', '를')} 눌러 邪氣를 모읍니다`;
  if (a.do === 'spread') { const A = M[a.a], B = M[a.b], r = a.road; if (r.k === 'flow') return `유주에서 ${A.h} 다음은 ${B.h}입니다. ${r.via}에서 만납니다`; if (r.k === 'in') return `${josa(A.h, A.k, '과', '와')} ${josa(B.h, B.k, '은', '는')} 表裏입니다. 絡穴 ${r.via[0]}에서 ${josa(r.via[1], P[r.via[1]].k, '으로', '로')} 건너갑니다`; if (r.k === 'six') return `${josa(A.h, A.k, '과', '와')} ${josa(B.h, B.k, '은', '는')} 둘 다 ${A.six}이라 손과 발이 이어집니다`; return `${why({ a: a.a, b: a.b, k: 'eight', via: r.via })}. 八脈交會穴 짝입니다`; }
  if (a.do === 'grow') return `邪氣가 모였으니 ${josa(GROW[a.id].h, GROW[a.id].k, '을', '를')} 키웁니다. ${GROW[a.id].does}`; if (a.do === 'sym') return `${symT(a.s)}, 이것은 ${M[a.s].h}의 병입니다. ${jo(a.s, '이', '가')} 번졌으니 지금 들입니다`; return '지금은 붉은 기운이 흐르기를 기다리며 邪氣를 모을 때입니다';
}
function hint() {
  const S = G.S; if (!S || S.over || G.at !== 'play' || SH.on) return; if (G.tut >= 0) return deny('지금은 위의 한 줄대로 해 보세요'); G.sel = null; if (G.pause) G.pause = false; const flowFor = async (s, sec) => { G.hintRun = true; const t0 = S.t; await s.until(() => S.over || S.needle || S.t - t0 >= sec || JU.fast); G.hintRun = false; };
  SH.start({
    script: async s => {
      for (let n = 0, idle = 0; n < 4 && !S.over && idle < 3;) {
        const a = S.advise(), tg = id => `#tags [data-id="${id}"]`; if (a.do === 'wait') { idle++; if (G.grow) await s.press('#btnGrow', () => openGrow(false), true); if (!n && idle === 1) await s.say(an(reason(a))); await flowFor(s, 4); continue; } idle = 0; n++;
        if (a.do === 'spread') { await s.say(an(reason(a)), { at: [tg(a.a), tg(a.b)], hand: tg(a.a) }); await s.press(tg(a.a), () => { G.sel = a.a; refresh(); }); await s.press(tg(a.b), () => hit(a.b, a.a)); }
        else if (a.do === 'grow') { await s.say(an(reason(a)), { at: '#btnGrow', hand: '#btnGrow' }); if (!G.grow) await s.press('#btnGrow', () => openGrow(true)); G.tab = GROW[a.id].tab; panel(); refresh(); await s.press(`[data-k="z${a.id}"]`, () => { G.pick = null; pickHex('grow', a.id); }); await s.press('[data-k="buy"]', () => buy(a.id)); await s.press('#btnGrow', () => openGrow(false), true); }
        else if (a.do === 'sym') { if (!G.grow) await s.press('#btnGrow', () => openGrow(true)); G.tab = 1; G.pick = null; panel(); refresh(); await s.say(an(reason(a)), { at: [`[data-k="y${a.s}"]`, tg(a.s)], hand: `[data-k="y${a.s}"]` }); await s.press(`[data-k="y${a.s}"]`, () => pickHex('sym', a.s)); await s.press(tg(a.s), () => hit(a.s)); await s.press('#btnGrow', () => openGrow(false), true); }
        else { await s.say(an(reason(a)), { at: tg(a.m), hand: tg(a.m) }); await s.press(tg(a.m), () => hit(a.m)); }
        await flowFor(s, 1.6);
      }
      await s.say('여기까지입니다. 이어서 해 보세요', { ms: 1500 });
    },
    done: () => { G.hintRun = false; if (G.grow) openGrow(false); G.sel = null; refresh(); },
  });
}

// ---------- 끝 ----------
const bowl = on => `<svg class="${on ? '' : 'x'}" viewBox="0 0 44 36" aria-hidden="true"><path d="M3 8h38c0 13-8 21-13 22v3H16v-3C11 29 3 21 3 8z" fill="#fff" stroke="#24489a" stroke-width="2" stroke-linejoin="round"/><path d="M5 13h34" stroke="#24489a" stroke-width="1.6"/><path d="M12 21c3 3 6-2 9 0s5 2 9-1" fill="none" stroke="${on ? '#c8321f' : '#24489a'}" stroke-width="2" stroke-linecap="round"/></svg>`;
const SER = [['번짐', '#c8321f', 1], ['正氣', '#2c56b8', 2], ['처방', '#b07a10', 3]];
function graph(H) {
  const w = 340, h = 168, L = 28, R = 46, T = 10, B = 20, t1 = Math.max(1, H[H.length - 1][0]), X = t => L + t / t1 * (w - L - R), Y = v => T + (1 - v / 100) * (h - T - B), end = SER.map(([n, c, k]) => ({ n, c, y: Y(H[H.length - 1][k]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < 3; i++) if (end[i].y - end[i - 1].y < 14) end[i].y = end[i - 1].y + 14; const over = end[2].y - (h - B + 4); if (over > 0) end.forEach(e => { e.y -= over; });
  return `<svg class="graph" viewBox="0 0 ${w} ${h}" role="img" aria-label="시간에 따른 번짐 · 正氣 · 처방(퍼센트)">${[0, 50, 100].map(v => `<line class="ax" x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 5}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<text x="${L}" y="${h - 4}">0</text><text x="${w - R}" y="${h - 4}" text-anchor="end">${Math.floor(t1 / 60)}분 ${Math.round(t1 % 60)}초</text>${SER.map(([n, c, k]) => `<path d="M${H.map(p => `${X(p[0]).toFixed(1)} ${Y(p[k]).toFixed(1)}`).join('L')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`).join('')}${end.map(e => `<circle cx="${w - R + 6}" cy="${e.y}" r="4" fill="${e.c}"/><text class="nm" x="${w - R + 13}" y="${e.y + 4}">${e.n}</text>`).join('')}<g class="hov"></g></svg>`;
}
function hover(ev) { const svg = ev.target.closest && ev.target.closest('.graph'), tip = document.querySelector('.tipline'); if (!svg || !G.S || !tip) return; const H = G.S.hist, r = svg.getBoundingClientRect(), t1 = H[H.length - 1][0], x = (ev.clientX - r.left) / r.width * 340, t = Math.max(0, Math.min(t1, (x - 28) / 266 * t1)); let p = H[0]; for (const q of H) if (Math.abs(q[0] - t) < Math.abs(p[0] - t)) p = q; const px = 28 + p[0] / t1 * 266; svg.querySelector('.hov').innerHTML = `<line class="cross" x1="${px}" x2="${px}" y1="10" y2="148"/>${SER.map(([n, c, k]) => `<circle cx="${px}" cy="${10 + (1 - p[k] / 100) * 138}" r="4" fill="${c}" stroke="#fbfcfa" stroke-width="2"/>`).join('')}`; tip.innerHTML = an(`${Math.floor(p[0] / 60)}분 ${Math.round(p[0] % 60)}초 · 번짐 ${Math.round(p[1])}% · 正氣 ${Math.round(p[2])} · 처방 ${Math.round(p[3])}%`); }
function finish() {
  const S = G.S, win = S.over === 'win', n = S.stars(), s = S.stat; if (win && !S.saved) { S.saved = true; db.wins[S.level] = (db.wins[S.level] || 0) + 1; db.best[S.level] = Math.min(db.best[S.level] === undefined ? 100 : db.best[S.level], S.cure); } save(); G.at = 'over';
  const line = x => x.k === 'needle' ? `<b>${x.p}</b> ${M[x.m].h} · ${pName(x.p)}` : x.k === 'sym' ? `<b>${M[x.s].h}</b> ${symT(x.s)}` : `<b>${M[x.a].h}</b> 다음은 ${M[M[x.a].next].h} · 짝은 ${M[INN[x.a]].h} · 같은 ${josa(M[x.a].six, M[x.a].fk.slice(1, 3), '은', '는')} ${M[SIXX[x.a]].h}`; const list = [...new Set(S.log.map(line))].slice(0, 6), up = { easy: 'mid', mid: 'hard' }[S.level];
  ov('end', `<h2>${win ? '환자가 몸져누웠습니다' : S.why === 'clean' ? '붉은 기운이 말끔히 씻겼습니다' : '탕약이 다 되어 환자가 일어났습니다'}</h2><p class="lead">${win ? an(`처방은 ${Math.floor(S.cure)}%에서 멎었습니다`) : an(`正氣가 ${Math.ceil(S.gi)} 남았습니다`)}</p><div class="res"><div><div class="bowls" aria-label="사기그릇 셋 가운데 ${n}">${[0, 1, 2].map(i => bowl(i < n)).join('')}</div><ul class="nums"><li>길 맞힘 <b>${s.route} / ${s.route + s.routeNo}</b></li>${S.L.see ? `<li>먼저 짚은 때 <b>${s.early} / ${s.bub}</b></li>` : `<li>${an('모은 邪氣 방울')} <b>${s.bub}</b></li>`}<li>병증 맞힘 <b>${s.sym} / ${s.sym + s.symNo}</b></li><li>침 피함 <b>${s.needle} / ${s.needle + s.needleNo}</b></li></ul></div><div>${graph(S.hist)}<p class="tipline"></p></div></div>${list.length ? `<h3 style="margin-top:.7em">이번 판에 걸린 곳</h3><ul class="missed">${list.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}<div class="row end"><button class="big" data-act="again" data-k="again">다시 하기</button>${win && up ? `<button class="btn" data-act="harder" data-v="${up}" data-k="harder">${CORE.LEVEL[up].n}으로</button>` : ''}<button class="btn" data-act="home" data-k="home">처음으로</button></div>`); snd('paper', { g: .3 });
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; hand(null); JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); if (G.S) refresh(); PD.sync(); }
function how() { ov('how', `<h2>놀이법</h2><p class="lead">${an('무엇이든 맞는 경락을 누르면 됩니다. 正氣를 0으로 만들면 이기고, 처방이 100%가 되면 집니다')}</p><ul class="how"><li><b>번지기</b>${an('붉은 기운은 순행 방향으로 빨리 흐릅니다. 끝까지 번진 경락에서 유주의 다음 경락으로 끌어가세요. 表裏 · 同名 · 奇經 길을 열면 더 멀리 건너뜁니다')}</li><li><b>${an('邪氣 모으기')}</b>${an('열두 시진마다 그때의 경락에 邪氣가 맺힙니다. 寅時는 肺, 卯時는 大腸. 陽明은 多氣多血이라 셋을 줍니다')}</li><li><b>병증과 깊이</b>${an('환자의 말을 읽고 그 병이 드는 경락을 누르면 正氣가 깎입니다. 皮에서 臟으로 깊어질수록 더 많이 깎입니다. 그만큼 의원이 눈치챕니다')}</li><li><b>침 피하기</b>${an('의원이 부르는 혈이 어느 경락의 것인지 제때 누르면 빗맞습니다. 놓치면 그 경락이 씻기고 처방이 빨라집니다')}</li></ul><ul class="keys3"><li><b>마우스 · 터치</b>붉은 경락에서 끌거나, 두 번 누르기</li><li><b>자판</b>화살표 · Enter · E 키우기 · Space 멈춤 · H 힌트 · S 빠르기</li><li><b>컨트롤러</b>방향 · A 누르기 · X 키우기 · Y 힌트 · ZL 멈춤 · ZR 빠르기</li><li><b>처음 연습</b><button class="btn" data-act="tut" data-k="tut">다시 하기</button></li></ul><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`); }

// ---------- 누르기 · 끌기 ----------
const ACT = {
  start: () => start(), again: () => start({ tut: false }), tut: () => { start({ tut: true }); }, harder: b => { db.level = b.dataset.v; save(); start({ tut: false }); }, home: () => title(), level: b => { db.level = b.dataset.v; save(); segs(); PD.sync(); }, how, close: ovClose,
  hit: b => hit(b.dataset.id), grow: () => openGrow(!G.grow), tab: b => { if (TUT[G.tut] && +b.dataset.i !== 1) return deny(TUT[G.tut].text); G.tab = +b.dataset.i; G.pick = null; panel(); refresh(); PD.sync(); }, hexSym: b => pickHex('sym', b.dataset.id), hexGrow: b => pickHex('grow', b.dataset.id), buy: b => buy(b.dataset.id), pause: togglePause, speed: () => { G.speed = G.speed === 1 ? 2 : 1; snd('tick', { g: .14 }); refresh(); }, hint, quit: () => ov('quit', '<h2>이 판을 그만둘까요?</h2><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="home" data-k="home">그만두기</button></div>'),
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (G.noClick) { G.noClick = false; return; } if (!b || b.disabled) return; JU.unlock(); music(); const a = b.dataset.act; if (!['hit', 'hexSym', 'hexGrow', 'buy', 'grow', 'pause', 'speed'].includes(a)) { snd('wood', { g: .2 }); feel('tap'); } if (ACT[a]) ACT[a](b, e); });
let grab = null; const under = (e, far) => { const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest('.tag'); if (t) return t.dataset.id; if (el && el.closest('#side, #ov, #dial, #call')) return null; const p = W.pick(e.clientX, e.clientY, far * JU.unit()); return p && p.id; };
$('scrGame').addEventListener('pointerdown', e => { G.noClick = false; if (G.at !== 'play' || !e.isPrimary || e.button || e.target.closest('#side')) return; JU.unlock(); grab = { id: under(e, 24), x: e.clientX, y: e.clientY, p: e.pointerId, on: false }; });
document.addEventListener('pointermove', e => {
  hover(e); if (!G.S || G.at !== 'play' || SH.on) return; if (grab && e.pointerId === grab.p) { const S = G.S; if (!grab.on && grab.id && S.started && !S.needle && !G.grow && S.has(grab.id) && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 9 * JU.unit()) { grab.on = true; G.sel = grab.id; $('pull').classList.add('on'); snd('tick', { g: .12, f: JU.note(9) }); feel('press'); refresh(); } if (grab.on) { const x0 = grab.x, y0 = grab.y, x = e.clientX, y = e.clientY, d = Math.hypot(x - x0, y - y0); $('pull').setAttribute('d', `M${x0} ${y0}Q${(x0 + x) / 2} ${(y0 + y) / 2 - d * .22} ${x} ${y}`); } }
  if (e.pointerType === 'mouse' || (grab && grab.on)) { const id = under(e, grab && grab.on ? 34 : 20); if (id !== G.hot && !(grab && grab.on && id === grab.id)) { G.hot = id; tagLook(); $('scrGame').style.cursor = id ? 'pointer' : ''; } }
});
const letGo = e => { if (!grab || e.pointerId !== grab.p) return; const g = grab; grab = null; $('pull').classList.remove('on'); if (e.type !== 'pointerup' || G.at !== 'play') { G.hot = null; return; } G.noClick = true; setTimeout(() => { G.noClick = false; }, 70); if (g.on) { const id = under(e, 34); G.hot = null; if (id && id !== g.id) hit(id, g.id); else refresh(); return; } if (e.pointerType !== 'mouse') G.hot = null; if (g.id) hit(g.id); else if (G.sel) { G.sel = null; refresh(); } };
document.addEventListener('pointerup', letGo); document.addEventListener('pointercancel', letGo);

const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : $('scrGame');
const zoneOf = e => e.closest('#tags') ? 'body' : e.closest('.ctl') ? 'ctl' : e.closest('#panel') ? 'panel' : e.closest('.bank') ? 'bank' : e.closest('.foot') ? 'foot' : '', nameOf = e => e.dataset.k || e.id, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
const seatOf = ls => !$('ov').hidden ? ls.find(e => e.classList.contains('big')) || ls[0] : !G.S ? ls.find(e => nameOf(e) === 'start') || ls[0] : G.grow ? ls.find(e => e.classList.contains('cur')) || ls.find(e => e.classList.contains('can')) || ls.find(e => e.classList.contains('hex')) || ls[0] : ls.find(e => G.sel && nameOf(e) === 'm' + G.sel) || ls.find(e => nameOf(e) === 'mlu') || ls[0];
// 자판 화살표 · 컨트롤러 방향(d 1 왼 · 2 오 · 3 위 · 4 아래): 그쪽에 보이는 가장 가까운 단추로(장부 장기의 것과 같다)
function toward(cur, d) {
  const dx = [0, -1, 1, 0, 0][d], dy = [0, 0, 0, -1, 1][d], ls = buttons(), box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; }, p = box(cur), z = zoneOf(cur), from = G.trail; let best = null, bs = Infinity; if (from && from.to === nameOf(cur) && from.d === [0, 2, 1, 4, 3][d]) best = ls.find(e => nameOf(e) === from.at) || null;
  if (!best) for (const e of ls) { if (e === cur) continue; const q = box(e), f = (q.x - p.x) * dx + (q.y - p.y) * dy, s = dx ? Math.abs(q.y - p.y) : Math.abs(q.x - p.x), beside = s < (dx ? p.h + q.h : p.w + q.w) * .8, same = zoneOf(e) === z; if (f < 6) continue; if (!beside && s > f * (dx ? same ? 1.6 : .7 : 3)) continue; const off = dy ? Math.max(0, s - Math.max(p.w, q.w)) + s * .1 : s, k = (f + off * 1.5) * (beside ? 1 : 1 + s / f / 2) * (same ? .7 : 1) + (beside || s <= f * 1.6 ? 0 : 1e5); if (k < bs) { bs = k; best = e; } }
  G.trail = best && { at: nameOf(cur), to: nameOf(best), d }; return best;
}
const peek = el => { const id = el && el.dataset && el.dataset.act === 'hit' ? el.dataset.id : null; if (G.S && G.hot !== id) { G.hot = id; tagLook(); } };
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : seatOf(ls); if (to) { to.focus(); peek(to); } }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || SH.on) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k], lo = k.toLowerCase(); document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(ar); }
  if (k === 'Escape') { e.preventDefault(); const f = back(); if (f) f(); return; } if (!G.S || !$('ov').hidden) return;
  if (k === ' ') { e.preventDefault(); if (!e.repeat) togglePause(); } else if (lo === 'e' || k === 'ㄷ') openGrow(!G.grow); else if (lo === 's' || k === 'ㄴ') ACT.speed(); else if (lo === 'h' || k === 'ㅗ') hint(); else if ('123'.includes(k) && G.grow) { G.tab = +k - 1; G.pick = null; panel(); refresh(); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
const back = () => !$('ov').hidden ? (G.ovId === 'end' ? title : ovClose) : G.S && G.grow ? () => { if (TUT[G.tut]) return deny(TUT[G.tut].text); const k = G.pick; if (k && !(k.k === 'sym' ? G.S.sym[k.id] !== undefined : G.S.grown[k.id] || !GROW[k.id])) { G.pick = null; panel(); refresh(); PD.sync(); } else openGrow(false); } : G.sel ? () => { G.sel = null; refresh(); PD.sync(); } : G.S ? ACT.quit : null;
const tabBy = d => { if (G.S && G.grow && $('ov').hidden && !TUT[G.tut]) { G.tab = (G.tab + d + 3) % 3; G.pick = null; panel(); refresh(); PD.sync(); } }, live = f => () => { if (G.S && $('ov').hidden && G.at === 'play') f(); };
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.grow ? 'g' + G.tab : 'p', pick: ls => seatOf(ls), key: e => e.dataset.k, zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote, back,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); setTimeout(() => peek(document.querySelector('.padc')), 0); }, any: () => { JU.unlock(); music(); },
  on: { x: live(() => openGrow(!G.grow)), y: live(hint), l: () => tabBy(-1), r: () => tabBy(1), zl: live(togglePause), zr: live(() => ACT.speed()), plus: () => { if (!$('ov').hidden) return; if (!G.S) start(); else togglePause(); }, minus: () => { if ($('ov').hidden && !G.S) how(); } },
});

// ---------- 한 장면 ----------
const st = () => W.st;
function layout() {
  if (!W) return; W.st.size(); const u = JU.unit(), w = W.st.w, h = W.st.h, tall = h > w;
  if (!G.S) { const m = $('scrTitle').querySelector('.mast').getBoundingClientRect(), s = $('scrTitle').querySelector('.sheet').getBoundingClientRect(); W.fit(tall ? { l: 8, r: w - 8, t: m.bottom + 8 * u, b: s.top - 8 * u } : { l: 16 * u, r: m.left - 24 * u, t: 26 * u, b: h - 20 * u }); return; }
  const side = $('side').getBoundingClientRect(), nw = $('news').getBoundingClientRect(), td = $('todo').getBoundingClientRect(); W.fit(tall ? { l: 26 * u, r: w - 22 * u, t: td.bottom + 8 * u, b: nw.top - 20 * u } : { l: 44 * u, r: side.left - 36 * u, t: td.bottom + 8 * u, b: nw.top - 32 * u }); place();
}
let last = 0, slow = 0, low = 0, heart = 0;
function frame(dt, blank) {
  if (W.st.size() || (SH.on && G.S && !blank && low !== (low = $('news').getBoundingClientRect().top))) layout(); S3.tick(dt); const S = G.S;
  if (S && G.at !== 'title') {
    if (running()) { const t = TUT[G.tut]; S.tick(Math.min(dt, .1), G.speed); drain(); if (t && t.till && t.till(S)) tutGo(G.tut + 1); if (S.needle) { const b = $('call').querySelector('.bar b'); if (b) b.style.width = Math.max(0, S.needle.t / S.needle.T * 100) + '%'; W.lift(1 - S.needle.t / S.needle.T); } gossip(dt); heart -= dt; if (heart <= 0 && (S.cure > 80 || S.gi < 15)) { heart = 1.5; snd('beat', { g: .5 }); feel('beat'); } }
    if (S.over && G.at === 'play') { G.over -= dt; if (G.over <= 0 || JU.fast) finish(); }
    if (blank) return; movePins(dt); W.show(S, dt); W.ill = 1 - S.gi / 100; W.pale(W.ill); W.face(S.gi > 68 ? 0 : S.gi > 34 ? 1 : 2); W.day(S.hour + (S.hourT || 0) / CORE.K.hour); slow -= dt; if (slow <= 0 && G.at === 'play') { slow = .12; refresh(); music(); }
  } else if (G.demo) { const D = G.demo; D.tick(Math.min(dt, .1), 1.3); D.take(); if (blank) return; W.show(D, dt); W.day(3); if (D.count() === 12 && ORDER.every(id => D.lv(id) > .95)) { G.demoT += dt; if (G.demoT > 4) demo(); } }
  W.frame(dt);
}
function loop(t) { if (window.MK_APP.stop) return; requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }
function boot(d) {
  load(d); document.querySelector('.mast .lead').innerHTML = an(document.querySelector('.mast .lead').textContent); document.querySelector('#gi em').innerHTML = an('正氣'); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  setTimeout(() => {
    try { W = WORLD.build($('cv'), { keep: Q.has('keep'), h: Q.has('rough') ? .07 : undefined }); } catch (e) { console.error(e); $('load').textContent = '이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.'; return; }
    $('load').remove(); title(); if (Q.has('go')) start(); requestAnimationFrame(loop); addEventListener('resize', () => { W.st.size(); layout(); if (G.S) { panel(); seen = {}; refresh(); } }); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => layout()); window.MK_APP.ready = true;
  }, 30);
}
const skip = s => { for (let i = 0; i < s * 20; i++) frame(.05, true); if (G.S || G.demo) W.show(G.S || G.demo, 0, true); slow = 0; frame(.001, 1); if (G.S) refresh(); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.MK_APP = { G, skip, st, db: () => db, frame, start, title, hit, openGrow, pickHex, buy, hint, finish, how, layout, refresh, pin, spotPin, movePins, clearPins: () => { pins.forEach(p => p.e.remove()); pins = []; }, ready: false, stop: Q.has('stop'), CORE, DATA, W: () => W };
if (hot && hot.snapshot) hot.snapshot(() => ({ db })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
