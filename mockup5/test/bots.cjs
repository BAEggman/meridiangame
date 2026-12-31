// 가상 놀이꾼으로 난이도를 잰다: node test/bots.cjs [판 수] [난이도] [판]
//   mash 되는 대로 누름(뽑기 · 합치기 · 처방은 찍기)   see 큰 도깨비를 보고 알려 주는 대로(별 하나)   know 모양을 앎(별 셋)
//   숫자를 바꿔 보기: K='{"grow":1.4}' node test/bots.cjs 20 mid jung
const { load } = require('./load.cjs'), { DATA, CORE } = load(); if (process.env.K) { const put = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object') put(a[k], b[k]); else a[k] = b[k]; }; put(CORE.K, JSON.parse(process.env.K)); }
const N = +process.argv[2] || 40, lvs = process.argv[3] ? [process.argv[3]] : ['easy', 'mid', 'hard'], sts = process.argv[4] ? [process.argv[4]] : ['jung', 'seung', 'all'];
const WHO = { mash: { every: .7, star: () => 1 }, see: { every: .8, star: () => 1 }, know: { every: .55, star: () => 3 } };
function one(who, seed, level, stage) {
  const S = CORE.run({ seed, level, stage }), B = WHO[who]; let next = 1, s = seed * 7919 % 2147483647; const R = () => (s = s * 16807 % 2147483647) / 2147483647; let top = 0, cnt = 0, dt = 1 / 20, first = 0;
  while (!S.over && S.t < 900) {
    S.step(dt); S.take(); top = Math.max(top, S.count()); if (S.t < next) continue; next = S.t + B.every * (.7 + R() * .6);
    if (who === 'mash') { const m = [0, 1, 2, 3, 4].filter(e => S.ben[e] >= 3), r = DATA.STAGE[stage].rx.filter(k => S.ready(k) && S.star(k) < 5); if (r.length && R() < .5) { next += 4; S.craft(r[0], 1); } else if (m.length && R() < .6) S.merge(m[Math.floor(R() * m.length)]); else S.pull(); }
    else { const a = S.best(); if (!a) continue; if (a.a === 'brew') { S.craft(a.k, B.star()); } else if (a.a === 'merge') S.merge(a.e); else if (a.a === 'stick') S.stick(); else S.pull(); }
  }
  return { won: S.won, t: S.t, wave: S.wave + 1, made: S.made.length, kinds: Object.keys(S.hero).length, pulls: S.pulls, sticks: S.sticks, top, coins: S.coins };
}
module.exports = one;
if (require.main === module) for (const stage of sts) for (const level of lvs) { const row = []; for (const who of Object.keys(WHO)) { const rs = Array.from({ length: N }, (_, i) => one(who, 100 + i * 13, level, stage)), av = k => (rs.reduce((a, r) => a + r[k], 0) / N).toFixed(k === 't' ? 0 : 1); row.push(`${who} ${(rs.filter(r => r.won).length / N * 100).toFixed(0)}% (${av('t')}초 물결 ${av('wave')} 처방 ${av('made')}/${av('kinds')}가지 뽑기 ${av('pulls')} 산통 ${av('sticks')} 최다 ${av('top')})`); } console.log(stage, level, '\n   ' + row.join('\n   ')); }
