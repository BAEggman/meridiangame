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
console.log('core ok · 확인 ' + n + '개');
for (const k in stat) { const s = stat[k]; console.log(`${k.padEnd(30)} 이김 ${(s.win / N * 100).toFixed(0).padStart(3)}% · 짐 ${(s.lose / N * 100).toFixed(0).padStart(3)}% · 나가리 ${(s.draw / N * 100).toFixed(0).padStart(3)}% · 낸 패 ${(s.turns / N).toFixed(1)} · 고 ${(s.go / N).toFixed(2)} · 난 판 엽전 ${(s.pts / Math.max(1, s.win + s.lose)).toFixed(1)} · 독 든 판 ${(s.neg / N * 100).toFixed(0)}%`); }
