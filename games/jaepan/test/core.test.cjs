/* 원님 재판 — 규칙 검사.  node test/core.test.cjs [씨앗 수]      가상 원님 표: node test/core.test.cjs sim [날 수] */
'use strict';
const fs = require('fs'), path = require('path');
const here = p => path.join(__dirname, '..', p);
globalThis.window = globalThis;
eval(fs.readFileSync(here('src/core.js'), 'utf8'));
const JP = globalThis.JP, DATA = JSON.parse(fs.readFileSync(here('data.json'), 'utf8')), D = JP.load(DATA), R = JP.RULE;
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length <= 30) console.log('  ✗ ' + msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} · 나온 것 ${JSON.stringify(a)} · 바란 것 ${JSON.stringify(b)}`);

if (process.argv[2] === 'sim') { sim(+process.argv[3] || 300); process.exit(0); }
const SEEDS = +process.argv[2] || 60;

// ---------- 자료 ----------
eq(D.days.map(d => d.yard.length), [6, 7, 12, 10, 16, 8, 12, 13], '날마다 피고 수');
eq(D.days.map(d => d.kind), ['yuk', 'jeong', 'tri', 'tri', 'tri', 'tri', 'tri', 'jo'], '날의 갈래');
eq(D.days.reduce((a, d) => a + d.yard.reduce((b, y) => b + y.st.length, 0), 0), 290, '증언 수');
D.days.forEach(d => {
  const texts = y => y.st.map(s => s.t);
  ok(new Set(d.yard.map(y => y.s)).size === d.yard.length, `${d.han} 피고 이름이 겹치지 않는다`);
  d.yard.forEach(y => {
    ok(y.ko.length > 0 && y.st.length > 0 && y.riv.length > 0, `${d.han} ${y.s} 읽기 · 증언 · 떠넘길 상대가 있다`);
    ok(new Set(texts(y)).size === y.st.length, `${d.han} ${y.s} 증언이 겹치지 않는다`);
    y.st.forEach(s => { ok(!!D.lab[s.r], `${d.han} ${y.s} ${s.t} 갈래 이름`); ok(/[가-힣]/.test(s.t) || s.ko.length > 0, `${d.han} ${y.s} ${s.t} 한자 증언에 읽기가 있다`); });
    ok(y.riv.indexOf(y.i) < 0 && y.riv.every(j => !!d.yard[j]), `${d.han} ${y.s} 상대가 마당 안의 다른 피고다`);
    ok(y.pair.every(j => y.riv.indexOf(j) >= 0 && d.yard[j].pair.indexOf(y.i) >= 0), `${d.han} ${y.s} 덱의 감별 상대는 서로를 가리킨다`);
    y.lead.forEach(L => {
      ok(L.c.length >= 1 && L.c.length <= 2 && L.c.every(c => !!y.st[c]), `${d.han} ${y.s} 고변은 한두 마디`);
      const t0 = y.st[L.c[0]].t;
      eq(d.yard.filter(z => texts(z).indexOf(t0) >= 0).map(z => z.s), [y.s], `${d.han} ${y.s} 첫 마디 ${t0} 는 한 피고만 가리킨다`);
    });
    y.riv.forEach(j => { const a = texts(y), b = texts(d.yard[j]); ok(a.some(t => b.indexOf(t) < 0) && b.some(t => a.indexOf(t) < 0), `${d.han} ${y.s} ↔ ${d.yard[j].s} 가를 증언이 양쪽에 있다`); });
  });
});
// 병기의 날: 단서 둘 + 핵심어, 덱의 감별 31쌍
const tri = D.days.filter(d => d.kind === 'tri');
ok(tri.every(d => d.yard.every(y => y.st.length === 3 && y.st[0].r === 'c1' && y.st[1].r === 'c2' && y.st[2].r === 'key' && y.lead.length === 1)), '병기마다 첫 단서 · 둘째 단서 · 핵심어');
eq(tri.reduce((a, d) => a + d.yard.reduce((b, y) => b + y.pair.length, 0), 0) / 2, 31, '덱의 감별 쌍');
eq(tri.map(d => d.yard.filter(y => !y.pair.length).map(y => y.s)), [['虛實錯雜', '邪正相持'], ['陰陽互損', '陰陽轉化'], [], [], []], '감별 연결이 없는 병기는 넷');
// 조문의 날: 조문 스물 · 火 다섯 · 熱 넷
const jo = D.days[7];
eq(jo.yard.map(y => y.lead.length), [1, 1, 1, 1, 1, 1, 1, 5, 4, 1, 1, 1, 1], '귀속마다 조문 수');
ok(jo.yard.every(y => y.lead.every(L => y.st[L.c[0]].r === 'jo' && (y.st[L.c[1]].r === 'dwi' || y.st[L.c[1]].r === 'pul'))), '조문의 고변 = 조문 + 뒷구절(없으면 풀이)');
eq(jo.yard.reduce((a, y) => a + y.st.filter(s => s.r === 'dwi').length, 0), 7, '뒷구절 일곱');
// 六淫: 발현 열여덟이 모두 다르다. 七情: 驚 · 憂 는 고변이 한 마디
eq(new Set(D.days[0].yard.reduce((a, y) => a.concat(y.st.filter(s => s.r === 'bal').map(s => s.t)), [])).size, 18, '六淫의 발현 열여덟');
ok(D.days[0].yard.every(y => y.st.filter(s => s.r === 'bal').every(s => y.st.some(q => q.r === 'seong' && q.t === s.of))), '발현마다 그것을 낳은 성질이 적혀 있다');
eq(D.days[1].yard.map(y => y.lead.map(L => L.c.length).join('')), ['222', '222', '222', '2', '222', '1', '1'], '七情의 고변');

// ---------- 하루 짜기 ----------
const mix = {}; let cases = 0, old1 = 0, old2 = 0;
for (let di = 0; di < D.days.length; di++) for (let seed = 1; seed <= SEEDS; seed++) {
  const day = D.days[di], S = JP.day(di, seed, null, {}), T = JP.day(di, seed, null, {});
  eq(S.cases.map(c => [c.x, c.li, c.rival, c.flip, c.dseed]), T.cases.map(c => [c.x, c.li, c.rival, c.flip, c.dseed]), `날 ${di} 씨앗 ${seed} 같은 씨앗이면 같은 하루`);
  eq([S.n, S.phase, S.pos, S.coins, S.anger, S.pace], [R.cases, 'idle', -1, 0, 0, 'mid'], `날 ${di} 씨앗 ${seed} 처음 상태`);
  ok(S.cases.every((c, i) => !i || c.x !== S.cases[i - 1].x), `날 ${di} 씨앗 ${seed} 같은 피고가 잇달아 나오지 않는다`);
  ok(new Set(S.cases.map(c => c.key)).size === Math.min(S.n, new Set(day.yard.reduce((a, y) => a.concat(y.lead.map(L => L.k)), [])).size), `날 ${di} 씨앗 ${seed} 같은 사건이 되풀이되지 않는다(사건 수가 모자랄 때만 빼고)`);
  if (day.kind !== 'jo') ok(new Set(S.cases.map(c => c.x)).size === Math.min(S.n, day.yard.filter(y => y.lead.length).length), `날 ${di} 씨앗 ${seed} 피고가 고루 나온다`);
  S.cases.forEach(c => {
    cases++;
    const y = day.yard[c.x], z = day.yard[c.rival], tx = y.st.map(s => s.t), tz = z.st.map(s => s.t), m = `날 ${di} 씨앗 ${seed} ${c.no}호`;
    ok(c.rival !== c.x && y.riv.indexOf(c.rival) >= 0 && c.deck === (y.pair.indexOf(c.rival) >= 0), `${m} 상대는 떠넘길 수 있는 피고다`);
    eq(c.clues.map(s => s.t), y.lead[c.li].c.map(i => y.st[i].t), `${m} 고변은 그 피고의 것`);
    ok(c.duel.length === 0, `${m} 대질 증언은 지목한 뒤에 정한다`);
    // 첫 마디만 듣고 지목했을 때 · 다 듣고 지목했을 때
    Array.from(new Set([1, c.clues.length])).forEach(shown => {
      const d = JP.makeDuel(day, c, shown), w = `${m} 들은 마디 ${shown}`;
      eq(d.map(s => s.t + s.own), JP.makeDuel(day, c, shown).map(s => s.t + s.own), `${w} 같은 사건이면 같은 대질`);
      ok(d.length >= 2 && d.length <= R.duel, `${w} 대질 증언은 둘이나 셋`);
      ok(d.some(s => s.own === 'x') && d.some(s => s.own === 'y'), `${w} 대질 증언이 양쪽에서 하나씩은 나온다`);
      ok(d.every(s => s.own === 'x' ? tx.indexOf(s.t) >= 0 && tz.indexOf(s.t) < 0 : tz.indexOf(s.t) >= 0 && tx.indexOf(s.t) < 0), `${w} 대질 증언은 한쪽에만 있는 것`);
      ok(new Set(d.map(s => s.t)).size === d.length, `${w} 대질 증언이 겹치지 않는다`);
      const seen = c.clues.slice(0, shown).map(s => s.t), freshX = tx.filter(t => tz.indexOf(t) < 0 && seen.indexOf(t) < 0).length, usedOld = d.filter(s => s.own === 'x' && seen.indexOf(s.t) >= 0).length, usedNew = d.filter(s => s.own === 'x' && seen.indexOf(s.t) < 0).length;
      ok(!usedOld || usedNew === freshX, `${w} 이미 들은 증언은 안 들은 것이 떨어졌을 때만 다시 나온다`);
      if (shown === 1) { const k = d.filter(s => s.own === 'x').length + '/' + d.length; mix[k] = (mix[k] || 0) + 1; if (usedOld) old1++; }
      else if (usedOld) old2++;
    });
  });
}
console.log(`  사건 ${cases}건: 대질 증언 가운데 지목한 피고의 것 ${JSON.stringify(mix)} · 들은 마디가 대질에 다시 나온 사건: 첫 마디에 지목 ${old1} · 다 듣고 지목 ${old2}`);
ok((mix['1/3'] || 0) > cases * .25 && (mix['2/3'] || 0) > cases * .25, '대질 증언의 임자가 한쪽으로 쏠리지 않는다');

// ---------- 한 사건 ----------
const fresh = (di, seed, o) => { const S = JP.day(di === undefined ? 2 : di, seed || 7, null, o || {}); JP.begin(S); return S; };
{
  let S = JP.day(2, 7, null, {});
  eq([JP.accuse(S, 0), JP.sort(S, 'x'), JP.more(S), JP.book(S), JP.ack(S), JP.next(S), JP.beat(S)], [null, null, null, false, false, null, null], '사건을 부르기 전에는 아무것도 안 된다');
  const c = JP.begin(S);
  eq([S.phase, S.pos, c.no, c.shown, JP.canMore(S)], ['hear', 0, 1, 1, true], '사건을 부르면 첫 마디만 들린다');
  eq(JP.begin(S), null, '사건 도중에는 다음 사건을 못 부른다');
  eq([JP.sort(S, 'x'), JP.beat(S), JP.ack(S), JP.next(S)], [null, null, false, null], '지목 전에는 대질 · 넘기기가 안 된다');
  eq(JP.accuse(S, 99), null, '마당에 없는 피고는 지목 못 한다');
  eq(S.phase, 'hear', '그래도 사건은 그대로');
  // 첫 마디에 맞게 지목
  let r = JP.accuse(S, c.x);
  eq([r.ok, r.early, r.earn, r.duel, S.phase, S.coins, S.anger, c.left], [true, true, R.base + R.early, true, 'duel', R.base + R.early, 0, R.beats.mid], '첫 마디에 지목 = 값 + 한마디 덤 · 대질로');
  eq([JP.accuse(S, c.x), JP.more(S), JP.book(S)], [null, null, false], '대질 중에는 지목 · 더 듣기 · 족보가 안 된다');
  eq(c.duel.map(s => s.t + s.own), JP.makeDuel(JP.D.days[2], c, 1).map(s => s.t + s.own), '대질 증언은 들은 마디 수(여기서는 하나)로 정해진다');
  ok(c.duel.every(s => s.t !== c.clues[0].t || c.duel.filter(q => q.own === 'x').length > 1), '첫 마디만 들었으면 그 마디는 다른 증언이 떨어졌을 때만 대질에 나온다');
  // 대질을 끝까지 이긴다
  let coins = S.coins;
  c.duel.forEach((st, i) => {
    r = JP.sort(S, st.own); coins += R.hit + (i === c.duel.length - 1 ? R.win : 0);
    eq([r.ok, r.done, S.coins, c.hits], [true, i === c.duel.length - 1, coins, i + 1], `증언 ${i + 1}을 바르게 가른다`);
  });
  eq([S.phase, c.won, S.streak, r.bonus, r.streak], ['done', true, 1, 0, 1], '대질을 이기면 연승 1(첫 사건은 덤 없음)');
  eq(JP.next(S), 'idle', '다음 사건으로');
  // 두 마디를 다 듣고 지목: 한마디 덤이 없다
  const c2 = JP.begin(S);
  eq(JP.more(S).t, c2.clues[1].t, '더 들으면 둘째 마디');
  eq([JP.more(S), JP.canMore(S)], [null, false], '셋째 마디는 없다');
  r = JP.accuse(S, c2.x);
  eq([r.ok, r.early, r.earn], [true, false, R.base], '두 마디를 듣고 지목 = 값만');
  // 대질에서 헛짚는다
  const st = c2.duel[0]; coins = S.coins;
  r = JP.sort(S, st.own === 'x' ? 'y' : 'x');
  eq([r.ok, r.own, r.timeout, S.phase, S.coins, S.streak, S.anger, c2.won, c2.miss.at], [false, st.own, false, 'review', coins, 0, 0, false, 0], '대질에서 헛짚으면 연승이 끊기고 되짚기로(오판은 아니다)');
  eq([JP.sort(S, st.own), JP.next(S)], [null, null], '되짚는 동안에는 더 못 가른다');
  eq([JP.ack(S), S.phase, JP.next(S)], [true, 'done', 'idle'], '알겠다 → 다음 사건');
  // 오판
  const c3 = JP.begin(S), wrong = (c3.x + 1) % D.days[2].yard.length; coins = S.coins;
  r = JP.accuse(S, wrong);
  eq([r.ok, r.x, r.picked, r.anger, S.phase, S.coins, S.anger, S.streak, c3.ok], [false, c3.x, wrong, 1, 'review', coins, 1, 0, false], '틀리게 지목 = 오판 하나 · 값 없음');
  eq([JP.ack(S), JP.next(S)], [true, 'idle'], '오판 뒤에도 다음 사건');
}
// 연승 덤: 둘째부터 +1 +2 +3, 그 뒤로는 3
{
  const S = JP.day(4, 3, null, {}), got = [];
  while (JP.begin(S)) { const c = S.cur; JP.accuse(S, c.x); let r; c.duel.forEach(st => { r = JP.sort(S, st.own); }); got.push(r.bonus); JP.next(S); }
  eq(got, [0, 1, 2, 3, 3, 3, 3, 3], '연승 덤');
  const res = JP.result(S), per = S.cases.reduce((a, c) => a + R.base + (c.clues.length > 1 ? R.early : 0) + c.duel.length * R.hit + R.win, 0);
  eq([res.tried, res.right, res.won, res.wrong, res.clean, res.profit, res.bonus, res.top, res.closed, res.pass, S.phase], [8, 8, 8, 0, 8, per + 18, 18, 8, false, true, 'end'], '다 맞힌 하루');
  eq(res.fees + res.duels + res.bonus, res.profit, '장부의 세 줄을 더하면 녹봉');
}
// 족보를 본 사건: 한마디 덤이 없고 연승에 안 들어가지만 끊지도 않는다
{
  const S = JP.day(3, 5, null, {});
  const run = (book, early) => { const c = JP.begin(S); if (book) JP.book(S); if (!early) JP.more(S); const a = JP.accuse(S, c.x); let r; c.duel.forEach(st => { r = JP.sort(S, st.own); }); JP.next(S); return [a.early, r.bonus, S.streak]; };
  eq(run(false, true), [true, 0, 1], '첫 사건');
  eq(run(true, true), [false, 0, 1], '족보를 본 사건: 한마디 덤 없음 · 연승 그대로');
  eq(run(false, true), [true, 1, 2], '다음 사건은 연승이 이어진다');
  eq(S.cases[1].helped, true, '족보를 봤다는 표시');
  const res = JP.result(S); eq([res.helped, res.clean, res.early], [1, 2, 2], '결과에 족보 본 사건 수');
}
// 파직: 오판 셋
{
  const S = JP.day(2, 9, null, {}); let k = 0;
  while (JP.begin(S)) { const c = S.cur; JP.accuse(S, (c.x + 1) % 12); JP.ack(S); k++; if (JP.next(S) === 'end') break; }
  const res = JP.result(S);
  eq([k, S.phase, res.closed, res.pass, res.wrong, res.left, res.profit, JP.begin(S)], [R.anger, 'end', true, false, 3, R.cases - 3, 0, null], '오판 셋이면 파직');
}
// 오판은 이어 오던 연승을 끊는다. 파직된 날은 녹봉이 얼마든 뗀 것으로 치지 않는다
{
  const S = JP.day(4, 6, null, {}), n = D.days[4].yard.length;
  const win = () => { const c = JP.begin(S); JP.accuse(S, c.x); c.duel.forEach(st => JP.sort(S, st.own)); JP.next(S); };
  win(); win(); eq(S.streak, 2, '두 사건을 이겨 연승 2');
  let c = JP.begin(S); JP.accuse(S, (c.x + 1) % n);
  eq([S.streak, S.top, S.anger], [0, 2, 1], '오판하면 연승이 끊긴다(가장 긴 연승은 남는다)');
  JP.ack(S); JP.next(S); win(); eq(S.streak, 1, '다시 1부터');
  for (let k = 0; k < 2; k++) { c = JP.begin(S); JP.accuse(S, (c.x + 1) % n); JP.ack(S); JP.next(S); }
  S.coins = R.pass + 20;
  const res = JP.result(S); eq([S.phase, res.closed, res.pass], ['end', true, false], '파직된 날은 녹봉이 넘쳐도 못 뗀 것');
}
// 북: 대질 증언 하나에 정해진 박. 박이 다하면 못 가른 것
for (const pace of ['mid', 'fast', 'slow']) {
  const S = fresh(4, 11, { pace }), c = S.cur, B = R.beats[pace];
  eq(JP.beat(S), null, `[${pace}] 지목 전에는 북을 세지 않는다`);
  JP.accuse(S, c.x);
  if (!B) { eq([JP.beat(S), JP.beat(S), S.phase], [null, null, 'duel'], '[slow] 박을 세지 않는다'); continue; }
  for (let i = 1; i < B; i++) eq(JP.beat(S), { left: B - i }, `[${pace}] 박 ${i}`);
  eq(S.phase, 'duel', `[${pace}] 마지막 박 전까지는 기다린다`);
  JP.sort(S, c.duel[0].own);
  eq(c.left, B, `[${pace}] 다음 증언은 박을 처음부터 센다`);
  for (let i = 1; i < B; i++) JP.beat(S);
  const r = JP.beat(S);
  eq([r.left, r.ok, r.timeout, r.own, S.phase, S.streak, c.won, c.miss.side], [0, false, true, c.duel[1].own, 'review', 0, false, null], `[${pace}] 박이 다하면 못 가른 것으로 친다`);
  eq(JP.beat(S), null, `[${pace}] 되짚는 동안에는 북을 세지 않는다`);
}
// 통계: 깨끗이 끝낸 사건만 맞힌 것으로
{
  const S = JP.day(5, 4, null, {}), st = {};
  [0, 1, 2, 3].forEach(k => { const c = JP.begin(S); if (k === 3) JP.book(S); const r = JP.accuse(S, k === 1 ? (c.x + 1) % 8 : c.x); if (r.ok) c.duel.forEach((s, i) => { if (S.phase === 'duel') JP.sort(S, k === 2 && i === 0 ? (s.own === 'x' ? 'y' : 'x') : s.own); }); JP.ack(S); JP.next(S); });
  JP.note(st, S);
  eq(S.cases.slice(0, 4).map(c => st.f[c.key]), [[1, 1], [1, 0], [1, 0], [1, 0]], '통계: 깨끗이 맞힘 · 오판 · 대질 짐 · 족보 봄');
  ok(JP.weight(st.f, S.cases[1].key) > JP.weight(st.f, S.cases[0].key) && JP.weight(st.f, 'x') === 2, '틀렸던 사건이 더 무겁다 · 못 본 사건은 2');
  let seenWeak = 0, seenGood = 0;
  for (let seed = 1; seed <= 300; seed++) { const T = JP.day(5, seed, st.f, { n: 3 }); T.cases.forEach(c => { if (c.key === S.cases[1].key) seenWeak++; if (c.key === S.cases[0].key) seenGood++; }); }
  ok(seenWeak > seenGood * 1.4, `틀렸던 사건이 더 자주 나온다 (${seenWeak} : ${seenGood})`);
}
// 가상 원님: 다 알면 다 맞히고, 모르면 파직
{
  const all = JP.bot(JP.day(4, 1, null, {}), { p: 1, early: true }, JP.rng(1)), none = JP.bot(JP.day(4, 1, null, {}), { p: 0 }, JP.rng(1));
  eq([all.right, all.won, all.wrong, all.pass], [8, 8, 0, true], '다 아는 원님');
  ok(none.closed && !none.pass, '아무것도 모르는 원님은 파직');
}

console.log(bad.length ? `core 실패 ${bad.length}개 / 확인 ${n}개` : `core ok · 확인 ${n}개`);
process.exit(bad.length ? 1 : 0);

function sim(days) {
  const bots = [
    ['다 앎 · 첫 마디에 지목', { p: 1, early: true }], ['다 앎 · 두 마디 듣고 지목', { p: 1 }],
    ['90% 앎 · 첫 마디', { p: .9, early: true }], ['80% 앎 · 첫 마디', { p: .8, early: true }], ['80% 앎 · 두 마디', { p: .8 }], ['80% 앎 · 모르면 족보', { p: .8, early: true, book: true }],
    ['60% 앎 · 첫 마디', { p: .6, early: true }], ['60% 앎 · 모르면 족보', { p: .6, early: true, book: true }], ['40% 앎 · 모르면 족보', { p: .4, early: true, book: true }], ['40% 앎', { p: .4, early: true }],
    ['모름 · 늘 족보', { p: 0, book: true }], ['모름 · 찍음', { p: 0 }], ['다 앎 · 박을 열에 하나 놓침', { p: 1, early: true, slow: .1 }],
  ];
  console.log(`== 날마다 ${days}일 · 녹봉 평균 / 통과 % / 파직 % ==   (${D.days.map(d => d.han).join(' | ')})`);
  for (const [name, o] of bots) {
    const row = [];
    for (let di = 0; di < D.days.length; di++) {
      let sum = 0, pass = 0, closed = 0;
      for (let k = 0; k < days; k++) { const r = JP.bot(JP.day(di, 1000 + k, null, {}), Object.assign({ salt: k * 7 + di }, o), JP.rng(77 + k)); sum += r.profit; pass += r.pass ? 1 : 0; closed += r.closed ? 1 : 0; }
      row.push(`${String(Math.round(sum / days)).padStart(3)} ${String(Math.round(pass / days * 100)).padStart(3)}% ${String(Math.round(closed / days * 100)).padStart(3)}%`);
    }
    console.log(name.padEnd(18, ' ') + row.join(' | '));
  }
}
