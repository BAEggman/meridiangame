/* 섬의 무리에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 맞히면 가벼운 딱, 새 세대는 통통 뛰는 알갱이, 올빼미는 지나가는 바람, 판을 풀면 무리가 모여드는 결 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    tak: [H(0, .62, { d: 7, lo: .12, snap: 1 })],
    hop: [G(0, 300, { n: 7, a: .34, d: 4, lo: .2, wild: .4, jit: .5, pace: 1, env: 'bell', pan: [[0, -.7], [1, .7]] })],
    swoop: [U(0, 420, { a: .34, lo: .55, env: 'bell', rough: .5, pan: [[0, -.9], [1, .9]] }), H(380, .5, { d: 10, lo: .6, snap: .5 })],
    flock: [G(0, 300, { n: 10, a: .46, d: 5, lo: .25, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(320, .95, { d: 16, lo: .35, snap: 1 })],
  });
})();
