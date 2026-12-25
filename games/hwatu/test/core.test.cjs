// node test/core.test.cjs [판 수] — 규칙 검사 + 가상 대국으로 가늠
const fs = require('fs'), path = require('path'), assert = require('assert');
require('../src/core.js');
const YK = globalThis.YK, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
const N = +process.argv[2] || 400, R = YK.RULE;
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const id = h => { const i = D.herbs.findIndex(x => x.h === h); assert.ok(i >= 0, '약재 ' + h); return i; };
const catOf = h => (D.herbs[h].p || []).map(m => D.methods[m].c);

// 1. 자료
ok(D.groups.length === 45 && D.herbs.length === 387, '약군 45 · 약재 387');
D.herbs.forEach(h => ok(h.h && /^[가-힣]+$/.test(h.k) && h.g.length >= 1, '약재 ' + h.h));
ok(D.bad.length === 23 && D.good.length === 3, '나쁜 짝 23 · 좋은 짝 3');
D.bad.concat(D.good).forEach(b => ok(b.a !== b.b && D.herbs[b.a] && D.herbs[b.b] && b.kind && b.say, '짝 ' + b.say));
ok(D.cats.length === 3 && D.methods.length === 26 && [9, 6, 11].every((k, c) => D.methods.filter(m => m.c === c).length === k), '포제 갈래 셋 · 제법 9 · 6 · 11');
D.methods.forEach((m, i) => { ok(m.h && m.k && m.trait && m.note, '제법 ' + m.h); m.herbs.forEach(h => ok(D.herbs[h].p.includes(i), m.h + ' ↔ ' + D.herbs[h].h)); ok(m.herbs.length + m.rest.length === m.ex.length, m.h + ': 표의 예시 = 패 + 패 없는 이름'); });
D.methods.forEach(m => ok(m.c === 0 ? m.h.includes('炒') : m.c === 1 ? m.h.includes('炙') : !/[炒炙]/.test(m.h), '제법 이름의 글자와 갈래: ' + m.h));
ok(D.herbs.filter(h => h.p).length === 78, '띠 약재 78');
ok(D.chans.length === 12 && D.six.length === 6 && D.six.every(s => s.ch.length === 2) && new Set(D.six.reduce((a, s) => a.concat(s.ch), [])).size === 12, '六經 여섯 × 經 둘');
D.chans.forEach((c, i) => { ok(c.say && c.herbs.length >= 2, '經 ' + c.h); c.herbs.forEach(h => ok(D.herbs[h].j.includes(i), c.h + ' ↔ ' + D.herbs[h].h)); });
ok(D.herbs.filter(h => h.j).length === 25 && D.chans.reduce((s, c) => s + c.herbs.length, 0) === 43, '引經藥 25 · 자리 43');
ok(D.seven.length === 7 && D.seven.every(s => s.h && s.label && s.mean), '七情 일곱');
ok(D.ban.filter(x => x.kind === '十八反').reduce((s, x) => s + x.bs.length, 0) === 16 && D.ban.filter(x => x.kind === '十九畏').length === 9, '十八反 16 자리 · 十九畏 아홉 짝');

// 2. 패 고르기: 마흔여덟 장 · 겹침 없음 · 약군마다 넉 장 또는 두 장 · 그 판의 光이 모두 · 나쁜 짝이 꼭 · 빛깔마다 띠 석 장
const danOk = [0, 0, 0]; let decks = 0;
for (let s = 1; s <= 300; s++) {
  const six = s % 7 === 0 ? undefined : s % 6;
  const dk = YK.buildDeck(D, YK.rng(s * 7919), s % 3 ? null : { '麻黃': 3, '石膏': 9 }, { six });
  ok(dk.cards.length === 48 && new Set(dk.cards).size === 48, '48장 ' + s);
  dk.sets.forEach(st => { ok(st.cards.length === 4 || st.cards.length === 2, '넉 장 또는 두 장'); st.cards.forEach(c => { ok(D.herbs[c].g.includes(st.g), '약군에 든 약재'); ok(dk.gOf[c] === st.g); }); if (st.cards.length === 2) ok(D.groups[st.g].herbs.length < 4, '두 장은 작은 약군만'); });
  ok(Object.keys(dk.gOf).length === 48, 'gOf 는 마흔여덟 장만');
  ok(six === undefined || dk.six === six, '고른 六經 ' + s);
  const want = new Set(D.six[dk.six].ch.reduce((a, i) => a.concat(D.chans[i].herbs), []));
  ok(dk.lights.length === want.size && dk.lights.every(h => want.has(h) && dk.cards.includes(h)), '그 판의 光이 모두 들어 있음 ' + s);
  ok(D.bad.some(b => dk.cards.includes(b.a) && dk.cards.includes(b.b)), '나쁜 짝 ' + s);
  decks++; [0, 1, 2].forEach(c => { if (dk.cards.filter(h => catOf(h).includes(c)).length >= R.danN) danOk[c]++; });
}
danOk.forEach((k, c) => ok(k / decks >= .9, YK.DAN[c] + ' 띠가 석 장 넘는 판 ' + (k / decks * 100).toFixed(0) + '%'));

// 3. 먹는 규칙
const strip = (S, x) => { S.floor = S.floor.filter(y => y !== x); S.hands = S.hands.map(h => h.filter(y => y !== x)); S.stock = S.stock.filter(y => y !== x); S.piles = S.piles.map(h => h.filter(y => y !== x)); };
const all = S => S.floor.length + S.hands[0].length + S.hands[1].length + S.piles[0].length + S.piles[1].length + S.stock.length + (S.flip === null ? 0 : 1);
{
  const S = YK.newRound(D, 12345, { taste: 1 });
  ok(all(S) === 48 && S.floor.length === 8 && S.hands[0].length === 10 && S.stock.length === 20, '나눔');
  ok(!S.sets.some(st => st.cards.every(c => S.floor.includes(c))), '통째로 깔린 약군 없음');
  // 짝이 아닌 패(약군도 띠도 光도 안 맞음): 손패가 바닥으로 간다
  let c0, bad;
  for (const c of S.hands[0]) { bad = S.floor.find(t => !YK.link(S, c, t)); if (bad !== undefined) { c0 = c; break; } }
  ok(c0 !== undefined, '짝이 아닌 바닥 패가 있음');
  let r = YK.play(S, 0, c0, bad); ok(r.wrong && r.took.length === 0 && S.floor.includes(c0) && S.phase === 'flip' && S.flip !== null, '헛손질');
  assert.throws(() => YK.play(S, 0, S.hands[0][0], null), /지금은/);
  r = YK.resolve(S, 0, null); ok(r.put && Array.isArray(r.could) && Array.isArray(r.also) && all(S) === 48, '뒤집은 패 내려놓기');
  ok(S.turn === 1 || S.phase === 'go', '차례 넘어감');
}
{ // 같은 약군 · 남은 석 장이 다 깔려 있으면 한꺼번에
  const S = YK.newRound(D, 777, {});
  const st = S.sets.find(x => x.cards.length === 4), [a, b, c, d] = st.cards;
  st.cards.forEach(x => strip(S, x)); S.hands[0].push(a); S.floor.push(b, c, d);
  let r = YK.tryTake(S, 0, a, c); ok(r.took.length === 4 && r.full && r.sweep && r.g === st.g && r.why.g, '넉 장 한꺼번에');
  ok(YK.score(S, 0).items.some(i => i.kind === 'full' && i.pts === 3), '다 모음 3점');
  ok(r.news.some(i => i.kind === 'full' && i.d === 3), '새로 난 점수로 알려 줌');
  const S2 = YK.newRound(D, 778, {}); const s2 = S2.sets.find(x => x.cards.length === 4);
  s2.cards.forEach(x => strip(S2, x)); S2.floor.push(s2.cards[1], s2.cards[2]);
  r = YK.tryTake(S2, 0, s2.cards[0], s2.cards[2]); ok(r.took.length === 2 && r.took.includes(s2.cards[2]) && S2.floor.includes(s2.cards[1]), '둘 중 짚은 것만');
}
{ // 띠끼리 · 光끼리
  let found = 0;
  for (let seed = 1; seed < 400 && found < 3; seed++) {
    const S = YK.newRound(D, seed * 31, { six: seed % 6 });
    const cards = S.sets.reduce((a, s) => a.concat(s.cards), []);
    const rb = cards.filter(h => D.herbs[h].p), pair = (() => { for (const a of rb) for (const b of rb) if (a !== b && S.gOf[a] !== S.gOf[b] && catOf(a).some(c => catOf(b).includes(c)) && !(S.light[a] && S.light[b])) return [a, b]; })();
    const diff = (() => { for (const a of rb) for (const b of rb) if (S.gOf[a] !== S.gOf[b] && !catOf(a).some(c => catOf(b).includes(c)) && !(S.light[a] && S.light[b])) return [a, b]; })();
    const lt = (() => { for (const a of S.lights) for (const b of S.lights) if (a !== b && S.gOf[a] !== S.gOf[b] && !catOf(a).some(c => catOf(b).includes(c))) return [a, b]; })();
    if (!pair || !diff || !lt) continue;
    found++;
    let w = YK.link(S, pair[0], pair[1]); ok(w && !w.g && w.dan.length >= 1 && !w.light, '띠끼리 짝');
    ok(YK.link(S, diff[0], diff[1]) === null, '빛깔이 다른 띠는 짝이 아님');
    w = YK.link(S, lt[0], lt[1]); ok(w && !w.g && !w.dan.length && w.light, '光끼리 짝');
    const plain = cards.find(h => !D.herbs[h].p && !S.light[h] && S.gOf[h] !== S.gOf[lt[0]]); ok(YK.link(S, lt[0], plain) === null, '光과 보통 패는 짝이 아님');
    // 띠끼리는 짚은 한 장만(같은 약군이 다 깔려 있어도 쓸어 가지 않는다)
    const [a, b] = pair, mates = S.members[S.gOf[b]].filter(x => x !== b);
    [a, b].concat(mates).forEach(x => strip(S, x)); S.floor.push(b, ...mates);
    const before = YK.score(S, 0).total;
    const r = YK.tryTake(S, 0, a, b);
    ok(r.took.length === 2 && r.g === undefined && r.why.dan.length && !r.sweep && !r.full && mates.every(x => S.floor.includes(x)), '띠끼리는 짚은 한 장만 먹음');
    ok(r.news.reduce((s, i) => s + i.d, 0) === YK.score(S, 0).total - before, '달라진 점수의 합이 맞음');
    // 내려놓을 때: 같은 약군이 아닌 짝은 also 로 알려 줌
    const S3 = YK.newRound(D, seed * 31, { six: seed % 6 });
    [lt[0], lt[1]].forEach(x => strip(S3, x)); S3.floor.push(lt[1]);
    const put = YK.tryTake(S3, 0, lt[0], null); ok(put.put && put.also.includes(lt[1]) && !put.could.includes(lt[1]), '내려놓으면 놓친 光 짝을 알려 줌');
  }
  ok(found === 3, '띠 · 光 짝을 세 판에서 봄');
}
{ // 점수: 光 · 經 다 모음 · 띠 · 좋은 짝 · 나쁜 짝 · 장 수
  const yang = D.six.findIndex(s => s.h === '陽明');
  const S = YK.newRound(D, 99, { six: yang });
  const [bz, sm, sg, gg] = ['白芷', '升麻', '石膏', '葛根'].map(id);
  const item = (kind, key) => YK.score(S, 0).items.find(i => i.kind === kind && (key === undefined || i.key === key));
  ok(S.lights.length === 4 && [bz, sm, sg, gg].every(h => S.light[h]), '陽明의 光 넉 장');
  S.piles[0] = [bz, sm]; ok(item('light').pts === 2 && !item('chan'), '光 두 장 2점');
  S.piles[0] = [bz, sm, sg]; ok(item('light').pts === 3 && YK.score(S, 0).items.filter(i => i.kind === 'chan').length === 1 && item('chan').pts === R.chan, '手陽明大腸 다 모음 +2');
  S.piles[0] = [bz, sm, sg, gg]; ok(YK.score(S, 0).items.filter(i => i.kind === 'chan').length === 2 && YK.score(S, 0).total === 4 + 2 * R.chan, '足陽明胃까지 다 모음');
  ok(YK.score(S, 0, new Set([sg])).total === 3, '모르는 패는 光으로 치지 않음(상대의 가늠)');
  ok(YK.marks(S, bz).light && YK.marks(S, bz).chans.length === 2 && !YK.marks(S, id('麻黃')).light, '패의 표시: 그 판의 光만');
  // 띠: 같은 빛깔 석 장 3점 · 넉 장 4점 · 두 빛깔 띠는 두 쪽에 다 친다
  const blue = ['麻黃', '當歸', '川芎', '甘草'].map(id), dh = id('大黃'), red = ['梔子', '荊芥'].map(id), hg = id('虎骨');
  S.piles[0] = blue.slice(0, 2); ok(!item('dan'), '띠 두 장은 점수 없음');
  S.piles[0] = blue.slice(0, 3); ok(item('dan', 'dan1').pts === 3, '청단 석 장 3점');
  S.piles[0] = blue; ok(item('dan', 'dan1').pts === 4, '청단 넉 장 4점');
  S.piles[0] = blue.slice(0, 2).concat([dh]); ok(item('dan', 'dan1').pts === 3 && !item('dan', 'dan2'), '大黃(酒炙 · 蒸)은 청단에도 듦');
  S.piles[0] = red.concat([hg]); ok(item('dan', 'dan0').pts === 3, '虎骨(砂炒 · 油炙)은 홍단에도 듦');
  ok(YK.score(S, 0).dan.join() === '3,1,0', '빛깔마다 장 수');
  // 짝
  const g = D.good[0], b = D.bad[0];
  S.piles[0] = [g.a, g.b]; let sc = YK.score(S, 0); ok(sc.goods.length === 1 && sc.items.some(i => i.kind === 'good' && i.pts === R.good), '좋은 짝 +2');
  ok(YK.score(S, 0, new Set([g.a])).goods.length === 0, '모르는 패는 짝으로 치지 않음');
  S.piles[0] = [b.a, b.b]; sc = YK.score(S, 0); ok(sc.total <= -2 && sc.bads.length >= 1, '나쁜 짝 −2');
  ok(D.good.map(x => [D.herbs[x.a].h, D.herbs[x.b].h].sort().join()).sort().join(' ') === [['麻黃', '桂枝'], ['黃芪', '茯苓'], ['半夏', '生薑']].map(x => x.sort().join()).sort().join(' '), '좋은 짝 셋: 相須 · 相使 · 相畏 相殺');
  S.piles[1] = S.sets.reduce((a, st) => a.concat(st.cards), []).slice(0, 18); ok(YK.score(S, 1).items.find(i => i.kind === 'count').pts === 3, '18장 3점');
  const info = YK.roundInfo(S); ok(info.lights.length === 4 && info.dan.length === 3 && info.bad.length >= 1, '이번 판에 섞인 것');
}

// 3-2. 맞고는 그대로: 통계 없는 맞고 300판의 나눔 · 끝난 모습 · 정산이 사람 수 · 자리 · 장부를 넣기 전(2026-12-25 이전)의 규칙 파일과 한 장도 다르지 않다
{
  const h = require('crypto').createHash('sha256');
  for (let i = 0; i < 300; i++) {
    const opt = { taste: i % 2, know: [1, .8, .6, .4][i % 4], know2: [1, 0, .8, .4][(i >> 2) % 4], first: i % 2, stake: 1 + (i % 3 === 0), six: i % 7 === 0 ? undefined : i % 6 };
    const S0 = YK.newRound(D, 5000 + i * 17, opt);
    h.update(JSON.stringify([S0.floor, S0.hands, S0.stock, S0.six]));
    const S = YK.autoRound(D, 5000 + i * 17, opt);
    h.update(JSON.stringify([S.winner, S.turnNo, S.piles, S.goes, YK.payout(S).pts]));
    ok(S0.n === 2 && S0.room === 0 && S0.unit === 1 && S0.focus.length === 0, '기본은 둘이 · 난전 · 점당 1냥');
  }
  ok(h.digest('hex').slice(0, 16) === '595dc245cbff7dfb', '통계 없는 맞고는 예전과 한 장도 다르지 않음');
}

// 3-3. 사람 수: 셋 · 넷이 칠 때의 나눔 · 차례 · 정산
const allN = S => S.floor.length + S.stock.length + (S.flip === null ? 0 : 1) + S.hands.concat(S.piles).reduce((a, x) => a + x.length, 0);
for (const n of [2, 3, 4]) {
  const T = YK.TABLE[n];
  ok(T.hand * n + T.floor + T.hand * n === 48, n + '명: 손패 × 사람 + 바닥 + 더미(= 낸 패 수) = 48');
  for (let i = 0; i < 40; i++) {
    const S = YK.newRound(D, 300 + i * 7, { players: n, first: i % n, taste: i % 2 });
    ok(S.n === n && S.hands.length === n && S.piles.length === n && S.goes.length === n && S.hands.every(h => h.length === T.hand) && S.floor.length === T.floor && S.stock.length === T.hand * n && allN(S) === 48, n + '명: 나눔');
    ok(new Set(S.floor.concat(S.stock, ...S.hands)).size === 48 && S.turn === i % n && S.R.goMin === T.goMin && S.R.countFrom === T.countFrom, n + '명: 겹침 없음 · 첫 차례 · 그 사람 수의 숫자');
    // 차례는 한 사람씩 돌아간다(고 · 스톱을 고르는 동안에는 그 사람 차례)
    let turns = 0, prev = -1, guard = 0;
    while (!S.over && guard++ < 300) {
      const w = S.turn;
      if (S.phase === 'play') { if (prev >= 0) ok(w === (prev + 1) % n, n + '명: 다음 사람 차례'); prev = w; turns++; const m = YK.aiPlay(S, w); YK.play(S, w, m.card, m.target); }
      else if (S.phase === 'flip') { ok(w === prev, '뒤집은 패는 낸 사람이 짚음'); YK.resolve(S, w, YK.aiFlip(S, w)); }
      else YK.decide(S, w, YK.aiGo(S, w));
      ok(allN(S) === 48, n + '명: 패 수 보존');
    }
    ok(S.over && turns <= T.hand * n && (S.winner >= 0 || S.hands.every(h => !h.length)), n + '명: 누가 나거나 손패가 다 떨어지면 끝');
  }
}
{ // 정산: 이긴 사람은 진 사람마다 받고, 고를 불렀던 사람은 두 배로 문다. 엽전은 점당 unit 냥
  const S = YK.newRound(D, 99, { players: 4, room: 1 });
  ok(S.unit === 5 && S.room === 1, '약전 골목은 점당 5냥');
  S.piles[2] = S.sets.find(x => x.cards.length === 4).cards.slice();      // 2번이 한 약군을 다 모아 3점
  S.winner = 2; S.over = true; S.goes = [1, 0, 1, 0];
  let p = YK.payout(S);
  ok(p.base === 4 && p.each.join() === '8,4,0,4' && p.pts === 16, '넷이: 3점 + 고 1 = 4점씩, 고를 불렀던 0번은 8점');
  ok(p.coins.join() === '-40,-20,80,-20' && p.coins.reduce((a, b) => a + b, 0) === 0 && p.unit === 5, '넷이: 엽전은 점당 5냥 · 주고받은 합은 0');
  S.goes = [0, 0, 3, 0]; S.stake = 2; p = YK.payout(S);
  ok(p.base === (3 + 3) * 2 * 2 && p.each.join() === '24,24,0,24' && p.coins[2] === 72 * 5, '넷이: 세 번 고 ×2 · 판돈 ×2');
  S.winner = -1; p = YK.payout(S); ok(p.pts === 0 && p.coins.every(x => x === 0), '나가리: 아무도 안 냄');
  // 둘이 칠 때는 예전 셈과 같다
  for (let i = 0; i < 200; i++) {
    const R2 = YK.autoRound(D, 7000 + i * 3, { taste: i % 2, first: i % 2, stake: 1 + i % 3, know: .7 });
    if (R2.winner < 0) continue;
    const w = R2.winner, old = Math.max(1, (YK.score(R2, w).total + R2.goes[w]) * (R2.goes[w] >= 3 ? 2 : 1) * (R2.goes[1 - w] ? 2 : 1) * R2.stake), q = YK.payout(R2);
    ok(q.pts === old && q.coins[w] === old && q.coins[1 - w] === -old, '둘이: 정산이 예전 셈과 같음');
  }
}
{ // 거간: 자리가 커질수록 패를 더 안다 · 넷이 칠 때 여우는 족보에, 오소리는 약군에 밝다
  ok([0, 299, 300, 1499, 1500, 5999, 6000, 1e9].map(YK.roomFor).join() === '0,0,1,1,2,2,3,3', '자리는 엽전 300 · 1,500 · 6,000냥에서 열림');
  ok(YK.ROOMS.every((r, i) => i === 0 || (r.unit > YK.ROOMS[i - 1].unit && r.open > YK.ROOMS[i - 1].open && r.k > YK.ROOMS[i - 1].k)) && YK.ROOMS[0].open === 0 && YK.ROOMS[0].k === 0, '자리: 점당 엽전 · 문턱 · 거간 솜씨가 차례로 큼');
  for (const taste of [0, 1]) YK.ROOMS.forEach((r, i) => {
    const S = YK.newRound(D, 5, { taste, room: i }), t = YK.TASTE[taste];
    ok(Math.abs(S.skill - (t.skill + (1 - t.skill) * r.k)) < 1e-9 && Math.abs(S.skill2 - (t.skill2 + (1 - t.skill2) * r.k)) < 1e-9 && S.unit === r.unit, r.name + ': 거간 솜씨와 점당 엽전');
    if (!i) ok(S.skill === t.skill && S.skill2 === t.skill2, '난전의 거간은 판의 솜씨 그대로');
  });
  const cnt = (who, room) => { let a = 0, b = 0; for (let s = 1; s <= 60; s++) { const S = YK.newRound(D, s * 11, { players: 4, room }); S.sets.forEach(st => st.cards.forEach(c => { if (YK.knows(S, who, c)) a++; if (YK.knows2(S, who, c)) b++; })); } return [a, b]; };
  const k1 = cnt(1, 0), k2 = cnt(2, 0), k3 = cnt(3, 0), top = cnt(1, 3);
  ok(k2[1] > k1[1] && k2[0] < k1[0] && k3[0] > k1[0] && k3[1] < k1[1], '여우는 족보를 더, 오소리는 약군을 더 안다');
  ok(top[0] > k1[0] * 1.3 && top[1] > k1[1] * 2, '도가의 거간은 난전보다 훨씬 많이 안다');
  const S = YK.newRound(D, 3, { mind: (c, k) => k === 1 && c % 2 === 0 });
  ok(S.sets.every(st => st.cards.every(c => YK.knows(S, 0, c) === (c % 2 === 0) && !YK.knows2(S, 0, c))), '가늠용: 아는 약재를 정해 줄 수 있음');
}

// 3-4. 약재 장부 → 얼마나 더 나와야 하나
{
  const now = 30000000, day = 1440, nd = (r, t) => YK.needOf(r, t === undefined ? now : t), near = (a, b) => Math.abs(a - b) < 1e-9;
  ok(nd(undefined) === 0 && nd([0, 0]) === 0 && nd([0, 0, 0, 0, 0]) === 0, '기록이 없으면 보통(0)');
  ok(near(nd([0, 0, 0, 1, 0]), .4) && near(nd([0, 0, 0, 3, 0]), .6) && near(nd([0, 0, 0, 9, 0]), .8), '깔렸는데 못 이은 약재: 판이 늘수록 더(.4 ~ .8)');
  ok(near(nd([0, 0, 1, 0, 0]), .6) && near(nd([0, 0, 2, 5, 0]), .8), '이름표를 보고서만 이은 약재 .6');
  ok(nd([0, 2, 0, 0, 0]) === 2 && nd([2, 3]) === 2 && nd([1, 1, 0, 0, now]) === .5, '틀리거나 놓친 것이 남았으면 틀림 − 혼자 이음 ÷ 2(예전 셈)');
  ok(Math.abs(nd([1, 0, 0, 0, now]) + .35) < 1e-9, '막 혼자 이은 약재는 덜(−.35)');
  ok(Math.abs(nd([1, 0, 0, 0, now - 1.5 * day])) < 1e-9 && nd([1, 0, 0, 0, now - 30 * day]) > .39, '하루 반이면 보통으로, 한 달이면 다시 자주(+.4)');
  ok(nd([3, 0, 0, 0, now - 1.5 * day]) < -.2 && nd([3, 0, 0, 0, now - 6 * day]) < 1e-9 && nd([9, 0, 0, 0, now - 30 * day]) < -.1, '여러 번 이은 약재는 더 오래 덜 나옴');
  let prev = -1; for (let d = 0; d <= 40; d++) { const v = nd([2, 0, 0, 0, now - d * day]); ok(v >= prev - 1e-9 && v >= -.35 - 1e-9 && v <= .4 + 1e-9, '날이 지날수록 돌아옴'); prev = v; }
  ok(nd([4, 0]) > 0 && nd([4, 0]) <= .4, '때를 모르는 예전 기록은 오래된 것으로 봄');
  // 패 고르기: need 가 큰 약재는 더, 작은 약재는 덜 나온다
  const need = {}, seen = [0, 0, 0], size = [0, 0, 0];
  D.herbs.forEach((h, i) => { need[h.h] = [-.35, 0, .8][i % 3]; size[i % 3]++; });
  for (let s = 1; s <= 300; s++) YK.buildDeck(D, YK.rng(s * 31), need, { six: s % 6 }).cards.forEach(c => seen[c % 3]++);
  const rate = seen.map((x, i) => x / size[i]);
  ok(rate[2] > rate[1] * 1.25 && rate[1] > rate[0] * 1.15, '덜 이은 약재가 더 자주, 이어 본 약재가 덜 나옴: ' + rate.map(x => (x / 300 * 100).toFixed(1) + '%').join(' · '));
  // 내 앞으로: 손패 · 바닥 · 더미의 장 수는 그대로, 덜 이은 약재가 짝과 마주 놓인다
  let front = [0, 0], pairs = 0, rounds = 0;
  for (const n of [2, 4]) for (let s = 1; s <= 150; s++) {
    const o = { players: n, need, six: s % 6, first: s % n }, S = YK.newRound(D, s * 17, o), P = YK.newRound(D, s * 17, Object.assign({ lean: 0 }, o)), T = YK.TABLE[n];
    const v = c => need[D.herbs[c].h];
    ok(S.hands.every(h => h.length === T.hand) && S.floor.length === T.floor && S.stock.length === T.hand * n && new Set(S.floor.concat(S.stock, ...S.hands)).size === 48, '내 앞으로: 장 수 그대로 · 겹침 없음');
    ok(!S.sets.some(st => st.cards.every(c => S.floor.includes(c))), '내 앞으로: 통째로 깔린 약군 없음');
    ok(S.focus.length <= T.lean && P.focus.length === 0, '내 앞으로: 한 판에 ' + T.lean + '장까지');
    S.focus.forEach(c => {
      const inHand = S.hands[0].includes(c), onFloor = S.floor.includes(c), across = inHand ? S.floor : S.hands[0];
      ok(v(c) > 0 && (inHand || onFloor), '내 앞으로: 덜 이은 약재가 내 손패나 바닥에');
      ok(across.some(x => x !== c && S.gOf[x] === S.gOf[c]), '내 앞으로: 같은 약군 패가 맞은편에');
    });
    const cnt = X => X.hands[0].concat(X.floor).filter(c => v(c) > 0).length;
    front[0] += cnt(P); front[1] += cnt(S); pairs += S.focus.length; rounds++;
    ok(JSON.stringify(P.sets) === JSON.stringify(S.sets), '내 앞으로: 고른 마흔여덟 장은 같음');
  }
  ok(front[1] / rounds > front[0] / rounds + 1 && pairs / rounds > 2, `내 앞에 오는 덜 이은 약재가 늚: 판당 ${(front[0] / rounds).toFixed(1)} → ${(front[1] / rounds).toFixed(1)}장 · 짝을 맞춘 것 ${(pairs / rounds).toFixed(1)}장`);
  // need 에 0 보다 큰 것이 없으면 나눔은 건드리지 않는다
  const neg = {}; D.herbs.forEach((h, i) => { if (i % 2) neg[h.h] = -.3; });
  for (let s = 1; s <= 40; s++) { const A = YK.newRound(D, s * 5, { need: neg }), B = YK.newRound(D, s * 5, { need: neg, lean: 0 }); ok(JSON.stringify([A.floor, A.hands, A.stock]) === JSON.stringify([B.floor, B.hands, B.stock]) && !A.focus.length, '덜 이은 약재가 없으면 나눔은 그대로'); }
}

// 4. 가상 대국: 끝까지 돌고, 패 수가 늘 맞는다. (약군을 아는 정도, 족보를 아는 정도)
const stat = {};
for (const taste of [0, 1]) for (const [know, know2] of [[1, 1], [1, 0], [.8, .8], [.8, 0], [.6, .6], [.4, .4]]) {
  const key = YK.TASTE[taste].name + ' · 약군 ' + know + ' · 족보 ' + know2; const st = stat[key] = { win: 0, lose: 0, draw: 0, turns: 0, pts: 0, go: 0, neg: 0 };
  for (let i = 0; i < N; i++) {
    const S = YK.autoRound(D, 1000 + i * 13 + taste * 7, { taste, know, know2, first: i % 2 });
    ok(S.over, '판이 끝남');
    ok(all(S) === 48, '패 수 보존');
    if (S.winner === 0) st.win++; else if (S.winner === 1) st.lose++; else st.draw++;
    st.turns += S.turnNo; st.go += S.goes[0] + S.goes[1];
    if (S.winner >= 0) { const p = YK.payout(S); ok(p.pts >= 1); st.pts += p.pts; }
    if (YK.score(S, 0).bads.length) st.neg++;
  }
}
// 5. 가상 대국: 사람 수 × 자리. 다 아는 사람 / 약재의 여덟 · 여섯을 아는 사람이 이기는 몫과 판당 버는 점수(점당 엽전을 곱하기 전)
const rooms = [];
for (const players of [2, 4]) for (const taste of [0, 1]) YK.ROOMS.forEach((room, r) => {
  const cells = [[1, 1], [.8, .8], [.6, .6]].map(([know, know2]) => {
    let win = 0, lose = 0, pts = 0; const M = Math.max(60, Math.round(N / 2));
    for (let i = 0; i < M; i++) {
      const S = YK.autoRound(D, 20000 + i * 13 + taste * 7 + r * 101, { taste, know, know2, first: i % players, players, room: r, unit: 1 });
      ok(S.over && allN(S) === 48, '판이 끝남 · 패 수 보존');
      const p = YK.payout(S); ok(p.coins.reduce((a, b) => a + b, 0) === 0, '주고받은 합은 0'); pts += p.coins[0];
      if (S.winner === 0) win++; else if (S.winner > 0) lose++;
    }
    return { win: win / M, lose: lose / M, pts: pts / M };
  });
  rooms.push({ players, taste, r, cells });
});
[2, 4].forEach(players => [0, 1].forEach(taste => { const a = rooms.filter(x => x.players === players && x.taste === taste).map(x => x.cells[0].win); ok(a[0] > a[3] + .1, (players === 2 ? '둘이' : '넷이') + ' · ' + YK.TASTE[taste].name + ': 큰 자리일수록 다 아는 사람도 덜 이김 ' + a.map(x => (x * 100).toFixed(0)).join(' → ')); }));
console.log('core ok · 확인 ' + n + '개');
rooms.forEach(x => console.log(`${(x.players === 2 ? '둘이' : '넷이')} · ${YK.TASTE[x.taste].name} · ${YK.ROOMS[x.r].name.padEnd(5)} ` + x.cells.map((c, i) => `[${[1, .8, .6][i]}] 이김 ${(c.win * 100).toFixed(0).padStart(3)}% 짐 ${(c.lose * 100).toFixed(0).padStart(3)}% 판당 ${(c.pts >= 0 ? '+' : '') + c.pts.toFixed(1)}점`).join('   ')));
for (const k in stat) { const s = stat[k]; console.log(`${k.padEnd(30)} 이김 ${(s.win / N * 100).toFixed(0).padStart(3)}% · 짐 ${(s.lose / N * 100).toFixed(0).padStart(3)}% · 나가리 ${(s.draw / N * 100).toFixed(0).padStart(3)}% · 낸 패 ${(s.turns / N).toFixed(1)} · 고 ${(s.go / N).toFixed(2)} · 난 판 엽전 ${(s.pts / Math.max(1, s.win + s.lose)).toFixed(1)} · 독 든 판 ${(s.neg / N * 100).toFixed(0)}%`); }
