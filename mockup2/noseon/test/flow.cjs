// 브라우저 없이 도는 화면 흐름 검사: node test/flow.cjs
// 화면 틀(DOM)을 흉내 낸 빈 껍데기 위에서 app.js 를 그대로 돌려, 다섯 판을 처음부터 끝까지 풀고(틀리기 · 귀띔 · 도감 포함)
// 그려진 글(노선도 · 보기 · 카드 · 장부 · 끝 창)에 빠진 값(undefined · NaN)이 없는지, 단추마다 이름(data-k)이 있는지 본다.
// 자리 · 크기 · 컨트롤러로 닿는지는 브라우저가 있어야 하므로 test/ui.cjs 가 본다.
const fs = require('fs'), path = require('path'), vm = require('vm');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const cl = () => { const s = new Set(); return { add: (...k) => k.forEach(x => s.add(x)), remove: (...k) => k.forEach(x => s.delete(x)), toggle: (k, on) => { if (on === undefined ? !s.has(k) : on) s.add(k); else s.delete(k); }, contains: k => s.has(k) }; };
const el = id => ({ id, innerHTML: '', textContent: '', hidden: false, disabled: false, dataset: {}, style: { setProperty() {} }, className: '', scrollTop: 0, classList: cl(), firstChild: {}, children: [], isConnected: true, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), focus() {}, setAttribute() {}, addEventListener() {} });
const els = {}, on = {}, $ = id => els[id] || (els[id] = el(id));
['scrGame', 'ov', 'dualNote'].forEach(id => { $(id).hidden = true; });
const log = { ask: [], hint: [], show: [], end: [], begin: [] }, store = {};
Object.assign(globalThis, {
  window: globalThis, location: { search: '?fast=1&lv=2' }, innerWidth: 1024, innerHeight: 640,
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
  document: { getElementById: $, querySelector: () => el('q'), querySelectorAll: () => [], addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); }, body: { classList: cl(), dataset: {} }, documentElement: { classList: cl() }, activeElement: null },
  GR: { bits: { H: () => ({}), G: () => ({}), U: () => ({}) } },
  JU: { fast: true, FEEL: {}, play() {}, feel() {}, unlock() {}, enter() {}, shake() {}, punch() {}, burst() {}, note: i => 196 * i },
  PD: { init(c) { this.cfg = c; }, sync() {}, note() {}, held: () => false },
  DS: { init() {}, go() {} },
  ST: { begin: (g, o) => log.begin.push([g, o]), ask: o => log.ask.push(o), hint: s => log.hint.push(s), show: x => log.show.push(x), end: (o, p) => log.end.push([o, p]), open: () => false, input() {} },
});
for (const f of ['data.js', 'core.js', 'feel.js', 'art.js', 'app.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const { G, DATA, CORE } = globalThis.NS, NS = globalThis.NS;
const clean = (s, where) => ok(!/undefined|NaN|\[object|null(?![\w-])/.test(s), `${where}: 빠진 값 ${(s.match(/.{0,40}(undefined|NaN|\[object|null).{0,20}/) || [''])[0]}`);
const keys = s => [...s.matchAll(/<button\b[^>]*>/g)].map(m => m[0]).filter(b => !/\bdisabled\b/.test(b)).map(b => (b.match(/data-k="([^"]+)"/) || [])[1]);
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), flat = s => s.replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/⁺/g, '+').replace(/⁻/g, '−');
const key = (k, extra) => on.keydown.forEach(f => f(Object.assign({ key: k, preventDefault() {} }, extra)));

// 1) 첫 화면: 판 다섯 · 연습판만 열림
ok(G.mode === 'title' && (els.stages.innerHTML.match(/class="stage/g) || []).length === 5, '첫 화면: 판 다섯');
ok(/data-k="sg1"(?![^>]*disabled)/.test(els.stages.innerHTML) && (els.stages.innerHTML.match(/disabled/g) || []).length === 4, '연습판만 열려 있다'); clean(els.stages.innerHTML, '첫 화면');
// 2) 판마다 끝까지. 첫 물음에서 한 번 틀리고, 둘째 물음에서는 귀띔을 본다
let rounds = 0;
for (const st of DATA.STAGES) {
  NS.begin(st.id); ok(G.mode === 'play' && G.st === st && els.scrGame.hidden === false, `${st.id}판 시작`);
  ok(log.begin.some(([g, o]) => g === 'noseon' && o.n === st.id), `${st.id}판: 통계에 판을 연다`);
  if (st.practice) ok(G.guide && /class="st[^"]*guide/.test(els.mapBox.innerHTML) && /화살표/.test(els.said.innerHTML), '연습판: 화살표와 말로 따라 한다');
  st.rounds.forEach((r, i) => {
    rounds++; ok(G.r === r && !G.solved, `${r.id}: 물음이 선다`);
    clean(els.mapBox.innerHTML + els.q.innerHTML + els.mk.innerHTML + els.chs.innerHTML + els.led.innerHTML, `${r.id} 화면`);
    const ks = keys(els.mapBox.innerHTML + els.chs.innerHTML); ok(ks.every(Boolean), `${r.id}: 이름 없는 단추`);
    if (r.type === 'pick') { const can = CORE.cands(r); ok(can.every(c => ks.includes('st-' + c)) && ks.filter(k => k.startsWith('st-')).length === can.length, `${r.id}: 누를 수 있는 역 ${can.length}`); }
    else ok(r.ch.every((c, j) => ks.includes('ch' + j)), `${r.id}: 보기 ${r.ch.length}`);
    if (r.mk) ok(r.mk.every(([m]) => els.mk.innerHTML.includes(DATA.map(r.map).m[m].n)), `${r.id}: 검사표`);
    if (i === 0) {      // 틀리기
      const w = G.tally.wrong;
      if (r.type === 'pick') { const x = CORE.cands(r).find(c => !r.ans.includes(c)); NS.pick(x); } else NS.choose(r.ans === 0 ? 1 : 0);
      ok(G.tally.wrong === w + 1 && !G.solved && /class="bad"/.test(els.said.innerHTML) && /✗/.test(els.said.innerHTML), `${r.id}: 틀리면 까닭 한 줄`); clean(els.said.innerHTML, `${r.id} 틀린 글`);
      ok(log.ask.some(a => a.wrong && a.wrong[0][0] === 'ns:' + r.id), `${r.id}: 틀림이 통계로`);
      if (r.mk) ok(/검사표는/.test(els.said.innerHTML), `${r.id}: 그 역을 닫았을 때와 검사표의 차이를 말한다`);
    }
    if (i === 1) { const h = G.tally.help; NS.hint(); ok(G.helped && G.tally.help === h + 1 && /귀띔/.test(els.said.innerHTML), `${r.id}: 귀띔`); }
    if (r.type === 'pick') r.ans.forEach(a => NS.pick(a)); else NS.choose(r.ans);
    ok(G.solved && /핵심직관/.test(els.card.innerHTML) && plain(els.card.innerHTML).includes(flat(r.card.k)) && /data-k="next"/.test(els.card.innerHTML), `${r.id}: 풀면 핵심직관 카드와 다음 단추`);
    clean(els.card.innerHTML + els.mapBox.innerHTML + els.led.innerHTML, `${r.id} 풀린 화면`);
    if (r.mk || r.cut) ok(/lv-up/.test(els.mapBox.innerHTML) && /lv-down/.test(els.mapBox.innerHTML), `${r.id}: 풀리면 닫힌 곳 앞이 쌓이고(↑) 뒤가 빈다(↓)`);
    if (r.mk) ok(/class="(st|pwr)[^"]*\bcut\b/.test(els.mapBox.innerHTML), `${r.id}: 닫힌 곳 표시`);
    ok(log.ask.some(a => a.right && a.right[0][0] === 'ns:' + r.id), `${r.id}: 맞힘이 통계로`);
    if (r.id === 'g4') ok(/순 ATP <b>\+2<\/b> · NADH <b>\+2<\/b>/.test(els.led.innerHTML), '해당 장부: 순 ATP +2 · NADH +2');
    if (r.id === 'a4') ok(/순 ATP <b>0<\/b>/.test(els.led.innerHTML) && /skip/.test(els.led.innerHTML), 'a4 장부: PGK 몫이 빠져 순 0');
    if (r.id === 'a3') ok(/<table class="ledger">/.test(els.led.innerHTML), 'a3: 포도당 장부 표');
    if (r.id === 'a5') ok(/1-비소-3-PG/.test(els.mapBox.innerHTML), 'a5: 풀리면 비소산염 우회로가 보인다');
    key('n');
  });
  ok(G.mode === 'end' && G.ovId === 'end' && /판을 풀었습니다/.test(els.ovBody.innerHTML) && (els.ovBody.innerHTML.match(/class="star( on)?"/g) || []).length === 3, `${st.id}판: 끝 창과 별`);
  clean(els.ovBody.innerHTML, `${st.id}판 끝 창`);
  ok(NS.db().clear[st.id] && NS.db().clear[st.id].stars <= 2, `${st.id}판: 별이 남는다(틀림 · 귀띔이 있어 둘 이하) ${JSON.stringify(NS.db().clear[st.id])}`);
  ok(log.end.some(([o]) => o === 'clear'), `${st.id}판: 통계에 끝`);
  if (st.id === 1) { NS.title(); ok(!/disabled/.test(els.stages.innerHTML), '연습판을 풀면 모든 판이 열린다'); }
}
// 3) 실수 없이 푼 판은 별 셋(시간 안)
{ NS.begin(4); for (const r of G.st.rounds) { if (r.type === 'pick') r.ans.forEach(a => NS.pick(a)); else NS.choose(r.ans); NS.next(); } ok(NS.db().clear[4].stars === 3, '4판: 틀림 · 도움 없이 빨리 풀면 별 셋'); }
// 4) 도감 · 놀이법 · 그만
{ NS.title(); NS.test.book(); ok(G.ovId === 'book' && (els.ovBody.innerHTML.match(/class="kcard"/g) || []).length + (els.ovBody.innerHTML.match(/class="kcard hot"/g) || []).length === rounds, `도감: 카드 ${rounds}장이 모두 모였다`); clean(els.ovBody.innerHTML, '도감');
  NS.begin(2); const h = G.tally.help; NS.test.book(); ok(G.helped && G.tally.help === h + 1 && log.hint.includes('도감'), '판 중에 도감을 펴면 도움으로 센다'); key('Escape'); ok(G.ovId === '' && els.ov.hidden, 'Esc 로 도감을 닫는다');
  NS.pick('cps'); key('Escape'); ok(G.ovId === 'quit', '하던 판에서 Esc: 그만둘지 묻는다'); key('Escape'); ok(G.ovId === '' && G.mode === 'play', '다시 Esc: 이어 한다');
  NS.test.how(); ok(G.ovId === 'how' && /2.5/.test(els.ovBody.innerHTML), '놀이법에 ATP 환산 관행을 밝힌다'); key('Escape'); }
// 5) 자판: 숫자로 보기 고르기 · H 귀띔 · N 다음
{ NS.begin(5); const r = G.r; key('h'); ok(G.helped, 'H 로 귀띔'); key(String(r.ans + 1)); ok(G.solved, '숫자로 보기를 고른다'); key('n'); ok(G.r === G.st.rounds[1], 'N 으로 다음 물음'); }
// 6) 저장
{ const s = JSON.parse(store['noseon.v1']); ok(s.clear[1] && s.seen.g1 && typeof s.miss === 'object', '저장: localStorage noseon.v1 (푼 판 · 본 카드 · 자주 틀린 것)'); ok(Object.keys(s.miss).length >= 1, '자주 틀린 물음이 남는다 ' + JSON.stringify(s.miss)); }
// 7) 그림: 모든 노선 · 모든 상태 · 작은 그래프
for (const id of Object.keys(DATA.MAPS)) { const M = DATA.map(id), all = new Set(CORE.stations(M).concat(Object.keys(M.p || {}))), lv = CORE.flow(id, [CORE.stations(M)[1]]); const s = ART.board(M, { lv, cut: new Set([CORE.stations(M)[1]]), show: Object.keys(M.alt || {}), can: all, picked: new Set([CORE.stations(M)[0]]), tk: {}, mk: {} }); clean(s, '노선 ' + id); ok((s.match(/<button/g) || []).length === all.size, `노선 ${id}: 단추 ${all.size}`); }
for (const g of ['comp', 'non', 'unc']) clean(ART.thumb('lb', g), '작은 그래프 ' + g); for (const g of ['right', 'down', 'left']) clean(ART.thumb('dr', g), '작은 그래프 ' + g);
for (const r of DATA.STAGES[3].rounds) { clean(ART.kin(r, false), r.id + ' 장면'); clean(ART.kin(r, true), r.id + ' 장면(풀림)'); }
// 8) 어림 겹침: 판 너비 620px 에서 역(동그라미 28px · 이름표 글 11px · 폭 92px, 표가 붙으면 한 줄 더) · 구간 이름 · 끝 이름표의 상자를 viewBox 단위로 어림해 서로 덮지 않는지 본다
{ const U = 1000 / 620, R = 14 * U, FS = 11 * U, LH = FS * 1.15, W = 92 * U, tw = ART.tw;
  const wrap = s => { const out = []; let cur = ''; for (const x of s.split(' ')) { const t = cur ? cur + ' ' + x : x; if (tw(t, FS) > W && cur) { out.push(cur); cur = x; } else cur = t; } return out.concat(cur ? [cur] : []); };
  const lap = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2;
  for (const id of Object.keys(DATA.MAPS)) {
    const M = DATA.map(id), boxes = [], tkOn = DATA.STAGES.some(s => s.rounds.some(r => r.map === id && (r.tk || r.skip)));
    const add = (who, x0, y0, x1, y1) => boxes.push([who, [x0, y0, x1, y1]]);
    for (const e of CORE.stations(M)) { const E = M.e[e], [x, y] = E.at, lines = wrap(E.n), tk = tkOn && E.tk && !(id === 'tca' && e === 'pdh') ? 19 * U : 0, lw = Math.max(...lines.map(l => tw(l, FS))) + 6, lh = lines.length * LH + 2 + tk, lab = E.lab || 's';
      add(e + '●', x - R, y - R, x + R, y + R);
      if (lab === 'n') add(e, x - lw / 2, y - R - 3 - lh, x + lw / 2, y - R - 3); else if (lab === 'e') add(e, x + R + 4, y - lh / 2, x + R + 4 + lw, y + lh / 2); else if (lab === 'w') add(e, x - R - 4 - lw, y - lh / 2, x - R - 4, y + lh / 2); else add(e, x - lw / 2, y + R + 3, x + lw / 2, y + R + 3 + lh); }
    for (const p in M.p || {}) { const P = M.p[p], [x, y] = P.at, lw = tw(P.n, FS) + 6; add(p + '◆', x - R, y - R, x + R, y + R); if ((P.lab || 'e') === 'e') add(p, x + R + 4, y - LH / 2, x + R + 4 + lw, y + LH / 2); else add(p, x - lw / 2, y + R + 3, x + lw / 2, y + R + 3 + LH); }
    for (const ln of M.ln) { const [m, pts, o = {}] = ln, name = M.m[m].n;
      if (o.pill) { const [x, y] = o.pill === 'a' ? pts[0] : pts[pts.length - 1], w = tw(name, 19) + 22; add('「' + m + '」', x - w / 2, y - 17, x + w / 2, y + 17); continue; }
      const L = (() => { if (o.lab) return o.lab; if (o.in && M.ctr) { const [a, c] = pts, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, dx = M.ctr[0] - mx, dy = M.ctr[1] - my, l = Math.hypot(dx, dy); return [mx + dx / l * o.in, my + dy / l * o.in + 6, 'middle']; } let best = 0, at; for (let i = 1; i < pts.length; i++) { const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (len > best) { best = len; at = [pts[i - 1], pts[i]]; } } const [a, c] = at; return a[1] === c[1] ? [(a[0] + c[0]) / 2, a[1] - 16, 'middle'] : [a[0] + 16, (a[1] + c[1]) / 2 + 6, 'start']; })();
      const [x, y, an] = L, w = tw(name, 18), x0 = an === 'middle' ? x - w / 2 : an === 'start' ? x : x - w; add('「' + m + '」', x0, y - 15, x0 + w, y + 3); }
    const hits = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, A] = boxes[i], [b, B] = boxes[j]; if (a.replace(/[●◆]/, '') === b.replace(/[●◆]/, '')) continue; if (lap(A, B)) hits.push(a + '×' + b); }
    ok(!hits.length, `어림 겹침 ${id}: ${hits.slice(0, 6).join(' · ')}`);
    ok(boxes.every(([, B]) => B[0] >= -4 && B[2] <= 1004 && B[1] >= -4 && B[3] <= M.h + 4), `어림 ${id}: 판 밖으로 ${boxes.filter(([, B]) => !(B[0] >= -4 && B[2] <= 1004 && B[1] >= -4 && B[3] <= M.h + 4)).map(([w]) => w).join(' ')}`);
  } }
console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
