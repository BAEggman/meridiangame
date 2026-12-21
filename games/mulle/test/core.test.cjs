// 천기 물레 — 규칙 검사 + 가상 플레이어.  node test/core.test.cjs [판 수]
const path = require('path');
require(path.resolve(__dirname, '../src/core.js'));
const D = require(path.resolve(__dirname, '../data.json'));
const ML = globalThis.ML, U = ML.RULE;
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); if (fails.length <= 20) console.log('  ✗ ' + m); } };
const N = +process.argv[2] || 300;

// 1. 자료: 60갑자 표가 제 규칙과 맞는가(천기패에서 뽑은 글자 줄만으로 다시 셈)
ok(D.years.length === 60 && D.stems.length === 10 && D.branches.length === 12 && D.els.length === 5 && D.qi.length === 6, '자료 크기');
const cnt = { '天符': 0, '歲會': 0, '太乙天符': 0, '同天符': 0, '同歲會': 0 };
D.years.forEach((y, i) => {
  const S = D.stems[y.s], B = D.branches[y.b];
  ok(y.s === i % 10 && y.b === i % 12 && y.id === S.h + B.h, `${y.id} 干支 차례`);
  ok(y.d === S.d && y.yang === S.yang && y.u === B.u && y.v === (y.u + 3) % 6, `${y.id} 大運 · 司天 · 在泉`);
  ok(!!y.tf === (y.d === D.qi[y.u].el), `${y.id} 天符`);
  ok(!!y.sh === (!!B.reg && B.el === y.d), `${y.id} 歲會`);
  ok(y.co === (y.d === D.qi[y.v].el ? (y.yang ? '同天符' : '同歲會') : ''), `${y.id} 同天符 · 同歲會`);
  ok(!(y.tf && y.co), `${y.id} 天符와 同…은 함께 서지 않음`);
  ML.verdict(y).forEach(v => { cnt[v]++; });
  const T = ML.truth(y);
  ok(T.tg === y.yang && T.tf === !!y.tf && T.sh === !!y.sh && T.dc === (y.co === '同天符') && T.ds === (y.co === '同歲會'), `${y.id} truth`);
  ok(ML.isSpecial(y) === (ML.verdict(y).length > 0), `${y.id} isSpecial`);
});
ok(JSON.stringify(cnt) === JSON.stringify(D.counts), '해 수가 천기패와 같음 ' + JSON.stringify(cnt));
D.rules.forEach(r => ok(cnt[r.h] === r.n, `판정표의 ${r.h} 해 수`));
ok(D.stems.every((s, i) => s.d === D.stems[(i + 5) % 10].d) && D.pairs.every(p => D.branches.find(b => b.h === p[0]).u === D.branches.find(b => b.h === p[1]).u), '甲己 · 子午처럼 짝은 같은 값');
ok(D.qi.map(q => q.el).join('') === '012134', '객기 차례의 五行: 木 火 土 火 金 水');
ok(D.ord.join('') === '初二三四五', '運 자리 이름');

// 2. 물레의 각도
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
  ok(seen.slice(1).every(x => Math.abs(x - s * 2) <= 1), `${m}칸: 칸마다 같은 너비`); n += 1;
  ok(ML.top(360, m) === 0 && ML.top(s, m) === m - 1 && ML.top(-s * m * 7 - s * 2, m) === 2, `${m}칸: 여러 바퀴`);
}

// 3. 한 판에 나올 해
const kindOf = y => y.tf && y.sh ? 'tai' : y.tf ? 'tf' : y.sh ? 'sh' : y.co === '同天符' ? 'dc' : y.co === '同歲會' ? 'ds' : 'plain';
const seenYears = {};
for (let seed = 1; seed <= N; seed++) {
  const R = ML.newRun(D, seed), ys = R.years.map(i => D.years[i]);
  ok(R.years.length === U.years && new Set(R.years).size === U.years, `seed ${seed}: 열 해 · 겹치지 않음`);
  const sp = ys.filter(ML.isSpecial);
  ok(sp.length === U.special, `seed ${seed}: 同化가 있는 해 ${sp.length}`);
  ok(ys.some(y => y.tf && !y.sh) && ys.some(y => y.sh && !y.tf) && ys.some(y => y.tf && y.sh) && ys.some(y => y.co === '同天符') && ys.some(y => y.co === '同歲會'), `seed ${seed}: 다섯 갈래가 다 나옴`);
  ys.forEach(y => { seenYears[y.id] = 1; });
  ok(JSON.stringify(ML.newRun(D, seed).years) === JSON.stringify(R.years), `seed ${seed}: 같은 씨앗이면 같은 해`);
}
ok(Object.keys(seenYears).length === 60, `${N}판에 60갑자가 다 나옴 (${Object.keys(seenYears).length})`);

// 4. 다 맞히는 판: 실 길이가 셈과 같은가
for (let seed = 1; seed <= N; seed++) {
  const R = ML.newRun(D, seed); let want = 0, combo = 0, clouds = 0, lastDwell = 9, lastLimit = 99;
  while (!R.over) {
    const Y = ML.newYear(R), y = Y.y, T = ML.truth(y);
    ok(Y.dwell < lastDwell && Y.limit < lastLimit && Y.dwell <= U.dwell[0] + 1e-9 && Y.dwell >= U.dwell[1] - 1e-9 && Y.limit <= U.limit[0] + 1e-9 && Y.limit >= U.limit[1] - 1e-9, `seed ${seed}: 해마다 빨라짐`);
    lastDwell = Y.dwell; lastLimit = Y.limit;
    if (Y.cloud) { clouds++; ok(Y.n >= U.cloudFrom, `seed ${seed}: 구름은 다섯째 해부터`); }
    ok(Y.free === (Y.n === 0), '첫 해만 표가 거저');
    const w = ML.judgeWheels(R, y.d, y.u, 1);
    ok(w.okA && w.okB && w.speed === U.pts.speed && w.pts === U.pts.A + U.pts.B + U.pts.speed && Y.phase === 'call', '물레 둘 다 맞음');
    const c = ML.judgeCall(R, T);
    ok(c.okTg && c.okSame && c.pts === U.pts.tg + (ML.isSpecial(y) ? U.pts.special : U.pts.plain), '외침 맞음');
    const e = ML.endYear(R), base = U.pts.A + U.pts.B + U.pts.speed + U.pts.tg + (ML.isSpecial(y) ? U.pts.special : U.pts.plain), mult = U.combo[Math.min(combo, U.combo.length - 1)];
    ok(e.perfect && e.mult === mult && e.gain === Math.round(base * mult), `seed ${seed}: 실 +${e.gain} (곱 ${mult})`);
    want += Math.round(base * mult); combo++;
  }
  ok(R.won && R.lives === U.lives && R.thread === want && R.log.length === U.years && R.best === U.years, `seed ${seed}: 다 맞힌 판 ${R.thread}`);
  ok(clouds <= U.cloudMax, `seed ${seed}: 구름 낀 해는 ${U.cloudMax}번까지`);
}

// 5. 틀림 · 표 보기 · 끝
{
  let R = ML.newRun(D, 5), Y = ML.newYear(R), y = Y.y;
  ok(ML.peek(R).free === true && Y.peek === false, '첫 해 표 보기는 거저');
  let w = ML.judgeWheels(R, (y.d + 1) % 5, y.u, 1);
  ok(!w.okA && w.okB && w.pts === U.pts.B && w.speed === 0 && R.lives === U.lives - 1 && Y.phase === 'call', '五運 물레만 틀림: 가닥 하나 · 빠르기 덤 없음');
  let c = ML.judgeCall(R, { tg: y.yang ? 0 : 1, tf: !y.tf, sh: false, dc: false, ds: false });
  ok(!c.okTg && !c.okSame && c.pts === 0, '외침 둘 다 틀림');
  let e = ML.endYear(R);
  ok(!e.perfect && e.mult === 1 && e.gain === U.pts.B && R.combo === 0 && !R.over, '틀린 해: 곱 없음');
  let threw = 0; try { ML.endYear(R); } catch (x) { threw++; } try { ML.judgeWheels(R, 0, 0, 1); } catch (x) { threw++; } try { ML.judgeCall(R, {}); } catch (x) { threw++; }
  ok(threw === 3, '닫은 해에 다시 채점하지 못함');
  // 둘째 해: 표를 보면 다 맞혀도 덤 · 곱 · 이음이 없다
  Y = ML.newYear(R); y = Y.y; R.combo = 3;
  ok(ML.peek(R).free === false && Y.peek === true, '둘째 해부터 표 보기는 표시됨');
  w = ML.judgeWheels(R, y.d, y.u, 1); c = ML.judgeCall(R, ML.truth(y)); e = ML.endYear(R);
  ok(w.speed === 0 && !e.perfect && e.mult === 1 && R.combo === 0 && e.gain === U.pts.A + U.pts.B + U.pts.tg + (ML.isSpecial(y) ? U.pts.special : U.pts.plain), '표를 본 해');
  // 외침만 틀려도 가닥은 그대로 · 이음은 끊김
  Y = ML.newYear(R); y = Y.y; R.combo = 2;
  ML.judgeWheels(R, y.d, y.u, 0.5); c = ML.judgeCall(R, Object.assign({}, ML.truth(y), { tg: y.yang ? 0 : 1 })); e = ML.endYear(R);
  ok(c.okSame && !c.okTg && !e.perfect && e.mult === 1 && R.combo === 0 && R.lives === U.lives - 1, '太過 · 不及만 틀림');
  // 同化를 하나만 맞히면 틀림(太乙天符 해에 天符만)
  R = ML.newRun(D, 9); R.years[0] = D.years.findIndex(v => v.id === '戊午'); Y = ML.newYear(R); y = Y.y;
  ML.judgeWheels(R, y.d, y.u, 1);
  c = ML.judgeCall(R, { tg: 1, tf: true, sh: false, dc: false, ds: false });
  ok(c.okTg && !c.okSame && c.special && c.pts === U.pts.tg, '太乙天符 해에 天符만 외치면 틀림');
  // 甲辰: 歲會 + 同天符
  R = ML.newRun(D, 9); R.years[0] = D.years.findIndex(v => v.id === '甲辰'); Y = ML.newYear(R); y = Y.y;
  ML.judgeWheels(R, y.d, y.u, 1); c = ML.judgeCall(R, { tg: 1, tf: false, sh: true, dc: true, ds: false });
  ok(c.okTg && c.okSame && c.pts === U.pts.tg + U.pts.special, '甲辰은 歲會 + 同天符');
  // 가닥이 다 끊어지면 외침 없이 끝
  R = ML.newRun(D, 11);
  for (let k = 0; k < U.lives; k++) {
    Y = ML.newYear(R); y = Y.y;
    w = ML.judgeWheels(R, (y.d + 2) % 5, (y.u + 1) % 6, 1);
    ok(!w.okA && !w.okB && w.pts === 0 && R.lives === U.lives - 1 - k, `둘 다 틀려도 가닥은 하나만 (${R.lives})`);
    if (k < U.lives - 1) { ok(Y.phase === 'call', '아직 외칠 수 있음'); ML.judgeCall(R, ML.truth(y)); ML.endYear(R); ok(!R.over, '아직 안 끝남'); }
    else { ok(Y.phase === 'done', '가닥이 다 끊어지면 외침 없음'); ML.endYear(R); ok(R.over && !R.won && R.log.length === U.lives && R.log[k].said === null, '끝'); }
  }
  // 빠르기 덤은 남은 시간만큼
  [[1, 2], [0.76, 2], [0.74, 1], [0.26, 1], [0.24, 0], [0, 0], [-1, 0], [2, 2]].forEach(([f, sp]) => {
    R = ML.newRun(D, 3); Y = ML.newYear(R); ok(ML.judgeWheels(R, Y.y.d, Y.y.u, f).speed === sp, `남은 시간 ${f} → 덤 ${sp}`);
  });
}

// 6. 풀이 줄: 자료의 글자로만 짜였고, 서는 이름이 빠짐없이 나오는가
D.years.forEach(y => {
  const L = ML.why(D, y), txt = L.map(l => l.text).join('\n'), B = D.branches[y.b];
  ok(L[0].t === 'run' && L[0].text.includes(D.els[y.d].h + '運') && L[0].text.includes(y.yang ? '陽干이라 太過' : '陰干이라 不及') && L[0].text.includes(D.stems[y.s].h), `${y.id} 풀이: 大運`);
  ok(L[1].t === 'sky' && L[1].text.includes('司天 ' + D.qi[y.u].h) && L[1].text.includes('在泉 ' + D.qi[y.v].h) && L[1].text.includes(B.h), `${y.id} 풀이: 司天 在泉`);
  ML.verdict(y).forEach(v => ok(txt.includes('→ ' + v), `${y.id} 풀이에 ${v}`));
  ['天符', '歲會', '太乙天符', '同天符', '同歲會'].forEach(v => { if (!ML.verdict(y).includes(v)) ok(!txt.includes('→ ' + v), `${y.id} 풀이에 ${v} 없음`); });
  ok(L.some(l => l.t === 'none') === !ML.isSpecial(y), `${y.id} 해당 없음 줄`);
  ok(L.some(l => l.t === 'trap') === (!y.sh && B.el === y.d), `${y.id} 正位 함정 줄`);
});
ok(['은', '이', '을', '이지만'].map(a => ML.josa('갑', a) + ML.josa('무', a)).join(' ') === '은는 이가 을를 이지만지만', '조사');

// 7. 가상 플레이어
const sim = (know, slip, look) => { let win = 0, th = 0, yrs = 0; for (let s = 1; s <= N; s++) { const R = ML.botRun(D, 1000 + s, know, slip, look); if (R.won) win++; th += R.thread; yrs += R.log.length; ok(R.over && R.log.length <= U.years && R.lives >= 0, 'bot 판이 끝남'); } return { win: Math.round(win / N * 100), thread: Math.round(th / N), years: (yrs / N).toFixed(1) }; };
console.log('가상 플레이어 (아는 몫 → 열 해를 다 간 판 % · 평균 실 · 평균 해 수)   손이 어긋날 몫 10%');
for (const k of [1, 0.9, 0.8, 0.6, 0.4]) { const a = sim(k, 0.1, false), b = sim(k, 0.1, true); console.log(`  아는 몫 ${k}: 표 안 봄 ${a.win}% · 실 ${a.thread}자 · ${a.years}해   |   모르면 표를 봄 ${b.win}% · 실 ${b.thread}자`); }
const full = sim(1, 0, false);
ok(full.win === 100, '다 알고 손이 안 어긋나면 늘 열 해를 감');
ok(sim(0.4, 0.1, false).win < sim(0.8, 0.1, false).win, '아는 만큼 더 버팀');

console.log(fails.length ? `core FAIL ${fails.length}/${n}` : `core ok · 확인 ${n}개`);
process.exit(fails.length ? 1 : 0);
