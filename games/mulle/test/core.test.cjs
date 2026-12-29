// 천기 물레 — 규칙 검사 + 가상 플레이어.  node test/core.test.cjs [판 수]
const path = require('path');
require(path.resolve(__dirname, '../src/core.js'));
const D = require(path.resolve(__dirname, '../data.json'));
const ML = globalThis.ML, U = ML.RULE;
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); if (fails.length <= 20) console.log('  ✗ ' + m); } };
const N = +process.argv[2] || 300;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const yi = id => D.years.findIndex(v => v.id === id);
const right = q => { const at = {}; q.wheels.forEach(w => { at[w.slot] = w.want; }); return at; };        // 맞는 칸
const said = q => { const s = {}; q.calls.forEach(c => { s[c.id] = c.want; }); return s; };                  // 맞는 외침

// 1. 자료: 60갑자 표가 제 규칙과 맞는가(천기패에서 뽑은 글자 줄만으로 다시 셈)
ok(D.years.length === 60 && D.stems.length === 10 && D.branches.length === 12 && D.els.length === 5 && D.qi.length === 6, '자료 크기');
const cnt = { '天符': 0, '歲會': 0, '太乙天符': 0, '同天符': 0, '同歲會': 0 }, groups = {};
D.years.forEach((y, i) => {
  const S = D.stems[y.s], B = D.branches[y.b];
  ok(y.s === i % 10 && y.b === i % 12 && y.id === S.h + B.h, `${y.id} 干支 차례`);
  ok(y.d === S.d && y.yang === S.yang && y.u === B.u && y.v === (y.u + 3) % 6, `${y.id} 大運 · 司天 · 在泉`);
  ok(!!y.tf === (y.d === D.qi[y.u].el), `${y.id} 天符`);
  ok(!!y.sh === (!!B.reg && B.el === y.d), `${y.id} 歲會`);
  ok(y.co === (y.d === D.qi[y.v].el ? (y.yang ? '同天符' : '同歲會') : ''), `${y.id} 同天符 · 同歲會`);
  ok(!(y.tf && y.co), `${y.id} 天符와 同…은 함께 서지 않음`);
  ML.verdict(y).forEach(v => { cnt[v]++; });
  ok(same(ML.truth(y), [y.tf && 'tf', y.sh && 'sh', y.co === '同天符' && 'dc', y.co === '同歲會' && 'ds'].filter(Boolean)), `${y.id} truth`);
  ok(ML.isSpecial(y) === (ML.verdict(y).length > 0) && ML.isSpecial(y) === (ML.group(y) !== 'none'), `${y.id} isSpecial · group`);
  ok(ML.trap(D, y) === (B.el === y.d && !B.reg), `${y.id} 正位가 아니라 歲會가 안 되는 해`);
  groups[ML.group(y)] = (groups[ML.group(y)] || 0) + 1;
});
ok(same(cnt, D.counts), '해 수가 천기패와 같음 ' + JSON.stringify(cnt));
ok(groups.tai === cnt['太乙天符'] && groups.tf === cnt['天符'] - cnt['太乙天符'] && groups.sh === cnt['歲會'] - cnt['太乙天符'] && Object.values(groups).reduce((a, b) => a + b) === 60, '갈래로 나눈 해 수 ' + JSON.stringify(groups));
D.rules.forEach(r => ok(cnt[r.h] === r.n, `판정표의 ${r.h} 해 수`));
ok(D.stems.every((s, i) => s.d === D.stems[(i + 5) % 10].d) && D.pairs.every(p => D.branches.find(b => b.h === p[0]).u === D.branches.find(b => b.h === p[1]).u), '甲己 · 子午처럼 짝은 같은 값');
ok(D.qi.map(q => q.el).join('') === '012134', '객기 차례의 五行: 木 火 土 火 金 水');
ok(D.ord.join('') === '初二三四五', '運 자리 이름');
// 地支의 오행과 正位: 寅卯 木 · 巳午 火 · 申酉 金 · 亥子 水 · 丑辰未戌 土. 正位가 아닌 것은 寅 申 巳 亥 넷
ok([0, 1, 2, 3, 4].map(e => D.branches.filter(b => b.el === e).map(b => b.h).sort().join('')).join(' ') === ['寅卯', '巳午', '丑辰未戌', '申酉', '亥子'].map(s => s.split('').sort().join('')).join(' '), '地支의 오행');
ok(D.branches.filter(b => !b.reg).map(b => b.h).join('') === '寅巳申亥', '正位가 아닌 地支 넷');

// 2. 물레의 각도 · 칸
for (const m of [5, 6]) {
  const s = 360 / m; let prev = ML.top(0, m), run = 0, seen = [];
  ok(prev === 0, `${m}칸: 0도에서 0번 칸`);
  for (let th = 0; th >= -1080; th -= 0.5) {
    const t = ML.top(th, m);
    if (t !== prev) { ok(t === (prev + 1) % m, `${m}칸: 다음 칸으로 넘어감 ${prev}→${t}`); seen.push(run); prev = t; run = 0; }
    run++;
    for (let i = 0; i < m; i++) {
      const a = ML.angleAt(th, i, m), b = ML.angleAhead(th, i, m);
      if (ML.top(a, m) !== i || Math.abs(a - th) > 180 + 1e-9) ok(false, `angleAt ${m} ${th} ${i}`);
      if (ML.top(b, m) !== i || b > ML.angleAt(th, ML.top(th, m), m) + 1e-9 || ML.angleAt(th, ML.top(th, m), m) - b >= 360) ok(false, `angleAhead ${m} ${th} ${i}`);
    }
  }
  ok(seen.slice(1).every(x => Math.abs(x - s * 2) <= 1), `${m}칸: 칸마다 같은 너비`);
  ok(ML.top(360, m) === 0 && ML.top(s, m) === m - 1 && ML.top(-s * m * 7 - s * 2, m) === 2, `${m}칸: 여러 바퀴`);
}
ok(ML.cells(D, 'un').map(c => c.h).join('') === '木火土金水' && ML.cells(D, 'ji').map(c => c.h).join('') === '木火土金水' && ML.cells(D, 'qi').map(c => c.h).join() === D.qi.map(q => q.h).join(), '물레의 칸');

// 3. 물음: 60해마다 세 물레의 답과 외침이 자료와 맞는가
D.years.forEach((y, i) => {
  const q = ML.MODES.same.make(D, { yi: i }), [A, C, B] = q.wheels, [tg, sm] = q.calls, S = D.stems[y.s], b = D.branches[y.b];
  ok(q.y === y && q.wheels.map(w => w.slot + w.kind).join() === 'Aun,Cji,Bqi' && A.want === y.d && C.want === b.el && B.want === y.u && A.from === S && C.from === b && B.from === b, `${y.id} 물레 셋의 답`);
  ok(tg.want === y.yang && tg.text === (y.yang ? '太過' : '不及') && tg.opts.find(o => o.v === y.yang).h === tg.text && !tg.many, `${y.id} 太過 · 不及`);
  ok(same(sm.want, ML.truth(y)) && sm.many && sm.opts.map(o => o.h).join() === '天符,歲會,同天符,同歲會' && sm.pts === (ML.isSpecial(y) ? 5 : 2) && sm.text === (ML.verdict(y).join(' · ') || '해당 없음'), `${y.id} 同化`);
  ok(same([A, C, B, tg, sm].map(x => x.key[0]), ['un/' + S.h, 'ji/' + b.h, 'qi/' + b.h, 'tg/' + S.h, 'sm/' + y.id]) && [A, C, B, tg, sm].every(x => x.key[1].includes(' → ')), `${y.id} 통계 열쇠`);
  // 세 물레의 빛깔만 견줘도 이름이 나온다: 왼쪽 = 오른쪽 위 天符 · 왼쪽 = 가운데(正位) 歲會 · 왼쪽 = 오른쪽 아래 同…
  const el = D.els.length && D.qi[B.want].el, low = D.qi[(B.want + 3) % 6].el;
  ok(same([A.want === el && 'tf', A.want === C.want && b.reg && 'sh', A.want === low && y.yang && 'dc', A.want === low && !y.yang && 'ds'].filter(Boolean), sm.want), `${y.id} 빛깔 견주기 = 이름`);
});

// 4. 한 판에 나올 해
const seenYears = {};
for (let seed = 1; seed <= N; seed++) {
  const R = ML.newRun(D, seed), ids = R.items.map(x => x.yi), ys = ids.map(i => D.years[i]);
  ok(ids.length === U.years && new Set(ids).size === U.years, `seed ${seed}: 열 해 · 겹치지 않음`);
  const g = {}; ys.forEach(y => { g[ML.group(y)] = (g[ML.group(y)] || 0) + 1; });
  ok(ys.some(y => y.tf && !y.sh) && ys.some(y => y.sh && !y.tf) && g.tai && ys.some(y => y.co === '同天符') && ys.some(y => y.co === '同歲會'), `seed ${seed}: 다섯 갈래가 다 나옴`);
  ok(g.none >= U.plain[0] && g.none <= U.plain[1], `seed ${seed}: 이름 없는 해 ${g.none}`);
  ys.forEach(y => { seenYears[y.id] = 1; });
  ok(same(ML.newRun(D, seed).items, R.items), `seed ${seed}: 같은 씨앗이면 같은 해`);
}
ok(Object.keys(seenYears).length === 60, `${N}판에 60갑자가 다 나옴 (${Object.keys(seenYears).length})`);
{ // 장부대로: 틀린 해는 자주, 맞힌 해는 드물게
  const freq = book => { const c = new Array(60).fill(0); for (let s = 1; s <= N * 3; s++) ML.newRun(D, s, { book, now: 1e6 }).items.forEach(x => { c[x.yi]++; }); return c; };
  const base = freq({}), a = yi('丙寅'), b = yi('壬寅'), bad = {}, good = {};
  [a, b].forEach(i => { bad['sm/' + D.years[i].id] = [0, 2, 0, 1e6]; good['sm/' + D.years[i].id] = [3, 0, 3, 1e6]; });
  const x = freq(bad), z = freq(good);
  [a, b].forEach(i => { ok(x[i] > base[i] * 1.4, `${D.years[i].id}을 틀리면 더 자주 (${base[i]} → ${x[i]})`); ok(z[i] < base[i] * .5, `${D.years[i].id}을 잇달아 맞히면 드물게 (${base[i]} → ${z[i]})`); });
  const all = {}; D.years.forEach(y => { all['sm/' + y.id] = [5, 0, 5, 1e6]; }); all['sm/戊午'] = [0, 1, 0, 1e6];
  ok(freq(all)[yi('戊午')] > N * 3 * .8, '다 아는 가운데 하나만 틀렸으면 그 해가 거의 늘 나옴');
  // 歲會 해를 자꾸 틀리면, 아직 안 나온 歲會 해의 무게도 오른다
  const w0 = ML.yearNeed(D, {}, 0), w1 = ML.yearNeed(D, { 'sm/丁卯': [0, 4, 0, 0] }, 0); ok(w1[yi('甲辰')] > w0[yi('甲辰')] && w1[yi('甲子')] === w0[yi('甲子')], '歲會를 자꾸 틀리면 처음 보는 歲會 해도 자주');
  const w2 = ML.yearNeed(D, { 'un/甲': [0, 1, 0, 0] }, 0); ok(w2[0] > w0[0] && w2[1] === w0[1], '甲의 大運을 틀리면 甲으로 시작하는 해가 자주');
}

// 5. 장부: 무게 · 색 · 통계에서 읽기
{
  const b = {};
  ML.note(b, 'k', 'o', 10); ok(same(b.k, [1, 0, 1, 10]) && ML.state(b.k) === 2, '한 번 맞힘');
  ML.note(b, 'k', 'o', 20); ok(ML.state(b.k) === 3, '잇달아 두 번'); ML.note(b, 'k', 'h', 30); ok(same(b.k, [2, 0, 2, 30]) && ML.state(b.k) === 3, '표를 보고 맞힌 것은 세지 않음');
  ML.note(b, 'k', 'x', 40); ok(same(b.k, [2, 1, 0, 40]) && ML.state(b.k) === 1, '틀리면 처음부터'); ok(ML.state(undefined) === 0 && ML.state([0, 0, 0, 5]) === 0, '아직');
  const w = r => ML.need(r, 1000); ok(w(undefined) === 2 && w([1, 1, 0, 1000]) === 5 && Math.abs(w([1, 0, 1, 1000]) - .5) < 1e-9 && Math.abs(w([3, 0, 3, 1000]) - 1 / 6) < 1e-9, '무게: 아직 2 · 틀림 5 · 맞힘은 드물게');
  const day = 1440, r = [2, 0, 2, 0]; ok(ML.need(r, 0) < ML.need(r, day) && ML.need(r, day) < ML.need(r, day * 9) && ML.need(r, day * 400) > .99 && ML.need(r, day * 400) <= 1, '날이 지나면 보통 무게로 돌아옴');
  const ev = (at, q, o) => Object.assign({ kind: 'quiz', at, question: q, direct: [], help: [], errors: [], exposed: [] }, o);
  const rows = [
    { side: 'mulle', events: [ev(60000, '甲子年 물레', { direct: ['un/甲', 'qi/子'] }), ev(61000, '甲子年 외침', { direct: ['tg/甲', 'sm/甲子'] }), { kind: 'hint', at: 62000, source: '표' }, ev(120000, '乙丑年 물레', { direct: ['un/乙'], errors: ['qi/丑'], wrong: true }), ev(121000, '乙丑年 외침', { help: ['tg/乙'], hint: true })] },
    { side: 'pae', events: [ev(60000, '甲子年 물레', { direct: ['un/甲'] })] }, { side: 'mulle' }, null];
  const c = {}, k = ML.absorb(c, rows, 0); ok(k === 7 && same(c['un/甲'], [1, 0, 1, 1]) && same(c['qi/丑'], [0, 1, 0, 2]) && same(c['tg/乙'], [0, 0, 0, 2]), '통계의 답이 장부로 옮겨짐 ' + k);
  ok(ML.state(c['yr/甲子']) === 2 && ML.state(c['yr/乙丑']) === 1 && !c['un/丙'], '통째로 맞힌 해에 색'); ok(ML.absorb({}, rows, 60500) === 5 && ML.absorb({}, rows, 200000) === 0, '이미 적은 때보다 뒤의 것만'); ok(ML.absorb({}, null, 0) === 0, '기록이 없어도 됨');
}

// 6. 다 맞히는 판: 실 길이가 셈과 같은가
for (let seed = 1; seed <= N; seed++) {
  const R = ML.newRun(D, seed); let want = 0, combo = 0, clouds = 0, lastDwell = 9, lastLimit = 99;
  while (!R.over) {
    const Y = ML.newYear(R), y = Y.y;
    ok(Y.dwell < lastDwell && Y.limit < lastLimit && Y.dwell <= U.dwell[0] + 1e-9 && Y.dwell >= U.dwell[1] - 1e-9 && Y.limit <= U.limit[0] + 1e-9 && Y.limit >= U.limit[1] - 1e-9, `seed ${seed}: 해마다 빨라짐`);
    lastDwell = Y.dwell; lastLimit = Y.limit;
    if (Y.cloud) { clouds++; ok(Y.n >= U.cloudFrom, `seed ${seed}: 구름은 다섯째 해부터`); }
    ok(Y.free === (Y.n === 0), '첫 해만 표가 거저');
    const w = ML.judgeWheels(R, right(Y.q), 1);
    ok(w.all && w.ok.A && w.ok.C && w.ok.B && w.speed === U.speed && w.pts === 7 + U.speed && Y.phase === 'call', '세 물레 다 맞음');
    const c = ML.judgeCall(R, said(Y.q)), p = 1 + (ML.isSpecial(y) ? 5 : 2);
    ok(c.all && c.ok.tg && c.ok.sm && c.pts === p, '외침 맞음');
    const e = ML.endYear(R), base = 7 + U.speed + p, mult = U.combo[Math.min(combo, U.combo.length - 1)];
    ok(e.perfect && e.mult === mult && e.gain === Math.round(base * mult), `seed ${seed}: 실 +${e.gain} (곱 ${mult})`);
    want += Math.round(base * mult); combo++;
  }
  ok(R.won && R.lives === U.lives && R.thread === want && R.log.length === U.years && R.best === U.years, `seed ${seed}: 다 맞힌 판 ${R.thread}`);
  ok(clouds <= U.cloudMax, `seed ${seed}: 구름 낀 해는 ${U.cloudMax}번까지`);
}

// 7. 틀림 · 표 보기 · 끝
{
  let R = ML.newRun(D, 5), Y = ML.newYear(R), y = Y.y, q = Y.q;
  ok(ML.peek(R).free === true && Y.peek === false, '첫 해 표 보기는 거저');
  let w = ML.judgeWheels(R, Object.assign(right(q), { A: (y.d + 1) % 5 }), 1);
  ok(!w.ok.A && w.ok.C && w.ok.B && !w.all && w.pts === 5 && w.speed === 0 && R.lives === U.lives - 1 && Y.phase === 'call', '왼쪽 물레만 틀림: 가닥 하나 · 빠르기 덤 없음');
  const wrong = { tg: y.yang ? 0 : 1, sm: y.tf ? [] : ['tf'] };
  let c = ML.judgeCall(R, wrong);
  ok(!c.ok.tg && !c.ok.sm && !c.all && c.pts === 0 && same(c.said, wrong), '외침 둘 다 틀림');
  let e = ML.endYear(R);
  ok(!e.perfect && e.mult === 1 && e.gain === 5 && R.combo === 0 && !R.over, '틀린 해: 곱 없음');
  let threw = 0; try { ML.endYear(R); } catch (x) { threw++; } try { ML.judgeWheels(R, {}, 1); } catch (x) { threw++; } try { ML.judgeCall(R, {}); } catch (x) { threw++; }
  ok(threw === 3, '닫은 해에 다시 채점하지 못함');
  // 둘째 해: 표를 보면 다 맞혀도 덤 · 곱 · 이음이 없다
  Y = ML.newYear(R); y = Y.y; R.combo = 3;
  ok(ML.peek(R).free === false && Y.peek === true, '둘째 해부터 표 보기는 표시됨');
  w = ML.judgeWheels(R, right(Y.q), 1); c = ML.judgeCall(R, said(Y.q)); e = ML.endYear(R);
  ok(w.speed === 0 && !e.perfect && e.mult === 1 && R.combo === 0 && e.gain === 7 + 1 + (ML.isSpecial(y) ? 5 : 2), '표를 본 해');
  // 외침만 틀려도 가닥은 그대로 · 이음은 끊김
  Y = ML.newYear(R); y = Y.y; R.combo = 2;
  ML.judgeWheels(R, right(Y.q), 0.5); c = ML.judgeCall(R, Object.assign(said(Y.q), { tg: y.yang ? 0 : 1 })); e = ML.endYear(R);
  ok(c.ok.sm && !c.ok.tg && !e.perfect && e.mult === 1 && R.combo === 0 && R.lives === U.lives - 1, '太過 · 不及만 틀림');
  const one = (id, s) => { const R = ML.newRun(D, 9); R.items[0] = { yi: yi(id) }; const Y = ML.newYear(R); ML.judgeWheels(R, right(Y.q), 1); return ML.judgeCall(R, s); };
  c = one('戊午', { tg: 1, sm: ['tf'] }); ok(c.ok.tg && !c.ok.sm && c.pts === 1, '太乙天符 해에 天符만 외치면 틀림');
  c = one('戊午', { tg: 1, sm: ['sh', 'tf'] }); ok(c.all && c.pts === 6 && same(c.said.sm, ['tf', 'sh']), '고른 차례는 상관없음');
  c = one('甲辰', { tg: 1, sm: ['sh', 'dc'] }); ok(c.all && c.pts === 6, '甲辰은 歲會 + 同天符');
  c = one('壬寅', { tg: 1, sm: ['sh', 'dc'] }); ok(!c.ok.sm, '壬寅은 歲支도 木이지만 正位가 아니라 歲會를 외치면 틀림');
  c = one('甲子', { tg: 1 }); ok(c.all && c.pts === 3, '甲子는 고르지 않고 외치면 맞음');
  c = one('甲子', {}); ok(!c.ok.tg && c.ok.sm, '太過 · 不及을 안 고르면 틀림');
  // 가닥이 다 끊어지면 외침 없이 끝
  R = ML.newRun(D, 11);
  for (let k = 0; k < U.lives; k++) {
    Y = ML.newYear(R); q = Y.q;
    w = ML.judgeWheels(R, { A: (q.wheels[0].want + 2) % 5, C: (q.wheels[1].want + 1) % 5, B: (q.wheels[2].want + 1) % 6 }, 1);
    ok(!w.ok.A && !w.ok.C && !w.ok.B && w.pts === 0 && R.lives === U.lives - 1 - k, `셋 다 틀려도 가닥은 하나만 (${R.lives})`);
    if (k < U.lives - 1) { ok(Y.phase === 'call', '아직 외칠 수 있음'); ML.judgeCall(R, said(q)); ML.endYear(R); ok(!R.over, '아직 안 끝남'); }
    else { ok(Y.phase === 'done', '가닥이 다 끊어지면 외침 없음'); ML.endYear(R); ok(R.over && !R.won && R.log.length === U.lives && R.log[k].call === null, '끝'); }
  }
  // 빠르기 덤은 남은 시간만큼
  [[1, 2], [0.76, 2], [0.74, 1], [0.26, 1], [0.24, 0], [0, 0], [-1, 0], [2, 2]].forEach(([f, sp]) => {
    R = ML.newRun(D, 3); Y = ML.newYear(R); ok(ML.judgeWheels(R, right(Y.q), f).speed === sp, `남은 시간 ${f} → 덤 ${sp}`);
  });
}

// 8. 풀이 줄: 자료의 글자로만 짜였고, 서는 이름이 빠짐없이 나오는가
D.years.forEach(y => {
  const L = ML.why(D, y), txt = L.map(l => l.text).join('\n'), B = D.branches[y.b];
  ok(L[0].t === 'run' && L[0].text.includes(D.els[y.d].h + '運') && L[0].text.includes(y.yang ? '陽干이라 太過' : '陰干이라 不及') && L[0].text.includes(D.stems[y.s].h), `${y.id} 풀이: 大運`);
  ok(L[1].t === 'land' && L[1].text === `歲支 ${B.h} → ${D.els[B.el].h} · ${B.reg ? '正位' : '正位가 아님'}`, `${y.id} 풀이: 歲支의 오행`);
  ok(L[2].t === 'sky' && L[2].text.includes('司天 ' + D.qi[y.u].h) && L[2].text.includes('在泉 ' + D.qi[y.v].h) && L[2].text.includes(B.h), `${y.id} 풀이: 司天 在泉`);
  ML.verdict(y).forEach(v => ok(txt.includes('→ ' + v), `${y.id} 풀이에 ${v}`));
  ['天符', '歲會', '太乙天符', '同天符', '同歲會'].forEach(v => { if (!ML.verdict(y).includes(v)) ok(!txt.includes('→ ' + v), `${y.id} 풀이에 ${v} 없음`); });
  ok(L.some(l => l.t === 'none') === !ML.isSpecial(y), `${y.id} 해당 없음 줄`);
  ok(L.some(l => l.t === 'trap') === ML.trap(D, y), `${y.id} 正位 함정 줄`);
});
ok(['은', '이', '을', '이지만'].map(a => ML.josa('갑', a) + ML.josa('무', a)).join(' ') === '은는 이가 을를 이지만지만', '조사');

// 9. 가상 플레이어
const sim = (know, slip, look) => { let win = 0, th = 0, yrs = 0; for (let s = 1; s <= N; s++) { const R = ML.botRun(D, 1000 + s, know, slip, look); if (R.won) win++; th += R.thread; yrs += R.log.length; ok(R.over && R.log.length <= U.years && R.lives >= 0, 'bot 판이 끝남'); } return { win: Math.round(win / N * 100), thread: Math.round(th / N), years: (yrs / N).toFixed(1) }; };
console.log('가상 플레이어 (아는 몫 → 열 해를 다 간 판 % · 평균 실 · 평균 해 수)   손이 어긋날 몫 10%');
const got = {};
for (const k of [1, 0.9, 0.8, 0.6, 0.4]) { const a = got[k] = sim(k, 0.1, false), b = sim(k, 0.1, true); console.log(`  아는 몫 ${k}: 표 안 봄 ${a.win}% · 실 ${a.thread}자 · ${a.years}해   |   모르면 표를 봄 ${b.win}% · 실 ${b.thread}자`); }
ok(sim(1, 0, false).win === 100, '다 알고 손이 안 어긋나면 늘 열 해를 감');
ok(got[1].win > got[.9].win && got[.9].win > got[.8].win && got[.8].win > got[.6].win && got[.4].win <= 2, '아는 만큼 더 버팀');

console.log(fails.length ? `core FAIL ${fails.length}/${n}` : `core ok · 확인 ${n}개`);
process.exit(fails.length ? 1 : 0);
