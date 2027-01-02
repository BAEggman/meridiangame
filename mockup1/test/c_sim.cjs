// 환약 단지를 가상 손님이 해 본다: 아는 정도마다 몇 학설을 채우고 언제 넘치는가.  node test/c_sim.cjs [단]
const fs = require('fs'), path = require('path'), vm = require('vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/c_core.js'), 'utf8'));
const D = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../games') + '/munjigi/data.json', 'utf8')), claims = D.claims.map(c => ({ id: c.id, w: c.w }));
const rngOf = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
function run(tier, know, seed) {
  const r = rngOf(seed), S = CP.make(claims, tier, r, () => 1, D.near, process.env.PHONE ? { W: 400, H: 470, R: [0, 38, 46, 54, 59], small: true } : {}), W = S.W; let sweeps = 0, worst = 0;
  while (!S.over && !S.clear && S.drops < 260) {
    const id = S.cur.id, ms = CP.mates(S, id); let x = null;
    if (ms.length && r() < know) { const top = ms.map(b => ({ b, cover: S.balls.filter(o => o !== b && o.y < b.y && Math.abs(o.x - b.x) < (o.r + b.r) * .75).length })).sort((a, b) => a.cover - b.cover)[0]; x = top.b.x + (r() - .5) * 8; }
    if (x === null) { let best = 0, bh = -1; for (let k = 0; k < 12; k++) { const tx = CP.R[1] + (W - CP.R[1] * 2) * k / 11, h = Math.min(S.H, ...S.balls.filter(o => Math.abs(o.x - tx) < o.r + 30).map(o => o.y - o.r)); if (h + r() * 60 > bh) { bh = h + r() * 60; best = tx; } } x = best; }
    CP.drop(S, x); for (let i = 0; i < 50; i++) CP.step(S, 1 / 60);
    S.ev.forEach(e => { if (e.k === 'sweep') sweeps++; }); S.ev.length = 0; worst = Math.max(worst, S.balls.length);
    for (const b of S.balls) if (!(b.x > 0 && b.x < W && b.y < S.H + 1 && isFinite(b.x + b.y))) throw Error('밖으로 나감 ' + seed);
  }
  return { ok: S.clear, done: S.done.length, drops: S.drops, sweeps, worst };
}
const N = 24; for (const tier of process.argv[2] ? [+process.argv[2]] : [1, 2, 3, 4]) for (const k of [0, .4, .7, 1]) {
  const a = []; for (let i = 0; i < N; i++) a.push(run(tier, k, i * 31 + tier * 977)); const av = f => (a.reduce((s, x) => s + f(x), 0) / N).toFixed(1);
  console.log(`단 ${tier} · 아는 정도 ${k} → 다 채움 ${(a.filter(x => x.ok).length / N * 100).toFixed(0)}% · 채운 학설 ${av(x => x.done)} · 떨어뜨린 수 ${av(x => x.drops)} · 가장 많이 쌓인 수 ${av(x => x.worst)} · 치움 ${av(x => x.sweeps)}`);
}
