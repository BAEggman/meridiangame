// 약령시 화투 — 자리(난전 … 감영)마다 얼마나 어려운지 잰다.
//   node test/rooms.cjs [판 수 400] [사람 수 2]
// 잣대: 「반을 이기려면 약재를 얼마나 알아야 하나」 = 가상 플레이어가 이긴 판과 진 판이 같아지는 아는 정도.
//   가상 플레이어 둘을 본다: 잘 두는 사람(수를 늘 읽음 · 꾀 1)과 대충 두는 사람(가장 큰 것을 먹고 아무 패나 버림 · 꾀 0).
// 바라는 모양: 자리가 오를수록 어려워지되 오르는 폭은 점점 줄고(로그 곡선), 마지막 자리는 거의 다 알아야 반을 이긴다.
// 사람을 흉내 낸 것일 뿐이다. YK.ROOMS 의 k(아는 정도) · w(꾀)를 고치면 이 표를 다시 재서 README 에 옮긴다.
const fs = require('fs'), path = require('path');
require('../src/core.js');
const YK = globalThis.YK, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../data.json'), 'utf8'));
const N = +process.argv[2] || 400, P = +process.argv[3] || 2, KNOW = [.3, .4, .5, .6, .7, .8, .9, .95, 1];
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  ✗ ' + m); } };
function cell(room, know, wit) {
  let w = 0, l = 0, pts = 0;
  for (let i = 0; i < N; i++) {
    const S = YK.autoRound(D, 5000 + i * 7 + room * 100003, { know, know2: know, wit, room, players: P, first: i % P });
    const p = YK.payout(S);
    if (S.winner === 0) { w++; pts += p.pts; } else if (S.winner > 0) { l++; pts -= p.each[0]; }
  }
  return { w: w / N, l: l / N, pts: pts / N };
}
// 넷이 칠 때는 넷 가운데 한 명 몫(25%)을 이기는 곳을 「반」으로 본다
const edge = c => P === 2 ? c.w - c.l : c.w - 1 / P;
function even(row) {                                     // 이김 − 짐이 0 을 지나는 아는 정도(사이는 곧게 이어 가늠)
  for (let i = 0; i < KNOW.length; i++) {
    const d = edge(row[i]);
    if (d >= 0) { if (!i) return KNOW[0]; const d0 = edge(row[i - 1]); return KNOW[i - 1] + (KNOW[i] - KNOW[i - 1]) * (-d0) / (d - d0); }
  }
  return 1 - edge(row[row.length - 1]);                  // 다 알아도 반에 못 미침: 모자란 만큼을 1 에 더해 돌려준다
}
const pct = v => v > 1.08 ? '다 알아도 모자람' : v > 1 ? '100%(다 알아야 반반)' : Math.round(v * 100) + '%';
console.log(`${P === 2 ? '둘이' : '넷이'} · 자리마다 ${N}판 × 아는 정도 ${KNOW.length}가지`);
const out = {};
for (const [label, wit] of [['잘 두는 사람', 1], ['대충 두는 사람', 0]]) {
  console.log(`\n${label}(꾀 ${wit}) — 이긴 판 % / 진 판 %`);
  console.log('  ' + '자리'.padEnd(8) + KNOW.map(k => String(Math.round(k * 100)).padStart(4) + '%  ').join('') + '  반을 이기는 곳');
  out[label] = YK.ROOMS.map((r, room) => {
    const row = KNOW.map(k => cell(room, k, wit)), e = even(row);
    console.log('  ' + r.name.padEnd(8 - (r.name.length > 2 ? r.name.length - 2 : 0)) + row.map(c => (Math.round(c.w * 100) + '/' + Math.round(c.l * 100)).padStart(6) + ' ').join('') + '  ' + pct(e) + `  (다 알 때 판당 ${row[row.length - 1].pts.toFixed(1)}점)`);
    return e;
  });
}
const a = out['잘 두는 사람'].map(v => Math.min(1, v)), step = a.slice(1).map((v, i) => v - a[i]);
console.log('\n잘 두는 사람이 반을 이기는 곳: ' + a.map(pct).join(' → ') + ' · 오르는 폭 ' + step.map(v => (v * 100).toFixed(0)).join(' · '));
ok(a.every((v, i) => !i || v > a[i - 1] - .02), '자리가 오를수록 더 알아야 한다');
if (P === 2) {
  ok(step.every((v, i) => !i || v <= step[i - 1] + .04), '오르는 폭은 점점 줄어든다(로그 곡선)');
  ok(a[a.length - 1] >= .93 && a[a.length - 1] >= a[a.length - 2], '마지막 자리는 거의 다 알아야 반을 이긴다');
  ok(a[0] <= .55, '난전은 반쯤만 알아도 된다');
}
console.log(bad ? `\nrooms: ${bad}개가 바라는 모양과 다름` : '\nrooms ok');
process.exit(bad ? 1 : 0);
