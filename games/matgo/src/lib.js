/* 학설 자료를 다루는 틀(K) — 학설 맞고와 환약 단지가 함께 쓴다: 학설 자료 · 구절 · 아는 정도 장부 · 학설 한 장.
   자료는 ../munjigi/data.json(문과 문지기)의 스물여섯 학설, 구절은 keys.js, 물건 그림은 ../munjigi/src/icons.js. */
'use strict';
const K = {};
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = HN.esc, rb = (h, k, c) => HN.rb(h, k, c);
DATA.claims.forEach(c => c.lines.forEach(l => { l.c.forEach(x => { if (x.length > 1) HN.learn(x[0], x[1]); }); if (l.book) HN.learn(l.book, l.bko); }));
Object.keys(DATA.who).forEach(k => HN.learn(DATA.who[k].han, DATA.who[k].ko));
Object.keys(DATA.read || {}).forEach(h => HN.learn(h, DATA.read[h]));
HN.learn('膲光學說三焦', '초광학설삼초');
// 편(패의 빛깔이 같다): 심포 · 삼초 무형 · 삼초 유형 · 명문
K.CAMP = {
  sb: { id: 'sb', han: '心包', ko: '심포', topic: '심포', col: '#c8372d', dark: '#8a1f18', soft: '#fbe3dc' },
  no: { id: 'no', han: '無形', ko: '무형', topic: '삼초 무형', col: '#2f7d55', dark: '#1b5437', soft: '#dff0e3' },
  yes: { id: 'yes', han: '有形', ko: '유형', topic: '삼초 유형', col: '#9a600d', dark: '#7d4f0a', soft: '#f8ebcd' },
  mm: { id: 'mm', han: '命門', ko: '명문', topic: '명문', col: '#2b5fa8', dark: '#173d73', soft: '#dfe8f6' },
};
K.TOPIC = { sb: { han: '心包', ko: '심포' }, sc: { han: '三焦', ko: '삼초' }, mm: { han: '命門', ko: '명문' } };
K.claims = DATA.claims.map(c => {
  const ph = KEY[c.id].map((k, i) => { const ln = c.lines[k.l], bk = BOOKROW[ln.book]; return { i, han: k.han.split('/'), ko: k.ko.split('/'), m: k.m, line: ln, book: ln.book || '', bko: ln.bko || '', brow: bk ? { han: bk[0].split('/'), ko: bk[1].split('/') } : null }; });
  return { id: c.id, t: c.t, camp: c.camp || c.t, w: c.w, ic: c.ic, tag: c.tag, who: DATA.who[c.w], lines: c.lines, ph, say: (c.lines.find(l => l.say && l.say.length) || {}).say || null };
});
K.by = {}; K.claims.forEach(c => { K.by[c.id] = c; });
K.near = DATA.near;
K.LEVEL = [null, '입문', '쉬움', '보통', '어려움'];

// ---------- 아는 정도 장부(두 놀이가 나눠 쓴다) ----------
//   k[id] = [혼자 맞힘, 틀림, 도움 받고 맞힘, 마지막이 맞았나, 마지막 때(분)] · p['id#구절'] = 그 구절을 이은 횟수
const LEDGER = 'haksul.v1';
K.led = { k: {}, p: {} }; K.past = {};
K.old = null;                                               // 시제품 셋의 저장. 처음 한 번 옮겨 온다
try { K.old = JSON.parse(localStorage.getItem('mss3.v1') || 'null'); const s = JSON.parse(localStorage.getItem(LEDGER) || 'null'); if (s && s.k) K.led = { k: s.k, p: s.p || {} }; else if (K.old && K.old.k) K.led.k = K.old.k; } catch (e) { /* 저장이 막힌 창에서도 그대로 논다 */ }
K.keep = () => { try { localStorage.setItem(LEDGER, JSON.stringify(K.led)); } catch (e) { /* 위와 같다 */ } };
const minute = () => Math.floor(Date.now() / 6e4);
K.know = id => K.led.k[id] || [0, 0, 0, 0, 0];
K.rec = (id, ok, aided, ph) => { const r = K.led.k[id] = K.led.k[id] || [0, 0, 0, 0, 0]; if (ok) { r[aided ? 2 : 0]++; r[3] = 1; if (ph !== undefined) K.led.p[id + '#' + ph] = (K.led.p[id + '#' + ph] || 0) + 1; } else { r[1]++; r[3] = 0; } r[4] = minute(); K.keep(); };
K.isNew = id => { const r = K.know(id); return r[0] + r[2] === 0; };
K.fresh = (id, i) => !!i && !K.led.p[id + '#' + i];         // 처음 보는 둘째 · 셋째 구절
// 도움의 깊이: 2 그림 · 1 외우는 문장 · 0 없음. 처음 보는 학설과 지난번에 틀린 학설은 어느 단에서나 그림이 붙는다
K.aid = (id, lv) => { const r = K.know(id); if (lv === 1 || r[0] + r[2] === 0 || (r[1] && !r[3])) return 2; return lv === 2 ? 1 : 0; };
// 덜 아는 것일수록 크다. 이어 본 학설도 날이 지나면 다시 는다. 문과 문지기에서 많이 틀린 학설은 처음부터 자주 나온다
K.need = id => {
  const r = K.know(id), ok = r[0] + r[2] * .4, z = K.past[id]; if (r[1] && !r[3]) return 3;
  if (ok === 0) return z && z.w > z.r * .5 ? 2.4 : z && z.r ? 1.3 : 1.6;
  const days = r[4] ? (minute() - r[4]) / 1440 : 3; return 1.4 / (1 + ok * Math.pow(.5, days / Math.min(60, 1.5 * Math.pow(2, Math.min(6, ok - 1)))));
};
// 이번 판에 쓸 구절: 혼자 두 번(도움 받아서는 여섯 번) 이을 때마다 하나씩 더 열리고, 열린 것 가운데 덜 이은 것부터
K.phrase = (id, rng) => { const c = K.by[id], r = K.know(id), open = Math.min(c.ph.length, 1 + Math.floor((r[0] + r[2] / 3) / 2)), n = i => K.led.p[id + '#' + i] || 0; return c.ph.slice(0, open).map(p => ({ i: p.i, v: n(p.i) + rng() * .9 })).sort((a, b) => a.v - b.v)[0].i; };
// 문과 문지기의 플레이 통계에서 학설마다 맞힘 · 틀림을 읽어 온다(「이 원문은 누구의 말인가」)
K.readPast = rows => { K.past = {}; rows.filter(r => r.side === 'munjigi').forEach(r => r.events.forEach(e => { const add = (k, f) => { const m = /^mw\/(\w+)\/(\w+)\//.exec(k); if (!m) return; const id = m[1] + '-' + m[2]; if (!K.by[id]) return; const z = K.past[id] = K.past[id] || { r: 0, w: 0 }; z[f]++; }; (e.direct || []).forEach(k => add(k, 'r')); (e.errors || []).forEach(k => add(k, 'w')); })); };

// ---------- 글 ----------
K.rows = (r, cls) => `<span class="rows${cls ? ' ' + cls : ''}">${r.han.map((h, i) => `<span class="rw">${Array.from(h).map((x, j) => HN.cell(x, Array.from(r.ko[i])[j])).join('')}</span>`).join('')}</span>`;
K.badge = c => { const t = K.TOPIC[c.t], p = K.CAMP[c.camp]; return `<span class="bdg" style="--c:${p.col}">${rb(t.han, t.ko)}</span>`; };
K.name = c => rb(c.who.han, c.who.ko) + (c.who.aka ? `<small class="aka">${esc(c.who.aka)}</small>` : '');
K.short = id => { const c = K.by[id]; return `${K.name(c)} · ${esc(c.tag)}`; };
// 외우는 문장: 뜻이 걸린 낱말에 빛깔을 넣는다
K.say = c => c.say ? c.say.map(p => p.length > 1 ? `<mark>${esc(p[0])}</mark>` : esc(p[0])).join('') : `외우는 물건: <mark>${esc(c.tag)}</mark>`;
// 원문 한 줄. 패에 나온 구절에는 빛깔을 넣는다
K.orig = (c, i) => { const p = c.ph[i || 0], hs = p.han.join(''), cells = p.line.c; let flat = '', map = []; cells.forEach((x, j) => { if (x.length > 1) { flat += x[0]; map.push(j); } }); const at = flat.indexOf(hs), on = new Set(at < 0 ? [] : map.slice(at, at + hs.length)); let out = '', open = '';
  cells.forEach((x, j) => { if (x.length > 1) { if (open) out += `<span class="w">${open}</span>`; open = HN.cell(x[0], x[1], on.has(j) ? 'on' : ''); } else open += `<span class="c p"><b>${x[0]}</b><i></i></span>`; }); if (open) out += `<span class="w">${open}</span>`; return `<span class="ln">${out}</span>`; };
// 학설 한 장. o.i 몇째 구절 · o.all 구절마다의 원문을 모두
K.sheet = (id, o = {}) => { const c = K.by[id], p = K.CAMP[c.camp], q = c.ph[o.i || 0], ls = o.all ? c.ph.filter((x, j) => c.ph.findIndex(y => y.line === x.line) === j) : [q];
  return `<div class="sheet${o.cls ? ' ' + o.cls : ''}" style="--c:${p.col};--cs:${p.soft}"><div class="shh"><span class="shi">${icon(c.ic)}</span><span class="shn"><b>${K.name(c)}</b>${q.book ? `<span class="shb">${rb(q.book, q.bko)}</span>` : ''}</span><span class="sht">${K.badge(c)}${c.t === 'sc' ? `<em>${rb(p.han, p.ko)}</em>` : ''}</span></div>
  ${ls.map((x, j) => `<div class="sho">${j && x.book !== q.book ? `<span class="shb">${rb(x.book, x.bko)}</span> ` : ''}${K.orig(c, x.i)}</div><div class="shm">${HN.annot(x.line.mean)}</div>`).join('')}<div class="shs"><i>${c.say ? '외우는 말' : '외우는 물건'}</i>${c.say ? K.say(c) : `<mark>${esc(c.tag)}</mark>`}</div></div>`; };
// 학설첩
K.book = at => { const T = [['sb', '心包', '심포'], ['sc', '三焦', '삼초'], ['mm', '命門', '명문']];
  return `<div class="bar bkh"><h2>학설첩</h2><span class="sp"></span>${T.map(([t, h, k]) => `<button class="btn${t === at ? ' on' : ''}" data-act="book" data-t="${t}" data-k="bk-${t}">${rb(h, k)}<small>${K.claims.filter(c => c.t === t).length}</small></button>`).join('')}<button class="btn" data-act="close" data-k="x">닫기</button></div><div class="grid2">${K.claims.filter(c => c.t === at).map(c => K.sheet(c.id, { cls: 'sm', all: true })).join('')}</div>`; };
