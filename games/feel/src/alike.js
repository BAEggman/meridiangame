/* 손에 비슷하게 닿을 짝을 셈한다 — 떨림을 모터에 넣었다 치고(빠른 모터는 9ms, 굼뜬 모터는 45ms 늦게 따라온다) 두 떨림이 얼마나 겹치는지 견준다.
     ALIKE.gap(가, 나)  0 똑같다 ~ 1 아주 다르다      ALIKE.pairs([[이름, 떨림], …], 늦음)  비슷한 짝의 이름들
   떨림은 GR.motor(악보) 나 GR.motorSteps(옛 표) 가 돌려준 것. 사람 손으로 잰 값이 아니라 어림이다. 진짜 답은 「가리고 맞히기」가 낸다. */
const ALIKE = (() => {
  const DT = 2, NEAR = .42, FAST = 9, SLOW = 45;
  // 모터가 늦게 따라오는 것을 넣은 두 줄(가벼운 모터 · 묵직한 모터), 2ms 마다
  const felt = (m, tau) => { const n = m.n * 8 + 80, w = new Float32Array(n), h = new Float32Array(n), k = 1 - Math.exp(-DT / tau); let a = 0, b = 0; for (let i = 0; i < n; i++) { const j = i >> 3; a += ((j < m.n ? m.w[j] : 0) - a) * k; b += ((j < m.n ? m.h[j] : 0) - b) * k; w[i] = a; h[i] = b; } return { w, h, n }; };
  // 겹치지 않는 만큼 ÷ 둘을 합친 만큼. 16ms 앞뒤로 밀어 보고 가장 잘 겹치는 자리를 쓴다
  const gap = (p, q) => { let best = 9; for (const sh of [-8, 0, 8]) { const n = Math.max(p.n, q.n); let d = 0, m = 0; for (let i = 0; i < n; i++) { const a = i < p.n ? p.w[i] : 0, c = i < p.n ? p.h[i] : 0, j = i + sh, b = j >= 0 && j < q.n ? q.w[j] : 0, e = j >= 0 && j < q.n ? q.h[j] : 0; d += Math.abs(a - b) + Math.abs(c - e); m += Math.max(a, b) + Math.max(c, e); } best = Math.min(best, m ? d / m : 0); } return best; };
  const pairs = (list, tau) => { const f = list.map(([name, m]) => [name, felt(m, tau)]), out = []; for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (gap(f[i][1], f[j][1]) < NEAR) out.push([f[i][0], f[j][0]]); return out; };
  return { felt, gap, pairs, FAST, SLOW, NEAR };
})();
