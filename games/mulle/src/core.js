// 천기 물레 — 규칙. 화면 없이 node 에서도 돈다(test/core.test.cjs).
// 자료(DATA)는 gen_data.py 가 천기패에서 뽑은 것: stems · branches · els · qi(객기 차례) · pairs · years(60갑자) · ord · rules
(function (root) {
'use strict';
const ML = {};

ML.RULE = {
  years: 10,                 // 한 판은 열 해
  lives: 3,                  // 실 가닥
  dwell: [1.0, 0.5],         // 한 칸이 바늘 밑에 머무는 시간(초): 첫 해 → 마지막 해
  limit: [16, 9],            // 한 해에 두 물레를 세울 시간(초): 첫 해 → 마지막 해
  special: 5,                // 열 해 가운데 同化(天符 · 歲會 · 同天符 · 同歲會)가 있는 해
  cloudFrom: 4, cloudP: 0.4, cloudMax: 3,     // 다섯째 해부터 가끔 구름 낀 해(六氣 물레의 위쪽 절반이 가려진다)
  pts: { A: 2, B: 3, speed: 2, tg: 1, plain: 2, special: 5 },
  combo: [1, 1.5, 2, 2.5, 3] // 앞서 다 맞힌 해가 이어진 수 → 이번에도 다 맞히면 그해 실에 붙는 곱
};
ML.KEYS = ['tf', 'sh', 'dc', 'ds'];                       // 天符 · 歲會 · 同天符 · 同歲會
ML.NAME = { tf: '天符', sh: '歲會', dc: '同天符', ds: '同歲會' };

ML.rng = function (seed) {                                // mulberry32
  let a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const jong = k => { const ch = k.charCodeAt(k.length - 1); return ch >= 0xAC00 && ch <= 0xD7A3 ? (ch - 0xAC00) % 28 : 0; };   // 한글 읽기의 받침
ML.josa = (k, a) => ({ '은': jong(k) ? '은' : '는', '이': jong(k) ? '이' : '가', '을': jong(k) ? '을' : '를', '이지만': jong(k) ? '이지만' : '지만', '으로': jong(k) && jong(k) !== 8 ? '으로' : '로' }[a]);
const pick = (rnd, xs) => xs[Math.floor(rnd() * xs.length)];
const shuffle = (rnd, xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
ML.lerp = (a, b, t) => a + (b - a) * t;

// ---------- 물레의 각도 ----------
// 칸 i 의 가운데는 물레가 0도일 때 위에서 시계 방향으로 i 칸째에 있다. 물레는 시계 반대 방향으로 돈다(각도가 줄어든다).
// 그래서 위 바늘 밑에는 칸이 0 → 1 → 2 … 차례로 온다. 한 칸 도는 것이 한 해가 가는 것과 같다.
ML.top = function (th, n) { const i = Math.round(-th / (360 / n)) % n; return (i + n) % n; };
ML.angleAt = function (th, i, n) {                        // 지금 각도 th 에서 가장 가까운, 칸 i 가 바늘 밑에 오는 각도
  const s = 360 / n, base = -i * s, k = Math.round((th - base) / 360);
  return base + k * 360;
};
ML.angleAhead = function (th, i, n) {                     // 도는 방향으로 더 가서 칸 i 가 바늘 밑에 오는 각도
  const s = 360 / n, cur = ML.top(th, n), snap = ML.angleAt(th, cur, n);
  return snap - ((i - cur + n) % n) * s;
};

// ---------- 그해의 참 ----------
ML.truth = function (y) { return { tg: y.yang ? 1 : 0, tf: !!y.tf, sh: !!y.sh, dc: y.co === '同天符', ds: y.co === '同歲會' }; };
ML.isSpecial = function (y) { return !!(y.tf || y.sh || y.co); };
ML.verdict = function (y) {                               // 그해에 서는 이름들(천기패의 차례: 天符 · 歲會 · 太乙天符 · 同…)
  const v = [];
  if (y.tf) v.push('天符'); if (y.sh) v.push('歲會'); if (y.tf && y.sh) v.push('太乙天符'); if (y.co) v.push(y.co);
  return v;
};
// 풀이 줄. 글자는 모두 자료에서 가져온다.
ML.why = function (D, y) {
  const S = D.stems, B = D.branches[y.b], E = D.els, Q = D.qi, d = E[y.d].h, lines = [];
  const pairS = S[y.s % 5].h + S[y.s % 5 + 5].h, pairB = D.pairs.find(p => p.indexOf(B.h) >= 0);
  lines.push({ t: 'run', text: `${pairS} → ${d}運 · ${S[y.s].h}${ML.josa(S[y.s].k, '은')} ${y.yang ? '陽干이라 太過' : '陰干이라 不及'}` });
  lines.push({ t: 'sky', text: `${pairB} → 司天 ${Q[y.u].h} · 在泉 ${Q[y.v].h}` });
  if (y.tf) lines.push({ t: 'tf', text: `大運 ${d} = 司天 ${Q[y.u].h}(${E[Q[y.u].el].h}) → 天符` });
  if (y.sh) lines.push({ t: 'sh', text: `大運 ${d} = 歲支 ${B.h}(${E[B.el].h} · 正位) → 歲會` });
  if (y.tf && y.sh) lines.push({ t: 'tai', text: '天符와 歲會 모두 → 太乙天符' });
  if (y.co) lines.push({ t: y.co === '同天符' ? 'dc' : 'ds', text: `${y.yang ? '太過' : '不及'} · 大運 ${d} = 在泉 ${Q[y.v].h}(${E[Q[y.v].el].h}) → ${y.co}` });
  if (!y.sh && B.el === y.d) lines.push({ t: 'trap', text: `歲支 ${B.h}도 ${E[B.el].h}${ML.josa(E[B.el].k, '이지만')} 正位가 아니라 歲會는 아님` });
  if (!ML.isSpecial(y)) lines.push({ t: 'none', text: `大運 ${d} · 司天 ${E[Q[y.u].el].h} · 在泉 ${E[Q[y.v].el].h} · 歲支 ${B.h} ${E[B.el].h}${B.reg ? '' : '(正位 밖)'} → 해당 없음` });
  return lines;
};

// ---------- 한 판에 나올 해 ----------
ML.pickYears = function (D, rnd, n) {
  const all = D.years.map((y, i) => i), by = f => all.filter(i => f(D.years[i]));
  const pools = [by(y => y.tf && !y.sh), by(y => y.sh && !y.tf), by(y => y.tf && y.sh), by(y => y.co === '同天符'), by(y => y.co === '同歲會')];
  const plain = by(y => !ML.isSpecial(y)), out = [], used = {};
  const take = pool => { const left = pool.filter(i => !used[i]); if (!left.length) return; const i = pick(rnd, left); used[i] = 1; out.push(i); };
  const order = shuffle(rnd, [0, 1, 2, 3, 4]);
  for (let k = 0; k < Math.min(ML.RULE.special, n); k++) take(pools[order[k % 5]]);
  while (out.length < n) take(plain);
  return shuffle(rnd, out);
};

// ---------- 판 · 해 ----------
ML.newRun = function (D, seed) {
  const rnd = ML.rng(seed);
  return { D, rnd, seed, years: ML.pickYears(D, rnd, ML.RULE.years), i: -1, lives: ML.RULE.lives, thread: 0, combo: 0, best: 0, clouds: 0, log: [], over: false, won: false, Y: null };
};
ML.newYear = function (R) {
  const U = ML.RULE; R.i++;
  const t = U.years > 1 ? R.i / (U.years - 1) : 0, yi = R.years[R.i];
  let cloud = false;
  if (R.i >= U.cloudFrom && R.clouds < U.cloudMax && R.rnd() < U.cloudP) { cloud = true; R.clouds++; }
  R.Y = { n: R.i, yi, y: R.D.years[yi], dwell: ML.lerp(U.dwell[0], U.dwell[1], t), limit: ML.lerp(U.limit[0], U.limit[1], t), cloud,
          free: R.i === 0, peek: false, a: null, b: null, wheels: null, call: null, pts: 0, gain: 0, mult: 1, perfect: false, phase: 'spin', closed: false };
  return R.Y;
};
ML.peek = function (R) {                                  // 표 보기: 첫 해는 거저 · 그 뒤로는 그해의 덤(빠르기 · 이음 곱)이 없다
  const Y = R.Y; if (!Y || Y.closed) return { free: true };
  if (!Y.free) Y.peek = true;
  return { free: Y.free };
};
ML.mult = function (R) { const U = ML.RULE; return U.combo[Math.min(R.combo, U.combo.length - 1)]; };
// 두 물레를 세운 자리(a · b: 위 바늘 밑의 칸) · frac: 남은 시간의 몫(0~1)
ML.judgeWheels = function (R, a, b, frac) {
  const Y = R.Y, U = ML.RULE, y = Y.y;
  if (Y.phase !== 'spin') throw new Error('물레는 한 해에 한 번만 본다');
  const okA = a === y.d, okB = b === y.u;
  let pts = (okA ? U.pts.A : 0) + (okB ? U.pts.B : 0), speed = 0;
  if (okA && okB && !Y.peek) { speed = Math.round(U.pts.speed * Math.max(0, Math.min(1, frac || 0))); pts += speed; }
  if (!(okA && okB)) R.lives--;
  Y.a = a; Y.b = b; Y.wheels = { okA, okB, speed, pts }; Y.pts += pts;
  Y.phase = R.lives > 0 ? 'call' : 'done';
  return Y.wheels;
};
// 외침. call: { tg: 1 太過 | 0 不及, tf, sh, dc, ds }
ML.judgeCall = function (R, call) {
  const Y = R.Y, U = ML.RULE, T = ML.truth(Y.y);
  if (Y.phase !== 'call') throw new Error('외칠 때가 아님');
  const said = { tg: call.tg ? 1 : 0, tf: !!call.tf, sh: !!call.sh, dc: !!call.dc, ds: !!call.ds };
  const okTg = said.tg === T.tg, okSame = ML.KEYS.every(k => said[k] === T[k]), special = ML.isSpecial(Y.y);
  const pts = (okTg ? U.pts.tg : 0) + (okSame ? (special ? U.pts.special : U.pts.plain) : 0);
  Y.call = { said, okTg, okSame, pts, special }; Y.pts += pts; Y.phase = 'done';
  return Y.call;
};
ML.endYear = function (R) {
  const Y = R.Y, U = ML.RULE;
  if (Y.phase !== 'done' || Y.closed) throw new Error('해를 닫을 때가 아님');
  const W = Y.wheels, C = Y.call;
  Y.perfect = !!(W && W.okA && W.okB && C && C.okTg && C.okSame && !Y.peek);
  Y.mult = Y.perfect ? ML.mult(R) : 1;                    // 곱은 다 맞힌 해에만 붙는다(앞서 이어 온 해 수만큼)
  Y.gain = Math.round(Y.pts * Y.mult);
  R.thread += Y.gain; R.combo = Y.perfect ? R.combo + 1 : 0; R.best = Math.max(R.best, R.combo);
  R.log.push({ n: Y.n, yi: Y.yi, a: Y.a, b: Y.b, okA: W.okA, okB: W.okB, said: C ? C.said : null, okTg: C ? C.okTg : null, okSame: C ? C.okSame : null, peek: Y.peek, cloud: Y.cloud, gain: Y.gain, mult: Y.mult, perfect: Y.perfect });
  Y.closed = true;
  if (R.lives <= 0) { R.over = true; R.won = false; }
  else if (R.i >= U.years - 1) { R.over = true; R.won = true; }
  return { gain: Y.gain, mult: Y.mult, perfect: Y.perfect };
};

// ---------- 가상 플레이어(검사 · 어려움 가늠) ----------
// know: 사실 하나를 아는 몫 · slip: 가장 빠른 해에 알고도 손이 어긋날 몫 · look: 모르면 표를 보는가
ML.botRun = function (D, seed, know, slip, look) {
  const R = ML.newRun(D, seed), rnd = ML.rng(seed ^ 0x9E3779B9), U = ML.RULE;
  while (!R.over) {
    const Y = ML.newYear(R), y = Y.y, fast = (U.dwell[0] - Y.dwell) / (U.dwell[0] - U.dwell[1]);
    let kA = rnd() < know, kB = rnd() < know, kT = rnd() < know, kS = rnd() < know;
    if (look && !(kA && kB && kT && kS)) { ML.peek(R); kA = kB = kT = kS = true; }
    const miss = () => rnd() < slip * fast;
    let a = kA ? y.d : Math.floor(rnd() * 5), b = kB ? y.u : Math.floor(rnd() * 6);
    if (kA && miss()) a = (a + 1) % 5;
    if (kB && miss()) b = (b + 1) % 6;
    ML.judgeWheels(R, a, b, kA && kB ? 0.35 + rnd() * 0.5 : 0.15);
    if (Y.phase === 'call') {
      const T = ML.truth(y), call = { tg: kT ? T.tg : (rnd() < 0.5 ? 1 : 0), tf: false, sh: false, dc: false, ds: false };
      if (kS) ML.KEYS.forEach(k => { call[k] = T[k]; });
      ML.judgeCall(R, call);
    }
    ML.endYear(R);
  }
  return R;
};

root.ML = ML;
})(typeof globalThis !== 'undefined' ? globalThis : this);
