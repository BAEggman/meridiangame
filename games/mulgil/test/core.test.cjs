// 열두 물길 규칙 · 자료 · 원문 검사(화면 없이).   node test/core.test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const here = p => path.resolve(__dirname, p), rd = p => fs.readFileSync(here(p), 'utf8');
const box = vm.createContext({ console }); vm.runInContext(rd('../src/core.js'), box);
const MG = box.MG, DATA = JSON.parse(rd('../../kit/saam.json')), D = MG.load(DATA), T = D.T, R = MG.RULE, ids = MG.MAPS.map(m => m.id);
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); };
const mer = id => DATA.mer.find(m => m.id === id), rxn = x => `${D.mer[x.m].ko} ${x.g > 0 ? '정격' : '승격'}`;

// ---------- 정해 둔 숫자 ----------
eq([R.run, R.gate, R.slip], [3, 2, undefined], '강 셋 · 수문 둘 · 벌로 뜨는 패는 없다'); eq(MG.MAPS.map(m => [m.id, m.side, m.hand, m.pond, m.gate]), [['eum', 0, 9, 3, false], ['yang', 1, 9, 3, false], ['dul', -1, 14, 4, false], ['mun', -1, 14, 4, true]], '판 넷'); eq(MG.FOES.map(f => [f.see, f.miss]), [[0, .5], [.12, .15], [1, 0]], '상대 셋');

// ---------- 패 예순 ----------
eq(T.length, 60, '패 예순'); eq(D.row.map(m => m.ko), ['간', '심', '심포', '비', '폐', '신', '담', '소장', '삼초', '위', '대장', '방광'], '강의 차례'); eq(new Set(D.at.flat()).size, 60, '자리 예순에 패가 하나씩');
for (let r = 0; r < 6; r++) { const a = D.row[r], b = D.row[r + 6]; ok(!a.yy && b.yy, a.ko + '은 음경, ' + b.ko + '은 양경'); eq(a.el, b.el, `${a.ko}과 ${b.ko}은 같은 줄(표리)`); }
D.at.forEach((ls, r) => ls.forEach((i, c) => { const t = T[i], p = DATA.pts[i]; eq([t.r, t.c, t.han, t.ko, t.e, t.m, t.yy], [r, c, p.han, p.ko, p.el, D.row[r].id, D.row[r].yy ? 1 : 0], t.ko + '의 자리'); eq(mer(p.m).pts[c], i, t.ko + '은 제 경의 그 자리'); eq(t.e, r < 6 ? c : [3, 4, 0, 1, 2][c], t.ko + ': 음경은 목에서, 양경은 금에서 떠난다'); }));
eq(D.rx.length, 24, '처방 스물넷'); D.rx.forEach((x, k) => { const s = DATA.rx.find(q => q.m === x.m && q.g === x.g); eq([x.k, x.p], [k, s.p], rxn(x)); });
// 어느 판에서나 오행마다 패의 수가 같다: 못 하나로만 몰리지 않는다
for (const m of MG.MAPS) { const c = [0, 0, 0, 0, 0]; T.filter(t => m.side < 0 || t.yy === m.side).forEach(t => c[t.e]++); eq(c, m.side < 0 ? [12, 12, 12, 12, 12] : [6, 6, 6, 6, 6], m.id + ': 오행마다 같은 수'); }

// ---------- 강 하나: 서른두 가지를 다 놓아 본다 ----------
const runs = []; for (let a = 0; a < 5; a++) for (let b = a + 3; b <= 5; b++) runs.push([0, 1, 2, 3, 4].filter(c => c >= a && c < b)); eq(runs.length, 6, '이어서 셋 이상은 여섯 가지');
for (let m = 0; m < 32; m++) { const on = [0, 1, 2, 3, 4].filter(c => m >> c & 1), good = !on.length || runs.some(q => q.join() === on.join()), need = on.length ? Math.min(...runs.filter(q => on.every(c => q.includes(c))).map(q => q.length - on.length)) : 0, x = MG.river(on); eq([x.ok, x.need], [good, need], '강 ' + on.join('')); }

// ---------- 판 전체: 따로 짠 셈과 견준다 ----------
const slow = (loc, id) => { const pond = MG.map(id).pond, rv = D.at.map(ls => { const s = ls.map(i => loc[i] === 'R' ? 1 : 0).join(''); return /^0*$|^0*1{3,}0*$/.test(s); }), pd = [0, 1, 2, 3, 4].map(e => T.filter(t => t.e === e && loc[t.i] === 'P').length); return { rv, pd, ok: rv.every(Boolean) && pd.every(k => !k || k >= pond) }; };
{ const rnd = MG.rng(77); for (let k = 0; k < 400; k++) { const id = ids[k % 4], M = MG.map(id), dense = rnd(), loc = T.map(t => M.side >= 0 && t.yy !== M.side ? '' : rnd() < dense ? 'R' : rnd() < .4 ? 'P' : 'D'), a = MG.check(loc, id), b = slow(loc, id); eq([a.rivers.map(x => x.ok), a.ponds.map(p => p.on.length), a.ok], [b.rv, b.pd, b.ok], '물이 드는가 ' + k); ok(a.ponds.every(p => p.need === (p.on.length && p.on.length < M.pond ? M.pond - p.on.length : 0) && p.ok === !p.need), '못에 모자란 수 ' + k); } }

// ---------- 가장 많이 놓는 길: 작은 판에서 모든 수를 다 두어 본다 ----------
const brute = (loc, id, gone = []) => { const M = MG.map(id), on = T.filter(t => (loc[t.i] === 'R' || loc[t.i] === 'P') && !gone.includes(t.i)).map(t => t.i), mine = T.filter(t => loc[t.i] === 'A' && !gone.includes(t.i)).map(t => t.i), all = on.concat(mine), L = loc.map((v, i) => gone.includes(i) ? 'G' : v); let best = -1;
  const rv = D.at.map(() => 0), pd = [0, 0, 0, 0, 0], good = m => !m || m === 7 || m === 14 || m === 28 || m === 15 || m === 30 || m === 31;
  const go = (k, c) => { if (c + all.length - Math.max(k, on.length) <= best && k >= on.length) return; if (k === all.length) { if (rv.every(good) && pd.every(x => !x || x >= M.pond)) best = Math.max(best, c); return; } const t = T[all[k]], me = k >= on.length; rv[t.r] |= 1 << t.c; go(k + 1, c + (me ? 1 : 0)); rv[t.r] &= ~(1 << t.c); pd[t.e]++; go(k + 1, c + (me ? 1 : 0)); pd[t.e]--; if (me) go(k + 1, c); }; go(0, 0); void L; return best; };
const play = (loc, moves, gone = []) => { const L = loc.slice(); gone.forEach(i => { L[i] = 'G'; }); moves.forEach(m => { assert.strictEqual(L[m.i], m.from, '옮기기 전의 자리'); L[m.i] = m.to; }); return L; };
{ const rnd = MG.rng(5); let hard = 0, none = 0, moved = 0;
  for (let k = 0; k < 160; k++) {
    // 판을 몇 차례 굴려 물이 든 지도를 만든 다음, 손에 서너 장만 남긴다
    const id = ids[k % 4], S = MG.deal(id, k * 97 + 3); for (let t = 0; t < 2 + k % 3; t++) { const w = t % 2 ? 'B' : 'A', p = MG.best(S.loc, w, id, false); if (p) MG.apply(S, w, p); else MG.draw(S, w, 2); }
    const loc = S.loc.map(v => v === 'B' || v === 'A' ? 'D' : v), on = T.filter(t => loc[t.i] === 'R' || loc[t.i] === 'P'); if (on.length > 11) on.slice(0).forEach(t => { const c = MG.check(loc, id); if (T.filter(q => loc[q.i] === 'R' || loc[q.i] === 'P').length > 11) { if (loc[t.i] === 'P' && c.ponds[t.e].on.length > MG.map(id).pond) loc[t.i] = 'D'; else if (loc[t.i] === 'R') D.at[t.r].forEach(i => { if (loc[i] === 'R') loc[i] = 'D'; }); } });
    if (T.filter(q => loc[q.i] === 'R' || loc[q.i] === 'P').length > 13) continue; ok(slow(loc, id).ok, '만든 지도에 물이 들어 있다 ' + k); MG.mix(T.filter(t => loc[t.i] === 'D').map(t => t.i), rnd).slice(0, 3 + k % 3).forEach(i => { loc[i] = 'A'; });
    const want = brute(loc, id), p = MG.best(loc, 'A', id, false); eq(p ? p.n : 0, want, `${id} ${k}: 가장 많이 놓는 수`); if (!p) { none++; eq(MG.fix(loc, 'A', id), [], '옮길 것도 없다'); continue; }
    const L = play(loc, p.moves); ok(slow(L, id).ok, `${id} ${k}: 그 길로 두면 모든 강과 못에 물이 든다`); eq(T.filter(t => loc[t.i] === 'A' && L[t.i] !== 'A').length, p.n, '놓은 수'); if (p.moves.some(m => m.from !== 'A')) moved++; if (MG.plain(loc, 'A', id) === null) hard++;
  }
  ok(moved >= 5 && hard >= 5 && none >= 5, `지도의 패를 옮겨야 하는 판 ${moved} · 손만으로는 못 놓는 판 ${hard} · 아예 못 놓는 판 ${none} 이 다 나온다`); }
// 손만으로 놓는 길(하수): 지도의 패는 안 건드린다
for (let k = 0; k < 120; k++) { const id = ids[k % 4], S = MG.deal(id, k * 31 + 9); for (let t = 0; t < 3; t++) { const w = t % 2 ? 'B' : 'A', p = MG.plain(S.loc, w, id); if (!p) { MG.draw(S, w, 1); continue; } ok(p.moves.every(m => m.from === w), '제 손에서만 나온다'); ok(p.n <= MG.best(S.loc, w, id, false).n, '가장 좋은 길보다 많이 놓지는 못한다'); MG.apply(S, w, p); ok(slow(S.loc, id).ok, '두고 나면 물이 다 들어 있다'); } }

// ---------- 수문 ----------
D.rx.forEach(x => { const [a, b, c, d] = x.p; for (const [bo, sa] of [[[a, b], [c, d]], [[b, a], [d, c]], [[a, b], [d, c]]]) eq(MG.formula(bo, sa).k, x.k, rxn(x) + ': 짝 안의 차례는 상관없다'); ok(MG.formula([c, d], [a, b]) === null || MG.formula([c, d], [a, b]).k !== x.k, rxn(x) + ': 보와 사를 바꾸면 안 된다'); const o = D.rx.find(q => q.k !== x.k && q.p.slice(2).join() !== x.p.slice(2).join()), z = MG.formula([a, b], o.p.slice(2)); ok(!z || z.k !== x.k, rxn(x) + ': 남의 사혈로는 안 열린다'); eq(MG.formula([a], [c, d]), null, '셋으로는 안 된다'); });
{ let used = 0; for (let k = 0; k < 60; k++) { const S = MG.deal('mun', k * 13 + 1); for (let t = 0; t < 14 && !MG.over(S); t++) { const w = t % 2 ? 'B' : 'A', p = MG.best(S.loc, w, 'mun', true); if (!p) { MG.draw(S, w, 1); continue; } const before = S.loc.slice(); if (p.rx) { used++; ok(p.rx.p.every(i => [w, 'R', 'P'].includes(before[i])) && p.rx.p.some(i => before[i] === w), '제 손과 지도의 패로만, 하나는 제 손에서'); const fx = MG.fix(before, w, 'mun', p.rx.p); ok(fx && slow(play(before, fx, p.rx.p), 'mun').ok, '넷이 빠져도 지도에 물이 든다'); } MG.apply(S, w, p); ok(slow(S.loc, 'mun').ok, '수문을 열고 나서도 물이 다 들어 있다'); eq(before.filter(v => v === w).length - S.loc.filter(v => v === w).length, p.n, '손에서 나간 수'); } } ok(used >= 8, '수문이 열리는 판이 나온다 ' + used);
  ok(MG.best(MG.deal('dul', 1).loc, 'A', 'dul', true) === null || !MG.best(MG.deal('dul', 1).loc, 'A', 'dul', true).rx, '수문이 없는 판에서는 안 연다'); }
// 넷을 빼면 남은 패가 마르는 자리에서는 고치는 길이 없다
{ const loc = T.map(() => 'D'); D.at[0].slice(0, 3).forEach(i => { loc[i] = 'R'; }); eq(MG.fix(loc, 'A', 'dul'), [], '물이 든 지도는 고칠 것이 없다'); eq(MG.fix(loc, 'A', 'dul', [D.at[0][1]]), null, '가운데가 빠지면 못 고친다'); }

// ---------- 한 판을 끝까지: 두 상대끼리 ----------
let games = 0, long = 0; const win = {};
for (const id of ids) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) { let w = 0; const N = id === 'eum' || id === 'yang' ? 60 : 36;
  for (let s = 1; s <= N; s++) {
    const S = MG.deal(id, s * 7919), M = MG.map(id), total = T.filter(t => M.side < 0 || t.yy === M.side).length; eq([MG.hand(S.loc, 'A').length, MG.hand(S.loc, 'B').length, S.deck.length], [M.hand, M.hand, total - M.hand * 2], id + ': 처음 드는 패'); let o = null, t = 0;
    for (; t < 200 && !o; t++) {
      // 앞뒤 자리의 이로움을 없애려고 판마다 먼저 두는 쪽을 바꾼다
      const me = (t + s) % 2 ? 'B' : 'A', foe = me === 'A' ? a : b, flip = me === 'A', loc = flip ? S.loc.map(v => v === 'A' ? 'B' : v === 'B' ? 'A' : v) : S.loc, p = MG.think({ seed: S.seed, t: S.t, loc, map: id }, foe); S.t++; if (p) { const q = Object.assign({}, p, { moves: p.moves }); MG.apply(S, me, q); S.pass = 0; if (p.rx) MG.draw(S, flip ? 'B' : 'A', R.gate); if (!slow(S.loc, id).ok) assert.fail(`${id} ${s} ${t}: 물이 덜 든 채 차례가 끝남`); } else S.pass = MG.draw(S, me, 1).length ? 0 : S.pass + 1;
      const c = {}; S.loc.forEach(v => { c[v] = (c[v] || 0) + 1; }); if ((c.D || 0) !== S.deck.length || T.length - (c[''] || 0) !== total) assert.fail('패의 수가 어긋남'); o = MG.over(S);
    }
    games++; long = Math.max(long, t); ok(o, `${id} ${s}: 판이 끝난다`); if (o.win === 'A') w++; else if (!o.win) w += .5;
  } win[`${id} ${a}<${b}`] = Math.round(w / N * 100); ok(w / N < .46, `${id}: 높은 급이 더 잘 이긴다 (${a} 가 ${b} 에게 ${Math.round(w / N * 100)}%)`); }
eq(MG.deal('mun', 42), MG.deal('mun', 42), '같은 씨앗이면 같은 판'); ok(JSON.stringify(MG.deal('mun', 42).deck) !== JSON.stringify(MG.deal('mun', 43).deck), '씨앗이 다르면 다른 판'); { const S = MG.deal('dul', 9); eq(MG.think(S, 1), MG.think(S, 1), '같은 자리에서는 같은 수'); }
// 끝나는 셈
{ const mk = (a, b, pass) => { const loc = T.map((_, i) => i < a ? 'A' : i < a + b ? 'B' : 'R'); return MG.over({ loc, pass }); }; eq(mk(0, 3, 0), { win: 'A', why: 'out' }, '내가 다 놓음'); eq(mk(3, 0, 0), { win: 'B', why: 'out' }, '상대가 다 놓음'); eq(mk(2, 3, 1), null, '한 번 넘긴 것으로는 안 끝난다'); eq(mk(2, 3, 2), { win: 'A', why: 'stuck' }, '둘 다 못 놓으면 적은 쪽'); eq(mk(4, 3, 2), { win: 'B', why: 'stuck' }, '적은 쪽'); eq(mk(3, 3, 2), { win: '', why: 'stuck' }, '같으면 비김'); }

// ---------- 화면에 쓰는 글과 원문 ----------
{ const app = rd('../src/app.js'), HAN = /[\u3400-\u9fff\uf900-\ufaff]/, cut = (a, b) => app.slice(app.indexOf(a) + a.length, app.indexOf(b, app.indexOf(a))), RV = vm.runInNewContext('(' + cut('const RIVER = ', ';\nObject.keys(RIVER)') + ')'), C = vm.runInNewContext('(' + cut('const CLASSIC = ', ';\nconst riverQ') + ')'), han = s => Array.from(s).filter(c => HAN.test(c)).join(''), kor = s => s.replace(/ /g, '');
  eq(Object.keys(RV).sort(), MG.ROWS.slice().sort(), '강 열둘'); const strip = s => s.replace(/[于於而]/g, '');
  Object.keys(RV).forEach(id => { const [w, k, h, hk] = RV[id], m = mer(id), q = strip(han(h)), three = Array.from(m.full).slice(0, 3).join(''); eq(Array.from(k).length, 2, '강 이름의 독음'); eq(han(h).length, kor(hk).length, m.ko + ': 원문의 글자 수와 독음 수'); ok(q.startsWith((id === 'PC' ? '手心主' : three) + '外合' + w + '內屬' + (m.han)), `${m.ko}: 제 경 · 제 강 · 제 장부가 한 줄에 ${q}`); ok(kor(hk).startsWith((id === 'PC' ? '수심주' : Array.from(m.fko).slice(0, 3).join('')) + '외합') && kor(hk).includes('내속'), m.ko + ': 독음도 같다'); });
  eq(new Set(Object.values(RV).map(v => v[0])).size, 12, '강 이름은 겹치지 않는다'); ok(Object.keys(C).length === 4, '원문 넷'); Object.keys(C).forEach(k => { const q = C[k]; eq(han(q.h).length, kor(q.k).length, `원문 ${k}: 글자 수와 독음 수`); eq(kor(q.book).length, kor(q.bko).length, `원문 ${k}: 책 이름의 독음 수`); });
  const P5 = ['井', '滎', '兪', '經', '合']; eq(D.pos, P5, '자리 이름'); eq(han(C.nan64.h), P5.map((p, c) => `陰${p}${D.el[T[D.at[0][c]].e]}陽${p}${D.el[T[D.at[6][c]].e]}`).join(''), '六十四難과 지도의 오행이 같다'); eq(han(C.chul.h), P5.map((p, c) => `所${'出流注行入'[c]}爲${p}`).join(''), '所出爲井 …의 차례가 지도의 칸 차례');
  // 혈마다 붙는 말: 화면의 함수를 그대로 꺼내 예순 혈 × 두 자리를 다 만들어 본다
  const fn = vm.runInNewContext(`const T = __T, D = __D; ${app.slice(app.indexOf('const six = '), app.indexOf('const lineHTML'))}; ({ clause, PLAIN })`, { __T: T, __D: D }), seen = new Set();
  T.forEach(t => { const r = fn.clause(t.i, 'R'), p = fn.clause(t.i, 'P'); for (const q of [r, p]) { eq(han(q.h).length, kor(q.k).length, t.ko + ': 글자 수와 독음 수'); ok(!/undefined|null/.test(q.h + q.k + q.mean), t.ko + ': 빈 데 없음'); } ok(r.h.endsWith((t.han === '商陽' ? '也' : '') + '爲' + P5[t.c]) && r.h.includes('所' + '出流注行入'[t.c]) && (fn.PLAIN.includes(t.han) ? r.h.length === 4 : r.h.startsWith(Array.from(mer(t.m).full).slice(0, 3).join('') + '脈之')), t.ko + ': ' + r.h); eq(p.h, (t.yy ? '陽' : '陰') + P5[t.c] + D.el[t.e], t.ko + ': ' + p.h); ok(han(C.nan64.h).includes(p.h), t.ko + ': 못의 말은 육십사난에 있는 말'); seen.add(r.h); });
  ok(fn.PLAIN.every(h => T.some(t => t.han === h)) && fn.PLAIN.length === 5, '경의 이름 없이 쓰는 혈 다섯'); ok(seen.size >= 55, '강의 말은 거의 다 다르다 ' + seen.size);
  // Noto Serif KR 은 KS X 1001 의 한자만 있다: 거기에 없는 글자는 Noto Serif TC 를 부르는 줄에 들어 있어야 한다
  const src = rd('../src/index.tpl.html'), kr = new TextDecoder('euc-kr'), has = new Set(); for (let a = 0xCA; a <= 0xFD; a++) for (let b = 0xA1; b <= 0xFE; b++) has.add(kr.decode(new Uint8Array([a, b])).normalize('NFC'));
  const extra = decodeURIComponent((src.match(/text=([%0-9A-F]+)/) || [])[1] || ''), all = new Set(Array.from(app + src + JSON.stringify(DATA) + rd('../src/icons.js') + rd('../src/core.js') + rd('../src/hint.js')).filter(c => HAN.test(c))), miss = [...all].filter(c => !has.has(c) && !extra.includes(c)); eq(miss, [], '글꼴에 없는 한자 ' + encodeURIComponent(miss.join(''))); }
// ---------- 눈에 보이는 묶음 하나씩 ----------
{ const by = h => T.find(t => t.han === h).i, g = (hs, id) => MG.group(hs.map(by), id || 'dul'), lung = ['少商', '魚際', '太淵', '經渠', '尺澤'], gold = ['經渠', '商丘', '關衝', '商陽', '中封'];
  eq(lung.map(h => [T[by(h)].m, T[by(h)].c]), [0, 1, 2, 3, 4].map(c => ['LU', c]), '폐경의 井 · 滎 · 兪 · 經 · 合'); eq(gold.map(h => [T[by(h)].e, T[by(h)].yy, T[by(h)].c]), [[3, 0, 3], [3, 0, 3], [3, 1, 0], [3, 1, 0], [3, 0, 3]], '金 다섯: 음경의 經 셋 · 양경의 井 둘');
  eq([MG.kind([]), MG.kind([by('經渠')]), MG.kind(lung.map(by)), MG.kind(gold.map(by)), MG.kind([by('少商'), by('商丘')])], ['', '1', 'R', 'P', 'X'], '묶음의 갈래');
  eq(g(lung.slice(0, 4)), { k: 'R', ok: true, need: 0, gap: false }, '폐경 넉 장'); eq(g(lung.slice(0, 3)), { k: 'R', ok: true, need: 0, gap: false }, '폐경 석 장'); eq(g(lung.slice(0, 2)), { k: 'R', ok: false, need: 1, gap: false }, '폐경 두 장: 1장 부족'); eq(g(['太淵', '尺澤']), { k: 'R', ok: false, need: 1, gap: true }, '兪와 合: 가운데가 끊김'); eq(g(['少商', '太淵', '經渠', '尺澤']), { k: 'R', ok: false, need: 1, gap: true }, '滎이 빠진 넉 장: 가운데가 끊김');
  eq(g(gold.slice(0, 4)), { k: 'P', ok: true, need: 0, gap: false }, '金 넉 장'); eq(g(gold.slice(0, 3)), { k: 'P', ok: false, need: 1, gap: false }, '열두 강에서 金 석 장: 1장 부족'); eq(g(['經渠', '商丘', '中封'], 'eum'), { k: 'P', ok: true, need: 0, gap: false }, '여섯 강에서는 못이 석 장부터'); eq(g(['經渠']), { k: '1', ok: false, need: 2, gap: false }, '한 장: 2장 부족');
  // 같은 오행이 두 장씩 두 묶음이면: 판 전체의 셈은 넉 장으로 치지만 묶음은 둘 다 덜 됐다
  const loc = T.map(() => 'D'); gold.slice(0, 4).forEach(h => { loc[by(h)] = 'P'; }); ok(MG.check(loc, 'dul').ok, '판 전체의 셈으로는 金 넉 장'); const two = [gold.slice(0, 2), gold.slice(2, 4)].map(q => g(q)); eq(two.map(x => [x.ok, x.need]), [[false, 2], [false, 2]], '두 장씩 두 묶음은 둘 다 2장 부족');
  // 묶음마다 다 됐으면 판 전체의 셈도 늘 된다(거꾸로는 아니다)
  const rnd = MG.rng(41); let full = 0; for (let k = 0; k < 300; k++) { const id = ids[k % 4], M = MG.map(id), pool = MG.mix(T.filter(t => M.side < 0 || t.yy === M.side).map(t => t.i), rnd), melds = [], L = T.map(() => 'D');
    for (let q = 0; q < 5 && pool.length; q++) { const i = pool.pop(), same = rnd() < .5 ? pool.filter(j => T[j].r === T[i].r) : pool.filter(j => T[j].e === T[i].e), t = [i].concat(same.slice(0, 1 + Math.floor(rnd() * 4))); if (melds.some(m => MG.kind(m.concat(t)) !== 'X')) continue; t.slice(1).forEach(j => { pool.splice(pool.indexOf(j), 1); }); melds.push(t); }
    if (!melds.length || !melds.every(t => MG.group(t, id).ok)) continue; full++; melds.forEach(t => t.forEach(i => { L[i] = MG.kind(t) === 'P' ? 'P' : 'R'; })); ok(MG.check(L, id).ok, '묶음이 다 됐으면 판도 된다 ' + k); } ok(full >= 10, '다 된 판이 여럿 나왔다 ' + full); }

// ---------- 첫 연습 두 장면 · 도전판 ----------
{ const by = h => T.find(t => t.han === h).i, on = (S, v) => T.filter(t => S.loc[t.i] === v).map(t => t.han), whole = S => { eq(S.loc.filter(v => 'DABRP'.includes(v) && v).length, 60, '패 예순이 다 있다'); eq(S.loc.filter(v => v === 'D').length, S.deck.length, '쌓인 패의 수'); eq(new Set(S.deck).size, S.deck.length, '쌓인 패에 겹친 것이 없다'); ok(S.deck.every(i => S.loc[i] === 'D'), '쌓인 패의 자리'); };
  eq(MG.SCENES[1].seed, 1127109, '첫 장면은 열두 강 1127109번');
  const S = MG.scene(1); whole(S); eq(on(S, 'R'), ['少商', '魚際', '太淵', '經渠'], '바닥에 폐경 넉 장'); eq([on(S, 'P').length, on(S, 'A').length, on(S, 'B').length, S.deck.length, S.t], [0, 10, 15, 31, 2], '내 손 열 · 사공 열다섯(한 장 뜸) · 쌓인 패 서른하나'); eq(MG.plain(S.loc, 'A', 'dul'), null, '손에 든 패끼리는 낼 것이 없다');
  const b = MG.best(S.loc, 'A', 'dul', false); eq([b.n, b.moves.map(m => [T[m.i].han, m.from, m.to])], [3, [['經渠', 'R', 'P'], ['商丘', 'A', 'P'], ['關衝', 'A', 'P'], ['商陽', 'A', 'P']]], '經渠를 빼 金 넉 장: 석 장을 낸다');
  const L = play(S.loc, b.moves), S2 = Object.assign({}, S, { loc: L }); eq([on(S2, 'R'), on(S2, 'P').sort(), on(S2, 'A').length], [['少商', '魚際', '太淵'], ['經渠', '商丘', '關衝', '商陽'].sort(), 7], '성공: 폐경 석 장 · 金 넉 장 · 손패 일곱'); ok(MG.check(L, 'dul').ok && MG.group(on(S2, 'R').map(by), 'dul').ok && MG.group(on(S2, 'P').map(by), 'dul').ok, '두 묶음이 다 됐다'); eq(L.filter(v => v).length, 60, '겹치거나 빠진 패가 없다');
  eq(['經渠', '商丘'].map(h => [T[by(h)].yy, T[by(h)].c]).concat(['關衝', '商陽'].map(h => [T[by(h)].yy, T[by(h)].c])), [[0, 3], [0, 3], [1, 0], [1, 0]], '陰經의 經金 두 장 · 陽經의 井金 두 장');
  eq(JSON.stringify(MG.scene(1)), JSON.stringify(S), '같은 장면은 늘 같다(취소하면 폐경 넉 장 · 손패 열 장으로)');
  const Z = MG.scene(2); whole(Z); eq(on(Z, 'P').sort(), ['經渠', '商丘', '關衝', '商陽', '中封'].sort(), '둘째 장면: 상대가 만든 金 다섯 장'); eq(on(Z, 'A').sort(), ['太淵', '尺澤', '少府', '大陵', '陰谷', '陽輔', '後谿'].sort(), '둘째 장면의 손패 일곱'); eq([on(Z, 'R').length, on(Z, 'B').length, S.deck.length > 0], [0, 9, true], '상대 손 아홉'); eq(MG.plain(Z.loc, 'A', 'dul'), null, '둘째 장면도 손만으로는 낼 것이 없다');
  const c = MG.best(Z.loc, 'A', 'dul', false); eq([c.n, c.moves.map(m => [T[m.i].han, m.from, m.to]).sort()], [2, [['經渠', 'P', 'R'], ['太淵', 'A', 'R'], ['尺澤', 'A', 'R']].sort()], '經渠를 꺼내 太淵 · 尺澤과 잇는다'); const LZ = play(Z.loc, c.moves); eq([T.filter(t => LZ[t.i] === 'R').map(t => t.han), T.filter(t => LZ[t.i] === 'P').length], [['太淵', '經渠', '尺澤'], 4], '肺經의 兪 · 經 · 合 · 金 넉 장'); ok(MG.check(LZ, 'dul').ok, '둘째 장면의 답도 된다'); eq(MG.scene(3), null, '장면은 둘');
  // 도전판: 제 손만으로는 낼 것이 없고, 다시 짜면 둘 이상. 같은 씨면 같은 판
  let moved = 0, most = 0; for (let k = 1; k <= 60; k++) { const P = MG.puzzle(k * 104729); ok(P, '도전판이 나온다 ' + k); whole(P.S); eq(MG.plain(P.S.loc, 'A', 'dul'), null, '도전판 ' + k + ': 손만으로는 낼 것이 없다'); const q = MG.best(P.S.loc, 'A', 'dul', false); eq([q.n, q.n >= 2], [P.n, true], '도전판 ' + k + ': 다시 짜면 둘 이상'); ok(MG.check(P.S.loc, 'dul').ok && !MG.over(P.S), '도전판의 바닥은 다 된 채로 시작한다'); ok(q.moves.some(m => m.from !== 'A'), '바닥의 패를 옮겨야 한다'); const LP = play(P.S.loc, q.moves); ok(MG.check(LP, 'dul').ok, '도전판의 답도 된다'); moved += q.moves.filter(m => m.from !== 'A').length; most = Math.max(most, q.n); if (k <= 6) eq(JSON.stringify(MG.puzzle(k * 104729).S), JSON.stringify(P.S), '같은 씨면 같은 도전판'); }
  ok(moved >= 60 && most >= 3, `도전판 예순: 옮긴 바닥 패 ${moved} · 가장 많이 낸 수 ${most}`); }
console.log(`core ok · 확인 ${n}개 · 가상으로 둔 판 ${games}개(가장 긴 판 ${long}차례) · 낮은 급이 이긴 % ${Object.keys(win).map(k => k + ' ' + win[k]).join(' · ')}`);
