/* 학설 맞고 — 화면 */
'use strict';
(() => {
const G = { S: null, busy: false, phase: '', sel: null, fl: null, slot: [], aid: {}, tries: 0, peek: 0, seen: [], log: [], res: null };
const claims = K.claims.map(c => ({ id: c.id, camp: c.camp }));
const W = ms => JU.wait(ms);
const TOAD = '<svg viewBox="0 0 64 64" class="fc"><ellipse cx="32" cy="42" rx="25" ry="18" fill="#7fa65a" stroke="#33491f" stroke-width="2"/><circle cx="17" cy="24" r="9" fill="#7fa65a" stroke="#33491f" stroke-width="2"/><circle cx="47" cy="24" r="9" fill="#7fa65a" stroke="#33491f" stroke-width="2"/><circle cx="17" cy="24" r="4.4" fill="#fff6d5"/><circle cx="47" cy="24" r="4.4" fill="#fff6d5"/><path d="M14 24h6M44 24h6" stroke="#1d2a10" stroke-width="2.6"/><path d="M13 43c10 9 28 9 38 0" fill="none" stroke="#33491f" stroke-width="2.4" stroke-linecap="round"/><path d="M10 14c6-9 38-9 44 0l6 3c-14 5-42 5-56 0z" fill="#2a2320" stroke="#120d0b" stroke-width="1.6"/><path d="M20 13c1-13 23-13 24 0z" fill="#3a302b" stroke="#120d0b" stroke-width="1.6"/></svg>';
const ME = '<svg viewBox="0 0 64 64" class="fc"><circle cx="32" cy="36" r="21" fill="#f3d3a6" stroke="#6b4322" stroke-width="2"/><path d="M11 32c1-22 41-22 42 0-9-7-33-7-42 0z" fill="#2a2320"/><circle cx="32" cy="9" r="5.5" fill="#2a2320"/><circle cx="24" cy="38" r="2.6" fill="#2a2320"/><circle cx="40" cy="38" r="2.6" fill="#2a2320"/><path d="M25 47c4 4 10 4 14 0" fill="none" stroke="#6b4322" stroke-width="2.4" stroke-linecap="round"/></svg>';
const VN = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피' };
const HUE = [8, 40, 75, 130, 168, 205, 240, 275, 320, 25, 100, 190];

// ---------- 패 ----------
function face(c) {
  const k = G.S.cards[c], q = K.by[k.id], p = K.CAMP[k.camp], aid = G.aid[k.id] === 2, t = K.TOPIC[q.t];
  const top = `<span class="tp" style="--h:${HUE[G.S.ids.indexOf(k.id)]}"><span class="tt"><b>${t.han}</b><i>${t.ko}</i></span>${aid && k.k !== 'pic' ? icon(q.ic, 'ap') : ''}</span>`;
  let b = '';
  if (k.k === 'pic') b = `<span class="pc">${icon(q.ic)}</span><span class="lb">${esc(q.tag)}</span>${k.bird ? '<span class="bird" title="고도리">새</span>' : ''}`;
  else if (k.k === 'name') b = `<span class="rib"><span class="vt n${q.who.han.length}">${Array.from(q.who.han).map((h, i) => HN.cell(h, Array.from(q.who.ko)[i])).join('')}</span></span>`;
  else if (k.k === 'text') b = `${k.v === 'gwang' ? '<span class="gw">광</span>' : ''}${K.rows(q.key, 'r' + q.key.han.length)}`;
  else b = q.brow ? `<span class="bk">${K.rows(q.brow, 'r' + q.brow.han.length)}</span>` : `<span class="bk mn">${esc(q.key.m)}</span>`;
  return `${top}<span class="bd2">${b}</span>`;
}
const cls = c => { const k = G.S.cards[c]; return `hc k-${k.k} v-${k.v}${G.aid[k.id] === 2 ? ' aid' : ''}`; };
const card = (c, o = {}) => `<button class="${cls(c)}${o.cls ? ' ' + o.cls : ''}" data-act="${o.act || ''}" data-c="${c}" data-k="c-${c}" style="--cc:${K.CAMP[G.S.cards[c].camp].col};--cd:${K.CAMP[G.S.cards[c].camp].dark}${o.st ? ';' + o.st : ''}">${face(c)}</button>`;
// 먹은 패는 작게
function mini(c) {
  const k = G.S.cards[c], q = K.by[k.id], st = `--cc:${K.CAMP[k.camp].col}`;
  if (k.v === 'yeol') return `<span class="mn2 m-y${k.bird ? ' bd' : ''}" data-c="${c}" title="${esc(q.tag)}">${icon(q.ic)}</span>`;
  if (k.v === 'tti') return `<span class="mn2 m-t" data-c="${c}" style="${st}">${rb(q.who.han, q.who.ko)}</span>`;
  if (k.v === 'gwang') return `<span class="mn2 m-g" data-c="${c}">${rb(q.key.han[q.key.han.length - 1], q.key.ko[q.key.ko.length - 1])}</span>`;
  return `<span class="mn2 m-p" data-c="${c}"></span>`;
}
function pile(p) {
  const S = G.S, by = v => S.piles[p].filter(c => S.cards[c].v === v), g = by('gwang'), y = by('yeol'), t = by('tti').sort((a, b) => S.use.indexOf(S.cards[a].camp) - S.use.indexOf(S.cards[b].camp)), pi = by('pi');
  const box = (n, l, a, need) => `<span class="pg pg-${n}"><i>${l} <b>${a.length}</b><small>/${need}</small></i><span class="in">${a.map(mini).join('')}</span></span>`;
  return box('g', '광', g, 3) + box('y', '열끗', y, S.R.five) + box('t', '띠', t, S.R.five) + box('p', '피', pi, S.R.pi);
}
const ptLine = p => { const s = MG.score(G.S, p); return `<b>${s.pt}</b>점${G.S.goes[p] ? `<em>${G.S.goes[p]}고</em>` : ''}`; };
function render() {
  const S = G.S, h = S.hands[0];
  $('#aOpp').innerHTML = `<span class="who">${TOAD}<span><b>두꺼비 영감</b><i>손패 ${S.hands[1].length}</i></span></span><span class="pt">${ptLine(1)}</span><span class="pl">${pile(1)}</span>`;
  $('#aMe').innerHTML = `<span class="who">${ME}<span><b>나</b><i>${S.R.stop}점부터 스톱</i></span></span><span class="pt">${ptLine(0)}</span><span class="pl">${pile(0)}</span>`;
  $('#aOpp').classList.toggle('turn', S.turn === 1 && !S.over); $('#aMe').classList.toggle('turn', S.turn === 0 && !S.over);
  $('#aStock').innerHTML = `<span class="back${S.stock.length ? '' : ' none'}"></span><i>더미 ${S.stock.length}</i>`;
  $('#aFlip').innerHTML = G.fl && !G.slot.some(x => x && x.includes(G.fl)) ? card(G.fl, { cls: 'fl', act: 'a:fl' }) : '';
  const cols = innerWidth < 900 ? 5 : 7, last = G.slot.reduce((m, x, i) => x && x.length ? i : m, 0), rows = Math.max(2, Math.floor(last / cols) + 1); while (G.slot.length < rows * cols) G.slot.push(null);
  $('#aFloor').innerHTML = G.slot.slice(0, rows * cols).map((x, i) => `<span class="sl${x && x.length > 2 ? ' stk' : ''}">${(x || []).map((c, j) => card(c, { act: 'a:floor', cls: (j ? 'over' : '') + (G.glow && G.glow.includes(c) ? ' glow' : ''), st: `--j:${j}` })).join('')}</span>`).join('');
  const fl = $('#aFloor'), one = fl.firstElementChild; fl.style.removeProperty('--cw'); const room = $('#aTable').clientHeight, gap = one.offsetHeight ? 8 * (JU.unit ? JU.unit() : 1) : 0; if (one.offsetHeight * rows + gap * (rows - 1) > room) fl.style.setProperty('--cw', Math.floor((room - gap * (rows - 1)) / rows / 1.5) + 'px');      // 줄이 늘면 패를 줄여 바닥 안에 담는다
  $('#aHand').innerHTML = h.map(c => card(c, { act: 'a:hand', cls: G.sel === c ? 'sel' : '' })).join(''); $('#aHand').className = 'hand n' + S.R.hand;
  const my = S.turn === 0 && !G.busy, tgt = my && (G.phase === 'flip' || G.sel);
  $('#aPut').disabled = !tgt; $('#aPut').innerHTML = innerWidth < 900 ? '짝 없음' : G.phase === 'flip' ? '뒤집은 패, 짝 없음' : '짝 없음 · 내려놓기';
  $('#aPeek').hidden = !S.R.peek; $('#aPeek').disabled = !tgt || !G.peek || G.aid[S.cards[G.phase === 'flip' ? G.fl : G.sel || h[0] || G.fl]?.id] > 0; $('#aPeek').textContent = `귀띔 ${G.peek}`;
}
// 그리기 전후의 자리를 견주어 패가 미끄러져 가게 한다
function paint(from, ms) {
  const root = $('#gA'), old = {}; $$('[data-c]', root).forEach(e => { old[e.dataset.c] = e.getBoundingClientRect(); });
  if (from) Object.keys(from).forEach(c => { const e = $(from[c]); if (e) old[c] = e.getBoundingClientRect(); });
  render();
  if (!JU.fast) $$('[data-c]', root).forEach(e => { const o = old[e.dataset.c]; if (!o) return; const r = e.getBoundingClientRect(), dx = o.left - r.left, dy = o.top - r.top; if (Math.abs(dx) + Math.abs(dy) < 3 || !r.width) return;
    e.style.zIndex = 9; const a = e.animate([{ transform: `translate(${dx}px,${dy}px) scale(${o.width / r.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: ms || 280, easing: 'cubic-bezier(.2,.8,.25,1)' }); a.onfinish = () => { e.style.zIndex = ''; }; });
  PD.sync();
}
const msg = (a, b) => { $('#aMsg').innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; };
const ORDER = { 7: [2, 3, 4, 9, 10, 11, 1, 5, 8, 12, 0, 6, 7, 13], 5: [2, 7, 3, 8, 1, 6, 4, 9, 0, 5, 12, 11, 13, 10, 14] };      // 바닥은 가운데부터 채운다
const free = () => { let i = ORDER[innerWidth < 900 ? 5 : 7].find(j => !G.slot[j] || !G.slot[j].length); if (i === undefined) { G.slot.push(null); i = G.slot.length - 1; } return i; };
const slotOf = c => G.slot.findIndex(x => x && x.includes(c));
const short = id => { const c = K.by[id]; return `${K.name(c)} · ${esc(c.tag)}`; };
function log(who, html) { G.log.unshift(`<p class="${who}">${html}</p>`); G.log.length = Math.min(G.log.length, 24); $('#aLog').innerHTML = G.log.join(''); }
function shows(ids) { const u = Array.from(new Set(ids)).slice(0, 2); if (!u.length) return; $('#aSheet').innerHTML = u.map(id => K.sheet(id, { cls: 'sm' })).join(''); $$('#aSheet .sheet').forEach((e, i) => JU.enter(e, { x: 20, y: 0, ms: 220, delay: i * 90 })); }
function banner(t, sub, col) { const b = $('#aBan'); b.innerHTML = `<b>${t}</b>${sub ? `<i>${sub}</i>` : ''}`; b.style.setProperty('--b', col || '#c8372d'); b.classList.add('on'); JU.slam(b, { from: 1.8, ms: 300 }); return W(760).then(() => b.classList.remove('on')); }
const EV = { ppuk: ['뻑!', '석 장이 눌러앉았습니다'], ttadak: ['따닥!', '넉 장 모두 · 피 한 장'], jjok: ['쪽!', '피 한 장'], sweep: ['쓸!', '바닥을 비움 · 피 한 장'], ppukeat: ['뻑 먹기!', '피 한 장'], jappuk: ['자뻑!', '피 두 장'], four: ['넉 장!', '한 학설을 통째로'] };

// ---------- 한 판 ----------
function start(tier) {
  K.db.tier.a = tier; K.save();
  const seed = window.__seed || Math.floor(Math.random() * 1e9), rng = K.rng(seed);
  G.rng = rng; G.S = MG.deal(claims, tier, rng, K.need, K.near); G.busy = false; G.phase = 'hand'; G.sel = null; G.fl = null; G.glow = null; G.tries = 0; G.peek = G.S.R.peek; G.log = []; G.res = {}; G.peeked = {};
  G.slot = Array(14).fill(null); G.S.floor.forEach(c => { G.slot[free()] = [c]; });
  G.aid = {}; G.S.ids.forEach(id => { G.aid[id] = K.aid(id, tier); });
  // 두 장짜리 짝이 바닥에 따로 깔린 것은 그대로 둔다(맞고와 같다)
  G.S.turn = K.db.a.last === 'lose' ? 1 : 0;
  shell(); K.shut(); show('gA'); render(); PD.ctx = null; PD.sync(); JU.play('fan', { g: .35 }); JU.feel('fan');
  $$('#aHand .hc').forEach((e, i) => JU.enter(e, { y: 40, ms: 260, delay: i * 35 }));
  const camps = G.S.use.map(k => K.CAMP[k]); $('#aSheet').innerHTML = `<div class="tip"><b>이번 판의 편</b>${camps.map(p => `<span class="cp" style="--c:${p.col}">${rb(p.han, p.ko)}<small>${p.topic} 세 학설</small></span>`).join('')}<p>학설 하나가 화투의 한 달입니다. <b>물건 · 이름 · 원문 · 책</b> 넉 장이 한 벌이니, 같은 학설끼리 먹으세요. 먹으면 여기에 그 학설 한 장이 펼쳐집니다.</p></div>`;
  $('#aLog').innerHTML = '';
  hint(); if (G.S.turn === 1) oppTurn();
}
function hint() {
  if (G.S.turn !== 0 || G.S.over) return;
  if (G.phase === 'flip') { const id = G.S.cards[G.fl].id; msg('뒤집은 패의 짝을 바닥에서 짚으세요.', G.aid[id] ? K.say(K.by[id]) : ''); return; }
  if (!G.sel) { msg('낼 패를 고르세요.', G.S.tier < 3 ? '고르면 외우는 문장이 보입니다.' : ''); return; }
  const id = G.S.cards[G.sel].id; msg('바닥에서 같은 학설을 짚으세요.', G.aid[id] || G.peeked[id] ? K.say(K.by[id]) : '');
}
function tapHand(b) {
  if (G.busy || G.S.turn !== 0 || G.phase !== 'hand') return; const c = b.dataset.c;
  G.sel = G.sel === c ? null : c; G.tries = 0; G.glow = null; JU.play('clack', { g: .3 }); JU.feel('tap'); paint(null, 120); hint();
}
function tapFloor(b) {
  if (G.busy || G.S.turn !== 0) return; const t = b.dataset.c, S = G.S;
  const c = G.phase === 'flip' ? G.fl : G.sel; if (!c) { const id = S.cards[t].id; msg('먼저 손패를 고르세요.', G.aid[id] ? K.say(K.by[id]) : ''); return; }
  if (S.cards[t].id === S.cards[c].id) return right(c, t);
  wrong(c, t);
}
function right(c, t) {
  const id = G.S.cards[c].id, aided = G.aid[id] > 0 || G.peeked[id]; if (!G.tries) { K.rec(id, true, aided); G.res[id] = G.res[id] === 'no' ? 'no' : aided ? 'aid' : 'ok'; G.S.stat.ok++; }
  JU.play('chime', { g: .16, f: JU.note(6 + Math.min(6, G.S.piles[0].length / 3)) }); JU.feel('good');
  if (G.phase === 'flip') return flipDone(t); mine(c, t);
}
function wrong(c, t) {
  const S = G.S, a = S.cards[c].id, z = S.cards[t].id; G.tries++; S.stat.no++; K.rec(a, false); G.res[a] = 'no'; G.aid[a] = 2; if (G.aid[z] < 2) G.aid[z] = 2;
  JU.play('thud', { g: .35 }); JU.feel('wrong'); const el = $(`#aFloor [data-c="${CSS.escape(t)}"]`); if (el) JU.shake(el, { a: 6 });
  shows([a, z]); const left = G.tries <= S.R.retry;
  msg('다른 학설입니다.', `낸 패는 ${short(a)}, 짚은 패는 ${short(z)}. ${left ? '오른쪽을 보고 다시 짚으세요.' : '이번에는 바닥에 놓입니다.'}`);
  if (!left) { G.busy = true; render(); W(1300).then(() => { G.busy = false; if (G.phase === 'flip') flipDone(null); else mine(c, null); }); } else paint(null, 100);
}
function putDown() {
  if (G.busy || G.S.turn !== 0) return; const S = G.S, c = G.phase === 'flip' ? G.fl : G.sel; if (!c) return; const m = MG.mates(S, c), id = S.cards[c].id;
  if (m.length) {
    if (S.R.retry > 1) { G.glow = m; G.tries++; JU.play('rim', { g: .3 }); paint(null, 100); msg('짝이 있습니다. 빛나는 패를 짚으세요.', K.say(K.by[id])); return; }
    S.stat.miss++; K.rec(id, false); G.res[id] = 'no'; G.aid[id] = 2; shows([id]); log('me', `놓친 짝: ${short(id)}`); JU.play('thud', { g: .25 });
  }
  if (G.phase === 'flip') flipDone(null); else mine(c, null);
}
async function mine(c, to) {
  G.busy = true; G.sel = null; G.glow = null; G.tries = 0; G.st = MG.put(G.S, 0, c, to); place(c, to); JU.play('stamp', { g: .35 }); JU.feel('press'); paint(null, 240); await W(330); await flip(0);
}
function place(c, to) { if (to) { const i = slotOf(to); G.slot[i].push(c); } else { const i = free(); G.slot[i] = [c]; } }
async function flip(p) {
  const S = G.S; if (!S.stock.length) return settle(p, null, null); const s = MG.flip(S); G.fl = s; paint({ [s]: '#aStock .back' }, 260); JU.play('paper', { g: .3 }); JU.feel('page'); await W(p ? 420 : 300);
  const same = S.cards[s].id === S.cards[G.st.c].id && G.st.to, m = MG.mates(S, s);
  if (same) { place(s, G.st.c); paint(null, 220); await W(260); return settle(p, s, null); }
  if (p === 1) { const t = MG.aiFlip(S, 1, s, S.R.skill, G.rng); place(s, t); paint(null, 240); await W(300); return settle(1, s, t); }
  if (!m.length && S.R.retry > 1) { place(s, null); paint(null, 240); await W(260); return settle(0, s, null); }
  G.phase = 'flip'; G.busy = false; G.tries = 0; render(); hint(); PD.sync();
}
async function flipDone(t) { const s = G.fl; G.busy = true; G.phase = 'hand'; G.glow = null; G.tries = 0; place(s, t); paint(null, 220); JU.play('stamp', { g: .3 }); await W(280); settle(0, s, t); }
async function settle(p, s, sto) {
  const S = G.S, r = MG.settle(S, G.st, s, sto), ids = r.got.map(c => S.cards[c].id); G.fl = null;
  G.slot = G.slot.map(x => { const y = (x || []).filter(c => S.floor.includes(c)); return y.length ? y : null; });
  if (r.got.length) { JU.play('coin', { g: .24 }); JU.feel('coin'); paint(null, 340); if (p === 0) shows(ids); log(p ? 'op' : 'me', `${p ? '두꺼비' : '나'} · ${Array.from(new Set(ids)).map(short).join(', ')}`); } else paint(null, 100);
  await W(260);
  for (const e of r.ev) { JU.play(e === 'ppuk' ? 'thud' : 'gong', { g: .3 }); JU.feel(e === 'ppuk' ? 'deny' : 'gong'); await banner(EV[e][0], EV[e][1], p ? '#4a6b2f' : '#c8372d'); }
  await W(p ? 260 : 160);
  if (MG.canStop(S, p)) return goStop(p); next(p);
}
function next(p) {
  const S = G.S; if (S.over) return; S.turn = 1 - p; G.phase = 'hand'; G.sel = null;
  if (!S.hands[S.turn].length) { if (!S.hands[p].length) return end(-1); S.turn = p; }
  if (S.turn === 1) { render(); oppTurn(); } else { G.busy = false; render(); hint(); PD.sync(); }
}
async function oppTurn() {
  const S = G.S; G.busy = true; msg('두꺼비 영감 차례입니다.'); render(); await W(520); const mv = MG.ai(S, 1, S.R.skill, G.rng);
  G.st = MG.put(S, 1, mv.c, mv.to); place(mv.c, mv.to); JU.play('clack', { g: .3 }); paint({ [mv.c]: '#aOpp .who' }, 300); await W(480); await flip(1);
}
async function goStop(p) {
  const S = G.S, last = !S.hands[p].length;
  if (p === 1) { if (!last && MG.aiGo(S, 1, G.rng)) { MG.go(S, 1); JU.play('gong', { g: .35 }); await banner(`${S.goes[1]}고!`, '두꺼비 영감', '#4a6b2f'); return next(1); } S.over = true; return end(1); }
  if (last) { S.over = true; return end(0); }
  const f = MG.final(S, 0), his = MG.score(S, 1).pt; G.phase = 'go'; JU.play('bell'); 
  K.open('gostop', `<h2>고? 스톱?</h2><p>지금 멈추면 <b>${f.total}점</b>입니다. ${f.list.map(l => jok(l)).join(' · ')}</p><p>두꺼비 영감은 ${his}점, 손패는 ${S.hands[0].length}장 남았습니다.</p><div class="foot"><button class="btn big" data-act="a:stop" data-k="stop">스톱 · ${f.total}점 받기</button><button class="btn" data-act="a:go" data-k="go">고 (한 점 더, 3고부터 두 배)</button></div>`, { close: null });
}
const jok = l => l.k === 'dan' ? `${rb(K.CAMP[l.camp].han, K.CAMP[l.camp].ko)} 단 ${l.pt}점` : l.k === 'godori' ? `고도리 ${l.pt}점` : `${l.k === 'gwang' ? l.name.replace('光', rb('光', '광')) : l.name} ${l.pt}점`;
async function end(w) {
  const S = G.S; S.over = true; S.win = w; G.phase = 'over'; G.busy = true; const f = w >= 0 ? MG.final(S, w) : null, a = K.db.a; a.coin = a.coin === undefined ? 50 : a.coin; const was = a.coin;
  a.n = (a.n || 0) + 1; if (w === 0) { a.win = (a.win || 0) + 1; a.coin += f.total; a.last = 'win'; } else if (w === 1) { a.coin = Math.max(10, a.coin - f.total); a.last = 'lose'; } else a.last = 'draw'; K.save(); render();
  JU.play(w === 0 ? 'run' : w === 1 ? 'thud' : 'rim', w === 0 ? { notes: [5, 7, 9, 10, 12], gap: .09 } : {}); JU.feel(w === 0 ? 'good' : 'drum'); await W(500);
  const ids = S.ids, no = ids.filter(id => G.res[id] === 'no'), ok = ids.filter(id => G.res[id] === 'ok'), aid = ids.filter(id => G.res[id] === 'aid'), rate = (ok.length + aid.length) / Math.max(1, ok.length + aid.length + no.length);
  const sug = K.suggest(S.tier, rate, S.stat.ok);
  K.open('aend', `<h2>${w === 0 ? `이겼습니다. ${f.total}점` : w === 1 ? `두꺼비 영감이 ${f.total}점으로 났습니다` : '나가리. 아무도 못 났습니다'}</h2>
    ${f ? `<p>${f.list.map(jok).join(' · ')}${f.go ? ` · ${f.go}고 +${f.go}` : ''}${f.x.length ? ' · ' + f.x.map(x => HN.annot(x)).join(' · ') : ''}</p>` : ''}<p class="fn">엽전 ${was} → <b>${a.coin}</b>냥 · 맞춘 짝 ${S.stat.ok} · 다른 학설을 짚음 ${S.stat.no}${S.stat.miss ? ` · 놓친 짝 ${S.stat.miss}` : ''}</p>
    ${no.length ? `<h3>다시 볼 학설 ${no.length} <small class="fn">다음 판에는 그림이 붙어서 나옵니다</small></h3><div class="grid2">${no.map(id => K.sheet(id, { cls: 'sm' })).join('')}</div>` : `<h3>틀린 학설이 없습니다</h3>`}
    ${ok.length + aid.length ? `<p class="fn">이은 학설: ${ok.concat(aid).map(id => K.name(K.by[id])).join(', ')}</p>` : ''}${sug.html}
    <div class="foot"><button class="btn big" data-act="a:start" data-tier="${sug.tier}" data-k="again">${sug.tier === S.tier ? '한 판 더' : `「${K.TIER[sug.tier].name}」으로 한 판`}</button>${sug.tier !== S.tier ? `<button class="btn" data-act="a:start" data-tier="${S.tier}" data-k="same">「${K.TIER[S.tier].name}」 그대로</button>` : ''}<button class="btn" data-act="home" data-k="home">셋 고르기</button></div>`, { close: null, cls: 'wide' });
}
function rules() {
  const R = G.S.R; K.open('arule', `<h2>학설 맞고, 규칙</h2><ul class="how"><li>맞고와 같습니다. 한 장 내고, 더미에서 한 장 뒤집고, ${R.stop}점이 되면 고 · 스톱을 고릅니다.</li><li>화투의 「달」 자리에 <b>학설</b>이 들어갑니다. 물건 · 이름 · 원문 · 책 넉 장이 한 벌입니다.</li><li>패 머리의 ${K.badge(K.by['sb-jo'])} ${K.badge(K.by['sc-dang'])} ${K.badge(K.by['mm-jo'])} 는 무엇에 대한 학설인지입니다. 같은 사람이라도 머리가 다르면 다른 학설입니다.</li></ul>
  <div class="jt"><span><b>${rb('光', '광')}</b>금빛 원문 ${R.gw}장 가운데 3장 ${R.light[3]}점, 4장 ${R.light[4]}점${R.light[5] ? `, 5장 ${R.light[5]}점` : ''}</span><span><b>단</b>같은 편 이름 셋 3점</span><span><b>고도리</b>「새」 붙은 물건 셋 5점</span><span><b>띠 · 열끗</b>이름 · 물건 ${R.five}장부터 한 장에 1점</span><span><b>피</b>책과 나머지 원문 ${R.pi}장부터 한 장에 1점</span><span><b>피 한 장</b>쪽 · 따닥 · 쓸 · 뻑 먹기</span></div>
  <p class="fn">시제품이라 흔들기 · 폭탄 · 쌍피는 뺐습니다.</p><div class="foot"><button class="btn big" data-act="close" data-k="ok">알겠습니다</button></div>`);
}
function shell() {
  const t = K.TIER[G.S.tier]; $('#gA').innerHTML = `<div class="aw"><header class="bar ah"><button class="mini" data-act="home" data-k="home">←<span class="w9"> 셋 고르기</span></button><b>학설 맞고</b><span class="tn">${t.name}</span><span class="sp"></span><button class="mini" data-act="a:rule" data-k="rule">규칙 · 족보</button><button class="mini" data-act="book" data-k="book">학설첩</button><button class="mini snd" data-act="sound" data-k="sound">${K.db.sound ? '소리 켬' : '소리 끔'}</button></header>
  <main><div id="aOpp" class="side"></div><div id="aTable"><div class="lf"><div id="aStock"></div><div id="aFlip"></div></div><div id="aFloor"></div><div id="aBan" aria-hidden="true"></div></div><p id="aMsg" aria-live="polite"></p><div id="aMe" class="side"></div><div id="aHand" class="hand"></div><div class="acts"><button class="btn" id="aPut" data-act="a:put" data-k="put"></button><button class="btn" id="aPeek" data-act="a:peek" data-k="peek"></button></div></main>
  <aside><div id="aSheet"></div><div id="aLog"></div></aside></div>`;
}
function peek() { const S = G.S, c = G.phase === 'flip' ? G.fl : G.sel; if (!c || !G.peek) return; const id = S.cards[c].id; G.peek--; G.peeked[id] = true; G.aid[id] = 1; JU.play('bell'); render(); hint(); }
Object.assign(K.act, { 'a:hand': tapHand, 'a:floor': tapFloor, 'a:fl': () => {}, 'a:put': putDown, 'a:peek': peek, 'a:rule': rules, 'a:start': b => start(+b.dataset.tier),
  'a:stop': () => { K.shut(); G.S.over = true; end(0); }, 'a:go': async () => { K.shut(); MG.go(G.S, 0); JU.play('gong', { g: .4 }); JU.feel('gong'); G.busy = true; await banner(`${G.S.goes[0]}고!`, '한 점 더'); next(0); } });
document.addEventListener('keydown', e => { if ($('#gA').hidden || !$('#ov').hidden || !G.S || e.metaKey || e.ctrlKey) return; const n = '1234567890'.indexOf(e.key); if (n >= 0) { const b = $$('#aHand .hc')[n]; if (b) tapHand(b); } else if (e.key === ' ') { e.preventDefault(); putDown(); } });
K.A = { start, G, pad: { back: () => G.sel && !G.busy ? () => { G.sel = null; render(); hint(); } : null, on: { y: () => putDown(), x: () => peek() }, zone: el => el.closest('#aFloor') ? 'floor' : el.closest('#aHand') ? 'hand' : el.closest('.ah') ? 'top' : 'act', pick: (ls) => G.sel || G.phase === 'flip' ? ls.find(e => e.closest('#aFloor')) : ls.find(e => e.closest('#aHand')), ctx: () => 'a' + (G.sel || G.phase === 'flip' ? 'f' : 'h') } };
})();
