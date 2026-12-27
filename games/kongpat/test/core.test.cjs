// 규칙과 자료 검사: node test/core.test.cjs
const { DATA, CORE, play, PLAN } = require('./bots.cjs'), { T, SEG, STAGES, HORM, DRUG, ITEM, P } = DATA;
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const run = (G, s, f) => { for (let t = 0; t < s; t += .05) { G.step(.05); if (f) f(G); } };
const one = (cells, o = {}) => CORE.game(Object.assign({ id: 99, path: STAGES[0].path, vein: STAGES[0].vein, gold: 9999, wait: 0, bag: null, waves: [[]], cells }, o), { seed: 1 });

// 1) 자리: 덱(L17a ~ f · 배설계 카드)의 짝 그대로인가. 구간마다 [관강막, 기저외측막]
const DECK = { p1: [['sglt2', 'nhe3', 'napi', 'aqp1'], ['pump', 'glut']], p2: [['sglt1', 'nhe3', 'napi', 'aqp1'], ['pump', 'glut']], dl: [['aqp1'], ['pump']], tal: [['nkcc2', 'romk', 'nhe3'], ['pump', 'clc']], dct: [['ncc', 'romk'], ['pump', 'clc']], pc: [['enac', 'romk', 'aqp2'], ['pump', 'aqp34']], ia: [['hatp', 'hkatp'], ['ae', 'pump', 'clc']], ib: [['ae'], ['hatp', 'pump', 'clc']] };
for (const s in DECK) ['f', 'b'].forEach((sd, i) => { const a = Object.keys(T).filter(id => DATA.fits(id, s, sd)).sort().join(), b = DECK[s][i].slice().sort().join(); ok(a === b, `${SEG[s].n} ${sd}: ${a} ≠ ${b}`); });
ok(JSON.stringify(T.sglt2.take) === '{"na":1,"glu":1}', 'SGLT2 1 : 1'); ok(JSON.stringify(T.sglt1.take) === '{"na":2,"glu":1}', 'SGLT1 2 : 1'); ok(JSON.stringify(T.nkcc2.take) === '{"na":1,"k":1,"cl":2}', 'NKCC2 1 : 1 : 2'); ok(JSON.stringify(T.ncc.take) === '{"na":1,"cl":1}', 'NCC 1 : 1'); ok(T.pump.give.na === 3, '펌프 Na⁺ 셋');
ok(DRUG.furosemide.hit === 'nkcc2' && DRUG.thiazide.hit === 'ncc' && DRUG.amiloride.hit === 'enac' && DRUG.gliflozin.hit === 'sglt2', '약의 표적'); ok(HORM.ald.hit.join() === 'pc' && HORM.adh.hit.join() === 'pc' && HORM.pth.hit.join() === 'dct' && HORM.ang.hit.join() === 'p1,p2', '호르몬이 듣는 곳');

// 2) 판마다: 자리에 맞는 것이 주머니에 있고, 틀린 것도 있어 고를 거리가 된다 · 그림에 쓰는 글자
for (const st of STAGES) {
  const G = CORE.game(st, { seed: 1 }); G.cells.forEach(c => ['f', 'b'].forEach(sd => { if (!c[sd].length) return; const bag = G.bag(c.i, sd); ok(bag.some(x => DATA.fits(x, c.seg, sd)), `${st.id}판 ${c.seg} ${sd}: 맞는 것 없음`); ok(bag.filter(x => !DATA.fits(x, c.seg, sd)).length >= 2, `${st.id}판 ${c.seg} ${sd}: 헷갈릴 것이 모자람`); ok(bag.length <= 8 && new Set(bag).size === bag.length, `${st.id}판 주머니 크기`); }));
  st.waves.forEach((w, i) => w.forEach(([k, c, gap, from]) => { ok(k.startsWith('v:') ? ITEM[k.slice(2)] : k.startsWith('drug:') ? DRUG[k.slice(5)] : P[k], `${st.id}판 ${i + 1}물결 ${k}`); ok(c > 0 && gap > 0 && from >= 0, `${st.id}판 ${i + 1}물결 수`); }));
  ok(st.fresh.every(id => (st.bag || Object.keys(T)).includes(id)), st.id + '판 새 수송체'); ok((st.drugs || []).every(d => st.waves.some(w => w.some(g => g[0] === 'drug:' + d))), st.id + '판 약이 실제로 온다');
}

// 3) 틀리면 튕기고 여섯 할을 돌려받는다 · 맞으면 선다 · 찬 자리에는 못 놓는다 · 돈이 모자라면 못 놓는다
{ const G = CORE.game(STAGES[0], { seed: 1 }), g = G.gold, r = G.place(0, 'f', 0, 'ncc'); ok(!r.ok && r.why === 'home' && G.gold === g - 28 && !G.cells[0].f[0], '틀린 자리: 튕기고 값의 넷은 잃는다'); ok(G.wrong.length === 1 && G.wrong[0].id === 'ncc', '틀린 것을 적어 둔다'); ok(G.place(0, 'f', 0, 'sglt2').ok && !G.place(0, 'f', 0, 'sglt2').ok, '찬 자리'); G.gold = 10; ok(G.place(0, 'f', 1, 'sglt2').why === 'gold', '돈이 모자람'); G.gold = 500; ok(G.upgrade(0, 'f', 0) && G.cells[0].f[0].lv === 1, '단 올리기'); const w = G.cells[0].f[0], back = G.sellFor(w), was = G.gold; G.sell(0, 'f', 0); ok(G.gold === was + back && !G.cells[0].f[0], '치우기'); }
// 4) 앞만 세우면 방이 차서 멈춘다 · 뒤를 세우면 핏줄로 나가며 돈이 된다
{ const mk = b => { const G = one([['p1', -4, -1.86, -1, 2, 2]], { waves: [[['sg', 20, .5, 0]]], free: ['na'] }); G.place(0, 'f', 0, 'sglt2'); if (b) { G.place(0, 'b', 0, 'glut'); G.place(0, 'b', 1, 'pump'); } G.call(); return G; }; const A = mk(0), B = mk(1); run(A, 40); run(B, 40); ok(!(A.saved.glu > 0) && A.cells[0].stock.glu === CORE.CAP.glu && (A.leaks.glu || 0) > 0, '앞만: 방이 차고 포도당이 샌다'); ok(B.saved.glu > 8 && B.gold > 9999 - 180, '앞뒤: 핏줄로 보내고 돈을 번다'); }
// 5) NKCC2 는 K⁺ 이 없으면 멈추고, ROMK 가 되돌려 주면 돈다 · 상행각이 돌아야 속질이 짜진다
{ const mk = r => { const G = one([['tal', -4, -1.86, -1, 2, 2]], { waves: [[['lk', 1, 1, 0], ['nc', 24, .6, .6], ['nc', 24, .6, .9]]], free: ['na', 'cl'], salt: 1 }); G.place(0, 'f', 0, 'nkcc2'); if (r) G.place(0, 'f', 1, 'romk'); G.place(0, 'b', 0, 'pump'); G.place(0, 'b', 1, 'clc'); G.call(); return G; }; const A = mk(0), B = mk(1); let g = 0; run(A, 28); run(B, 28, x => { g = Math.max(g, x.grad); }); ok((A.saved.cl || 0) <= 2 && B.saved.cl > (A.saved.cl || 0) + 6, `ROMK 가 K⁺ 을 되돌린다 (${A.saved.cl || 0} → ${B.saved.cl})`); ok(g > .15, '속질 소금이 쌓인다'); }
// 6) 하행각의 물은 속질이 짤 때만 · AQP2 는 ADH 가 와야
{ const mk = g => { const G = one([['dl', -4, -1.86, -1, 2, 0]], { waves: [[['w', 12, .5, 0]]], salt: 1 }); G.grad = g; G.place(0, 'f', 0, 'aqp1'); G.call(); run(G, 15, x => { x.grad = g; }); return G.saved.h2o || 0; }; ok(mk(.05) === 0, '싱거우면 물이 안 나간다'); ok(mk(.8) >= 8, '짜면 나간다'); }
{ const mk = h => { const G = one([['pc', -4, -1.86, -1, 3, 2]], { waves: [[['w', 12, .6, 0]]], horm: ['adh'] }); G.place(0, 'f', 0, 'aqp2'); G.place(0, 'b', 0, 'aqp34'); G.call(); if (h) G.cast('adh', 0); run(G, 15); return G.saved.h2o || 0; }; ok(mk(0) === 0, 'ADH 없이 AQP2 는 닫혀 있다'); ok(mk(1) >= 8, 'ADH 가 오면 열린다'); }
// 7) 사이세포: α 는 H⁺ 을 오줌으로 · β 는 HCO₃⁻ 을 오줌으로 · 짝이 없으면 안 돈다
{ const mk = (seg, f, b, k) => { const G = one([[seg, -4, -1.86, -1, 2, 2]], { waves: [[['v:' + k, 5, 2, 0]]] }); if (f) G.place(0, 'f', 0, f); if (b) G.place(0, 'b', 0, b); G.call(); run(G, 30); return [G.saved[k] || 0, G.leaks[k] || 0]; }; ok(mk('ia', 'hatp', 'ae', 'h')[0] === 5, 'α: 산증을 푼다'); ok(mk('ib', 'ae', 'hatp', 'hco3')[0] === 5, 'β: 알칼리증을 푼다'); ok(mk('ia', 'hatp', '', 'h')[1] === 5, 'α: 교환체가 없으면 못 푼다'); ok(mk('ia', 'hatp', 'ae', 'hco3')[0] === 0, 'α 는 알칼리증을 못 푼다'); }
// 8) 약: 표적만 잠그고 방패가 막는다 · 두드리면 풀린다
{ const mk = g => { const G = one([['tal', -4, -1.86, -1, 2, 2], ['dct', -1, -1.86, -1, 2, 1]], { waves: [[['drug:furosemide', 1, 1, 0], ['lk', 14, 1, 0]]] }); G.place(0, 'f', 0, 'nkcc2'); G.place(1, 'f', 0, 'ncc'); G.setGuard(g); G.call(); run(G, 14); return G; }; const A = mk(null), B = mk('nkcc2'); ok(A.cells[0].f[0].lock > 0 && !A.cells[1].f[0].lock, '푸로세미드는 NKCC2 만'); ok(!B.cells[0].f[0].lock, '방패가 막는다'); for (let i = 0; i < 5; i++) A.pry(0, 'f', 0); ok(!A.cells[0].f[0].lock, '두드리면 풀린다'); }
// 9) 가상 플레이어: 다 아는 사람은 별 셋에 가깝게 이기고, 아무것도 안 하면 진다
for (const st of STAGES) { const G = play(st, { seed: 4, skill: 1, pace: 1.4 }); ok(G.state === 'win' && G.hp >= 60, `${st.id}판: 차례대로 세우면 이긴다 (${G.hp})`); const Z = play(st, { seed: 4, plan: PLAN[st.id].split(' ')[0] }); ok(Z.state === 'lose' || Z.hp < 60, `${st.id}판: 하나만 세우면 못 버틴다 (${Z.state} ${Z.hp})`); }
console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0);
