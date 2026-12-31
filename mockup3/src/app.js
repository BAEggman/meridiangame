/* 장부 장기 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 입체 판은 world.js(WORLD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const { UNITS, ORDER, COL, SIX, PAIRS, FOES, BIG } = DATA, KEY = 'janggi.v1';
// level 난이도 · tags 이름표를 보며 하나 · tut 첫 연습을 마쳤나 · seen 맞춰 본 것(유주 l:lu · 짝 p:lu-li · 무리 c:0) · wins 난이도마다 이긴 판
let db = { v: 1, sound: true, music: true, buzz: true, aBelow: false, level: 'mid', tags: true, tut: false, seen: {}, runs: 0, wins: {}, tips: {} };
const G = { S: null, W: null, F: null, at: 'title', sel: 0, look: null, drag: null, tut: -1, speed: 1, ovId: '', ovDone: null, wait: 0, found: [], told: {}, trail: null, last: 0 };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot; let st = null, IMG = {};
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0 ? a : b);
function load(d) { const take = o => { if (o && typeof o === 'object') db = Object.assign(db, o, { v: 1 }); }; try { take(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ } if (d && d.db) take(d.db); JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// ---------- 음악: 준비할 때는 느린 가락, 싸울 때는 북이 붙는다 ----------
const TUNE = [[5, 0, 0, 7, 0, 0, 9, 0, 7, 0, 0, 5], [7, 0, 0, 9, 0, 0, 12, 0, 9, 0, 7, 0], [9, 0, 0, 7, 0, 5, 7, 0, 0, 4, 0, 0], [5, 0, 7, 9, 0, 0, 7, 0, 5, 4, 0, 0]];      // 열두 칸 = 덩 · 덕 · 쿵 · 더러러러
function band(A, t, i) {
  const b = i % 12, bar = Math.floor(i / 12), m = TUNE[[0, 1, 0, 2, 0, 1, 3, 2][bar % 8]][b], war = G.at === 'fight', v = war ? .85 : .7;
  if (m) { const f = JU.note(m); JU.osc(A, t, { f: f * 1.02, f2: f, glide: .03, dur: .5, g: .055 * v, a: .002, type: 'triangle' }); JU.osc(A, t, { f: f * 2, dur: .16, g: .014 * v, a: .001 }); }
  if (b === 0 || (war && b === 6)) JU.osc(A, t, { f: 130, f2: 58, glide: .06, dur: .22, g: war ? .13 : .06, a: .002, drive: 1.7 });
  if (b === 3 || b === 9 || (war && (b === 4 || b === 10))) JU.nz(A, t, { f: 1900, dur: .05, g: war ? .04 : .016, q: 1.1 }); if (war && b % 3 === 2) JU.nz(A, t, { type: 'highpass', f: 7000, dur: .02, g: .012 });
}
function music() { if (db.sound && db.music && !JU.fast) { const bpm = G.at === 'fight' ? 460 : 330; if (!JU.bed.on) JU.bed.start(band, bpm); else JU.bed.bpm = bpm; } else JU.bed.stop(); }

// ---------- 작은 조각들 ----------
const han = id => UNITS[id].han, seal = (id, cls = '') => `<b class="seal${UNITS[id].dark ? ' lt' : ''}${han(id).length > 1 ? ' two' : ''} ${cls}" style="--h:${UNITS[id].hue}">${han(id)}</b>`, coins = n => `<i class="won">${n}</i>`, owned = id => !!G.S && G.S.units.some(u => u.id === id), shown = id => db.tags || !G.S || owned(id);
const jo = (id, a, b) => han(id) + josa(UNITS[id].kor, a, b).slice(UNITS[id].kor.length);      // 한자 이름 뒤의 조사는 읽는 소리로 고른다
const nth = i => ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'][i] + ' 번째';
const pairFx = { in: '둘의 공격 +30%' }, sixFx = s => s.gi > 1 && s.hyeol > 1 ? '둘의 氣 · 血 모두 늘어남' : s.gi > 1 ? '둘의 氣가 30% 빨리 참' : '둘의 血 +22%';
// 경락 표: 세 줄 네 칸. 판에 올린 말이 켜지고, 짝이 맞으면 사이가 이어진다. big 이면 그림까지(도감)
function table(o = {}) {
  const S = o.free ? null : G.S, syn = S && S.syn(), on = id => o.free || (syn && syn.has.has(id)), have = id => o.free || owned(id), pair = p => o.free || (syn && syn.pairs.includes(p));
  const head = COL.map((c, i) => { const n = syn ? syn.col[i] : 0; return `<button class="th${n > 1 ? ' on' : ''}" data-act="seeCol" data-i="${i}" data-k="h${i}" style="grid-column:${i * 2 + 1}" aria-label="${c.n} ${n}종"><b>${c.n}</b>${o.free ? `<small>${c.way[0]} → ${c.way[1]}</small>` : `<span class="dots">${[1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`}</button>`; }).join('');
  const rows = [0, 1, 2].map(r => { const ids = ORDER.slice(r * 4, r * 4 + 4), ps = PAIRS.filter(p => p.r === r), at = (k, a) => ps.find(p => p.k === k && p.a === a), y = r * 2 + 2; return ids.map((id, i) => { const see = o.free || shown(id); return `<button class="tc${on(id) ? ' on' : have(id) ? ' have' : ''}${see ? '' : ' hid'}" data-act="see" data-id="${id}" data-k="c${id}" style="grid-column:${i * 2 + 1};grid-row:${y}" aria-label="${see ? UNITS[id].full : '아직 모르는 칸'}">${o.big ? `<img src="${IMG[id]}" alt="">` : ''}${see ? seal(id) : '<b class="seal q">?</b>'}</button>`; }).join('') + [at('in', ids[0]), at('six', ids[1]), at('in', ids[2])].map((p, i) => `<i class="bd ${p.k}${pair(p) ? ' on' : ''}" style="grid-column:${i * 2 + 2};grid-row:${y}">${o.big ? `<span>${p.n}</span>` : ''}</i>`).join('') + (p => `<i class="arc${pair(p) ? ' on' : ''}" style="grid-row:${y + 1}">${o.big ? `<span>${SIX[UNITS[p.a].six].n}</span>` : ''}</i>`)(at('six', ids[0])); }).join('');
  return `<div class="tb${o.big ? ' big3' : ''}">${head}${rows}</div>`;
}
function fxLines() {
  const S = G.S, s = S.syn(), out = []; s.on.forEach((n, i) => { if (n) out.push([COL[i].n, `${COL[i].fx[n - 1]}`, 'c' + i, n > 1]); }); const ins = s.pairs.filter(p => p.k === 'in'); if (ins.length) out.push(['表裏', `${ins.map(p => han(p.a) + han(p.b)).join(' · ')} 공격 +30%`]);
  s.pairs.filter(p => p.k === 'six').forEach(p => { const x = SIX[UNITS[p.a].six]; out.push([x.n, `${x.gb} · ${x.gi > 1 && x.hyeol > 1 ? '氣 血 둘 다' : x.gi > 1 ? '氣 +30%' : '血 +22%'}`]); }); return out;
}

// ---------- 첫 화면 ----------
function title() {
  G.S = G.F = null; G.at = 'title'; G.sel = 0; G.look = null; G.tut = -1; G.trail = null; document.body.dataset.at = 'title'; $('scrTitle').hidden = false; $('scrGame').hidden = true; $('hand').hidden = true; $('toast').innerHTML = ''; G.W.table(); segs(); toggles(); layout(); music(); PD.sync();
}
const TOTAL = 12 + PAIRS.length + 4, seenN = () => Object.keys(db.seen).length;
function segs() {
  $('segLevel').innerHTML = Object.entries(CORE.LEVEL).map(([k, l]) => `<button class="${db.level === k ? 'on' : ''}" data-act="level" data-v="${k}" data-k="lv${k}" aria-pressed="${db.level === k}">${l.n}</button>`).join(''); $('segTag').innerHTML = [[1, '이름표 보며'], [0, '이름표 가리고']].map(([v, n]) => `<button class="${+db.tags === v ? 'on' : ''}" data-act="tags" data-v="${v}" data-k="tg${v}" aria-pressed="${+db.tags === v}">${n}</button>`).join('');
  const w = Object.entries(db.wins).filter(x => x[1]).map(([k, n]) => `${CORE.LEVEL[k].n} ${n}번 이김`).join(' · '); $('record').textContent = `맞춰 본 이음과 짝 ${seenN()} / ${TOTAL}${w ? ' · ' + w : ''}`;
}
function toggles() { document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기` : ''; }

// ---------- 한 판 ----------
const FIRST = ['lu', 'li', 'st', 'sp', 'lu'];
function start(o = {}) {
  const tut = !db.tut && !Q.has('notut'), seed = o.seed || (Q.has('seed') ? +Q.get('seed') : Math.floor(Math.random() * 1e6) + 1); G.S = CORE.run({ seed, level: db.level, first: tut ? FIRST : null }); G.found = []; G.told = {}; G.tut = tut ? 0 : -1; G.speed = 1; db.runs++; save(); document.body.dataset.at = 'game'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('ov').hidden = true; G.W.clear(); G.W.tags(db.tags); prep(); banner(tut ? '연습 삼아 한 판' : '첫 싸움'); snd('drum', { f: 92, g: .7 }); snd('drum', { f: 120, g: .5, at: .2 });
}
const shut = off => $('bar').querySelectorAll('button').forEach(b => { b.disabled = off; });      // 싸우는 동안 가게의 단추는 컨트롤러 · 자판으로도 짚이지 않는다
function prep() { G.at = 'prep'; G.F = null; shut(false); G.sel = 0; G.look = null; document.body.dataset.at = 'game'; const was = $('scrGame').classList.contains('fighting'); $('scrGame').classList.remove('fighting'); G.W.sync(G.S); cells(); render(); layout(was); music(); tip(); PD.sync(); }
// 판의 단추들: 우리 칸 스물하나 · 대기석 일곱 · 적
function cells() {
  let h = ''; for (let r = 3; r < 6; r++) for (let c = 0; c < 7; c++) h += `<button class="hx" data-act="cell" data-at="g" data-c="${c}" data-r="${r}" data-k="g${c}_${r}"></button>`; for (let i = 0; i < CORE.BENCH; i++) h += `<button class="hx" data-act="cell" data-at="b" data-slot="${i}" data-k="b${i}"></button>`;
  h += G.S.foes().map(f => `<button class="hx foe" data-act="foe" data-c="${f.c}" data-r="${f.r}" data-kind="${f.kind}" data-big="${f.big ? 1 : ''}" data-k="${f.uid}" aria-label="${FOES[f.kind].n}"></button>`).join(''); $('cells').innerHTML = h; place();
}
const spotOf = b => b.dataset.at === 'b' ? { at: 'b', slot: +b.dataset.slot } : { at: 'g', c: +b.dataset.c, r: +b.dataset.r }, unitAt = p => G.S.units.find(u => u.at === p.at && (p.at === 'b' ? u.slot === p.slot : u.c === p.c && u.r === p.r)), unit = id => G.S && G.S.units.find(u => u.uid === id), btnOf = p => $('cells').querySelector(p.at === 'b' ? `[data-k="b${p.slot}"]` : `[data-k="g${p.c}_${p.r}"]`);
function place() { if (!G.S) return; const a = st.px(0, 0, 3), b = st.px(1, 0, 3), w = (b.x - a.x) * .94; for (const e of $('cells').children) { const p = e.dataset.at ? spotOf(e) : { at: 'g', c: +e.dataset.c, r: +e.dataset.r }, q = G.W.pos(p), z = st.px(q.x, .12, q.z); e.style.cssText = `left:${z.x.toFixed(1)}px;top:${z.y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${(w * .8).toFixed(1)}px`; } }

// ---------- 그리기(준비 시간) ----------
function render() {
  const S = G.S; if (!S) return; hud(); $('tbl').innerHTML = table(); const ls = fxLines(), L = S.longest(); $('fx').innerHTML = ls.map(l => `<p${l[3] ? ' class="mx"' : ''}><b>${l[0]}</b>${esc(l[1])}</p>`).join('') + (L > 1 ? `<p class="flow"><b>유주</b>${L}칸 이어짐</p>` : '') || '<p class="none">붙여 놓고 짝을 맞추면 여기에 힘이 적힙니다</p>';
  const row = $('shop'); row.innerHTML = S.shop.map((it, i) => { if (!it) return ''; const u = UNITS[it.id], n = S.copies(it.id), up = !it.sold && n >= 2, poor = S.gold < u.cost, hint = db.tags && !it.sold ? wants(it.id) : ''; return `<button class="cd${it.sold ? ' sold' : ''}${poor ? ' poor' : ''}${up ? ' up' : ''}" data-act="buy" data-i="${i}" data-id="${it.id}" data-k="s${i}" aria-label="${esc(it.sold ? '팔림' : `${shown(it.id) ? u.full : u.kor} ${u.cost}원`)}">${it.sold ? '' : `<img src="${IMG[it.id]}" alt=""><span class="nm">${seal(it.id)}<small>${shown(it.id) && db.tags ? u.name : u.kor}</small></span>${coins(u.cost)}${up ? '<em>별 오름</em>' : hint ? `<em class="ht">${hint}</em>` : n ? `<em class="has">${n}개 있음</em>` : ''}<kbd class="keyonly">${i + 1}</kbd>`}</button>`; }).join('');
  const nb = S.board().length; $('gold').innerHTML = `${coins(S.gold)}<span class="${nb >= S.size ? 'full' : ''}">판 ${nb} / ${S.size}</span>`; $('gold').setAttribute('aria-label', `돈 ${S.gold}원 · 판에 ${nb} / ${S.size}`); const R = document.querySelector('[data-act="roll"]'), Wd = document.querySelector('[data-act="widen"]'); R.innerHTML = `다시 뽑기 ${coins(1)}<kbd class="padonly">X</kbd>`; R.classList.toggle('poor', S.gold < 1); Wd.innerHTML = S.size >= CORE.K.top ? '자리 끝까지' : `자리 넓히기 ${coins(S.price)}<kbd class="padonly">Y</kbd>`; Wd.classList.toggle('poor', S.size >= CORE.K.top || S.gold < S.price); marks(); info(); todo();
}
// 이름표를 보며 할 때만: 사면 무엇이 맞는지 한 마디
function wants(id) { const S = G.S, on = new Set(S.board().map(u => u.id)); if (on.has(id)) return ''; const u = UNITS[id]; if (on.has(u.prev)) return `${han(u.prev)} 다음`; if (on.has(u.next)) return `${han(u.next)} 앞`; const p = PAIRS.find(p => (p.a === id && on.has(p.b)) || (p.b === id && on.has(p.a))); if (p) return `${p.n} 짝`; return S.syn().col[u.col] ? COL[u.col].n : ''; }
function hud() {
  const S = G.S, h = $('hp'); h.querySelector('b').style.width = S.hp / CORE.K.hp0 * 100 + '%'; h.querySelector('span').textContent = S.hp; h.classList.toggle('low', S.hp < 7); h.setAttribute('aria-valuenow', S.hp); $('pips').innerHTML = `<b>${S.round + 1}</b><i>/ ${S.rounds}</i><u>${DATA.ROUNDS.map((r, i) => `<s class="${i < S.round ? 'on' : i === S.round ? 'now' : ''}${r[0][0][0] === '!' ? ' boss' : ''}"></s>`).join('')}</u>`; document.querySelector('[data-act="speed"] span').textContent = '×' + G.speed;
}
// 빛나는 칸: 고른 말을 놓을 수 있는 곳, 유주로 이어지는 곳
function marks() {
  const S = G.S, u = unit(G.sel), ls = []; if (G.at !== 'prep') return G.W.mark([]); const step = TUT[G.tut]; if (step && step.cell) ls.push(Object.assign({ k: 'hint' }, step.cell));
  if (u) { const B = S.board().filter(v => v !== u), near = p => B.some(v => CORE.dist(v, p) === 1 && (UNITS[v.id].next === u.id || UNITS[u.id].next === v.id)); for (let r = 3; r < 6; r++) for (let c = 0; c < 7; c++) { if (step && step.cell) break; const o = unitAt({ at: 'g', c, r }); if (o && o !== u) continue; if (u.at === 'b' && S.room() <= 0 && !o) continue; ls.push({ k: near({ c, r }) ? 'link' : 'free', at: 'g', c, r }); } }
  G.W.mark(ls, G.sel, G.over);
}
// 오른쪽 설명: 고른 말 · 짚은 가게 말 · 적 · 무리
const bars = (n, c) => `<span class="lv2 ${c}"><i class="on"></i><i class="${n > 1 ? 'on' : ''}"></i></span>`;
function card(id, o = {}) {
  const u = UNITS[id], s = SIX[u.six], see = o.free || shown(id), p = PAIRS.filter(x => x.a === id || x.b === id), mate = k => { const x = p.find(y => y.k === k); return x.a === id ? x.b : x.a; };
  return `<div class="top"><img src="${IMG[id]}" alt=""><div>${see ? `<h3>${u.full}</h3><p>${u.fullk}</p>` : `<h3>${u.han}</h3><p>${u.kor}</p>`}</div></div>${see ? `<p class="ln"><b>${COL[u.col].n}</b>${COL[u.col].way[0]} → ${COL[u.col].way[1]} · ${u.hand ? '손은 뒷줄에서 던짐' : '발은 앞줄에서 버팀'}</p><p class="ln"><b>${s.gb}</b>氣 ${bars(s.gi, 'gi')} 血 ${bars(s.hyeol, 'hy')}</p><p class="ln"><b>짝</b>表裏 ${seal(mate('in'), 'sm')} ${s.n} ${seal(mate('six'), 'sm')}</p>` : '<p class="ln">이름표는 사고 나면 보입니다</p>'}<p class="ln sk"><b>${u.skill}</b>${u.own ? `<img src="${IMG['o' + u.own]}" alt=""><span>${see ? `<u>是主 ${u.own}</u> ` : ''}${u.does}</span>` : `<span>${u.does}</span>`}</p>${see ? `<p class="ln nx"><b>다음</b>${seal(id, 'sm')} → ${seal(u.next, 'sm')} <span>${u.meet[1]}에서 이어짐</span></p>` : ''}`;
}
function info() {
  const el = $('info'), S = G.S, u = unit(G.sel), L = G.look; let h = ''; if (!S) { el.hidden = true; return; }
  if (u && G.at === 'prep') h = `${card(u.id)}<button class="btn sell" data-act="sell" data-k="sell">되팔기 ${coins(S.worth(u))}<kbd class="padonly">ZL</kbd><kbd class="keyonly">E</kbd></button>`;
  else if (L && L.id) h = card(L.id); else if (L && L.kind) h = `<div class="top"><img src="${IMG['f' + L.kind]}" alt=""><div><h3>${L.big ? '큰 ' : ''}${FOES[L.kind].n}</h3><p>${FOES[L.kind].k}</p></div></div><p class="ln">${FOES[L.kind].does}</p>${L.big ? `<p class="ln">${BIG[L.kind]}</p>` : ''}`;
  else if (L && L.col !== undefined) { const c = COL[L.col], ids = ORDER.filter(id => UNITS[id].col === L.col); h = `<h3>${c.n} <small>${c.k}</small></h3><p class="ln"><b>${c.way[0]} → ${c.way[1]}</b>${L.col < 2 ? '손 경락' : '발 경락'}</p><p class="ln">${ids.map(id => shown(id) ? seal(id) : '<b class="seal q">?</b>').join(' ')}</p><p class="ln"><b>둘</b>${c.fx[0]}</p><p class="ln"><b>셋</b>${c.fx[1]}</p>`; }
  else if (G.at === 'prep' && matchMedia('(min-width: 900px) and (min-height: 470px)').matches) { const ks = {}; S.foes().forEach(f => { const k = f.kind + (f.big ? '!' : ''); ks[k] = (ks[k] || 0) + 1; }); h = `<h3>${nth(S.round)} 싸움의 적</h3><div class="foes">${Object.entries(ks).map(([k, n]) => { const b = k.endsWith('!'), d = k.replace('!', ''); return `<img src="${IMG['f' + d]}" alt=""><p><b>${b ? '큰 ' : ''}${FOES[d].n}</b>${b ? '' : ` ×${n}`}<br><small>${b ? BIG[d] : FOES[d].does}</small></p>`; }).join('')}</div>`; }
  el.hidden = !h; if (G.infoH !== h) { G.infoH = h; el.innerHTML = h; } seatTodo();
}
// 세운 화면에서는 할 일 한 줄이 표나 설명 바로 아래에 온다
function seatTodo() { const t = $('todo'); t.style.top = innerHeight > innerWidth ? Math.max($('left').getBoundingClientRect().bottom, $('info').hidden ? 0 : $('info').getBoundingClientRect().bottom) + 6 * JU.unit() + 'px' : ''; }
// 할 일 한 줄
function todo() {
  const S = G.S, el = $('todo'); if (G.at !== 'prep') return; const t = TUT[G.tut]; let s = '';
  if (t) s = t.text; else if (G.sel) s = PD.on ? 'A 놓기 · B 그만두기 · ZL 되팔기' : '놓을 칸을 누르세요. 초록 칸에 놓으면 유주가 이어집니다';
  else {
    const B = S.board(), room = S.room(), bench = S.bench().length, two = S.shop.find(it => it && !it.sold && S.copies(it.id) >= 2 && S.gold >= UNITS[it.id].cost), ls = S.links(), loose = B.find(a => { const b = B.find(v => v.id === UNITS[a.id].next); return b && !ls.some(l => l.a === a.uid); });
    if (!S.units.length) s = '아래 가게에서 말을 사세요'; else if (two) s = db.tags ? `${han(two.id)} 하나만 더 사면 별이 오릅니다` : '가게에 셋째 말이 있습니다. 사면 별이 오릅니다'; else if (room > 0 && bench) s = `대기석의 말을 판에 올리세요. ${room}자리 남았습니다`; else if (loose) s = db.tags ? `${han(loose.id)} 바로 곁에 ${jo(UNITS[loose.id].next, '을', '를')} 붙이면 유주가 이어집니다` : '판에 유주로 이어지는 둘이 떨어져 있습니다'; else if (room > 0 && S.gold > 0) s = `말을 더 사서 빈자리 ${room}곳을 채우세요`; else if (S.gold >= S.price && S.size < CORE.K.top && S.round > 0) s = '돈이 됩니다. 자리를 넓히면 말을 하나 더 올립니다'; else s = '다 됐으면 싸움을 시작하세요';
  }
  if (el._s !== s) { el._s = s; el.textContent = s; } hand();
}
// 이음 · 짝이 새로 맞았을 때 알린다. 판을 바꿀 때마다 부른다
function check() {
  const S = G.S, now = new Set([...S.links().map(l => 'l:' + l.from), ...S.syn().pairs.map(p => 'p:' + p.id), ...S.syn().on.flatMap((n, i) => n ? [`c:${i}${n > 1 ? '+' : ''}`] : [])]), old = G.nowOn || new Set(), add = [...now].filter(k => !old.has(k)); G.nowOn = now; if (!add.length) return;
  const li = add.filter(k => k[0] === 'l'), L = S.longest(); if (li.length) { for (let i = 0; i < Math.min(L, 8); i++) snd('pluck', { f: JU.note(5 + i), g: .2, at: i * .07 }); feel('link'); } else { snd('chime', { f: JU.note(9), g: .14 }); snd('chime', { f: JU.note(12), g: .14, at: .09 }); feel('good'); }
  const k = li[0] || add[0], v = k.slice(2); let s = ''; if (k[0] === 'l') s = `<span>${seal(v)} → ${seal(UNITS[v].next)} <b>${UNITS[v].meet[1]}</b>에서 이어집니다</span>`; else if (k[0] === 'p') { const p = PAIRS.find(x => x.id === v); s = `<span>${seal(p.a)} ${seal(p.b)} <b>${p.n}</b> ${p.k === 'in' ? '짝 · 둘의 공격 +30%' : `짝 · ${SIX[UNITS[p.a].six].gb} · ${sixFx(SIX[UNITS[p.a].six])}`}</span>`; } else { const c = COL[+v[0]]; s = `<span><b>${c.n}</b> ${c.way[0]} → ${c.way[1]} · ${c.fx[v[1] ? 1 : 0]}</span>`; } toast(s, 'good', 2600);
}
const record = () => { const S = G.S; for (const k of [...S.links().map(l => 'l:' + l.from), ...S.syn().pairs.map(p => 'p:' + p.id), ...S.syn().on.flatMap((n, i) => n ? ['c:' + i] : [])]) { S.seen[k] = 1; if (!db.seen[k]) { db.seen[k] = 1; G.found.push(k); } } save(); };

// ---------- 하는 일 ----------
const deny = (text, el) => { snd('clack', { g: .3 }); feel('deny'); if (text) toast(`<span>${text}</span>`, 'bad', 1700); if (el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); } };
function events() { for (const e of G.S.take()) { if (e.t === 'merge') { G.W.sync(G.S); G.W.poof(e.u, '#ffd34d'); const v = G.W.at(e.u); if (v) v.pop = .3; snd('run', { notes: e.star > 2 ? [7, 9, 12, 14, 17] : [7, 9, 12, 14], inst: 'chime', g: .16, gap: .07 }); feel('merge'); toast(`<span>${seal(e.id)} 셋이 모여 <b>${'★'.repeat(e.star)}</b></span>`, 'good', 2200); if (G.sel && !unit(G.sel)) G.sel = 0; } } }
function buy(i) {
  if (G.at !== 'prep') return; const S = G.S, it = S.shop[i], el = $('shop').querySelector(`[data-i="${i}"]`); if (TUT[G.tut] && TUT[G.tut].buy && it && it.id !== TUT[G.tut].buy) return deny(TUT[G.tut].text, el); if (it && it.sold) return; const r = S.buy(i); if (r === 'poor') return deny('돈이 모자랍니다', $('gold')); if (r === 'full') return deny('대기석이 찼습니다. 판에 올리거나 되파세요', el); if (r !== 'ok') return;
  snd('coin', { g: .24, i }); snd('clack', { g: .26, f: 760, at: .06 }); feel('buy'); G.sel = 0; const u = S.units[S.units.length - 1]; G.look = { id: it.id }; G.W.sync(S); events(); if (u && unit(u.uid)) G.W.poof(u.uid, UNITS[u.id].hue); after(true);
}
function after(keep) { if (!keep) G.look = null; G.W.sync(G.S); check(); tutNext(); render(); PD.sync(); }
function roll() { if (G.at !== 'prep') return; if (TUT[G.tut]) return deny(TUT[G.tut].text); if (!G.S.roll()) return deny('돈이 모자랍니다', $('gold')); snd('fan', { g: .3 }); feel('page'); render(); for (const [i, e] of [...$('shop').children].entries()) JU.enter(e, { y: 16, delay: i * 35 }); PD.sync(); }
function widen() { if (G.at !== 'prep') return; if (TUT[G.tut]) return deny(TUT[G.tut].text); const r = G.S.widen(); if (r === 'poor') return deny('돈이 모자랍니다', $('gold')); if (r === 'top') return deny('자리는 여덟까지입니다'); snd('drum', { f: 110, g: .5 }); snd('run', { notes: [5, 7, 9, 12], inst: 'pluck', g: .16 }); feel('stamp'); toast(`<span>이제 <b>${G.S.size}자리</b> · 비싼 말이 더 자주 나옵니다</span>`, 'good', 2200); after(); }
function sell(id = G.sel) { const S = G.S, u = unit(id); if (!u || G.at !== 'prep') return; if (TUT[G.tut]) return deny(TUT[G.tut].text); G.W.poof(id, '#ffd34d'); const g = S.sell(id); S.take(); G.sel = 0; snd('coin', { g: .3, i: 1 }); snd('coin', { g: .24, i: 3, at: .08 }); feel('buy'); toast(`<span>${seal(u.id)} 되팔아 <b>+${g}원</b></span>`, '', 1500); after(); }
function putAt(id, to) {
  const S = G.S, r = S.move(id, to); if (r === 'full') return deny(`판에는 ${S.size}까지만 섭니다. 자리를 넓히거나 다른 말과 바꾸세요`); if (r !== 'ok') return false; S.take(); snd('stamp', { g: .34 }); snd('clack', { g: .3, f: 620 }); feel('put'); G.sel = 0; after(); return true;
}
function cell(b) { if (G.at !== 'prep') return; const p = spotOf(b), u = unitAt(p); if (G.sel) { if (u && u.uid === G.sel) { G.sel = 0; snd('tick', { g: .1 }); render(); return PD.sync(); } const at = G.sel; if (putAt(at, p) !== true && u) { G.sel = u.uid; render(); } return; } if (!u) return; G.sel = u.uid; G.look = null; snd('tick', { g: .14, f: JU.note(9) }); feel('press'); render(); PD.sync(); }

// ---------- 싸움 ----------
function fight() {
  const S = G.S; if (G.at !== 'prep' || !S) return; const t = TUT[G.tut]; if (t && !t.go) return deny(t.text); if (!S.units.length) return deny('말을 하나라도 사세요'); JU.unlock(); G.sel = 0; G.look = null; G.over = null; S.fight(); if (S.fills.length) { check(); toast('<span>빈자리는 대기석의 말로 채웠습니다</span>', '', 1800); } record(); G.F = S.F; G.at = 'fight'; if (G.tut >= 0) { G.tut = -1; db.tut = true; save(); } $('hand').hidden = true; G.W.sync(S); G.W.begin(G.F); G.W.mark([]); $('scrGame').classList.add('fighting'); shut(true); layout(true); $('todo').textContent = $('todo')._s = ''; $('tbl').innerHTML = table(); info(); G.wait = .55; G.done = 0; music(); banner(S.foes().some(f => f.big) ? `큰 ${FOES[S.foes().find(f => f.big).kind].n}` : `${nth(S.round)} 싸움`); snd('drum', { f: 88, g: .75 }); snd('drum', { f: 118, g: .55, at: .17 }); snd('drum', { f: 88, g: .8, at: .33 }); feel('war'); PD.sync();
}
const lim = {}, every = (k, ms) => { const n = performance.now(); if (n - (lim[k] || 0) < ms) return false; lim[k] = n; return true; };
const CRY = { lu: () => snd('whoosh', { g: .4, dur: .5, up: 1 }), li: () => { snd('whoosh', { g: .2 }); snd('pop', { f: 260, g: .3, at: .32 }); }, st: () => snd('pluck', { f: JU.note(3), g: .34 }), sp: () => snd('bell', { g: .12 }), ht: () => snd('stamp', { g: .8, at: .26 }), si: () => { snd('pop', { f: 420, g: .2 }); snd('pot', { g: .24, at: .36 }); }, bl: () => { snd('snap', { g: .34 }); snd('whoosh', { g: .3, dur: .16 }); }, ki: () => snd('drum', { f: 62, g: .8 }), pc: () => snd('chime', { f: JU.note(7), g: .16 }), sj: () => snd('pop', { f: 560, g: .24 }), gb: () => { snd('whoosh', { g: .26, dur: .4 }); snd('thud', { g: .7, at: .42 }); }, lv: () => { snd('whoosh', { g: .34, dur: .16 }); snd('snap', { g: .3, at: .26 }); } };
function on(e) {
  G.W.on(e); if (e.t === 'blow') { if (every('blow', 70)) snd(e.far ? 'tick' : 'rim', { g: e.far ? .035 : .07, f: JU.note(3) }); } else if (e.t === 'art') { CRY[e.id](); if (['ht', 'ki', 'gb'].includes(e.id) && every('boom', 160)) feel('boom', { at: e.id === 'ki' ? 0 : 260 }); }
  else if (e.t === 'flow') { snd('chime', { f: JU.note(5 + Math.min(9, e.n)), g: .16 }); if (every('flow', 120)) feel('tick'); G.best = Math.max(G.best || 0, e.n); } else if (e.t === 'cast') { if (e.n > 2) combo(e.n); } else if (e.t === 'roar') { snd('gong', { f: 74, g: .4, dur: 1.4 }); feel('boom'); } else if (e.t === 'die') { snd(e.side ? 'pop' : 'thud', { g: e.side ? .2 : .5, f: 240 }); if (!e.side) feel('press'); }
}
function combo(n) { let c = document.querySelector('.combo'); if (!c) { c = document.createElement('div'); c.className = 'combo'; $('scrGame').appendChild(c); } c.innerHTML = `유주 <b>${n}</b>연속`; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); clearTimeout(G.comboT); G.comboT = setTimeout(() => c.remove(), JU.fast ? 10 : 1100); }
function settle() {
  const S = G.S, r = S.settle(); S.take(); G.nowOn = null; if (r.win) { banner('이겼습니다', 'win'); snd('run', { notes: [5, 7, 9, 12, 14], g: .16, gap: .08 }); feel('good'); } else { banner(`正氣 −${r.lost}`, 'lose'); snd('drum', { f: 60, g: .85, dur: .8 }); feel('hurtme'); JU.flash('#c8201a', { a: .26 }); hud(); const h = $('hp'); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); }
  if (S.over) { setTimeout(() => { if (G.S === S) finish(); }, JU.fast ? 0 : 1200); return; } const go = () => { if (G.S !== S) return; prep(); const bits = [`버는 돈 ${r.income}`, r.bonus ? `이긴 값 ${r.bonus}` : '', r.bank ? `모은 돈의 이자 ${r.bank}` : ''].filter(Boolean); toast(`<span><b>+${r.pay}원</b> · ${bits.join(' · ')}</span>`, '', 2400); snd('coin', { g: .24 }); if (S.due()) gift(); }; setTimeout(go, JU.fast ? 0 : 1150);
}
// 세 번째 · 여섯 번째 싸움 뒤: 셋 가운데 하나를 받는다
function gift() {
  const S = G.S, g = G.gift = S.gift(), u = g.of && UNITS[g.of], q = g.k === 'next' ? `${u.han} 다음으로 이어지는 경락은?` : g.k === 'in' ? `${u.han}의 表裏 짝은?` : g.k === 'six' ? `${u.han}처럼 ${SIX[u.six].n}인 경락은?` : `${g.own}${g.own === '氣' ? '를' : '을'} 맡은(是主) 경락은?`;
  ov('gift', `<p class="over">덤으로 말 하나를 받습니다</p><h2>${q}</h2><p class="lead">맞히면 별 둘, 틀려도 맞는 말을 별 하나로 받습니다</p>${g.k === 'own' ? `<img class="ask" src="${IMG['o' + g.own]}" alt="">` : `<img class="ask" src="${IMG[g.of]}" alt="">`}<div class="opts">${g.opts.map((id, i) => `<button class="opt" data-act="pick" data-id="${id}" data-k="q${i}"><img src="${IMG[id]}" alt=""><b>${han(id)}</b><small>${UNITS[id].kor}</small></button>`).join('')}</div>`); snd('gong', { f: 132, g: .26, dur: 1.2 });
}
function pick(id) {
  const S = G.S, g = G.gift; if (!g) return; G.gift = null; const ok = S.open(g, id), a = UNITS[g.a], u = g.of && UNITS[g.of], why = g.k === 'next' ? `${u.han} → ${a.han} · ${u.meet[1]}에서 이어집니다` : g.k === 'in' ? `${[u, a].sort((x, y) => x.i - y.i).map((x, i) => i ? jo(x.id, '은', '는') : x.han).join(' · ')} 겉과 속(表裏) 짝입니다` : g.k === 'six' ? `${u.full} · ${a.full}` : `${a.full} 是主${g.own}所生病`; if (ok) { snd('run', { notes: [7, 9, 12, 14], inst: 'chime', g: .18 }); feel('good'); } else { snd('thud', { g: .5 }); feel('wrong'); }
  ov('why', `<p class="over${ok ? ' yes' : ' no'}">${ok ? '맞았습니다' : `${jo(id, '은', '는')} 아닙니다`}</p><img class="ask" src="${IMG[g.a]}" alt=""><h2>${a.han} <span class="gst">${ok ? '★★' : '★'}</span></h2><p class="lead">${why}</p><div class="row end"><button class="big" data-act="close" data-k="close">받기</button></div>`, () => { events(); G.look = { id: g.a }; after(true); });
}
function finish() {
  const S = G.S, win = S.won; G.at = 'end'; if (win) db.wins[S.level] = (db.wins[S.level] || 0) + 1; save(); snd(win ? 'run' : 'gong', win ? { notes: [5, 7, 9, 10, 12, 14, 17], g: .16, gap: .09 } : { f: 82, g: .5, dur: 2 }); feel(win ? 'gong' : 'lose'); const ls = ORDER.filter(id => S.seen['l:' + id]), ps = PAIRS.filter(p => S.seen['p:' + p.id]), rest = ORDER.filter(id => !db.seen['l:' + id]).slice(0, 3), lv = Object.keys(CORE.LEVEL), up = win && lv[lv.indexOf(S.level) + 1];
  const name = k => k[0] === 'l' ? `${han(k.slice(2))} → ${han(UNITS[k.slice(2)].next)}` : k[0] === 'p' ? (p => `${p.n} ${han(p.a)} · ${han(p.b)}`)(PAIRS.find(p => p.id === k.slice(2))) : COL[+k[2]].n;
  ov('end', `<h2>${win ? '正氣를 지켰습니다' : `${nth(S.round)} 싸움에서 졌습니다`}</h2><p class="lead">${[`싸움 ${S.fights}번 · 이김 ${S.wins}`, win ? `남은 正氣 ${S.hp}` : '', S.best > 1 ? `유주 가장 길게 ${S.best}연속` : ''].filter(Boolean).join(' · ')}</p><ol class="ring" aria-label="유주 열두 이음">${ORDER.map(id => `<li class="${S.seen['l:' + id] ? 'on' : db.seen['l:' + id] ? 'was' : ''}">${seal(id)}<i></i></li>`).join('')}</ol><p class="lead">이번 판에 이은 유주 <b>${ls.length}</b> / 12 · 맞춘 짝 <b>${ps.length}</b> / 12</p>${G.found.length ? `<p class="new"><b>처음 맞춤</b> ${G.found.slice(0, 9).map(k => `<i>${name(k)}</i>`).join('')}${G.found.length > 9 ? `밖에 ${G.found.length - 9}가지` : ''}</p>` : ''}${rest.length ? `<p class="fine">아직 안 이어 본 것: ${rest.map(id => `${han(id)} → ${han(UNITS[id].next)}`).join(' · ')}</p>` : '<p class="fine">열두 이음을 모두 맞춰 보았습니다.</p>'}<div class="row end">${up ? `<button class="big" data-act="harder" data-v="${up}" data-k="harder">${CORE.LEVEL[up].n}으로</button><button class="btn" data-act="start" data-k="again">한 판 더</button>` : '<button class="big" data-act="start" data-k="again">한 판 더</button>'}<button class="btn" data-act="book" data-k="ebook">경락 표</button><button class="btn" data-act="home" data-k="home">처음으로</button></div>`);
}

// ---------- 첫 판 길잡이 ----------
const has = (id, at) => G.S.units.some(u => u.id === id && (!at || u.at === at)), TUT = [
  { text: '가게에서 肺를 누르면 삽니다', buy: 'lu', el: () => $('shop').children[0], done: () => has('lu') }, { text: '大腸도 사세요. 肺의 表裏 짝이고, 유주로도 肺 바로 다음입니다', buy: 'li', el: () => $('shop').children[1], done: () => has('li') }, { text: '胃도 사세요. 유주는 肺 → 大腸 → 胃 로 흐릅니다', buy: 'st', el: () => $('shop').children[2], done: () => has('st') },
  { text: '肺를 끌어다 뒷줄 붉은 칸에 놓으세요. 손 경락은 뒤에서 던집니다', id: 'lu', cell: { at: 'g', c: 3, r: 5 }, done: () => has('lu', 'g') }, { text: '大腸을 肺 바로 곁에 놓으세요. 붙어 있어야 유주가 이어집니다', id: 'li', cell: { at: 'g', c: 4, r: 5 }, done: () => has('li', 'g') }, { text: '胃는 그 앞 붉은 칸에. 발 경락은 앞에서 버팁니다', id: 'st', cell: { at: 'g', c: 4, r: 4 }, done: () => has('st', 'g') },
  { text: '싸움을 시작하면 저절로 싸웁니다', go: true, el: () => $('go'), done: () => false },
];
function tutNext() { while (TUT[G.tut] && TUT[G.tut].done()) G.tut++; }
// 짚어 주는 손: 가게에서는 살 말, 판에서는 옮길 말과 놓을 칸 사이를 오간다
function hand() { const t = TUT[G.tut], h = $('hand'); if (!t || G.at !== 'prep' || !$('ov').hidden) { h.hidden = true; return; } let e = t.el && t.el(), x, y; if (t.cell) { const u = G.S.units.find(v => v.id === t.id && v.at === 'b'), k = u && G.sel !== u.uid && !(performance.now() % 2400 > 1100); e = btnOf(k ? u : t.cell); } if (!e) { h.hidden = true; return; } const r = e.getBoundingClientRect(); x = r.left + r.width * .55; y = r.top + r.height * .5; h.hidden = false; h.style.left = x + 'px'; h.style.top = y + 'px'; }
const TIPS = { 1: '같은 말 셋을 모으면 하나로 합쳐 별이 오릅니다', 2: '왼쪽 표에서 줄을 채워 보세요. 한 줄이 유주 한 바퀴입니다', 4: '자리를 넓힐수록 2원 · 3원 말이 자주 나옵니다' };
function tip() { const r = G.S.round; if (TIPS[r] && !db.tips[r]) { db.tips[r] = 1; save(); setTimeout(() => { if (G.at === 'prep') toast(`<span>${TIPS[r]}</span>`, 'info', 5200); }, JU.fast ? 0 : 900); } }

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; $('hand').hidden = true; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
function how() { ov('how', `<h2>놀이법</h2><ul class="how"><li><img src="${IMG.st}" alt=""><p><b>사서 놓으면 저절로 싸웁니다.</b> 손 경락(手)은 뒤에서 던지고 발 경락(足)은 앞에서 버팁니다. 같은 말 셋을 모으면 별이 오릅니다.</p></li><li><img src="${IMG.o氣}" alt=""><p><b>유주 차례로 붙여 놓으세요.</b> 肺 곁에 大腸, 大腸 곁에 胃. 앞 경락이 기술을 쓰면 다음 경락에 氣가 넘어가 기술이 잇달아 터지고, 이어질수록 세집니다.</p></li></ul><p class="lead">힘은 모두 이 표 한 장에서 나옵니다</p>${table({ free: true })}<ul class="keys3"><li><b>줄</b> 왼쪽에서 오른쪽으로 읽으면 유주 한 바퀴. 첫 줄이 1원, 둘째 줄이 2원, 셋째 줄이 3원</li><li><b>붉은 이음</b> 表裏 짝: 둘의 공격이 오름</li><li><b>푸른 이음</b> 이름이 같은 짝(太陰끼리 …): 氣血多少대로 氣나 血이 늘어남</li><li><b>칸</b> 둘이나 셋을 모으면 우리 모두 세짐</li></ul><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`); }
function book(id) { G.bookId = id || G.bookId || 'lu'; const done = G.ovId === 'end' ? finishAgain : null; ov('book', `<div class="bk"><div>${table({ free: true, big: true })}<p class="fine">왼쪽에서 오른쪽, 위에서 아래로 읽으면 유주 차례 · 마지막 肝은 다시 肺로</p></div><div class="det">${card(G.bookId, { free: true })}<p class="ln"><b>때</b>${UNITS[G.bookId].hour}時</p></div></div><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`, done || G.bookDone || null); if (done) G.bookDone = done; $('ovBody').querySelectorAll('.tc').forEach(b => b.classList.toggle('cur', b.dataset.id === G.bookId)); }
const finishAgain = () => { G.bookDone = null; const w = db.wins[G.S.level]; if (G.S.won) db.wins[G.S.level] = w - 1; finish(); };
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = html; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => t.remove(), JU.fast ? 60 : ms || 2200); }
function banner(text, cls) { document.querySelectorAll('.banner').forEach(b => b.remove()); const e = document.createElement('div'); e.className = 'banner ' + (cls || ''); e.textContent = text; $('scrGame').appendChild(e); setTimeout(() => e.remove(), JU.fast ? 10 : 1500); }

// ---------- 누르기 · 끌기 ----------
const ACT = {
  start: () => start(), harder: b => { db.level = b.dataset.v; save(); start(); }, home: () => { $('ov').hidden = true; G.ovId = ''; G.ovDone = null; title(); }, level: b => { db.level = b.dataset.v; save(); segs(); PD.sync(); }, tags: b => { db.tags = b.dataset.v === '1'; save(); segs(); PD.sync(); }, how, book: () => book(), see: b => G.ovId === 'book' ? book(b.dataset.id) : G.ovId ? 0 : look({ id: b.dataset.id }), seeCol: b => { if (!G.ovId) look({ col: +b.dataset.i }); }, foe: b => look({ kind: b.dataset.kind, big: !!b.dataset.big }), close: ovClose,
  cell, buy: b => buy(+b.dataset.i), roll, widen, sell: () => sell(), fight, pick: b => pick(b.dataset.id), speed: () => { G.speed = G.speed === 1 ? 2 : 1; hud(); snd('tick', { g: .14 }); }, quit: () => ov('quit', '<h2>이 판을 그만둘까요?</h2><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="home" data-k="home">그만두기</button></div>'),
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
function look(o) { if (!G.S) return; G.sel = 0; G.look = o; marks(); info(); todo(); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (G.noClick) { G.noClick = false; return; } if (!b || b.disabled) { if (G.S && G.at === 'prep' && $('ov').hidden && !e.target.closest('#info') && (G.sel || G.look)) { G.sel = 0; G.look = null; render(); PD.sync(); } return; } JU.unlock(); music(); const a = b.dataset.act; if (!['cell', 'buy', 'roll', 'widen', 'sell', 'fight', 'pick', 'speed'].includes(a)) { snd('wood', { g: .22 }); feel('tap'); } if (ACT[a]) ACT[a](b, e); });
let grab = null;
$('cells').addEventListener('pointerdown', e => { G.noClick = false; const b = e.target.closest('.hx'); if (!b || !b.dataset.at || G.at !== 'prep' || !e.isPrimary || e.button) return; const u = unitAt(spotOf(b)); grab = u ? { id: u.uid, x: e.clientX, y: e.clientY, p: e.pointerId, on: false } : null; });
const nearCell = (x, y) => { let best = null, bd = 1e9; for (const b of $('cells').children) { if (!b.dataset.at) continue; const r = b.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); if (d < bd) { bd = d; best = b; } } return best && bd < best.getBoundingClientRect().width * .75 ? best : null; }, overBar = (x, y) => { const r = $('bar').getBoundingClientRect(); return y > r.top && x > r.left && x < r.right; };
document.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.p) return; if (!grab.on) { if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7 * JU.unit()) return; grab.on = true; G.sel = grab.id; G.look = null; render(); $('scrGame').classList.add('drag'); $('bin').hidden = false; $('bin').innerHTML = `여기 놓으면 되팔기 ${coins(G.S.worth(unit(grab.id)))}`; snd('tick', { g: .12, f: JU.note(9) }); }
  G.W.drag(grab.id, e.clientX, e.clientY); const b = nearCell(e.clientX, e.clientY), s = overBar(e.clientX, e.clientY); $('bin').classList.toggle('on', s); G.over = b && !s ? spotOf(b) : null; marks();
});
const letGo = e => { if (!grab || e.pointerId !== grab.p) return; const g = grab; grab = null; if (!g.on) return; $('scrGame').classList.remove('drag'); $('bin').hidden = true; G.over = null; G.W.drop(g.id); G.noClick = true; setTimeout(() => { G.noClick = false; }, 60); const b = e.type === 'pointerup' && nearCell(e.clientX, e.clientY); if (e.type === 'pointerup' && overBar(e.clientX, e.clientY)) return void (TUT[G.tut] ? (G.sel = 0, G.W.sync(G.S), render(), deny(TUT[G.tut].text)) : sell(g.id)); if (!b || putAt(g.id, spotOf(b)) !== true) { G.sel = 0; G.W.sync(G.S); render(); } };
document.addEventListener('pointerup', letGo); document.addEventListener('pointercancel', letGo);
// 짚기만 해도 설명이 바뀐다(마우스 · 자판 · 컨트롤러)
function peek(el) { if (!el || !G.S || G.at !== 'prep' || G.sel || grab || !$('ov').hidden) return; const a = el.dataset.act; let o = null; if (a === 'buy') { const it = G.S.shop[+el.dataset.i]; o = it && !it.sold ? { id: it.id } : null; } else if (a === 'foe') o = { kind: el.dataset.kind, big: !!el.dataset.big }; else if (a === 'see') o = { id: el.dataset.id }; else if (a === 'seeCol') o = { col: +el.dataset.i }; else if (a === 'cell') { const u = unitAt(spotOf(el)); o = u ? { id: u.id } : null; } else return; if (o || a === 'cell') { G.look = o; info(); } }
document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') peek(e.target.closest && e.target.closest('[data-act]')); });

const rootEl = () => !$('ov').hidden ? $('ovBody') : !G.S ? $('scrTitle') : $('scrGame');
const zoneOf = e => e.closest('#hud') ? 'hud' : e.closest('#shop') ? 'shop' : e.closest('#bar') ? 'bar' : e.closest('#cells') ? (e.dataset.at === 'b' ? 'bench' : 'board') : e.closest('#left') ? 'left' : e.closest('#info') ? 'info' : e.closest('.foot') ? 'foot' : '', nameOf = e => e.id || e.dataset.k, buttons = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
const seatOf = ls => !$('ov').hidden ? ls.find(e => e.classList.contains('opt')) || ls.find(e => e.classList.contains('big')) || ls[0] : !G.S ? ls.find(e => nameOf(e) === 'start') || ls[0] : G.at === 'fight' ? ls.find(e => nameOf(e) === 'speed') || ls[0] : ls.find(e => nameOf(e) === 's0') || ls[0];
// 자판 화살표 · 컨트롤러 방향(d 1 왼 · 2 오 · 3 위 · 4 아래): 그쪽에 보이는 가장 가까운 단추로(콩팥 물꼬지기의 것과 같다)
function toward(cur, d) {
  const dx = [0, -1, 1, 0, 0][d], dy = [0, 0, 0, -1, 1][d], ls = buttons(), box = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }; }, p = box(cur), z = zoneOf(cur), from = G.trail; let best = null, bs = Infinity; if (from && from.to === nameOf(cur) && from.d === [0, 2, 1, 4, 3][d]) best = ls.find(e => nameOf(e) === from.at) || null;
  if (!best) for (const e of ls) { if (e === cur) continue; const q = box(e), f = (q.x - p.x) * dx + (q.y - p.y) * dy, s = dx ? Math.abs(q.y - p.y) : Math.abs(q.x - p.x), beside = s < (dx ? p.h + q.h : p.w + q.w) * .8, same = zoneOf(e) === z; if (f < 6) continue; if (!beside && s > f * (dx ? same ? 1 : .35 : 3)) continue; const off = dy ? Math.max(0, s - Math.max(p.w, q.w)) + s * .1 : s, k = (f + off * 1.5) * (beside ? 1 : 1 + s / f / 2) * (same ? .86 : zoneOf(e) === 'foot' ? 1.6 : 1) + (beside || s <= f * 1.1 ? 0 : 1e5); if (k < bs) { bs = k; best = e; } }
  G.trail = best && { at: nameOf(cur), to: nameOf(best), d }; return best;
}
function step(d) { const ls = buttons(), cur = ls.includes(document.activeElement) ? document.activeElement : null, to = cur ? toward(cur, d) : seatOf(ls); if (to) { to.focus(); peek(to); } }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!['end', 'gift'].includes(G.ovId)) { e.preventDefault(); ovClose(); } } else if (G.sel || G.look) { e.preventDefault(); G.sel = 0; G.look = null; render(); PD.sync(); } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (!G.S || !$('ov').hidden) return; const lo = k.toLowerCase(); if (k === ' ') { e.preventDefault(); if (!e.repeat) fight(); } else if ('12345'.includes(k)) buy(+k - 1); else if (lo === 'd' || k === 'ㅇ') roll(); else if (lo === 'f' || k === 'ㄹ') widen(); else if (lo === 'e' || k === 'ㄷ') sell(); else if (lo === 's' || k === 'ㄴ') ACT.speed();
});
document.addEventListener('keyup', () => { const a = document.activeElement; if (document.body.classList.contains('keys') && a && a.dataset && a.dataset.act) keep(a); });
let kept = ''; const keep = a => { kept = nameOf(a); };
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
const jump = d => { if (!G.S || !$('ov').hidden || G.at !== 'prep') return; const zs = ['shop', 'bench', 'board', 'left'], ls = buttons(), cur = document.querySelector('.padc'), i = zs.indexOf(cur ? zoneOf(cur) : ''), z = zs[(i < 0 ? 0 : i + d + zs.length) % zs.length], to = ls.filter(e => zoneOf(e) === z), pickOne = z === 'board' || z === 'bench' ? to.find(e => unitAt(spotOf(e))) || to[z === 'board' ? 17 : 0] : to[0]; if (pickOne) { PD.set(pickOne); peek(pickOne); } };
PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : 'g' + (G.at === 'fight' ? 'f' : ''), pick: ls => seatOf(ls), zone: zoneOf, dir: (d, cur) => cur && toward(cur, d), wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); setTimeout(() => { peek(document.querySelector('.padc')); if (G.S && G.at === 'prep') todo(); }, 0); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? ACT.home : G.ovId === 'gift' ? PD.wait : ovClose) : G.sel ? () => { G.sel = 0; render(); PD.sync(); } : G.S ? ACT.quit : null,
  on: { x: () => { if (G.S && $('ov').hidden) roll(); }, y: () => { if (G.S && $('ov').hidden) widen(); }, l: () => jump(-1), r: () => jump(1), zl: () => { if (G.S && $('ov').hidden) { if (G.sel) sell(); else { const c = document.querySelector('.padc'), u = c && c.dataset.at && unitAt(spotOf(c)); if (u) sell(u.uid); } } }, zr: () => { if (G.S && $('ov').hidden) ACT.speed(); }, plus: () => { if (!$('ov').hidden) return; if (G.S) fight(); else start(); }, minus: () => { if (!$('ov').hidden) return; if (G.S) book(); else how(); } },
});

// ---------- 한 장면 ----------
// 카메라: 준비할 때는 대기석까지, 싸울 때는 판만 크게. soft 면 스르르 옮겨 간다
let camA = null, camB = null, camK = 0;
function layout(soft) {
  if (!st) return; const u = JU.unit(), tall = st.h > st.w, war = G.at === 'fight'; let pad, tilt = 52, box = WORLD.BOX; if (!G.S) { box = { x0: -.62, x1: 7.12, z0: -.75, z1: 5.05, y0: 0, y1: .9 }; tilt = tall ? 60 : 42; const m = $('scrTitle').querySelector('.mast').getBoundingClientRect(), s = $('scrTitle').querySelector('.sheet').getBoundingClientRect(); pad = { l: 10, r: 10, t: m.bottom + 6 * u, b: st.h - s.top + 6 * u }; }
  else { const L = $('left').getBoundingClientRect(), b = $('bar').offsetHeight, wide = !tall && matchMedia('(min-width: 900px)').matches, low = st.h < 470 || st.w < 760; if (war) box = { x0: -.62, x1: 7.12, z0: -.75, z1: 5 * CORE.ROW + .75, y0: 0, y1: .5 }; seatTodo(); pad = tall ? { l: 6, r: 6, t: L.bottom + (war ? 8 : 48) * u, b: war ? 14 : b + 4 } : { l: L.right + 6 * u, r: wide && !war ? 224 * u : 10 * u, t: (low ? 60 : war ? 62 : 88) * u, b: war ? 14 * u : b + 6 * u }; if (tall) tilt = war ? 66 : 62; }
  const from = soft && !JU.fast && { pos: st.base.clone(), at: st.at.clone() }, f = st.fit(box, pad, tilt); st.look(f); place(); if (from) { camA = from; camB = f; camK = 0; st.look(from); } else camB = null;
}
let last = 0;
function frame(dt, blank) {
  if (st.size()) layout(); S3.tick(dt); let d = dt; if (camB) { camK = Math.min(1, camK + dt / .45); const k = S3.ease.io(camK); st.look({ pos: camA.pos.clone().lerp(camB.pos, k), at: camA.at.clone().lerp(camB.at, k) }); if (camK >= 1) camB = null; }
  if (G.at === 'fight' && G.S) { const stop = !$('ov').hidden || PD.held() || document.hidden; if (stop) d = 0; else if (G.wait > 0) { G.wait -= dt; d = dt; } else { d = dt * G.speed; if (!G.F.over) { G.F.step(d); G.F.take().forEach(on); } else { G.F.take().forEach(on); G.done += dt; if (G.done > (JU.fast ? 0 : .75) && G.done < 90) { G.done = 99; settle(); } } } }
  else if (TUT[G.tut] && TUT[G.tut].cell) hand();
  G.W.step(d, dt); if (!blank) { st.draw(dt); G.W.ink(); }
}
function loop(t) { if (!window.MK_APP.stop) requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); }
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx }); try { st = S3.stage($('cv'), { back: '#28496f', tilt: 52, keep: Q.has('keep'), env: .32, hemi: 1.15 }); } catch (e) { $('scrTitle').innerHTML = '<p class="lead">이 브라우저에서는 입체 화면을 열 수 없습니다. 크롬이나 사파리의 최신 판에서 열어 주세요.</p>'; return; }
  st.size(); IMG = S3.shots(st, [...ORDER.map(id => [id, [[PROPS.folk(id)]], [-.25, .85, 4.3]]), ...Object.keys(FOES).map(k => ['f' + k, [[PROPS.foe(k)]], [-.2, .9, 4.3]]), ...['津', '血', '液', '筋', '脈', '氣', '骨'].map(k => ['o' + k, [[PROPS.own(k)]], [0, .3, 4.7]])], 148, '#241d22'); G.W = WORLD.make(st, $('ink')); if (document.fonts && document.fonts.load) for (const [f, t] of [['400 20px Jua', ORDER.map(id => UNITS[id].skill + UNITS[id].meet[0]).join('') + '연속0123456789+'], ['900 16px "Noto Serif KR"', ORDER.map(han).join('') + Object.values(FOES).map(f => f.n).join('')], ['700 12px "Noto Serif KR"', COL.map(c => c.n).join('') + Object.values(SIX).map(x => x.n).join('')]]) document.fonts.load(f, t).catch(() => {});      /* 판 위의 글(#ink)에만 나오는 글자는 미리 불러 둔다 */
  title(); if (Q.has('go')) start(); requestAnimationFrame(loop); addEventListener('resize', () => { if (st.size()) layout(); }); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => layout());
}
const skip = s => { for (let i = 0; i < s * 25; i++) frame(.04, true); frame(.04); };      // 시험용: 그리지 않고 빨리 감기
window.K = window.MK_APP = { G, skip, st: () => st, db: () => db, img: () => IMG, frame, start, title, prep, render, buy, roll, widen, sell, putAt, fight, gift, pick, finish, book, how, layout, stop: Q.has('stop'), CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db })); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
