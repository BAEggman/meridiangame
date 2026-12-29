// 보통 · 어려움의 판(src/hard.js)과 통째로 찍기의 셈.   node test/hard.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const box = vm.createContext({ console }); for (const f of require('./src.cjs')) vm.runInContext(fs.readFileSync(path.resolve(__dirname, `../src/${f}.js`), 'utf8'), box, { filename: f });
const HW = box.HW, bad = []; let n = 0; const ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
// 걸어서 갈 수 있는 바닥(문은 열린다고 친다)
const floor = (L, c) => c >= 0 && !L.wall[c] && !L.solid[c] && L.tube[c] < 0, reach = L => { const s = new Set([L.me0]), q = [L.me0]; while (q.length) { const c = q.shift(); for (const d of 'LRUD') { const n = HW.next(L, c, d); if (floor(L, n) && !s.has(n)) { s.add(n); q.push(n); } } } return s; }, dead = L => { const s = reach(L); let n = 0; for (let c = 0; c < L.W * L.H; c++) if (floor(L, c) && !s.has(c)) n++; return n; };
const free = L => L.w.filter((w, i) => !L.fix[i] && i !== L.selfI), sum = { 1: [0, 0, 0, 0], 2: [0, 0, 0, 0], 3: [0, 0, 0, 0] };
for (const id of Object.keys(HW.HARD)) ok(HW.LEVELS.some(L => L.id === id), id + ' 는 없는 판');
for (const L0 of HW.LEVELS) {
  const E = HW.parse(L0), put = (t, L) => { const seen = new Set(); HW.read(L, HW.play(L, L.sol).s.t).on.filter(r => L.ask.includes(r.s) && !seen.has(r.s) && seen.add(r.s)).forEach(r => { sum[t][0] += r.ids.filter(i => !L.fix[i] && i !== L.selfI).length; sum[t][3] += r.ids.length; }); sum[t][1] += free(L).length; sum[t][2] += L.sol.length; };
  put(1, E); ok(HW.level(E, 1) === E, L0.id + ' 쉬움은 예전 판 그대로'); let prev = E;
  for (const t of [2, 3]) {
    const h = (HW.HARD[L0.id] || {})[t]; ok(!!h, `${L0.id} ${t}단의 판이 있다`); if (!h) continue; const L = HW.level(E, t), at = `${L0.id} ${HW.TIERS[t].ko}`; put(t, L);
    const s0 = HW.start(L), r0 = HW.read(L, s0.t), p = HW.play(L, L.sol), end = p.ok && HW.read(L, p.s.t).on.map(r => r.s);
    ok(L.tier === t && L.id === L0.id && L.W <= 11 && L.H <= 9, `${at}: 판의 크기 ${L.W}×${L.H}`); ok(p.ok && p.win, `${at}: 적어 둔 풀이로 풀린다`); if (!p.ok) continue;
    { const go = reach(L), far = L.w.filter((w, i) => !L.fix[i] && i !== L.selfI && L.t0[i] >= 0 && !go.has(L.t0[i])); ok(!far.length && dead(L) <= dead(E), `${at}: 못 가는 데에 활자나 빈 바닥이 없다 ${far.join('')} ${dead(L) - dead(E)}`); }
    ok(p.states.slice(0, -1).every(s => !HW.won(L, s)), `${at}: 풀이가 끝나기 전에는 안 풀린다`); ok(L0.ask.every(s => !r0.on.some(r => r.s === s) && p.lit.includes(s)), `${at}: 맞출 문장은 처음에 없고 풀이에서 켜진다`); ok(h.must.every(s => end.includes(s)), `${at}: 끝에 다 서 있다`);
    const easyEnd = HW.read(E, HW.play(E, E.sol).s.t).on.map(r => r.s); ok(L0.ask.every(s => h.must.includes(s) || !easyEnd.includes(s)), `${at}: 쉬움에서 끝에 서 있던 문장은 모두 서 있어야 한다`);
    // 끝에 안 서 있어도 되는 문장도 없이는 못 푼다
    for (const s of L0.ask) if (!h.must.includes(s)) ok(HW.solve(L, { ban: [s], max: 2.5e5 }).path === null, `${at}: ${s} 없이는 못 푼다`);
    ok(free(L).length > free(E).length && free(L).length >= free(prev).length, `${at}: 미는 활자 ${free(E).length} → ${free(L).length}`); ok(L.w.every(w => HW.RD[w] || w === '⇒'), `${at}: 독음이 다 있다`); prev = L;
  }
}
// 통째로 찍기: 활자에 문장의 글자가 다 있고, 섞은 글자는 문장에 없는 글자다
let k = 7; const r = m => { k = (k * 48271) % 2147483647; return k % m; }, cnt = a => Array.from(a).sort().join('');
for (const s of Object.keys(HW.SENT)) for (const m of [4, 6]) { const p = HW.pool(s, m, r), rest = p.slice(); Array.from(s).forEach(c => { const i = rest.indexOf(c); ok(i >= 0, `${s}: ${c} 가 있다`); rest.splice(i, 1); }); ok(rest.length === m && new Set(rest).size === m && rest.every(c => !s.includes(c) && HW.RD[c]), `${s}: 헷갈리는 글자 ${rest.join('')}`); }
let m = null; const days = []; for (let d = 100, i = 0; i < 7; i++) { m = HW.mark(m, true, d); days.push(m.d - d); d = m.d; } ok(days.join() === '1,3,7,16,35,70,70', '맞힐 때마다 뜸해진다 ' + days); const e = HW.mark(m, true, 5); ok(e.b === m.b && e.d === m.d, '날이 되기 전에 맞힌 것은 뒤로 안 미룬다'); const w = HW.mark(m, false, 900); ok(w.b === 0 && w.d === 901 && w.no === 1, '틀리면 내일부터 다시');
for (const t of [1, 2, 3]) console.log(`  ${HW.TIERS[t].ko}: 맞출 문장의 글자 ${sum[t][3]} 가운데 내가 놓는 것 ${sum[t][0]}(${Math.round(sum[t][0] / sum[t][3] * 100)}%) · 미는 활자 ${sum[t][1]} · 풀이 걸음 ${sum[t][2]}`);
console.log(bad.length ? `hard 실패 ${bad.length} / ${n}` : `hard ok · 확인 ${n}개`); process.exit(bad.length ? 1 : 0);
