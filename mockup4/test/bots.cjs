// 가상 놀이꾼: node test/bots.cjs [판 수] [단 …]
//   아무렇게나 = 놓을 수 있는 데 아무 데나 · 처방 모름 = 블록 놀이는 보통 사람만큼 하지만 처방 조각의 제자리를 모름 · 처방 앎 = 같은 솜씨에 제자리를 앎 · 잘하는 사람 = 셋을 다 내다봄
const { JB } = require('./load.cjs')(), n = +process.argv[2] || 60, st = process.argv.slice(3).map(Number), stages = st.length ? st : [1, 2, 3, 4, 0];
const dumb = (S, r) => { const o = []; S.hand.forEach((h, i) => { if (h) JB.PUT[h.k].forEach(p => { if (JB.can(S, h.k, p.r, p.c)) o.push({ i, r: p.r, c: p.c }); }); }); return o.length ? o[Math.floor(r() * o.length)] : null; };
// 보통 사람: 한 수만 보고, 눈대중이 흔들리고, 가끔 못 본다
const human = home => (S, r) => {
  const [lo, hi] = JB.bits(S), todo = JB.left(S); let top = null, tv = -1e9;
  S.hand.forEach((h, i) => { if (!h) return; const g = JB.KIND[h.k].g; for (const p of JB.PUT[h.k]) { if (!JB.free(lo, hi, p) || r() < .25) continue; const q = JB.after(S, lo, hi, p); let v = q.gone * 1.1 + q.lines * 4 + JB.worth(S, q.lo, q.hi, { home: home ? 1 : 0 }) + (r() + r() - 1) * 7; if (p.home && !home) v -= q.gone * 1.1; if (home && g) v += p.home ? todo.includes(JB.rowM(S, p.row) + (g > 0 ? '+' : '-')) ? 14 : 7 : -8; if (v > tv) { tv = v; top = { i, r: p.r, c: p.c }; } } });
  return top || dumb(S, r);
};
const who = { '아무렇게나': dumb, '처방 모름': human(false), '처방 앎': human(true), '잘하는 사람': S => JB.best(S) }, cap = 600;
for (const g of stages) for (const w of Object.keys(who)) {
  const N = w === '잘하는 사람' ? Math.min(n, 12) : n, t0 = Date.now(), R = [];
  for (let k = 0; k < N; k++) { const S = JB.make(g, { seed: 1000 + k }), r = JB.rng(k + 7); while (!S.over && S.puts < cap) { const m = who[w](S, r), z = m && JB.put(S, m.i, m.r, m.c, null); if (!z || z.stuck) { if (!JB.sweep(S)) break; if (!S.hand.some(h => h)) JB.deal(S); } } R.push({ puts: S.puts, swept: S.swept, won: S.won, score: S.score, made: S.made, best: S.best, sheets: S.sheets }); }
  const av = k => (R.reduce((a, x) => a + +x[k], 0) / N), md = k => R.map(x => x[k]).sort((a, b) => a - b)[N >> 1];
  console.log(`${JB.STAGE[g].name.padEnd(5)} ${w.padEnd(6)} 놓은 수 ${md('puts')} · 처방 ${md('made')} · ` + (g ? `다 모음 ${Math.round(av('won') * 100)}% · 판을 안 갊 ${Math.round(R.filter(x => !x.swept).length / N * 100)}% · 간 횟수 ${av('swept').toFixed(1)}` : `점수 ${md('score')} · 조각보 ${av('sheets').toFixed(1)}장`) + ` · 가장 길게 이음 ${md('best')} (${((Date.now() - t0) / N).toFixed(0)}ms)`);
}
