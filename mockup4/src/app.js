/* 사암 조각보 — 화면과 조작. 규칙은 core.js(JB) · 천 무늬는 cloth.js(CLOTH) · 대신 두어 보이기는 hint.js(HINT) */
'use strict';
const SAVE = 'jogakbo.v1', { N, MER, PT, RX, KIND } = JB, Q = new URLSearchParams(location.search);
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => Array.from(e.querySelectorAll(s));
const W = JU.wait, { rb, pp } = HN, EL = [['木', '목'], ['火', '화'], ['土', '토'], ['金', '금'], ['水', '수']], FACE = [1, 2, 3, 4, 0], CHAR = { b: '보', s: '사' };
// mem 혈마다 얼마나 익었나(JB.memory) · hide 이름 가리기 · clear 단마다 { n 다 모은 횟수, best } · run 단마다 하던 판 · last 마지막에 하던 단
const db = { mem: {}, hide: 'auto', clear: {}, run: {}, last: null, seen: 0, sound: true, read: true, buzz: true, aBelow: false };
try { Object.assign(db, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) { /* 저장이 막힌 창에서도 그대로 논다 */ }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(db)); } catch (e) { /* 위와 같다 */ } };
const G = { S: null, hold: null, drag: null, demo: false, guide: null, ovId: '', last: -1, tok: 0, busy: false, card: null, msg: null, noClick: 0, cur: { r: 3, c: 3 } };
const M = JB.memory(db.mem, () => db.hide);
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), now = () => performance.now(), phone = () => innerWidth <= 860 || innerHeight < 560;

// ---------- 글 ----------
HN.learn('本穴', '본혈');
const elm = e => rb(EL[e][0], EL[e][1]), tail = g => g > 0 ? ['正格', '정격'] : ['勝格', '승격'];
const mname = (m, cls) => rb(MER[m].han, MER[m].ko, cls), rxName = (m, g) => `<span class="rxn ${g > 0 ? 'jg' : 'sg'}">${rb(MER[m].han + tail(g)[0], MER[m].ko + tail(g)[1])}</span>`, rxKo = (m, g) => MER[m].ko + tail(g)[1];
// 혈 이름. lv 1 이면 첫 글자만, 2 면 자리만
function ptName(p, lv = 0) { const P = PT[p]; if (!lv) return rb(P.han, P.ko); if (lv > 1) return '<span class="bl"></span>'; const a = Array.from(P.han), b = Array.from(P.ko); return `<span class="rb">${HN.cell(a[0], b[0])}${a.slice(1).map(() => '<span class="c hid"><b></b><i>&nbsp;</i></span>').join('')}</span>`; }
// 까닭: 정격은 어미를 보하고 관을 사한다. 승격은 관을 보하고 자식을 사한다
function why(m, g) { const X = MER[m], e = X.el, mo = FACE.indexOf(e), kid = FACE[e], of = [3, 4, 0, 1, 2][e], me = `${X.ko}${pp(X.ko, '은', '는')} ${m === 'PC' ? '심과 같은 ' : ''}${elm(e)}.`; return g > 0 ? `${me} 어미 ${elm(mo)}를 보하고, 누르는 관 ${elm(of)}를 사합니다.` : `${me} 누르는 관 ${elm(of)}를 보하고, 자식 ${elm(kid)}를 사합니다.`; }
const pair = (rx, k) => rx.p.slice(k ? 2 : 0, k ? 4 : 2);
const fr = (rx, k, lab = true) => `<div class="fr${k ? ' s' : ''}">${lab ? `<u>${k ? '사' : '보'}</u>` : ''}<span>${pair(rx, k).map(p => ptName(p)).join('')}</span></div>`;
// 사용자의 외우는 문장(사암 표에 적혀 있는 그대로). 혈 이름이 들어 있는 자리는 보는 붉게, 사는 푸르게
const mine = rx => rx.say.map(([t, k]) => k === undefined ? HN.annot(t) : `<b class="${k < 2 ? 'jg' : 'sg'}">${t}</b>`).join('');

// ---------- 천 조각 ----------
const patch = (v, txt = '') => `<span class="pc ${v.sg > 0 ? 'b' : v.sg < 0 ? 's' : 'p' + (v.hue || 0)}${v.gd ? ' g' : ''}">${txt}</span>`;
const tag = sg => sg ? `<em>${sg > 0 ? CHAR.b : CHAR.s}</em>` : '';
const at = (r, c, html, cls = '') => `<span class="ce ${cls}" style="--r:${r};--c:${c}">${html}</span>`;
const pzHtml = (kind, hue, txt) => { const k = KIND[kind]; return `<span class="pz" style="--w:${k.w};--h:${k.h}">${k.cells.map(([r, c, sg, gd], j) => at(r, c, patch({ sg, gd, hue }, txt ? txt(j, sg) : tag(sg)))).join('')}</span>`; };

// ---------- 판 ----------
function mkBoard(box) {
  let h = '<i class="co"></i>'; for (let c = 0; c < N; c++) h += `<div class="hc e${c % 5}" data-c="${c}">${elm(c % 5)}<em></em></div>`;
  for (let r = 0; r < N; r++) { h += `<div class="hr" data-r="${r}"></div>`; for (let c = 0; c < N; c++) h += `<div class="cl e${c % 5}${JB.gold(r, c) ? ' gd' : ''}" data-i="${r * 8 + c}"></div>`; }
  box.innerHTML = h + '<div class="gh"></div><svg class="th" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="fx"></div>'; box._hr = $$('.hr', box); box._hc = $$('.hc', box); box._cl = $$('.cl', box); box._gh = $('.gh', box); box._fx = $('.fx', box); box._th = $('.th', box);
}
const put_ = (e, k, html) => { if (e._k !== k) { e._k = k; e.innerHTML = html; } };
function paint(box, S, lv) {
  box._hr.forEach((e, r) => { const m = JB.rowM(S, r), x = MER[m]; put_(e, m, `<span class="rb">${Array.from(x.han).map((h, i) => HN.cell(h, x.ko[i])).join('')}${HN.cell(EL[x.el][0], EL[x.el][1], 'k')}</span>`); e.className = `hr e${x.el}${m === 'PC' ? ' six' : ''}`; });
  box._cl.forEach((e, i) => { const r = i >> 3, c = i & 7, p = JB.ptAt(S, r, c), v = S.b[i], l = lv(p); put_(e, `${p}.${l}.${v ? [v.sg, v.gd, v.hue].join() : ''}`, `<span class="nm">${ptName(p, l)}</span>${v ? patch(v, tag(v.sg)) : ''}`); });
}
// 조각을 대 본 자리: 조각의 그림자 · 지워질 줄 · 어느 칸을 보하고 사하는지
function mark(box, S, kind, hue, spot, o = {}) {
  box._cl.forEach(e => e.classList.remove('will')); box._hr.forEach(e => e.classList.remove('me')); box._hc.forEach(e => { if (e.classList.contains('bo') || e.classList.contains('sa')) { e.classList.remove('bo', 'sa'); e.lastChild.textContent = ''; } });
  if (!spot) { put_(box._gh, '', ''); box._gh.className = 'gh'; return null; }
  const k = KIND[kind], L = JB.look(S, kind, spot.r, spot.c), rx = L.rx, ok = o.ok !== false;
  put_(box._gh, [kind, hue, spot.r, spot.c, ok, o.k || ''].join(), k.cells.map(([a, b, sg, gd], j) => at(spot.r + a, spot.c + b, patch({ sg, gd, hue }, rx && ok ? ptName(rx.p[j], o.lv ? o.lv(rx.p[j]) : 0) : tag(sg)))).join(''));
  box._gh.className = 'gh' + (rx && ok ? ' rx' : '') + (o.dim ? ' dim' : '') + (ok ? '' : ' no'); if (!ok) return null;
  L.rows.concat(L.mine).forEach(r => { for (let c = 0; c < N; c++) box._cl[r * 8 + c].classList.add('will'); }); L.cols.forEach(c => { for (let r = 0; r < N; r++) box._cl[r * 8 + c].classList.add('will'); });
  if (rx) { L.mine.forEach(r => box._hr[r].classList.add('me')); const [a, b] = rx.g > 0 ? ['어미<br>보', '관<br>사'] : ['관<br>보', '자식<br>사']; [[rx.col[0], 'bo', a], [rx.col[1], 'sa', b]].forEach(([c, cls, t]) => { box._hc[c].classList.add(cls); box._hc[c].lastChild.innerHTML = t; }); }
  return L;
}

// ---------- 놀이 화면 그리기 ----------
const B = () => $('#board'), stageName = n => JB.STAGE[n].name, need = S => S.T.each || 1;
function drawBoard() { paint(B(), G.S, M.lv); const S = G.S, q = S.ask; B()._fx.querySelectorAll('.q').forEach(e => e.remove()); if (q) { const [r, c] = q.rx.cs[q.q.j]; B()._fx.insertAdjacentHTML('beforeend', at(r, c, '<span class="pc"></span>', 'q' + (q.q.j > 1 ? ' sa' : ''))); } }
function drawTray() {
  const S = G.S, box = $('#tray'); box.classList.toggle('asking', !!S.ask);
  if (S.ask) { const { q } = S.ask, P = PT[q.p]; box.innerHTML = `<div id="ask"><p><b>마지막 한 땀</b><br>${mname(P.m)} 줄 ${elm(P.el)} 칸의 혈은?</p>${q.list.map((p, i) => `<button data-act="ans" data-p="${p}" data-k="a${i}">${ptName(p)}<kbd class="keyonly">${i + 1}</kbd></button>`).join('')}<small>맞히면 세로 두 줄도 함께 지워집니다.</small></div>`; return; }
  box.innerHTML = S.hand.map((h, i) => { if (!h) return '<span class="sl nil"></span>'; const k = KIND[h.k], fit = JB.fits(S, h.k), lock = G.guide !== null && G.guide !== i; return `<button class="sl${G.hold && G.hold.i === i ? ' on' : ''}${fit ? '' : ' cant'}${lock ? ' lock' : ''}" data-act="take" data-i="${i}" data-k="h${i}" aria-label="${k.g ? (k.g > 0 ? '정격 조각' : '승격 조각') : `무지 천 ${k.cells.length}칸`}">${pzHtml(h.k, h.hue)}${k.g ? `<small class="${k.g > 0 ? 'jg' : 'sg'}">${k.g > 0 ? '정격' : '승격'}</small>` : ''}<kbd class="keyonly">${i + 1}</kbd></button>`; }).join('');
}
const goldOf = key => RX[key].p.every(p => M.raw(p) > 1);       // 금테: 네 혈을 모두 가린 채 맞혔다(틀리거나 오래 쉬면 풀린다)
function stamps(S) {
  const row = g => { const ls = JB.ROWS.map(m => (m === 'HT' && S.six === 'PC' ? 'PC' : m) + (g > 0 ? '+' : '-')).map(k => { const n = S.got[k] || 0, of = need(S); return `<span class="st${g > 0 ? '' : ' s'}${n >= of ? ' h2' : n ? ' h1' : ''}${goldOf(k) ? ' au' : ''}${k.startsWith('PC') ? ' two' : ''}"><span>${MER[k.slice(0, -1)].ko}</span>${of > 1 && n < of ? `<u>${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</u>` : ''}</span>`; }); return `<u class="${g > 0 ? 'jg' : 'sg'}">${g > 0 ? '정격' : '승격'}</u>${ls.join('')}`; };
  return `<div class="stp">${S.T.kinds.map(k => row(KIND[k].g)).join('')}</div>`;
}
function drawSide() {
  const S = G.S, b = db.clear[S.stage]; $('#hudStage').textContent = stageName(S.stage) + (G.demo ? ' · 힌트' : '');
  $('#score').innerHTML = `<div class="pt">${S.score.toLocaleString()}<small>점</small></div><div class="cb">${S.combo > 1 ? `<b>${S.combo}</b>번 이음` : ''}</div>${b && b.best ? `<div class="bs">최고 ${b.best.toLocaleString()}점</div>` : ''}`;
  const all = S.need.length * need(S), got = S.need.reduce((a, k) => a + Math.min(need(S), S.got[k] || 0), 0); $('#sheet').innerHTML = `<h3>지은 처방 ${got} / ${all}${S.stage ? '' : ` · 조각보 ${S.sheets}장`}</h3>${stamps(S)}`;
  const c = $('#card'); if (G.card) { const rx = RX[G.card]; c.innerHTML = `<h3>방금 지은 처방</h3><div class="bx">${rxName(rx.m, rx.g)}${fr(rx, 0)}${fr(rx, 1)}<p>${why(rx.m, rx.g)}</p></div><p class="my">${mine(rx)}</p>`; }
  else { const k = S.T.kinds[S.T.kinds.length - 1], g = KIND[k].g; c.innerHTML = `<h3>${g > 0 ? '정격' : '승격'} 조각</h3><div class="shp">${pzHtml(k, 0, j => `<em>${(g > 0 ? ['어미', '어미', '관', '관'] : ['관', '관', '자식', '자식'])[j]}</em>`)}</div><div class="bx"><p>${g > 0 ? '<b class="jg">어미를 보</b>하고 <b class="sg">관을 사</b>합니다.' : '<b class="jg">관을 보</b>하고 <b class="sg">자식을 사</b>합니다.'} 금테 둘은 ${HN.annot('本穴')} 자리, 나란한 두 칸은 제 경의 혈입니다.</p></div>`; }
}
// 할 일 한 줄. 잠깐 하는 말(msg)이 있으면 그것부터
function drawSay() {
  const S = G.S, e = $('#say'), h = G.hold; let t = '';
  if (G.guide !== null) t = `<span>${STEPS[G.guide].say}</span><button data-act="skip" data-k="skip">건너뛰기</button>`;
  else if (S.ask) t = `<span><b class="${S.ask.rx.g > 0 ? 'jg' : 'sg'}">${rxKo(S.ask.rx.m, S.ask.rx.g)}</b>이 거의 다 되었습니다. 가려진 혈 하나만 고르세요.</span>`;
  else if (h && h.spot && h.ok) { const rx = JB.rxAt(S, S.hand[h.i].k, h.spot.r, h.spot.c); if (rx) t = `<span>${why(rx.m, rx.g)}</span>`; }
  if (!t && G.msg && now() < G.msg.till) t = `<span>${G.msg.t}</span>`;
  if (!t) {
    const open = S.hand.some(x => x && KIND[x.k].g && JB.homes(S, x.k).length), rxIn = S.hand.some(x => x && KIND[x.k].g), todo = JB.left(S).map(k => rxKo(k.slice(0, -1), k.endsWith('+') ? 1 : -1));
    t = `<span>${h && !h.drag ? (KIND[S.hand[h.i].k].g ? '금테 두 칸을 판의 금칸에 맞춰 보세요.' : (G.by === 'touch' ? '판에서 놓을 자리를 누르세요.' : '놓을 자리를 고르세요.')) : open ? (S.made < 3 ? '금테 두 칸을 판의 금칸에 맞추면 처방이 됩니다.' : todo.length && todo.length < 4 ? `남은 처방은 ${todo.join(' · ')}입니다.` : '조각을 끌어다 판에 놓으세요.') : rxIn ? '무지 천으로 줄을 채워 지우면 처방 자리가 열립니다.' : '무지 천으로 줄을 채워 지우세요.'}</span>`;
  }
  put_(e, t, t);
}
const tell = (t, ms = 3200) => { G.msg = { t, till: now() + ms }; drawSay(); setTimeout(() => { if (G.S && !G.demo) drawSay(); }, ms + 30); };
function draw() { if (!G.S) return; drawBoard(); drawTray(); drawSide(); ghost(); drawSay(); pads(); }
// 「놓기」 단추: 손가락 · 글쇠 · 컨트롤러로 들었을 때만(마우스는 판을 누르면 놓인다)
function pads() { const h = G.hold; $('#pads').hidden = !(h && !h.drag && h.spot && G.by !== 'mouse'); PD.sync(); tip(); }

// ---------- 들기 · 대기 · 놓기 ----------
const ready = () => !!G.S && !G.S.over && !G.S.ask && $('#ov').hidden && !G.stuck;
const clampTo = (k, r, c) => ({ r: Math.max(0, Math.min(N - k.h, r)), c: Math.max(0, Math.min(N - k.w, c)) });
const okAt = (kind, s) => JB.can(G.S, kind, s.r, s.c) && (G.guide === null || (s.r === STEPS[G.guide].r && s.c === STEPS[G.guide].c));
function ghost() { const h = G.hold, S = G.S; if (!h || !h.spot || !S.hand[h.i]) { mark(B(), S, null, 0, null); return; } mark(B(), S, S.hand[h.i].k, S.hand[h.i].hue, h.spot, { ok: h.ok, dim: h.drag, lv: M.lv }); }
function setSpot(s) {
  const h = G.hold; if (!h) return; const a = h.spot, same = a && s ? a.r === s.r && a.c === s.c : a === s; if (same) return; h.spot = s; h.ok = !!s && okAt(G.S.hand[h.i].k, s);
  if (s && h.ok) { const rx = JB.rxAt(G.S, G.S.hand[h.i].k, s.r, s.c); if (rx) { snd('snapin'); feel('snapin'); } } ghost(); drawSay(); pads(); const f = $('#fly'); if (f) { f.classList.toggle('snap', !!s); f.classList.toggle('home', !!s && !!KIND[G.S.hand[h.i].k].g); }
}
// 조각을 든다. spot 을 주면 그 자리에 댄다. 글쇠 · 컨트롤러로 들면 지난번 자리에서 가까운 곳에 대어 주고(처방 조각은 가까운 제자리), 눌러서 들면(point) 판을 누를 때까지 기다린다
function take(i, o = {}) {
  const S = G.S; if (!ready() || !S.hand[i]) return false;
  if (G.guide !== null && G.guide !== i) { feel('deny'); tell('빛나는 조각부터 놓아 보세요.'); return false; }
  const kind = S.hand[i].k; if (!JB.fits(S, kind)) { feel('deny'); snd('thud', { g: .2 }); tell('이 조각이 들어갈 자리가 없습니다. 다른 조각부터 놓으세요.'); return false; }
  G.hold = { i, drag: !!o.drag, spot: null, ok: false }; snd('lift'); feel('lift'); if (o.spot !== undefined) { if (o.spot) setSpot(o.spot); } else if (!o.drag && (!o.point || G.guide !== null)) setSpot(first(kind)); drawTray(); ghost(); drawSay(); pads(); return true;
}
function first(kind) {
  const S = G.S; if (G.guide !== null) return { r: STEPS[G.guide].r, c: STEPS[G.guide].c };
  const d = p => Math.hypot(p.r - G.cur.r, p.c - G.cur.c), near = ls => ls.sort((a, b) => d(a) - d(b)).map(p => ({ r: p.r, c: p.c }))[0] || null; return (KIND[kind].g && near(JB.homes(S, kind))) || near(JB.PUT[kind].filter(p => JB.can(S, kind, p.r, p.c)));
}
function release(quiet) { if (!G.hold) return; G.hold = null; G.drag = null; const f = $('#fly'); if (f) f.remove(); if (!quiet) { snd('lift', { g: .1 }); draw(); } }
// 글쇠 · 컨트롤러로 옮기기. 처방 조각은 그 방향에 열린 제자리가 있으면 거기로 건너뛴다
function nudge(d) {
  const h = G.hold; if (!h) return; const kind = G.S.hand[h.i].k, k = KIND[kind], s = h.spot || { r: 3, c: 3 }; if (G.guide !== null) { feel('deny'); return; }
  let to = null; if (k.g) { const p = JB.hop(G.S, kind, s, d); if (p) to = { r: p.r, c: p.c }; else if (JB.homes(G.S, kind).length && h.ok) { feel('rim'); return; } }
  if (!to) to = clampTo(k, s.r + (d === 4 ? 1 : d === 3 ? -1 : 0), s.c + (d === 2 ? 1 : d === 1 ? -1 : 0)); if (to.r === s.r && to.c === s.c) { feel('rim'); return; } snd('tick', { g: .05 }); feel('tick'); setSpot(to);
}
// 화면의 점 → 판에서 조각의 왼쪽 위 칸. 처방 조각은 제자리 가까이에서 달라붙는다
function spotAt(kind, x, y) {
  const a = B()._cl[0].getBoundingClientRect(), z = a.width, k = KIND[kind], fx = (x - a.left) / z - k.w / 2, fy = (y - a.top) / z - k.h / 2, S = G.S; if (fx < -1.6 || fy < -1.6 || fx > N - k.w + 1.6 || fy > N - k.h + 1.6) return null;
  const far = p => Math.hypot(p.r - fy, p.c - fx), near = (ls, m) => { let b = null; ls.forEach(p => { const d = far(p); if (d < m && okAt(kind, p)) { m = d; b = p; } }); return b && { r: b.r, c: b.c }; };
  if (k.g || G.guide !== null) { const h = near(k.g ? JB.homes(S, kind) : JB.PUT[kind], G.guide !== null ? 2.2 : 1.15); if (h) return h; if (G.guide !== null) return null; }
  return near(JB.PUT[kind], 1.05);
}
function place() {
  const h = G.hold, S = G.S; if (!h || !h.spot || !ready()) return false;
  if (!h.ok) { feel('deny'); snd('thud', { g: .25 }); JU.shake(B()._gh, { power: 5, ms: 200 }); return false; }
  const hand = S.hand[h.i], { r, c } = h.spot, f = $('#fly'); if (f) f.remove(); clearFx();
  const out = JB.put(S, h.i, r, c, rx => G.demo || G.guide !== null ? null : JB.askFor(S, M, rx, G.last)); if (!out) return false;
  G.hold = null; G.drag = null; G.cur = { r, c }; const x = B()._cl[r * 8 + c].getBoundingClientRect(); snd('lay'); feel('lay', { on: x.left });
  if (out.ask) { snd('chime', { f: JU.note(7), g: .12, at: .1 }); draw(); JU.enter($('#ask'), { x: phone() ? 0 : 26, y: phone() ? 20 : 0, ms: 200 }); return true; }
  done(out, hand); return true;
}
function answer(p) {
  const S = G.S, a = S.ask; if (!a) return; const right = p === a.q.p, q = a.q; G.last = q.p; G.was = Object.keys(RX).filter(goldOf); const out = JB.answer(S, right); out.asked = q; out.right = right;
  if (!G.demo) { if (right) M.hit(q.p); else M.miss(q.p); }
  if (right) { snd('good', { n: 1 }); feel('good'); } else { snd('thud', { g: .3 }); feel('tap'); tell(`${mname(PT[q.p].m)} 줄 ${elm(PT[q.p].el)} 칸은 <b>${ptName(q.p)}</b>입니다. 다음에는 이름이 더 보입니다.`, 4600); }
  done(out);
}
// 하나를 놓고 난 뒤: 셈을 적고 그린다. 뜯기고 꽂히는 것은 판 위의 얇은 층에서 따로 돌아서, 다음 조각을 바로 들 수 있다
function done(out) {
  const S = G.S, rx = out.rx;
  if (rx) { G.card = rx.key; if (!G.demo) { rx.p.forEach(p => { if (!out.asked || out.asked.p !== p) M.see(p); }); if (out.right) out.gold = Object.keys(RX).filter(k => MER[RX[k].m].yy === 0 && goldOf(k) && !G.was.includes(k)); } }
  if (G.guide !== null) { G.guide++; if (G.guide >= STEPS.length) { G.guide = null; db.seen = 1; tell('조각 셋을 다 놓으면 새로 셋이 옵니다. 막히면 <b>힌트</b>를 누르세요.', 9000); } }
  if (!G.demo) keepRun();
  const dealt = out.dealt; draw(); effects(out); if (dealt) $$('#tray .sl').forEach((e, i) => JU.enter(e, { x: phone() ? 0 : 34, y: phone() ? 26 : 0, ms: 220, delay: 90 + i * 60 }));
}
// ---------- 침 · 실 · 뜯기 ----------
function clearFx() { G.tok++; const b = B(); if (!b._fx) return; b._fx.innerHTML = b._th.innerHTML = ''; }
const mid = (r, c) => { const a = B()._cl[0].getBoundingClientRect(); return { x: a.left + a.width * (c + .5), y: a.top + a.height * (r + .5) }; };
async function effects(out) {
  const S = G.S, tok = ++G.tok, b = B(), live = () => tok === G.tok && G.S === S, rx = out.rx, lines = out.rows.length + out.cols.length; G.busy = true;
  if (out.gone.length && !JU.fast) { b._fx.innerHTML = out.gone.map(({ i, v }) => at(i >> 3, i & 7, patch(v), 'sc')).join(''); }
  const p0 = rx ? mid(rx.row, rx.cs[1][1]) : out.cs.reduce((a, [r, c]) => { const m = mid(r, c); return { x: a.x + m.x / out.cs.length, y: a.y + m.y / out.cs.length }; }, { x: 0, y: 0 });
  if (rx) {
    speak(rx); const pt = rx.cs.map(([r, c]) => [c + .5, r + .5]), tone = p => PT[p].el;
    for (let j = 0; j < 4; j++) {
      if (!live()) return; const [r, c] = rx.cs[j]; if (!JU.fast) { b._fx.insertAdjacentHTML('beforeend', at(r, c, ptName(rx.p[j]), 'pl' + (j > 1 ? ' s' : ''))); JU.enter(b._fx.lastChild, { y: -34, ms: 150, s: 1.25 }); if (j) thread(b, pt.slice(0, j + 1)); }
      snd('pin', { el: tone(rx.p[j]), sg: j < 2 ? 1 : -1 }); feel('pin', { on: mid(r, c).x }); await W(j === 1 ? 210 : 125);
    }
    if (!live()) return; await W(110);
  } else if (lines) await W(50);
  if (!live()) return;
  if (out.pt) {
    snd('rip', { n: lines + (rx ? 1 : 0) }); if (rx) { snd('good', { n: Math.min(7, S.combo), at: .08 }); feel('rx', { on: p0.x }); if (out.fresh) snd('stamp', { g: .3, at: .1 }); JU.flash('#fff1c4', { a: .22 }); } else feel('rip', { on: p0.x });
    rip(b, out, rx ? [rx.row, rx.cs[1][1]] : out.cs[0]); JU.shake($('#board'), { power: 3 + Math.min(7, lines * 2 + (out.wide ? 3 : 0)), ms: 240 });
    const u = JU.unit(), xs = out.empty ? '판을 비웠습니다' : S.combo > 1 ? `${S.combo}번 이음` : ''; if (rx) JU.float(mid(0, rx.cs[1][1] < 4 ? 5.6 : 1.4).x, p0.y - 6 * u, `${rxKo(rx.m, rx.g)}<small>+${out.pt}${xs ? '<br>' + xs : ''}</small>`, { cls: 'pt rx', ms: 1500, rise: 95 }); else JU.float(p0.x, p0.y - 12 * u, `+${out.pt}${xs ? `<small>${xs}</small>` : ''}`, { cls: 'pt', ms: 950 });
    if (rx) { const e = $$('#sheet .st')[JB.ROWS.indexOf(rx.m === 'PC' ? 'HT' : rx.m) + (S.T.kinds.length > 1 && rx.g < 0 ? 5 : 0)]; JU.punch(e, { s: 1.3, ms: 320 }); if (out.sheet) tell('조각보 한 장을 다 지었습니다. +1000점. 새 조각보를 시작합니다.', 5200); else if (out.gold && out.gold.length) { tell(`<b>${out.gold.map(k => rxKo(RX[k].m, RX[k].g)).join(' · ')}</b>의 네 혈을 모두 가린 채 맞혔습니다. 금테를 둘렀습니다.`, 5200); snd('coin', { at: .3 }); } }
    JU.punch($('#score .pt'), { s: 1.12 });
  }
  if (S.over && S.won) { await W(rx ? 1500 : 500); if (live()) { G.busy = false; if (!G.demo) ending(); } return; }
  if (out.stuck) { G.stuck = true; await W(rx ? 1300 : 700); if (live()) { G.busy = false; if (!G.demo) blocked(); } return; }
  await W(rx ? 900 : 260); if (live()) G.busy = false; if (rx) { await W(1100); if (live()) { $$('.pl', b._fx).forEach(e => JU.leave(e, { y: 0, ms: 260 })); JU.leave(b._th.firstChild, { y: 0, ms: 260 }); await W(270); if (live()) b._fx.innerHTML = b._th.innerHTML = ''; } }
}
function thread(b, pts) { const d = 'M' + pts.map(p => p.join(' ')).join('L'); b._th.innerHTML = `<g><path d="${d}"/><path d="${d}"/></g>`; }
function rip(b, out, [r0, c0]) {
  $$('.sc', b._fx).forEach(e => { const r = +e.style.getPropertyValue('--r'), c = +e.style.getPropertyValue('--c'), u = JU.unit(), dx = (c - c0) * 16 + (Math.random() - .5) * 60, up = 24 + Math.random() * 40, spin = (Math.random() - .5) * 220; const a = e.animate ? e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .4 * u}px,${-up * u}px) rotate(${spin * .3}deg) scale(1.08)`, opacity: 1, offset: .32 }, { transform: `translate(${dx * u}px,${(120 + Math.random() * 90) * u}px) rotate(${spin}deg) scale(.5)`, opacity: 0 }], { duration: JU.calm ? 260 : 620, delay: JU.calm ? 0 : (Math.abs(r - r0) + Math.abs(c - c0)) * 26, easing: 'cubic-bezier(.3,.1,.7,.9)', fill: 'both' }) : null; if (a) a.onfinish = () => e.remove(); else e.remove(); });
}
// 처방을 소리 내어 읽는다(브라우저의 읽어 주는 목소리): 폐정격. 태백 태연 보. 소부 어제 사.
function speak(rx) { if (!db.read || !db.sound || JU.fast || !window.speechSynthesis) return; try { const n = p => PT[p].ko, u = new SpeechSynthesisUtterance(`${rxKo(rx.m, rx.g)}. ${n(rx.p[0])}, ${n(rx.p[1])}, 보. ${n(rx.p[2])}, ${n(rx.p[3])}, 사.`); u.lang = 'ko-KR'; u.rate = 1.12; u.volume = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* 목소리가 없는 브라우저 */ } }

// ---------- 처음 길잡이 ----------
// 미리 깔아 둔 판에서 셋을 놓아 본다: 폐정격 → 한 칸 내려 신정격 → 무지 천으로 줄 채우기
const STEPS = [
  { r: 1, c: 1, say: '<b>금테 두 칸</b>을 판의 <b>금칸 두 곳</b>에 맞추세요. 폐 줄이면 <b class="jg">폐정격</b>입니다.' },
  { r: 2, c: 2, say: '같은 모양을 <b>대각선으로 한 칸</b> 내려 보세요. 이제는 <b class="jg">신정격</b>입니다.' },
  { r: 7, c: 4, say: '무지 천은 빈칸을 메웁니다. <b>줄이 꽉 차도</b> 지워집니다.' },
];
function guided() { const S = JB.make(1, { bare: true, seed: 5 }), lay = (r, cs, hue) => cs.forEach((c, i) => { S.b[r * 8 + c] = { sg: 0, gd: 0, hue: (hue + (i >> 1)) % 4, id: 900 + r }; }); lay(3, [0, 3, 4, 5, 6, 7], 0); lay(4, [0, 1, 4, 5, 6, 7], 2); lay(7, [0, 1, 2, 3], 1); S.script = [['jg', 'jg', 'p4_0']]; JB.deal(S); return S; }
const HAND = '<svg viewBox="0 0 48 60"><path d="M19 3c-3.200 0-5.500 2.400-5.500 5.600v24.200l-3.300-3.500c-2.300-2.400-5.700-2.500-7.700-.6-2 2-1.900 4.800-.2 7.300l9.900 14.600C15 54.500 18.800 57 24 57h6.500C39 57 45 51 45 42.500V27.800c0-3-2.100-5-4.700-5-1.500 0-2.800.6-3.700 1.700-.6-2.400-2.500-3.900-4.900-3.900-1.600 0-3 .7-3.900 1.900-.7-1.500-2-2.400-3.300-2.600V8.600C24.500 5.400 22.200 3 19 3z" fill="#fffdf6" stroke="#1d1a16" stroke-width="2.400" stroke-linejoin="round"/></svg>';
let tipA = null;
// 손 그림이 조각에서 놓을 자리까지 오간다. 조각을 들면 숨는다
function tip() {
  const e = $('#tip'), n = G.guide, on = n !== null && !!G.S && !G.hold && !G.demo && ready(); if (tipA) { tipA.cancel(); tipA = null; } e.hidden = !on; if (!on) return; if (!e.firstChild) e.innerHTML = HAND;
  const s = $(`#tray [data-i="${n}"]`); if (!s) { e.hidden = true; return; } const k = KIND[G.S.hand[n].k], a = JU.mid(s), z = B()._cl[0].getBoundingClientRect(), g = { x: z.left + z.width * (STEPS[n].c + k.w / 2), y: z.top + z.height * (STEPS[n].r + k.h / 2) }, T = (p, q) => `translate(${p.x - 14 * JU.unit()}px,${p.y}px) scale(${q})`;
  if (JU.fast || JU.calm || !e.animate) { e.style.transform = T(g, 1); return; } tipA = e.animate([{ transform: T(a, 1.15), opacity: 0 }, { transform: T(a, 1.15), opacity: 1, offset: .12 }, { transform: T(a, .9), opacity: 1, offset: .22 }, { transform: T(g, .9), opacity: 1, offset: .68 }, { transform: T(g, 1.15), opacity: 1, offset: .84 }, { transform: T(g, 1.15), opacity: 0 }], { duration: 2500, iterations: Infinity, easing: 'ease-in-out' });
}

// ---------- 판을 열고 닫기 ----------
// 하던 판은 단마다 하나씩 적어 둔다. 단을 다시 고르면 이어서 하고, fresh 면 처음부터
function keepRun() { const S = G.S; if (S.over || G.guide !== null) delete db.run[S.stage]; else { db.run[S.stage] = JB.pack(S); db.last = S.stage; } save(); }
function start(stage, fresh) {
  const lesson = stage === 1 && !db.seen; shut(); clearFx(); demoStop(); G.S = lesson ? guided() : (!fresh && db.run[stage] && JB.wake(db.run[stage])) || JB.make(stage, { seed: window.__seed }); G.guide = lesson ? 0 : null; G.hold = G.drag = null; G.card = null; G.msg = null; G.stuck = false; G.busy = false; G.cur = { r: 3, c: 3 };
  $('#scrTitle').hidden = true; $('#scrGame').hidden = false; document.body.classList.add('play'); keepRun(); scrollTo(0, 0); draw(); if (G.S.six === 'PC' && !G.S.puts) tell(PCSAY, 9000); PD.ctx = null; PD.sync(); snd('fan', { g: .25 }); feel('fan'); if (!JU.fast) $$('#tray .sl').forEach((e, i) => JU.enter(e, { x: phone() ? 0 : 34, y: phone() ? 26 : 0, ms: 240, delay: 80 + i * 70 }));
}
function title() { clearFx(); release(true); shut(); G.S = null; G.stuck = false; G.guide = null; tip(); $('#scrGame').hidden = true; $('#scrTitle').hidden = false; document.body.classList.remove('play'); try { speechSynthesis.cancel(); } catch (e) { /* 목소리가 없는 브라우저 */ } home(); PD.ctx = null; PD.sync(); demoGo(); }
function keepBest(S) { const z = db.clear[S.stage] || (db.clear[S.stage] = { n: 0, best: 0 }), up = S.score > z.best; if (up) z.best = S.score; return up && z.best > 0; }
const row = key => { const rx = RX[key]; return `<div><span class="who">${rb(MER[rx.m].han + tail(rx.g)[0], MER[rx.m].ko + tail(rx.g)[1])}</span>${fr(rx, 0, false)}${fr(rx, 1, false)}</div>`; };
function ending() {
  const S = G.S, up = keepBest(S), won = S.won; if (won) db.clear[S.stage].n++; delete db.run[S.stage]; save(); if (won) { snd('gong', { g: .3 }); snd('good', { n: 5, at: .15 }); feel('gong'); } else { snd('drum'); feel('lose'); }
  const keys = won ? S.need : Object.keys(RX).filter(k => S.got[k]), next = won ? { 1: 2, 2: 3, 3: 4, 4: 0 }[S.stage] : null, known = JB.USED.filter(p => M.raw(p) > 1).length, half = JB.USED.filter(p => M.raw(p) === 1).length;
  open('end', `<h2>${won ? `${stageName(S.stage)} 처방을 모두 지었습니다` : '더 놓을 자리가 없습니다'}</h2><div class="res"><span><b id="ePt">${S.score.toLocaleString()}</b>점 ${up ? '<span class="nb">최고 기록</span>' : `<span>최고 ${db.clear[S.stage].best.toLocaleString()}점</span>`}</span><span>지은 처방 <b>${S.made}</b></span>${S.asked ? `<span>마지막 한 땀 <b>${S.asked - S.missed}</b> / ${S.asked}</span>` : ''}${S.stage ? '' : `<span>조각보 <b>${S.sheets}</b>장</span>`}</div><p>사암 음경의 혈 ${JB.USED.length}개 가운데 이름이 다 가려져도 아는 것이 <b>${known}</b>개, 반쯤 가려진 것이 <b>${half}</b>개입니다.</p>${keys.length ? `<h3>${won ? '지은 처방' : '이번 조각보에서 지은 처방'}</h3><div class="lst">${keys.map(row).join('')}</div>` : ''}<div class="foot">${next !== null ? `<button class="btn" data-act="start" data-s="${next}" data-k="next">다음: ${stageName(next)}</button>` : ''}<button class="btn${next !== null ? ' sub' : ''}" data-act="start" data-s="${S.stage}" data-k="again">한 번 더</button><button class="btn sub" data-act="home" data-k="home">처음 화면</button></div>`, { wide: true, close: false });
}
// 막혔다: 단에서는 천을 걷고 이어 간다. 「끝없이」는 끝난다
function blocked() {
  const S = G.S; if (!S.stage) { JB.sweep(S); return ending(); } snd('thud', { g: .35 }); feel('lose');
  open('stuck', '<h2>놓을 자리가 없습니다</h2><p>판의 천을 모두 걷고 이어 갑니다. 지은 처방과 점수는 그대로입니다.</p><div class="foot"><button class="btn" data-act="sweep" data-k="sweep">걷고 이어 하기</button></div>', { close: false });
}
function sweep() { const S = G.S, gone = S.b.map((v, i) => v && { i, v }).filter(Boolean); shut(); G.stuck = false; clearFx(); JB.sweep(S); if (!S.hand.some(Boolean)) JB.deal(S); keepRun(); draw(); snd('fan', { g: .3 }); snd('rip', { n: 3, at: .05 }); feel('rip'); if (!JU.fast) { B()._fx.innerHTML = gone.map(({ i, v }) => at(i >> 3, i & 7, patch(v), 'sc')).join(''); rip(B(), { gone }, [4, 4]); } tell('천을 걷었습니다. 처방 자리(금칸 둘레)를 먼저 비워 두면 오래 갑니다.', 5200); }

// ---------- 창 ----------
function open(id, html, o = {}) { G.ovId = id; release(true); const b = $('#ovBody'); b.className = o.wide ? 'wide' : ''; b.innerHTML = (o.close === false ? '' : '<button class="mini x" data-act="shut" data-k="x">닫기<kbd class="padonly">B</kbd></button>') + html; $('#ov').hidden = false; b.scrollTop = 0; JU.enter(b, { y: 18, ms: 180 }); if (G.S) draw(); PD.sync(); if (document.body.classList.contains('kb')) { const f = $('.btn,button', b); if (f) f.focus(); } }
function shut() { $('#ov').hidden = true; G.ovId = ''; if (G.S && !$('#scrGame').hidden) { drawSay(); pads(); } PD.sync(); }
function book() {
  const nowK = G.card, side = g => `<div><h3 class="${g > 0 ? 'jg' : 'sg'}">${g > 0 ? '정격: 어미를 보하고 관을 사한다' : '승격: 관을 보하고 자식을 사한다'}</h3>${['LR', 'HT', 'PC', 'SP', 'LU', 'KI'].map(m => { const k = m + (g > 0 ? '+' : '-'), rx = RX[k]; return `<div class="bkr${k === nowK ? ' now' : ''}"><span class="who">${mname(m)}</span>${fr(rx, 0, false)}${fr(rx, 1, false)}<span class="my">${mine(rx)}</span></div>`; }).join('')}</div>`;
  open('book', `<h2>처방 표</h2><p>붉은 칸은 보하는 두 혈, 푸른 칸은 사하는 두 혈입니다. 앞이 남의 ${HN.annot('本穴')}, 뒤가 제 경의 혈입니다.</p><div class="bk">${side(1)}${side(-1)}</div>`, { wide: true });
}
const PCSAY = `심포 줄 ${elm(1)} 칸은 심의 ${ptName(JB.own('HT', 1))}입니다. 간 · 비 처방이 그 혈을 씁니다.`;
function how() {
  open('how', `<h2>놀이법</h2><div class="how"><div class="pic">${pzHtml('jg', 0)}</div><p><b class="jg">정격 조각</b>의 금테 두 칸을 판의 금칸 두 곳에 맞춥니다. 나란한 두 칸이 놓인 줄이 그 경의 처방이 됩니다. 대각선으로 한 칸씩 옮기면 간 · 심 · 비 · 폐 · 신정격이 차례로 됩니다. 아래 세 줄과 오른쪽 세 칸은 모양이 끊기지 않게 한 번 더 이어 붙인 것입니다.${G.S && G.S.six === 'PC' ? ' ' + PCSAY : ''}</p>
    <div class="pic">${pzHtml('sg', 0)}</div><p><b class="sg">승격 조각</b>도 같은 방법으로 맞춥니다. 처방이 되면 그 경의 줄이 통째로 지워집니다.</p>
    <div class="pic">${pzHtml('p4_16', 1)}</div><p><b>무지 천</b>은 빈칸을 메웁니다. 가로든 세로든 한 줄이 꽉 차면 지워집니다. 조각 셋을 다 놓으면 새로 셋이 옵니다.</p>
    <div class="pic"><span class="cl gd e2">${ptName(JB.own('SP', 2), 1)}</span></div><p>여러 번 지은 처방은 <b>혈 이름이 하나씩 가려집니다</b>. 그때는 마지막 한 땀으로 가려진 혈을 고릅니다. 틀려도 처방은 지어지고, 이름이 다시 보입니다.</p></div>
    <p class="keys">${document.body.classList.contains('padon') ? '방향 단추로 옮기고 A 로 들고 놓습니다. L · R 다른 조각, B 내려놓기, ZL 힌트, + 처방 표' : '끌어다 놓거나, 눌러서 들고 판을 눌러 놓습니다.' + (matchMedia('(hover: none)').matches ? '' : ' 글쇠: 1 2 3 들기, 화살표 옮기기, Enter 놓기, Esc 내려놓기, E 힌트, R 처방 표')}</p>
    <div class="foot"><button class="btn" data-act="lesson" data-k="lesson">처음 길잡이 해 보기</button></div>`, { wide: true });
}
const quit = () => { if (!G.S) return; open('quit', `<h2>그만할까요?</h2><p>${G.guide !== null ? '처음 길잡이는 다음에 다시 나옵니다.' : '하던 판은 그대로 두었다가 같은 단을 고르면 이어집니다.'}</p><div class="foot"><button class="btn" data-act="shut" data-k="stay">계속하기</button>${G.guide !== null ? '' : '<button class="btn sub" data-act="anew" data-k="anew">처음부터 다시</button>'}<button class="btn sub" data-act="home" data-k="home">처음 화면</button></div>`, { close: false }); };

// ---------- 처음 화면 ----------
const SAYS = { 1: '한 모양으로 간 · 심 · 비 · 폐 · 신정격', 2: '한 모양으로 간 · 심 · 비 · 폐 · 신승격', 3: '두 모양을 함께', 4: '심 줄 하나가 심포 줄로 바뀝니다', 0: '막힐 때까지. 갈수록 큰 천이 옵니다' }, HIDE = [['auto', '맞춤', '세 번 나온 혈은 이름의 반이 가려지고, 맞히면 다 가려집니다. 틀리면 다시 보입니다.'], ['all', '다 보임', '이름을 가리지 않습니다.'], ['none', '다 가림', '처음부터 모든 이름을 가립니다.']];
function home() {
  Object.keys(db.run).forEach(k => { if (!JB.wake(db.run[k])) delete db.run[k]; }); const fresh = JB.STAGES.find(n => !(db.clear[n] || {}).n), rec = db.run[db.last] ? db.last : fresh === undefined ? 0 : fresh, cnt = r => { const of = JB.STAGE[r.stage].each || 1; return `${r.need.reduce((a, k) => a + Math.min(of, r.got[k] || 0), 0)} / ${r.need.length * of}`; };
  $('#stages').innerHTML = JB.STAGES.map((n, i) => { const z = db.clear[n], r = db.run[n]; return `<button class="sg1${n === rec ? ' go' : ''}" data-act="start" data-s="${n}" data-k="s${n}"><span class="no" style="background-image:var(--x-${['b', 's', 'p1', 'p3', 'p2'][i]})">${n || '∞'}</span><span><b>${stageName(n)}</b><small>${SAYS[n]}</small></span><span class="rt">${r ? `<b class="jg">이어 하기 ${cnt(r)}</b>` : z && z.n ? `<b>${z.n}번</b> 다 모음` : ''}${z ? `<br>최고 ${z.best.toLocaleString()}점` : ''}</span></button>`; }).join('');
  const known = JB.USED.filter(p => M.raw(p) > 1).length, au = Object.keys(RX).filter(k => MER[RX[k].m].yy === 0 && goldOf(k)).length; $('#segHide').innerHTML = `<span class="lbl">혈 이름</span>` + HIDE.map(([k, t]) => `<button class="pill${db.hide === k ? ' on' : ''}" data-act="hide" data-v="${k}" data-k="v${k}" aria-pressed="${db.hide === k}">${t}</button>`).join('');
  $('#hideNote').textContent = HIDE.find(x => x[0] === db.hide)[2] + (known || au ? ` 지금 가려도 아는 혈 ${known}\u00a0/\u00a0${JB.USED.length}, 금테\u00a0처방 ${au}\u00a0/\u00a012.` : ''); marks();
}
function marks() { [['sound', '소리', db.sound], ['read', '읽기', db.read], ['buzz', '진동', db.buzz]].forEach(([k, t, v]) => $$(`[data-act="${k}"]`).forEach(b => { b.textContent = `${t} ${v ? '켬' : '끔'}`; b.setAttribute('aria-pressed', v); })); JU.muted = !db.sound; JU.still = !db.buzz; }
// 오른쪽 판에서 같은 모양이 대각선을 따라 내려간다. 다섯 자리를 다 돌면 다른 모양으로
let demoT = 0, demoI = 0; const DEMO = JB.make(3, { bare: true, seed: 1 });
function demoStep() {
  const box = $('#demo'), n = demoI++ % 10, kind = n < 5 ? 'jg' : 'sg', d = n % 5, L = mark(box, DEMO, kind, 0, { r: d, c: d }), rx = L.rx, x = RX[rx.key]; box._cl.forEach(e => e.classList.remove('will')); $('#demoSay').innerHTML = `${rxName(rx.m, rx.g)}<div class="tw">${fr(x, 0)}${fr(x, 1)}</div><span>${why(rx.m, rx.g)}</span>`;
  if (d && !JU.fast && !JU.calm && box._gh.animate) { const z = box._cl[0].getBoundingClientRect().width; box._gh.animate([{ transform: `translate(${-z}px,${-z}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.9,.4,1)' }); } else JU.enter(box._gh, { y: 0, s: 1.06, ms: 260 });
}
function demoGo() { clearInterval(demoT); demoStep(); if (!JU.fast) demoT = setInterval(() => { if (!document.hidden && $('#ov').hidden) demoStep(); }, 2600); }
const demoStop = () => clearInterval(demoT);

// ---------- 누르기 ----------
const press = () => { snd('wood', { g: .2 }); feel('tap'); };
const flip = k => () => { db[k] = !db[k]; save(); marks(); press(); };
const ACT = {
  start: b => { press(); start(+b.dataset.s); }, anew: () => { press(); start(G.S.stage, true); }, home: () => { press(); title(); }, quit: () => { press(); quit(); }, shut: () => { press(); shut(); }, book: () => { snd('paper'); feel('page'); book(); }, how: () => { snd('paper'); feel('page'); how(); },
  lesson: () => { press(); db.seen = 0; start(1); }, skip: () => { press(); db.seen = 1; start(1, true); }, sweep: () => sweep(), take: b => click(+b.dataset.i), drop: () => place(), ans: b => answer(+b.dataset.p), hint: () => HINT.start(),
  hide: b => { db.hide = b.dataset.v; save(); press(); home(); PD.sync(); }, sound: () => { db.sound = !db.sound; if (!db.sound) try { speechSynthesis.cancel(); } catch (e) { /* 목소리가 없는 브라우저 */ } save(); marks(); press(); }, read: () => { db.read = !db.read; if (!db.read) try { speechSynthesis.cancel(); } catch (e) { /* 위와 같다 */ } save(); marks(); press(); }, buzz: flip('buzz'), swap: () => { db.aBelow = !db.aBelow; save(); press(); PD.note(); }, dual: () => DS.go(),
};
function click(i) { if (now() - G.noClick < 350) return; if (G.hold && G.hold.i === i) return release(); if (G.hold) release(true); take(i, { point: !!G.by }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || SH.on) return; JU.unlock(); if (ACT[b.dataset.act]) ACT[b.dataset.act](b); if (b.isConnected && G.by && b.blur) b.blur(); });
document.addEventListener('pointerdown', e => {
  if (SH.on) return; JU.unlock(); document.body.classList.remove('kb'); G.by = e.pointerType || 'mouse'; const b = e.target.closest('#tray [data-act="take"]');
  if (b && ready() && !e.button && e.isPrimary !== false) { G.drag = { i: +b.dataset.i, id: e.pointerId, x: e.clientX, y: e.clientY, go: false }; return; }
  if (G.hold && !G.drag && e.target.closest('#board')) { const h = G.hold, kind = G.S.hand[h.i].k, s = spotAt(kind, e.clientX, e.clientY); if (G.by === 'mouse') { setSpot(s); if (s) place(); return; } const c = h.spot && KIND[kind].cells.some(([r, q]) => { const m = mid(h.spot.r + r, h.spot.c + q), z = B()._cl[0].getBoundingClientRect().width * .6; return Math.abs(m.x - e.clientX) < z && Math.abs(m.y - e.clientY) < z; }); if (c && h.ok) place(); else if (s) { setSpot(s); tell('한 번 더 누르면 놓습니다.', 2600); } }
});
document.addEventListener('pointermove', e => {
  if (SH.on) return; const d = G.drag;
  if (!d) { if (G.hold && !G.hold.drag && G.by === 'mouse' && e.pointerType === 'mouse' && G.S && (e.movementX || e.movementY)) setSpot(spotAt(G.S.hand[G.hold.i].k, e.clientX, e.clientY)); return; }
  if (d.id !== e.pointerId) return;
  if (!d.go) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 * JU.unit()) return; if (G.hold) release(true); if (!take(d.i, { drag: true })) { G.drag = null; return; } G.drag = d; d.go = true; const h = G.S.hand[d.i], f = document.createElement('div'); f.id = 'fly'; f.innerHTML = pzHtml(h.k, h.hue); $('#app').appendChild(f); d.w = f.offsetWidth; d.h = f.offsetHeight; d.lift = e.pointerType === 'mouse' ? 0 : d.h / 2 + 34; }
  const x = e.clientX, y = e.clientY - d.lift, f = $('#fly'); if (f) f.style.transform = `translate(${x - d.w / 2}px,${y - d.h / 2}px)`; setSpot(spotAt(G.S.hand[d.i].k, x, y));
});
const lift = e => { const d = G.drag; if (!d || d.id !== e.pointerId) return; G.drag = null; if (!d.go) return; G.noClick = now(); if (e.type === 'pointerup' && G.hold && G.hold.spot && G.hold.ok) place(); else release(); };
document.addEventListener('pointerup', lift); document.addEventListener('pointercancel', lift);
document.addEventListener('contextmenu', e => { if (G.hold) { e.preventDefault(); release(); } });
document.addEventListener('keydown', e => {
  if (SH.on || e.ctrlKey || e.metaKey || e.altKey) return; JU.unlock(); const k = e.key, code = e.code || '', arrow = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k], ov = !$('#ov').hidden; if (k === 'Tab' || arrow || k === 'Enter' || k === ' ' || /^[1-3]$/.test(k)) { document.body.classList.add('kb'); G.by = ''; }
  if (ov) { if (k === 'Escape' && $('#ovBody .x')) { e.preventDefault(); shut(); } else if (arrow) { e.preventDefault(); roam($$('button', $('#ovBody')), arrow); } return; }
  if (!G.S) { if (arrow) { e.preventDefault(); roam($$('#scrTitle button').filter(b => b.offsetParent), arrow); } return; }
  if (G.S.ask) { if (/^[1-3]$/.test(k)) { const b = $$('#ask button')[+k - 1]; if (b) answer(+b.dataset.p); } else if (arrow) { e.preventDefault(); roam($$('#ask button'), arrow); } return; }
  if (/^[1-3]$/.test(k)) { e.preventDefault(); return click(+k - 1); }
  if (G.hold) { if (arrow) { e.preventDefault(); return nudge(arrow); } if (k === 'Enter' || k === ' ') { e.preventDefault(); if (!e.repeat) place(); return; } if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); return release(); } }
  else if (arrow) { e.preventDefault(); return roam($$('#tray button.sl'), arrow); }
  if (k === 'Escape') return quit(); if (e.repeat) return; if (code === 'KeyE') ACT.hint(); else if (code === 'KeyR') ACT.book(); else if (code === 'KeyH') ACT.how(); else if (code === 'KeyM') ACT.sound(); else if (code === 'KeyV') ACT.read();
});
function roam(ls, d) { if (!ls.length) return; const i = ls.indexOf(document.activeElement); ls[i < 0 ? 0 : (i + (d === 2 || d === 4 ? 1 : -1) + ls.length) % ls.length].focus(); snd('tick', { g: .05 }); }
let sizeT = 0; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { if (G.S) tip(); }, 120); });

// ---------- 컨트롤러 ----------
const shift = s => { if (!ready()) return; const ls = G.S.hand.map((h, i) => h && JB.fits(G.S, h.k) && (G.guide === null || G.guide === i) ? i : -1).filter(i => i >= 0); if (!ls.length) return; const i = G.hold ? ls.indexOf(G.hold.i) : s > 0 ? -1 : 0, n = ls[(i + s + ls.length) % ls.length]; if (G.hold) release(true); take(n); };
PD.init({
  root: () => !$('#ov').hidden ? $('#ovBody') : !G.S ? $('#scrTitle') : G.S.ask ? $('#ask') : G.hold ? $('#pads') : $('#scrGame'),
  ctx: () => !$('#ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.S.ask ? 'q' : G.hold ? 'h' : 'g',
  pick: (ls, ctx) => ctx === 't' ? ls.find(b => b.classList.contains('go')) || ls[0] : ctx === 'g' ? ls.find(b => b.dataset.k === 'h' + G.guide) || ls.find(b => b.classList.contains('sl') && !b.classList.contains('cant')) || ls[0] : ctx.startsWith('o') ? ls.find(b => b.classList.contains('btn')) || ls[0] : ls[0],
  zone: e => e.closest('#tray') ? 'tray' : e.closest('#hud') ? 'hud' : '', wrap: () => true, scroll: () => !$('#ov').hidden ? $('#ovBody') : G.S ? null : document.scrollingElement, swap: () => db.aBelow,
  dir: d => { if (!G.hold || !$('#ov').hidden || !G.S) return null; nudge(d); return $('[data-k="drop"]'); }, move: () => { if (!G.hold) { snd('tick', { g: .05 }); feel('tick'); } }, any: () => { JU.unlock(); G.by = ''; },
  back: () => !$('#ov').hidden ? (G.ovId === 'end' ? ACT.home : G.ovId === 'stuck' ? PD.wait : shut) : G.hold ? release : G.S ? (G.S.ask ? PD.wait : quit) : null,
  on: { l: () => shift(-1), r: () => shift(1), zl: () => { if (G.S && $('#ov').hidden && !G.S.ask) ACT.hint(); }, plus: () => { if ($('#ov').hidden) ACT.book(); }, minus: () => { if ($('#ov').hidden) ACT.how(); } },
  note: ({ on, name, flip, blocked }) => { $('#padNote').textContent = blocked ? '' : on ? `${name}: ${flip ? '아래가 A, 오른쪽이 B' : '오른쪽이 A, 아래가 B'}. A 고르기, B 돌아가기.` : ''; },
});
DS.init({ audio: () => JU.A && JU.A.ctx });

// ---------- 시작 ----------
CLOTH.make(); mkBoard($('#demo')); paint($('#demo'), DEMO, () => 0); mkBoard($('#board')); $('#tip').remove(); $('#app').insertAdjacentHTML('beforeend', '<div id="tip" hidden aria-hidden="true"></div>');
if (Q.has('seed')) window.__seed = +Q.get('seed'); if (Q.has('go')) { if (Q.get('seen') !== '0') db.seen = 1; start(+Q.get('go')); } else title();
window.APP = { G, db, M, take, place, release, setSpot, answer, start, title, draw, effects };
