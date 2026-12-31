/* 사암 조각보에만 있는 소리(악기는 ../../games/kit/juice.js 의 JU.SFX). 천이 스치고 · 놓이고 · 뜯기는 소리, 침이 꽂힐 때의 오음 */
(function () {
  const S = JU.SFX, { osc, nz } = JU, TONE = [329.63, 392, 261.63, 293.66, 440];      // 角徵宮商羽 = 木火土金水
  S.lift = (A, t, o = {}) => { nz(A, t, { f: 1900, f2: 3600, dur: .075, g: (o.g || .16), q: .7, a: .015, off: .3 }); };
  S.lay = (A, t, o = {}) => { const g = o.g || .5; nz(A, t, { type: 'lowpass', f: 1500, f2: 340, dur: .085, g: g * .7, q: .5, a: .003 }); osc(A, t, { f: 172, f2: 96, glide: .05, dur: .1, g: g * .55, a: .002, drive: 1.8 }); nz(A, t + .012, { f: 3200, f2: 2100, dur: .06, g: g * .22, q: .8, a: .01, off: .5 }); };
  S.snapin = (A, t, o = {}) => S.wood(A, t, { f: 1050, g: o.g || .16 });
  // 침: 쇠가 닿는 잔소리 + 그 칸 오행의 음(보는 한 옥타브 위, 사는 제 높이)
  S.pin = (A, t, o = {}) => { const f = TONE[o.el || 0] * (o.sg > 0 ? 2 : 1); osc(A, t, { f: 4200, dur: .03, g: .035, a: .001 }); S.pluck(A, t, { f, g: o.g || .27, dur: .75 }); };
  // 뜯기: 실밥이 드르륵 터진다. n 은 지워지는 줄 수
  S.rip = (A, t, o = {}) => { const n = 7 + Math.min(3, o.n || 1) * 2, g = o.g || .26; for (let i = 0; i < n; i++) nz(A, t + i * .021, { f: 1300 + i * 210, dur: .026, g: g * (.7 + (i % 3) * .15), q: 1.3, a: .001, off: (i * .13) % 1 }); nz(A, t + n * .021, { f: 2600, f2: 900, dur: .16, g: g * .7, q: .6, a: .02, off: .4 }); };
  S.good = (A, t, o = {}) => S.run(A, t, { notes: [0, 1, 2].map(i => 5 + i * 2 + Math.min(7, o.n || 0)), gap: .07, inst: 'chime', g: o.g || .15, dur: .6 });
})();
