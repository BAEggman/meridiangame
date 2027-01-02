/* 글도깨비의 밤 — 화면. 그림(#bScene) 아래에 채울 문장(#bAsk)이 늘 보이고, 오른쪽(#bSide)에 방금 누른 것과 펼친 책이 나란히 놓인다. */
'use strict';
(() => {
const G = { on: false }, C = GC, by = id => K.by[id], who = id => DATA.who[id], nm = id => rb(who(id).han, who(id).ko);
const LIVE = ['gyu', 'ubak', 'nan', 'jo'], ALL = ['gyu', 'ubak', 'bed', 'nan', 'jo'], BK = Object.keys(C.books);
const bold = t => HN.annot(t).replace(/\*([^*]+)\*/g, '<mark>$1</mark>'), W = ms => JU.wait(ms), S = JU.SFX;
Object.assign(S, {
  snore: (A, t, o) => { JU.nz(A, t, { type: 'lowpass', f: 190, f2: 460, dur: .8, g: o.g || .1, q: 2.2, a: .3 }); JU.nz(A, t + 1.05, { type: 'lowpass', f: 520, f2: 170, dur: .7, g: (o.g || .1) * .7, q: 1.6, a: .12 }); },
  cricket: (A, t, o) => { for (let i = 0; i < 4; i++) JU.osc(A, t + i * .055, { f: 4300 + (i % 2) * 90, dur: .03, g: o.g || .018, a: .006 }); },
  slurp: (A, t) => { [0, .34, .62].forEach((d, i) => { JU.nz(A, t + d, { f: 520 + i * 60, f2: 1500, dur: .17, g: .34, q: 3.2, a: .05 }); S.pop(A, t + d + .16, { f: 300 + i * 40, g: .2 }); }); },
  drift: (A, t) => { JU.osc(A, t, { f: 330, f2: 520, glide: 1.1, dur: 1.4, g: .1, a: .2, vib: 6, vibAmt: .03 }); JU.osc(A, t + .1, { f: 495, f2: 780, glide: 1.1, dur: 1.2, g: .05, a: .2 }); },
  sneak: (A, t) => { for (let i = 0; i < 5; i++) S.wood(A, t + i * .15, { f: 300 + (i % 2) * 50, g: .13 }); },
});
const save = () => { K.db.g = G.phase === 'end' ? { won: (K.db.g && K.db.g.won || 0) } : { won: K.db.g && K.db.g.won || 0, step: G.step, phase: G.phase === 'q' || G.phase === 'ok' ? 'q' : G.phase, named: G.named, miss: G.miss, tips: G.tips }; K.save(); };
const awake = () => G.phase === 'end' || (G.step === 2 && G.phase !== 'bell0');
const q = () => C.q[G.step];

function start(fresh) {
  const cur = !fresh && K.db.g && K.db.g.phase ? K.db.g : null; G.run = (G.run || 0) + 1;
  Object.assign(G, { on: true, step: cur ? cur.step : 0, phase: cur ? cur.phase : 'intro', named: cur ? Object.assign({}, cur.named) : {}, miss: cur ? cur.miss : 0, tips: cur ? cur.tips : 0, cap: 0, sel: null, book: null, act: 0, fill: [], seen: {}, read: {}, tip: 0, msg: null, last: '', said: [], busy: false, dq: null, got: 0 });
  if (G.phase === 'bell') G.phase = 'q'; if (G.phase === 'q' && G.step === 2) G.said = LIVE.slice();
  K.shut(); shell(); show('gB'); PD.ctx = null; mode(); draw(); lampTo(500, 300, true); ambient();
  if (G.phase === 'intro') intro(0); else if (G.phase === 'night') night(0); else if (G.phase === 'dark') dark();
}
// ---------- 틀 ----------
function shell() {
  $('#gB').innerHTML = `<div class="bw"><header class="bar bh"><button class="mini" data-act="home" data-k="home">←<span class="w9"> 셋 고르기</span></button><b>글도깨비의 밤</b><span class="tn">${C.no} 「${C.title}」</span><span class="sp"></span><button class="mini" data-act="b:again" data-k="again">처음부터</button><button class="mini snd" data-act="sound" data-k="sound">${K.db.sound ? '소리 켬' : '소리 끔'}</button></header>
  <div id="bScene">${BA.room()}<div class="blb lbL">${rb('左腎', '좌신')}</div><div class="blb lbR">${rb('右腎', '우신')}</div><div class="blb lbS">${rb('心包絡', '심포락')}</div>${ALL.map(k => `<button class="spr s-${k}" data-act="b:see" data-id="${k}" data-k="s-${k}" style="${BA.pos(k)}" aria-label="${C.see[k].look}"><span class="bod"></span><span class="zz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span><span class="nt" hidden></span></button>`).join('')}<div class="pot" hidden>${BA.potSvg()}</div><div class="bub" hidden></div><div class="tint"></div><div class="lamp"><i></i></div><div class="qs"><b>${C.ask}</b><span>${bold(C.rule)}</span></div></div>
  <div id="bAsk"></div><div id="bSide"><section id="bSee"></section><section id="bBook"></section></div></div>`;
  const sc = $('#bScene'); sc.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || !['q', 'ok'].includes(G.phase)) return; const r = sc.getBoundingClientRect(); lampTo((e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 550); }); bodies();
}
const spr = k => $(`#bScene .s-${k}`);
function bodies() { ALL.forEach(k => { spr(k).querySelector('.bod').innerHTML = k === 'bed' ? BA.bed() : BA.body(k, awake() && k !== 'bed'); }); tags(); }
function tags() { LIVE.forEach(k => { const e = spr(k).querySelector('.nt'); e.innerHTML = G.named[k] ? nm(k) : ''; e.hidden = !G.named[k]; }); }
// 때: q 새벽(등잔) · day 아침 · night 그날 밤 · dark 불 끔
function mode() { const m = G.phase === 'night' ? 'night' : G.phase === 'dark' ? 'dark' : awake() ? 'day' : 'dim'; $('#gB').dataset.m = m; $('#gB').dataset.p = G.phase; $('#gB').classList.toggle('up', awake() && G.phase !== 'night' && G.phase !== 'dark'); }
// ---------- 등잔 불빛: 손이 가는 곳을 따라간다 ----------
const L = { x: 500, y: 300, tx: 500, ty: 300, raf: 0 };
function lampTo(x, y, now) { L.tx = x; L.ty = y; if (now || JU.fast || JU.calm) { L.x = x; L.y = y; return lampSet(); } if (!L.raf) L.raf = requestAnimationFrame(lampRun); }
function lampSet() { const e = $('#bScene .lamp'); if (e) e.style.transform = `translate(${(L.x / 10 - 50).toFixed(2)}%,${(L.y / 5.5 - 50).toFixed(2)}%)`; }
function lampRun() { L.raf = 0; L.x += (L.tx - L.x) * .16; L.y += (L.ty - L.y) * .16; lampSet(); if (Math.abs(L.tx - L.x) + Math.abs(L.ty - L.y) > .6) L.raf = requestAnimationFrame(lampRun); }
const midOf = k => { if (k === 'heart') return [500, 160]; const [x, y, w] = BA.AT[k], h = k === 'bed' ? 110 : k === 'ubak' ? 190 : 130; return [x + (k === 'gyu' ? 40 : 0), y - h * .55 + w * 0]; };
const lampOn = (k, now) => { const m = midOf(k); lampTo(m[0], m[1], now); };
// ---------- 밤의 소리: 코 고는 소리와 귀뚜라미 ----------
function ambient() { clearInterval(G.amb); if (JU.fast) return; let i = 0; G.amb = setInterval(() => { if (K.now !== 'gB' || document.hidden || awake() || ['night', 'dark', 'end'].includes(G.phase)) return; i++; if (i % 2) JU.play('snore', { g: .05 }); JU.play('cricket', { at: .9 }); if (i % 3 === 0) JU.play('cricket', { at: 1.5 }); }, 3100); }

// ---------- 그리기 ----------
function draw() { side(); ask(); marks(); PD.sync(); }
function marks() {
  const t = todo().at || []; ALL.forEach(k => { const e = spr(k); e.classList.toggle('sel', G.sel === k); e.classList.toggle('beat', t.includes('s-' + k)); });
  $('#bScene').classList.toggle('cap', !!G.lines);
}
// 지금 할 일: 언제나 한 줄. at 은 두근거리게 할 것
function todo() {
  if (G.msg) return G.msg; const s = G.step;
  if (G.phase === 'ok') return { t: q().ok, ok: true };
  if (s === 0) {
    if (!G.seen.jo) return { t: '두 항아리 사이에 *쪼그려 자는 도깨비*를 눌러 보세요.', at: ['s-jo'] };
    if (!G.book) return { t: '이 도깨비는 「*사이*」에서 잡니다. 아래 책을 펴서, 命門이 「*사이*」에 있다고 적은 책을 찾으세요.', at: BK.map(b => 'bk-' + b) };
    if (G.book !== 'jo') return { t: `이 책은 命門이 「*${C.books[G.book].word}*」라고 했습니다. 다른 책을 펴 보세요.`.replace('신*」라고', '신*」이라고').replace('락*」라고', '락*」이라고'), at: BK.filter(b => !G.read[b]).map(b => 'bk-' + b) };
    return { t: '「*사이*」라고 적혀 있습니다. 같은 책을 *한 번 더* 눌러 빈칸에 넣으세요.', at: ['bk-jo'] };
  }
  if (s === 1) { const un = q().slot.filter((x, i) => !G.fill[i] && !G.seen[x.of]); return { t: '이번에는 둘입니다. 도깨비가 *자는 자리*를 보고, 그 자리를 命門이라 적은 책을 넣으세요.', at: un.map(x => 's-' + x.of) }; }
  return { t: '한 도깨비만 *제자리가 아닌 데서* 잤습니다. 넷의 말과 책을 견주어 문장을 채우세요.', at: [] };
}
function senHtml() {
  const s = q(); let out = '';
  s.text.split(/(\{\w+\}|\[\d\]\S*)/).forEach(p => {
    let m; if ((m = p.match(/^\{(\w+)\}$/))) out += `<span class="bfc">${BA.port(m[1], awake())}</span>`;
    else if ((m = p.match(/^\[(\d)\](\S*)$/))) { const i = +m[1], v = G.fill[i], done = G.phase === 'ok' || (v && s.slot[i].of); out += `<span class="nb"><button class="slot${v ? ' on' : ''}${done ? ' done' : ''}${!v && i === G.act && G.phase === 'q' ? ' now' : ''}" data-act="b:slot" data-i="${i}" data-k="slot${i}"${done ? ' disabled' : ''}>${v ? (s.slot[i].name ? nm(v) : esc(C.place[v])) : '<b>?</b>'}</button>${esc(m[2])}</span>`; }
    else out += HN.annot(p);
  });
  return out;
}
const PLK = Object.keys(C.place);
function ask() {
  const el = $('#bAsk');
  if (G.lines) { const c = G.lines[G.cap]; el.className = 'cap'; el.innerHTML = `<p class="big2">${bold(c.t)}</p>${c.orig || ''}<div class="capf"><span class="dots">${G.lines.map((x, i) => `<i class="${i <= G.cap ? 'on' : ''}"></i>`).join('')}</span><button class="btn big" data-act="b:cap" data-k="next">${G.cap < G.lines.length - 1 ? '다음' : G.lines.last || '다음'}</button></div>`; return; }
  if (G.phase === 'dark') return darkAsk(el);
  const t = todo(), s = q(), ok = G.phase === 'ok'; el.className = 's' + G.step + (ok ? ' ok' : '');
  el.innerHTML = `<div class="todo${t.ok ? ' yes' : t.no ? ' no' : ''}"><b>${t.ok ? '맞음' : t.no ? '다시' : G.phase === 'bell' ? '아침' : '할 일'}</b><span>${bold(t.t)}</span>${ok ? `<button class="btn big" data-act="b:next" data-k="next">${G.step < 2 ? '다음 문장' : '그날 밤 보기'}</button>` : s.hint && G.phase === 'q' ? `<button class="mini lt" data-act="b:hint" data-k="hint">귀띔</button>` : ''}</div>
  <div class="sen"><span class="sno">${G.step + 1}<small>/3</small></span><p>${senHtml()}</p></div>
  <div class="bks">${BK.map(bookBtn).join('')}</div>${s.slot.some(x => x.place) ? `<div class="pls">${PLK.map(p => `<button class="bpl${G.fill.includes(p) ? ' used' : ''}" data-act="b:place" data-p="${p}" data-k="pl-${p}"${ok ? ' disabled' : ''}>${C.place[p]}</button>`).join('')}</div>` : ''}`;
  $$('#bAsk .slot').forEach(e => { const i = +e.dataset.i; if (G.pop === i) { G.pop = null; JU.slam(e, { from: 1.7, rot: .001, rot0: -8, ms: 260 }); } });
}
function bookBtn(b) {
  const B = C.books[b], c = by(B.ids[0]), open = G.book === b, done = G.named[b], t = todo().at || [], d = G.phase === 'dark', can = G.phase === 'q' && !(q().slot[0].of && done);
  return `<button class="bbk${open && !d ? ' open' : ''}${done && !d ? ' done' : ''}${t.includes('bk-' + b) ? ' beat' : ''}" data-act="b:book" data-id="${b}" data-k="bk-${b}" style="--c:${B.col}"><span class="bkn">${nm(b)}</span><span class="bkt">${b === 'nan' ? '지은이 모름' : rb(c.book, c.bko)}</span><em>${d ? '이 이름' : open && can ? '빈칸에 넣기' : open ? '펼쳐 둠' : G.read[b] ? '다시 펴기' : '펴 보기'}</em></button>`;
}
// 오른쪽: 그림에서 본 것 · 펼친 책. 휴대폰에서는 마지막에 누른 것 하나만 보인다
function side() {
  const se = $('#bSee'), bo = $('#bBook'), sd = $('#bSide'); sd.className = (G.last === 'book' ? 'lb2' : 'ls2') + (G.step === 2 ? ' s2s' : '');
  if (G.step === 2 && G.said.length) {
    se.innerHTML = `<h3>넷의 말</h3><div class="says">${G.said.concat(G.said.length === 4 ? ['bed'] : []).map(k => `<button class="say${G.sel === k ? ' on' : ''}" data-act="b:see" data-id="${k}" data-k="v-${k}"><span class="bfc">${k === 'bed' ? BA.bed() : BA.port(k, true)}</span><span>${G.named[k] ? `<b>${nm(k)}</b>` : `<b class="un">${k === 'bed' ? '빈 잠자리' : '이름 모름'}</b>`}<q class="${k === 'bed' ? 'nq' : ''}">${bold(C.see[k].say)}</q></span></button>`).join('')}</div>`;
  } else if (!G.sel) se.innerHTML = `<h3>그림에서 본 것</h3><p class="mt">그림 속 도깨비를 누르면 어디서 자는지 여기에 나옵니다.</p><p class="rule">${bold(C.rule)}</p>`;
  else { const k = G.sel, x = C.see[k]; se.innerHTML = `<h3>그림에서 본 것</h3><div class="seen"><span class="pic${k === 'bed' ? ' wide' : ''}">${k === 'bed' ? BA.bed() : BA.port(k, awake())}</span><div>${k === 'bed' ? '<b class="un">빈 잠자리</b>' : G.named[k] ? `<b class="nmd">${nm(k)}의 도깨비</b>` : '<b class="un">이름 모름</b>'}<p class="bst">${bold(x.see)}</p>${x.zz ? `<q>${bold(x.zz)}</q>` : ''}</div></div>`; }
  if (!G.book) bo.innerHTML = '<h3>펼친 책</h3><p class="mt">아래의 책을 누르면 命門이 어디라고 적혀 있는지 나옵니다.</p>'.replace('命門', rb('命門', '명문'));
  else { const b = G.book, B = C.books[b], c = by(B.ids[0]), done = G.named[b]; bo.innerHTML = `<h3>펼친 책</h3><div class="pgh" style="--c:${B.col}"><b>${nm(b)}</b><span>${rb(c.book, c.bko)}</span>${done ? '<em class="okm">맞음</em>' : ''}</div>${B.ids.map((id, i) => page(id, B.mark, i ? by(id) : null)).join('')}${done ? `<div class="bmn"><span class="ob">${icon(c.ic)}</span><span><i>외우는 말</i>${K.say(c)}</span></div>` : ''}`; }
}
function page(id, mark, more) { const c = by(id); let m = c.line.mean.replace('(내경이 말한) ', '').replace('(두 신 가운데) ', ''); mark.forEach(w => { m = m.replace(w, `*${w}*`); }); return `<div class="bpg" style="--c:${K.CAMP[c.camp].col}">${more ? `<small class="mr">${rb(c.book, c.bko)}</small>` : ''}<div class="or">${K.orig(c)}</div><p>${bold(m)}</p></div>`; }

// ---------- 누르기 ----------
function see(b) {
  if (G.busy || !['q', 'ok'].includes(G.phase)) return; const k = b.dataset.id; G.sel = k; G.seen[k] = true; G.last = 'see'; if (G.msg && G.msg.no) G.msg = null;
  JU.play('wood', { g: .24, f: 620 }); JU.feel('tap'); JU.punch(spr(k).querySelector('.bod'), { s: 1.06, ms: 220 }); lampOn(k); if (awake() && k !== 'bed') bubble(k); draw();
}
function book(b) {
  const id = b.dataset.id; if (G.busy) return; if (G.phase === 'dark') return darkPick(id); if (!['q', 'ok'].includes(G.phase)) return;
  const now = performance.now(), can = G.phase === 'q' && !(q().slot[0].of && G.named[id]);
  if (G.book === id && can) { if (!JU.fast && now - G.openAt < 380) return; return put('name', id); }      // 두 번 톡톡 누른 것은 넣기로 치지 않는다
  G.book = id; G.read[id] = true; G.openAt = now; G.last = 'book'; G.msg = null; JU.play('paper', { g: .34 }); JU.play('brush', { g: .12, at: .05 }); JU.feel('brush'); draw(); JU.enter($('#bBook'), { x: 0, y: 10, ms: 200 });
}
function place(b) { if (G.phase === 'q' && !G.busy) put('place', b.dataset.p); }
// 빈칸을 누르면 거기를 고른다. 이미 고른 빈칸이면 펼쳐 둔 책을 넣는다
function slot(b) { const i = +b.dataset.i, s = q().slot[i]; if (G.phase !== 'q' || G.busy) return; if (G.fill[i]) G.fill[i] = null; else if (i === G.act && s.name && G.book && !(s.of && G.named[G.book])) return put('name', G.book); G.act = i; JU.play('paper', { g: .14 }); draw(); }
function put(kind, v) {
  const s = q(); let i = s.slot[G.act] && s.slot[G.act][kind] && !G.fill[G.act] ? G.act : s.slot.findIndex((x, j) => x[kind] && !G.fill[j]);
  if (i < 0) i = s.slot[G.act] && s.slot[G.act][kind] ? G.act : s.slot.findIndex(x => x[kind]);
  if (s.slot[i].of) return s.slot[i].name === v ? hit(i, v) : miss(i, v);
  G.fill[i] = v; G.pop = i; G.msg = null; const nx = s.slot.findIndex((x, j) => !G.fill[j]); G.act = nx < 0 ? i : nx; JU.play('brush', { g: .4 }); JU.feel('press'); draw(); if (nx < 0) judge();
}
// 맞음: 도깨비에게 이름표가 붙는다
function hit(i, v) {
  const s = q(), g = s.slot[i].of; G.fill[i] = v; G.pop = i; G.named[g] = true; G.msg = null; const nx = s.slot.findIndex((x, j) => !G.fill[j]); G.act = nx; K.rec('mm-' + g, true, true);
  if (nx < 0) G.phase = 'ok'; save(); mode(); tags(); draw(); stampOn(g); if (nx < 0) JU.play('run', { notes: [5, 7, 9, 12], gap: .09, at: .22, g: .16 });
}
function stampOn(g) {
  const e = spr(g).querySelector('.nt'), m = JU.mid(e); JU.play('stamp', { g: .8 }); JU.feel('stamp', { on: e }); JU.slam(e, { from: 2.4, ms: 300 }); JU.ring(m.x, m.y, { color: '#ffd36a', r: 110 }); JU.burst(m.x, m.y, { n: 18, colors: ['#ffd36a', '#c8372d', '#fff3cf'], speed: 300, life: 620, size: 4 }); lampOn(g === 'nan' && G.phase === 'dark' ? 'bed' : g);
}
const iran = w => /[신락]$/.test(w) ? '이라고' : '라고';
function miss(i, v) {
  const g = q().slot[i].of, w = C.books[v].word; G.miss++; G.msg = { no: true, t: `${who(v).han}의 책에는 命門이 「*${w}*」${iran(w)} 적혀 있습니다. 이 도깨비는 「*${C.see[g].spot}*」에서 잡니다.`, at: ['s-' + g] };
  JU.play('thud', { g: .45 }); JU.feel('deny'); save(); draw(); const e = $(`#bAsk [data-i="${i}"]`); JU.shake(e, { power: 7 });
}
function judge() {
  const s = q(), bad = s.slot.map((x, i) => (x.name || x.place) === G.fill[i] ? -1 : i).filter(i => i >= 0);
  if (!bad.length) { G.phase = 'ok'; G.named.nan = true; G.sel = 'nan'; K.rec('mm-nan', true, true); save(); mode(); tags(); draw(); stampOn('nan'); bubble('nan', C.caught); JU.play('gong', { g: .3, at: .1 }); JU.play('run', { notes: [5, 7, 9, 12, 14], gap: .09, at: .3, g: .16 }); return; }
  G.miss++; const n = G.fill[0], right = n === 'nan', t = !right ? `${who(n).han}의 도깨비는 제 책에 적힌 자리에서 잤습니다. 책과 *자리가 어긋난* 도깨비를 찾아보세요.` : G.fill[1] === 'L' && G.fill[2] === 'R' ? '거꾸로입니다. 難經을 펴서 어느 쪽이 命門인지 다시 보세요.' : bad.includes(1) ? '제자리가 아닙니다. 難經을 펴서 命門이 *어느 쪽*인지 보세요.' : '그 도깨비가 *기대어 있던 데*를 그림에서 다시 보세요.';
  bad.forEach(i => { G.fill[i] = null; }); G.act = bad[0]; G.msg = { no: true, t, at: right ? [] : ['s-nan'] }; JU.play('thud', { g: .45 }); JU.feel('deny'); save(); draw(); bad.forEach(i => JU.shake($(`#bAsk [data-i="${i}"]`), { power: 7 }));
}
function hint() {
  const s = q(); if (!s.hint || G.phase !== 'q') return; const i = s.slot.findIndex((x, j) => !G.fill[j]), x = s.slot[i], h = s.hint[Math.min(G.tip, 2)]; G.tip++; G.tips++; JU.play('bell'); JU.feel('tap');
  const g = x.of || 'nan', at = h.at === 'of' ? ['s-' + g] : h.at === 'book' ? ['bk-' + g] : h.at === 'bed' ? ['s-bed'] : [];
  if (h.at === 'put') { G.tip = 0; if (x.of) hit(i, x.name); else { s.slot.forEach((y, j) => { G.fill[j] = y.name || y.place; }); judge(); } return; }
  G.msg = { t: h.t, at }; draw(); if (at[0] && at[0].startsWith('s-')) lampOn(at[0].slice(2));
}
function next() {
  if (G.phase !== 'ok' || G.busy) return; JU.play('wood'); JU.feel('press');
  if (G.step === 2) { G.phase = 'night'; save(); return night(0); }
  G.step++; Object.assign(G, { phase: 'q', fill: [], act: 0, tip: 0, msg: null, sel: null, book: null, last: '', read: {} }); if (G.step === 2) return bell(); save(); draw(); JU.enter($('#bAsk .sen'), { y: 14, ms: 260 });
}
// ---------- 이어지는 장면(처음 이야기 · 그날 밤): 문장 자리에 큰 글, 「다음」으로 넘긴다 ----------
function lines(ls, last, each, end) { G.lines = ls; ls.last = last; G.cap = 0; G.each = each; G.fin = end; line(); }
function line() { const c = G.lines[G.cap]; if (G.each) G.each(c, G.cap); draw(); JU.enter($('#bAsk .big2'), { y: 10, ms: 260 }); }
function cap() { if (!G.lines) return; JU.play('paper', { g: .22 }); JU.feel('press'); if (G.cap < G.lines.length - 1) { G.cap++; line(); return; } const f = G.fin; G.lines = null; f(); }
function intro() { lines(C.intro, '시작', c => { lampOn(c.at); if (c.at === 'bed') JU.play('drum', { g: .22, f: 82 }); }, () => { G.phase = 'q'; mode(); save(); draw(); }); }
// 종: 넷이 깨어 차례로 말한다
async function bell() {
  const run = G.run; G.phase = 'bell'; G.busy = true; G.said = []; G.msg = { t: C.bell }; mode(); bodies(); draw(); lampTo(500, 260); JU.play('gong', { g: .45 }); JU.feel('gong'); JU.flash('#fff3cf', { a: .3, ms: 420 }); LIVE.forEach((k, i) => JU.squash(spr(k).querySelector('.bod'), { k: .16, ms: 380 + i * 60 }));
  await W(1100); for (const k of ['ubak', 'jo', 'gyu', 'nan']) { if (G.run !== run) return; G.said.push(k); side(); bubble(k, true); JU.play('pluck', { f: JU.note(3 + G.said.length), g: .16 }); JU.enter($('#bSee .say:last-child'), { x: 16, y: 0 }); await W(1500); }
  if (G.run !== run) return; bubble(null); G.phase = 'q'; G.busy = false; G.msg = null; save(); mode(); draw(); JU.enter($('#bAsk .sen'), { y: 14, ms: 260 });
}
// 말풍선: 도깨비 곁에 한마디
const BUB = { gyu: [31, 4, 'r'], ubak: [66, 40, 'l'], jo: [51, 4, 'd'], nan: [1.5, 35, 'b'] };
function bubble(k, t0) { const e = $('#bScene .bub'); if (!k || k === 'bed') { e.hidden = true; return; } const [x, y, t] = BUB[k]; e.hidden = false; e.className = 'bub q' + t; e.style.cssText = t === 'r' ? `right:${100 - x}%;top:${y}%` : t === 'b' ? `left:${x}%;bottom:${y}%;max-width:23%` : t === 'd' ? `left:${x}%;bottom:${y}%` : `left:${x}%;top:${y}%`; e.innerHTML = bold(typeof t0 === 'string' ? t0 : C.see[k].say); JU.enter(e, { y: 8, s: .8, ms: 180 }); clearTimeout(G.bt); G.bt = setTimeout(() => { e.hidden = true; }, 4200); }

// ---------- 그날 밤 ----------
const setAt = (k, at) => { spr(k).style.cssText = BA.pos(k === 'nan' ? 'nan' : k, at); };
function night() {
  G.phase = 'night'; mode(); bubble(null); G.sel = null; G.book = null; G.last = ''; const nan = spr('nan'), bod = nan.querySelector('.bod'), bed = spr('bed').querySelector('.bod'), pot = $('#bScene .pot'), low = [856, 520, 158];
  LIVE.forEach(k => { if (k !== 'nan') spr(k).querySelector('.bod').innerHTML = BA.body(k, false); }); G.nite = true;
  const ORIG = `<div class="or" style="--c:${K.CAMP.mm.col}">${K.orig(by('mm-nan'))}</div>`, NAME = `<div class="or" style="--c:${K.CAMP.sb.col}">${K.orig(by('sb-nan'))}</div>`, ls = C.night.map(x => Object.assign({}, x, x.do === 'orig' ? { orig: ORIG } : x.do === 'say' ? { orig: NAME } : {}));
  lines(ls, '등잔을 끈다', c => {
    const d = c.do;
    if (d === 'bed') { nan.classList.remove('bare'); nan.style.transition = 'none'; setAt('nan', low); bod.innerHTML = BA.body('nan', false); bed.innerHTML = BA.bed({ dry: true, jar: false }); pot.hidden = false; pot.style.cssText = BA.pos('pot', [619, 512, 38]); lampOn('bed'); JU.play('drum', { g: .2, f: 74 }); JU.play('cricket', { at: .4 }); }
    if (d === 'bare') { nan.classList.add('bare'); bod.innerHTML = BA.body('nan', true, { bare: true }); JU.play('drift'); JU.feel('swish'); }
    if (d === 'float') { pot.style.transition = 'left 1.5s cubic-bezier(.45,0,.4,1), top .75s ease-out'; pot.classList.add('fly'); requestAnimationFrame(() => { pot.style.left = '79%'; pot.style.top = '66%'; }); lampTo(720, 430); JU.play('drift'); JU.feel('swish'); }
    if (d === 'spill') { pot.hidden = true; pot.classList.remove('fly'); bed.innerHTML = BA.bed(); JU.squash(bed, { k: .1 }); lampOn('bed'); JU.play('slurp'); JU.play('thud', { g: .3, at: .9 }); JU.feel('deny'); spr('jo').querySelector('.bod').innerHTML = BA.body('jo', true); }
    if (d === 'left') { nan.classList.remove('bare'); bod.innerHTML = BA.body('nan', true, { honey: true }); requestAnimationFrame(() => { nan.style.transition = 'left 1.3s cubic-bezier(.4,0,.3,1), top 1.3s'; setAt2(nan, BA.AT.nan); }); lampOn('nan'); JU.play('sneak'); JU.feel('tap'); }
    if (d === 'orig') { $('#bScene').classList.add('glow'); $('#bScene .lbR').innerHTML = rb('命門', '명문'); lampTo(500, 380); JU.play('gong', { g: .25 }); JU.feel('stamp'); JU.slam($('#bScene .lbR'), { from: 2, rot: .001, rot0: -8, ms: 300 }); }
    if (d === 'say') { lampOn('nan'); JU.play('pluck', { f: JU.note(4), g: .2 }); JU.play('pluck', { f: JU.note(2), g: .2, at: .16 }); }
  }, () => { G.phase = 'dark'; save(); dark(); });
}
function setAt2(el, at) { const m = BA.pos('nan', at).split(';').map(x => x.split(':')); m.forEach(([k, v]) => { el.style[k] = v; }); }

// ---------- 등잔을 끄고 떠올리기 ----------
function dark() {
  G.phase = 'dark'; G.nite = false; $('#bScene').classList.remove('glow'); $('#bScene .lbR').innerHTML = rb('右腎', '우신'); $('#bScene .pot').hidden = true; const nan = spr('nan'); nan.classList.remove('bare'); nan.style.transition = 'none'; setAt('nan', [856, 520, 158]);
  spr('bed').querySelector('.bod').innerHTML = BA.bed({ dry: true, jar: false }); LIVE.forEach(k => { spr(k).querySelector('.bod').innerHTML = BA.body(k, true); }); mode();
  const r = K.rng(window.__seed || Math.floor(Math.random() * 1e9)); G.dq = K.shuffle(LIVE.slice(), r); G.dn = {}; G.got = 0; G.dmsg = null; JU.play('whoosh'); JU.feel('swish'); darkNext();
}
function darkNext() { G.cur = G.dq[0]; LIVE.forEach(k => { spr(k).classList.toggle('off', !G.dn[k]); }); if (G.cur) { lampTo(...(G.cur === 'nan' ? midOf('bed') : midOf(G.cur))); } draw(); }
function darkAsk(el) {
  el.className = 'dk'; const k = G.cur, n = Object.keys(G.dn).length; if (!k) return;
  el.innerHTML = `<div class="todo${G.dmsg ? (G.dmsg.no ? ' no' : ' yes') : ''}"><b>${G.dmsg ? (G.dmsg.no ? '다시' : '맞음') : `${n + 1} / 4`}</b><span>${bold(G.dmsg ? G.dmsg.t : C.dark.t)}</span></div><div class="sen"><p>「${bold(C.dark.q[k])}」 <button class="slot now" data-act="b:none" data-k="slot0" disabled><b>?</b></button></p></div><div class="bks">${BK.map(bookBtn).join('')}</div>`;
}
async function darkPick(id) {
  if (G.busy || !G.cur) return; const k = G.cur, right = id === k, run = G.run, first = !(G.dbad || {})[k];
  if (!right) { G.dbad = Object.assign({}, G.dbad, { [k]: 1 }); G.miss++; K.rec('mm-' + k, false); G.dmsg = { no: true, t: `그 이름은 命門이 「*${C.books[id].word}*」${iran(C.books[id].word)} 한 쪽입니다. 다시 골라 보세요.` }; JU.play('thud', { g: .45 }); JU.feel('deny'); draw(); JU.shake($(`#bAsk [data-id="${id}"]`), { power: 6 }); return; }
  G.busy = true; if (first) { G.got++; K.rec('mm-' + k, true, false); } G.dn[k] = true; G.dq.shift(); G.named[k] = true; tags(); spr(k).classList.remove('off'); const sl = $('#bAsk .slot'); sl.innerHTML = nm(k); sl.className = 'slot on done'; $('#bAsk .todo').className = 'todo yes'; $('#bAsk .todo').innerHTML = `<b>맞음</b><span>${esc(C.see[k].look)}, ${HN.annot(who(k).han)}의 도깨비입니다.</span>`; stampOn(k); JU.slam(sl, { from: 1.7, rot: .001, rot0: -8, ms: 260 }); JU.play('chime', { at: .16, f: JU.note(6 + Object.keys(G.dn).length * 2) });
  await W(1700); if (G.run !== run) return; G.busy = false; G.dmsg = null; if (G.dq.length) darkNext(); else finish();
}
function finish() {
  G.phase = 'end'; G.cur = null; G.dq = null; K.db.g = { won: (K.db.g && K.db.g.won || 0) + 1 }; K.save(); mode(); lampTo(500, 280); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], gap: .1 }); JU.play('gong', { g: .3 }); JU.feel('win');
  $('#bAsk').className = 'cap'; $('#bAsk').innerHTML = `<p class="big2">${esc(C.end)}</p><div class="capf"><button class="btn big" data-act="b:sum" data-k="next">밝힌 것 보기</button></div>`; PD.sync(); JU.fast ? sum() : setTimeout(() => { if (G.phase === 'end' && K.now === 'gB') sum(); }, 1500);
}
function sum() {
  if (K.ov.id === 'gend') return; K.open('gend', `<h2>${C.no} 「${C.title}」을 풀었습니다</h2><p class="fn">책을 덮고 떠올린 것 ${G.got} / 4 · 귀띔 ${G.tips}번 · 다시 고른 것 ${G.miss}번</p><div class="grid2 two">${['jo', 'ubak', 'gyu', 'nan'].map(k => K.sheet('mm-' + k, { cls: 'sm' })).join('')}</div><div class="foot"><button class="btn big" data-act="home" data-k="home2">셋 고르기</button><button class="btn" data-act="b:again" data-k="again2">처음부터 다시</button></div>`, { close: () => K.shut(), cls: 'wide' });
}
Object.assign(K.act, { 'b:see': see, 'b:book': book, 'b:place': place, 'b:slot': slot, 'b:hint': hint, 'b:next': next, 'b:cap': cap, 'b:again': () => start(true), 'b:sum': sum });
document.addEventListener('keydown', e => {
  if (K.now !== 'gB' || !$('#ov').hidden || e.metaKey || e.ctrlKey || e.altKey) return; const press = s => { const b = $(s); if (b && !b.disabled) { b.click(); return true; } };
  if ('1234'.includes(e.key)) press(`#bAsk [data-k="bk-${BK[e.key - 1]}"]`); else if (e.key === 'h' || e.key === 'H') hint(); else if ((e.key === 'Enter' || e.key === ' ') && (!document.activeElement || document.activeElement === document.body) && press('#bAsk [data-k="next"]')) e.preventDefault();
});
K.B = { start: () => start(false), G, state: () => K.db.g || {}, look: el => { const k = el && el.dataset.id; if (k && el.classList.contains('spr')) lampOn(k); },
  pad: { ctx: () => 'b' + G.phase + G.step + (G.lines ? 'c' + G.cap : G.phase === 'q' && !G.step && G.seen.jo ? 'x' : '') + (G.phase === 'dark' ? G.cur : ''), pick: ls => { const f = k => ls.find(e => e.dataset.k === k); return f('next') || (G.phase === 'q' && !G.step && G.seen.jo && f('bk-ubak')) || (G.phase === 'q' && G.step < 2 && f('s-' + q().slot[Math.max(0, G.act)].of)) || (G.phase === 'q' && f('s-nan')) || f('bk-ubak'); },
    zone: el => el.closest('#bScene') ? 'sc' : el.closest('#bSide') ? 'side' : el.closest('.bh') ? 'top' : 'ask', back: () => null, on: { x: () => { if (G.phase === 'q' && G.book && !(q().slot[0].of && G.named[G.book])) put('name', G.book); }, y: () => hint() } } };
})();
