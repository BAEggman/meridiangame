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
//      (고스톱의 사건은 2026-12-27 에 더했다. events: false 로 끄면 예전 그대로다. 나눔은 켜든 끄든 같다. 六陳이 드는 판(셋에 하나)만 다섯 약재가 들어가느라 다르다)
{
  const h = require('crypto').createHash('sha256'); let chenN = 0;
  for (let i = 0; i < 300; i++) {
    const opt = { taste: i % 2, know: [1, .8, .6, .4][i % 4], know2: [1, 0, .8, .4][(i >> 2) % 4], first: i % 2, stake: 1 + (i % 3 === 0), six: i % 7 === 0 ? undefined : i % 6, events: false };
    const S0 = YK.newRound(D, 5000 + i * 17, opt), S1 = YK.newRound(D, 5000 + i * 17, Object.assign({}, opt, { events: true }));
    ok(S1.R.events && !S0.R.events && !S0.chenOn && (S1.chenOn || JSON.stringify([S0.floor, S0.hands, S0.stock, S0.six]) === JSON.stringify([S1.floor, S1.hands, S1.stock, S1.six])), '사건을 켜도 나눔은 같음(六陳이 드는 판만 다르다)'); chenN += S1.chenOn ? 1 : 0;
    h.update(JSON.stringify([S0.floor, S0.hands, S0.stock, S0.six]));
    const S = YK.autoRound(D, 5000 + i * 17, opt);
    h.update(JSON.stringify([S.winner, S.turnNo, S.piles, S.goes, YK.payout(S).pts]));
    ok(S0.n === 2 && S0.room === 0 && S0.unit === 1 && S0.focus.length === 0, '기본은 둘이 · 난전 · 점당 1냥');
  }
  ok(h.digest('hex').slice(0, 16) === '595dc245cbff7dfb', '통계 없는 맞고는 예전과 한 장도 다르지 않음');
  ok(chenN > 60 && chenN < 140, '六陳이 드는 판은 셋에 하나쯤: 300판에 ' + chenN);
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
    const R2 = YK.autoRound(D, 7000 + i * 3, { taste: i % 2, first: i % 2, stake: 1 + i % 3, know: .7, events: false });
    if (R2.winner < 0) continue;
    const w = R2.winner, old = Math.max(1, (YK.score(R2, w).total + R2.goes[w]) * (R2.goes[w] >= 3 ? 2 : 1) * (R2.goes[1 - w] ? 2 : 1) * R2.stake), q = YK.payout(R2);
    ok(q.pts === old && q.coins[w] === old && q.coins[1 - w] === -old, '둘이: 정산이 예전 셈과 같음');
  }
}
{ // 거간: 자리가 커질수록 패를 더 안다 · 넷이 칠 때 여우는 족보에, 오소리는 약군에 밝다
  ok([0, 299, 300, 1499, 1500, 5999, 6000, 29999, 30000, 1e9].map(YK.roomFor).join() === '0,0,1,1,2,2,3,3,4,4', '자리는 엽전 300 · 1,500 · 6,000 · 30,000냥에서 열림');
  ok(YK.ROOMS.every((r, i) => i === 0 || (r.unit > YK.ROOMS[i - 1].unit && r.open > YK.ROOMS[i - 1].open && r.k > YK.ROOMS[i - 1].k && r.w > YK.ROOMS[i - 1].w)) && YK.ROOMS[0].open === 0 && YK.ROOMS[0].k === 0 && YK.ROOMS[0].w === 0, '자리: 점당 엽전 · 문턱 · 거간 솜씨 · 꾀가 차례로 큼');
  { // 다섯째 자리 「감영」: 거간이 모든 패를 알고 늘 수를 읽는다. 아는 정도가 오르는 폭은 자리가 오를수록 줄어든다(로그 곡선)
    const top = YK.ROOMS[YK.ROOMS.length - 1], ks = YK.ROOMS.map(r => r.k), step = ks.slice(1).map((k, i) => k - ks[i]);
    ok(YK.ROOMS.length === 5 && top.k === 1 && top.w === 1 && top.unit === 500, '다섯째 자리: 모든 패를 알고(k 1) 늘 수를 읽음(w 1) · 점당 500냥');
    ok(step.every((v, i) => !i || v < step[i - 1]), '거간의 아는 정도가 오르는 폭이 점점 줄어듦: ' + step.map(v => v.toFixed(2)).join(' · '));
    for (const taste of [0, 1]) { const S = YK.newRound(D, 9, { taste, room: 4, players: 4 }); ok(S.skill === 1 && S.skill2 === 1 && S.wit === 1 && S.sets.every(st => st.cards.every(c => YK.knows(S, 1, c) && YK.knows2(S, 1, c))), '감영의 너구리는 판의 모든 패를 안다'); }
    ok(YK.newRound(D, 9, { room: 0 }).wit === 0 && YK.newRound(D, 9, { room: 2, oppWit: .3 }).wit === .3, '난전의 거간은 수를 읽지 않음 · 가늠할 때는 꾀를 따로 줄 수 있음');
  }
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

// 3-3b. 꾀(수읽기 · 2026-12-27 밤): 큰 자리의 거간은 버릴 패를 가리고, 족보를 끊고, 고를 가려 부른다. 난전(꾀 0)은 예전 그대로다(3-2 의 지문)
{
  const full = { know: 1, know2: 1, skill: 1, skill2: 1 };
  // 판을 비우고 패를 원하는 자리에 놓는다(모두 더미로 모은 뒤 꺼내 쓴다)
  const bare = (seed, opt) => { const S = YK.newRound(D, seed, Object.assign({ first: 1, chen: false }, full, opt)); S.stock = [].concat(S.stock, S.floor, ...S.hands); S.floor = []; S.hands = S.hands.map(() => []); return S; };
  const put = (S, zone, cards) => { cards.forEach(c => { const i = S.stock.indexOf(c); assert.ok(i >= 0, '더미에 있는 패여야 함'); S.stock.splice(i, 1); zone.push(c); }); };
  const cats = (S, c) => YK.marks(S, c).cats;
  // ① 같은 만큼 알 때 수를 읽는 쪽이 더 이기고 더 번다 · 고는 goMax 번까지만
  let w = 0, l = 0, pts = 0, goMax = 0; const M = 400;
  for (let i = 0; i < M; i++) {
    const S = YK.autoRound(D, 9000 + i * 11, Object.assign({ first: i % 2, wit: 0, oppWit: 1 }, full)), p = YK.payout(S);
    goMax = Math.max(goMax, S.goes[1]);
    if (S.winner === 1) { w++; pts += p.pts; } else if (S.winner === 0) { l++; pts -= p.pts; }
  }
  ok(w > l + M * .06 && pts > 0, `다 아는 둘이 붙으면 수를 읽는 쪽이 더 이김: ${w} 대 ${l} · 판당 ${(pts / M).toFixed(1)}점`);
  ok(goMax === YK.WIT.goMax && goMax === 3, '수를 읽는 거간은 고를 세 번까지만 부름(배수가 끝없이 불지 않게)');
  // ② 보이는 것만 쓴다: 더미와 남의 손패를 뒤섞어도 고르는 수가 같다
  let same = 0, seenPos = 0;
  for (let s = 1; s <= 24; s++) {
    const mk = () => YK.newRound(D, 6100 + s * 19, Object.assign({ first: s % 2, wit: 1, oppWit: 1 }, full));
    const A = mk(), B = mk(); let guard = 0;
    while (!A.over && guard++ < 200) {
      const who = A.turn;
      if (who === 1 && (A.phase === 'play' || A.phase === 'flip')) {
        const hidden = YK.shuffle(B.stock.concat(B.hands[0]), YK.rng(s * 1000 + guard)), nS = B.stock.length;
        B.stock = hidden.slice(0, nS); B.hands[0] = hidden.slice(nS);
        A.rng = YK.rng(55 + guard); B.rng = YK.rng(55 + guard);
        const pick = S => JSON.stringify(S.phase === 'play' ? [YK.aiPlay(S, 1), YK.aiGo(S, 1)] : [YK.aiFlip(S, 1), YK.aiGo(S, 1)]);
        seenPos++; if (pick(A) === pick(B)) same++;
        B.stock = A.stock.slice(); B.hands[0] = A.hands[0].slice();
        A.rng = YK.rng(77 + guard); B.rng = YK.rng(77 + guard);
      }
      for (const S of [A, B]) { if (S.phase === 'play') YK.aiTurn(S, who); else if (S.phase === 'flip') YK.resolve(S, who, YK.aiFlip(S, who)); else if (S.phase === 'go') YK.decide(S, who, YK.aiGo(S, who)); }
    }
  }
  ok(seenPos > 200 && same === seenPos, `거간은 더미 · 남의 손패를 들여다보지 않음: ${seenPos}번의 차례에서 숨은 패를 뒤섞어도 같은 수`);
  // ③ 고 · 스톱: 고를 부른 상대가 있으면 바로 스톱(잡으면 두 배) · 상대가 코앞이면 스톱 · 상대가 멀고 내 패가 넉넉하면 고
  {
    const S = bare(6201, { oppWit: 1 }), plain = S.stock.filter(c => YK.plain(S, c));
    put(S, S.hands[1], plain.slice(0, 5)); put(S, S.hands[0], plain.slice(5, 10)); put(S, S.piles[1], plain.slice(10, 10 + S.R.countFrom - 1));
    ok(YK.aiGo(S, 1) === true, '상대가 멀고(0점) 장 수 점수가 코앞이면 고');
    S.goes[0] = 1; ok(YK.aiGo(S, 1) === false, '고를 부른 상대가 있으면 바로 스톱');
    S.goes[0] = 0; S.goes[1] = 3; ok(YK.aiGo(S, 1) === false, '이미 세 번 불렀으면 스톱');
    S.goes[1] = 0; S.hands[1] = []; ok(YK.aiGo(S, 1) === false, '낼 패가 없으면 스톱');
    const T = bare(6202, { oppWit: 1 }), set = T.sets.filter(x => x.cards.length === 4).slice(0, 2);
    put(T, T.piles[0], set[0].cards.concat(set[1].cards)); put(T, T.hands[1], T.stock.slice(0, 5)); put(T, T.hands[0], T.stock.slice(0, 5)); put(T, T.piles[1], T.stock.filter(c => YK.plain(T, c)).slice(0, T.R.countFrom - 1));
    ok(YK.score(T, 0).total >= 6 && YK.aiGo(T, 1) === false, '상대가 여섯 점을 넘었으면 스톱');
  }
  // ④ 버리기: 먹을 것이 없을 때 값진 패(光)는 쥐고, 아무도 못 받아먹을 맨 패를 내려놓는다 · 손에 짝이 있으면 그 한 장을 먼저 깐다
  {
    let done = 0;
    for (let seed = 6300; seed < 6400 && done < 5; seed++) {
      const S = bare(seed, { oppWit: 1 }), L = S.lights.filter(c => S.stock.includes(c));
      const dead = S.sets.find(x => x.cards.length === 4 && x.cards.every(c => YK.plain(S, c)));      // 맨 패 넷인 약군: 석 장을 상대가 먹었으면 넷째 장은 아무도 못 받아먹는다
      if (L.length < 3 || !dead) continue;
      put(S, S.piles[0], dead.cards.slice(0, 3)); put(S, S.hands[1], [L[0], dead.cards[3]]); put(S, S.hands[0], S.stock.slice(0, 8));
      const m = YK.aiPlay(S, 1); ok(m.target === null && m.card === dead.cards[3], '光은 쥐고, 죽은 맨 패를 버림');
      done++;
    }
    ok(done >= 3, '버리기 판을 셋 넘게 봄');
    let pairs = 0;
    for (let seed = 6400; seed < 6500 && pairs < 5; seed++) {
      const S = bare(seed, { oppWit: 1 }), sets = S.sets.filter(x => x.cards.length === 4 && x.cards.every(c => YK.plain(S, c)));
      if (sets.length < 2) continue;
      put(S, S.hands[1], [sets[0].cards[0], sets[0].cards[1], sets[1].cards[0]]); put(S, S.hands[0], S.stock.filter(c => S.gOf[c] !== sets[0].g && S.gOf[c] !== sets[1].g).slice(0, 8));
      const m = YK.aiPlay(S, 1); ok(m.target === null && S.gOf[m.card] === sets[0].g, '손에 짝이 있는 패를 먼저 깔아 다음 차례에 도로 먹음');
      pairs++;
    }
    ok(pairs >= 3, '손에 짝이 있는 판을 셋 넘게 봄');
  }
  // ⑤ 끊기: 같은 값의 두 패 가운데 상대의 띠 석 장을 채워 줄 패를 걷어 간다(꾀가 없으면 먼저 보이는 것을 먹는다)
  {
    let cut = 0;
    for (let seed = 6500; seed < 6900 && cut < 4; seed++) {
      const S = bare(seed, { oppWit: 1 });
      const st = S.sets.find(x => x.cards.length === 4 && x.cards.filter(c => cats(S, c).length === 1 && !S.light[c] && !S.pair[c]).length >= 2 && x.cards.some(c => YK.plain(S, c))); if (!st) continue;
      const rib = st.cards.filter(c => cats(S, c).length === 1 && !S.light[c] && !S.pair[c]), t1 = rib[0], t2 = rib.find(c => cats(S, c)[0] !== cats(S, t1)[0]), h = st.cards.find(c => YK.plain(S, c)); if (t2 === undefined) continue;
      const c1 = cats(S, t1)[0], feed = S.stock.filter(c => S.gOf[c] !== st.g && cats(S, c).length === 1 && cats(S, c)[0] === c1 && !S.light[c] && !S.pair[c]).slice(0, 2); if (feed.length < 2) continue;
      put(S, S.piles[0], feed); put(S, S.floor, [t2, t1]); put(S, S.hands[1], [h]);
      ok(YK.gain(S, 1, h, t1) === YK.gain(S, 1, h, t2) && YK.gain2(S, 1, h, t1) > YK.gain2(S, 1, h, t2) + .3, '끊기: 예전 셈으로는 값이 같은 두 패 가운데 상대의 띠를 채워 줄 패가 더 값짐');
      ok(YK.bestTake(S, 1, h, false).t === t2 && YK.bestTake(S, 1, h, true).t === t1 && YK.aiPlay(S, 1).target === t1, '끊기: 수를 읽는 거간은 그 패를 걷어 감');
      cut++;
    }
    ok(cut >= 2, '끊기 판을 둘 넘게 봄');
  }
  // ⑥ 족보에 다가선 만큼(hope): 띠 두 장 · 약군 두 장 · 光을 쥐면 오르고, 남이 채울 패를 먹어 버리면 사라진다
  {
    const S = bare(6901), st = S.sets.find(x => x.cards.length === 4);
    ok(YK.hope(S, 0) === 0 && YK.hope(S, 1) === 0, '먹은 패가 없으면 0');
    put(S, S.piles[1], st.cards.slice(0, 2)); const two = YK.hope(S, 1); ok(two >= .5, '약군 두 장');
    put(S, S.piles[0], st.cards.slice(2, 4)); ok(YK.hope(S, 1) < two, '남은 두 장을 상대가 먹으면 그 약군의 바람은 사라짐');
  }
}

// 3-4. 약재 장부 → 얼마나 더 나와야 하나
{
  const now = 30000000, day = 1440, nd = (r, t) => YK.needOf(r, t === undefined ? now : t), near = (a, b) => Math.abs(a - b) < 1e-9;
  ok(nd(undefined) === 0 && nd([0, 0]) === 0 && nd([0, 0, 0, 0, 0]) === 0, '기록이 없으면 보통(0)');
  ok(near(nd([0, 0, 0, 1, 0]), .4) && near(nd([0, 0, 0, 3, 0]), .6) && near(nd([0, 0, 0, 9, 0]), .8), '깔렸는데 못 이은 약재: 판이 늘수록 더(.4 ~ .8)');
  ok(near(nd([0, 0, 1, 0, 0]), .6) && near(nd([0, 0, 2, 5, 0]), .8), '이름표를 보고서만 이은 약재 .6');
  ok(nd([0, 2, 0, 0, 0]) === 2 && nd([2, 3]) === 2 && nd([1, 1, 0, 0, now]) === .5, '틀리거나 놓친 것이 남았으면 틀림 − 혼자 이음 ÷ 2(예전 셈)');
  // 혼자 이어 본 약재: 이은 횟수가 많을수록 덜(−횟수 ÷ (횟수 + 1)) · 날이 지나면 0 으로 돌아오되 0 을 넘지 않는다(2026-12-27 밤에 바꿈: 예전에는 횟수와 상관없이 −.35 였고 +.4 까지 올라갔다)
  ok(near(nd([1, 0, 0, 0, now]), -.5) && near(nd([2, 0, 0, 0, now]), -2 / 3) && near(nd([3, 0, 0, 0, now]), -.75) && near(nd([10, 0, 0, 0, now]), -10 / 11), '막 혼자 이은 약재: 한 번 −.5 · 두 번 −.67 · 세 번 −.75 · 열 번 −.91');
  for (let d = 1; d < 30; d++) ok(nd([d + 1, 0, 0, 0, now]) < nd([d, 0, 0, 0, now]) && nd([d + 1, 0, 0, 0, now - 3 * day]) < nd([d, 0, 0, 0, now - 3 * day]), '많이 이어 본 약재일수록 덜 나옴(' + d + '번 · 사흘 뒤에도)');
  ok(near(YK.weight(nd([1, 0, 0, 0, now])), 1 / 2) && near(YK.weight(nd([3, 0, 0, 0, now])), 1 / 4) && near(YK.weight(nd([9, 0, 0, 0, now])), 1 / 10) && YK.weight(nd([99, 0, 0, 0, now])) === .06, '무게 = 1 ÷ (1 + 이은 횟수) · 가장 작게는 .06');
  ok(YK.weight(0) === 1 && YK.weight(undefined) === 1 && near(YK.weight(.4), 1.6) && YK.weight(9) === 7, '무게: 기록 없으면 1 · 못 이은 약재는 더 크게 · 일곱 배까지');
  ok(near(nd([1, 0, 0, 0, now - 1.5 * day]), -.25) && nd([1, 0, 0, 0, now - 30 * day]) === 0 && nd([1, 0, 0, 0, now - 300 * day]) === 0, '하루 반이면 반쯤 돌아오고, 한 달이면 보통(0) · 더 자주 나오지는 않음');
  ok(nd([3, 0, 0, 0, now - 1.5 * day]) < -.5 && nd([3, 0, 0, 0, now - 6 * day]) < -.3 && nd([9, 0, 0, 0, now - 30 * day]) < -.6, '여러 번 이은 약재는 더 오래 덜 나옴');
  for (const d of [1, 2, 5, 12]) { let prev = -1; for (let t = 0; t <= 400; t += 2) { const v = nd([d, 0, 0, 0, now - t * day]); ok(v >= prev - 1e-9 && v >= -d / (d + 1) - 1e-9 && v <= 0, '날이 지날수록 0 으로 돌아옴'); prev = v; } }
  ok(nd([4, 0]) < 0 && nd([4, 0]) > -.3, '때를 모르는 예전 기록은 오래된 것으로 봄');
  // 패 고르기: need 가 큰 약재는 더, 작은 약재는 덜 나온다
  const need = {}, seen = [0, 0, 0], size = [0, 0, 0];
  D.herbs.forEach((h, i) => { need[h.h] = [-.35, 0, .8][i % 3]; size[i % 3]++; });
  for (let s = 1; s <= 300; s++) YK.buildDeck(D, YK.rng(s * 31), need, { six: s % 6 }).cards.forEach(c => seen[c % 3]++);
  const rate = seen.map((x, i) => x / size[i]);
  ok(rate[2] > rate[1] * 1.25 && rate[1] > rate[0] * 1.15, '덜 이은 약재가 더 자주, 이어 본 약재가 덜 나옴: ' + rate.map(x => (x / 300 * 100).toFixed(1) + '%').join(' · '));
  { // 많이 이어 본 약재일수록 덜: 한 번 · 세 번 · 열 번 이은 약재가 섞여 있을 때 나오는 몫이 그 차례로 줄어든다
    const nd2 = {}, seen2 = [0, 0, 0, 0], size2 = [0, 0, 0, 0], cnts = [0, 1, 3, 10];
    D.herbs.forEach((h, i) => { const k = i % 4; size2[k]++; if (cnts[k]) nd2[h.h] = YK.needOf([cnts[k], 0, 0, 0, now], now); });
    for (let s = 1; s <= 400; s++) YK.buildDeck(D, YK.rng(s * 37), nd2, { six: s % 6 }).cards.forEach(c => seen2[c % 4]++);
    const r2 = seen2.map((x, i) => x / size2[i] / 400 * 100);
    ok(r2[0] > r2[1] * 1.2 && r2[1] > r2[2] * 1.15 && r2[2] > r2[3] * 1.1 && r2[0] > r2[3] * 2, '이은 횟수(0 · 1 · 3 · 10번)가 많을수록 덜 나옴: ' + r2.map(x => x.toFixed(1) + '%').join(' · '));
  }
  { // 장부가 있으면 약재가 많은 약군이 그만큼 자주 뽑힌다: 약재 넷뿐인 약군과 스무 가지가 넘는 약군의 약재가 나오는 몫이 예전처럼 벌어지지 않는다
    const flat = {}; D.herbs.forEach(h => { flat[h.h] = -.5; });                       // 모두 한 번씩 이어 본 사람
    const run = nd3 => { const f = new Array(D.herbs.length).fill(0); for (let s = 1; s <= 600; s++) YK.buildDeck(D, YK.rng(s * 41), nd3, { six: s % 6 }).cards.forEach(c => f[c]++); return f; };
    const special = new Set(); D.six.forEach(x => x.ch.forEach(i => D.chans[i].herbs.forEach(h => special.add(h)))); D.bad.concat(D.good).forEach(b => { special.add(b.a); special.add(b.b); }); (D.chen || []).forEach(h => special.add(h));
    const mean = (f, pred) => { const xs = D.herbs.map((h, i) => i).filter(i => !special.has(i) && pred(D.groups[D.herbs[i].g[0]].herbs.length)); return xs.reduce((a, i) => a + f[i], 0) / xs.length / 600 * 100; };
    const f0 = run({}), f1 = run(flat), old = mean(f0, n => n >= 4 && n <= 6) / mean(f0, n => n >= 20), neu = mean(f1, n => n >= 4 && n <= 6) / mean(f1, n => n >= 20);
    ok(old > 3 && neu < old * .6, '큰 약군의 약재도 고르게: 작은 약군(4 ~ 6가지)의 약재 ÷ 큰 약군(20가지 넘음)의 약재 ' + old.toFixed(1) + '배 → ' + neu.toFixed(1) + '배');
    // 나쁜 짝 23쌍 가운데 일곱 쌍씩에 끼는 川烏頭 · 草烏: 장부가 있으면 짝 수로 나눠 뽑아 덜 나온다. 많이 이어 보았으면 더 덜 나온다
    const id = name => D.herbs.findIndex(h => h.h === name), wu = id('川烏頭'), many = Object.assign({}, flat); many['川烏頭'] = YK.needOf([12, 0, 0, 0, now], now);
    const f2 = run(many);
    ok(wu >= 0 && f1[wu] < f0[wu] * .93 && f2[wu] < f1[wu] * .7, '川烏頭가 나온 판: 장부 없음 ' + (f0[wu] / 6).toFixed(0) + '% → 모두 한 번씩 이은 사람 ' + (f1[wu] / 6).toFixed(0) + '% → 그것만 열두 번 이은 사람 ' + (f2[wu] / 6).toFixed(0) + '%');
    // 六陳 다섯을 많이 이어 보았으면 六陳이 드는 판이 준다(넷에 한 번꼴까지)
    const chenNeed = {}; D.chen.forEach(h => { chenNeed[D.herbs[h].h] = YK.needOf([8, 0, 0, 0, now], now); });
    let c0 = 0, c1 = 0; for (let s = 1; s <= 600; s++) { if (YK.newRound(D, s * 43, {}).chenOn) c0++; if (YK.newRound(D, s * 43, { need: chenNeed }).chenOn) c1++; }
    ok(c0 > 150 && c1 < c0 * .45 && c1 > 20, '六陳이 드는 판: 장부 없음 ' + (c0 / 6).toFixed(0) + '% → 다섯을 여덟 번씩 이은 사람 ' + (c1 / 6).toFixed(0) + '%');
    for (let s = 1; s <= 60; s++) ok(JSON.stringify(YK.buildDeck(D, YK.rng(s * 47), {}, { six: s % 6 })) === JSON.stringify(YK.buildDeck(D, YK.rng(s * 47), undefined, { six: s % 6 })), '장부가 비어 있으면 없는 것과 같은 패');
  }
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

// 3-5. 고스톱의 사건(2026-12-27): 쪽 · 따닥 · 쓸 · 뻑 → 상대의 맨 패를 뺏는다 / 흔들기 · 폭탄 · 총통
{
  // 넉 장짜리 약군 하나(a b c d)를 판에서 걷어 내고 원하는 자리에 놓는다. 나머지 패는 건드리지 않는다
  const setup = (seed, opt) => { const S = YK.newRound(D, seed, Object.assign({ first: 0 }, opt)); const st = S.sets.find(x => x.cards.length === 4); st.cards.forEach(x => strip(S, x)); return [S, st.cards, st.g]; };
  const top = (S, c) => S.stock.push(c), deep = (S, ...cs) => S.stock.unshift(...cs);          // 더미의 맨 위(다음에 뒤집힐 패) · 맨 아래
  // 상대(1)가 먹어 둔 패: 맨 패 둘 사이에 띠(또는 光) 한 장. 뺏기는 것은 가장 나중에 먹은 「맨 패」다
  const feed = (S, not) => { const free = S.stock.filter(c => !not.includes(S.gOf[c])), pl = free.filter(c => YK.plain(S, c)).slice(0, 2), sp = free.find(c => !YK.plain(S, c)); [pl[0], pl[1], sp].forEach(c => { strip(S, c); S.piles[1].push(c); }); return { old: pl[0], late: pl[1], sp }; };
  const finish = S => { let g = 0, solo = 0; while (!S.over && g++ < 200) { const w = S.turn; if (S.phase === 'play') YK.aiTurn(S, w); else if (S.phase === 'flip') { if (S.solo) solo++; YK.resolve(S, w, YK.aiFlip(S, w)); } else YK.decide(S, w, false); } return solo; };
  ok(YK.RULE.events && YK.RULE.rob === 1 && YK.RULE.shakeX === 2 && YK.RULE.fine === 1 && YK.TABLE[2].chong === 10 && YK.TABLE[4].chong === 5, '사건의 값: 한 장 뺏기 · 흔들면 두 배 · 헛흔들기 −1 · 총통 10점(넷이 5점)');

  { // 쪽: 내려놓은 패를 뒤집은 패로 바로 먹는다
    const [S, [a, b, c, d], g] = setup(4101); S.hands[0].push(a); deep(S, c, d); const f = feed(S, [g]); top(S, b);
    let r = YK.play(S, 0, a, null); ok(r.put && r.ev.length === 0 && S.tm.laid === a && S.flip === b, '쪽: 손패를 그냥 내려놓음');
    r = YK.resolve(S, 0, a); ok(r.took.length === 2 && r.ev.length === 1 && r.ev[0].kind === 'jjok', '쪽');
    ok(r.ev[0].robbed.length === 1 && r.ev[0].robbed[0].from === 1 && r.ev[0].robbed[0].card === f.late && S.piles[0].includes(f.late) && S.piles[1].includes(f.old) && S.piles[1].includes(f.sp), '쪽: 상대가 가장 나중에 먹은 맨 패 한 장을 뺏음(띠 · 光은 안 뺏음)');
    ok(all(S) === 48 && S.tm.took.length === 0, '쪽: 패 수 보존 · 차례의 기억을 비움');
  }
  { // 쪽이 아닌 것: 내려놓은 패가 아니라 다른 패를 먹으면 사건 없음 / 뺏을 맨 패가 없으면 못 뺏는다
    const [S, [a, b, c, d], g] = setup(4102); S.hands[0].push(a); deep(S, c, d); top(S, b);
    S.piles[1].filter(x => YK.plain(S, x)).forEach(x => { strip(S, x); deep(S, x); });
    YK.play(S, 0, a, null); const r = YK.resolve(S, 0, a); ok(r.ev[0].kind === 'jjok' && r.ev[0].robbed.length === 0, '쪽: 상대에게 맨 패가 없으면 못 뺏음');
  }
  { // 따닥: 손패로 둘, 뒤집은 패로 둘
    const [S, [a, b, c, d], g] = setup(4103); S.hands[0].push(a); S.floor.push(b, c); const f = feed(S, [g]); top(S, d);
    let r = YK.play(S, 0, a, b); ok(r.took.length === 2 && S.floor.includes(c) && r.ev.length === 0 && !YK.forced(S), '따닥: 먼저 둘');
    r = YK.resolve(S, 0, c); ok(r.took.length === 2 && r.ev.some(e => e.kind === 'ttadak') && r.full && S.piles[0].includes(f.late), '따닥: 한 차례에 넉 장 · 맨 패 뺏음');
    ok(r.news.some(i => i.kind === 'full'), '따닥: 다 모음 점수가 새로 남');
  }
  { // 뻑: 손패로 둘을 먹었는데 뒤집은 패가 같은 약군이고 넷째 장이 바닥에 없다 → 석 장이 바닥에 묶인다
    const [S, [a, b, c, d], g] = setup(4104); S.hands[0].push(a); S.floor.push(b); S.hands[1].push(c); const f = feed(S, [g]); top(S, d);
    const fl = S.floor.length; let r = YK.play(S, 0, a, b); ok(r.took.length === 2 && YK.forced(S), '뻑: 뒤집힌 패가 뻑');
    r = YK.resolve(S, 0, S.floor[0]); ok(r.ppeok && r.ppeok.g === g && r.took.length === 0 && r.ev[0].kind === 'ppeok' && r.ev[0].robbed.length === 0, '뻑(무엇을 짚든 뻑)');
    ok([a, b, d].every(x => S.floor.includes(x) && S.lock[x] && !S.piles[0].includes(x)) && S.stuck[g] === 0 && S.floor.length === fl + 2 && all(S) === 48, '뻑: 먹었던 두 장을 도로 내놓고 석 장이 묶임');
    const other = S.floor.concat(S.hands[1]).filter(x => S.gOf[x] !== g); ok(other.every(x => !YK.link(S, a, x) && !YK.link(S, x, d)) && YK.link(S, c, a).g, '뻑: 묶인 패는 띠 · 光으로 못 먹고 넷째 장으로만');
    ok(YK.knows(S, 1, a) && YK.knows(S, 0, d), '뻑: 묶인 패는 모두가 안다');
    ok(S.turn === 1 && S.phase === 'play', '뻑: 차례가 넘어감');
    r = YK.play(S, 1, c, d); ok(r.took.length === 4 && r.sweep && r.ev.length === 1 && r.ev[0].kind === 'eat' && r.ev[0].robbed.length === 0, '뻑 먹기: 넷째 장으로 넉 장(뺏을 맨 패가 상대에게 없음)');
    ok([a, b, c, d].every(x => S.piles[1].includes(x) && !S.lock[x]) && S.stuck[g] === undefined && all(S) + 0 === 48, '뻑 먹기: 묶음이 풀림');
  }
  { // 제가 낸 뻑을 제가 먹으면 두 장을 뺏는다
    const [S, [a, b, c, d], g] = setup(4105); S.hands[0].push(a, c); S.floor.push(b); const f = feed(S, [g]); top(S, d);
    YK.play(S, 0, a, b); YK.resolve(S, 0, null); ok(S.stuck[g] === 0, '자뻑: 뻑을 냄'); S.turn = 0; S.phase = 'play'; S.flip = null;
    const r = YK.play(S, 0, c, a); ok(r.ev[0].kind === 'eatOwn' && r.ev[0].robbed.length === 2 && S.piles[0].includes(f.old) && S.piles[0].includes(f.late) && S.piles[1].includes(f.sp), '자뻑: 제 뻑을 먹으면 맨 패 두 장');
  }
  { // 뒤집은 패로 뻑을 먹어도 같다 · 두 장짜리 약군은 뻑이 없다
    const [S, [a, b, c, d], g] = setup(4106); [a, b, c].forEach(x => { S.floor.push(x); S.lock[x] = 1; }); S.stuck[g] = 1; const f = feed(S, [g]); top(S, d);
    const x = S.hands[0].find(h => !S.floor.some(t => YK.link(S, h, t))) || S.hands[0][0]; YK.play(S, 0, x, null);
    const r = S.flip === d ? YK.resolve(S, 0, b) : null; ok(r && r.took.length === 4 && r.ev.some(e => e.kind === 'eat') && S.piles[0].includes(f.late), '뒤집은 패로 뻑 먹기');
    const S2 = YK.newRound(D, 4107, { first: 0 }), s2 = S2.sets.find(q => q.cards.length === 2);
    if (s2) { s2.cards.forEach(q => strip(S2, q)); S2.hands[0].push(s2.cards[0]); S2.floor.push(s2.cards[1]); const r2 = YK.play(S2, 0, s2.cards[0], s2.cards[1]); ok(r2.took.length === 2 && !YK.forced(S2), '두 장짜리 약군: 뻑 없음'); }
  }
  { // 쓸: 바닥을 비운다(마지막 차례는 치지 않는다)
    const mk = seed => { const [S, [a, b, c, d], g] = setup(seed); const s2 = S.sets.find(x => x.g !== g), [y, z] = s2.cards; [y, z].forEach(x => strip(S, x)); deep(S, c, d, ...S.floor); S.floor = [b, y]; S.hands[0].push(a); const f = feed(S, [g, s2.g]); top(S, z); return [S, a, b, y, f]; };
    let [S, a, b, y, f] = mk(4108); YK.play(S, 0, a, b); let r = YK.resolve(S, 0, y);
    ok(S.floor.length === 0 && r.ev.some(e => e.kind === 'sseul') && S.piles[0].includes(f.late) && all(S) === 48, '쓸: 바닥을 비우면 맨 패 한 장');
    [S, a, b, y, f] = mk(4109); S.piles[1].push(...S.hands[0].filter(x => x !== a), ...S.hands[1], ...S.stock.slice(0, -1)); S.hands = [[a], []]; S.stock = S.stock.slice(-1);
    YK.play(S, 0, a, b); r = YK.resolve(S, 0, y); ok(S.floor.length === 0 && !r.ev.length && S.over && all(S) === 48, '쓸: 마지막 차례에 비운 것은 치지 않음');
  }
  { // 흔들기: 손패의 같은 약군 석 장을 짚어 보인다 → 이기면 두 배. 틀리면 감점
    const [S, [a, b, c, d], g] = setup(4110); S.hands[0].push(a, b, c); deep(S, d);
    const sh = YK.shakeable(S, 0).find(x => x.g === g); ok(sh && sh.cards.length === 3 && sh.target === null, '흔들 수 있는 묶음을 찾음');
    const n0 = S.hands[0].length; let r = YK.shake(S, 0, [a, b, c]); ok(r.ok && r.kind === 'shake' && r.g === g && S.shakes[0] === 1 && S.shook[0].includes(g) && S.hands[0].length === n0 && S.phase === 'play' && S.turn === 0, '흔들기: 패는 그대로, 차례도 그대로');
    r = YK.shake(S, 0, [c, a, b]); ok(!r.ok && r.again && S.shakes[0] === 1 && S.fines[0] === 0, '같은 약군을 또 흔들면 아무 일 없음');
    const x = S.hands[0].find(h => S.gOf[h] !== g); r = YK.shake(S, 0, [a, b, x]); ok(!r.ok && !r.again && S.fines[0] === 1 && S.shakes[0] === 1, '헛흔들기: 같은 약군이 아님');
    ok(YK.score(S, 0).items.some(i => i.kind === 'fine' && i.pts === -1) && YK.score(S, 1).items.every(i => i.kind !== 'fine'), '헛흔들기 −1점');
    assert.throws(() => YK.shake(S, 0, [a, b]), /석 장/); assert.throws(() => YK.shake(S, 0, [a, b, S.hands[1][0]]), /석 장/); assert.throws(() => YK.shake(S, 0, [a, a, b]), /석 장/); assert.throws(() => YK.shake(S, 1, S.hands[1].slice(0, 3)), /지금은/); n += 4;
    const base = YK.score(S, 0).total; YK.end(S, 0); const p = YK.payout(S); ok(p.lines.includes('흔들기 ×2') && p.base === Math.max(1, base * 2), '흔들고 이기면 두 배: ' + p.lines.join(' / '));
    S.shakes[0] = 2; ok(YK.payout(S).base === Math.max(1, base * 4) && YK.payout(S).lines.includes('흔들기 ×4'), '두 약군을 흔들면 네 배');
    const [T, [e, f2, h, i], g2] = setup(4111); T.hands[0].push(e, f2, h); deep(T, i); YK.shake(T, 0, [e, f2, h]); YK.end(T, 1); ok(!YK.payout(T).lines.some(l => /흔들기/.test(l)), '흔든 사람이 지면 배수 없음');
  }
  { // 폭탄: 석 장을 한꺼번에 내고 바닥의 넷째 장까지 넉 장 · 맨 패를 뺏음 · 두 배. 손패가 두 장 모자라 끝에 뒤집기만 한다
    const [S, [a, b, c, d], g] = setup(4112); S.hands[0].push(a, b, c); S.floor.push(d); const f = feed(S, [g]);
    ok(YK.shakeable(S, 0).find(x => x.g === g).target === d, '폭탄: 바닥의 넷째 장을 찾음');
    const wrong = S.floor.find(x => S.gOf[x] !== g); let r = YK.shake(S, 0, [a, b, c], wrong); ok(!r.ok && S.fines[0] === 1 && S.hands[0].includes(a) && S.floor.includes(wrong), '폭탄: 넷째 장이 아닌 패를 짚으면 감점');
    const n0 = S.hands[0].length, st = S.stock.length; r = YK.shake(S, 0, [a, b, c], d);
    ok(r.ok && r.kind === 'bomb' && r.took.length === 4 && r.full && [a, b, c, d].every(x => S.piles[0].includes(x)) && S.hands[0].length === n0 - 3 && S.shakes[0] === 1, '폭탄: 넉 장을 먹고 두 배');
    ok(r.ev[0].kind === 'bomb' && r.ev[0].robbed[0].card === f.late && S.piles[0].includes(f.late) && r.news.some(i => i.kind === 'full'), '폭탄: 맨 패를 뺏고 다 모음 점수');
    ok(S.phase === 'flip' && S.stock.length === st - 1 && all(S) === 48, '폭탄: 이어서 더미를 뒤집음');
    YK.resolve(S, 0, YK.aiFlip(S, 0)); if (S.phase === 'go') YK.decide(S, 0, true);
    const solo = finish(S); ok(S.over && all(S) === 48 && (S.winner >= 0 || solo === 2), '폭탄 뒤: 판이 끝까지 돌고, 손패가 떨어진 사람은 뒤집기만 함(' + solo + '번)');
    const [T, [e, f2, h, i]] = setup(4113); T.hands[0].push(e, f2, h); T.floor.push(i); YK.shake(T, 0, [e, f2, h]); YK.shake(T, 0, [e, f2, h], i); ok(T.shakes[0] === 1, '흔든 약군으로 폭탄을 내도 배수는 한 번');
  }
  { // 총통: 넉 장을 다 쥐면 그 자리에서 난다
    const [S, [a, b, c, d], g] = setup(4114); S.hands[0].push(a, b, c, d);
    const r = YK.shake(S, 0, [a, b, c, d]); ok(r.ok && r.kind === 'chong' && S.over && S.winner === 0 && S.chong === 0, '총통');
    const p = YK.payout(S); ok(p.pts === 10 && p.lines[0] === '총통 10점' && p.coins[0] === 10 && p.coins[1] === -10, '총통 10점: ' + p.lines.join(' / '));
    const [T, [e, f2, h, i]] = setup(4115, { players: 4 }); T.hands[0].push(e, f2, h, i); YK.shake(T, 0, [e, f2, h, i]); const q = YK.payout(T); ok(q.base === 5 && q.pts === 15, '넷이 칠 때 총통 5점씩 셋에게');
    const [U, [k, l, m, o]] = setup(4116); const x = U.hands[0][0]; U.hands[0].push(k, l, m); ok(!YK.shake(U, 0, [k, l, m, x]).ok && U.fines[0] === 1 && !U.over, '총통: 넉 장이 한 약군이 아니면 감점');
  }
  { // 상대: 석 장을 다 알 때만 흔든다 · 넷째 장이 바닥에 있으면 폭탄 · 넉 장이면 총통. 모르면 찍지 않는다
    const mk = (seed, k) => { for (;; seed += 1000) { const [S, cs, g] = setup(seed, { first: 1, skill: k, skill2: k }); if (!YK.shakeable(S, 1).length) return [S, cs, g]; } };      // 손패에 다른 석 장이 우연히 없는 판
    let [S, [a, b, c, d], g] = mk(4117, 1); S.hands[1].push(a, b, c); deep(S, d);
    let m = YK.aiShake(S, 1); ok(m && m.cards.length === 3 && m.target === null && m.cards.every(x => [a, b, c].includes(x)), '상대: 흔들기');
    let r = YK.aiTurn(S, 1); ok(r[0].ok && r[0].kind === 'shake' && r[1] && S.shakes[1] === 1 && S.phase !== 'play', '상대: 흔들고 이어서 패를 냄');
    [S, [a, b, c, d], g] = mk(4118, 1); S.hands[1].push(a, b, c); S.floor.push(d); r = YK.aiTurn(S, 1); ok(r[0].ok && r[0].kind === 'bomb' && r[1] === null && S.piles[1].includes(d), '상대: 폭탄');
    [S, [a, b, c, d], g] = mk(4119, 1); S.hands[1].push(a, b, c, d); r = YK.aiTurn(S, 1); ok(r[0].kind === 'chong' && S.over && S.winner === 1, '상대: 총통');
    [S, [a, b, c, d], g] = mk(4120, 0); S.hands[1].push(a, b, c); S.floor.push(d); ok(YK.aiShake(S, 1) === null, '상대: 모르는 패로는 안 흔듦');
    let fines = 0; for (let i = 0; i < 60; i++) { const Z = YK.autoRound(D, 9000 + i, { know: .5, know2: .5 }); fines += Z.fines[0] + Z.fines[1]; } ok(fines === 0, '가상 대국: 헛흔들기를 하지 않음');
  }
  { // 끄면 예전 그대로: 사건도, 뺏기도, 흔들기도 없다
    const [S, [a, b, c, d], g] = setup(4101, { events: false }); S.hands[0].push(a); deep(S, c, d); const f = feed(S, [g]); top(S, b);
    YK.play(S, 0, a, null); const r = YK.resolve(S, 0, a); ok(r.took.length === 2 && r.ev.length === 0 && S.piles[1].includes(f.late), '끔: 쪽이 없음');
    const [T, [e, f2, h, i], g2] = setup(4104, { events: false }); T.hands[0].push(e, f2, h); T.floor.push(i); assert.throws(() => YK.shake(T, 0, [e, f2, h]), /지금은/); n++;
    ok(YK.aiShake(T, 0) === null, '끔: 상대도 안 흔듦');
    const [V, [k, l, m, o], g3] = setup(4104, { events: false }); V.hands[0].push(k); V.floor.push(l); V.hands[1].push(m); top(V, o); YK.play(V, 0, k, l); ok(!YK.forced(V), '끔: 뻑이 없음');
  }
  // 가상 대국 600판: 사건이 실제로 나고, 패 수가 늘 맞고, 묶인 패가 남지 않거나 바닥에만 남는다
  { const cnt = {}; let robbed = 0, solo = 0;
    for (let i = 0; i < 600; i++) {
      const S = YK.newRound(D, 20000 + i * 17, { know: i % 3 ? 1 : .7, know2: 1, players: i % 5 === 0 ? 4 : 2, first: i % 2 }); let guard = 0;
      const see = r => { if (r && r.ev) r.ev.forEach(e => { cnt[e.kind] = (cnt[e.kind] || 0) + 1; robbed += e.robbed.length; e.robbed.forEach(x => ok(YK.plain(S, x.card), '뺏긴 패는 맨 패')); }); };
      while (!S.over && guard++ < 300) { const w = S.turn;
        if (S.phase === 'play') { const [sh, pl] = YK.aiTurn(S, w); if (sh && sh.ok) cnt[sh.kind] = (cnt[sh.kind] || 0) + (sh.kind === 'bomb' ? 0 : 1); see(sh); see(pl); }
        else if (S.phase === 'flip') { if (S.solo) solo++; see(YK.resolve(S, w, YK.aiFlip(S, w))); }
        else YK.decide(S, w, YK.aiGo(S, w)); }
      ok(S.over && S.floor.length + S.hands.reduce((a, h) => a + h.length, 0) + S.piles.reduce((a, h) => a + h.length, 0) + S.stock.length + (S.flip === null ? 0 : 1) === 48, '사건이 있는 판: 패 수 보존');
      ok(Object.keys(S.lock).every(c => S.floor.includes(+c)) && S.piles.every(p => new Set(p).size === p.length), '묶인 패는 바닥에만 · 먹은 패에 겹침 없음');
    }
    ok(['jjok', 'ppeok', 'eat', 'shake', 'bomb'].every(k => cnt[k] > 0) && robbed > 0 && solo > 0, '가상 대국에서 사건이 실제로 남: ' + JSON.stringify(cnt) + ' 뺏음 ' + robbed + ' 뒤집기만 ' + solo);
    console.log('  고스톱의 사건(600판): ' + Object.entries(cnt).map(([k, v]) => k + ' ' + v).join(' · ') + ' · 뺏은 맨 패 ' + robbed + ' · 뒤집기만 한 차례 ' + solo);
  }
}

// 3-6. 박 · 고 배수 · 본초 족보(2026-12-27): 光박 · 피박 · 세 번 고 2배 / 네 번 4배 · 六陳 · 같은 제법 석 장 · 같은 대분류 · 미션
{
  // 패를 모두 더미로 걷고(먹은 패 없음), 원하는 패만 먹은 패로 옮긴다
  const clean = (seed, opt) => { const S = YK.newRound(D, seed, Object.assign({ first: 0 }, opt)); S.stock = [].concat(S.stock, S.floor, S.hands[0], S.hands[1], S.hands[2] || [], S.hands[3] || []); S.floor = []; S.hands = S.hands.map(() => []); S.piles = S.piles.map(() => []); return S; };
  const give = (S, who, cs) => cs.forEach(c => { strip(S, c); S.piles[who].push(c); });
  const dull = S => S.stock.filter(c => YK.plain(S, c) && !(D.herbs[c].p || []).length);          // 光도 띠도 六陳도 아닌 패
  const won = (S, w) => { YK.end(S, w === undefined ? 0 : w); return YK.payout(S); };
  // 이 판의 光 가운데 한 經(다 모을 것)과 그 밖의 光. 두 經이 겹치는 판이 있어, 남는 光이 있는 쪽을 고른다
  const chOf = S => D.six[S.six].ch.map(i => D.chans[i].herbs).map(ch => [ch, S.lights.filter(c => !ch.includes(c))]).find(x => x[1].length);
  ok(YK.RULE.bak && YK.TABLE[2].bakPile === 6 && YK.TABLE[3].bakPile === 4 && YK.TABLE[4].bakPile === 2 && YK.RULE.chen === 5 && YK.RULE.chenN === 3 && YK.RULE.meth === 2 && YK.RULE.methN === 3 && YK.RULE.top === 2 && YK.RULE.mission === 2,
    '값: 피박은 먹은 패 6장 아래(넷이 2장 아래) · 六陳 석 장 5점 · 같은 제법 석 장 2점 · 같은 대분류 2점 · 미션 두 배');
  ok(Array.isArray(D.chen) && D.chen.length === 5 && D.chen.map(h => D.herbs[h].h).join('·') === '吳茱萸·陳皮·半夏·枳實·麻黃' && /狼毒/.test(D.chenSay), '자료: 六陳 다섯 장(狼毒은 패가 없어 말로만)');
  ok(D.books.length === 23 && D.books.every((b, i) => b.h && b.k && b.by && b.era >= 0 && b.era < D.eras.length && (!i || D.books[i - 1].era <= b.era)) && D.books[0].h === '神農本草經' && D.eras.length === 7, '자료: 본초서 스물세 권이 시대순');
  ok(D.quiz.length === 80 && D.quiz.every(q => q.q && q.a && q.x.length === 2 && !q.x.includes(q.a) && q.x[0] !== q.x[1] && q.src), '자료: 氣味 문답 여든 개, 보기 셋이 서로 다름');

  { // 光박: 이긴 사람이 한 經의 光을 다 모았고, 진 사람은 光이 한 장도 없다
    const S = clean(5101, { chen: false }), [ch, rest] = chOf(S);
    give(S, 0, ch); give(S, 1, dull(S).slice(0, 7));
    let p = won(S); ok(YK.score(S, 0).items.some(i => i.kind === 'chan') && p.bak[1].light && !p.bak[1].pile && p.each[1] === p.base * 2 && p.coins[0] === p.base * 2 && p.lines.includes('光박 ×2') && !p.bak[0].light, '光박: 두 배로 묾');
    S.over = false; give(S, 1, [rest[0]]); p = won(S); ok(!p.bak[1].light && p.each[1] === p.base && !p.lines.includes('光박 ×2'), '光박: 진 사람이 光을 한 장이라도 먹었으면 아님');
    const S2 = clean(5101, { chen: false }); give(S2, 0, ch.slice(1).concat(rest.slice(0, 1))); give(S2, 1, dull(S2).slice(0, 7));
    p = won(S2); ok(YK.score(S2, 0).lights >= 1 && !YK.score(S2, 0).items.some(i => i.kind === 'chan') && !p.bak[1].light, '光박: 이긴 사람이 한 經을 다 못 모았으면 아님');
  }
  { // 피박: 이긴 사람이 장 수 점수를 냈고, 진 사람이 먹은 패가 여섯 장이 안 된다
    const S = clean(5102, { chen: false }), R = S.R;
    give(S, 0, dull(S).slice(0, R.countFrom)); give(S, 1, dull(S).slice(0, R.bakPile - 1));
    let p = won(S); ok(YK.score(S, 0).items.some(i => i.kind === 'count') && p.bak[1].pile && !p.bak[1].light && p.each[1] === p.base * 2 && p.lines.includes('피박 ×2'), '피박: 두 배로 묾');
    S.over = false; give(S, 1, dull(S).slice(0, 1)); p = won(S); ok(S.piles[1].length === R.bakPile && !p.bak[1].pile && p.each[1] === p.base, '피박: 여섯 장을 채웠으면 아님');
    const S2 = clean(5102, { chen: false }); give(S2, 0, dull(S2).slice(0, R.countFrom - 1)); give(S2, 1, dull(S2).slice(0, 1));
    p = won(S2); ok(!p.bak[1].pile, '피박: 이긴 사람에게 장 수 점수가 없으면 아님');
    // 둘 다: 네 배
    const S3 = clean(5102, { chen: false }), [ch] = chOf(S3); give(S3, 0, ch.concat(dull(S3).slice(0, R.countFrom))); give(S3, 1, dull(S3).slice(0, 2));
    p = won(S3); ok(p.bak[1].light && p.bak[1].pile && p.each[1] === p.base * 4 && p.coins[0] === -p.coins[1], '光박에 피박: 네 배');
    // 내가 박을 쓴다
    const S4 = clean(5102, { chen: false }); give(S4, 1, ch.concat(dull(S4).slice(0, R.countFrom))); give(S4, 0, dull(S4).slice(0, 2));
    p = won(S4, 1); ok(p.bak[0].light && p.bak[0].pile && p.coins[0] === -p.base * 4, '박은 나도 쓴다');
  }
  { // 넷이: 박을 쓴 사람만 두 배
    const S = clean(5103, { players: 4, chen: false }), R = S.R, [ch, rest] = chOf(S);
    give(S, 0, ch.concat(dull(S).slice(0, R.countFrom))); give(S, 1, dull(S).slice(0, 1)); give(S, 2, dull(S).slice(0, 4)); give(S, 3, [rest[0]].concat(dull(S).slice(0, 3)));
    const p = won(S);
    ok(p.bak[1].light && p.bak[1].pile && p.bak[2].light && !p.bak[2].pile && !p.bak[3].light && !p.bak[3].pile && p.each.join() === [0, p.base * 4, p.base * 2, p.base].join() && p.pts === p.base * 7 && /박은 두 배/.test(p.lines.join(' ')) && p.coins.reduce((a, b) => a + b, 0) === 0, '넷이: 박을 쓴 사람만 두 배(둘 다면 네 배)');
  }
  { // 고 배수: 세 번째 2배 · 네 번째 4배 · 다섯 번째 8배 / 예전 규칙은 세 번부터 2배뿐
    const pay = (goes, opt) => { const S = clean(5104, Object.assign({ chen: false }, opt)); give(S, 0, S.sets.find(x => x.cards.length === 4).cards.slice()); give(S, 1, dull(S).slice(0, 8)); S.goes[0] = goes; return won(S); };
    const b0 = pay(0).base;
    ok(pay(1).base === b0 + 1 && pay(2).base === b0 + 2 && pay(3).base === (b0 + 3) * 2 && pay(4).base === (b0 + 4) * 4 && pay(5).base === (b0 + 5) * 8, '고 배수: 세 번 2배 · 네 번 4배 · 다섯 번 8배');
    ok(pay(3).lines.includes('세 번 고 ×2') && pay(4).lines.includes('네 번 고 ×4'), '고 배수: 까닭을 적음');
    ok(pay(4, { events: false }).base === (pay(0, { events: false }).base + 4) * 2, '고 배수: 예전 규칙에서는 세 번부터 2배뿐');
  }
  { // 미션: 맞힌 사람이 이기면 두 배
    const S = clean(5105, { chen: false }); give(S, 0, S.sets.find(x => x.cards.length === 4).cards.slice()); give(S, 1, dull(S).slice(0, 8));
    const b0 = won(S).base; S.over = false; S.mission[0] = 1;
    let p = won(S); ok(p.base === b0 * 2 && p.lines.includes('미션 ×2'), '미션: 맞힌 판을 이기면 두 배');
    S.over = false; p = won(S, 1); ok(!p.lines.includes('미션 ×2'), '미션: 지면 아무 일 없음');
  }
  { // 六陳: 든 판에서 석 장 5점, 그 뒤 한 장에 1점. 六陳 패는 맨 패가 아니다(안 뺏긴다)
    const S = clean(5106, { chen: true }), cs = D.chen.filter(h => S.gOf[h] !== undefined && S.stock.includes(h));
    ok(S.chenOn && cs.length >= 3 && cs.every(h => S.chen[h]) && Object.keys(S.chen).length === cs.length && all(S) === 48, `六陳 판: ${cs.length}장이 들어감 · 마흔여덟 장`);
    ok(cs.every(h => !YK.plain(S, h)), '六陳 패는 맨 패가 아님');
    const it = () => YK.score(S, 0).items.find(i => i.kind === 'chen');
    give(S, 0, cs.slice(0, 2)); ok(!it(), '六陳: 두 장은 점수 없음');
    give(S, 0, cs.slice(2, 3)); ok(it() && it().pts === 5 && it().label === '六陳 3장', '六陳: 석 장 5점');
    if (cs.length > 3) { give(S, 0, cs.slice(3, 4)); ok(it().pts === 6 && it().label === '六陳 4장', '六陳: 넉 장 6점'); }
    ok(S.sets.every(s => s.cards.length === 4 || s.cards.length === 2) && new Set(S.sets.flatMap(s => s.cards)).size === 48, '六陳 판: 약군은 여전히 넉 장 · 두 장씩');
    const T = clean(5106, { chen: false }); ok(!T.chenOn && Object.keys(T.chen).length === 0, '六陳이 없는 판');
    give(T, 0, D.chen.filter(h => T.stock.includes(h))); ok(!YK.score(T, 0).items.some(i => i.kind === 'chen'), '六陳이 없는 판에서는 우연히 모아도 점수 없음');
    let on = 0; for (let s = 1; s <= 400; s++) { const A = YK.newRound(D, 8000 + s, {}), B = YK.newRound(D, 8000 + s, {}); if (A.chenOn !== B.chenOn) assert.fail('六陳 판이 씨마다 같지 않음'); if (A.chenOn) { on++; if (Object.keys(A.chen).length < 3) assert.fail('六陳 판에 석 장이 안 됨 ' + s); } }
    ok(on > 100 && on < 180, `六陳 판은 셋에 하나쯤(400판에 ${on})`);
  }
  { // 같은 제법 석 장: 띠와 따로 덤 2점
    let found = null;
    for (let s = 5200; s < 5300 && !found; s++) { const S = clean(s, { chen: false }); D.methods.forEach((m, mi) => { const hs = S.stock.filter(h => (D.herbs[h].p || []).includes(mi)); if (!found && hs.length >= 3) found = [S, mi, hs]; }); }
    const [S, mi, hs] = found, it = () => YK.score(S, 0).items.find(i => i.kind === 'meth' && i.key === 'meth' + mi);
    give(S, 0, hs.slice(0, 2)); ok(!it(), '같은 제법: 두 장은 덤 없음');
    give(S, 0, hs.slice(2, 3)); ok(it() && it().pts === 2 && it().label === D.methods[mi].h + ' 3장' && it().cards.length === 3, `같은 제법 석 장: 덤 2점(${D.methods[mi].h})`);
    const before = YK.score(S, 0).total; if (hs.length > 3) { give(S, 0, hs.slice(3, 4)); ok(it().pts === 2, '같은 제법: 넉 장이어도 덤은 2점'); }
    ok(YK.score(S, 0, new Set(hs)).items.every(i => i.kind !== 'meth'), '같은 제법: 모르는 패로 치면 안 셈(상대의 가늠)');
  }
  { // 같은 대분류의 약군 둘을 저마다 석 장 넘게
    let found = null;
    for (let s = 5300; s < 5500 && !found; s++) { const S = clean(s, { chen: false }), by = {}; S.sets.forEach(x => { const t = D.groups[x.g].top; if (t && x.cards.length === 4) (by[t] = by[t] || []).push(x); }); const t = Object.keys(by).find(k => by[k].length >= 2); if (t) found = [S, t, by[t]]; }
    const [S, t, sets] = found, it = () => YK.score(S, 0).items.find(i => i.kind === 'top');
    give(S, 0, sets[0].cards.slice(0, 3)); give(S, 0, sets[1].cards.slice(0, 2)); ok(!it(), '같은 대분류: 한쪽이 두 장이면 덤 없음');
    give(S, 0, sets[1].cards.slice(2, 3)); ok(it() && it().pts === 2 && it().key === 'top' + t && it().label === t + ' 약군 2개', `같은 대분류의 약군 둘: 덤 2점(${t})`);
  }
  { // 예전 규칙(events: false)에는 박도 새 족보도 미션도 없다
    const S = clean(5106, { events: false, chen: true }), [ch] = chOf(S);
    ok(!S.chenOn && !S.R.bak && !S.R.meth && !S.R.top && S.R.mission === 1, '예전 규칙: 새 규칙이 모두 꺼짐');
    give(S, 0, ch.concat(dull(S).slice(0, S.R.countFrom))); give(S, 1, dull(S).slice(0, 1)); S.mission[0] = 1;
    const p = won(S); ok(p.each[1] === p.base && !p.lines.some(l => /박|미션/.test(l)) && YK.score(S, 0).items.every(i => !['meth', 'chen', 'top'].includes(i.kind)), '예전 규칙: 박 · 미션 · 본초 족보 없음');
  }
  { // 가상 대국 500판(둘이 300 · 넷이 200): 박이 실제로 나고, 낸 것과 받은 것이 늘 맞는다
    const cnt = { light: 0, pile: 0, go3: 0, chen: 0, meth: 0, top: 0 };
    for (let i = 0; i < 500; i++) {
      const S = YK.autoRound(D, 61000 + i, { know: 1, players: i < 300 ? 2 : 4 }); if (S.winner < 0) continue;
      const p = YK.payout(S), sc = YK.score(S, S.winner);
      if (p.coins.reduce((a, b) => a + b, 0) !== 0) assert.fail('엽전이 안 맞음 ' + i);
      p.each.forEach((x, j) => { if (j !== S.winner && x !== p.base * (S.goes[j] > 0 ? 2 : 1) * (p.bak[j].light ? 2 : 1) * (p.bak[j].pile ? 2 : 1)) assert.fail('무는 것이 안 맞음 ' + i); });
      if (p.bak.some(b => b.light)) cnt.light++; if (p.bak.some(b => b.pile)) cnt.pile++; if (S.goes[S.winner] >= 3) cnt.go3++;
      ['chen', 'meth', 'top'].forEach(k => { if (sc.items.some(it => it.kind === k)) cnt[k]++; });
      if (p.bak[S.winner].light || p.bak[S.winner].pile) assert.fail('이긴 사람이 박을 씀 ' + i);
    }
    ok(cnt.light > 20 && cnt.pile > 20 && cnt.chen > 5 && cnt.meth > 20 && cnt.top > 5, '가상 대국: 박과 본초 족보가 실제로 남 ' + JSON.stringify(cnt));
    console.log('  박 · 본초 족보(500판): 光박 ' + cnt.light + ' · 피박 ' + cnt.pile + ' · 고 세 번 넘게 ' + cnt.go3 + ' · 六陳 ' + cnt.chen + ' · 같은 제법 ' + cnt.meth + ' · 같은 대분류 ' + cnt.top);
  }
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
