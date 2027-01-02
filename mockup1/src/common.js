/* 셋이 함께 쓰는 것(K): 학설 자료 · 난이도 네 단 · 아는 정도 장부 · 창 · 학설 한 장 */
'use strict';
const K = {};
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
K.BYHAN = /[\u3400-\u9fff\uf900-\ufaff]/;
DATA.claims.forEach(c => c.lines.forEach(l => { l.c.forEach(x => { if (x.length > 1) HN.learn(x[0], x[1]); }); if (l.book) HN.learn(l.book, l.bko); }));
Object.keys(DATA.who).forEach(k => HN.learn(DATA.who[k].han, DATA.who[k].ko));
Object.keys(DATA.read || {}).forEach(h => HN.learn(h, DATA.read[h]));
// 편(글자 빛깔이 같다): 심포 · 삼초 무형 · 삼초 유형 · 명문
K.CAMP = {
  sb: { id: 'sb', han: '心包', ko: '심포', topic: '심포', col: '#c8372d', dark: '#8a1f18', soft: '#fbe3dc' },
  no: { id: 'no', han: '無形', ko: '무형', topic: '삼초 무형', col: '#2f7d55', dark: '#1b5437', soft: '#dff0e3' },
  yes: { id: 'yes', han: '有形', ko: '유형', topic: '삼초 유형', col: '#9a600d', dark: '#7d4f0a', soft: '#f8ebcd' },
  mm: { id: 'mm', han: '命門', ko: '명문', topic: '명문', col: '#2b5fa8', dark: '#173d73', soft: '#dfe8f6' },
};
K.TOPIC = { sb: { han: '心包', ko: '심포' }, sc: { han: '三焦', ko: '삼초' }, mm: { han: '命門', ko: '명문' } };
K.claims = DATA.claims.map(c => {
  const k = KEY[c.id], who = DATA.who[c.w], ln = c.lines[k.l], say = (c.lines.find(l => l.say && l.say.length) || {}).say || null;
  const bk = BOOKROW[ln.book];
  return { id: c.id, t: c.t, camp: c.camp || c.t, w: c.w, ic: c.ic, tag: c.tag, who, line: ln, lines: c.lines, key: { han: k.han.split('/'), ko: k.ko.split('/'), m: k.m },
    book: ln.book || '', bko: ln.bko || '', brow: bk ? { han: bk[0].split('/'), ko: bk[1].split('/') } : null, say };
});
K.by = {}; K.claims.forEach(c => { K.by[c.id] = c; });
K.near = DATA.near;
// 물건을 그림으로(캔버스에서도 쓴다)
K.svg = (id, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size || 48}" height="${size || 48}" viewBox="0 0 48 48">${IC[id] || ''}</svg>`;

// ---------- 난이도 네 단 ----------
K.TIER = [null,
  { n: 1, name: '입문', say: '모든 조각에 그림이 붙어 있습니다. 그림만 맞추면 되니 틀릴 일이 없습니다.' },
  { n: 2, name: '쉬움', say: '그림은 떼고, 고르면 외우는 문장이 보입니다.' },
  { n: 3, name: '보통', say: '이름 · 원문 · 책만 보입니다. 막히면 「귀띔」 세 번.' },
  { n: 4, name: '어려움', say: '헷갈리는 학설끼리 한꺼번에 나오고 귀띔이 없습니다.' }];

// ---------- 저장 · 아는 정도 ----------
const LSKEY = 'mss3.v1';
K.db = { k: {}, tier: {}, sound: true, buzz: true, a: {}, b: {}, c: {} };
try { const s = JSON.parse(localStorage.getItem(LSKEY) || 'null'); if (s && s.k) K.db = Object.assign(K.db, s); } catch (e) { /* 저장이 막힌 창에서도 그대로 논다 */ }
K.save = () => { try { localStorage.setItem(LSKEY, JSON.stringify(K.db)); } catch (e) { /* 위와 같다 */ } };
// k[id] = [혼자 맞힘, 틀림, 도움 받고 맞힘, 마지막이 맞았나]
K.rec = (id, ok, aided) => { const r = K.db.k[id] = K.db.k[id] || [0, 0, 0, 0]; if (ok) { r[aided ? 2 : 0]++; r[3] = 1; } else { r[1]++; r[3] = 0; } K.save(); };
K.know = id => K.db.k[id] || [0, 0, 0, 0];
K.isNew = id => { const r = K.know(id); return r[0] + r[2] === 0; };
// 도움의 깊이: 2 그림 · 1 외우는 문장 · 0 없음. 처음 보는 학설과 지난번에 틀린 학설은 어느 단에서나 그림이 붙는다
K.aid = (id, tier) => { const r = K.know(id); if (tier === 1 || r[0] + r[2] === 0 || (r[1] && !r[3])) return 2; return tier === 2 ? 1 : 0; };
// 덜 아는 것일수록 크다
K.need = id => { const r = K.know(id), ok = r[0] + r[2] * .4; return r[1] && !r[3] ? 3 : ok === 0 ? 1.6 : 1.4 / (1 + ok); };
K.rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
K.shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
K.pickW = (arr, w, r) => { const ws = arr.map(w); let x = r() * ws.reduce((a, b) => a + b, 0), i = 0; while (i < arr.length - 1 && (x -= ws[i]) > 0) i++; return arr[i]; };

// ---------- 글 ----------
const esc = HN.esc, rb = (h, k, c) => HN.rb(h, k, c);
K.rows = (r, cls) => `<span class="rows${cls ? ' ' + cls : ''}">${r.han.map((h, i) => `<span class="rw">${Array.from(h).map((x, j) => HN.cell(x, Array.from(r.ko[i])[j])).join('')}</span>`).join('')}</span>`;
K.badge = c => { const t = K.TOPIC[c.t], p = K.CAMP[c.camp]; return `<span class="bdg" style="--c:${p.col}">${rb(t.han, t.ko)}</span>`; };
K.name = c => rb(c.who.han, c.who.ko) + (c.who.aka ? `<small class="aka">${esc(c.who.aka)}</small>` : '');
// 외우는 문장: 뜻이 걸린 낱말에 빛깔을 넣는다
K.say = c => c.say ? c.say.map(p => p.length > 1 ? `<mark>${esc(p[0])}</mark>` : esc(p[0])).join('') : `외우는 물건: <mark>${esc(c.tag)}</mark>`;
K.orig = c => { const hs = c.key.han.join(''), cells = c.line.c, H = cells.map(x => x.length > 1 ? x[0] : '\u0000').join(''); let flat = '', map = []; cells.forEach((x, i) => { if (x.length > 1) { flat += x[0]; map.push(i); } }); const at = flat.indexOf(hs), on = new Set(at < 0 ? [] : map.slice(at, at + hs.length)); let out = '', open = '';
  cells.forEach((x, i) => { if (x.length > 1) { if (open) { out += `<span class="w">${open}</span>`; } open = HN.cell(x[0], x[1], on.has(i) ? 'on' : ''); } else open += `<span class="c p"><b>${x[0]}</b><i></i></span>`; }); if (open) out += `<span class="w">${open}</span>`; return `<span class="ln">${out}</span>`; };
// 학설 한 장
K.sheet = (id, o = {}) => { const c = K.by[id], p = K.CAMP[c.camp];
  return `<div class="sheet${o.cls ? ' ' + o.cls : ''}" style="--c:${p.col};--cs:${p.soft}"><div class="shh"><span class="shi">${icon(c.ic)}</span><span class="shn"><b>${K.name(c)}</b>${c.book ? `<span class="shb">${rb(c.book, c.bko)}</span>` : ''}</span><span class="sht">${K.badge(c)}${c.t === 'sc' ? `<em>${rb(p.han, p.ko)}</em>` : ''}</span></div>
  <div class="sho">${K.orig(c)}</div><div class="shm">${HN.annot(c.line.mean)}</div><div class="shs"><i>외우는 말</i>${K.say(c)}</div></div>`; };

// ---------- 창 ----------
K.ov = { id: '', close: null };
K.open = (id, html, o = {}) => { K.ov.id = id; K.ov.close = o.close === undefined ? () => K.shut() : o.close; const b = $('#ovBody'); b.className = 'panel ' + (o.cls || ''); b.innerHTML = html; b.scrollTop = 0; $('#ov').hidden = false; JU.enter(b, { y: 18, ms: 220 }); JU.play('paper', { g: .2 }); PD.sync(); };
K.shut = () => { $('#ov').hidden = true; K.ov.id = ''; $('#ovBody').innerHTML = ''; PD.sync(); };
K.toast = (html, ms) => { const t = $('#toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(K.tt); K.tt = setTimeout(() => t.classList.remove('on'), ms || 1800); };
K.nav = [];      // 지금 놀이가 앞으로 할 일을 적어 두면 화면이 바뀔 때 끊는다
K.act = {};      // data-act 이름 → 할 일. 놀이마다 'a:' · 'b:' · 'c:' 를 붙인다
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); const f = K.act[b.dataset.act]; if (f) f(b, e); });
document.addEventListener('pointerdown', () => JU.unlock(), true);
// 컨트롤러가 그림(SVG) 속 사람도 누를 수 있게
if (!SVGElement.prototype.click) SVGElement.prototype.click = function () { this.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
