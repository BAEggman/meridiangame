/* 활동전위 박자에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 맞히면 가벼운 딱(딱! 이면 한 번 더), 판을 풀면 물결 뒤 딱. 틀림 · 놓침은 kit 의 wrong · deny(묵직한 결만) */
(function () {
  const { H, G } = GR.bits;
  Object.assign(JU.FEEL, {
    hit: [H(0, .6, { d: 7, lo: .15, snap: .9 })],
    hit2: [H(0, .82, { d: 8, lo: .2, snap: 1 }), H(60, .45, { d: 5, lo: .05, snap: .8 })],
    done: [G(0, 260, { n: 9, a: .5, d: 6, lo: .3, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(280, 1, { d: 18, lo: .5, snap: 1 })],
  });
})();
