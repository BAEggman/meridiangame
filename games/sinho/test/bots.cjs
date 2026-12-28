// 가상 손: node test/bots.cjs [층] [번 수]  — 층마다 솜씨 셋(다 앎 · 일곱 할 · 모름)으로 끝까지 올라 이기는 비율을 잰다.
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'core.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const DATA = globalThis.DATA, CORE = globalThis.CORE, { NODES, FLOORS, ROWS, EDGE } = DATA;

// 한 전투를 치른다. know(사실 열쇠) 가 참인 화살표만 안다. 모르는 카드는 가끔 찍는다
function battle(F, know, R, guess) {
  let guard = 0;
  while (F.state === 'play' && guard++ < 400) {
    let moved = true, steps = 0;
    while (moved && F.state === 'play' && steps++ < 30) {
      moved = false;
      const incoming = F.alive().reduce((a, e) => { const it = F.intent(e); return a + it.a * it.x; }, 0);
      const sig = F.hand.filter(c => NODES[c.id]), plain = F.hand.filter(c => !NODES[c.id]);
      const target = F.alive().slice().sort((a, b) => a.hp - b.hp)[0];
      // 줄이 없으면 신호부터
      if (!F.line.length) { const s = sig.find(c => NODES[c.id].start); if (s) { F.play(s.u, target.i, { force: true }); moved = true; continue; } }
      // 아는 화살표로 이어지는 카드
      const fit = sig.filter(c => !NODES[c.id].start && F.links(c.id) && NODES[c.id].cost <= F.energy);
      const sure = fit.find(c => { const from = F.line.slice().reverse().find(L => NODES[L.id].next.includes(c.id)); return know(from.id + '>' + c.id); });
      if (sure) { F.play(sure.u, target.i); moved = true; continue; }
      // 보통 카드
      const cheap = plain.filter(c => DATA.card(c.id).cost <= F.energy);
      const pow = cheap.find(c => ['pow'].includes(DATA.card(c.id).kind) || DATA.card(c.id).fx.en || DATA.card(c.id).fx.draw);
      if (pow) { F.play(pow.u, target.i); moved = true; continue; }
      // 모르는 카드를 찍어 본다(기력이 남았고 손에 신호 카드가 있을 때)
      const blind = sig.filter(c => !NODES[c.id].start && !F.glow[c.u]);
      const lit = sig.find(c => F.glow[c.u] && NODES[c.id].cost <= F.energy);
      if (lit) { F.play(lit.u, target.i); moved = true; continue; }
      if (F.energy >= 1 && blind.length && F.line.length && R() < guess) { const c = blind[Math.floor(R() * blind.length)]; if (!F.links(c.id) || NODES[c.id].cost <= F.energy) { F.play(c.u, target.i); moved = true; continue; } }
      const g = cheap.find(c => DATA.card(c.id).fx.b), h = cheap.find(c => DATA.card(c.id).fx.d);
      if (g && incoming > F.p.blk) { F.play(g.u, target.i); moved = true; continue; }
      if (h) { F.play(h.u, target.i); moved = true; continue; }
      if (g) { F.play(g.u, target.i); moved = true; continue; }
    }
    if (F.state === 'play') F.endTurn();
  }
  return F;
}
// 한 층을 오른다. 돌려주는 것: { win, hp, row, turns, wrongs, made }
function climb(floor, seed, skill, o = {}) {
  const R = CORE.rng(seed * 7919 + 13), run = CORE.newRun(floor, seed), stat = { turns: 0, wrongs: 0, made: 0, fights: 0 };
  const knows = {}; const know = k => { if (!(k in knows)) knows[k] = R() < skill; return knows[k]; };
  while (!run.over) {
    const ch = CORE.choices(run);
    // 길 고르기: 체력이 낮으면 쉼터, 아니면 싸움 쪽
    let node = ch.find(n => n[0] === 'r' && run.hp < run.max * .6) || ch.find(n => n[0] === 'e' && run.hp > run.max * .7) || ch.find(n => n[0] === 't') || ch.find(n => n[0] === 'f') || ch[0];
    if (node[0] === 'r') CORE.rest(run);
    else if (node[0] === 't') { const k = CORE.relicPick(run, R); if (k) run.relics.push(k); }
    else {
      const F = battle(CORE.fight(run, CORE.foesAt(run, node), Math.floor(R() * 1e9)), know, R, o.guess === undefined ? .5 : o.guess);
      stat.turns += F.turn; stat.wrongs += F.wrongs; stat.made += F.made; stat.fights++;
      if (F.state !== 'win') { run.over = 'loss'; break; }
      if (node[0] === 'e') { const k = CORE.relicPick(run, R); if (k) run.relics.push(k); }
      if (node[0] !== 'b') { const r = CORE.rewards(run, R); if (r.length) CORE.addCard(run, r[0]); }
    }
    CORE.advance(run);
  }
  return Object.assign(stat, { win: run.over === 'clear', hp: run.hp, row: run.row });
}
module.exports = { DATA, CORE, battle, climb };
if (require.main === module) {
  const only = process.argv[2] ? [+process.argv[2]] : FLOORS.map(f => f.id), N = +process.argv[3] || 300;
  for (const fl of only) {
    const out = [];
    for (const [nm, sk, gs] of [['다 앎', 1, 0], ['일곱 할', .7, .5], ['모름', 0, .5]]) {
      let w = 0, hp = 0, t = 0, row = 0, wr = 0;
      for (let s = 1; s <= N; s++) { const r = climb(fl, s, sk, { guess: gs }); w += r.win; hp += r.win ? r.hp : 0; t += r.turns; row += r.row; wr += r.wrongs; }
      out.push(`${nm} ${Math.round(100 * w / N)}% (남은 체력 ${w ? Math.round(hp / w) : '-'} · ${Math.round(t / N)}턴 · 헛돎 ${Math.round(wr / N)} · 오른 줄 ${(row / N).toFixed(1)})`);
    }
    console.log(`${fl}층 ${FLOORS[fl - 1].n}: ` + out.join(' | '));
  }
}
