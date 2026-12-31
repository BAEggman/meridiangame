/* 사암 조각보에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 천은 사각거리고, 침은 가볍게 톡, 처방이 되면 네 땀이 당겨지며 턱 걸린다 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    lift: [G(0, 70, { n: 5, a: .2, d: 3, lo: .05, wild: .6, env: 'up' })],
    lay: [G(0, 60, { n: 5, a: .2, d: 4, lo: .1, wild: .6, env: 'down' }), H(48, .4, { d: 10, lo: .5, snap: .3 })],
    snapin: [H(0, .34, { d: 4, lo: .05, snap: .8 })],
    pin: [H(0, .5, { d: 4, lo: 0, snap: .9 })],
    rip: [G(0, 230, { n: 20, a: .42, d: 4, lo: .1, wild: .7, pace: .8, env: 'bell', pan: [-.8, .8] }), H(240, .5, { d: 10, lo: .3, snap: .6 })],
    rx: [U(0, 170, { a: .4, lo: .2, env: 'up' }), H(180, .95, { d: 17, lo: .5, snap: 1 }), G(200, 260, { n: 22, a: .4, d: 4, lo: .1, wild: .7, env: 'down', pan: [-.8, .8] })],
  });
})();
