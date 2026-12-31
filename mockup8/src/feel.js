/* 정기호에만 있는 떨림(악보 적는 법은 ../../games/kit/feel.js). 經氣는 맥처럼 가볍게 뛰고, 맞으면 묵직하고, 침은 짧고 날카롭다 */
(function () {
  const { H, G, U } = GR.bits;
  Object.assign(JU.FEEL, {
    pulse: [H(0, .16, { d: 5, lo: .2, snap: .3 })],
    stuck: [H(0, .7, { d: 18, lo: .8 }), H(150, .5, { d: 14, lo: .8 })],
    ache: [H(0, .55, { d: 12, lo: .6, snap: .4 }), H(110, .35, { d: 10, lo: .6 })],
    needle: [H(0, .5, { d: 5, lo: .05, snap: 1 })],
    strike: [H(0, .85, { d: 12, lo: .4, snap: 1 }), H(70, .4, { d: 8, lo: .3 })],
    healed: [H(0, .4, { d: 6, lo: .1, snap: .7 }), H(80, .55, { d: 8, lo: .15, snap: .8 })],
    great: [H(0, .5, { d: 6, lo: .2, snap: .8 }), H(90, .6, { d: 8, lo: .25, snap: .8 }), H(190, .8, { d: 14, lo: .35, snap: .6 })],
    bad: JU.FEEL.deny,
    boom: [H(0, .9, { d: 26, lo: 1 }), U(30, 260, { a: .5, lo: .9, env: 'down', rough: .5 })],
  });
})();
