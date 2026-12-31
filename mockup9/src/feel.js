/* 사기꾼에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 번질 때는 스르르 기어가듯, 침은 짧고 날카롭게 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    creep: [U(0, 260, { a: .34, lo: .35, env: 'up', rough: .7 }), H(270, .7, { d: 14, lo: .6, snap: .6 })],
    sip: [H(0, .4, { d: 6, lo: .1, snap: .7 }), H(60, .3, { d: 5, lo: .1, snap: .5 })],
    sick: [U(0, 420, { a: .5, lo: .8, env: 'down', rough: .8 })],
    needle: [H(0, .55, { d: 4, lo: 0, snap: 1 }), H(120, .55, { d: 4, lo: 0, snap: 1 })],
    clink: [H(0, .8, { d: 7, lo: .1, snap: 1 })],
    stab: [H(0, 1, { d: 20, lo: .6, snap: 1 }), U(30, 260, { a: .4, lo: .7, env: 'down', rough: .5 })],
    beat: [H(0, .5, { d: 18, lo: 1 }), H(150, .35, { d: 14, lo: 1 })],
    doom: [H(0, .9, { d: 30, lo: 1 }), H(200, .7, { d: 26, lo: 1 }), H(400, 1, { d: 40, lo: 1 })],
  });
})();
