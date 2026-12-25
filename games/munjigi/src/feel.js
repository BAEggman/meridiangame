/* 문과 문지기에만 있는 떨림(악보 적는 법은 ../../kit/feel.js). 심장 · 맥 · 문은 묵직하게, 탈 · 쇠 · 창은 가볍게 온다. 느긋한 맥 셋과 빠른 맥 여섯은 같은 동안 뛴다(ONE) */
(function () {
  const { H, G, U, THUMP } = GR.bits;
  Object.assign(JU.FEEL, {
    clash: [H(0, .8, { d: 6, lo: .15, snap: 1, pan: -.6 }), H(14, .6, { d: 6, lo: .1, snap: 1, pan: .6 }), U(20, 430, { a: .46, lo: .04, env: 'down', beat: 11, depth: .9 })],
    heart: [U(0, 120, { a: .46, lo: 1, env: THUMP }), U(230, 84, { a: .3, lo: .85, env: THUMP })],
    calm: [0, 760, 1520].map(t => U(t, 400, { a: .56, lo: .8, env: [[0, 0], [.32, 1], [1, 0]] })),
    race: [0, 340, 680, 1020, 1360, 1700].flatMap(t => [H(t, .66, { d: 18, lo: .5, snap: .2 }), H(t + 94, .24, { d: 13, lo: .6 })]),
    unmask: [G(0, 122, { n: 8, a: .36, d: 3, lo: .05, wild: .5, pace: .8, env: 'up', pan: [-.8, .4] }), H(130, .8, { d: 16, lo: .4, snap: .7 }), U(140, 150, { a: .3, lo: .2, env: 'down' })],
    pin: [H(0, .62, { d: 6, lo: .55, snap: 1 }), H(40, .2, { d: 3, lo: 0 })],
    unlock: [H(8, .56, { d: 7, lo: .35, snap: .8, pan: -.5 }), H(78, .95, { d: 20, lo: .85, snap: .6, pan: .4 }), H(188, .34, { d: 9, lo: .7 })],
    door: [H(0, .56, { d: 24, lo: .85 }), G(110, 720, { n: 27, a: .42, d: 6, lo: [.7, .32], wild: .3, jit: .4, pace: .85, env: 'bell' }), U(100, 780, { a: .26, lo: .95, env: 'bell' })],
    slam: [H(0, 1, { d: 30, lo: .95, snap: .5 }), ...[140, 226, 304, 374, 438].map((t, i) => H(t, .62 - i * .11, { d: 7, lo: .25, snap: .3, pan: i % 2 ? .6 : -.6 }))],
    foot: [H(0, .4, { d: 18, lo: .9, pan: -.7 }), H(64, .2, { d: 9, lo: .6, pan: -.7 }), H(300, .4, { d: 18, lo: .9, pan: .7 }), H(364, .2, { d: 9, lo: .6, pan: .7 })],
  });
})();
