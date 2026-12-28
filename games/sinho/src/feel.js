/* 신호탑에만 있는 떨림(악보 적는 법은 ../../kit/feel.js). 이어질 때는 가볍게 딱, 줄이 길수록 한 번 더. 헛돌면 낮게 헛도는 결 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    link: [H(0, .7, { d: 9, lo: .25, snap: .9 })],
    link2: [H(0, .8, { d: 10, lo: .3, snap: .9 }), H(70, .5, { d: 6, lo: .15, snap: .8 })],
    link3: [H(0, .95, { d: 12, lo: .4, snap: 1 }), H(60, .6, { d: 7, lo: .2, snap: .8 }), H(120, .45, { d: 5, lo: .1, snap: .7 })],
    spin: [U(0, 220, { a: .55, lo: .9, env: 'down', rough: .7 })],
    hurt: [H(0, 1, { d: 22, lo: .95, snap: .6 }), U(30, 140, { a: .4, lo: .9, env: 'down', rough: .4 })],
    snip: [H(0, .9, { d: 8, lo: .5, snap: 1 }), H(90, .7, { d: 8, lo: .7, snap: .9 })],
    done: [G(0, 260, { n: 9, a: .5, d: 6, lo: .3, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(280, 1, { d: 18, lo: .5, snap: 1 })],
    kill: [H(0, 1, { d: 26, lo: .8, snap: 1 }), G(40, 240, { n: 8, a: .5, d: 7, lo: .6, wild: .5, jit: .7, pace: .9, env: 'down', pan: 'wander' })],
  });
})();
