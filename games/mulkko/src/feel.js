/* 콩팥 물꼬지기에만 있는 떨림(악보 적는 법은 ../../kit/feel.js). 세울 때는 말뚝을 박듯 한 번, 새면 물이 빠져나가듯 낮게 길게 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    plant: [H(0, .9, { d: 16, lo: .7, snap: .8 }), H(92, .34, { d: 5, lo: .2, snap: .6 })],
    leak: [U(0, 260, { a: .5, lo: .95, env: 'down', rough: .5 })],
    lockon: [H(0, 1, { d: 24, lo: .9, snap: 1 }), H(120, .6, { d: 8, lo: .3, snap: .8 })],
    pry: [H(0, .6, { d: 7, lo: .2, snap: .9 })],
    guard: [H(0, 1, { d: 14, lo: .4, snap: 1 }), H(80, .7, { d: 8, lo: .1, snap: .8, pan: -.6 }), H(150, .5, { d: 6, lo: 0, snap: .6, pan: .6 })],
    flood: [G(0, 520, { n: 16, a: .4, d: 6, lo: .5, wild: .5, jit: .8, pace: .8, env: 'up', pan: 'wander' }), H(540, .8, { d: 24, lo: .9 })],
    horm: [U(0, 300, { a: .5, lo: .25, env: 'up', rough: .4 }), H(310, .8, { d: 12, lo: .3, snap: .6 })],
  });
})();
