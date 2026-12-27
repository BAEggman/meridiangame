// 가상 플레이어. 난이도를 재고(node test/bots.cjs [판]) 검사(core.test.cjs)에서도 쓴다.
//   잘하는 사람 = 물결 미리 보기를 보고 아래 차례(PLAN)대로 세우고 남는 돈으로 단을 올린다. skill 만큼만 한 번에 맞히고, 틀리면 헷갈리는 것을 놓았다가 다시 고른다
const fs = require('fs'), path = require('path'), rd = p => fs.readFileSync(path.resolve(__dirname, p), 'utf8');
const { DATA, CORE } = new Function(rd('../src/data.js') + '\n' + rd('../src/core.js') + '\nreturn { DATA, CORE };')();
const { T, HORM, DRUG } = DATA;
// 차례: '방 앞/뒤 수송체' 를 띄어쓰기로. +방앞/뒤번호 는 단 올리기
const PLAN = {
  1: '0f:sglt2 0b:glut 0b:pump 1f:sglt2 1b:pump 1b:glut 0f:sglt2 1f:sglt2 2f:sglt2 2b:pump 2b:glut 2f:sglt2 +0b0 +0b1 3f:sglt2 3b:pump 3b:glut',
  2: '0f:nhe3 0b:pump 1f:nhe3 1b:pump 0f:aqp1 1f:aqp1 2f:sglt2 2b:glut 2b:pump 3f:sglt2 3b:glut 3b:pump 4f:sglt1 4b:glut 4b:pump 5f:napi 5b:pump 5f:aqp1 6f:sglt1 6b:glut 6b:pump 6f:napi 3f:nhe3 2f:sglt2 4f:nhe3 +0f0 +1f0 +2f0 +4f0',
  3: '3f:nkcc2 3b:pump 3b:clc 3f:romk 0f:aqp1 4f:nkcc2 4f:romk 4b:pump 4b:clc 1f:aqp1 2f:aqp1 5f:nkcc2 5f:romk 5b:pump 5b:clc 0f:aqp1 +3f0 +3b0 +3b1 1f:aqp1 2f:aqp1 +4f0',
  4: '2f:ncc 2b:pump 3f:ncc 3b:pump 0f:nkcc2 0b:pump 0b:clc 0f:romk 4f:ncc 4b:pump 1f:nkcc2 1b:pump 1b:clc 1f:romk 5f:ncc 5b:pump 2f:ncc 3f:ncc 6f:ncc 6b:pump +2b0 +3b0 4f:ncc',
  5: '0f:enac 0b:pump 1f:enac 1b:pump 0f:romk 1f:romk 2f:aqp2 2b:aqp34 3f:aqp2 3b:aqp34 2f:enac 2b:pump 2f:romk 3f:enac 3b:pump 3f:romk 4f:enac 4b:pump 4f:romk 4f:aqp2 4b:aqp34 +0f0 +0b0 +1f0 +1b0',
  6: '0f:hatp 0b:ae 1f:ae 1b:hatp 2f:enac 2b:pump 3f:ae 3b:hatp 4f:hatp 4b:ae 5f:enac 5b:pump 2f:romk 2f:aqp2 2b:aqp34 5f:romk 5f:aqp2 5b:aqp34 +0f0 +1f0 +4f0 +3f0',
  7: '0f:sglt2 0b:glut 0b:pump 5f:nkcc2 5f:romk 5b:pump 5b:clc 8f:enac 8b:pump 1f:nhe3 1b:pump 2f:sglt1 2b:glut 2b:pump 3f:aqp1 4f:aqp1 6f:nkcc2 6f:romk 6b:pump 6b:clc 9f:hatp 9b:ae 7f:ncc 7b:pump 0f:nhe3 8f:enac 8f:romk 1f:sglt2 1b:glut 7f:ncc 2f:napi 3f:aqp1 4f:aqp1 +8b0 +0f0 +1f0 +5f0 +5b0',
};
function play(stage, o = {}) {
  const R = CORE.rng((o.seed || 1) * 977 + 5), G = CORE.game(stage, { seed: o.seed || 1 }), skill = o.skill === undefined ? 1 : o.skill, pace = o.pace || 1.6, log = [];
  const plan = (o.plan || PLAN[stage.id]).split(' '); let think = .5, idle = 0, steps = 0, missed = 0, wave = 0;
  while (G.state !== 'win' && G.state !== 'lose' && steps++ < 40000) {
    think -= .05;
    if (think <= 0) {
      think = pace; let did = false;
      for (const c of G.cells) for (const sd of ['f', 'b']) c[sd].forEach((w, si) => { if (w && w.lock) { G.pry(c.i, sd, si); G.pry(c.i, sd, si); G.pry(c.i, sd, si); did = true; } });
      if (plan.length) {
        const a = plan[0], up = a[0] === '+', m = up ? a.match(/^\+(\d)([fb])(\d)$/) : a.match(/^(\d)([fb]):(.+)$/);
        if (up) { const w = G.cells[+m[1]][m[2]][+m[3]]; if (!w || w.lv > 1) plan.shift(); else if (G.gold >= G.upCost(w)) { G.upgrade(+m[1], m[2], +m[3]); plan.shift(); did = true; } }
        else {
          const ci = +m[1], sd = m[2], id = m[3], si = G.cells[ci][sd].indexOf(null);
          if (si < 0) plan.shift();
          else if (G.gold >= T[id].cost) {
            const no = G.bag(ci, sd).filter(x => !DATA.fits(x, G.cells[ci].seg, sd) && T[x].cost <= G.gold);
            if (R() > skill && no.length && missed < 2) { G.place(ci, sd, si, no[Math.floor(R() * no.length)]); missed++; } else { G.place(ci, sd, si, id); plan.shift(); missed = 0; } did = true;
          }
        }
      } else { let best = null; for (const c of G.cells) for (const sd of ['f', 'b']) c[sd].forEach((w, si) => { if (w && w.lv < 2 && (!best || w.n / (w.lv + 1) > best.w.n / (best.w.lv + 1))) best = { w, a: [c.i, sd, si] }; }); if (best && G.gold >= G.upCost(best.w)) { G.upgrade(...best.a); did = true; } }
      for (const h in G.horm) if (!G.horm[h].cool && G.state === 'run' && G.items.length > 5) { const t = R() < skill ? G.cells.find(c => HORM[h].hit.includes(c.seg)) : G.cells[Math.floor(R() * G.cells.length)]; if (t) G.cast(h, t.i); }
      if (G.nextDrugs().length) G.setGuard(R() < skill ? DRUG[G.nextDrugs()[0]].hit : null); else G.setGuard(null);
      idle = did ? 0 : idle + 1;
      if ((G.state === 'ready' || (!stage.wait && G.cleared)) && idle > 1) { G.call(); idle = 0; }
    }
    if (G.wave !== wave) { wave = G.wave; log.push({ w: wave, t: Math.round(G.t), gold: G.gold, hp: G.hp, left: plan.length, leak: Object.assign({}, G.leaks) }); }
    G.step(.05); if (o.watch) o.watch(G); G.ev.length = 0;
  }
  log.push({ w: 'end', t: Math.round(G.t), gold: G.gold, hp: G.hp, left: plan.length, leak: G.leaks }); G.log = log; return G;
}
module.exports = { DATA, CORE, play, PLAN };
if (require.main === module) {
  const only = +process.argv[2] || 0;
  for (const st of DATA.STAGES) {
    if (only && st.id !== only) continue;
    for (const [skill, pace] of [[1, 1.4], [.65, 2.2], [.3, 2.8]]) {
      const N = 10, hp = [], lk = {}; let win = 0, t = 0;
      for (let s = 1; s <= N; s++) { const G = play(st, { seed: s, skill, pace }); hp.push(Math.round(G.hp)); win += G.state === 'win'; t += G.t; for (const k in G.leaks) lk[k] = (lk[k] || 0) + G.leaks[k] / N; if (only && s === 1) G.log.forEach(l => console.log('   ', JSON.stringify(l))); }
      console.log(`${st.id} ${st.n} · 맞힘 ${skill} · 이김 ${win}/${N} · 체액 ${hp.join(' ')} · ${Math.round(t / N)}초 · 샘 ${Object.entries(lk).map(([k, v]) => k + v.toFixed(1)).join(' ')}`);
    }
  }
}
