// 가상 손님이 해 본다: 아는 정도마다 몇 학설을 채우고 언제 넘치는가.   node test/sim.cjs [단] [사람 수]      PHONE=1 이면 휴대폰 단지
const fs = require('fs'), path = require('path'), vm = require('vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/core.js'), 'utf8'));
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../munjigi/data.json'), 'utf8')), claims = D.claims.map(c => ({ id: c.id, w: c.w }));
// know: 짝을 알아볼 몫 · aim 손이 어긋나는 폭 · tools 흔들기와 바꿔 들기를 쓰는가
function run(tier, know, seed, o = {}) {
  const r = CP.rng(seed), S = CP.make(claims, tier, r, { near: D.near, jar: process.env.PHONE ? { ...CP.SMALL, H: 470 } : null }), W = S.W, out = { sweeps: 0, worst: 0, miss: 0, order: 0, shook: 0, first: 0 }, max = o.max || 260;
  const seen = {};      // 학설마다 한 번 정한다: 이 짝을 아는가(볼 때마다 새로 굴리지 않는다)
  const knows = id => { if (seen[id] === undefined) seen[id] = r() < know; return seen[id] || r() < .12; };
  while (!S.over && (!S.clear || o.on) && S.drops < max) {
    const spot = p => { if (p.honey) { const t = S.balls.filter(b => !b.pop && !b.honey && CP.open(S, b)).sort((a, b) => CP.bits(b.m) - CP.bits(a.m))[0]; return t ? t.x : null; } const ms = CP.mates(S, p.id).filter(b => CP.open(S, b)); return ms.length && knows(p.id) ? ms.sort((a, b) => CP.bits(b.m) - CP.bits(a.m))[0].x : null; };
    let x = spot(S.cur); if (x === null && o.tools && spot(S.nxt) !== null) { CP.swap(S); x = spot(S.cur); }
    if (x === null) { let best = W / 2, bh = -1; for (let k = 0; k < 12; k++) { const tx = S.R[1] + (W - S.R[1] * 2) * k / 11, h = Math.min(S.H, ...S.balls.filter(q => Math.abs(q.x - tx) < q.r + 30).map(q => q.y - q.r)) + r() * 60; if (h > bh) { bh = h; best = tx; } } x = best; } else x += (r() - .5) * 26;
    CP.drop(S, x); if (o.tools && CP.danger(S) > .7 && S.shakes && CP.shake(S)) out.shook++;
    for (let i = 0; i < 48; i++) CP.step(S, 1 / 60);
    S.ev.forEach(e => { if (e.k === 'sweep') out.sweeps++; if (e.k === 'miss') out.miss++; if (e.k === 'order') out.order++; if (e.k === 'merge' && e.first) out.first++; }); S.ev.length = 0; out.worst = Math.max(out.worst, S.balls.length);
    for (const b of S.balls) if (!(b.x > 0 && b.x < W && b.y < S.H + 1 && isFinite(b.x + b.y))) throw Error('밖으로 나감 ' + seed);
  }
  return Object.assign(out, { ok: S.clear, done: S.done.length, drops: S.drops, score: S.score, S });
}
module.exports = { run, claims, D };
if (require.main === module) { const N = +process.argv[3] || 24; for (const tier of +process.argv[2] ? [+process.argv[2]] : [1, 2, 3, 4]) for (const k of [0, .4, .7, 1]) {
  const a = []; for (let i = 0; i < N; i++) a.push(run(tier, k, i * 31 + tier * 977, { tools: true })); const av = f => (a.reduce((s, x) => s + f(x), 0) / N).toFixed(1);
  console.log(`단 ${tier} · 아는 정도 ${k} → 다 채움 ${(a.filter(x => x.ok).length / N * 100).toFixed(0)}% · 채운 학설 ${av(x => x.done)} · 환약 ${av(x => x.drops)} · 쌓인 수 ${av(x => x.worst)} · 덜어 냄 ${av(x => x.sweeps)} · 놓친 짝 ${av(x => x.miss)} · 바로 붙임 ${av(x => x.first)} · 손님 ${av(x => x.order)} · 흔듦 ${av(x => x.shook)} · ${av(x => x.score)}점`);
} }
