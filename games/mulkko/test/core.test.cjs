// 규칙과 자료 검사(화면 없이): node test/core.test.cjs
const { DATA, CORE, play, WHO } = require('./bots.cjs'), { SEG, ORDER, COLS, HALF, T, ITEM, NEXT, HORM, DRUG, ASK, STAGES, fits, whyNot, hormNot } = DATA;
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } }, same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ---------- 사실: 생물 덱 「44 배설계」 카드와 내분비 단원의 호르몬 카드에서 옮긴 짝. 자료를 고치다 어긋나면 여기서 걸린다 ----------
const HOME = { pump: ['p', 'tal', 'dct', 'pc'], sglt2: ['p'], sglt1: ['p'], nhe3: ['p'], napi: ['p'], aqp1: ['p', 'dl'], nkcc2: ['tal'], romk: ['tal', 'pc'], ncc: ['dct'], enac: ['pc'], aqp2: ['pc'] };
same(Object.keys(T).sort(), Object.keys(HOME).sort(), '카드 열하나'); for (const id in HOME) same([...T[id].home].sort(), [...HOME[id]].sort(), id + ' 의 집');
same([T.sglt2.zone, T.sglt1.zone], ['a', 'b'], 'SGLT2 앞 · SGLT1 뒤'); same(ORDER, ['p', 'dl', 'tal', 'dct', 'pc'], '흐르는 차례');
same(ORDER.filter(s => !SEG[s].water), ['tal', 'dct'], '물이 못 지나가는 곳은 희석 분절 둘'); same(ORDER.filter(s => !SEG[s].pump), ['dl'], '펌프가 없는 곳은 하행각'); for (const s of ORDER) ok(!!SEG[s].pump === T.pump.home.includes(s), s + ' 의 펌프 표시');
same(Object.fromEntries(Object.entries(DRUG).map(([k, d]) => [k, d.hit])), { sglt2i: 'sglt2', loop: 'nkcc2', thz: 'ncc', ksp: 'enac' }, '약의 표적'); for (const d in DRUG) ok(T[DRUG[d].hit].home.includes(DRUG[d].seg), d + ' 는 표적이 있는 줄로 온다');
same(Object.fromEntries(Object.entries(HORM).map(([k, h]) => [k, h.hit])), { ang: ['p'], pth: ['dct'], ald: ['pc'], adh: ['pc'] }, '호르몬이 듣는 줄'); same(Object.keys(T).filter(i => T[i].na).sort(), ['enac', 'napi', 'ncc', 'nhe3', 'nkcc2', 'sglt1', 'sglt2'], 'Na⁺ 기울기로 도는 것');
for (const id in T) for (const s of ORDER) for (const c of [0, COLS - 1]) if (!fits(id, s, c)) { const w = whyNot(id, s); ok(w && !/undefined|null/.test(w) && w.length > 8 && w.length < 60, `${id} 를 ${s} 에 놓았을 때 까닭: ${w}`); }
for (const h in HORM) for (const s of ORDER) if (!HORM[h].hit.includes(s)) { const w = hormNot(h, s); ok(w && !/undefined/.test(w) && w.length < 70, `${h} 를 ${s} 에 썼을 때 까닭: ${w}`); }
for (const k in ASK) { const a = ASK[k]; ok(a.opts.length === 4 && new Set(a.opts).size === 4 && a.opts.includes(a.a), k + ' 보기 넷 가운데 답 하나'); ok(a.key && a.name && a.why, k + ' 풀이'); a.opts.forEach(o => ok(!o.startsWith('h:') || HORM[o.slice(2)] || o === 'h:anp', k + ' 보기 ' + o)); (a.fx.ready || []).forEach(h => ok(!!HORM[h], k + ' 가 주는 호르몬')); }
for (const k in NEXT) for (const s in NEXT[k]) ok(ORDER.indexOf(NEXT[k][s]) > ORDER.indexOf(s), `${k} 는 ${s} 에서 아래쪽으로 간다`); ok(!NEXT.glu && !NEXT.hco3 && !NEXT.pi, '포도당 · HCO₃⁻ · 인산은 근위세뇨관이 마지막 기회');

// ---------- 판: 나온 것은 모두 건질 길이 있고, 카드마다 제 자리가 있다 ----------
STAGES.forEach((s, i) => {
  const at = `판 ${s.id}`; ok(s.id === i + 1 && s.n && s.tag && s.lead && s.wait > 5, at + ' 머리말'); same(s.lanes, ORDER.filter(x => s.lanes.includes(x)), at + ' 줄의 차례');
  s.bag.forEach(id => ok(T[id] && T[id].home.some(h => s.lanes.includes(h)), `${at}: ${id} 를 세울 줄이 있다`)); s.learn.forEach(id => ok(s.bag.includes(id), `${at}: 익힐 ${id} 가 카드에 있다`)); s.horm.forEach(h => ok(HORM[h].hit.some(x => s.lanes.includes(x)), `${at}: ${h} 가 들을 줄이 있다`));
  s.waves.forEach((w, j) => {
    w.flow.forEach(([seg, k, c, gap]) => { ok(s.lanes.includes(seg) && ITEM[k] && c > 0 && gap > .4, `${at} 물결 ${j + 1}: ${seg} ${k}`); const way = k === 'k' ? s.bag.includes('romk') && s.bag.includes('enac') && seg === 'pc' : k === 'ca' ? seg === 'dct' ? s.horm.includes('pth') : seg === 'tal' && s.bag.includes('romk') : s.bag.some(id => (T[id].takes || []).includes(k) && T[id].home.includes(seg)); ok(way, `${at} 물결 ${j + 1}: ${seg} 줄의 ${k} 를 건질 길이 있다`); if (seg === 'pc' && k === 'h2o') ok(s.horm.includes('adh'), at + ': 집합관의 물에는 ADH 가 있어야 한다'); });
    if (w.drug) ok(DRUG[w.drug] && s.bag.includes(DRUG[w.drug].hit) && s.lanes.includes(DRUG[w.drug].seg), `${at} 물결 ${j + 1}: ${w.drug} 의 표적이 판에 있다`); if (w.ask) { const a = ASK[w.ask]; ok(a && ((a.fx.ready || []).some(h => s.horm.includes(h)) || a.fx.free), `${at} 물결 ${j + 1}: ${w.ask} 를 맞히면 받는 것이 있다`); }
  });
});
ok(Object.keys(T).every(id => STAGES.some(s => s.learn.includes(id))), '모든 수송체를 한 번은 소개한다'); ok(Object.keys(DRUG).every(d => STAGES.some(s => s.waves.some(w => w.drug === d))), '약 넷이 모두 나온다'); ok(Object.keys(ASK).every(a => STAGES.some(s => s.waves.some(w => w.ask === a))), '물음 여섯이 모두 나온다');

// ---------- 규칙 ----------
// 빈 판에 줄 · 물결을 주고 돌린다. at: [[줄 번호, 칸, 수송체]]
const run = (lanes, flow, at = [], o = {}) => { const st = { id: 9, n: 'x', lanes, bag: Object.keys(T), horm: Object.keys(HORM), pow: 9999, salt: o.salt === undefined ? 1 : o.salt, wait: 9, waves: [{ flow, drug: o.drug }] }, G = CORE.game(st, { seed: 5 }); at.forEach(([l, c, id]) => { G.cards[id].cool = 0; const r = G.place(l, c, id); if (r !== 'ok') throw new Error(`검사 준비: ${id} ${r}`); }); if (o.before) o.before(G); G.call(); const ev = []; for (let i = 0; i < (o.t || 90) * 20 && !G.over(); i++) { if (o.each) o.each(G); G.step(.05); ev.push(...G.take()); } return { G, ev, saved: G.saved, lost: G.lost, has: t => ev.filter(e => e.t === t) }; };
const F = (seg, k, c = 3, gap = 4) => [[seg, k, c, gap, 0]];
let r = run(['p'], F('p', 'glu'), [[0, 0, 'sglt2']]); same([r.saved.glu || 0, r.lost.glu], [0, 3], '펌프가 없으면 SGLT2 는 못 건진다'); r = run(['p'], F('p', 'glu'), [[0, 0, 'sglt2'], [0, 7, 'pump']]); same(r.saved.glu, 3, '펌프가 있으면 건진다'); ok(r.G.state === 'win' && r.G.hp === 100, '다 건지면 이긴다');
r = run(['p'], F('p', 'h2o'), [[0, 1, 'aqp1']]); same(r.lost.h2o, 3, '근위세뇨관: 건진 용질이 없으면 물이 안 따라온다'); r = run(['p'], [...F('p', 'glu', 4), ['p', 'h2o', 3, 4, 3]], [[0, 0, 'sglt2'], [0, 1, 'aqp1'], [0, 7, 'pump']]); same(r.saved.h2o, 3, '용질을 건지면 물이 따라온다');
r = run(['dl'], F('dl', 'h2o'), [[0, 0, 'aqp1']], { salt: 0 }); same(r.lost.h2o, 3, '하행각: 속질이 싱거우면 물이 안 나간다'); r = run(['dl'], F('dl', 'h2o'), [[0, 0, 'aqp1']], { salt: .6 }); same(r.saved.h2o, 3, '속질이 짜면 펌프 없이도 나간다');
r = run(['pc'], F('pc', 'h2o'), [[0, 0, 'aqp2']]); same(r.lost.h2o, 3, 'ADH 가 없으면 AQP2 는 닫혀 있다'); r = run(['pc'], F('pc', 'h2o'), [[0, 0, 'aqp2']], { before: G => ok(G.cast('adh', 0) === true, 'ADH 는 집합관에 듣는다') }); same(r.saved.h2o, 3, 'ADH 가 오면 물을 건진다');
r = run(['tal'], F('tal', 'na', 4), [[0, 0, 'nkcc2'], [0, 1, 'romk'], [0, 7, 'pump']], { salt: .2 }); same(r.saved.na, 4, 'NKCC2 가 Na⁺ 을 건진다'); ok(r.G.salt > .2, '건질수록 속질이 짜진다: ' + r.G.salt.toFixed(2));
r = run(['tal'], F('tal', 'ca'), [[0, 1, 'romk'], [0, 7, 'pump']]); same(r.lost.ca, 3, '상행각의 Ca²⁺: NKCC2 가 안 돌면 안 밀려 나온다'); r = run(['tal'], F('tal', 'ca'), [[0, 0, 'nkcc2'], [0, 1, 'romk'], [0, 7, 'pump']]); same([r.saved.ca, r.has('side').length], [3, 3], 'NKCC2 와 ROMK 가 돌면 세포 사이로 나간다');
r = run(['pc'], F('pc', 'k'), [[0, 1, 'romk'], [0, 7, 'pump']]); ok(r.lost.k === 3 && r.has('leak').every(e => e.v), 'ENaC 없이 ROMK 만으로는 K⁺ 이 핏줄에 남는다'); r = run(['pc'], F('pc', 'k'), [[0, 0, 'enac'], [0, 1, 'romk'], [0, 7, 'pump']]); same([r.saved.k, r.has('spit').length], [3, 3], 'ENaC 가 돌면 K⁺ 을 분비한다');
r = run(['dct'], F('dct', 'ca')); same(r.lost.ca, 3, 'PTH 가 없으면 Ca²⁺ 이 샌다'); r = run(['dct'], F('dct', 'ca', 3, 3), [], { before: G => G.cast('pth', 0) }); same(r.saved.ca, 3, 'PTH 가 오면 Ca²⁺ 을 건진다'); ok(run(['dct'], F('dct', 'ca'), [], { t: 6 }).G.lanes[0].why === 'pth', 'PTH 가 없는 까닭을 알려 준다');
r = run(['p', 'dl', 'tal', 'dct', 'pc'], F('p', 'h2o', 1), []); same([r.has('pass').map(e => e.li), r.lost.h2o], [[1, 4], 1], '물은 근위 → 하행각 → 집합관으로 흐르고 끝에서 샌다'); r = run(['p', 'dl', 'tal', 'dct', 'pc'], F('tal', 'na', 1), []); same(r.has('pass').map(e => e.li), [3, 4], 'Na⁺ 은 상행각 → 원위 → 집합관'); same(run(['p', 'dl', 'tal', 'dct', 'pc'], F('p', 'glu', 1), []).has('pass').length, 0, '포도당은 근위에서 놓치면 끝');
// 약: 표적만 잠근다 · 두드리면 풀린다 · 방패가 막는다
r = run(['tal'], F('tal', 'na', 1), [[0, 2, 'nkcc2'], [0, 3, 'romk'], [0, 7, 'pump']], { drug: 'loop', t: 22, salt: .5 }); same(r.has('lock').map(e => e.col), [2], '푸로세미드는 NKCC2 만 잠근다'); ok(r.G.lanes[0].tiles[2].lock > 0, '잠겨 있다'); r.G.pry(0, 2); r.G.pry(0, 2); ok(r.G.lanes[0].tiles[2].lock > 0, '두 번으로는 안 풀린다'); r.G.pry(0, 2); ok(!r.G.lanes[0].tiles[2].lock, '세 번이면 풀린다');
r = run(['tal'], F('tal', 'na', 1), [[0, 2, 'nkcc2'], [0, 7, 'pump']], { drug: 'loop', before: G => { ok(G.needGuard(), '약이 오기 전에 묻는다'); G.setGuard('nkcc2'); ok(!G.needGuard(), '답하면 더 안 묻는다'); } }); same([r.has('lock').length, r.has('block').length], [0, 1], '맞히면 방패가 막는다'); r = run(['tal'], F('tal', 'na', 1), [[0, 2, 'nkcc2'], [0, 7, 'pump']], { drug: 'loop', before: G => G.setGuard('') }); same([r.has('lock').length, r.has('block').length], [1, 0], '틀리면 잠긴다');
{ // 세우기 · 치우기 · 값
  const G = CORE.game(STAGES[5], { seed: 1 }), p0 = G.pow; same(G.place(2, 0, 'ncc'), 'bounce', '틀린 줄'); same([G.pow, G.lanes[2].tiles[0]], [p0 - Math.round(T.ncc.cost / 2), null], '값의 반을 잃고 안 세워진다'); ok(G.take()[0].why === T.ncc.bad.tal, '까닭을 알려 준다'); same(G.place(3, 0, 'ncc'), 'cool', '튕긴 카드도 쉰다'); G.cards.ncc.cool = 0; same(G.place(3, 0, 'ncc'), 'ok', '맞는 줄'); same(G.pow, p0 - Math.round(T.ncc.cost / 2) - T.ncc.cost, '값을 낸다'); G.cards.pump.cool = 0; same(G.place(3, 0, 'pump'), 'full', '찬 칸'); G.pow = 10; same(G.place(3, 1, 'pump'), 'poor', '모자람'); ok(G.dig(3, 0) && !G.lanes[3].tiles[0], '삽으로 치운다'); same([G.tried, G.right], [2, 1], '맞고 틀린 번');
  G.pow = 500; G.cards.sglt2.cool = 0; same(G.place(0, HALF, 'sglt2'), 'bounce', 'SGLT2 를 뒷부분에'); G.cards.sglt1.cool = 0; same(G.place(0, HALF, 'sglt1'), 'ok', 'SGLT1 은 뒷부분'); G.cards.pump.cool = 0; same(G.place(1, 0, 'pump'), 'bounce', '하행각에는 펌프가 없다');
  ok(G.cast('adh', 0) === false && G.horm.adh.cool === HORM.adh.cool / 2, '틀린 줄의 호르몬은 반만 쉰다'); ok(G.cast('adh', 4) === null, '쉬는 동안은 못 쓴다'); ok(G.cast('ald', 4) === true && G.lanes[4].buff.ald > 0, '알도스테론은 집합관');
}
{ // 물음: 답할 때까지 기다린다 · 맞히면 바로 쓸 수 있다 · ANP 는 새도 되는 물결
  const G = CORE.game(STAGES[4], { seed: 1 }); G.call(); for (let i = 0; i < 20 * 90 && !(G.canCall() && G.next > 0); i++) G.step(.05); ok(G.nextAsk() && G.nextAsk().key === 'q:adh', '둘째 물결 앞에 ADH 를 묻는다'); for (let i = 0; i < 20 * 40 && !G.over(); i++) G.step(.05); ok(G.over() || G.wave === 1, '답하기 전에는 다음 물결이 안 온다: ' + G.wave); if (!G.over()) { G.horm.adh.cool = 9; ok(G.answer('h:ald').ok === false && G.horm.adh.cool === 9, '틀리면 안 준다'); ok(!G.nextAsk(), '한 번만 묻는다'); G.step(.05); G.step(.05); same(G.wave, 2, '답하면 이어진다'); }
  const X = { ...STAGES[4], waves: [{ ask: 'anp', flow: [['pc', 'na', 3, 3, 0], ['pc', 'h2o', 3, 3, 1], ['p', 'glu', 1, 1, 0]] }] }, A = CORE.game(X, { seed: 2 }); ok(A.answer(ASK.anp.a).ok, 'ANP'); A.call(); for (let i = 0; i < 20 * 60 && !A.over(); i++) A.step(.05); same([A.hp, A.lost.glu], [100 - ITEM.glu.hurt, 1], 'ANP 물결에는 Na⁺ 과 물이 새도 되고 포도당은 아니다');
}
{ // 안지오텐신 II 는 근위를, 알도스테론은 집합관을 빠르게 한다. PTH 는 인산 수송을 늦춘다
  const many = (lanes, k, at, h) => { const S = run(lanes, F(lanes[0], k, 60, .3), at, { t: 26, each: G => { G.hp = 100; if (h) G.lanes[0].buff[h] = 5; } }); return S.saved[k] || 0; };
  const p = [[0, 7, 'pump']]; ok(many(['p'], 'glu', [[0, 0, 'sglt2'], ...p], 'ang') > many(['p'], 'glu', [[0, 0, 'sglt2'], ...p]) * 1.3, 'Ang II: 근위의 Na⁺ 재흡수↑'); ok(many(['pc'], 'na', [[0, 0, 'enac'], ...p], 'ald') > many(['pc'], 'na', [[0, 0, 'enac'], ...p]) * 1.3, '알도스테론: ENaC↑'); ok(many(['p'], 'pi', [[0, 0, 'napi'], ...p], 'pth') < many(['p'], 'pi', [[0, 0, 'napi'], ...p]) * .8, 'PTH: 인산 재흡수↓');
}
// 같은 씨앗이면 같은 판
same(play(5, { seed: 8 }).G.saved, play(5, { seed: 8 }).G.saved, '같은 씨앗');
// ---------- 난이도: 가상 놀이꾼 ----------
for (const s of STAGES) {
  const go = who => Array.from({ length: 10 }, (_, i) => play(s.id, { seed: i * 31 + 7, ...WHO[who] })), avg = (l, f) => l.reduce((a, b) => a + f(b), 0) / l.length, A = go('잘함'), B = go('보통'), C = go('서툼');
  ok(A.every(x => x.win) && avg(A, x => x.stars) >= 2.8, `판 ${s.id}: 다 맞히면 별 셋(${avg(A, x => x.stars)})`); ok(B.filter(x => x.win).length >= 8, `판 ${s.id}: 보통이면 거의 이긴다(${B.filter(x => x.win).length}/10)`); ok(C.filter(x => x.win).length >= 4, `판 ${s.id}: 서툴러도 해 볼 만하다(${C.filter(x => x.win).length}/10)`); ok(avg(A, x => x.hp) >= avg(C, x => x.hp), `판 ${s.id}: 잘할수록 체액이 남는다`);
  ok(!play(s.id, { idle: true, seed: 3 }).win, `판 ${s.id}: 아무것도 안 하면 진다`); ok(!play(s.id, { seed: 3, plan: s.lanes.filter(x => SEG[x].pump).flatMap(x => [7, 6, 5].map(c => `${x}${c}:pump`)).join(' ') }).win, `판 ${s.id}: 펌프만 세우면 진다`);
}
console.log(bad.length ? `실패 ${bad.length} / ${n}` : `모두 통과 ${n}`); process.exit(bad.length ? 1 : 0);
