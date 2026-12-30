/* 환약 단지의 소리와 떨림. 물건 소리는 ../kit/sounds.js 의 녹음(Kenney CC0), 가락은 합성. 소리와 떨림은 같은 박이다. */
'use strict';
(() => {
  const S = JU.SFX, R = JU.rec, { H, G, U, coinAt } = GR.bits;
  const tone = (A, t, f, d, dur, type, g, to) => JU.osc(A, t + d, { f, f2: to, dur, type, g, a: .006 });
  const clay = (A, t, d, g, rate) => R(A, t + d, ['wood1', 'wood2'], { g: g * .9, rate: rate || .7 }) || S.clack(A, t + d, { g, f: 700 });
  Object.assign(S, {
    grip: (A, t) => { S.paper(A, t, { g: .12 }); S.pop(A, t + .02, { f: 520, g: .1 }); },                                                     // 바꿔 들기
    dropit: (A, t) => { S.pop(A, t, { f: 460, g: .13 }); clay(A, t, .02, .2, .92); },                                                          // 손에서 놓는다
    land: (A, t, o) => { const k = o.k || .5; clay(A, t, 0, .16 + k * .34, .62 + (o.r || 0)); tone(A, t, 150 - k * 30, 0, .09, 'sine', .1 + k * .16, 82); },   // 단지 바닥 · 다른 알에 닿는다
    // 붙는다: 말랑하게 눌리는 소리 위에 가락. 모인 조각이 많을수록 · 잇달아 붙을수록 높다
    join: (A, t, o) => { const n = o.n || 2, c = Math.min(6, (o.combo || 1) - 1), f = JU.note(3 + n * 2 + c); JU.nz(A, t, { type: 'lowpass', f: 620, f2: 180, dur: .09, g: .26, q: .7 }); S.pluck(A, t + .015, { f, g: .22 + n * .03 }); S.chime(A, t + .07, { f: f * 1.5, g: .07 + n * .015, dur: .4 }); if (c > 1) S.coin(A, t + .1, { g: .14, i: c }); },
    swell: (A, t) => { tone(A, t, 196, 0, .4, 'triangle', .24, 520); JU.nz(A, t, { f: 500, f2: 2600, dur: .4, g: .15, q: .8, a: .3 }); },      // 넷이 모여 부푼다
    burst: (A, t, o) => { const k = Math.min(4, (o.combo || 1) - 1); S.stamp(A, t, { g: .62 }); S.gong(A, t + .01, { f: 196, g: .24, dur: 1.5 }); JU.nz(A, t, { f: 3400, f2: 900, dur: .3, g: .16, q: .6 }); S.run(A, t + .05, { notes: [7, 9, 11, 14].map(x => x + k), gap: .065, g: .14 }); [0, .07, .16, .24].forEach((d, i) => S.coin(A, t + .2 + d, { g: .15, i })); },
    honey: (A, t) => { tone(A, t, 420, 0, .24, 'sine', .16, 1260); S.run(A, t + .16, { notes: [10, 12, 14], gap: .05, g: .12 }); },
    order: (A, t) => { S.bell(A, t, { g: .15 }); [0, .08, .17, .3].forEach((d, i) => S.coin(A, t + .1 + d, { g: .2, i })); S.run(A, t + .12, { notes: [5, 7, 9, 12], gap: .08, g: .12 }); },
    ask: (A, t) => S.bell(A, t, { g: .07 }),
    rattle: (A, t) => { for (let i = 0; i < 9; i++) { const d = i * .066, k = Math.sin(Math.PI * (i + 1) / 10); clay(A, t, d, .24 + k * .4, .6 + (i % 3) * .12); } S.pot(A, t + .02, { g: .3, rate: .62 }); S.pot(A, t + .32, { g: .26, rate: .7 }); tone(A, t, 92, 0, .55, 'sine', .22, 60); },
    slip: (A, t) => { tone(A, t, 311, 0, .16, 'triangle', .1, 247); tone(A, t, 247, .13, .22, 'triangle', .09, 196); },                         // 놓친 짝: 낮고 짧게
    scoop: (A, t) => { S.slide(A, t, { g: .4 }); JU.nz(A, t + .1, { f: 900, f2: 300, dur: .24, g: .16, q: .7 }); S.wood(A, t + .34, { f: 420, g: .3 }); },
    full: (A, t) => { S.fan(A, t, { g: .3 }); S.gong(A, t + .06, { f: 147, g: .3, dur: 2.2 }); S.run(A, t + .1, { notes: [5, 7, 9, 12, 14, 17], gap: .09, g: .16 }); [.5, .6, .72, .86].forEach((d, i) => S.coin(A, t + d, { g: .2, i })); },
    spill: (A, t) => { S.thud(A, t, { g: .7 }); for (let i = 0; i < 6; i++) clay(A, t, .08 + i * .07 + i * i * .008, .42 - i * .05, .8 - i * .05); tone(A, t, 220, .05, .6, 'triangle', .13, 98); },
    drawer: (A, t) => { S.slide(A, t, { g: .34 }); },
  });
  const swing = []; for (let i = 0; i < 4; i++) swing.push(H(i * 147, .55 + (i % 2) * .12, { d: 22, lo: .85, pan: i % 2 ? .8 : -.8 }), G(i * 147 + 14, 110, { n: 5, a: .42, d: 4, lo: .2, wild: .8, jit: 1, pan: i % 2 ? [.8, -.2] : [-.8, .2] }));
  Object.assign(JU.FEEL, {
    grip: [H(0, .22, { d: 4, lo: .1, pan: -.6 }), H(46, .26, { d: 4, lo: .1, pan: .6 })],
    dropit: [H(0, .3, { d: 6, lo: .3 })],
    land: [H(0, .5, { d: 13, lo: .75 })],
    join2: [H(0, .5, { d: 9, lo: .45, snap: .5 }), H(58, .3, { d: 5, lo: .1 })],
    join3: [H(0, .66, { d: 11, lo: .5, snap: .6 }), H(56, .42, { d: 6, lo: .12 }), U(40, 150, { a: .2, lo: .3, env: 'down' })],
    join4: [H(0, .8, { d: 14, lo: .6, snap: .8 }), U(20, 390, { a: .42, lo: [.8, .2], env: 'up', rough: .35 })],
    burst: [H(0, 1, { d: 26, lo: .9, snap: 1 }), U(16, 420, { a: .5, lo: .95, env: 'down' }), G(40, 460, { n: 22, a: .55, d: 4, lo: .08, wild: .9, jit: 1, env: 'down', pan: 'wander' })],
    honey: [U(0, 220, { a: .4, lo: [.7, .1], env: 'bell' }), H(212, .6, { d: 6, lo: .05, snap: .7 })],
    order: [H(0, .5, { d: 7, lo: .2, snap: .6 }), ...coinAt(110, .6, -.4), ...coinAt(290, .7, .4)],
    rattle: swing,
    slip: [H(0, .4, { d: 24, lo: 1 }), H(130, .3, { d: 26, lo: 1 })],
    scoop: [G(0, 300, { n: 14, a: .42, d: 5, lo: .35, wild: .7, jit: 1, pan: [-.7, .7] }), H(340, .62, { d: 14, lo: .7, snap: .3 })],
    spill: [H(0, .9, { d: 34, lo: 1 }), G(90, 520, { n: 12, a: .5, d: 9, lo: .7, wild: .6, jit: 1, pace: 1.6, env: 'down', pan: 'wander' }), U(80, 560, { a: .4, lo: 1, env: 'down' })],
    full: [H(0, .8, { d: 14, lo: .5, snap: .8 }), ...coinAt(180, .7, -.5), ...coinAt(330, .7, .5), H(520, 1, { d: 26, lo: .85, snap: .8 }), U(530, 460, { a: .45, lo: .9, env: 'down', beat: 3.2, depth: .6 })],
  });
})();
