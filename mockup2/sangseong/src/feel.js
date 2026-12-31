/* 세포 상성전에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 맞히면 가볍게 딱 + 한 번 더, 맞으면 묵직하게. 틀린 기술은 kit 의 wrong(묵직한 결만) */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    super: [H(0, .8, { d: 9, lo: .2, snap: 1 }), H(80, .9, { d: 14, lo: .45, snap: .8 })],
    hurt: [H(0, 1, { d: 22, lo: .95, snap: .6 }), U(30, 140, { a: .4, lo: .9, env: 'down', rough: .4 })],
    swap: [H(0, .35, { d: 6, lo: .2, snap: .7, pan: -.6 }), H(90, .45, { d: 7, lo: .25, snap: .7, pan: .6 })],
    down: [H(0, 1, { d: 26, lo: .8, snap: 1 }), G(40, 240, { n: 8, a: .5, d: 7, lo: .6, wild: .5, jit: .7, pace: .9, env: 'down', pan: 'wander' })],
    clear: [G(0, 260, { n: 9, a: .5, d: 6, lo: .3, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(280, 1, { d: 18, lo: .5, snap: 1 })],
  });
})();
