/* 복불복 장독대에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 독이 떨어지면 뭉툭하게 쿵, 채울 때(補)와 쏟을 때(瀉)는 kit 의 두 결을 그대로 쓴다 */
(function () {
  const { H, G, U, BU, XI } = GR.bits;
  Object.assign(JU.FEEL, {
    jar: [H(0, .5, { d: 14, lo: .6, snap: .3 })],
    lucky: [U(0, 180, { a: .36, lo: .1, env: 'up', rough: .4 }), H(190, .8, { d: 10, lo: .3, snap: .8 })],
    jackpot: [U(0, 420, { a: .5, lo: .3, env: 'up', rough: .5 }), H(430, 1, { d: 30, lo: .8, snap: 1 }), H(560, .7, { d: 12, lo: .3, snap: .8 }), H(660, .7, { d: 12, lo: .3, snap: .8 })],
    merge: [H(0, .5, { d: 8, lo: .3 }), H(70, .55, { d: 8, lo: .3 }), H(140, .9, { d: 16, lo: .5, snap: .9 })],
    bu: BU, xi: XI,
    wake: [U(0, 260, { a: .5, lo: .5, env: 'up', rough: .7 }), H(270, 1, { d: 36, lo: 1, snap: .8 }), U(290, 700, { a: .5, lo: .8, env: 'down', beat: 4, depth: .6 })],
    boss: [H(0, .8, { d: 40, lo: 1 }), H(420, .8, { d: 40, lo: 1 })],
    crowd: [H(0, .4, { d: 16, lo: .9 }), H(150, .4, { d: 16, lo: .9 })],
    pops: [G(0, 260, { n: 9, a: .4, d: 5, lo: .2, wild: .7, jit: 1, env: 'down', pan: 'wander' })],
  });
})();
