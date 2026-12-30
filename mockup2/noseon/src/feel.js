/* 대사 노선도에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 맞은 일은 가벼운 딱으로 시작한다.
   ticket 표 한 장이 들어옴 · jam 닫힌 역 앞에 승객이 쌓임(딱 뒤에 낮게 우르르) · clear 판을 풂 */
(function () {
  const { H, G } = GR.bits;
  Object.assign(JU.FEEL, {
    ticket: [H(0, .55, { d: 6, lo: .1, snap: .9 }), H(60, .4, { d: 5, lo: .05, snap: .8 })],
    jam: [H(0, .6, { d: 7, lo: .15, snap: .9 }), G(70, 320, { n: 10, a: .42, d: 6, lo: .55, wild: .3, jit: .5, pace: 1, env: 'down', pan: [[0, -.6], [1, .6]] })],
    clear: [G(0, 260, { n: 9, a: .5, d: 6, lo: .3, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(280, 1, { d: 18, lo: .5, snap: 1 })],
  });
})();
