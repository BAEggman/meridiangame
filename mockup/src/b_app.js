/* 글도깨비의 밤 — 화면 */
'use strict';
(() => {
const G = { on: false }, T = () => GB.TIER[G.tier], cl = f => K.by['mm-' + f], nm = n => { const w = DATA.who[n]; return rb(w.han, w.ko); };
const left = () => T().cast.filter(f => !G.done[f]);
const cells = c => { let out = '', open = ''; c.forEach(x => { if (x.length > 1) { if (open) out += `<span class="w">${open}</span>`; open = HN.cell(x[0], x[1]); } else open += `<span class="c p"><b>${x[0]}</b><i></i></span>`; }); return `<span class="ln">${out}${open ? `<span class="w">${open}</span>` : ''}</span>`; };
const pat = p => Array.from(p).map(x => x === '□' ? '<span class="c bx"><b>□</b><i>탐</i></span>' : HN.cell(x, HN.RD[x] || '')).join('');
const save = () => { K.db.b.cur = G.phase === 'end' ? null : { tier: G.tier, seed: G.seed, as: G.as, done: G.done, miss: G.miss, seen: G.seen, peek: G.peek, bare: G.bare }; K.save(); };

function start(tier, fresh) {
  K.db.tier.b = tier; const cur = !fresh && K.db.b.cur && K.db.b.cur.tier === tier ? K.db.b.cur : null;
  const seed = cur ? cur.seed : window.__seed || Math.floor(Math.random() * 1e9), r = K.rng(seed), cast = GB.TIER[tier].cast;
  const fc = K.shuffle(BA.FACE.map((_, i) => i), r), a = K.shuffle(cast.slice(), r), b = K.shuffle(cast.slice(), r), ring = BA.ring(cast.length);
  Object.assign(G, { on: true, tier, seed, scene: 1, sel: null, phase: 'solve', as: cur ? cur.as : {}, done: cur ? cur.done : {}, miss: cur ? cur.miss : {}, seen: cur ? cur.seen : { 1: true }, peek: cur ? cur.peek : tier === 3 ? 3 : tier === 4 ? 0 : 99, tip: '' });
  G.bare = cur && cur.bare || Object.fromEntries(cast.map(f => [f, K.aid('mm-' + f, tier) === 2]));      // 처음 보거나 지난번에 틀린 학설은 물건을 덮지 않는다
  G.fc = {}; cast.forEach((f, i) => { G.fc[f] = fc[i]; }); G.pos = { 1: {}, 3: {} }; a.forEach((f, i) => { G.pos[1][f] = ring[i]; }); b.forEach((f, i) => { G.pos[3][f] = ring[i]; });
  G.order = a; K.save(); K.shut(); shell(); show('gB'); PD.ctx = null; draw(); if (!Object.keys(G.done).length && !Object.keys(G.as).length) intro(); else if (!left().length) ask();
}
function intro() {
  K.open('bintro', `<div class="bin"><svg viewBox="0 170 1000 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${BA.room(2)}</svg><h2>${BS.title}</h2>${BS.intro.map(p => `<p>${p}</p>`).join('')}<ol class="how">${BS.how.map(p => `<li>${p}</li>`).join('')}</ol><p class="fn">${tierNote()}</p><div class="foot"><button class="btn big" data-act="close" data-k="go">향을 피운다</button></div></div>`, { cls: 'dark' });
}
const tierNote = () => ({ 1: '입문: 도깨비 여섯. 저마다 제 물건을 들었고, 이름마다 외우는 문장이 붙어 있습니다.', 2: '쉬움: 도깨비 아홉. 물건은 들고 있지만 외우는 문장은 없습니다.', 3: '보통: 도깨비 아홉. 이미 익힌 학설은 물건을 보자기로 덮었고, 오늘 안 온 이름 셋이 명부에 섞여 있습니다. 귀띔 세 번.', 4: '어려움: 도깨비 열하나, 명부의 이름 열다섯. 익힌 학설은 물건을 덮었고, 원문에 뜻이 붙지 않고, 귀띔이 없습니다.' })[G.tier];

function shell() {
  $('#gB').innerHTML = `<div class="bw"><header class="bar bh"><button class="mini" data-act="home" data-k="home">←<span class="w9"> 셋 고르기</span></button><b>글도깨비의 밤</b><span class="tn">${K.TIER[G.tier].name}</span><span class="sp"></span><button class="mini" data-act="b:hats" data-k="hats">차림 보는 법</button><button class="mini" data-act="b:intro" data-k="intro">이야기</button><button class="mini" data-act="b:again" data-k="again">처음부터</button><button class="mini snd" data-act="sound" data-k="sound">${K.db.sound ? '소리 켬' : '소리 끔'}</button></header>
  <div class="bl"><nav id="bTabs"></nav><div id="bScene"></div><div id="bReg"></div></div><div class="br"><div id="bNote"></div><div id="bText"></div></div></div>`;
}
function draw() { tabs(); scene(); text(); note(); reg(); PD.sync(); }
function tabs() { $('#bTabs').innerHTML = [1, 2, 3].map(i => `<button class="tab${G.scene === i ? ' on' : ''}" data-act="b:tab" data-i="${i}" data-k="tab${i}"><i class="inc n${i}"></i><span><b>${BS.scene[i].tab}</b><small>${BS.scene[i].sub}</small></span></button>`).join(''); }
const label = f => G.done[f] ? DATA.who[f] : G.as[f] ? DATA.who[G.as[f]] : null;
function person(f, x, y, s, arm, sc) {
  const w = label(f), n = GB.NAME[f], turned = sc === 3 && T().turn && n.sur === '李', ob = T().obj || G.done[f] || G.bare[f], c = cl(f);
  const extra = (f === 'yi' && sc === 2 ? `<path d="M12 52L${((566 - x) / s + 50).toFixed(0)} ${((206 - y) / s + 150).toFixed(0)}" stroke="#e05a4a" stroke-width="4" fill="none"/>` : '') + (f === 'seo' && sc === 2 ? '<g transform="translate(74 118)"><path d="M0 0h52v14H0zM6 16h52v14H6zM12 32h52v14H12z" fill="#f4ecd8" stroke="#5e4a30" stroke-width="2"/></g>' : '');
  const obj = ob ? `<g transform="translate(60 96)"><circle cx="26" cy="26" r="27" fill="#fffaf0" stroke="#5e4a30" stroke-width="2"/><g transform="translate(6 6) scale(.83)">${IC[c.ic]}</g></g>` : (sc === 1 ? '<path d="M66 118c-6-10 2-20 14-18 4-9 20-7 20 3 12 2 12 18 2 22-6 9-30 8-36-7z" fill="#6f5a8c" stroke="#2f2440" stroke-width="2"/><path d="M76 104c4 5 14 5 20 0" stroke="#2f2440" stroke-width="2" fill="none"/>' : '');
  const bk = sc === 3 && T().burnt[f] ? `<g transform="translate(-34 112) rotate(-8)"><path d="M0 0h46v32l-8-4-6 6-10-5-9 5-13-4z" fill="#38628a" stroke="#0f2233" stroke-width="2"/><path d="M9 4h26v20H9z" fill="#fbf4e0"/><path d="M0 26l13 4 9-5 10 5 6-6 8 4v6H0z" fill="#1a1310"/></g>` : '';
  const tag = w ? `<g transform="translate(50 160)"><rect x="-47" y="-15" width="94" height="36" rx="7" fill="${G.done[f] ? '#b7322a' : '#f4ecd8'}" stroke="#1a1310" stroke-width="2"/><text y="4" text-anchor="middle" class="zh t" style="fill:${G.done[f] ? '#fff' : '#241c17'}">${w.han}</text><text y="17" text-anchor="middle" class="ko t" style="fill:${G.done[f] ? '#fff' : '#5a4c3c'}">${w.ko}</text></g>` : '<g transform="translate(50 160)"><rect x="-15" y="-12" width="30" height="25" rx="8" fill="#f4ecd8" stroke="#1a1310" stroke-width="2"/><text y="7" text-anchor="middle" class="zh t" style="fill:#8a1f18">?</text></g>';
  const bub = sc === 1 ? '<g transform="translate(76 -8)"><path d="M0 0h40a9 9 0 019 9v9a9 9 0 01-9 9H16l-9 9V27H0a9 9 0 01-9-9V9A9 9 0 010 0z" fill="#fffaf0" stroke="#1a1310" stroke-width="2"/><g fill="#1a1310"><circle cx="8" cy="14" r="3"/><circle cx="20" cy="14" r="3"/><circle cx="32" cy="14" r="3"/></g></g>' : turned ? '<g transform="translate(88 6)"><path d="M0 0l10-24M12 6l22-14M14 20l24 0" stroke="#ffd36a" stroke-width="5" stroke-linecap="round"/></g>' : '';
  return `<g class="who2${G.sel === f ? ' sel' : ''}" data-act="b:face" data-f="${f}" data-pad="1" data-k="s-${f}" tabindex="0" role="button" aria-label="${BA.FACE[G.fc[f]].n} 도깨비" transform="translate(${x - 50 * s} ${y - 150 * s}) scale(${s})"><ellipse cx="50" cy="150" rx="46" ry="9" fill="#000" opacity=".35"/><ellipse class="halo" cx="50" cy="84" rx="62" ry="80"/>${extra}${BA.gob(G.fc[f], n.hat, { arm: f === 'yi' && sc === 2 ? 'up' : arm, turn: turned })}${obj}${bk}${tag}${bub}</g>`;
}
function scene() {
  const sc = G.scene, ps = T().cast.map(f => { const q = sc === 2 ? BA.RUN[f] : G.pos[sc][f]; return { f, x: q[0], y: q[1], s: q[2] , a: q[3] }; }).sort((a, b) => a.y - b.y);
  $('#bScene').innerHTML = `<svg viewBox="0 0 1000 642" class="sc${sc}">${BA.room(sc)}${sc === 2 && T().cast.includes('hwal') ? '<path d="M250 298L750 304" stroke="#1a1310" stroke-width="15"/><path d="M250 297L750 303" stroke="#d9a45c" stroke-width="10"/>' : ''}${ps.map(p => person(p.f, p.x, p.y, p.s, p.a, sc)).join('')}</svg>`;
}
function text() {
  const sc = G.scene, s = BS.scene[sc], ls = sc === 3 ? GB.LINES[G.tier] : [];
  $('#bText').innerHTML = G.phase === 'who' ? `<p class="nar who3">${BS.who}</p>` : `<p class="nar">${HN.annot(s.nar)}</p>${ls.map(l => `<p class="ls">${l.by ? `<button class="spk" data-act="b:face" data-f="${l.by}" data-k="l-${l.by}" aria-label="말한 도깨비">${BA.port(G.fc[l.by], GB.NAME[l.by].hat)}</button>` : '<span class="spk nn">※</span>'}<span>${l.by ? '「' : ''}${HN.annot(l.t)}${l.by ? '」' : ''}</span></p>`).join('')}`;
  $('#bText').scrollTop = 0;
}
function lines(f, o = {}) {
  const c = cl(f), n = GB.NAME[f], h = GB.HAT[n.hat], full = T().mean || G.done[f], out = [];
  out.push(['말', BS.say[f].map(i => `<div class="q">${cells(c.lines[i].c)}</div>${full ? `<div class="mn">${HN.annot(c.lines[i].mean)}</div>` : ''}`).join('')]);
  if (G.seen[2]) out.push(['불', HN.annot(GB.PLACE[f][1])]);
  if (G.seen[3]) { const a = []; if (T().turn) a.push(n.sur === '李' ? `「${rb('李', '이')} 선생!」에 돌아보았습니다.` : ''); if (T().burnt[f]) a.push(`곁에 탄 책: <span class="bkp">${pat(T().burnt[f])}</span>`); const t = a.filter(Boolean).join(' '); if (t) out.push(['새벽', t]); }
  if (T().obj || G.done[f] || G.bare[f]) out.push(['물건', `<span class="ob">${icon(c.ic)} ${esc(c.tag)}</span>`]);
  if (!o.bare) out.push(['차림', `<b>${h.n}</b> · ${h.s}`]);
  return out.map(([k, v]) => `<div class="nl"><i>${k}</i><div>${v}</div></div>`).join('');
}
function note() {
  const f = G.sel; if (!f) { $('#bNote').innerHTML = `<div class="nt0"><b>수첩</b><p>그림 속 도깨비를 누르면 여기에 한 말과 뛰어간 곳, 차림새가 모입니다.</p><p>${tierNote()}</p></div>`; return; }
  const w = label(f), F = BA.FACE[G.fc[f]];
  $('#bNote').innerHTML = `<div class="nth">${BA.port(G.fc[f], GB.NAME[f].hat, { cls: 'big' })}<div><b>${F.n} 도깨비</b>${G.done[f] ? `<span class="ok">${nm(f)}<em>확인</em></span>` : `<button class="btn nmb${w ? ' has' : ''}" data-act="b:pick" data-k="pick">${w ? `${rb(w.han, w.ko)}<small>고치기</small>` : '이 도깨비는 누구?'}</button>`}${!G.done[f] && G.peek > 0 ? `<button class="hintb" data-act="b:peek" data-k="peek">귀띔${G.peek < 9 ? ` ${G.peek}` : ''}</button>` : ''}</div></div>${G.tip && G.tipf === f ? `<div class="tip2">${G.tip}</div>` : ''}<div class="nls">${lines(f)}</div>`;
  $('#bNote').scrollTop = 0;
}
function reg() {
  const n = Object.keys(G.done).length, all = T().cast.length;
  $('#bReg').innerHTML = `<div class="rgh"><b>명부</b><span>${n} / ${all} 확인${left().length ? ` · 맞은 이름이 ${Math.min(3, left().length)}개가 되면 도장이 찍힙니다` : ''}</span></div><div class="rg">${G.order.map(f => { const w = label(f); return `<button class="rf${G.done[f] ? ' done' : ''}${G.sel === f ? ' sel' : ''}" data-act="b:face" data-f="${f}" data-k="r-${f}">${BA.port(G.fc[f], GB.NAME[f].hat)}<span>${w ? rb(w.han, w.ko) : '모름'}</span></button>`; }).join('')}</div>`;
}
function face(b) {
  const f = b.dataset.f; if (G.phase === 'who') return guess(f);
  G.sel = f; JU.play('wood', { g: .3 }); JU.feel('tap'); $$('#bScene .who2').forEach(e => e.classList.toggle('sel', e.dataset.f === f)); note(); reg(); PD.sync(); if (innerWidth < 900) $('#gB').scrollTop = 0;
}
function tab(b) { const i = +b.dataset.i; G.scene = i; const first = !G.seen[i]; G.seen[i] = true; JU.play(i === 2 ? 'fire' : 'brush', { g: .3 }); JU.feel(i === 2 ? 'drum' : 'brush'); draw(); if (first) save(); const s = $('#bScene svg'); JU.enter(s, { y: 0, s: 1.02, ms: 420 }); }
function pick() {
  const f = G.sel; if (!f || G.done[f]) return; const by = {}; Object.keys(G.as).forEach(x => { by[G.as[x]] = x; });
  const names = T().names.slice().sort((a, b) => DATA.who[a].ko < DATA.who[b].ko ? -1 : 1);
  K.open('bpick', `<div class="pkh">${BA.port(G.fc[f], GB.NAME[f].hat)}<div><h2>이 도깨비는 누구입니까?</h2><div class="nls">${lines(f)}</div></div></div><div class="pks">${names.map(n => { const w = DATA.who[n], at = by[n], done = G.done[n]; return `<button class="pk${done ? ' off' : ''}${at === f ? ' on' : ''}" data-act="b:set" data-n="${n}" data-k="n-${n}"${done ? ' disabled' : ''}><span class="pn">${rb(w.han, w.ko)}</span><span class="pe">${GB.NAME[n].era}</span><span class="pb">${rb(GB.BOOK[n], GB.BKO[n])}</span>${at ? `<span class="pa">${BA.port(G.fc[at], GB.NAME[at].hat)}</span>` : ''}${T().say && K.by['mm-' + n] ? `<span class="ps">${K.say(K.by['mm-' + n])}</span>` : ''}</button>`; }).join('')}</div><div class="foot">${G.as[f] ? '<button class="btn" data-act="b:clear" data-k="clr">이름 떼기</button>' : ''}<button class="btn" data-act="close" data-k="x">닫기</button></div>`, { cls: 'wide dark' });
}
function set(b) {
  const f = G.sel, n = b.dataset.n; Object.keys(G.as).forEach(x => { if (G.as[x] === n) delete G.as[x]; }); G.as[f] = n; if (n !== f) G.miss[f] = (G.miss[f] || 0) + 1;
  K.shut(); JU.play('brush', { g: .5 }); JU.feel('brush'); draw(); save(); check();
}
function check() {
  const L = left(), ok = L.filter(f => G.as[f] === f), need = Math.min(3, L.length); if (ok.length < need) return;
  const got = ok.slice(0, need); got.forEach(f => { G.done[f] = true; delete G.as[f]; if (G.miss[f]) K.rec('mm-' + f, false); K.rec('mm-' + f, true, G.tier < 3 || !!G.miss[f]); }); save(); draw();
  JU.play('stamp', { g: .8 }); JU.play('run', { at: .25, notes: [5, 7, 9, 12], gap: .1 }); JU.feel('stamp');
  setTimeout(() => { K.open('bok', `<h2>${got.length === 1 ? '맞았습니다' : `${got.length === 2 ? '둘' : '셋'}이 맞았습니다`}</h2><p class="fn">도장이 찍힌 도깨비는 명패를 되찾았습니다. ${left().length ? `남은 도깨비는 ${left().length}입니다.` : ''}</p><div class="grid2 g3s">${got.map(f => `<div class="gots">${BA.port(G.fc[f], GB.NAME[f].hat)}${K.sheet('mm-' + f, { cls: 'sm' })}</div>`).join('')}</div><div class="foot"><button class="btn big" data-act="b:next" data-k="ok">${left().length ? '계속 찾기' : '하나 더 남았습니다'}</button></div>`, { close: next, cls: 'wide' }); $$('#ovBody .gots').forEach((e, i) => JU.slam(e, { from: 1.25, rot: .001, rot0: .001, ms: 300, delay: i * 130 })); }, JU.fast ? 0 : 420);
}
function next() { K.shut(); if (!left().length) ask(); }
function ask() { G.phase = 'who'; G.scene = 2; G.sel = null; draw(); $('#gB').scrollTop = 0; JU.play('gong', { g: .35 }); }
function guess(f) {
  if (f !== 'son') { G.whoNo = (G.whoNo || 0) + 1; JU.play('thud', { g: .4 }); JU.feel('deny'); $('#bText').innerHTML = `<p class="nar who3">${BS.whoNo}</p>`; return; }
  JU.play('run', { notes: [5, 7, 9, 10, 12, 14], gap: .1 }); JU.feel('good'); G.phase = 'end'; K.db.b.done = K.db.b.done || {}; K.db.b.done[G.tier] = true; const miss = Object.values(G.miss).reduce((a, b) => a + b, 0), n = T().cast.length; save(); draw();
  const nx = miss <= n / 3 && G.tier < 4 ? G.tier + 1 : G.tier, cast = T().cast;
  K.open('bend', `<h2>날이 샙니다</h2>${BS.end.map(p => `<p>${HN.annot(p)}</p>`).join('')}<h3>오늘 밝힌 것: 명문은 어디인가</h3><div class="spots">${BS.spot.map(([s, a]) => { const v = a.filter(f => cast.includes(f)); return v.length ? `<div><b>${s}</b>${v.map(f => `<span>${BA.port(G.fc[f], GB.NAME[f].hat)}${nm(f)}<small>${esc(BS.at[f] || cl(f).key.m)}</small></span>`).join('')}</div>` : ''; }).join('')}</div><p class="fn">잘못 적은 이름 ${miss}번</p><div class="foot"><button class="btn big" data-act="b:new" data-tier="${nx}" data-k="nx">「${K.TIER[nx].name}」으로 ${nx === G.tier ? '한 번 더' : '한 밤 더'}</button><button class="btn" data-act="home" data-k="home">셋 고르기</button></div>`, { close: null, cls: 'wide' });
}
function hats() { K.open('bhat', `<h2>차림새로 때를 안다</h2><div class="hatg">${Object.keys(GB.HAT).map(h => `<div>${BA.port(6, h)}<b>${GB.HAT[h].n}</b><span>${GB.HAT[h].s}</span></div>`).join('')}</div><p class="fn">명부에는 이름마다 때와 책이 적혀 있습니다. 도깨비의 생김새와 별명은 판마다 바뀝니다.</p><div class="foot"><button class="btn big" data-act="close" data-k="ok">알겠습니다</button></div>`, { cls: 'dark' }); }
function peek() {
  const f = G.sel; if (!f || G.done[f] || !G.peek) return; if (G.peek < 9) G.peek--; const t = T(), done = new Set(Object.keys(G.done));
  const cand = t.names.filter(n => !done.has(n) && GB.NAME[n].hat === GB.NAME[f].hat && (!t.turn || !G.seen[3] || (GB.NAME[f].sur === '李') === (GB.NAME[n].sur === '李')) && (!t.burnt[f] || !G.seen[3] || GB.fit(t.burnt[f], n)));
  G.tipf = f; G.tip = `차림새${t.turn && G.seen[3] ? '와 새벽에 본 것' : ''}만 보면 ${cand.length === 1 ? '하나뿐입니다' : `${cand.length}명 가운데 하나입니다`}: ${cand.map(nm).join(', ')}`; JU.play('bell'); save(); note(); PD.sync();
}
Object.assign(K.act, { 'b:face': face, 'b:tab': tab, 'b:pick': pick, 'b:set': set, 'b:clear': () => { delete G.as[G.sel]; K.shut(); draw(); save(); }, 'b:next': next, 'b:intro': intro, 'b:hats': hats, 'b:peek': peek, 'b:again': () => start(G.tier, true), 'b:new': b => start(+b.dataset.tier, true) });
document.addEventListener('keydown', e => { if ($('#gB').hidden || !$('#ov').hidden) return; if ('123'.includes(e.key)) tab({ dataset: { i: e.key } }); else if (e.key === 'Enter') { const g = document.activeElement; if (g && g.dataset && g.dataset.f) face(g); else if (G.sel && G.phase === 'solve') pick(); } });
K.B = { start, G, pad: { ctx: () => 'b' + G.phase + G.scene, pick: ls => ls.find(e => e.dataset.k === 'pick') || ls.find(e => (e.dataset.k || '').startsWith('s-')), zone: el => el.closest('#bScene') ? 'sc' : el.closest('#bNote') ? 'note' : el.closest('#bReg') ? 'reg' : el.closest('#bTabs') ? 'tab' : el.closest('.bh') ? 'top' : 'tx', back: () => G.sel && G.phase === 'solve' ? () => { G.sel = null; draw(); } : null, on: { x: () => G.sel && G.phase === 'solve' && pick(), y: () => peek(), l: () => tab({ dataset: { i: Math.max(1, G.scene - 1) } }), r: () => tab({ dataset: { i: Math.min(3, G.scene + 1) } }) } } };
})();
