// 약령시 화투 — 약재 장부로 패를 고르는 셈(YK.needOf · buildDeck · lean)이 무엇을 바꾸는지 재 본다.
//   node test/learn.cjs [사람 수 16] [판 수 300]
// 1. 안 배우는 사람: 약재의 75% 만 아는 채로 머무는 사람 앞에 모르는 약재가 얼마나 더 오는가(가장 나쁜 경우의 어려움).
// 2. 배우는 사람: 답이 뜬 약재를 조금씩 알게 되는 사람이 약재 350 · 380가지를 알기까지 몇 판이 걸리는가.
//    셈 셋을 견준다: 안 씀(기록을 안 봄) · 예전(틀림 − 맞힘 ÷ 2 만 봄 · 2026-12-24 까지의 셈) · 새것(장부 다섯 칸 + 내 앞에 놓기).
// 사람을 흉내 낸 것일 뿐이다. 숫자는 셈끼리 견주는 데만 쓴다.
const fs = require('fs'), path = require('path');
require('../src/core.js');
const YK = globalThis.YK, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
const PEOPLE = +process.argv[2] || 16, ROUNDS = +process.argv[3] || 300;
const nm = c => D.herbs[c].h, ALL = D.herbs.length;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  ✗ ' + m); } };

// ---------- 1. 안 배우는 사람 ----------
function still(n, f, rounds) {
  const known = new Set(D.herbs.map((h, i) => i).filter(i => YK.hash(777, i) < f));
  const need = {}; D.herbs.forEach((h, i) => { need[h.h] = known.has(i) ? -.35 : .4; });      // 아는 약재는 막 혼자 이었고, 모르는 약재는 한 번 깔렸는데 못 이었다고 본다
  const mind = c => known.has(c), out = {};
  [['안 씀', {}], ['고르기만', { need, lean: 0 }], ['새것', { need }]].forEach(([label, opt]) => {
    const st = { deck: 0, front: 0, size: 0, pairs: 0, weak: 0, win: 0 };
    for (let i = 0; i < rounds; i++) {
      const o = Object.assign({ taste: 0, players: n, first: i % n, mind, six: i % 6 }, opt), seed = 31000 + i * 13;
      const S0 = YK.newRound(D, seed, o), mine = S0.hands[0], front = mine.concat(S0.floor);
      st.deck += S0.sets.reduce((a, s) => a + s.cards.filter(c => !known.has(c)).length, 0);
      st.front += front.filter(c => !known.has(c)).length; st.size = front.length;
      mine.forEach(c => { const m = S0.floor.filter(t => S0.gOf[t] === S0.gOf[c]); if (m.length) { st.pairs++; if (!known.has(c) || m.some(t => !known.has(t))) st.weak++; } });
      if (YK.autoRound(D, seed, o).winner === 0) st.win++;
    }
    out[label] = { deck: st.deck / rounds, front: st.front / rounds, size: st.size, pairs: st.pairs / rounds, weak: st.weak / rounds, win: st.win / rounds * 100 };
  });
  return { unknown: ALL - known.size, out };
}
console.log('1. 안 배우는 사람(약재의 75% 만 앎 · 600판)');
for (const n of [2, 4]) {
  const r = still(n, .75, 600);
  console.log(`  ${n === 2 ? '둘이' : '넷이'} · 모르는 약재 ${r.unknown}가지`);
  for (const k in r.out) { const o = r.out[k]; console.log(`    ${k.padEnd(5)} 48장 가운데 모르는 약재 ${o.deck.toFixed(1)}장 · 내 앞 ${o.size}장 가운데 ${o.front.toFixed(1)}장 · 처음부터 이을 수 있는 짝 ${o.pairs.toFixed(1)}쌍(모르는 약재가 낀 것 ${o.weak.toFixed(1)}) · 이긴 판 ${o.win.toFixed(0)}%`); }
  ok(r.out['새것'].front > r.out['안 씀'].front * 1.5 && r.out['새것'].weak > r.out['고르기만'].weak, `${n}명: 모르는 약재가 내 앞에, 짝과 함께 더 와야 한다`);
}

// ---------- 2. 배우는 사람 ----------
// 이름표 판이라 바닥 패의 약군은 보인다: 손패(와 뒤집힌 패)의 약군만 알면 잇는다. 족보(띠 · 光)는 반쯤 안다.
// 배움: 내가 이었거나 놓쳐서 답이 뜬 약재는 pa 의 확률로, 바닥에 이름표와 함께 깔려 있었거나 남이 먹어 이름이 불린 약재는 pp 의 확률로 알게 된다.
// 하루 스무 판(한 판 4분). 장부는 화면(app.js)과 같은 식으로 적는다.
function person(arm, pid, o) {
  const rnd = YK.rng(9000 + pid * 101), mem = new Set(D.herbs.map((h, i) => i).filter(i => YK.hash(555 + pid, i) < o.f));
  const it = {}, led = k => it[k] || (it[k] = [0, 0, 0, 0, 0]), marks = [];
  let now = 30000000;
  for (let r = 0; r < ROUNDS; r++) {
    now += r && r % 20 === 0 ? 1440 - 76 : 4;
    let need;
    if (arm === '예전') { need = {}; for (const k in it) { const d = it[k][1] - it[k][0] * .5; if (d > 0) need[k] = d; } }
    else if (arm === '새것') { need = {}; for (const k in it) { const v = YK.needOf(it[k], now); if (v) need[k] = v; } }
    let S = null;
    const mind = (c, kind) => kind === 1 ? mem.has(c) || (S && S.floor.includes(c)) : YK.hash(4242 + pid, c) < .5;
    const opt = { taste: 0, players: o.n, first: r % o.n, six: r % 6, mind, need }; if (arm === '예전') opt.lean = 0;
    S = YK.newRound(D, 50000 + pid * 7919 + r * 13, opt);
    const met = new Set(), wr = new Set(), shown = new Set(), seen = new Set();
    let guard = 0;
    while (!S.over && guard++ < 300) {
      const w = S.turn;
      if (w === 0) { S.hands[0].forEach(c => met.add(c)); S.floor.forEach(c => { met.add(c); seen.add(c); }); if (S.phase === 'flip') met.add(S.flip); }
      if (S.phase === 'go') { YK.decide(S, w, YK.aiGo(S, w)); continue; }
      let res;
      if (S.phase === 'play') { const m = YK.aiPlay(S, w); res = YK.play(S, w, m.card, m.target); } else res = YK.resolve(S, w, YK.aiFlip(S, w));
      if (w !== 0) { res.took.forEach(c => seen.add(c)); continue; }
      if (res.took.length) { res.took.slice(0, 2).forEach(c => { const x = led(nm(c)); x[0]++; x[4] = now; }); res.took.forEach(c => shown.add(c)); }
      else if (res.could.length || res.also.length) { led(nm(res.card))[1]++; wr.add(res.card); shown.add(res.card); res.could.forEach(c => shown.add(c)); }
    }
    const mine = new Set(S.piles[0]);
    met.forEach(c => { if (!mine.has(c) && !wr.has(c)) led(nm(c))[3]++; });
    shown.forEach(c => { if (rnd() < o.pa) mem.add(c); });
    seen.forEach(c => { if (!shown.has(c) && rnd() < o.pp) mem.add(c); });
    marks.push({ know: mem.size, solo: Object.keys(it).filter(k => it[k][0] > 0).length, win: S.winner === 0 ? 1 : 0, focus: S.focus.length });
  }
  return marks;
}
const at = [20, 40, 60, 100, 150, 200, 300].filter(x => x <= ROUNDS);
function learners(title, o) {
  console.log(`\n2. 배우는 사람 · ${title} (${PEOPLE}명 × ${ROUNDS}판 · 처음에 ${o.f * 100}% 앎 · 답이 뜨면 ${o.pa * 100}% · 이름표만 보면 ${o.pp * 100}% 로 배움)`);
  const got = {};
  for (const arm of ['안 씀', '예전', '새것']) {
    const all = []; for (let p = 0; p < PEOPLE; p++) all.push(person(arm, p, o));
    const avg = (i, k) => all.reduce((a, m) => a + m[i][k], 0) / PEOPLE;
    const span = (a, b, k) => all.reduce((s, m) => s + m.slice(a, b).reduce((x, y) => x + y[k], 0), 0) / PEOPLE / (b - a);
    const reach = n => { const xs = all.map(m => { const i = m.findIndex(x => x.know >= n); return i < 0 ? Infinity : i + 1; }).sort((a, b) => a - b); return xs[Math.floor(xs.length / 2)]; };
    const say = x => x === Infinity ? '못 감' : x + '판';
    got[arm] = { r350: reach(350), r380: reach(380), end: avg(ROUNDS - 1, 'know'), win: span(0, ROUNDS, 'win') * 100 };
    console.log(`  ${arm}`);
    console.log('    판          ' + at.map(x => String(x).padStart(6)).join(''));
    console.log('    아는 약재    ' + at.map(x => avg(x - 1, 'know').toFixed(0).padStart(6)).join(''));
    console.log('    혼자 이어 본 ' + at.map(x => avg(x - 1, 'solo').toFixed(0).padStart(6)).join(''));
    console.log('    이긴 판의 몫 ' + at.map((x, i) => ((span(i ? at[i - 1] : 0, x, 'win') * 100).toFixed(0) + '%').padStart(6)).join(''));
    console.log(`    약재 350가지를 알기까지 ${say(got[arm].r350)} · 380가지 ${say(got[arm].r380)} · 내 앞에 놓은 장 수 판당 ${span(0, ROUNDS, 'focus').toFixed(2)} · 이긴 판 ${got[arm].win.toFixed(0)}%`);
  }
  return got;
}
const a = learners('둘이', { n: 2, f: .5, pa: .5, pp: .05 });
const b = learners('둘이 · 더디게 배우는 사람', { n: 2, f: .25, pa: .25, pp: .02 });
const c = learners('넷이', { n: 4, f: .5, pa: .5, pp: .05 });
if (PEOPLE >= 8 && ROUNDS >= 300) [a, b, c].forEach((g, i) => {
  ok(g['새것'].r350 < g['안 씀'].r350 && g['새것'].r350 < g['예전'].r350, `갈래 ${i + 1}: 새 셈이 약재 350가지에 가장 먼저 가야 한다`);
  ok(g['새것'].end > g['안 씀'].end, `갈래 ${i + 1}: 새 셈이 끝에 아는 약재가 더 많아야 한다`);
  ok(g['새것'].win > g['안 씀'].win - 8, `갈래 ${i + 1}: 배우는 사람이 이기는 몫이 크게 줄지 않아야 한다`);
});
console.log(bad ? `\nlearn 실패 ${bad}` : '\nlearn ok');
process.exit(bad ? 1 : 0);
