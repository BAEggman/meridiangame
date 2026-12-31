// 규칙 검사(화면 없이 · 2초쯤): node test/core.test.cjs
//   사암 표와 맞대기 · 모양 · 놓기와 지우기 · 조각 나누기 · 이름 가리기 · 마지막 한 땀 · 적어 두기
const assert = require('assert'), { JB, DATA } = require('./load.cjs')(), { MER, PT, RX, KIND, N } = JB, ok = (n, f) => { f(); console.log('✓ ' + n); };
const yin = DATA.rx.filter(r => MER[r.m].yy === 0), blank = (six, g) => { const S = JB.make(g > 0 ? 1 : 2, { seed: 1, bare: true, six }); return S; };

ok('제자리에 놓으면 사암 표의 처방과 네 혈이 차례까지 같다(음경 열둘)', () => {
  const seen = new Set(); let n = 0;
  for (const six of ['HT', 'PC']) for (const k of ['jg', 'sg']) JB.PUT[k].filter(p => p.home).forEach(p => { const S = blank(six, KIND[k].g), rx = JB.rxAt(S, k, p.r, p.c), t = RX[rx.key]; assert.deepStrictEqual(Array.from(rx.p), Array.from(t.p), rx.key); assert.strictEqual(rx.m, t.m); seen.add(rx.key); n++; });
  assert.strictEqual(seen.size, yin.length); assert.strictEqual(seen.size, 12); assert(n >= 20);
});
ok('제자리가 아닌 곳에서는 처방이 되지 않는다', () => { for (const k of ['jg', 'sg']) JB.PUT[k].forEach(p => { const S = blank('HT', KIND[k].g), cs = p.cs.map(([r, c]) => JB.ptAt(S, r, c)), real = yin.some(t => t.g === KIND[k].g && t.p.every((x, i) => x === cs[i])); assert.strictEqual(!!JB.rxAt(S, k, p.r, p.c), p.home); if (!p.home) assert(!real, `${k} ${p.r},${p.c} 는 처방인데 제자리가 아니라고 함`); }); });
ok('금칸은 저마다의 本穴이다(간 木 · 심 火 · 비 土 · 폐 金 · 신 水)', () => { const S = blank('PC', 1); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (JB.gold(r, c)) { const P = PT[JB.ptAt(S, r, c)]; assert.strictEqual(P.el, MER[P.m].el); assert(MER[P.m].lend, P.ko); } });
ok('정격은 어미를 보하고 관을 사하고, 승격은 관을 보하고 자식을 사한다', () => { const kid = [1, 2, 3, 4, 0], beat = [2, 3, 4, 0, 1]; yin.forEach(t => { const e = MER[t.m].el, [a, b, x, y] = t.p.map(p => PT[p].el); assert(a === b && x === y); if (t.g > 0) { assert.strictEqual(kid[a], e); assert.strictEqual(beat[x], e); } else { assert.strictEqual(beat[a], e); assert.strictEqual(x, kid[e]); } }); });
ok('외우는 문장에 네 혈이 하나씩 다 들어 있다', () => yin.forEach(t => { const ks = t.say.filter(x => x[1] !== undefined).map(x => x[1]).sort(); assert.deepStrictEqual(Array.from(ks), [0, 1, 2, 3], t.m + t.g); }));

ok('놓은 뒤의 판이 힌트가 셈한 판과 같다 · 받은 셋은 늘 다 놓을 수 있다(3,000수)', () => {
  const rnd = JB.rng(77); let puts = 0, rx = 0, line = 0;
  for (let g = 0; puts < 3000; g++) {
    const S = JB.make([0, 3, 4, 1, 2][g % 5], { seed: g });
    for (let t = 0; t < 90 && !S.over; t++) {
      if (S.hand.filter(Boolean).length === 3) assert(JB.solvable(S, S.hand.map(h => h.k)), '못 놓는 셋을 줌');
      const ls = []; S.hand.forEach((h, i) => h && JB.PUT[h.k].forEach(p => { if (JB.can(S, h.k, p.r, p.c)) ls.push([i, p, h.k]); })); if (!ls.length) { if (!JB.sweep(S)) break; assert(S.b.every(x => !x)); continue; }
      const homes = ls.filter(x => x[1].home), [i, p, k] = homes.length && rnd() < .6 ? homes[Math.floor(rnd() * homes.length)] : ls[Math.floor(rnd() * ls.length)], [lo, hi] = JB.bits(S), want = JB.after(S, lo, hi, p), L = JB.look(S, k, p.r, p.c), out = JB.put(S, i, p.r, p.c); puts++;
      assert.deepStrictEqual(Array.from(JB.bits(S)), [want.lo, want.hi]); assert.deepStrictEqual([L.rows, L.cols, L.mine], [out.rows, out.cols, out.mine]); assert.strictEqual(!!out.rx, p.home); if (out.rx) { rx++; out.mine.forEach(r => { for (let c = 0; c < N; c++) assert(!S.b[r * 8 + c]); }); } line += out.rows.length + out.cols.length;
      assert(S.score >= 0 && S.hand.length === 3);
    }
  }
  assert(rx > 200 && line > 60, `${rx} ${line}`); console.log(`    처방 ${rx} · 꽉 찬 줄 ${line}`);
});
ok('글쇠 · 컨트롤러로 어느 제자리에서든 열려 있는 모든 제자리로 갈 수 있다', () => { const rnd = JB.rng(3), key = h => h.r + ',' + h.c; for (let t = 0; t < 400; t++) { const S = blank('HT', 1); if (t) for (let i = 0; i < 64; i++) if (rnd() < t / 1600) S.b[i] = { sg: 0 }; for (const k of ['jg', 'sg']) { const all = JB.homes(S, k); all.forEach(from => { const seen = new Set([key(from)]), todo = [from]; while (todo.length) { const h = todo.pop(); for (let d = 1; d < 5; d++) { const n = JB.hop(S, k, h, d); if (n && !seen.has(key(n))) { seen.add(key(n)); todo.push(n); } } } assert.strictEqual(seen.size, all.length, `${k} ${key(from)}`); }); } } });
ok('못 놓는 자리 · 빈손 · 물음이 떠 있는 동안에는 안 놓인다', () => { const S = JB.make(1, { seed: 2, bare: true }); S.hand = [{ k: 'p1_0', hue: 0, id: 1 }, { k: 'p1_0', hue: 0, id: 2 }, null]; assert(JB.put(S, 0, 0, 0)); assert.strictEqual(JB.put(S, 1, 0, 0), null); assert.strictEqual(JB.put(S, 2, 1, 1), null); assert.strictEqual(JB.put(S, 1, 0, 9), null); });
ok('심포 줄: 간 · 비 처방은 그대로이고, 심포 처방은 심의 줄을 안 지운다', () => { const S = blank('PC', 1); S.hand = [{ k: 'jg', hue: 0, id: 1 }, null, null]; for (let c = 0; c < 4; c++) S.b[8 + c] = S.b[48 + c] = { sg: 0, gd: 0, hue: 0, id: 9 }; const out = JB.put(S, 0, 4, 4); assert.strictEqual(out.rx.key, 'PC+'); assert.deepStrictEqual(Array.from(out.mine), [6]); assert(S.b[8] && !S.b[48]); });

ok('마지막 한 땀: 답은 셋 가운데 하나이고 나머지 둘은 그 처방의 혈이 아니다', () => {
  const st = {}, M = JB.memory(st, () => 'none'), seen = new Set(); for (let i = 0; i < 400; i++) { const g = i % 2 ? 1 : -1, S = blank(i % 3 ? 'HT' : 'PC', g), ps = JB.PUT[g > 0 ? 'jg' : 'sg'].filter(p => p.home), p = ps[i % ps.length]; S.rnd = JB.rng(i); const rx = JB.rxAt(S, g > 0 ? 'jg' : 'sg', p.r, p.c), q = JB.askFor(S, M, rx, -1); assert(q && q.list.length === 3 && new Set(q.list).size === 3 && q.list.includes(q.p) && rx.p.includes(q.p)); assert(q.list.filter(x => rx.p.includes(x)).length === 1); assert.strictEqual(rx.p[q.j], q.p); assert(q.list.every(x => JB.USED.includes(x))); seen.add(q.list.indexOf(q.p)); }
  assert.strictEqual(seen.size, 3);
  const S = blank('HT', 1), rx = JB.rxAt(S, 'jg', 1, 1); assert.strictEqual(JB.askFor(S, JB.memory({}, () => 'all'), rx), null); assert.strictEqual(JB.askFor(S, JB.memory({}, () => 'auto'), rx), null);
});
ok('맞히면 보한 칸 · 사한 칸의 세로줄도 지워지고, 틀려도 처방은 된다', () => {
  for (const right of [true, false]) { const S = JB.make(1, { seed: 3, bare: true }), M = JB.memory({}, () => 'none'); S.hand = [{ k: 'jg', hue: 0, id: 1 }, { k: 'p1_0', hue: 0, id: 2 }, null]; S.b[7 * 8 + 1] = S.b[7 * 8 + 2] = S.b[63] = { sg: 0, gd: 0, hue: 0, id: 9 }; const a = JB.put(S, 0, 1, 1, rx => JB.askFor(S, M, rx, -1)); assert(a.ask && S.ask && S.b[9]); assert.strictEqual(JB.put(S, 1, 0, 0), null); const out = JB.answer(S, right); assert.strictEqual(out.rx.key, 'LU+'); assert.strictEqual(!!S.b[57], !right); assert.strictEqual(!!S.b[58], !right); assert(S.b[63] && !S.b[9]); assert.strictEqual(S.got['LU+'], 1); assert.strictEqual(S.missed, right ? 0 : 1); }
});
ok('이름 가리기: 세 번 보면 반, 맞히면 다, 틀리거나 오래 쉬면 돌아온다', () => {
  const DAY = 864e5, st = {}; let mode = 'auto', now = 1e12; const M = () => JB.memory(st, () => mode, now), p = 17; assert.strictEqual(M().lv(p), 0); M().see(p); M().see(p); assert.strictEqual(M().lv(p), 0); M().see(p); assert.strictEqual(M().lv(p), 1); M().hit(p); assert.strictEqual(M().lv(p), 2); now += 13 * DAY; assert.strictEqual(M().lv(p), 1); now -= 13 * DAY; M().miss(p); assert.strictEqual(M().lv(p), 1); M().miss(p); assert.strictEqual(M().lv(p), 0);
  M().hit(p); mode = 'all'; assert.strictEqual(M().lv(p), 0); M().see(p); mode = 'auto'; assert.strictEqual(M().lv(p), 2, '다 보임으로 논다고 쌓은 것이 지워지면 안 된다'); mode = 'none'; assert.strictEqual(M().lv(5), 2);
});
ok('단 넷은 끝나고, 「끝없이」는 다 모으면 새 조각보가 된다', () => {
  for (const st of [1, 2, 3, 4]) { const S = JB.make(st, { seed: 40 + st }); for (let t = 0; t < 400 && !S.over; t++) { const b = JB.tip(S); if (!b) { JB.sweep(S); continue; } assert(JB.put(S, b.i, b.r, b.c)); } assert(S.won, '단 ' + st); assert.strictEqual(JB.left(S).length, 0); }
  const S = JB.make(0, { seed: 9 }); S.need.slice(1).forEach(k => { S.got[k] = 1; }); S.b.fill(null); S.hand = [{ k: 'jg', hue: 0, id: 1 }, { k: 'p1_0', hue: 0, id: 2 }, null]; const out = JB.put(S, 0, 3, 3); assert(out.sheet && S.sheets === 1 && S.six === 'PC' && !S.over && JB.left(S).length === 10);
});
ok('하던 판을 적었다가 되살리면 그대로이고, 깨진 것은 안 되살린다', () => { const S = JB.make(4, { seed: 8 }); for (let i = 0; i < 9; i++) { const b = JB.tip(S); if (b) JB.put(S, b.i, b.r, b.c); } const o = JSON.parse(JSON.stringify(JB.pack(S))), T = JB.wake(o); assert.deepStrictEqual(JB.pack(T), JB.pack(S)); assert(JB.tip(T)); T.b[0] = { sg: 1 }; assert.notDeepStrictEqual(T.b, S.b); [{}, { stage: 9 }, Object.assign({}, o, { b: [] }), Object.assign({}, o, { hand: [null, null, null] }), Object.assign({}, o, { hand: [{ k: 'zz' }] })].forEach(x => assert.strictEqual(JB.wake(x), null)); });
console.log('모두 통과');
