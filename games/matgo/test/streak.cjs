// 가상 손님이 「맞춤」으로 마흔 판을 잇달아 치면: 몇 단에 머무나 · 얼마나 이기나 · 내리 몇 판을 지나.   node test/streak.cjs [사람 수]
//  know 는 그림도 문장도 없이 짝을 알아볼 몫이다. 입문은 그림이, 쉬움은 외우는 문장이 거든다. 칠수록 조금씩 외운다
const { claims, D } = require('./sim.cjs'), MG = globalThis.MG, N = +process.argv[2] || 60, ROUNDS = 40;
const run = (know, ease) => { let win = 0, loss = 0, draw = 0, worst = 0, lvs = [0, 0, 0, 0, 0], foes = 0, end = 0, cups = 0;
  for (let i = 0; i < N; i++) { let lv = 1, fr = 0, low = 0, coin = 50, foe = 0, left = MG.FOES[0].purse, bad = 0, stake = 1; const r = MG.rng(i * 7717 + 5);
    for (let k = 0; k < ROUNDS; k++) { const kn = know + (.97 - know) * k / ROUNDS * .35, see = lv === 1 ? .97 : lv === 2 ? kn + (.97 - kn) * .5 : lv === 3 ? kn + (1 - kn) * .15 : kn, c = ease ? MG.cups(low) : 0; if (c) cups++; lvs[lv]++;
      const S = MG.deal(claims, lv, r, { near: D.near, foe, first: low ? 1 : 0, stake }), F = MG.FOES[foe], f = c ? { ...F, wit: F.wit * (1 - MG.EASE.wit * c) } : F, who = [{ wit: .35, go: .45 }, f], sk = [S.R.retry > 1 ? 1 : see, MG.dull(S.skill, c)];
      for (let p = S.turn; p >= 0; p = MG.next(S, p)) { S.turn = p; let st; if (!S.hands[p].length) st = MG.pass(S, p); else { const t = MG.aiShake(S, p, sk[p], r), b = t && MG.shake(S, p, t.cards, t.four); if (b && b.bomb) st = b.st; else { const m = MG.ai(S, p, sk[p], r, who[p]); st = MG.put(S, p, m.c, m.to); } } const s = MG.flip(S), same = s && st.c && st.to && S.cards[s].id === S.cards[st.c].id; MG.settle(S, st, s, !s || same ? null : MG.aiFlip(S, p, s, sk[p], r, who[p])); if (MG.canStop(S, p)) { if (MG.next(S, p) >= 0 && MG.aiGo(S, p, r, who[p])) MG.go(S, p); else { S.win = p; break; } } }
      const w = S.win, x = MG.pay(w, w >= 0 ? MG.final(S, w).total : 0, foe, coin, left); coin = x.mine; left = x.left; if (x.bust) { if (foe < 4) { foe++; } left = MG.FOES[foe].purse; } stake = w < 0 ? Math.min(8, stake * 2) : 1;
      if (w === 0) { win++; low = 0; } else if (w === 1) { loss++; low++; bad = Math.max(bad, low); } else draw++;
      let ok = 0; const n = 8; for (let j = 0; j < n; j++) if (r() < see) ok++; const z = MG.fit(lv, fr, ok / n, n); lv = z.lv; fr = z.run; }
    worst += bad; foes += foe; end += lv; }
  const T = N * ROUNDS; return `이김 ${Math.round(win / T * 100)}% 짐 ${Math.round(loss / T * 100)}% 비김 ${Math.round(draw / T * 100)}% · 가장 길게 내리 진 것 ${(worst / N).toFixed(1)}판 · 머문 단 ${lvs.slice(1).map(x => Math.round(x / T * 100) + '%').join(' ')} · 마지막 상대 ${(foes / N + 1).toFixed(1)}째 · 한잔한 판 ${Math.round(cups / T * 100)}%`; };
for (const k of [.3, .5, .7, .9]) { console.log(`아는 몫 ${k}\n  한잔 없이  ${run(k, false)}\n  한잔 넣고  ${run(k, true)}`); }
