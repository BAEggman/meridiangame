/* 캘빈 주방에만 있는 떨림(악보 적는 법은 ../../kit/feel.js). 굽고 끓이는 동안은 잔잔하게 떨리고, 다 되면 두 번 톡 친다 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    grab: [H(0, .34, { d: 5, lo: .1, snap: .8 })],
    drop: [H(0, .5, { d: 8, lo: .35, snap: .5 })],
    chop: [H(0, .7, { d: 9, lo: .5, snap: .9 })],
    ready: [H(0, .7, { d: 8, lo: .2, snap: .9 }), H(110, .8, { d: 10, lo: .3, snap: .9 })],
    serve: [H(0, .6, { d: 8, lo: .2, snap: .8 }), H(90, .8, { d: 10, lo: .3, snap: .8, pan: -.4 }), H(180, 1, { d: 14, lo: .5, snap: .9, pan: .4 })],
    cut: [H(0, 1, { d: 22, lo: .9, snap: 1 }), G(60, 320, { n: 12, a: .5, d: 5, lo: .2, wild: .7, jit: .8, pace: .9, env: 'down', pan: 'wander' })],
    dashy: [U(0, 110, { a: .4, lo: .5, env: 'down', rough: .4 })],
    night: [U(0, 420, { a: .35, lo: .8, env: 'up', rough: .1 })],
  });
})();
