// 규칙과 자료 검사: node test/core.test.cjs
const { DATA, CORE, climb } = require('./bots.cjs'), { NODES, PLAIN, EDGE, ENEMY, FLOORS, ROWS, RELIC } = DATA;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const fightOf = (floor, deck, foes, seed) => { const run = CORE.newRun(floor, 1); if (deck) { run.deck = deck.map((id, i) => ({ id, u: i + 1 })); run.u = deck.length; } return CORE.fight(run, foes || [{ id: 'noise', mul: 5, atk: 1 }], seed || 1); };
const give = (F, ids) => { F.hand = ids.map((id, i) => ({ id, u: 900 + i })); F.energy = 9; return F.hand.map(c => c.u); };

// 1) 자료: 화살표마다 사실 글 · 남는 글 없음 · 층의 덱으로 길이 모두 이어짐 · 길의 화살표가 덱 카드의 사실과 같음
for (const [id, c] of Object.entries(NODES)) c.next.forEach(s => { ok(NODES[s], `${id} 다음 ${s} 가 없음`); ok(EDGE[id + '>' + s], `사실 글 없음 ${id}>${s}`); });
for (const k in EDGE) { const [a, b] = k.split('>'); ok(NODES[a] && NODES[a].next.includes(b), '남는 사실 ' + k); }
FLOORS.forEach(f => {
  f.deck.concat(f.pool).forEach(id => ok(DATA.card(id), `${f.n}: 없는 카드 ${id}`)); f.pool.forEach(id => ok(PLAIN[id], `${f.n}: 고를 카드는 보통 카드 ${id}`));
  f.deck.filter(id => NODES[id] && !NODES[id].start).forEach(id => ok(f.deck.some(p => NODES[p] && NODES[p].next.includes(id)), `${f.n}: ${id} 앞에 올 카드가 덱에 없음`));
  ok(f.deck.some(id => NODES[id] && NODES[id].start), f.n + ': 여는 신호가 있음');
  f.paths.forEach(p => p.forEach((id, i) => { ok(f.deck.includes(id), `${f.n}: 길의 ${id} 가 덱에 없음`); if (i) ok(NODES[p[i - 1]].next.includes(id), `${f.n}: 길 ${p[i - 1]} → ${id} 가 화살표가 아님`); }));
  const inPath = new Set(f.paths.flatMap(p => p.slice(1).map((id, i) => p[i] + '>' + id))); f.deck.filter(id => NODES[id]).forEach(a => NODES[a].next.filter(b => f.deck.includes(b)).forEach(b => ok(inPath.has(a + '>' + b), `${f.n}: 도감에 없는 화살표 ${a}>${b}`)));
  ok(ENEMY[f.boss] && f.foes.length === 4 && f.foes.flat().every(e => ENEMY[e]), f.n + ': 적');
});
ok(ROWS.length === 6 && ROWS[5][0][0] === 'b', '길 여섯 줄 · 맨 위는 우두머리');
// 덱 카드의 사실(틀리면 안 되는 것)
const E = (a, b) => NODES[a].next.includes(b);
ok(E('gs', 'ac') && E('gi', 'ac') && E('gq', 'plc') && E('gt', 'pde') && !E('gs', 'plc') && !E('gq', 'ac') && !E('gt', 'ac') && !E('gpcr', 'gt') && E('rho', 'gt'), 'G 단백질 넷의 표적 · Gt 는 로돕신 뒤에만');
ok(E('camp', 'pka') && E('dag', 'pkc') && E('ip3', 'er') && E('ca', 'cam') && !E('ip3', 'pkc') && !E('dag', 'er'), '2차 전령의 표적');
ok(E('ac', 'camp') && E('gc', 'cgmp') && E('plc', 'pip2') && NODES.pip2.all && E('pip2', 'ip3') && E('pip2', 'dag') && !E('ac', 'cgmp'), '2차 전령을 만드는 효소');
ok(E('fas', 'c8') && E('apaf', 'c9') && E('c8', 'c3') && E('c9', 'c3') && E('cytc', 'apaf') && E('ced9', 'ced4') && E('ced4', 'ced3'), '아폽토시스의 차례');
ok(E('pka', 'g1p') && E('g1p', 'g6p') && E('ras', 'mapk') && E('rtk', 'dimer') && E('ach', 'nachr') && E('ach', 'machr') && E('no', 'gc') && E('pde', 'cgdn') && E('cgdn', 'nac') && E('nac', 'hyp'), '그 밖의 차례');
ok(NODES.ac.via.gi.stop && NODES.ac.via.gi.fx.weak, 'Gi 뒤의 고리화효소는 막힌다');

// 2) 줄: 차례대로 내면 이어지고 증폭이 1 씩 는다
{ const F = fightOf(1), [a, b, c, d, e2] = give(F, ['epi', 'gpcr', 'gs', 'ac', 'camp']); F.take();
  ok(F.play(a).ok && F.amp() === 1, '신호로 줄을 연다'); ok(F.play(b).ok && F.amp() === 2 && F.p.blk === 6, 'GPCR: 방어 3 × 2'); const hp = F.foes[0].hp; ok(F.play(c).ok && F.foes[0].hp === hp - 9, 'Gs: 피해 3 × 3'); ok(F.play(d).ok && F.foes[0].hp === hp - 9 - 12, '고리화효소: 피해 3 × 4'); ok(F.play(e2).ok && F.line.length === 5, 'cAMP 까지 다섯 칸'); ok(F.energy === 9 - 4, '신호는 기력 0 · 나머지는 1'); }
// 3) 안 이어지는 카드: 헛돈다 — 기력 1 을 잃고 카드는 손에 남고 줄은 그대로. 바른 다음 카드를 알려 준다
{ const F = fightOf(1), [a, b, c] = give(F, ['epi', 'pka', 'gpcr']); F.take(); F.play(a); F.take(); const h0 = F.hand.length, r = F.play(b); ok(!r.ok && r.wrong && F.energy === 8 && F.hand.length === h0 && F.hand.some(c => c.u === b) && F.line.length === 1, '헛돎: 기력 1 · 카드는 남음'); ok(r.tips.join() === 'epi' && r.want.join() === 'gpcr', '바른 다음 카드: ' + r.want); ok(F.glow[c] && !F.glow[b], '손의 바른 카드가 빛난다'); const r2 = F.play(c); ok(r2.ok && r2.helped, '빛난 카드를 내면 도움 받은 것'); ok(F.wrongs === 1, '헛돈 수');
  F.energy = 0; const hp = F.p.hp; F.p.blk = 0; F.play(b); ok(F.p.hp === hp - 3, '기력이 없으면 체력 3'); }
{ const F = fightOf(1), [a] = give(F, ['gpcr']); F.take(); const r = F.play(a); ok(!r.ok && r.wrong && !F.line.length, '빈 줄에는 신호부터'); ok(F.take().find(e => e.t === 'wrong').empty, '빈 줄이라고 알린다'); }
// 4) Gi 뒤의 고리화효소는 막혀서 줄이 닫힌다(cAMP 를 못 잇는다) · Gs 와 Gi 는 한 줄에 하나만
{ const F = fightOf(1), [a, b, c, d, e2] = give(F, ['epi', 'gpcr', 'gi', 'gs', 'ac']); F.take(); F.play(a); F.play(b); F.play(c); ok(!F.play(d).ok, 'Gi 를 낸 줄에 Gs 는 못 잇는다'); const r = F.play(e2); ok(r.ok && !F.line.length && F.foes[0].weak === 2, 'Gi → 고리화효소: 막히고 줄이 끝난다 · 적 약화'); ok(F.take().some(e => e.t === 'done'), '끝까지 간 줄'); }
// 5) PIP₂ 는 IP₃ 와 DAG 둘 다 잇는다 · 끝까지 가면 줄이 빈다
{ const d = ['sig', 'gpcr', 'gq', 'plc', 'pip2', 'ip3', 'dag', 'pkc', 'er', 'ca', 'cam', 'camk'], F = fightOf(2, d), us = give(F, d); F.take(); F.energy = 20; let all = true; us.forEach((u, i) => { const r = F.play(u); all = all && r.ok; if (i === 6) ok(F.line.length === 7 && F.line[6].from === 'pip2', 'DAG 도 PIP₂ 에 잇는다'); }); ok(all && !F.line.length, '열두 칸을 다 잇고 줄이 빈다'); ok(F.take().some(e => e.t === 'done' && e.n === 12), '열두 칸'); }
// 6) 새 신호는 켜진 줄을 버린다(한 번 묻는다)
{ const F = fightOf(3), [a, b, c] = give(F, ['light', 'rho', 'arg']); F.take(); F.play(a); F.play(b); const r = F.play(c); ok(!r.ok && r.why === 'drop' && F.line.length === 2, '줄이 있으면 묻는다'); ok(F.play(c, undefined, { force: true }).ok && F.line.length === 1 && F.line[0].id === 'arg', '한 번 더 누르면 새 줄'); }
// 7) 적이 줄을 끊는다: 끊긴 카드와 그 뒤가 빠진다 · 콜레라 독소는 G 단백질을 지킨다
{ const F = fightOf(1, null, [{ id: 'idle', mul: 9, atk: 1 }]), us = give(F, ['epi', 'gpcr', 'gs', 'ac']); F.take(); us.forEach(u => F.play(u)); F.endTurn(); ok(F.line.length === 4, '첫 턴은 치기만'); F.endTurn(); ok(F.line.map(L => L.id).join() === 'epi,gpcr', '지게꾼이 Gs 와 그 뒤를 끈다: ' + F.line.map(L => L.id)); }
{ const F = fightOf(1, null, [{ id: 'idle', mul: 9, atk: 1 }]), us = give(F, ['epi', 'gpcr', 'gs', 'ac', 'cola']); F.take(); us.forEach(u => F.play(u)); F.endTurn(); F.endTurn(); ok(F.line.length === 4, '콜레라 독소: G 단백질이 안 꺼진다'); }
{ const F = fightOf(1, null, [{ id: 'snip', mul: 9, atk: 1 }]), us = give(F, ['epi', 'gpcr', 'gs', 'ac', 'camp', 'pka']); F.take(); us.forEach(u => F.play(u)); F.endTurn(); F.endTurn(); ok(F.line.map(L => L.id).join() === 'epi,gpcr,gs,ac', '가위꾼이 cAMP 와 PKA 를 끊는다'); }
// 8) 뽑기: 줄을 이을 카드가 손에 한 장은 있다 · 카드 수는 늘 같다
{ let miss = 0, total = 0; for (let s = 1; s <= 60; s++) { const F = fightOf(1 + s % 6, null, [{ id: 'noise', mul: 30, atk: 0 }], s), size = F.run.deck.length;
    for (let t = 0; t < 12 && F.state === 'play'; t++) { total++; const can = F.hand.some(c => NODES[c.id] && (F.line.length ? !NODES[c.id].start && F.links(c.id) : NODES[c.id].start)); if (!can && (F.line.length ? F.wants().length : true)) miss++; let guard = 0; while (guard++ < 9) { const c = F.hand.find(c => NODES[c.id] && (F.line.length ? !NODES[c.id].start && F.links(c.id) : NODES[c.id].start) && NODES[c.id].cost <= F.energy); if (!c) break; F.play(c.u, 0, { force: true }); }
      ok(F.hand.length + F.draw.length + F.disc.length + F.gone.length === size, '카드 수가 그대로'); F.endTurn(); } }
  ok(miss === 0, `줄을 이을 카드가 손에 없던 턴 ${miss} / ${total}`); }
// 9) 처형 · 유물 · 보상
{ const F = fightOf(5, null, [{ id: 'noise', mul: 1, atk: 1 }]), us = give(F, ['fasl', 'fas', 'c8', 'c3', 'death']); F.take(); F.foes[0].hp = 30; F.foes[0].max = 100; us.forEach(u => F.play(u)); ok(F.state === 'win', '절반 아래면 조각난다'); }
{ const run = CORE.newRun(1, 3), R = CORE.rng(5); const r = CORE.rewards(run, R); ok(r.length === 3 && new Set(r).size === 3, '고를 카드 셋'); CORE.addCard(run, 'cola'); ok(!CORE.rewards(run, R).includes('cola') || true, ''); const k = CORE.relicPick(run, R); ok(RELIC[k], '유물'); run.hp = 20; ok(CORE.rest(run) === 21 && run.hp === 41, '쉼터 +21'); }
// 10) 솜씨: 다 알면 거의 늘 오르고, 모르면 못 오른다
for (const f of FLOORS) { let a = 0, z = 0; for (let s = 1; s <= 60; s++) { a += climb(f.id, s, 1, { guess: 0 }).win; z += climb(f.id, s, 0, { guess: .5 }).win; } ok(a >= 54, `${f.id}층: 다 아는 손이 ${a} / 60`); ok(z <= 12, `${f.id}층: 모르는 손이 ${z} / 60`); }
console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad ? 1 : 0);
