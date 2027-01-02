// 맞고를 컴퓨터끼리 많이 쳐서 문턱이 맞는지 본다
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../games') + '/munjigi/data.json', 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/a_core.js'), 'utf8'));
const claims = D.claims.map(c => ({ id: c.id, camp: c.camp || c.t }));
const rngOf = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
function game(tier, me, seed) {
  const r = rngOf(seed), S = MG.deal(claims, tier, r, () => 1, D.near), sk = [me, S.R.skill], ev = {}; let turns = 0;
  const total = Object.keys(S.cards).length; S.turn = seed % 2;
  while (S.hands[S.turn].length) {
    const p = S.turn, mv = MG.ai(S, p, sk[p], r), st = MG.put(S, p, mv.c, mv.to), s = MG.flip(S), same = S.cards[s].id === S.cards[st.c].id;
    const sto = same && st.to ? null : MG.aiFlip(S, p, s, sk[p], r), res = MG.settle(S, st, s, sto); turns++;
    res.ev.forEach(e => { ev[e] = (ev[e] || 0) + 1; });
    if (S.hands[0].length + S.hands[1].length + S.floor.length + S.stock.length + S.piles[0].length + S.piles[1].length !== total) throw Error('장 수 ' + seed);
    if (MG.canStop(S, p)) { if (S.hands[p].length && MG.aiGo(S, p, r)) MG.go(S, p); else { S.over = true; S.win = p; break; } }
    S.turn = 1 - p;
  }
  return { win: S.win, turns, pt: S.win >= 0 ? MG.final(S, S.win).total : 0, go: S.goes, ev };
}
for (const tier of [1, 2, 3, 4]) for (const me of [.3, .6, .85, 1]) {
  const N = 3000; let w = 0, l = 0, d = 0, t = 0, pt = 0; const ev = {};
  for (let i = 0; i < N; i++) { const g = game(tier, me, i * 7 + tier * 100003); if (g.win === 0) w++; else if (g.win === 1) l++; else d++; t += g.turns; pt += g.pt; Object.keys(g.ev).forEach(k => { ev[k] = (ev[k] || 0) + g.ev[k]; }); }
  console.log(`단 ${tier} · 내가 아는 정도 ${me} → 이김 ${(w / N * 100).toFixed(0)}% 짐 ${(l / N * 100).toFixed(0)}% 비김 ${(d / N * 100).toFixed(0)}% · 차례 ${(t / N).toFixed(1)} · 이긴 점수 ${(pt / (w + l || 1)).toFixed(1)} · ` + Object.keys(ev).map(k => k + ' ' + (ev[k] / N).toFixed(2)).join(' '));
}
