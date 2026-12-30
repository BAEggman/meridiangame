/* 장부 장기에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 말을 놓을 때는 나무 장기알을 탁, 유주가 이어질 때는 짧게 굴러가듯 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    put: [H(0, .8, { d: 12, lo: .55, snap: .9 })],
    buy: [H(0, .42, { d: 6, lo: .15, snap: .7 }), H(70, .3, { d: 5, lo: .1, snap: .5 })],
    link: [H(0, .4, { d: 6, lo: .1, snap: .6, pan: -.5 }), H(70, .5, { d: 7, lo: .15, snap: .7 }), H(140, .62, { d: 8, lo: .2, snap: .8, pan: .5 })],
    merge: [U(0, 200, { a: .42, lo: .2, env: 'up', rough: .4 }), H(214, 1, { d: 18, lo: .5, snap: 1 })],
    war: [H(0, .9, { d: 26, lo: .9 }), H(170, .7, { d: 20, lo: .8 }), H(330, 1, { d: 30, lo: 1 })],
    boom: [H(0, .72, { d: 20, lo: .9 })],
    hurtme: [U(0, 340, { a: .55, lo: .95, env: 'down', rough: .5 })],
  });
})();
