// 가상 놀이꾼. 난이도를 잰다: node test/bots.cjs [판 1 ~ 6] [번 수]. 검사(core.test.cjs)에서도 쓴다.
//   아래 차례(PLAN)대로 세우고, 물음에 답하고, 호르몬을 쓰고, 잠긴 것을 두드려 푼다. skill 만큼만 한 번에 맞히고, 틀리면 다른 줄에 놓았다가 다시 놓는다.
const fs = require('fs'), path = require('path'), rd = p => fs.readFileSync(path.resolve(__dirname, p), 'utf8');
const { DATA, CORE } = new Function(['data', 'core'].map(f => rd(`../src/${f}.js`)).join('\n') + '\nreturn { DATA, CORE };')();
const { T, HORM, DRUG, STAGES, COLS } = DATA;
// 차례: '줄 칸:수송체'. 칸 0 이 들어오는 쪽
const PLAN = {
  1: 'p7:pump p0:sglt2 p6:pump p1:sglt2 p4:sglt1 p2:sglt2 p5:sglt1 p3:sglt2',
  2: 'p7:pump p0:sglt2 p1:nhe3 p6:pump p2:aqp1 p5:napi p4:sglt1 p3:nhe3',
  3: 'tal7:pump tal0:nkcc2 tal1:romk dl0:aqp1 p7:pump p0:sglt2 tal6:pump tal2:nkcc2 dl1:aqp1 p1:aqp1 tal3:nkcc2 dl2:aqp1 tal4:romk p2:sglt2 tal5:nkcc2 dl3:aqp1',
  4: 'dct7:pump dct0:ncc tal7:pump tal0:nkcc2 tal1:romk dl0:aqp1 p7:pump p0:sglt2 dct1:ncc dct6:pump tal2:nkcc2 dct2:ncc dl1:aqp1 p1:aqp1 tal3:romk dct3:ncc tal4:nkcc2 dl2:aqp1 p2:sglt2',
  5: 'pc7:pump pc0:enac pc1:aqp2 tal7:pump tal0:nkcc2 pc2:romk tal1:romk dct7:pump dct0:ncc dl0:aqp1 p7:pump p0:sglt2 pc6:pump pc3:enac pc4:aqp2 tal2:nkcc2 pc5:romk dct1:ncc dl1:aqp1 tal3:nkcc2 dct2:ncc dl2:aqp1 p1:sglt2',
  6: 'p7:pump p0:sglt2 p1:nhe3 tal7:pump tal0:nkcc2 tal1:romk dl0:aqp1 pc1:aqp2 pc7:pump pc0:enac pc2:romk dct7:pump dct0:ncc p2:aqp1 pc3:enac dl1:aqp1 tal2:nkcc2 pc4:aqp2 pc5:romk dct1:ncc p4:sglt1 tal3:nkcc2 dl2:aqp1 pc6:enac dct2:ncc p3:sglt2 tal4:romk',
};
const WHO = { 잘함: { skill: 1, tick: .4, pry: .7 }, 보통: { skill: .8, tick: .9, pry: .35 }, 서툼: { skill: .55, tick: 1.6, pry: .14 } };
const steps = id => PLAN[id].split(' ').map(s => { const m = /^([a-z]+)(\d):(\w+)$/.exec(s); return { seg: m[1], col: +m[2], id: m[3] }; });

// 한 판. o: skill 한 번에 맞히는 정도 · tick 손이 한 번 가는 사이(초) · pry 잠긴 것을 한 번 두드릴 확률 · plan 다른 차례 · idle 아무것도 안 한다
function play(id, o = {}) {
  const stage = STAGES.find(s => s.id === +id), G = CORE.game(stage, { seed: o.seed || 1 }), R = CORE.rng((o.seed || 1) * 977 + 5), skill = o.skill === undefined ? 1 : o.skill, tick = o.tick || .4;
  const plan = (o.plan ? o.plan.split(' ').map(s => { const m = /^([a-z]+)(\d):(\w+)$/.exec(s); return { seg: m[1], col: +m[2], id: m[3] }; }) : steps(id)), li = seg => G.lanes.findIndex(l => l.seg === seg), log = [];
  let at = 0, wait = 0, t = 0, missed = {};
  const count = (list, seg, k, far) => list.filter(i => !i.gone && G.lanes[i.li].seg === seg && i.k === k && i.s < CORE.LEN * (far || .7)).length;
  const hand = () => {
    // 물음 · 방패
    const a = G.nextAsk(); if (a && (G.wave === 0 || G.next > 0)) { const ok = R() < skill; G.answer(ok ? a.a : a.opts.find(x => x !== a.a)); if (!ok) log.push('ask:' + a.key); }
    if (G.needGuard()) { const d = DRUG[G.nextDrugs()[0]], ok = R() < skill; G.setGuard(ok ? d.hit : stage.bag.find(x => x !== d.hit && x !== 'pump') || d.hit); if (!ok) log.push('guard:' + d.hit); }
    if (G.wave === 0 && G.canCall() && (at >= Math.min(2, plan.length) || G.t > 14)) G.call();
    // 잠긴 것
    G.lanes.forEach(L => L.tiles.forEach((w, col) => { if (w && w.lock > 0 && R() < (o.pry === undefined ? .7 : o.pry)) G.pry(L.i, col); }));
    // 호르몬
    const want = { adh: () => li('pc') >= 0 && G.lanes[li('pc')].tiles.some(w => w && w.id === 'aqp2') && count(G.items, 'pc', 'h2o') >= 1, ald: () => count(G.vitems, 'pc', 'k') >= 2 || count(G.items, 'pc', 'na') >= 4, pth: () => count(G.items, 'dct', 'ca') >= 1, ang: () => G.items.filter(i => !i.gone && G.lanes[i.li].seg === 'p' && i.k !== 'h2o' && i.k !== 'drug').length >= 4 };
    for (const h in G.horm) if (G.horm[h].cool <= 0 && want[h]()) { const ok = R() < skill || missed['h' + h], to = ok ? li(HORM[h].hit[0]) : G.lanes.findIndex(l => !HORM[h].hit.includes(l.seg)); if (to < 0) { G.cast(h, li(HORM[h].hit[0])); } else { G.cast(h, to); if (!ok) { missed['h' + h] = 1; log.push('horm:' + h); } } break; }
    // 세우기
    if (o.idle || at >= plan.length) return; const s = plan[at], L = li(s.seg); if (L < 0 || !G.cards[s.id]) { at++; return; } if (G.lanes[L].tiles[s.col]) { at++; return; } if (!G.can(s.id)) return;
    if (R() >= skill && !missed[s.id]) {      // 틀린 줄(또는 근위세뇨관의 틀린 쪽)에 먼저 놓아 본다
      missed[s.id] = 1; const wrong = []; G.lanes.forEach(l => { for (let c = 0; c < COLS; c++) if (!l.tiles[c] && !DATA.fits(s.id, l.seg, c)) wrong.push([l.i, c]); });
      if (wrong.length) { const [a, b] = wrong[Math.floor(R() * wrong.length)]; G.place(a, b, s.id); log.push('place:' + s.id); return; }
    }
    if (G.place(L, s.col, s.id) === 'ok') at++;
  };
  while (!G.over() && t < 900) { G.step(.05); t += .05; wait -= .05; if (wait <= 0) { wait = tick; hand(); } G.take(); }
  return { G, win: G.state === 'win', hp: Math.round(G.hp), stars: G.state === 'win' ? (G.hp >= 90 ? 3 : G.hp >= 60 ? 2 : 1) : 0, t: Math.round(t), built: at, log, lost: G.lost };
}

if (require.main === module) {
  const ids = process.argv[2] ? [process.argv[2]] : STAGES.map(s => s.id), N = +process.argv[3] || 30;
  for (const id of ids) {
    console.log(`판 ${id} ${STAGES.find(s => s.id === +id).n}`);
    for (const who in WHO) {
      let win = 0, hp = 0, st = 0, t = 0, built = 0; const lost = {};
      for (let i = 1; i <= N; i++) { const r = play(id, Object.assign({ seed: i * 31 + 7 }, WHO[who])); win += r.win; hp += r.hp; st += r.stars; t += r.t; built += r.built; for (const k in r.lost) lost[k] = (lost[k] || 0) + r.lost[k]; }
      console.log(`  ${who}  이김 ${Math.round(win / N * 100)}%  남은 체액 ${Math.round(hp / N)}  별 ${(st / N).toFixed(1)}  ${Math.round(t / N)}초  세운 것 ${(built / N).toFixed(1)}/${steps(id).length}  샌 것 ${Object.entries(lost).map(([k, n]) => `${k} ${(n / N).toFixed(1)}`).join(' · ') || '없음'}`);
    }
    const idle = play(id, { idle: true, seed: 3 }), pumps = play(id, { seed: 3, plan: steps(id).filter(s => s.id === 'pump').map(s => `${s.seg}${s.col}:pump`).join(' ') });
    console.log(`  아무것도 안 함: ${idle.win ? '이김(!)' : '짐'} ${idle.t}초  ·  펌프만: ${pumps.win ? '이김(!)' : '짐'} ${pumps.t}초`);
  }
}
module.exports = { DATA, CORE, play, PLAN, WHO, steps };
