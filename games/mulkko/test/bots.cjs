// 가상 놀이꾼. 난이도를 잰다: node test/bots.cjs [판 1 ~ 6] [번 수]. 검사(core.test.cjs · ui.cjs)에서도 쓴다.
//   아래 차례(PLAN)대로 세우고, 물음에 답하고, 호르몬을 쓰고, 잠긴 것을 두드려 푼다. skill 만큼만 한 번에 맞히고, 틀리면 다른 줄에 놓았다가 다시 놓는다.
const fs = require('fs'), path = require('path'), rd = p => fs.readFileSync(path.resolve(__dirname, p), 'utf8');
const { DATA, CORE } = new Function(['data', 'core'].map(f => rd(`../src/${f}.js`)).join('\n') + '\nreturn { DATA, CORE };')();
const { T, HORM, DRUG, STAGES, COLS } = DATA;
// 차례: '구간 막 칸:수송체'. 막 b 기저외측막 · f 관강막, 칸 0 이 들어오는 쪽
const PLAN = {
  1: 'p1b7:pump p1f0:sglt2 p1b3:glut p2b7:pump p2f0:sglt1 p2b3:glut dlf0:aqp1 dlb3:aqp1 p1b6:pump p1f2:sglt2 p2f2:sglt1 dlf2:aqp1 p1b1:glut p2b6:pump p1f4:sglt2 dlb5:aqp1 p2f4:sglt1 p2b1:glut dlf4:aqp1',
  2: 'p1b7:pump p1f0:sglt2 p1b3:glut p1f1:nhe3 p2b7:pump p2f1:nhe3 p2b0:oat p2f0:sglt1 p2b3:glut dlf0:aqp1 dlb3:aqp1 p1f2:aqp1 p1b5:aqp1 p1b6:pump p1b0:oat p1f3:sglt2 p2b1:oat p2f2:aqp1 p2b5:aqp1 dlf2:aqp1 p1f4:nhe3 p2f3:nhe3 p1b1:glut p2b6:pump p1f5:sglt2 dlf4:aqp1 dlb5:aqp1 p2f4:sglt1 p1f6:aqp1',
  3: 'talb7:pump talf0:nkcc2 talb3:clc dctb7:pump dctf0:ncc talf1:romk dctb3:clc dlf0:aqp1 dlb3:aqp1 talf2:nkcc2 dctf1:ncc talb6:pump dlf2:aqp1 dctb6:pump talb1:clc talf3:nkcc2 dctf2:ncc dlf4:aqp1 dctb1:clc talf4:romk talf5:nkcc2 dctf3:ncc dlb5:aqp1',
  4: 'talb7:pump talf0:nkcc2 talb3:clc pcb7:pump pcf0:enac dctb7:pump dctf0:ncc pcf1:aqp2 pcb2:aqp34 talf1:romk dctb3:clc pcf6:romk pcb6:pump pcf2:enac talf2:nkcc2 dctf1:ncc talb6:pump pcf3:aqp2 dctb6:pump talb1:clc pcf5:romk talf3:nkcc2 dctf2:ncc pcf4:enac pcb4:aqp34 dctb1:clc',
  5: 'iaf0:hatp iab0:ae pcb7:pump pcf0:enac ibb0:hatp ibf2:ae iaf1:hkatp iab1:ae ibb1:hatp pcf6:romk pcf1:aqp2 pcb2:aqp34 pcb6:pump iaf3:hatp ibf4:ae pcf2:enac iab7:pump iaf4:hkatp ibb7:pump iab2:ae ibb2:hatp pcf5:romk pcf3:aqp2 ibf5:ae pcf4:enac',
  6: 'p1b7:pump p1f0:sglt2 p1b3:glut talb7:pump talf0:nkcc2 talb3:clc pcb7:pump pcf1:aqp2 pcb2:aqp34 pcf0:enac dctb7:pump dctf0:ncc dctb3:clc talf1:romk pcf6:romk pcb6:pump p1f2:sglt2 pcf2:enac talf2:nkcc2 dctf1:ncc pcf3:aqp2 p1b6:pump talb1:clc dctf2:ncc p1b1:glut p1f4:sglt2 talf3:nkcc2 pcf5:romk pcf4:enac pcb4:aqp34 dctb1:clc',
};
const WHO = { 잘함: { skill: 1, tick: .4, pry: .7 }, 보통: { skill: .8, tick: .9, pry: .35 }, 서툼: { skill: .55, tick: 1.6, pry: .14 } };
const parse = s => { const m = /^(p1|p2|dl|tal|dct|pc|ia|ib)([bf])(\d):(\w+)$/.exec(s); if (!m) throw new Error('차례를 못 읽음: ' + s); return { seg: m[1], side: m[2], col: +m[3], id: m[4] }; }, steps = id => PLAN[id].split(' ').map(parse);

// 손 하나. 규칙(G)에 붙어 tick(초) 마다 할 일을 한다. 화면 검사에서도 이 함수를 글로 옮겨 쓰므로 밖의 것은 모두 인자로 받는다
//   o: skill 한 번에 맞히는 정도 · tick 손이 한 번 가는 사이(초) · pry 잠긴 것을 한 번 두드릴 확률 · idle 아무것도 안 한다
function bot(G, plan, o, DATA, CORE) {
  const { HORM, DRUG, COLS } = DATA, R = CORE.rng((o.seed || 1) * 977 + 5), skill = o.skill === undefined ? 1 : o.skill, every = o.tick || .4, stage = G.stage, bi = seg => G.blocks.findIndex(b => b.seg === seg), missed = {}, me = { at: 0, log: [], wait: 0 }, log = me.log;
  const count = (list, seg, k) => { const b = bi(seg); let n = 0; for (const i of list) if (!i.gone && i.bi === b && i.k === k && i.s < CORE.LEN * .7) n += i.n; return n; };
  const hand = () => {
    // 물음 · 방패
    const a = G.nextAsk(); if (a && (G.wave === 0 || G.next > 0)) { const ok = R() < skill; G.answer(ok ? a.a : a.opts.find(x => x !== a.a)); if (!ok) log.push('ask:' + a.key); }
    if (G.needGuard()) G.setGuard(G.nextDrugs().filter(d => { const ok = R() < skill; if (!ok) log.push('guard:' + d); return ok; }).map(d => DRUG[d].hit));
    if (G.wave === 0 && G.canCall() && (me.at >= Math.min(o.first || 3, plan.length) || G.t > 16)) G.call();
    // 잠긴 것
    G.lanes.forEach(L => L.tiles.forEach((w, col) => { if (w && w.lock > 0 && R() < (o.pry === undefined ? .7 : o.pry)) G.pry(L.i, col); }));
    // 호르몬
    const pc = bi('pc'), busy = b => G.items.filter(i => i.bi === b.i).length, want = { adh: () => pc >= 0 && G.laneOf('pc', 'f').tiles.some(w => w && w.id === 'aqp2') && count(G.items, 'pc', 'h2o') >= 1, ald: () => count(G.vitems, 'pc', 'k') >= 2 || count(G.items, 'pc', 'na') >= 4, pth: () => count(G.items, 'dct', 'ca') >= 1, ang: () => G.items.filter(i => !i.gone && ['p1', 'p2'].includes(G.blocks[i.bi].seg) && i.k !== 'h2o' && i.k !== 'drug').length >= 4 };
    for (const h in G.horm) if (G.horm[h].cool <= 0 && want[h]()) { const ok = R() < skill || missed['h' + h], hits = G.blocks.filter(b => HORM[h].hit.includes(b.seg)).sort((x, y) => busy(y) - busy(x)), off = G.blocks.find(b => !HORM[h].hit.includes(b.seg)); G.cast(h, ok || !off ? hits[0].i : off.i); if (!ok && off) { missed['h' + h] = 1; log.push('horm:' + h); } break; }
    // 세우기
    if (o.idle || me.at >= plan.length) return; const s = plan[me.at], L = G.laneOf(s.seg, s.side); if (!L || !G.cards[s.id] || L.tiles[s.col]) { me.at++; return; } if (!G.can(s.id)) return;
    if (R() >= skill && !missed[s.id]) {      // 틀린 줄(구간이나 막)에 먼저 놓아 본다
      missed[s.id] = 1; const wrong = []; G.lanes.forEach(l => { if (!DATA.fits(s.id, l.seg, l.side)) for (let c = 0; c < COLS; c++) if (!l.tiles[c]) wrong.push([l.i, c]); });
      if (wrong.length) { const [x, y] = wrong[Math.floor(R() * wrong.length)]; G.place(x, y, s.id); log.push('place:' + s.id); return; }
    }
    if (G.place(L.i, s.col, s.id) === 'ok') me.at++;
  };
  me.tick = dt => { me.wait -= dt; if (me.wait <= 0) { me.wait = every; hand(); return true; } return false; };
  return me;
}
// 한 판을 끝까지. o: 위에 더해 seed · plan 다른 차례 · watch 일어난 일을 본다
function play(id, o = {}) {
  const stage = STAGES.find(s => s.id === +id), G = CORE.game(stage, { seed: o.seed || 1 }), B = bot(G, o.plan ? o.plan.split(' ').map(parse) : steps(id), o, DATA, CORE), max = { items: 0, cell: 0 }, curve = []; let t = 0;
  while (!G.over() && t < 900) {
    G.step(.05); t += .05; if (B.tick(.05)) { max.items = Math.max(max.items, G.items.length + G.vitems.length); max.cell = Math.max(max.cell, G.citems.length); }
    if (o.curve && Math.floor(t / 10) > curve.length) curve.push([Math.round(t), G.wave, Math.round(G.hp), Math.floor(G.pow), B.at, G.blocks.map(b => b.why).join('/')]); for (const e of G.take()) if (o.watch) o.watch(e, G, t);
  }
  return { G, win: G.state === 'win', hp: Math.round(G.hp), stars: G.state === 'win' ? (G.hp >= 90 ? 3 : G.hp >= 60 ? 2 : 1) : 0, t: Math.round(t), built: B.at, log: B.log, lost: G.lost, gates: G.blocks.filter(b => !b.gate).length, max, curve };
}

if (require.main === module) {
  const ids = process.argv[2] ? [process.argv[2]] : STAGES.map(s => s.id), N = +process.argv[3] || 30;
  for (const id of ids) {
    console.log(`판 ${id} ${STAGES.find(s => s.id === +id).n}`);
    for (const who in WHO) {
      let win = 0, hp = 0, st = 0, t = 0, built = 0, gates = 0; const lost = {};
      for (let i = 1; i <= N; i++) { const r = play(id, Object.assign({ seed: i * 31 + 7 }, WHO[who])); win += r.win; hp += r.hp; st += r.stars; t += r.t; built += r.built; gates += r.gates; for (const k in r.lost) lost[k] = (lost[k] || 0) + r.lost[k]; }
      console.log(`  ${who}  이김 ${Math.round(win / N * 100)}%  남은 체액 ${Math.round(hp / N)}  별 ${(st / N).toFixed(1)}  ${Math.round(t / N)}초  세운 것 ${(built / N).toFixed(1)}/${steps(id).length}  물꼬 ${(gates / N).toFixed(1)}  샌 것 ${Object.entries(lost).map(([k, n]) => `${k} ${(n / N).toFixed(1)}`).join(' · ') || '없음'}`);
    }
    const idle = play(id, { idle: true, seed: 3 }), pumps = play(id, { seed: 3, plan: steps(id).filter(s => s.id === 'pump').map(s => `${s.seg}${s.side}${s.col}:pump`).join(' ') });
    console.log(`  아무것도 안 함: ${idle.win ? '이김(!)' : '짐'} ${idle.t}초  ·  펌프만: ${pumps.win ? '이김(!)' : '짐'} ${pumps.t}초`);
  }
}
module.exports = { DATA, CORE, play, bot, PLAN, WHO, steps, parse };
