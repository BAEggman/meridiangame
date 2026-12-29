// 가상 손님: 난이도 넷 × 상대 다섯을 많이 쳐서 이기는 몫 · 한 상대를 터는 데 걸리는 판 수를 본다.   node test/sim.cjs [판 수]
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../munjigi/data.json'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/core.js'), 'utf8'));
const claims = D.claims.map(c => ({ id: c.id, camp: c.camp || c.t }));
// know: 손님이 짝을 알아볼 몫. 입문 · 쉬움은 틀려도 다시 짚고 놓친 짝도 알려 주므로 늘 다 짚는다
function game(tier, foe, know, seed, wit = .35) {
  const r = MG.rng(seed), S = MG.deal(claims, tier, r, { near: D.near, foe, first: seed % 2 }), F = MG.FOES[foe], me = { wit, go: .45 }, who = [me, F], sk = [S.R.retry > 1 ? 1 : know, S.skill], ev = {}, total = Object.keys(S.cards).length; let turns = 0, sh = 0;
  const add = e => { ev[e] = (ev[e] || 0) + 1; };
  for (let p = S.turn; p >= 0; p = MG.next(S, p)) {
    S.turn = p; turns++; let st;
    if (!S.hands[p].length) st = MG.pass(S, p);
    else { const t = MG.aiShake(S, p, sk[p], r), b = t && MG.shake(S, p, t.cards, t.four); if (b && b.ok) add(b.bomb ? 'bomb' : 'shake'); if (b && b.bomb) st = b.st; else { const mv = MG.ai(S, p, sk[p], r, who[p]); st = MG.put(S, p, mv.c, mv.to); } }
    const s = MG.flip(S), same = s && st.c && st.to && S.cards[s].id === S.cards[st.c].id, sto = !s || same ? null : MG.aiFlip(S, p, s, sk[p], r, who[p]), res = MG.settle(S, st, s, sto);
    res.ev.forEach(add);
    if (S.hands[0].length + S.hands[1].length + S.floor.length + S.stock.length + S.piles[0].length + S.piles[1].length !== total) throw Error('장 수가 안 맞음 ' + seed);
    if (MG.canStop(S, p)) { if (MG.next(S, p) >= 0 && MG.aiGo(S, p, r, who[p])) MG.go(S, p); else { S.win = p; break; } }
  }
  if (S.win < 0 && S.stock.length) throw Error('더미가 남음 ' + seed);
  return { S, win: S.win, turns, ev, f: S.win >= 0 ? MG.final(S, S.win) : null };
}
module.exports = { game, claims, D };
if (require.main === module) {
  const N = +process.argv[2] || 1500, only = +process.argv[3] || 0;
  for (const tier of only ? [only] : [1, 2, 3, 4]) for (const know of tier < 3 ? [1] : [1, .6]) {
    console.log(`\n${['', '입문', '쉬움', '보통', '어려움'][tier]} · 아는 몫 ${know}`);
    MG.FOES.forEach((F, foe) => {
      let w = 0, l = 0, d = 0, pw = 0, pl = 0, t = 0, mis = 0; const ev = {};
      for (let i = 0; i < N; i++) { const g = game(tier, foe, know, i * 13 + tier * 100003 + foe * 7919); if (g.win === 0) { w++; pw += g.f.total; } else if (g.win === 1) { l++; pl += g.f.total; } else d++; t += g.turns; if (MG.missionOf(g.S) === 'yes') mis++; Object.keys(g.ev).forEach(k => { ev[k] = (ev[k] || 0) + g.ev[k]; }); }
      // 주머니를 다 털 때까지 몇 판
      let rs = 0, M = 200, alms = 0; for (let i = 0; i < M; i++) { let left = F.purse, mine = [50, 90, 190, 370, 720][foe], k = 0; while (left > 0 && k < 200) { const g = game(tier, foe, know, i * 977 + k * 31 + tier * 7 + foe); const x = MG.pay(g.win, g.f ? g.f.total : 0, foe, mine, left); mine = x.mine; left = x.left; if (x.alms) alms++; k++; } rs += k; }
      console.log(`  ${F.name}  이김 ${(w / N * 100).toFixed(0)}% 짐 ${(l / N * 100).toFixed(0)}% 비김 ${(d / N * 100).toFixed(0)}% · 이긴 점수 ${(pw / (w || 1)).toFixed(1)} 진 점수 ${(pl / (l || 1)).toFixed(1)} · 차례 ${(t / N).toFixed(1)} · 미션 ${(mis / N * 100).toFixed(0)}% · 다 털 때까지 ${(rs / M).toFixed(1)}판 (개평 ${(alms / M).toFixed(1)}번) · ` + Object.keys(ev).map(k => k + ' ' + (ev[k] / N).toFixed(2)).join(' '));
    });
  }
}
