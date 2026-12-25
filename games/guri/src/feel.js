/* 구리 사람에만 있는 떨림(악보 적는 법은 ../../kit/feel.js). 보 · 사 · 헛침은 사암진법과 같은 결이다. 물은 알갱이로 졸졸 흐르고, 마른 대롱은 텅 하고 메아리친다 */
(function () {
  const { H, G, U, BU, XI, FLOW, BENT } = GR.bits;
  Object.assign(JU.FEEL, {
    bu: BU, xi: XI, bent: BENT, flow: FLOW,
    valve: [H(0, .26, { d: 5, lo: .6, snap: .3 }), H(64, .3, { d: 5, lo: .55, snap: .3 }), H(128, .42, { d: 6, lo: .5, snap: .7 })],
    dry: [H(0, .85, { d: 12, lo: .8, snap: .5 }), H(150, .55, { d: 12, lo: .75 }), H(292, .33, { d: 14, lo: .7 }), H(426, .18, { d: 14, lo: .65 })],
    scratch: [U(0, 110, { a: .42, lo: .2, env: 'up', rough: 1, pan: [-.6, .6] }), U(140, 120, { a: .5, lo: .2, env: 'up', rough: 1, pan: [-.6, .6] })],
    jets: [H(0, .9, { d: 24, lo: .9 }), ...[-1, -.35, .35, 1].map((pan, i) => G(70 + i * 120, 230, { n: 10, a: .5, d: 7, lo: .25, wild: .6, jit: 1, env: 'down', pan })), G(480, 940, { n: 34, a: .36, d: 9, lo: .35, wild: .8, jit: 1, env: 'down', pan: 'wander' }), U(60, 1360, { a: .34, lo: .45, env: [[0, 0], [.2, 1], [1, 0]], beat: 5, depth: .5, rough: .3 })],
    nope: [H(0, 1, { d: 40, lo: 1 }), H(260, .7, { d: 60, lo: 1 })],
  });
})();
