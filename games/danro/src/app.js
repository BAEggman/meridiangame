// 단로 — 화면 · 소리 · 떨림 · 하루 진행
(function () {
'use strict';
const D = DATA, DR = globalThis.DR, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FAST = /[?&]fast=1/.test(location.search);                 // 검사할 때는 기다리지 않는다
const wait = ms => new Promise(r => setTimeout(r, FAST ? 0 : ms));
const ix = DR.ix(D), IT = i => D.items[i], FU = f => D.fur[f];
// 조사: 한글 읽기의 받침을 본다
const pt = (k, a) => { const ch = k.charCodeAt(k.length - 1), jong = ch >= 0xAC00 && ch <= 0xD7A3 ? (ch - 0xAC00) % 28 : 0; return { '은': jong ? '은' : '는', '이': jong ? '이' : '가', '을': jong ? '을' : '를', '과': jong ? '과' : '와' }[a]; };
const hk = x => `${esc(x.h)}<i>${esc(x.k)}</i>`, nk = x => `${esc(x.h)}(${esc(x.k)})`;
const fHtml = (r, cls, tag) => `<div class="f ${cls || ''}">${r.ins.map(i => `<b>${hk(IT(i))}</b>`).join('<span class="ar">+</span>')}<span class="ar">→</span><em>${esc(FU(r.at).h)}</em><span class="ar">→</span><b>${r.out === undefined ? '?' : hk(IT(r.out))}</b>${tag ? `<span class="tag">${tag}</span>` : ''}</div>`;
const MKEY = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], OKEY = ['F', 'G', 'H', 'J'];
const FKEY = (() => { const rows = { '上': 'QWE', '中': 'ASD', '下': 'ZXC', '脈': 'V' }, n = {}; return D.fur.map(f => { n[f.zone] = (n[f.zone] || 0) + 1; return rows[f.zone][n[f.zone] - 1] || ''; }); })();

// ---------- 저장 ----------
const KEY = 'danro.v1';
let db = { v: 1, runs: 0, wins: 0, best: 0, sound: true, buzz: true, aBelow: false, seen: false };
function load(extra) { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; } Object.assign(db, extra && extra.db || {}, s || {}); JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장이 막힌 곳에서는 이번 방문 동안만 */ } }

// ---------- 소리 · 손맛 ----------
// 소리와 떨림은 손맛 틀(JU · ../kit/juice.js)이 낸다. 물건 소리(집게 · 불 · 솥 · 엽전 · 종이)는 녹음이고 가락만 합성이다.
// 사건마다 소리와 떨림을 같은 박에 놓았다(SFX 의 at 과 JU.FEEL 의 걸음이 같은 때다).
const auInit = () => JU.unlock();
const SFX = {
  pick: on => { JU.play('clack', { g: .2, f: on ? 1150 : 820 }); JU.feel('tap'); },                     // 선반에서 집는다(높게) · 내려놓는다(낮게)
  ok: () => { JU.play('fire', { g: .34 }); JU.play('pot', { g: .3, at: .36 }); JU.play('run', { notes: [5, 7, 9], at: .46, gap: .075, g: .13 }); JU.feel('forge'); },      // 지었다: 불이 화르륵 → 솥이 땡 → 밝은 가락
  bad: clot => { JU.play('fire', { g: .2, dur: .2, rate: 1.25 }); JU.play('thud', { g: .42, at: .16 }); JU.feel('fizz'); if (clot) { JU.play('kkwaeng', { g: .1, at: .4 }); JU.feel('wrong', { at: .4 }); } },   // 헛불: 푸식 → 둑. 血瘀가 되면 꽹
  coin: n => { JU.play('paper', { g: .2 }); JU.feel('page'); for (let i = 0; i < Math.max(1, Math.min(6, n)); i++) { JU.play('coin', { i, g: .2, at: .13 + i * .075 }); JU.feel('coin', { at: .13 + i * .075 }); } },   // 주문서를 내주고 엽전을 받는다(한 닢씩)
  deny: () => { JU.play('thud', { g: .34 }); JU.feel('deny'); },                                        // 퇴짜 · 장작이 없다
  nudge: () => { JU.play('rim', { g: .2 }); JU.feel('tap'); },                                          // 순서가 틀렸다(재료부터 골라)
  page: () => { JU.play('paper', { g: .24 }); JU.feel('page'); },                                       // 도감 · 주문서를 들춰 본다
  day: () => { JU.play('drum', { f: 92, g: .5 }); JU.play('bell', { g: .1, at: .16 }); JU.feel('drum', { k: .7 }); JU.feel('bell', { at: .16, k: .8 }); },   // 아침: 둥 하고 문 방울
  dusk: () => { JU.play('rim', { g: .3 }); JU.play('paper', { g: .2, at: .08 }); JU.feel('rim'); },      // 하루를 닫는다
  win: () => { JU.play('stamp', { g: .7 }); JU.play('gong', { g: .4, at: .05 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], at: .12, gap: .085 }); JU.feel('gong'); },
  lose: () => { JU.play('thud', { g: .5 }); JU.play('run', { notes: [7, 5, 3], dark: true, inst: 'pluck', gap: .14, at: .14, g: .17 }); JU.feel('lose'); }
};
// 불티: 지은 화로에서 튄다 · 헛불이면 화로가 덜컹
function spark(f, ok) {
  const el = $('furs').querySelector(`[data-f="${f}"]`); if (!el) return;
  if (!ok) { JU.shake(el, { power: 5, ms: 240 }); return; }
  const m = JU.mid(el); JU.punch(el, { s: 1.08 }); JU.burst(m.x, m.y, { n: 16, shape: 'dot', colors: ['#ffd27a', '#ff8a3c', '#d9541e'], speed: 300, life: 620, size: 3, grav: 500, spread: Math.PI * 1.1 });
}

// ---------- 상태 ----------
const G = { R: null, sel: [], busy: false, run: 0, res: '', flash: { fur: {}, mat: {}, ord: {} }, ovKeys: null, ovKind: '', sure: false, read: new Set() };
const shelf = () => D.items.map((it, i) => i).filter(i => DR.have(G.R, i) > 0);

function orderHtml(o, n, can) {
  const it = IT(o.want), named = !o.clue || o.shown || o.done;
  const body = named ? `<b>${hk(it)}</b>` : `<small>${esc(o.clue.label)}</small><span class="toks">${o.clue.toks.map(hk).join(' · ')}</span>`;
  const sub = named && o.clue ? `<small>${esc(o.clue.label)}: ${o.clue.toks.map(t => esc(t.h)).join(' · ')}</small>` : '';
  const who = !named ? `<button class="who" data-who="${o.id}">무엇인지 보기 · 장작 ${DR.RULE.peek}</button>` : '';
  return `<div class="order${o.done ? ' done' : ''}${!o.done && can ? ' can' : ''} ${G.flash.ord[o.id] || ''}"><button class="obtn" data-o="${o.id}"${o.done ? ' disabled' : ''}><span class="pay">엽전 ${o.pay}냥</span>${body}${sub}</button>${who}${o.done ? '' : `<kbd>${OKEY[n] || ''}</kbd>`}</div>`;
}
function ask() {
  const T = G.R.T;
  if (G.busy) return '';
  if (!G.sel.length) return T.fuel > 0 ? '선반에서 재료를 고르고 화로를 눌러.' : '장작이 떨어졌어. 지어 둔 산물을 내주거나 오늘을 끝내.';
  const one = G.sel.length === 1 && IT(G.sel[0]).kind === 'made';
  return `화로를 누르면 불을 때${one ? ' · 주문서를 누르면 내줘' : ''}.`;
}
function render() {
  const R = G.R, T = R && R.T; if (!T) return;
  $('hudDay').innerHTML = `<b>${T.d + 1}일째</b><span class="long"> / ${DR.RULE.days}일</span>${T.free ? ' · 도감 거저' : ''}`;
  $('hudFuel').innerHTML = `장작 ${T.fuel}<span class="pips">${Array.from({ length: T.fuel0 }, (_, i) => `<i class="${i < T.fuel ? '' : 'off'}"></i>`).join('')}</span>`;
  $('hudHearts').innerHTML = Array.from({ length: DR.RULE.hearts }, (_, i) => `<span class="${i < R.hearts ? '' : 'off'}">♥</span>`).join('');
  $('hudCoins').textContent = `엽전 ${R.coins}냥`;
  const can = G.sel.length === 1 && IT(G.sel[0]).kind === 'made';
  $('orderList').innerHTML = T.orders.map((o, n) => orderHtml(o, n, can)).join('');
  const col = {}, ready = G.sel.length > 0 && T.fuel > 0 && !G.busy, ROW = { '上': 1, '中': 2, '下': 3 };
  $('furs').innerHTML = ['上', '中', '下'].map((z, r) => `<span class="zone" style="grid-row:${r + 1};grid-column:1">${z}</span>`).join('') + D.fur.map((f, i) => {
    const cls = `fur${f.zone === '脈' ? ' vein' : ''}${ready ? ' ready' : ''} ${G.flash.fur[i] || ''}`;
    let pos = '';
    if (f.zone !== '脈') { col[f.zone] = (col[f.zone] || 1) + 1; pos = ` style="grid-row:${ROW[f.zone]};grid-column:${col[f.zone]}"`; }
    return `<button class="${cls}"${pos} data-f="${i}"><kbd>${FKEY[i]}</kbd><b>${f.zone === '脈' ? f.h.split('').map(esc).join('<br>') : esc(f.h)}</b><i>${esc(f.k)}</i></button>`;
  }).join('');
  $('mats').innerHTML = shelf().map((i, n) => {
    const it = IT(i), have = DR.have(R, i);
    return `<button class="mat ${it.kind}${G.sel.includes(i) ? ' sel' : ''} ${G.flash.mat[i] || ''}" data-m="${i}"><kbd>${MKEY[n] || ''}</kbd><b>${esc(it.h)}</b><i>${esc(it.k)}</i>${it.kind === 'made' ? `<u>${have}</u>` : it.kind === 'base' ? '<u>밑</u>' : ''}</button>`;
  }).join('');
  $('tongs').innerHTML = G.sel.length ? `넣을 재료: <b>${G.sel.map(i => esc(IT(i).h)).join(' + ')}</b>` : '아래 여덟 곳 가운데 하나에 넣어';
  const end = $('btnEnd'); end.textContent = G.sure ? '정말? 한 번 더' : '오늘 끝내기'; end.classList.toggle('sure', G.sure);
  $('msgRes').innerHTML = G.res || ''; $('msgAsk').innerHTML = ask();
  G.flash = { fur: {}, mat: {}, ord: {} };
  PD.sync();
}

// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: r/산물 = 그 산물의 조합식(재료 → 화로) · c/산물/단서 = 단서로 온 주문이 찾는 산물
const stRec = r => ['r/' + IT(r.out).h, `${r.ins.map(i => IT(i).h).join(' + ')} → ${FU(r.at).h} → ${IT(r.out).h}`];
const stClue = o => ['c/' + IT(o.want).h + '/' + o.clue.label, `${o.clue.label} ${o.clue.toks.map(t => t.h).join(' · ')} = ${IT(o.want).h}`];

// ---------- 하루 ----------
function startRun() {
  auInit(); closeOv();
  G.run++;
  const seed = FAST && window.__seed ? window.__seed : (Date.now() ^ (db.runs * 2654435761)) >>> 0;
  G.R = DR.newRun(D, seed);
  ST.begin('danro', { mode: '닷새 장사', name: '화로 여덟' });
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  if (!db.seen) { db.seen = true; save(); }
  startDay();
}
function startDay() {
  closeOv();
  const T = DR.newDay(G.R);
  G.sel = []; G.busy = false; G.sure = false; G.read = new Set();
  G.res = T.free ? '첫날이야. 오늘은 <b>도감</b>이 거저니까 마음껏 펴 보고 지어.'
    : `${T.d + 1}일째 아침. 주문서 ${T.orders.length}장 · 장작 ${T.fuel}개.${T.orders.some(o => o.clue) ? ' 이름 대신 단서로 온 주문서가 있어.' : ''} 도감은 한 쪽에 장작 ${DR.RULE.peek}개야.`;
  SFX.day(); render();
}
async function settle() {                       // 한 수 뒤: 주문을 다 냈거나 더 할 일이 없으면 하루를 닫는다
  const R = G.R, run = G.run;
  if (!(DR.allDone(R) || DR.stuck(R))) return;
  G.busy = true; $('msgAsk').innerHTML = '';
  await wait(1100);
  if (run === G.run && !R.T.ended) endDay();
}
function pickMat(i) {
  if (G.busy) return;
  const k = G.sel.indexOf(i);
  if (k >= 0) G.sel.splice(k, 1); else { if (G.sel.length >= 2) G.sel.shift(); G.sel.push(i); }
  G.res = ''; G.sure = false; SFX.pick(k < 0); render();
}
function fireAt(f) {
  const R = G.R, T = R.T; if (G.busy) return;
  G.sure = false;
  if (!G.sel.length) { G.res = '<span class="bad">먼저 선반에서 재료를 골라.</span>'; SFX.nudge(); return render(); }
  if (T.fuel <= 0) { G.res = '<span class="bad">장작이 없어.</span>'; SFX.deny(); return render(); }
  const ins = G.sel.slice(), F = FU(f); G.sel = [];
  const r = DR.fire(R, ins, f), mix = ins.map(i => esc(IT(i).h)).join(' + ');
  const said = ins.map(i => IT(i).h).join(' + ') + ' → ' + F.h, near = r.ok ? null : D.rec.find(x => x.ins.slice().sort((a, b) => a - b).join('+') === ins.slice().sort((a, b) => a - b).join('+'));
  if (r.ok) ST.ask({ right: [stRec(r.rec)], hint: G.read.has(r.out), q: said, a: IT(r.out).h });
  else ST.ask(near ? { wrong: [stRec(near)], hint: G.read.has(near.out), q: said, a: '헛불' } : { miss: true, q: said, a: '헛불' });      // 재료는 맞고 자리가 틀린 헛불만 어느 조합식을 틀렸는지 안다
  if (r.ok) {
    const it = IT(r.out); G.flash.fur[f] = 'hit'; G.flash.mat[r.out] = 'new';
    const more = it.kind === 'base' ? ' · 밑재료라 오늘은 써도 줄지 않아' : it.funcs.length ? ` · 하는 일: ${it.funcs.slice(0, 3).map(x => esc(x.h)).join(' · ')}` : '';
    G.res = `<span class="good">됐다!</span> <b>${esc(F.h)}</b>에서 ${mix} → <b>${nk(it)}</b>${more}`;
    SFX.ok();
  } else {
    G.flash.fur[f] = 'miss';
    const why = r.why === 'place' ? '재료는 맞아. 자리가 달라.' : r.why === 'pair' ? `${esc(F.h)}에서 그 재료 하나는 쓰여. 짝이 다르거나 모자라.` : `${esc(F.h)}에서는 그 재료로 아무것도 안 돼.`;
    G.res = `<span class="bad">헛불.</span> ${mix} → ${esc(F.h)}: ${why} ` + (r.clot ? '<span class="bad">氣滯가 쌓여 血瘀가 됐어. 장작 하나를 더 잃었어.</span>' : `<span class="bad">氣滯 ${T.stag}/${DR.RULE.clot}</span>`);
    SFX.bad(r.clot);
  }
  render(); spark(f, r.ok); settle();
}
function deliverTo(oid) {
  const R = G.R, T = R.T; if (G.busy) return;
  const o = T.orders.find(x => x.id === oid); if (!o || o.done) return;
  G.sure = false;
  if (G.sel.length !== 1 || IT(G.sel[0]).kind !== 'made') { G.res = '<span class="bad">내줄 산물 하나를 선반에서 먼저 골라.</span>'; SFX.nudge(); return render(); }
  const item = G.sel[0]; G.sel = [];
  const r = DR.deliver(R, item, oid);
  if (o.clue && !o.shown) ST.ask(r.ok ? { right: [stClue(o)], q: o.clue.label, a: IT(item).h } : { wrong: [stClue(o)], q: o.clue.label, a: IT(item).h });      // 단서만 보고 내준 주문
  if (r.ok) { G.res = `<span class="good">내줬다!</span> ${nk(IT(item))} · 엽전 +${r.pay}냥`; SFX.coin(r.pay); }
  else { G.flash.ord[oid] = 'miss'; G.res = `<span class="bad">퇴짜.</span> 이 주문서가 찾는 것은 ${esc(IT(item).h)}${pt(IT(item).k, '이')} 아니야.`; SFX.deny(); }
  render(); settle();
}
function reveal(oid) {
  if (G.busy) return;
  const r = DR.reveal(G.R, oid);
  if (r.cost >= 0) { const o = G.R.T.orders.find(x => x.id === oid); ST.hint('주문서 확인'); if (o && o.clue) ST.show([stClue(o)]); }
  G.res = r.cost < 0 ? '<span class="bad">장작이 없어서 볼 수 없어.</span>' : '주문서가 찾는 것을 확인했어.';
  if (r.cost < 0) SFX.deny(); else SFX.page();
  render(); settle();
}
function endDayAsk() {
  if (G.busy || !G.R || !G.R.T || G.R.T.ended) return;
  if (!G.sure && !DR.allDone(G.R)) { G.sure = true; G.res = '<span class="bad">못 낸 주문서마다 신용(♥)이 하나씩 깎여.</span> 끝내려면 한 번 더 눌러.'; SFX.nudge(); return render(); }
  endDay();
}
function endDay() {
  const R = G.R, sum = DR.endDay(R);
  G.busy = true; G.sure = false;
  if (R.over) { db.runs++; if (R.won) db.wins++; if (R.coins > db.best) db.best = R.coins; save(); ST.end(R.won ? 'clear' : 'loss', { points: R.coins }); }
  G.res = ''; render();                           // 창 뒤의 엽전 · 신용도 맞춰 둔다
  ovDay(sum);
}

// ---------- 겹쳐 뜨는 창 ----------
function openOv(html, keys, kind) { $('ovBody').innerHTML = html; $('ov').hidden = false; G.ovKeys = keys || {}; G.ovKind = kind || ''; $('ovBody').scrollTop = 0; $('scrTitle').inert = $('scrGame').inert = true; PD.sync(); }
function closeOv() { const was = G.ovKind; $('ov').hidden = true; G.ovKeys = null; G.ovKind = ''; $('scrTitle').inert = $('scrGame').inert = false; if (was === 'book' && G.R && G.R.T && !G.R.T.ended) { render(); settle(); } PD.sync(); }
function ovDay(sum) {
  const R = G.R, T = R.T, recs = [];
  T.orders.forEach(o => DR.steps(D, o.want, { base: {}, stock: {} }).forEach(r => { if (!recs.includes(r)) recs.push(r); }));
  const tag = { place: '재료는 맞고 자리가 다름', pair: '짝이 다르거나 모자람', none: '쓰이지 않는 재료' };
  const slips = T.slips.map(s => s.kind === 'fire'
    ? fHtml({ ins: s.ins, at: s.at }, 'x', tag[s.why])
    : `<div class="f x"><b>${hk(IT(s.item))}</b><span class="ar">을(를)</span><b>${hk(IT(s.want))}</b><span class="ar">주문서에 냄</span><span class="tag">퇴짜</span></div>`).join('');
  const done = T.orders.filter(o => o.done).length;
  const head = R.over ? (R.won ? `닷새를 버텼어 · <span class="em">단로를 물려받았다</span>` : `신용이 바닥났어 · <span class="em">단로의 불이 꺼졌다</span>`) : `${T.d + 1}일째 끝 · <span class="em">${sum.missed ? '못 낸 주문 ' + sum.missed + '장' : '주문을 다 냈어'}</span>`;
  const next = () => (R.over ? startRun() : startDay());
  if (R.over) (R.won ? SFX.win : SFX.lose)(); else SFX.dusk();
  openOv(`<h2>${head}</h2>
    <div class="sumrow"><div><b>${done} / ${T.orders.length}</b>낸 주문서</div><div><b>${sum.fires}</b>땐 불 (꼭 필요한 불 ${sum.min})</div><div><b>${sum.slips}</b>헛불 · 퇴짜</div><div><b>+${sum.bonus}</b>남은 장작 값</div><div><b>${R.coins}냥</b>모은 엽전${R.over && R.coins >= db.best && R.coins > 0 ? ' · 최고' : ''}</div></div>
    ${sum.missed ? `<p>못 낸 주문서 ${sum.missed}장만큼 신용이 깎였어. 남은 신용 ${'♥'.repeat(R.hearts) || '없음'}.</p>` : ''}
    ${slips ? `<h3>오늘 틀린 것</h3><div class="flist">${slips}</div>` : ''}
    <h3>오늘 주문에 든 조합식 (재료 → 화로 → 산물)</h3><div class="flist">${recs.map(r => fHtml(r)).join('')}</div>
    <div class="next">${R.over ? '<button class="pill" data-act="title">처음으로</button>' : '<span></span>'}<button class="big" data-act="next">${R.over ? '다시 닷새' : '다음 날'}<kbd>Enter</kbd></button></div>`, { Enter: next, Space: next }, 'day');
  G.next = next;
}
function infoHtml(it) {
  const row = (label, xs) => xs.length ? `<dt>${label}</dt><dd>${xs.map(x => nk(x)).join(' · ')}</dd>` : '';
  const h = row('하는 일', it.funcs) + row('다른 이름', it.alias) + row('성질', it.attrs) + row('도는 곳', it.where) + row('딸린 말', it.also);
  return h ? `<dl>${h}</dl>` : '';
}
function ovBook(note) {
  const R = G.R; if (!R || !R.T || R.T.ended) return;
  const T = R.T;
  if ($('ov').hidden || G.ovKind !== 'book') ST.hint('도감');
  const list = D.items.map((it, i) => i).filter(i => IT(i).kind !== 'raw').map(i => {
    const it = IT(i), open = DR.open(R, i), r = DR.recOf(D, i);
    if (open) G.read.add(i);                               // 오늘 도감에서 읽은 조합식: 그 산물을 지으면 통계에 도움으로 남는다
    return `<div class="entry${open ? '' : ' shut'}"><h4>${esc(it.h)}<i>${esc(it.k)}</i>${open ? '' : `<button class="mini" data-peek="${i}">펴 보기 · 장작 ${DR.RULE.peek}</button>`}</h4>${open ? fHtml(r) + infoHtml(it) : '<div class="f"><span class="ar">덮여 있어</span></div>'}</div>`;
  }).join('');
  openOv(`<h2>도감 · <span class="em">${T.free ? '오늘은 거저' : '한 쪽에 장작 ' + DR.RULE.peek + '개'}</span></h2>
    <p>${T.free ? '첫날이라 모두 펴져 있어. 재료 → 화로 → 산물 차례로 읽어.' : '펴 본 쪽은 오늘 하루 열려 있어. 남은 장작 ' + T.fuel + '개.'}${note ? ' <span style="color:var(--bad)">' + note + '</span>' : ''}</p>
    <div class="book">${list}</div>
    <div class="next"><span></span><button class="big" data-act="close">닫기<kbd>Enter</kbd></button></div>`, { Enter: closeOv, Space: closeOv, Escape: closeOv, KeyB: closeOv }, 'book');
}
function ovHow(first) {
  const go = first ? startRun : closeOv;
  openOv(`<h2>놀이법 · <span class="em">재료 → 화로 → 산물</span></h2>
    <ol><li><b>선반</b>에서 재료를 하나나 둘 고르고, 몸 안의 <b>화로</b> 여덟 곳 가운데 하나를 누르면 불을 때. 맞으면 산물이 선반에 생겨.</li>
    <li>불 한 번에 <b>장작</b> 하나가 들어. 틀리면 헛불이라 장작만 날아가고, 헛불 셋이면 氣滯가 血瘀가 되어 하나를 더 잃어.</li>
    <li>날것(父母 · 飮食物 · 天陽之氣)은 늘 있어. 날것으로 지은 <b>밑재료</b>는 그날은 써도 줄지 않아. 나머지 산물은 쓰면 없어져.</li>
    <li>산물 하나를 고르고 <b>주문서</b>를 누르면 내줘. 주문서를 다 내면 남은 장작이 엽전이 돼.</li>
    <li>못 낸 주문서마다 신용(♥)이 하나 깎여. 신용 셋으로 <b>닷새</b>를 버티면 돼.</li>
    <li><b>도감</b>에는 조합식이 있어. 첫날은 거저고, 둘째 날부터는 한 쪽에 장작 하나야. 셋째 날부터는 이름 대신 하는 일 · 다른 이름 같은 단서로 주문이 와.</li></ol>
    <div class="next"><span></span><button class="big" data-act="${first ? 'go' : 'close'}">${first ? '시작' : '알았어'}<kbd>Enter</kbd></button></div>`, { Enter: go, Space: go, Escape: closeOv }, 'how');
}
function title() {
  ST.end('quit');                                          // 닷새를 다 치르기 전에 나오면 그만둔 판으로 남는다
  G.run++; G.R = null; closeOv();
  $('scrGame').hidden = true; $('scrTitle').hidden = false;
  $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('best').textContent = db.runs ? `${db.runs}번 해서 ${db.wins}번 닷새를 버팀 · 최고 엽전 ${db.best}냥` : '기록은 이 브라우저에만 남아.';
  PD.note(); PD.sync();
}

// ---------- 입력 ----------
document.addEventListener('click', e => {
  const t = e.target;
  const peek = t.closest('[data-peek]');
  if (peek) { auInit(); const r = DR.peek(G.R, +peek.dataset.peek); if (r.cost < 0) SFX.deny(); else SFX.page(); return ovBook(r.cost < 0 ? '장작이 없어서 펴 볼 수 없어.' : ''); }
  if (G.R && $('ov').hidden) {
    const who = t.closest('[data-who]'); if (who) { auInit(); return reveal(+who.dataset.who); }
    const m = t.closest('[data-m]'); if (m) { auInit(); return pickMat(+m.dataset.m); }
    const f = t.closest('[data-f]'); if (f) { auInit(); return fireAt(+f.dataset.f); }
    const o = t.closest('[data-o]'); if (o) { auInit(); return deliverTo(+o.dataset.o); }
  }
  const b = t.closest('[data-act]'); if (!b) return;
  auInit();
  const a = b.dataset.act;
  if (a === 'start') { if (!db.seen) ovHow(true); else startRun(); }
  else if (a === 'go') startRun();
  else if (a === 'how') ovHow(false);
  else if (a === 'close') closeOv();
  else if (a === 'sound') { db.sound = !db.sound; JU.muted = !db.sound; save(); if (db.sound) { JU.unlock(); JU.play('wood'); } $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; }
  else if (a === 'buzz') { db.buzz = !db.buzz; JU.still = !db.buzz; save(); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; JU.feel('press'); }
  else if (a === 'dual') DS.go();
  else if (a === 'book') { SFX.page(); ovBook(); }
  else if (a === 'swap') { db.aBelow = !db.aBelow; save(); PD.note(); }
  else if (a === 'endday') endDayAsk();
  else if (a === 'next') G.next && G.next();
  else if (a === 'title' || a === 'quit') title();
});
let tabbed = false;
document.addEventListener('pointerdown', () => { tabbed = false; });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Tab') { tabbed = true; return; }
  if (tabbed && (e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys[e.code]; if (f) { e.preventDefault(); auInit(); f(); } return; }
  if (!G.R) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); $('scrTitle').querySelector('[data-act="start"]').click(); } return; }
  const k = e.code.replace(/^Key|^Digit|^Numpad/, '');
  let i;
  if (k === 'B') { e.preventDefault(); auInit(); SFX.page(); return ovBook(); }
  if ((i = MKEY.indexOf(k)) >= 0) { const m = shelf()[i]; if (m !== undefined) { e.preventDefault(); auInit(); pickMat(m); } return; }
  if (k && (i = FKEY.indexOf(k)) >= 0) { e.preventDefault(); auInit(); return fireAt(i); }
  if ((i = OKEY.indexOf(k)) >= 0) { const o = G.R.T.orders[i]; if (o) { e.preventDefault(); auInit(); deliverTo(o.id); } }
});

// ---------- 컨트롤러 ----------
// 방향 단추 · 스틱으로 단추 사이를 옮기고 A 로 누른다(손맛 틀의 PD). 단추는 자리로 읽는다(닌텐도 자리: 오른쪽 A · 아래 B · 위 X · 왼쪽 Y).
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없어.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 눌러.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추나 스틱으로 옮기고 <b>A</b> 고르기 · 불 때기 · 내주기 · <b>B</b> 고른 재료 내려놓기 · 창 닫기 · <b>L</b> 선반 · <b>R</b> 화로 · <b>Y</b> 주문서 · <b>X</b> 오늘 끝내기 · <b>+</b> 도감 · <b>−</b> 놀이법. 단추는 닌텐도 자리로 읽어. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A 야.`;
}
const inGame = () => !!(G.R && $('ov').hidden && !$('scrGame').hidden);
const hop = (z, first) => { if (inGame() && PD.jump(z, first)) { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); } };
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.R ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovKind : !G.R ? 't' : 'g' + (G.R.T ? G.R.T.d : 0),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] || null : ctx === 't' ? ls.find(e => e.dataset.act === 'start') || null : ls.find(e => e.dataset.m !== undefined) || null,
  key: el => { const d = el.dataset; return d.m !== undefined ? 'm' + d.m : d.f !== undefined ? 'f' + d.f : d.o !== undefined ? 'o' + d.o : d.who !== undefined ? 'w' + d.who : d.peek !== undefined ? 'p' + d.peek : d.act ? 'a' + d.act : ''; },
  zone: el => el.closest('#hud') || el.closest('#orders') ? 'top' : el.closest('#body') ? 'fur' : el.closest('#shelf') ? 'mat' : '',      // 위쪽 줄(상태 줄 · 주문서)은 한 구역: 주문서가 하나만 남아도 방향 단추로 닿는다
  wrap: el => el.dataset.m !== undefined || el.dataset.f !== undefined,
  scroll: () => !$('ov').hidden ? $('ovBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => JU.unlock(),
  on: {
    back: () => { if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys.Escape; if (f) f(); } else if (inGame() && G.sel.length && !G.busy) { G.sel = []; G.res = ''; SFX.pick(false); render(); } },
    x: () => { if (inGame()) endDayAsk(); },
    y: () => { const el = PD.cur(); if (el && el.dataset.o !== undefined) return; PD.last.top = ''; hop('top', ls => ls.find(e => e.dataset.o !== undefined)); },
    l: () => hop('mat'), r: () => hop('fur'),
    plus: () => { if (!$('ov').hidden) { if (G.ovKind === 'book') closeOv(); } else if (inGame()) { SFX.page(); ovBook(); } },
    minus: () => { if (!$('ov').hidden) { if (G.ovKind === 'how') { const f = G.ovKeys && G.ovKeys.Escape; if (f) f(); } } else ovHow(false); }
  }
});

// ---------- 시작 ----------
function boot(d) { load(d); DS.init({ audio: () => JU.A && JU.A.ctx }); title(); }
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
window.__dr = { G, DR, D, db: () => db, SFX };              // 검사용 창구
})();
