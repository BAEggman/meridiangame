/* 족보 품평회에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 점수가 크게 쌓이면 알갱이가 오른쪽으로 번진다. 틀린 일은 kit 의 wrong · deny · lose(묵직한 결)만 쓴다 */
(function () {
  const { H, G } = GR.bits;
  Object.assign(JU.FEEL, {
    heap: [H(0, .55, { d: 8, lo: .2, snap: .9 }), G(40, 220, { n: 7, a: .38, d: 4, lo: .2, wild: .3, jit: .3, pace: 1.1, env: 'up', pan: [[0, -.6], [1, .8]] }), H(270, .8, { d: 12, lo: .35, snap: 1 })],
  });
})();
