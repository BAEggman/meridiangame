/* 환약 단지 — 규칙과 물리. 화면 없이 돈다(node 검사에서도 그대로 쓴다).
   환약 하나 = 학설 하나의 조각. m 은 모인 조각(1 그림 · 2 이름 · 4 원문 · 8 책). 같은 학설끼리 닿으면 붙고, 넷이 다 모이면 터진다. */
'use strict';
(function (root) {
const CP = root.CP = {};
CP.R = [0, 45, 54, 63, 68];                                     // 모인 조각 수마다의 반지름(휴대폰은 조금 작게)
CP.bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
// n0 처음에 도는 학설 · n 가장 많을 때(하나 채울 때마다 하나씩 는다) · goal 다 채울 학설 · soft 넘쳐도 안 끝남 · hint 귀띔 · near 헷갈리는 학설을 함께
CP.TIER = { 1: { n0: 3, n: 6, goal: 7, soft: true, hint: 0 }, 2: { n0: 3, n: 6, goal: 7, soft: false, hint: 0 }, 3: { n0: 4, n: 8, goal: 9, soft: false, hint: 3 }, 4: { n0: 5, n: 10, goal: 10, soft: false, hint: 0, near: true } };
CP.G = 1700; CP.LINE = 34;
// claims: [{id, w}] w 는 사람(같은 사람의 학설 둘이 한꺼번에 돌지 않게 한다)
CP.make = function (claims, tier, rng, need, near, o = {}) {
  if (o.R) CP.R = o.R;
  const T = Object.assign({}, CP.TIER[tier]); if (o.small && tier > 2) { T.n -= 1; T.goal -= 1; if (tier > 3) T.n0 -= 1; }      // 휴대폰은 단지가 좁아 하나씩 줄인다
  const S = { tier, T, W: o.W || 500, H: o.H || 560, rng, claims, need, near: near || [], act: [], bag: {}, done: [], balls: [], uid: 1, t: 0, score: 0, combo: 0, comboT: -9, ev: [], over: false, clear: false, drops: 0 };
  while (S.act.length < S.T.n0) CP.enter(S); S.cur = CP.draw(S); S.nxt = CP.draw(S); return S;
};
CP.enter = function (S) {
  const busy = new Set(S.act.map(id => S.claims.find(c => c.id === id).w)), pool = S.claims.filter(c => !S.act.includes(c.id) && !S.done.includes(c.id) && !busy.has(c.w)); if (!pool.length) return null;
  const w = pool.map(c => S.need(c.id) * (S.T.near && S.act.some(a => S.near.some(n => n.includes(a) && n.includes(c.id))) ? 4 : 1)); let x = S.rng() * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (x -= w[i]) > 0) i++;
  const id = pool[i].id; S.act.push(id); S.bag[id] = []; S.ev.push({ k: 'enter', id }); return id;
};
// 다음 환약: 학설마다 주머니에 조각 넷을 넣고 하나씩 꺼낸다. 단지에 이미 조각이 있는 학설을 조금 더 자주
CP.draw = function (S) {
  const has = {}; S.balls.forEach(b => { has[b.id] = (has[b.id] || 0) | b.m; });
  const w = S.act.map(id => (S.last === id ? .35 : 1) * (has[id] ? 1.5 : 1)); let x = S.rng() * w.reduce((a, b) => a + b, 0), i = 0; while (i < S.act.length - 1 && (x -= w[i]) > 0) i++;
  const id = S.act[i]; let bag = S.bag[id]; if (!bag.length) { bag = S.bag[id] = [1, 2, 4, 8]; for (let k = 3; k > 0; k--) { const j = Math.floor(S.rng() * (k + 1)); [bag[k], bag[j]] = [bag[j], bag[k]]; } }
  const miss = bag.findIndex(m => !((has[id] || 0) & m)); S.last = id; return { id, m: bag.splice(miss < 0 ? 0 : miss, 1)[0] };
};
CP.drop = function (S, x) {
  const r = CP.R[1], b = { u: S.uid++, id: S.cur.id, m: S.cur.m, r, tr: r, x: Math.max(r, Math.min(S.W - r, x)), y: -r, vx: 0, vy: 260, born: S.t, hi: 0, mine: true, sq: 0 };
  S.balls.push(b); S.drops++; S.cur = S.nxt; S.nxt = CP.draw(S); return b;
};
CP.step = function (S, dt) {
  const n = 4, h = dt / n, B = S.balls;
  for (let q = 0; q < n; q++) {
    S.t += h;
    for (const b of B) { b.px = b.x; b.py = b.y; b.vy += CP.G * h; if (b.vy > 1500) b.vy = 1500; b.x += b.vx * h; b.y += b.vy * h; if (b.r < b.tr) b.r = Math.min(b.tr, b.r + 110 * h); b.on = false; }
    for (let it = 0; it < 6; it++) {
      for (let i = 0; i < B.length; i++) { const a = B[i]; for (let j = i + 1; j < B.length; j++) { const c = B[j], R = a.r + c.r, dx = c.x - a.x; if (dx > R || dx < -R) continue; const dy = c.y - a.y; if (dy > R || dy < -R) continue; let d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || .01, ov = (R - d) * .5, ma = a.r * a.r, mc = c.r * c.r, wa = mc / (ma + mc), nx = dx / d, ny = dy / d; a.x -= nx * ov * wa * 1.6; a.y -= ny * ov * wa * 1.6; c.x += nx * ov * (1 - wa) * 1.6; c.y += ny * ov * (1 - wa) * 1.6; a.on = c.on = true; if (a.id === c.id && !a.pop && !c.pop && !S.hit) S.hit = [a, c]; } }
      for (const b of B) { if (b.x < b.r) b.x = b.r; else if (b.x > S.W - b.r) b.x = S.W - b.r; if (b.y > S.H - b.r) { b.y = S.H - b.r; b.on = true; } }
    }
    for (const b of B) { let vx = (b.x - b.px) / h, vy = (b.y - b.py) / h; if (b.on) { vx *= .955; if (Math.abs(vx) < 5) vx *= .8; if (Math.abs(vy) < 9) vy *= .7; const v = Math.hypot(b.vx, b.vy) - Math.hypot(vx, vy); if (v > 240 && !b.sq) { b.sq = Math.min(1, v / 1100); S.ev.push({ k: 'land', b, v }); } } b.vx = Math.max(-900, Math.min(900, vx)); b.vy = Math.max(-700, Math.min(1500, vy)); if (b.y - b.r < CP.LINE && b.on && S.t - b.born > .9) b.hi += h; else b.hi = 0; }
    if (S.hit) { CP.merge(S, S.hit[0], S.hit[1]); S.hit = null; }
    B.filter(b => b.pop && S.t > b.pop).forEach(b => { if (B.includes(b)) CP.burst(S, b); });
  }
  if (!S.over && B.some(b => b.hi > 1.5)) { if (S.T.soft || S.clear) CP.sweep(S); else { S.over = true; S.ev.push({ k: 'over' }); } }
};
CP.merge = function (S, a, b) {
  const big = a.r >= b.r ? a : b, sm = big === a ? b : a, ma = big.r * big.r, mb = sm.r * sm.r, was = big.m, m = big.m | sm.m, n = CP.bits(m), dup = m === was;
  S.balls.splice(S.balls.indexOf(sm), 1); big.x = (big.x * ma + sm.x * mb) / (ma + mb); big.y = (big.y * ma + sm.y * mb) / (ma + mb); big.px = big.x; big.py = big.y; big.m = m; big.tr = CP.R[n]; big.vx *= .4; big.vy *= .4; big.hi = 0; big.sq = .8;
  S.combo = S.t - S.comboT < 1.6 ? S.combo + 1 : 1; S.comboT = S.t; const pt = (dup ? 5 : n * 10) * S.combo; S.score += pt;
  const first = (a.mine && S.t - a.born < 1.6) || (b.mine && S.t - b.born < 1.6); a.mine = b.mine = false;
  S.ev.push({ k: 'merge', b: big, n, pt, dup, first, combo: S.combo });
  if (n === 4) big.pop = S.t + .42;
};
CP.burst = function (S, b) {
  S.balls.splice(S.balls.indexOf(b), 1); const pt = 50 * S.combo; S.score += pt; S.done.push(b.id); S.act = S.act.filter(x => x !== b.id); delete S.bag[b.id];
  // 터진 학설의 남은 조각도 함께 사라진다(든 것 · 다음 것이 그 학설이면 새로 뽑는다)
  S.balls.filter(x => x.id === b.id).forEach(x => { S.balls.splice(S.balls.indexOf(x), 1); S.ev.push({ k: 'gone', b: x }); });
  for (const o of S.balls) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 190) { const f = (190 - d) * 1.9; o.vx += dx / d * f; o.vy += dy / d * f - 40; } }
  CP.enter(S); if (S.act.length < S.T.n) CP.enter(S); if (S.cur && S.cur.id === b.id) S.cur = CP.draw(S); if (S.nxt && S.nxt.id === b.id) S.nxt = CP.draw(S);
  S.ev.push({ k: 'burst', b, id: b.id, pt, combo: S.combo }); if (!S.clear && S.done.length >= S.T.goal) { S.clear = true; S.ev.push({ k: 'clear' }); }
};
// 넘치면 맨 위의 셋을 치운다(입문 · 다 채운 뒤)
CP.sweep = function (S) { const top = S.balls.slice().sort((a, b) => a.y - b.y).slice(0, 3); top.forEach(b => { S.balls.splice(S.balls.indexOf(b), 1); }); S.ev.push({ k: 'sweep', n: top.length, top }); S.balls.forEach(b => { b.hi = 0; }); };
// 짝: 단지에서 같은 학설
CP.mates = (S, id) => S.balls.filter(b => b.id === id && !b.pop);
})(typeof globalThis !== 'undefined' ? globalThis : this);
