// 가상 놀이꾼으로 난이도를 잰다: node test/bots.cjs [판 수] [난이도]
//   아무나   아무 말이나 사서 아무 데나 둔다
//   장르만   자동 전투 놀이는 알지만 경락은 모른다(셋 모으기 · 앞뒤 줄 · 넓히기)
//   표를 앎   위에 더해 표(무리 · 짝 · 유주)를 보고 고르고 이어 놓는다
const { DATA, CORE } = require('./load.cjs')(), { UNITS, ORDER } = DATA, { K } = CORE;
if (process.env.SET) { const o = JSON.parse(process.env.SET); if (o.mul) { K.grow = K.grow.map((v, i) => v * (1 + (o.mul - 1) * Math.min(1, (i + (o.from || 1)) / 5))); delete o.mul; } Object.assign(K, o); }      // 숫자를 바꿔 가며 잴 때: SET='{"chainGive":18}'
// 판에 올릴 말과 자리를 고른다
function value(team, know) {
  const S = CORE.synergy(team); let v = team.reduce((a, u) => a + UNITS[u.id].cost ** .55 * [0, 1, 2.2, 5][u.star], 0); if (!know) return v; const dup = team.length - S.has.size;
  return v * (1 + S.on[0] * .09 + S.on[1] * .08 + S.on[2] * .09 + S.on[3] * .07) + S.pairs.length * .42 - dup * .35 + chain(team) * .3;
}
const chain = team => { const has = new Set(team.map(u => u.id)); return ORDER.filter(id => has.has(id) && has.has(UNITS[id].next)).length; };
function seat(S, R, who) {
  const all = S.units.slice(); let best = null, bv = -1;
  // 누구를 올릴까
  let team = all.slice().sort((a, b) => S.worth(b) - S.worth(a)).slice(0, S.size);
  if (who === 'any') team = CORE.shuffle(all, R).slice(0, S.size);
  else { let v = value(team, who === 'know'); for (let n = 0; n < 3; n++) for (let i = 0; i < team.length; i++) for (const u of all) { if (team.includes(u)) continue; const t2 = team.slice(); t2[i] = u; const w = value(t2, who === 'know'); if (w > v + 1e-6) { v = w; team = t2; } } }
  // 어디에 둘까
  const cells = []; for (let r = 3; r < 6; r++) for (let c = 0; c < 7; c++) cells.push({ c, r });
  const tries = who === 'know' ? 260 : 1;
  for (let n = 0; n < tries; n++) {
    const free = CORE.shuffle(who === 'any' ? cells : cells.filter(p => p.c > 0 && p.c < 6), R), put = [];
    for (const u of team) { const h = UNITS[u.id].hand, k = who === 'any' ? free[0] : free.find(p => h ? p.r === 5 || (n % 2 && p.r === 4) : p.r === 3 || (p.r === 4 && n % 3)) || free[0]; free.splice(free.indexOf(k), 1); put.push({ uid: u.uid, id: u.id, c: k.c, r: k.r }); }
    const L = CORE.links(put), v = who === 'know' ? L.length + CORE.longest(put, L) * .5 : 1; if (v > bv) { bv = v; best = put; }
  }
  // 모두 내렸다가 다시 놓는다(규칙의 move 대신 바로)
  let s = 0; S.units.forEach(u => { u.at = 'b'; u.c = u.r = undefined; }); best.forEach(p => { const u = S.units.find(v => v.uid === p.uid); u.at = 'g'; u.c = p.c; u.r = p.r; u.slot = undefined; }); S.units.filter(u => u.at === 'b').forEach(u => { u.slot = s++; });
}
function play(who, seed, level) {
  const S = CORE.run({ seed, level }), R = CORE.rng(seed + 999), log = [];
  while (!S.over && S.fights < 24) {
    if (who === 'any') { for (let n = 0; n < 12; n++) { const i = Math.floor(R() * 5); if (R() < .85) S.buy(i); if (S.bench().length > 5) S.sell(S.bench()[0].uid); } if (R() < .7) S.widen(); }
    else {
      const know = who === 'know'; let guard = 0;
      for (;;) {
        if (guard++ > 40) break; if (S.units.length >= S.size && S.gold >= S.price && S.price && (S.size < 4 + S.round * .5 || S.gold > S.price + 5)) { if (S.widen() === 'ok') continue; }
        const pickV = it => { if (!it || it.sold || UNITS[it.id].cost > S.gold) return -1; const n = S.copies(it.id), n2 = S.copies(it.id, 2); let v = n === 2 ? 5 : n === 1 ? 2.2 : S.units.length < S.size ? 2 : n2 ? .8 : .3; v += UNITS[it.id].cost * .15; if (know) { const t = S.units.filter(u => u.id !== it.id), has = new Set(t.map(u => u.id)); if (!S.units.some(u => u.id === it.id)) { const a = CORE.synergy([...t, { id: it.id }]), b = CORE.synergy(t); v += (a.pairs.length - b.pairs.length) * .7 + (a.on.reduce((x, y) => x + y) - b.on.reduce((x, y) => x + y)) * .5 + (has.has(UNITS[it.id].next) ? .4 : 0) + (has.has(UNITS[it.id].prev) ? .4 : 0); } } return v; };
        const best = S.shop.map((it, i) => ({ i, v: pickV(it) })).sort((a, b) => b.v - a.v)[0];
        if (best.v > 1.1) { if (S.buy(best.i) === 'full') { const w = S.bench().sort((a, b) => S.worth(a) - S.worth(b))[0]; S.sell(w.uid); if (S.buy(best.i) !== 'ok') break; } continue; }
        if (S.gold > (S.round < 3 ? 6 : S.last() ? 0 : 3) && S.roll()) continue; break;
      }
    }
    seat(S, R, who); const F = S.fight(true).run(), w = S.settle(); if (S.due()) { const g = S.gift(); S.open(g, who === 'know' ? g.a : g.opts[Math.floor(R() * 3)]); } log.push({ round: w.round, win: w.win, t: F.t, casts: F.casts, best: F.best, size: S.size, lost: w.lost });
  }
  return { S, log };
}
module.exports = { DATA, CORE, play };
if (require.main === module) {
  const N = +process.argv[2] || 200, lv = process.argv[3] ? [process.argv[3]] : ['mid']; const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  for (const level of lv) for (const who of (process.env.WHO || 'any,genre,know').split(',')) {
    const rs = []; for (let i = 0; i < N; i++) rs.push(play(who, i * 7 + 1, level)); const all = rs.flatMap(r => r.log), by = [...Array(9)].map((_, i) => all.filter(l => l.round === i));
    console.log(`${CORE.LEVEL[level].n} ${who.padEnd(6)} 이김 ${(avg(rs.map(r => r.S.won ? 1 : 0)) * 100).toFixed(0)}% · 남은 正氣 ${avg(rs.filter(r => r.S.won).map(r => r.S.hp)).toFixed(1)} · 싸움 ${avg(all.map(l => l.t)).toFixed(1)}초(가장 긴 ${Math.max(...all.map(l => l.t)).toFixed(0)}) · 싸움마다 기술 ${avg(all.map(l => l.casts)).toFixed(1)} · 가장 긴 이어쓰기 ${avg(rs.map(r => r.S.best)).toFixed(1)} · 마지막 자리 ${avg(rs.map(r => r.S.size)).toFixed(1)}`);
    console.log('   판마다 이김 ' + by.map((b, i) => `${i + 1}:${(avg(b.map(l => l.win ? 1 : 0)) * 100).toFixed(0)}`).join(' ') + '   걸린 초 ' + by.map(b => avg(b.map(l => l.t)).toFixed(0)).join(' '));
  }
}
