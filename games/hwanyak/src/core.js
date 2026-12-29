/* 환약 단지 — 규칙과 물리. 화면 없이 돈다(node 검사에서도 그대로 쓴다).
   환약 하나 = 학설 하나의 조각. m 은 모인 조각(1 그림 · 2 이름 · 4 원문 · 8 책). 같은 학설끼리 닿으면 붙고, 넷이 다 모이면 터진다.
   손볼 숫자는 모두 이 파일 위쪽의 TIER · FIT · 셈에 있다. */
'use strict';
(function (root) {
const CP = root.CP = {};
CP.rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
CP.bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
CP.JAR = { W: 500, H: 560, k: 1 };                                 // 단지의 크기
CP.SMALL = { W: 400, H: 560, k: .82, small: true };                // 휴대폰: 단지가 좁고 환약도 작다(k 배)
CP.GROW = [0, 1, 1.2, 1.39, 1.5];                                  // 모인 조각 수마다 커지는 배수

// ---------- 난이도 네 단 ----------
//   r 한 조각 환약의 반지름(쉬운 단일수록 커서 글자가 잘 보인다) · n0 처음에 도는 학설 · n 가장 많을 때(하나 채울 때마다 하나씩 는다) · goal 다 채울 학설 · spare 넘쳤을 때 덜어 낼 수(입문은 끝이 없다) · shake 흔들기 · peek 귀띔
//   mercy 단지가 찰수록 지금 붙일 수 있는 환약이 더 자주 나온다(그 세기) · near 헷갈리는 학설을 함께 돌린다
CP.TIER = {
  1: { r: 54, n0: 3, n: 5, goal: 7, spare: 99, shake: 3, peek: 0, mercy: 4 },
  2: { r: 52, n0: 3, n: 6, goal: 8, spare: 2, shake: 3, peek: 0, mercy: 3 },
  3: { r: 50, n0: 4, n: 7, goal: 9, spare: 1, shake: 2, peek: 3, mercy: 2 },
  4: { r: 48, n0: 5, n: 8, goal: 9, spare: 0, shake: 1, peek: 0, mercy: 1.6, near: true },
};
CP.TOP = 4;
// 맞춤: 학설 하나에 환약 quick 알보다 적게 쓰고 다 채우면 바로, 아니면 두 번 다 채우면 한 단 오른다. 반도 못 채우고 넘치면 한 단 내린다
CP.FIT = { quick: 6.6, twice: 2, half: .5 };
CP.fit = function (lv, run, o) {
  if (o.clear) { run++; return lv < CP.TOP && (o.drops <= o.goal * CP.FIT.quick || run >= CP.FIT.twice) ? { lv: lv + 1, run: 0 } : { lv, run: Math.min(run, CP.FIT.twice) }; }
  return o.over && o.done < o.goal * CP.FIT.half && lv > 1 ? { lv: lv - 1, run: 0 } : { lv, run: 0 };
};
CP.G = 1700; CP.LINE = 34; CP.CHAIN = 1.6;                         // 떨어지는 빠르기 · 넘침 줄 · 잇달아 붙은 것으로 칠 시간(초)
CP.PT = { join: 10, full: 50, order: 100 };                         // 셈: 붙을 때 조각 수 × join · 다 채우면 full · 손님의 약이면 order. 앞 둘은 잇달아 붙은 수를 곱한다

// claims: [{id, w}] w 는 사람(같은 사람의 학설 둘이 한꺼번에 돌지 않게 한다)
//   o.need(id) 자주 나올 몫 · o.near 헷갈리는 짝 · o.phrase(id) 이번에 쓸 구절 · o.jar 단지 크기
CP.sizes = (tier, J) => CP.GROW.map(g => g * CP.TIER[tier].r * ((J || CP.JAR).k || 1));
CP.make = function (claims, tier, rng, o = {}) {
  const J = Object.assign({}, CP.JAR, o.jar || {}), T = Object.assign({}, CP.TIER[tier]); if (J.small && tier > 2) { T.n -= 1; T.goal -= 1; }      // 휴대폰은 단지가 좁아 하나씩 줄인다
  const S = { tier, T, W: J.W, H: J.H, R: CP.sizes(tier, J), rng, claims, need: o.need || (() => 1), near: o.near || [], phrase: o.phrase || (() => 0), ph: {}, act: [], bag: {}, done: [], balls: [], uid: 1, t: 0, score: 0, combo: 0, comboT: -9, best: 0, ev: [], over: false, clear: false, drops: 0, spare: T.spare, shakes: T.shake, shakeT: 0, peek: T.peek, order: null, orders: 0, swaps: 0 };
  while (S.act.length < T.n0) if (!CP.enter(S)) break;
  S.cur = CP.draw(S); S.nxt = CP.draw(S); CP.ask(S); return S;
};
const pickBy = (list, w, r) => { let x = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < list.length - 1 && (x -= w[i]) > 0) i++; return list[i]; };
CP.enter = function (S) {
  const busy = new Set(S.act.map(id => S.claims.find(c => c.id === id).w)), free = S.claims.filter(c => !S.act.includes(c.id) && !busy.has(c.w)); let pool = free.filter(c => !S.done.includes(c.id)); if (!pool.length) pool = free; if (!pool.length) return null;
  const id = pickBy(pool, pool.map(c => S.need(c.id) * (S.T.near && S.act.some(a => S.near.some(n => n.includes(a) && n.includes(c.id))) ? 4 : 1)), S.rng).id;
  S.act.push(id); S.bag[id] = []; S.ph[id] = S.phrase(id); S.ev.push({ k: 'enter', id }); return id;
};
// 위가 트여 바로 떨어뜨려 붙일 수 있는가
CP.open = (S, b) => !b.pop && !S.balls.some(o => o !== b && o.y < b.y && Math.abs(o.x - b.x) < (o.r + b.r) * .7);
CP.top = S => S.balls.reduce((m, b) => S.t - b.born > .9 ? Math.min(m, b.y - b.r) : m, S.H);
CP.danger = S => Math.max(0, Math.min(1, (S.H * .5 - CP.top(S)) / (S.H * .34)));
// 다음 환약: 학설마다 주머니에 조각 넷을 넣고 하나씩 꺼낸다. 단지에 이미 조각이 있는 학설을 조금 더 자주, 단지가 찼으면 바로 붙일 수 있는 것을 더 자주
CP.draw = function (S) {
  const has = {}, open = {}, d = CP.danger(S); S.balls.forEach(b => { has[b.id] = (has[b.id] || 0) | b.m; if (d && CP.open(S, b)) open[b.id] = true; });
  const id = pickBy(S.act, S.act.map(id => (S.last === id ? .35 : 1) * (has[id] ? 1.5 : 1) * (open[id] ? 1 + d * S.T.mercy : 1)), S.rng); let bag = S.bag[id]; if (!bag.length) { bag = S.bag[id] = [1, 2, 4, 8]; for (let k = 3; k > 0; k--) { const j = Math.floor(S.rng() * (k + 1)); [bag[k], bag[j]] = [bag[j], bag[k]]; } }
  const miss = bag.findIndex(m => !((has[id] || 0) & m)); S.last = id; return { id, m: bag.splice(miss < 0 ? 0 : miss, 1)[0] };
};
CP.put = (S, p) => { if (p && !p.honey && S.bag[p.id]) S.bag[p.id].push(p.m); };      // 뽑은 것을 주머니에 되돌린다
CP.radius = (S, p) => p.honey ? S.R[1] * .74 : S.R[1];
CP.mates = (S, id) => S.balls.filter(b => b.id === id && !b.pop && !b.honey);
CP.drop = function (S, x, y) {
  const p = S.cur, r = CP.radius(S, p), b = { u: S.uid++, id: p.id, m: p.m, honey: !!p.honey, r, tr: r, x: Math.max(r, Math.min(S.W - r, x)), y: y === undefined ? -r : y, vx: 0, vy: 260, born: S.t, hi: 0, mine: true, sq: 0 };
  // 바로 붙일 수 있는 짝이 있는데 거기 닿지 않을 곳에 떨어뜨렸으면 far: 잠시 뒤에도 안 붙어 있으면 놓친 짝으로 친다
  if (!b.honey) { const ms = CP.mates(S, b.id).filter(o => CP.open(S, o)); b.far = ms.length && ms.every(o => Math.abs(o.x - b.x) > (o.r + r) * .98) ? ms[0] : null; }
  S.balls.push(b); S.drops++; S.cur = S.nxt; S.nxt = CP.draw(S); return b;
};
CP.swap = function (S) { if (S.over || !S.nxt) return false; [S.cur, S.nxt] = [S.nxt, S.cur]; S.swaps++; return true; };
// 흔들기: 반 초 동안 단지가 좌우로 흔들리고 환약이 들썩인다. 셋 채울 때마다 한 번 는다
CP.shake = function (S) { if (S.over || S.shakeT > 0 || S.shakes < 1 || !S.balls.length) return false; S.shakes--; S.shakeT = .62; S.shakeD = S.rng() < .5 ? -1 : 1; S.balls.forEach(b => { b.vy -= 260 + S.rng() * 260; b.hi = 0; b.far = null; }); return true; };
CP.step = function (S, dt) {
  const n = 4, h = dt / n, B = S.balls;
  for (let q = 0; q < n; q++) {
    S.t += h; let ax = 0; if (S.shakeT > 0) { S.shakeT -= h; ax = S.shakeD * 5200 * Math.sin((.62 - S.shakeT) * Math.PI * 2 * 3.4) * Math.min(1, S.shakeT / .2); }
    for (const b of B) { b.px = b.x; b.py = b.y; b.vx += ax * h * (b.on || ax ? 1 : 0); b.vy += CP.G * h; if (b.vy > 1500) b.vy = 1500; b.x += b.vx * h; b.y += b.vy * h; if (b.r < b.tr) b.r = Math.min(b.tr, b.r + 110 * h); b.on = false; }
    for (let it = 0; it < 6; it++) {
      for (let i = 0; i < B.length; i++) { const a = B[i]; for (let j = i + 1; j < B.length; j++) { const c = B[j], R = a.r + c.r, dx = c.x - a.x; if (dx > R || dx < -R) continue; const dy = c.y - a.y; if (dy > R || dy < -R) continue; const d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || .01, ov = (R - d) * .5, ma = a.r * a.r, mc = c.r * c.r, wa = mc / (ma + mc), nx = dx / d, ny = dy / d; a.x -= nx * ov * wa * 1.6; a.y -= ny * ov * wa * 1.6; c.x += nx * ov * (1 - wa) * 1.6; c.y += ny * ov * (1 - wa) * 1.6; a.on = c.on = true; if (!S.hit && !a.pop && !c.pop && (a.honey ? !c.honey : c.honey || a.id === c.id)) S.hit = [a, c]; } }
      for (const b of B) { if (b.x < b.r) b.x = b.r; else if (b.x > S.W - b.r) b.x = S.W - b.r; if (b.y > S.H - b.r) { b.y = S.H - b.r; b.on = true; } }
    }
    for (const b of B) { let vx = (b.x - b.px) / h, vy = (b.y - b.py) / h; if (b.on) { vx *= .955; if (Math.abs(vx) < 5) vx *= .8; if (Math.abs(vy) < 9) vy *= .7; const v = Math.hypot(b.vx, b.vy) - Math.hypot(vx, vy); if (v > 240 && !b.sq) { b.sq = Math.min(1, v / 1100); S.ev.push({ k: 'land', b, v }); } } b.vx = Math.max(-900, Math.min(900, vx)); b.vy = Math.max(-700, Math.min(1500, vy)); if (b.y - b.r < CP.LINE && b.on && S.t - b.born > .9 && S.shakeT <= 0) b.hi += h; else b.hi = 0;
      if (b.far && S.t - b.born > 1.1) { if (B.includes(b.far)) S.ev.push({ k: 'miss', b, mate: b.far }); b.far = null; } }
    if (S.hit) { CP.merge(S, S.hit[0], S.hit[1]); S.hit = null; }
    B.filter(b => b.pop && S.t > b.pop).forEach(b => { if (B.includes(b)) CP.burst(S, b); });
  }
  if (!S.over && B.some(b => b.hi > 1.5)) { if (S.spare > 0) { if (S.spare < 90) S.spare--; CP.sweep(S); } else { S.over = true; S.ev.push({ k: 'over' }); } }
};
CP.merge = function (S, a, b) {
  const hon = a.honey ? a : b.honey ? b : null, big = hon ? (a.honey ? b : a) : a.r >= b.r ? a : b, sm = big === a ? b : a, ma = big.r * big.r, mb = sm.r * sm.r, was = big.m, add = hon ? [1, 2, 4, 8].find(x => !(was & x)) || 0 : sm.m, m = was | add, n = CP.bits(m), dup = m === was;
  S.balls.splice(S.balls.indexOf(sm), 1); big.x = (big.x * ma + sm.x * mb) / (ma + mb); big.y = (big.y * ma + sm.y * mb) / (ma + mb); big.px = big.x; big.py = big.y; big.m = m; big.tr = S.R[n]; big.vx *= .4; big.vy *= .4; big.hi = 0; big.sq = .8;
  S.combo = S.t - S.comboT < CP.CHAIN ? S.combo + 1 : 1; S.comboT = S.t; S.best = Math.max(S.best, S.combo); const pt = (dup ? 5 : n * CP.PT.join) * S.combo; S.score += pt;
  const first = !hon && ((a.mine && S.t - a.born < CP.CHAIN) || (b.mine && S.t - b.born < CP.CHAIN)); if (!hon) a.mine = b.mine = false; a.far = b.far = null;
  S.ev.push({ k: 'merge', b: big, n, pt, dup, first, honey: !!hon, add, combo: S.combo });
  if (n === 4) big.pop = S.t + .42;
};
CP.burst = function (S, b) {
  S.balls.splice(S.balls.indexOf(b), 1); const pt = CP.PT.full * S.combo, ord = S.order === b.id; S.score += pt; S.done.push(b.id); S.act = S.act.filter(x => x !== b.id); delete S.bag[b.id];
  // 터진 학설의 남은 조각도 함께 사라진다(든 것 · 다음 것이 그 학설이면 새로 뽑는다)
  S.balls.filter(x => x.id === b.id).forEach(x => { S.balls.splice(S.balls.indexOf(x), 1); S.ev.push({ k: 'gone', b: x }); });
  for (const o of S.balls) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 190) { const f = (190 - d) * 1.9; o.vx += dx / d * f; o.vy += dy / d * f - 40; } }
  const more = S.done.length % 3 === 0 && S.shakes < S.T.shake + 1; if (more) S.shakes++;
  S.ev.push({ k: 'burst', b, id: b.id, ph: S.ph[b.id], pt, combo: S.combo, shake: more });
  CP.enter(S); if (S.act.length < S.T.n) CP.enter(S); if (S.cur && S.cur.id === b.id) S.cur = CP.draw(S); if (S.nxt && S.nxt.id === b.id) S.nxt = CP.draw(S);
  if (ord) { S.score += CP.PT.order; S.orders++; if (!S.nxt.honey) { CP.put(S, S.nxt); S.nxt = { id: '*', m: 0, honey: true }; } S.ev.push({ k: 'order', id: b.id, pt: CP.PT.order, b }); }      // 손님의 약: 꿀환 한 알이 다음에 온다
  if (ord || !S.act.includes(S.order)) CP.ask(S);
  if (!S.clear && S.done.length >= S.T.goal) { S.clear = true; S.ev.push({ k: 'clear' }); }
};
// 손님이 찾는 약: 도는 학설 가운데 하나. 단지에 조각이 있는 것을 조금 더 자주
CP.ask = function (S) { const l = S.act.filter(id => id !== S.order); if (!l.length) { S.order = null; return; } S.order = pickBy(l, l.map(id => CP.mates(S, id).length ? 1.6 : 1), S.rng); S.ev.push({ k: 'ask', id: S.order }); };
// 넘치면 맨 위의 넷을 덜어 낸다. 덜어 낸 조각은 주머니로 돌아간다
CP.sweep = function (S) { const top = S.balls.filter(b => !b.pop).sort((a, b) => (a.y - a.r) - (b.y - b.r)).slice(0, 4); top.forEach(b => { S.balls.splice(S.balls.indexOf(b), 1); if (S.bag[b.id]) [1, 2, 4, 8].forEach(m => { if (b.m & m && !S.bag[b.id].includes(m)) S.bag[b.id].push(m); }); }); S.ev.push({ k: 'sweep', n: top.length, top }); S.balls.forEach(b => { b.hi = 0; }); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
