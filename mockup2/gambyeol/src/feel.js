/* 유전 감별기에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 기계가 답을 내면 가볍게 딱, 타일을 뒤집으면 종이 결, 판을 풀면 알갱이가 흐른 뒤 딱 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    reveal: [H(0, .55, { d: 8, lo: .2, snap: .9 }), U(20, 90, { a: .18, lo: .2, env: 'down' })],
    flip: [U(0, 70, { a: .2, lo: 0, env: 'up', rough: .8, pan: [-.5, .3] }), H(70, .5, { d: 6, lo: .15, snap: .9 })],
    clear: [G(0, 260, { n: 9, a: .5, d: 6, lo: .3, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(280, 1, { d: 18, lo: .5, snap: 1 })],
  });
})();
