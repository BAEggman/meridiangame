#!/usr/bin/env node
/* 살아 있는 활자 — 보통(2) · 어려움(3) 판을 짓는다.   node harden.cjs [초] [판 …]  →  src/hard.js      (판: a5 는 두 단 모두, a53 은 a5 의 어려움만)
   쉬움(levels*.js)의 판에서 맞출 문장에 박혀 있던 쇠 활자를 몇 개 뽑아 나무 활자로 바닥에 흩고, 시험의 틀린 보기로 나올 법한 헷갈리는 글자를 섞는다.
   아무렇게나 여럿 지어 보고, 실제로 풀리는 것 가운데 뽑은 글자가 많고 길이 긴 것을 남긴다. 판마다 풀이(sol)를 함께 적어 두고 test/hard.cjs 가 그대로 풀리는지 본다. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), WT = require('worker_threads');
const box = vm.createContext({ console }); for (const f of require('./test/src.cjs')) if (f !== 'hard') vm.runInContext(fs.readFileSync(path.join(__dirname, 'src', f + '.js'), 'utf8'), box, { filename: f });
const HW = box.HW, OUT = process.env.OUT || path.join(__dirname, 'src/hard.js');
const NEAR = HW.KIN, DULL = HW.DULL;
let seed = 1; const rnd = n => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); }, pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 풀이 찾기: 「미는 것」 하나를 한 수로 본다. 밀지 않고 걸어갈 수 있는 데를 다 돌아보고, 활자가 갈 자리까지 밀어야 하는 거리(다른 활자는 없는 셈 치고)가 줄어드는 수부터 본다. 걸음은 모두 진짜 규칙(HW.step)으로 간다
// 처음 말고 다른 데서 떠나려면 from(그때의 상태), 푸는 것 말고 다른 데까지 가려면 fin(상태) 을 준다
function seek(L, tgt, max, from, fin) {
  const memo = new Map(), eff = t => { const k = String.fromCharCode.apply(null, t.map(c => c + 200)); let e = memo.get(k); if (!e) memo.set(k, e = HW.read(L, t).E); return e; };
  const W = L.W, N = W * L.H, fx = new Set(L.t0.filter((c, i) => L.fix[i] || c < 0).map(c => c < 0 ? -1 - c : c)), stand = c => c >= 0 && !L.wall[c] && !L.solid[c] && !fx.has(c), lay = c => stand(c) && L.tube[c] < 0 && L.gate[c] < 0 && c !== L.sea;
  const far = new Map(tgt.map(([c]) => { const d = new Array(N).fill(99); d[c] = 0; const q = [c]; for (let n = 0; n < q.length; n++) for (const m of 'LRUD') { const p = HW.next(L, q[n], m); if (!lay(p) || d[p] < 99 || !stand(HW.next(L, p, m))) continue; d[p] = d[q[n]] + 1; q.push(p); } return [c, d]; }));
  const runny = w => L.run && L.run.indexOf(w) >= 0, h = t => { let v = 0; for (const [c, w] of tgt) { let m = 99; for (let i = 0; i < L.w.length; i++) if (L.w[i] === w && !L.fix[i] && i !== L.selfI && t[i] >= 0) { const d = t[i] === c ? 0 : runny(w) ? 3 : far.get(c)[t[i]]; if (d < m) m = d; } if (m >= 99) return -1; if (m) v += 2 + m; } return v; };
  const self = L.selfI, tk = s => s.t.map((c, i) => i === self ? '' : c).join() + '|' + s.o.join(), buckets = [], put = (f, x) => { (buckets[f] = buckets[f] || []).push(x); }, seen = new Set(), s0 = from || HW.start(L), h0 = h(s0.t); if (h0 < 0) return null; put(h0 * 2, { s: s0, path: '', n: 0 });
  let left = max;
  for (let f = 0; f < buckets.length && left > 0; f++) while (buckets[f] && buckets[f].length && left > 0) {
    const x = buckets[f].pop(), q = [[x.s, x.path]], at = new Set([x.s.me + '.' + x.s.p.length]), base = tk(x.s), out = []; let low = f, reg = N, won = null, extra = h(x.s.t) ? 0 : 40;
    // 밀지 않고 걷는다. 활자가 다 제자리면 방울이 찰 때까지 더 걸어 본다
    for (let n = 0; n < q.length && !won && n < (extra ? 900 : 5000); n++) { const [s, p] = q[n]; if (s.me < reg) reg = s.me; const E = eff(s.t);
      for (const d of 'LRUD') { left--; const r = HW.step(L, s, d, E, eff); if (!r || r.S.gone) continue; if (fin ? fin(r.S) : r.ev.win) { won = p + d; break; } if (r.ev.push.length || r.ev.clot.length || r.ev.cast) { out.push([r.S, p + d]); continue; } const k = r.S.me + '.' + r.S.p.length + (extra ? '.' + r.S.got.join() + r.S.d.map(a => a.join('')).join() : ''); if (at.has(k)) continue; at.add(k); q.push([r.S, p + d]); } }
    if (won) return won; const key = base + '|' + reg; if (seen.has(key)) continue; seen.add(key); if (x.n > 40) continue;
    for (const [s, p] of out) { const v = h(s.t); if (v < 0 || p.length > 100) continue; const g = v * 2 + x.n + 1; put(g, { s, path: p, n: x.n + 1 }); if (g < low) low = g; }
    if (low < f) f = low;
  }
  return null;
}
// 풀이에서 헛걸음을 덜어 낸다: 몇 걸음을 빼도 풀리면 뺀다
function trim(L, sol) { for (let more = true; more;) { more = false; for (let n = 6; n > 0; n--) for (let i = 0; i + n <= sol.length; i++) { const t = sol.slice(0, i) + sol.slice(i + n), p = HW.play(L, t); if (p.ok && p.win) { sol = t; more = true; } } } const s = HW.play(L, sol); for (let i = 0; i < s.states.length; i++) if (HW.won(L, s.states[i])) return sol.slice(0, i); return sol; }

// 내가 걸어서 갈 수 있는 바닥(문은 언젠가 열린다고 친다). 못 가는 데에 바닥을 늘리거나 활자를 놓지 않는다
const floor = (L, c) => c >= 0 && !L.wall[c] && !L.solid[c] && L.tube[c] < 0;
function reach(L) { const s = new Set([L.me0]), q = [L.me0]; while (q.length) { const c = q.shift(); for (const d of 'LRUD') { const n = HW.next(L, c, d); if (floor(L, n) && !s.has(n)) { s.add(n); q.push(n); } } } return s; }
const dead = L => { const s = reach(L); let n = 0; for (let c = 0; c < L.W * L.H; c++) if (floor(L, c) && !s.has(c)) n++; return n; };
// 판을 넓힌 꼴들: 단마다 한 줄씩 위 · 아래 · 왼쪽 · 오른쪽에 바닥을 더한다(가로 11 · 세로 8 을 안 넘긴다). 문도 氣海도 어혈도 없는 판은 벽이 그저 채운 것이라, 벽을 다 튼 꼴도 넣는다.
// 쉬움의 풀이가 그대로 통하는 꼴만 쓴다: 그 풀이의 끝이 곧 활자마다 가야 할 자리다
function shapes(L, tier) {
  const m0 = L.map.map(r => r.trim().split(/\s+/)), P0 = HW.parse(Object.assign({}, L)), d0 = dead(P0), out = [], seen = new Set(), bare = !P0.gates.length && P0.sea < 0 && !P0.o0.length && m0.some(r => r.indexOf('#') >= 0);
  const go = (m, dx, dy, n) => {
    const key = m.map(r => r.join(' ')).join('/'); if (seen.has(key)) return; seen.add(key); const W = m[0].length, H = m.length, dot = n => Array(n).fill('.');
    for (const wall of bare ? [0, 1] : [0]) {
      const v = Object.assign({}, L, { map: m.map(r => r.map(c => wall && c === '#' ? '.' : c).join(' ')), tubes: (L.tubes || []).map(T => Object.assign({}, T, { at: [T.at[0] + dx, T.at[1] + dy] })) }); let P; try { P = HW.parse(Object.assign({}, v)); } catch (e) { continue; } const end = HW.play(P, L.sol); if (end.ok && end.win && dead(P) <= d0) out.push({ L0: v, P, end, wall, n });
    }
    if (n >= tier) return; if (H < 8) { go(m.concat([dot(W)]), dx, dy, n + 1); go([dot(W)].concat(m), dx, dy + 1, n + 1); } if (W < 11) { go(m.map(r => r.concat('.')), dx, dy, n + 1); go(m.map(r => ['.'].concat(r)), dx + 1, dy, n + 1); }
  };
  go(m0, 0, 0, 0); const most = Math.max(...out.map(v => v.n)); return out.filter(v => v.n === most).map(v => {
    const { P, end } = v, W = P.W, on = HW.read(P, end.s.t).on, rows = v.L0.map.map(r => r.trim().split(/\s+/)), ch = c => rows[Math.floor(c / W)][c % W], must = L.ask.filter(s => on.some(r => r.s === s)), cells = new Set(), pre = new Map(), at0 = new Set(HW.read(P, P.t0).on.map(r => r.s));
    // 맞출 문장의 글자가 끝에 서 있을 자리. 내가 글자가 되어 잠깐 섰던 문장도, 활자가 끝까지 그 자리에 있으면 넣는다. pre = 맞출 문장이 아닌데 도중에 한 번 서야 하는 문장의 자리(得神者昌)
    end.states.forEach(q => HW.read(P, q.t).on.forEach(r => { if (L.ask.indexOf(r.s) >= 0) r.ids.forEach((i, k) => { if (i !== P.selfI && end.s.t[i] === r.cells[k]) cells.add(r.cells[k]); }); else if (!at0.has(r.s) && !on.some(z => z.s === r.s)) pre.set(r.s, r.ids.map((i, k) => [r.cells[k], P.w[i], i]).filter(a => !P.fix[a[2]] && a[2] !== P.selfI).map(a => [a[0], a[1]])); }));
    const fixed = [...cells].filter(c => { const [t, f] = Array.from(ch(c)); return f === '*' && t !== '⇒' && t !== '⇓'; }), base = P.w.map((w, i) => [end.s.t[i], w, i]).filter(a => !P.fix[a[2]] && P.t0[a[2]] >= 0 && a[2] !== P.selfI && (cells.has(a[0]) || on.some(r => r.cells.indexOf(a[0]) >= 0) || P.homes.some(h => h.c === a[0]))).map(a => [a[0], a[1]]);
    return Object.assign(v, { W, near: reach(P), rows, ch, must, fixed, base, pre: [...pre.values()].flat(), was: HW.read(P, P.t0).bad.map(r => r.s), n0: P.w.filter((w, i) => !P.fix[i] && i !== P.selfI).length, tubeAt: new Set(P.tubes.flatMap(T => T.cells.concat([T.pot, T.end]))) });
  });
}
function build(id, tier, secs, from) {
  const id0 = HW.LEVELS.find(l => l.id === id), all = shapes(id0, tier), len = id0.ask.join('').length, same = HW.LEVELS.filter(l => l.id[0] === id[0]).flatMap(l => l.ask).join(''), t0 = Date.now(); let best = null, tries = 0, hit = 0;
  const wantOut = tier === 2 ? Math.max(1, Math.min(2, Math.round(len * .16))) : Math.max(2, Math.min(4, Math.round(len * .32))), wantBad = tier === 2 ? 1 : 2;
  const rate = (out, bad, n, wall) => out * 14 + bad * 5 - wall * 6 + Math.min(n, tier === 2 ? 40 : 60) * .4 - Math.max(0, n - (tier === 2 ? 45 : 70)) * .6, goal = must => (id0.goal || []).concat(must.map(s => '文' + s)), stars = m => m.join(' ').split('*').length;
  // 어려움은 이미 지은 보통의 판에 헷갈리는 활자를 하나 더 놓은 것에서 시작한다(풀이의 길을 안 막는 자리에). 좁아서 더 못 뽑는 판이 보통보다 쉬워지지 않는다
  if (from) for (let i = 0; i < 200 && !best; i++) {
    const L0 = Object.assign({}, id0, { tubes: (id0.tubes || []).map((T, k) => Object.assign({}, T, { at: from.at[k] })) }), of = map => HW.parse(Object.assign({}, L0, { map, must: from.must, goal: goal(from.must) })), P = of(from.map), near = reach(P), m = from.map.map(r => r.trim().split(/\s+/)), have = new Set(P.w), W = P.W; if (dead(P) > dead(HW.parse(Object.assign({}, id0)))) break;
    const c = pick([...near].filter(c => m[Math.floor(c / W)][c % W] === '.' && c % W > 0 && c % W < W - 1)), w = shuffle(Array.from(NEAR.filter(g => id0.ask.some(s => Array.from(s).some(x => g.indexOf(x) >= 0))).join(''))).find(x => HW.RD[x] && !have.has(x) && !DULL.has(x)); if (c === undefined || !w) continue; m[Math.floor(c / W)][c % W] = w;
    const map = m.map(r => r.join(' ')), L = of(map), p = HW.play(L, from.sol), out = stars(id0.map) - stars(map); if (!p.ok || !p.win || HW.read(L, L.t0).bad.length > HW.read(P, P.t0).bad.length) continue; best = { score: rate(out, 2, from.sol.length, 0), map, sol: from.sol, out, bad: 2, tubes: L0.tubes, must: from.must, L0, n: P.w.filter((w, i) => !P.fix[i] && i !== P.selfI).length + 1 };
  }
  while (Date.now() - t0 < secs * 1000) {
    tries++; const V = pick(all), { L0, P, W, rows, ch, must, fixed, base } = V, loose = id0.ask.filter(s => must.indexOf(s) < 0), late = (Date.now() - t0) / (secs * 1000), out = Math.max(0, Math.min(fixed.length, wantOut, late > .3 && (!best || best.out < wantOut - 1) ? (best ? best.out + rnd(3) : rnd(wantOut + 1)) : wantOut - (rnd(3) ? 0 : 1))), nbad = Math.max(out ? 0 : 1, wantBad - (late > .5 && !best ? rnd(2) : 0));
    // 뽑을 글자: 활자를 밀어 넣을 수 있게, 빈 바닥(또는 이미 뽑은 자리 · 나무 활자의 자리)에 닿은 것부터 고른다. 뜻이 있는 글자를 넷에 셋은 먼저
    const m = rows.map(r => r.slice()), gone = new Set(base.map(a => a[0])), src = [], N = W * rows.length, bare = c => c >= 0 && c < N && (gone.has(c) || (P.fix[P.t0.indexOf(c)] !== true && !P.wall[c] && !P.solid[c] && P.tube[c] < 0));
    for (let i = 0; i < out; i++) { const can = fixed.filter(c => src.indexOf(c) < 0 && 'LRUD'.split('').some(d => bare(HW.next(P, c, d)))), rich = can.filter(c => !DULL.has(ch(c)[0])), c = pick(rich.length && rnd(4) ? rich : can); if (c === undefined) break; src.push(c); gone.add(c); }
    if (out && !src.length) continue; const chars = src.map(c => ch(c)[0]), tgt = base.concat(src.map(c => [c, ch(c)[0]])); src.forEach(c => { m[Math.floor(c / W)][c % W] = '.'; });
    const have = new Set(P.w.filter((w, i) => !P.fix[i]).concat(chars)), askc = chars.concat(base.map(a => a[1])), bads = [];
    for (let i = 0; i < nbad; i++) { const w = pick(askc.length ? askc : Array.from(id0.ask[0])), g = NEAR.filter(x => x.indexOf(w) >= 0).join('') || same, c = shuffle(Array.from(g)).concat(shuffle(Array.from(same))).find(x => HW.RD[x] && !have.has(x) && !DULL.has(x)); if (c) { have.add(c); bads.push(c); } }
    const free = []; m.forEach((r, y) => r.forEach((c, x) => { const q = y * W + x; if (c === '.' && !tgt.some(a => a[0] === q) && !V.tubeAt.has(q) && V.near.has(q) && x > 0 && x < W - 1) free.push(q); }));
    const put = shuffle(free); if (put.length < chars.length + bads.length + 3) continue; chars.concat(bads).forEach((w, i) => { m[Math.floor(put[i] / W)][put[i] % W] = w; });
    const lv = Object.assign({}, L0, { map: m.map(r => r.join(' ')), must, goal: goal(must) }); let L; try { L = HW.parse(lv); } catch (e) { continue; }
    const first = HW.read(L, L.t0); if (first.on.some(r => id0.ask.indexOf(r.s) >= 0) || first.bad.some(r => V.was.indexOf(r.s) < 0)) continue;
    const max = late > .4 && (!best || best.out < wantOut - 1) ? 2e5 : 8e4; let sol = null;
    if (V.pre.length) { const one = seek(L, V.pre, max, null, s => L.tubes.every((T, k) => s.got[k] >= T.need)), two = one && seek(L, tgt, max, HW.play(L, one).s); sol = two && one + two; } else sol = seek(L, tgt, max); if (!sol) continue; sol = trim(L, sol); const lit = HW.play(L, sol).lit; if (!id0.ask.every(s => lit.indexOf(s) >= 0)) continue;
    const score = rate(src.length, bads.length, sol.length, V.wall); if (best && score <= best.score) { hit++; continue; }
    // 끝에 서 있지 않아도 되는 문장(내가 글자인 판)은 그 문장 없이는 안 풀려야 한다
    if (loose.some(s => HW.solve(L, { ban: [s], max: 2.5e5 }).path !== null)) continue;
    hit++; best = { score, map: lv.map, sol, out: src.length, bad: bads.length, tubes: L0.tubes, must, L0, n: V.n0 + src.length + bads.length };
  }
  if (best) { const r = HW.solve(HW.parse(Object.assign({}, best.L0, { map: best.map, must: best.must, goal: goal(best.must) })), { max: 2.5e5 }); if (r.path !== null) { best.sol = r.path; best.opt = 1; } delete best.L0; }
  return { id, tier, best, tries, hit };
}
if (!WT.isMainThread) WT.parentPort.on('message', j => { seed = (j.id.charCodeAt(0) * 977 + j.id.charCodeAt(1) * 31 + j.tier * 7 + (j.seed || 0)) >>> 0; WT.parentPort.postMessage(build(j.id, j.tier, j.secs, j.from)); });
else (async () => {
  const secs = +process.argv[2] || 60, only = process.argv.slice(3), jobs = []; for (const L of HW.LEVELS) for (const t of [2, 3]) if (!only.length || only.indexOf(L.id) >= 0 || only.indexOf(L.id + t) >= 0) jobs.push({ id: L.id, tier: t, secs, seed: +process.env.SEED || 0 });
  if (fs.existsSync(OUT)) vm.runInContext(fs.readFileSync(OUT, 'utf8'), box); const H = HW.HARD || {};
  const write = () => fs.writeFileSync(OUT, `/* 살아 있는 활자 — 보통(2) · 어려움(3)의 판. harden.cjs 가 지은 것이니 손으로 고치지 않는다(지도 · 풀이 · 끝에 서 있어야 하는 문장 · opt 1 이면 풀이가 가장 짧은 길) */\n(function (root) {\n  'use strict';\n  root.HW.HARD = {\n${HW.LEVELS.filter(L => H[L.id]).map(L => `    ${L.id}: {${[2, 3].filter(t => H[L.id][t]).map(t => { const b = H[L.id][t]; return `\n      ${t}: { map: [${b.map.map(r => `'${r}'`).join(', ')}],\n        sol: '${b.sol}', at: ${JSON.stringify(b.at || (b.tubes || []).map(T => T.at))}, must: [${b.must.map(s => `'${s}'`).join(', ')}]${b.opt ? ', opt: 1' : ''} },`; }).join('')}\n    },`).join('\n')}\n  };\n})(typeof globalThis !== 'undefined' ? globalThis : this);\n`);
  await Promise.all([0, 1, 2, 3].map(() => new Promise(res => { const w = new WT.Worker(__filename), next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return res(); } const two = j.tier === 3 && (H[j.id] || {})[2]; if (two) j.from = { map: two.map, sol: two.sol, must: two.must, at: two.at || (two.tubes || []).map(T => T.at) }; w.postMessage(j); }; w.on('error', e => { console.log('오류', e.stack); res(); }); w.on('message', r => { const b = r.best; console.log(r.id, r.tier, b ? `뽑음 ${b.out} 섞음 ${b.bad} 활자 ${b.n} 걸음 ${b.sol.length}${b.opt ? '*' : ''}` : '못 지음', `(지은 것 ${r.tries} · 풀린 것 ${r.hit})`); if (b) { (H[r.id] = H[r.id] || {})[r.tier] = b; write(); } next(); }); next(); })));
})();
