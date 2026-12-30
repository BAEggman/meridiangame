/* 육종가의 추리에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js).
   sow 교배를 고른다(씨를 흩뿌리는 잔 알갱이) · grow 자손이 더 난다(톡 톡 · 가볍게) · clear 판을 풀었다(차오르다 맑은 딱).
   맞으면 kit 의 good(첫머리 딱), 틀리면 kit 의 wrong(묵직하기만)을 그대로 쓴다. */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    sow: [G(0, 240, { n: 10, a: .34, d: 4, lo: .15, wild: .5, jit: .6, pace: 1.1, env: 'down', pan: [[0, -.6], [1, .6]] }), H(250, .5, { d: 8, lo: .2, snap: .7 })],
    grow: [H(0, .32, { d: 5, lo: .05, snap: .6 }), H(80, .26, { d: 5, lo: .05, snap: .5 }), H(150, .2, { d: 4, lo: 0, snap: .4 })],
    clear: [G(0, 300, { n: 11, a: .5, d: 6, lo: .25, wild: .3, jit: .4, pace: 1.2, env: 'up', pan: [[0, -.8], [1, .8]] }), H(320, 1, { d: 16, lo: .35, snap: 1 }), U(330, 360, { a: .26, lo: 0, env: 'down', beat: 14 })],
  });
})();
