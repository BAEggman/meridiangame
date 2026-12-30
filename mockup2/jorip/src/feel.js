/* 유전자 조립 공장에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 맞은 일은 가벼운 「딱」으로 시작하고, 틀린 일은 함께 쓰는 wrong(묵직한 것만)을 쓴다 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    click: [H(0, .5, { d: 6, lo: .15, snap: .9 })],                                            // 부품 하나가 딱 끼워진다
    cut: [H(0, .75, { d: 6, lo: .3, snap: 1 }), H(85, .6, { d: 6, lo: .35, snap: .9 })],          // 가위 두 번
    ship: [H(0, .7, { d: 8, lo: .2, snap: 1 }), G(40, 240, { n: 8, a: .32, d: 4, lo: .25, wild: .3, jit: .3, pace: 1.1, env: 'down', pan: [[0, -.7], [1, .7]] })],      // 작업 완료: 딱, 그리고 컨베이어가 왼손에서 오른손으로
    clear: [H(0, .6, { d: 7, lo: .1, snap: .9 }), H(90, .7, { d: 8, lo: .1, snap: .9 }), H(180, .95, { d: 12, lo: .2, snap: 1 }), U(190, 260, { a: .26, lo: 0, env: 'down', beat: 14 })],
  });
})();
