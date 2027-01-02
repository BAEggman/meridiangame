// 가상 놀이꾼으로 난이도를 잰다: node test/bots.cjs [판 수] [난이도,…]
//   모름   어디로 번질지 · 어느 경락의 병인지 · 침이 어디로 오는지를 셋 가운데 하나꼴로만 맞힌다
//   반쯤   세 번에 두 번 맞힌다
//   앎     거의 다 맞힌다(가끔 늦는다)
const { DATA, CORE } = require('./load.cjs')(), { ORDER, M } = DATA;
const WHO = { none: { n: '모름', p: .34, lag: 4.4 }, half: { n: '반쯤', p: .68, lag: 3.6 }, know: { n: '앎', p: .95, lag: 2.6 }, idle: { n: '가만히', p: 0, lag: 1e9 } };
function play(who, seed, level) {
  const S = CORE.run({ seed, level }), R = CORE.rng(seed * 31 + 7), w = Object.assign({}, WHO[who]); if (level === 'easy' && w.p) w.p = Math.max(w.p, .9);      // 쉬움은 답이 화면에 적혀 있다
  S.enter(who === 'know' ? S.hourId() : ORDER[Math.floor(R() * 12)]); let next = 1, need = -1, ans = 0; const dt = .1; let real = 0;
  while (!S.over && real < 1500) {
    real += dt; S.tick(dt, 1); S.take();
    if (S.needle) { if (need < 0) { need = real + 2 + R() * 3.5 * w.lag / 1.4; ans = R() < w.p ? 1 : 0; } if (real >= need) { need = -1; if (ans) S.answer(S.needle.m); else { const o = ORDER.filter(id => id !== S.needle.m); S.answer(o[Math.floor(R() * o.length)]); } } continue; } need = -1;
    if (real < next || who === 'idle') continue; next = real + w.lag * (.6 + R() * .8); const a = S.advise();
    if (a.do === 'collect') { if (S.bubSeen() || R() < w.p) S.collect(a.m); else next = real + 1; }
    else if (a.do === 'spread') { if (R() < w.p) S.spread(a.a, a.b); else { const o = ORDER.filter(id => !S.has(id)); if (o.length) S.spread(a.a, o[Math.floor(R() * o.length)]); } }
    else if (a.do === 'grow') S.grow(a.id);
    else if (a.do === 'sym') { if (R() < w.p) S.place(a.s, a.m); else { const o = ORDER.filter(id => !S.sym[id] && id !== a.m); if (o.length) S.place(o[Math.floor(R() * o.length)], a.m); } }
  }
  return S;
}
module.exports = { play, DATA, CORE, WHO };
if (require.main === module) {
  const n = +process.argv[2] || 60, lv = (process.argv[3] || 'easy,mid,hard').split(','), avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), f = (v, d = 0) => v.toFixed(d);
  if (process.env.SET) { const deep = (o, p) => { for (const k in p) if (p[k] && typeof p[k] === 'object' && !Array.isArray(p[k])) deep(o[k], p[k]); else o[k] = p[k]; }; deep(CORE.K, JSON.parse(process.env.SET)); }
  for (const l of lv) { console.log(CORE.LEVEL[l].n); for (const who of ['idle', 'none', 'half', 'know']) { const rs = Array.from({ length: n }, (_, i) => play(who, i * 13 + 5, l)), win = rs.filter(s => s.over === 'win'); console.log(`  ${WHO[who].n.padEnd(4)} 이김 ${f(win.length / n * 100).padStart(3)}% · 걸린 놀이 시간 ${f(avg(rs.map(s => s.t)))}초 · 이겼을 때 처방 ${f(avg(win.map(s => s.cure)))}% · 졌을 때 正氣 ${f(avg(rs.filter(s => s.over !== 'win').map(s => s.gi)))} · 병증 ${f(avg(rs.map(s => s.syms())), 1)} · 깊이 ${f(avg(rs.map(s => s.deep)), 1)} · 침 ${f(avg(rs.map(s => s.needles)))} · 의원 온 때 ${f(avg(rs.map(s => (s.hist.find(h => h[3] > 0) || [0])[0])))}초 · 별 ${f(avg(win.map(s => s.stars())), 1)}`); } }
}
