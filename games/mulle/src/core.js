// 천기 물레 — 규칙. 화면 없이 node 에서도 돈다(test/core.test.cjs).
// 자료(DATA)는 gen_data.py 가 천기패에서 뽑은 것: stems · branches · els · qi(객기 차례) · pairs · years(60갑자) · ord · rules
(function (root) {
'use strict';
const ML = {};

ML.RULE = {
  years: 10,                 // 한 판은 열 해
  lives: 4,                  // 실 가닥
  dwell: [1.0, 0.5],         // 한 칸이 바늘 밑에 머무는 시간(초): 첫 해 → 마지막 해
  limit: [22, 13],           // 한 해에 세 물레를 세울 시간(초): 첫 해 → 마지막 해
  plain: [2, 4],             // 열 해 가운데 이름이 하나도 서지 않는 해: 적어도 · 많아도
  cloudFrom: 4, cloudP: 0.4, cloudMax: 3,     // 다섯째 해부터 가끔 구름 낀 해(六氣 물레의 위쪽 절반이 가려진다)
  speed: 2,                  // 빨리 세운 덤(많아도)
  combo: [1, 1.5, 2, 2.5, 3] // 앞서 다 맞힌 해가 이어진 수 → 이번에도 다 맞히면 그해 실에 붙는 곱
};
ML.KEYS = ['tf', 'sh', 'dc', 'ds'];                       // 天符 · 歲會 · 同天符 · 同歲會
ML.NAME = { tf: '天符', sh: '歲會', dc: '同天符', ds: '同歲會' };

ML.rng = function (seed) {                                // mulberry32
  let a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const jong = k => { const ch = k.charCodeAt(k.length - 1); return ch >= 0xAC00 && ch <= 0xD7A3 ? (ch - 0xAC00) % 28 : 0; };   // 한글 읽기의 받침
ML.josa = (k, a) => ({ '은': jong(k) ? '은' : '는', '이': jong(k) ? '이' : '가', '을': jong(k) ? '을' : '를', '과': jong(k) ? '과' : '와', '이지만': jong(k) ? '이지만' : '지만', '으로': jong(k) && jong(k) !== 8 ? '으로' : '로' }[a]);
const shuffle = (rnd, xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 무게대로 하나를 고른다
const pickW = (rnd, xs, w) => { const ws = xs.map(w); let r = rnd() * ws.reduce((a, b) => a + b, 0), k = 0; while (k < xs.length - 1 && (r -= ws[k]) > 0) k++; return xs[k]; };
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
ML.isSpecial = function (y) { return !!(y.tf || y.sh || y.co); };
ML.truth = function (y) { return [y.tf && 'tf', y.sh && 'sh', y.co === '同天符' && 'dc', y.co === '同歲會' && 'ds'].filter(Boolean); };      // 그해에 외쳐야 하는 이름들
ML.verdict = function (y) {                               // 그해에 서는 이름들(천기패의 차례: 天符 · 歲會 · 太乙天符 · 同…)
  const v = [];
  if (y.tf) v.push('天符'); if (y.sh) v.push('歲會'); if (y.tf && y.sh) v.push('太乙天符'); if (y.co) v.push(y.co);
  return v;
};
ML.group = y => y.tf && y.sh ? 'tai' : y.tf ? 'tf' : y.sh ? 'sh' : y.co === '同天符' ? 'dc' : y.co === '同歲會' ? 'ds' : 'none';      // 어느 갈래의 해인가. 甲辰 · 甲戌(歲會 + 同天符)은 歲會 쪽에 센다
ML.trap = (D, y) => !y.sh && D.branches[y.b].el === y.d;                    // 歲支의 오행은 大運과 같지만 正位가 아니라서 歲會가 안 되는 해
// 풀이 줄. 글자는 모두 자료에서 가져온다.
ML.why = function (D, y) {
  const S = D.stems, B = D.branches[y.b], E = D.els, Q = D.qi, d = E[y.d].h, lines = [];
  const pairS = S[y.s % 5].h + S[y.s % 5 + 5].h, pairB = D.pairs.find(p => p.indexOf(B.h) >= 0);
  lines.push({ t: 'run', text: `${pairS} → ${d}運 · ${S[y.s].h}${ML.josa(S[y.s].k, '은')} ${y.yang ? '陽干이라 太過' : '陰干이라 不及'}` });
  lines.push({ t: 'land', text: `歲支 ${B.h} → ${E[B.el].h} · ${B.reg ? '正位' : '正位가 아님'}` });
  lines.push({ t: 'sky', text: `${pairB} → 司天 ${Q[y.u].h} · 在泉 ${Q[y.v].h}` });
  if (y.tf) lines.push({ t: 'tf', text: `大運 ${d} = 司天 ${Q[y.u].h}(${E[Q[y.u].el].h}) → 天符` });
  if (y.sh) lines.push({ t: 'sh', text: `大運 ${d} = 歲支 ${B.h}(${E[B.el].h} · 正位) → 歲會` });
  if (y.tf && y.sh) lines.push({ t: 'tai', text: '天符와 歲會 모두 → 太乙天符' });
  if (y.co) lines.push({ t: y.co === '同天符' ? 'dc' : 'ds', text: `${y.yang ? '太過' : '不及'} · 大運 ${d} = 在泉 ${Q[y.v].h}(${E[Q[y.v].el].h}) → ${y.co}` });
  if (ML.trap(D, y)) lines.push({ t: 'trap', text: `歲支 ${B.h}도 ${E[B.el].h}${ML.josa(E[B.el].k, '이지만')} 正位가 아니라 歲會는 아님` });
  if (!ML.isSpecial(y)) lines.push({ t: 'none', text: `大運 ${d} · 歲支 ${E[B.el].h} · 司天 ${E[Q[y.u].el].h} · 在泉 ${E[Q[y.v].el].h} → 해당 없음` });
  return lines;
};

// ---------- 장부: 무엇을 맞혔고 무엇을 틀렸나 ----------
// book[열쇠] = [혼자 맞힘, 틀림, 잇달아 맞힌 수, 마지막 때(분)]
// 열쇠는 플레이 통계와 같다: un/天干 · ji/地支 · qi/地支 · tg/天干 · sm/干支. yr/干支는 그해를 도움 없이 통째로 다 맞혔는가(60갑자 표의 색)
ML.note = function (book, key, how, now) {                // how: o 혼자 맞힘 · x 틀림 · h 표를 보고 맞혔거나 답만 봤다
  const r = book[key] || (book[key] = [0, 0, 0, 0]);
  if (how === 'o') { r[0]++; r[2]++; } else if (how === 'x') { r[1]++; r[2] = 0; }
  r[3] = Math.max(r[3], Math.floor(now)); return r;
};
// 얼마나 더 나와야 하나. 1 이 보통이고, 아직 안 나온 것은 2, 마지막에 틀린 것은 5. 맞힌 것은 잇달아 맞힌 수만큼 드물고(반 · 넷에 하나 · 여섯에 하나 …), 날이 지나면 1 로 돌아온다
ML.need = function (r, now) {
  if (!r || (!r[0] && !r[1])) return 2;
  if (!r[2]) return 5;
  const low = 1 / (2 * r[2]), half = Math.min(60, 1.5 * Math.pow(2, r[2] - 1)), keep = Math.pow(.5, Math.max(0, now - r[3]) / 1440 / half);
  return low + (1 - low) * (1 - keep);
};
ML.state = r => !r || (!r[0] && !r[1]) ? 0 : !r[2] ? 1 : r[2] < 2 ? 2 : 3;      // 0 아직 · 1 마지막에 틀림 · 2 한 번 맞힘 · 3 잇달아 두 번 넘게 맞힘
// 갈래마다 틀리는 몫(0~1). 아직 안 나온 해의 무게를 정한다: 歲會를 자꾸 틀리면 처음 보는 歲會 해도 자주 나온다
ML.missRate = function (D, book) {
  const n = {}; D.years.forEach(y => { const r = book['sm/' + y.id], g = ML.group(y), a = n[g] || (n[g] = [1, 2]); if (r) { a[0] += r[1]; a[1] += r[0] + r[1]; } });
  Object.keys(n).forEach(g => { n[g] = n[g][0] / n[g][1]; }); return n;
};
ML.yearNeed = function (D, book, now) {                   // 해마다의 무게를 돌려준다
  const miss = ML.missRate(D, book), slip = k => book[k] && !book[k][2] && book[k][1] ? 1.6 : 1;
  return D.years.map(y => {
    const S = D.stems[y.s].h, B = D.branches[y.b].h, r = book['sm/' + y.id];
    const w = ML.need(r, now) * (r && (r[0] || r[1]) ? 1 : .4 + 1.6 * miss[ML.group(y)]);
    return w * slip('un/' + S) * slip('ji/' + B) * slip('qi/' + B) * slip('tg/' + S);
  });
};
// 통계(../kit/stats.js 의 판들)를 장부로 읽는다. since 보다 뒤의 기록만 더한다. 돌려주는 값은 더한 답의 수
ML.absorb = function (book, rows, since) {
  let n = 0;
  (rows || []).forEach(row => {
    if (!row || row.side !== 'mulle') return;
    const yr = {};
    (row.events || []).forEach(e => {
      if (!e || e.kind !== 'quiz' || !(e.at > (since || 0))) return;
      const t = e.at / 60000, put = (keys, how) => (keys || []).forEach(k => { ML.note(book, k, how, t); n++; });
      put(e.errors, 'x'); put(e.direct, 'o'); put(e.help, 'h'); put(e.exposed, 'h');
      const m = /^(\S+)年 (물레|외침)$/.exec(e.question || ''); if (!m) return;
      const y = yr[m[1]] || (yr[m[1]] = { n: 0, bad: false, t }); y.n++; y.t = t; if (e.wrong || e.hint || (e.exposed || []).length) y.bad = true;
    });
    for (const id in yr) if (yr[id].n > 1 || yr[id].bad) ML.note(book, 'yr/' + id, yr[id].bad ? 'x' : 'o', yr[id].t);
  });
  return n;
};

// ---------- 물레의 꼴 ----------
// 칸마다 h 글자 · k 독음 · el 오행(빛깔). 화면과 풀이가 함께 쓴다
ML.cells = function (D, kind) {
  if (kind === 'qi') return D.qi.map(q => ({ h: q.h, k: q.k, el: q.el }));
  return D.els.map((e, i) => ({ h: e.h, k: e.k, el: i }));
};

// ---------- 물음 ----------
// 한 해의 물음 Q = { y 해, wheels 세울 물레(왼쪽부터), calls 외칠 것, why 풀이 줄 }
//   wheels[{ slot A 왼쪽 · C 가운데 · B 오른쪽, kind 물레의 꼴, want 맞는 칸, pts, name, from 무엇을 보고 세우나, key [통계 열쇠, 글] }]
//   calls[{ id, name, many 여럿 고르기인가, opts [{ v, h, k }], want 맞는 값(여럿이면 값의 목록), text 맞는 답의 글, pts, key }]
const kOf = (D, h) => (D.rules.find(r => r.h === h) || { k: '' }).k;
ML.MODES = {
  same: {
    name: '세 물레', line: '大運 · 歲支 · 司天을 세우고 同化를 외친다',
    plan: (D, rnd, n, book, now) => ML.pickYears(D, rnd, n, book, now).map(yi => ({ yi })),
    make: (D, it) => {
      const y = D.years[it.yi], S = D.stems[y.s], B = D.branches[y.b], E = D.els, Q = D.qi, names = ML.verdict(y);
      return { y, why: ML.why(D, y),
        wheels: [
          { slot: 'A', kind: 'un', want: y.d, pts: 2, name: '大運', from: S, key: ['un/' + S.h, `${S.h} → ${E[y.d].h}運`] },
          { slot: 'C', kind: 'ji', want: B.el, pts: 2, name: '歲支의 오행', from: B, key: ['ji/' + B.h, `歲支 ${B.h} → ${E[B.el].h}`] },
          { slot: 'B', kind: 'qi', want: y.u, pts: 3, name: '司天', from: B, key: ['qi/' + B.h, `${B.h} → 司天 ${Q[y.u].h}`] }],
        calls: [
          { id: 'tg', name: '太過 · 不及', ask: '太過인지 不及인지', opts: [{ v: 1, h: '太過', k: '태과' }, { v: 0, h: '不及', k: '불급' }], want: y.yang, text: y.yang ? '太過' : '不及', pts: 1, key: ['tg/' + S.h, `${S.h} → ${y.yang ? '太過' : '不及'}`] },
          { id: 'sm', name: '同化', many: true, opts: ML.KEYS.map(v => ({ v, h: ML.NAME[v], k: kOf(D, ML.NAME[v]) })), want: ML.truth(y), text: names.join(' · ') || '해당 없음', pts: names.length ? 5 : 2, key: ['sm/' + y.id, `${y.id} → ${names.join(' · ') || '同化 없음'}`] }] };
    }
  }
};

// ---------- 한 판에 나올 해 ----------
// 갈래 다섯(天符 · 歲會 · 太乙天符 · 同天符 · 同歲會)에서 하나씩, 이름 없는 해 둘, 나머지는 모든 해에서. 어디서 고르든 무게(ML.yearNeed)대로: 틀린 해와 안 나온 해는 자주, 맞힌 해는 드물게
ML.pickYears = function (D, rnd, n, book, now) {
  const w = ML.yearNeed(D, book || {}, now || 0), all = D.years.map((y, i) => i), by = f => all.filter(i => f(D.years[i]));
  const plain = i => !ML.isSpecial(D.years[i]), out = [], used = {};
  const take = pool => { const left = pool.filter(i => !used[i]); if (!left.length) return; const i = pickW(rnd, left, j => w[j]); used[i] = 1; out.push(i); };
  shuffle(rnd, [by(y => y.tf && !y.sh), by(y => y.sh && !y.tf), by(y => y.tf && y.sh), by(y => y.co === '同天符'), by(y => y.co === '同歲會')]).forEach(take);
  for (let k = 0; k < ML.RULE.plain[0]; k++) take(all.filter(plain));
  while (out.length < n) take(out.filter(plain).length < ML.RULE.plain[1] ? all : all.filter(i => !plain(i)));
  return shuffle(rnd, out.slice(0, n));
};

// ---------- 판 · 해 ----------
// opt: mode 어느 판(ML.MODES) · book 장부 · now 지금(분)
ML.newRun = function (D, seed, opt) {
  const o = opt || {}, mode = o.mode || 'same', M = ML.MODES[mode], rnd = ML.rng(seed), n = M.years || ML.RULE.years;
  return { D, M, mode, rnd, seed, n, items: M.plan(D, rnd, n, o.book || {}, o.now || 0), i: -1, lives: ML.RULE.lives, thread: 0, combo: 0, best: 0, clouds: 0, log: [], over: false, won: false, Y: null };
};
ML.newYear = function (R) {
  const U = ML.RULE; R.i++;
  const t = R.n > 1 ? R.i / (R.n - 1) : 0, q = R.M.make(R.D, R.items[R.i], R.rnd);
  let cloud = false;
  if (R.i >= U.cloudFrom && R.clouds < U.cloudMax && R.rnd() < U.cloudP) { cloud = true; R.clouds++; }
  R.Y = { n: R.i, q, y: q.y, dwell: ML.lerp(U.dwell[0], U.dwell[1], t), limit: ML.lerp(U.limit[0], U.limit[1], t), cloud,
          free: R.i === 0, peek: false, wheels: null, call: null, pts: 0, gain: 0, mult: 1, perfect: false, phase: 'spin', closed: false };
  return R.Y;
};
ML.peek = function (R) {                                  // 표 보기: 첫 해는 거저 · 그 뒤로는 그해의 덤(빠르기 · 이음 곱)이 없다
  const Y = R.Y; if (!Y || Y.closed) return { free: true };
  if (!Y.free) Y.peek = true;
  return { free: Y.free };
};
ML.mult = function (R) { const U = ML.RULE; return U.combo[Math.min(R.combo, U.combo.length - 1)]; };
// 물레를 세운 자리(at[slot]: 위 바늘 밑의 칸) · frac: 남은 시간의 몫(0~1). 하나라도 틀리면 가닥 하나
ML.judgeWheels = function (R, at, frac) {
  const Y = R.Y; if (Y.phase !== 'spin') throw new Error('물레는 한 해에 한 번만 본다');
  const ok = {}; let pts = 0, speed = 0;
  Y.q.wheels.forEach(w => { ok[w.slot] = at[w.slot] === w.want; if (ok[w.slot]) pts += w.pts; });
  const all = Y.q.wheels.every(w => ok[w.slot]);
  if (all && !Y.peek) { speed = Math.round(ML.RULE.speed * Math.max(0, Math.min(1, frac || 0))); pts += speed; }
  if (!all) R.lives--;
  Y.wheels = { at: Object.assign({}, at), ok, all, speed, pts }; Y.pts += pts;
  Y.phase = R.lives > 0 ? 'call' : 'done';
  return Y.wheels;
};
// 외침. said[외칠 것의 id] = 고른 값(여럿 고르기면 고른 값의 목록)
ML.judgeCall = function (R, said) {
  const Y = R.Y; if (Y.phase !== 'call') throw new Error('외칠 때가 아님');
  const ok = {}, keep = {}; let pts = 0;
  Y.q.calls.forEach(c => {
    const s = said[c.id], v = keep[c.id] = c.many ? c.opts.map(o => o.v).filter(x => (s || []).indexOf(x) >= 0) : s;
    ok[c.id] = c.many ? v.length === c.want.length && c.want.every(x => v.indexOf(x) >= 0) : v === c.want;
    if (ok[c.id]) pts += c.pts;
  });
  Y.call = { said: keep, ok, all: Y.q.calls.every(c => ok[c.id]), pts }; Y.pts += pts; Y.phase = 'done';
  return Y.call;
};
ML.endYear = function (R) {
  const Y = R.Y; if (Y.phase !== 'done' || Y.closed) throw new Error('해를 닫을 때가 아님');
  Y.perfect = !!(Y.wheels && Y.wheels.all && Y.call && Y.call.all && !Y.peek);
  Y.mult = Y.perfect ? ML.mult(R) : 1;                    // 곱은 다 맞힌 해에만 붙는다(앞서 이어 온 해 수만큼)
  Y.gain = Math.round(Y.pts * Y.mult);
  R.thread += Y.gain; R.combo = Y.perfect ? R.combo + 1 : 0; R.best = Math.max(R.best, R.combo);
  R.log.push({ n: Y.n, q: Y.q, wheels: Y.wheels, call: Y.call, peek: Y.peek, cloud: Y.cloud, gain: Y.gain, mult: Y.mult, perfect: Y.perfect });
  Y.closed = true;
  if (R.lives <= 0) { R.over = true; R.won = false; }
  else if (R.i >= R.n - 1) { R.over = true; R.won = true; }
  return { gain: Y.gain, mult: Y.mult, perfect: Y.perfect };
};

// ---------- 가상 플레이어(검사 · 어려움 가늠) ----------
// know: 사실 하나를 아는 몫 · slip: 가장 빠른 해에 알고도 손이 어긋날 몫 · look: 모르면 표를 보는가
ML.botRun = function (D, seed, know, slip, look, opt) {
  const R = ML.newRun(D, seed, opt), rnd = ML.rng(seed ^ 0x9E3779B9), U = ML.RULE;
  while (!R.over) {
    const Y = ML.newYear(R), q = Y.q, fast = (U.dwell[0] - Y.dwell) / (U.dwell[0] - U.dwell[1]);
    let kw = q.wheels.map(() => rnd() < know), kc = q.calls.map(() => rnd() < know);
    if (look && !(kw.every(Boolean) && kc.every(Boolean))) { ML.peek(R); kw = kw.map(() => true); kc = kc.map(() => true); }
    const at = {}, said = {};
    q.wheels.forEach((w, i) => { const n = ML.cells(D, w.kind).length; at[w.slot] = !kw[i] ? Math.floor(rnd() * n) : rnd() < slip * fast ? (w.want + 1) % n : w.want; });
    ML.judgeWheels(R, at, kw.every(Boolean) ? 0.35 + rnd() * 0.5 : 0.15);
    if (Y.phase === 'call') {
      q.calls.forEach((c, i) => { said[c.id] = kc[i] ? c.want : c.many ? [] : c.opts[Math.floor(rnd() * c.opts.length)].v; });
      ML.judgeCall(R, said);
    }
    ML.endYear(R);
  }
  return R;
};

root.ML = ML;
})(typeof globalThis !== 'undefined' ? globalThis : this);
